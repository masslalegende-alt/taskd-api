import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { afterAll, afterEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../../src/app.js';
import { query } from '../../src/config/db.js';

const kofi = '11111111-1111-4111-8111-111111111111';
const yao = '33333333-3333-4333-8333-333333333333';
const prefix = `Offre test ${randomUUID()}`;

afterEach(() => {
  vi.restoreAllMocks();
});

afterAll(async () => {
  // On ne supprime que les offres créées par ce fichier de test.
  await query('DELETE FROM offer.offers WHERE name LIKE $1', [`${prefix}%`]);
});

describe('routes offres', () => {
  it('crée une offre en brouillon avec XOF par défaut', async () => {
    sessionAs(kofi);
    const response = await request(createApp())
      .post('/api/v1/offers')
      .set('Cookie', 'taskd_session=test')
      .send({
        name: `${prefix} creation`,
        description: 'Description suffisamment longue pour le contrat',
        budget: { min: 1000, max: 2000 },
      })
      .expect(201);

    expect(response.body.status).toBe('draft');
    expect(response.body.budget.currency).toBe('XOF');
  });

  it('isole les offres entre deux délégueurs', async () => {
    sessionAs(kofi);
    const created = await request(createApp())
      .post('/api/v1/offers')
      .set('Cookie', 'taskd_session=test')
      .send({
        name: `${prefix} isolation`,
        budget: { currency: 'XOF', min: 1000, max: 2000 },
      })
      .expect(201);

    sessionAs(yao);
    await request(createApp())
      .get(`/api/v1/offers/${created.body.id}`)
      .set('Cookie', 'taskd_session=test')
      .expect(404);

    await request(createApp())
      .patch(`/api/v1/offers/${created.body.id}`)
      .set('Cookie', 'taskd_session=test')
      .send({ name: `${prefix} modifiée`, budget: { min: 1000, max: 2000 } })
      .expect(404);
    await request(createApp())
      .post(`/api/v1/offers/${created.body.id}/publish`)
      .set('Cookie', 'taskd_session=test')
      .expect(404);
  });

  it('refuse la publication sans tâche complète', async () => {
    sessionAs(kofi);
    const created = await request(createApp())
      .post('/api/v1/offers')
      .set('Cookie', 'taskd_session=test')
      .send({ name: `${prefix} sans tache`, budget: { min: 1000, max: 2000 } })
      .expect(201);

    const response = await request(createApp())
      .post(`/api/v1/offers/${created.body.id}/publish`)
      .set('Cookie', 'taskd_session=test')
      .expect(422);

    expect(response.body.error.details[0].code).toBe('NO_COMPLETE_TASK');
  });

  it('publie une offre avec une tâche complète', async () => {
    sessionAs(kofi);
    const created = await request(createApp())
      .post('/api/v1/offers')
      .set('Cookie', 'taskd_session=test')
      .send({ name: `${prefix} publication`, budget: { min: 1000, max: 2000 } })
      .expect(201);

    await query(
      `INSERT INTO offer.tasks
         (offer_id, name, description, deadline, status,
          required_level, budget_min, budget_max, published_at)
       VALUES ($1, $2, $3, now() + interval '2 days', 'published',
               'intermediate', 500, 800, now())`,
      [
        created.body.id,
        `${prefix} tâche`,
        'Description sufficiently longue pour passer la contrainte de trente caracteres',
      ],
    );

    const response = await request(createApp())
      .post(`/api/v1/offers/${created.body.id}/publish`)
      .set('Cookie', 'taskd_session=test')
      .expect(200);

    expect(response.body.id).toBe(created.body.id);
    expect(response.body.tasks).toHaveLength(1);
  });
});

function sessionAs(userId: string): void {
  vi.spyOn(globalThis, 'fetch').mockResolvedValue({
    status: 200,
    ok: true,
    json: async () => ({ user_id: userId, role: 'delegator' }),
  } as unknown as Response);
}
