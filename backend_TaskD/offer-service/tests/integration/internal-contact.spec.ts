import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { afterAll, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app.js';
import { query } from '../../src/config/db.js';
import { env } from '../../src/config/env.js';

const kofi = '11111111-1111-4111-8111-111111111111';
const awa = '22222222-2222-4222-8222-222222222222';
const prefix = `Contact ${randomUUID()}`;

afterAll(async () => {
  await query('DELETE FROM offer.offers WHERE name LIKE $1', [`${prefix}%`]);
});

describe('route interne de contact', () => {
  it('refuse un appel sans jeton de service', async () => {
    await request(createApp())
      .get(`/api/v1/internal/collaborators/${awa}/contact?delegator_id=${kofi}`)
      .expect(403);
  });

  it('valide les identifiants', async () => {
    await request(createApp())
      .get('/api/v1/internal/collaborators/pas-un-uuid/contact')
      .set('x-internal-token', env.INTERNAL_SERVICE_TOKEN)
      .query({ delegator_id: kofi })
      .expect(422);

    await request(createApp())
      .get(`/api/v1/internal/collaborators/${awa}/contact?delegator_id=nope`)
      .set('x-internal-token', env.INTERNAL_SERVICE_TOKEN)
      .expect(422);
  });

  it('indique si le délégueur a reçu une candidature', async () => {
    const before = await request(createApp())
      .get(
        `/api/v1/internal/collaborators/${awa}/contact?delegator_id=${randomUUID()}`,
      )
      .set('x-internal-token', env.INTERNAL_SERVICE_TOKEN)
      .expect(200);
    expect(before.body.has_application).toBe(false);

    const offer = await query<{ id: string }>(
      `INSERT INTO offer.offers (delegator_id, name, budget_min, budget_max)
       VALUES ($1, $2, 1000, 2000) RETURNING id`,
      [kofi, `${prefix} offre`],
    );
    const task = await query<{ id: string }>(
      `INSERT INTO offer.tasks (offer_id, name, description, deadline)
       VALUES ($1, $2, $3, now() + interval '2 days') RETURNING id`,
      [
        offer.rows[0]!.id,
        `${prefix} tache`,
        'Description suffisamment longue pour passer la contrainte de la table.',
      ],
    );
    const application = await query<{ id: string }>(
      `INSERT INTO offer.applications (task_id, collaborator_id, status)
       VALUES ($1, $2, 'submitted') RETURNING id`,
      [task.rows[0]!.id, awa],
    );

    const after = await request(createApp())
      .get(`/api/v1/internal/collaborators/${awa}/contact?delegator_id=${kofi}`)
      .set('x-internal-token', env.INTERNAL_SERVICE_TOKEN)
      .expect(200);
    expect(after.body.has_application).toBe(true);

    const withoutScore = await request(createApp())
      .get(
        `/api/v1/internal/collaborators/${awa}/contact?delegator_id=${kofi}&task_id=${task.rows[0]!.id}`,
      )
      .set('x-internal-token', env.INTERNAL_SERVICE_TOKEN)
      .expect(200);
    expect(withoutScore).toMatchObject({
      body: { application_id: application.rows[0]!.id, last_quiz_score: null },
    });

    await query(
      `INSERT INTO offer.attempts
         (application_id, attempt_number, status, started_at, submitted_at, score)
       VALUES ($1, 1, 'completed', now(), now(), 4)`,
      [application.rows[0]!.id],
    );
    const withScore = await request(createApp())
      .get(
        `/api/v1/internal/collaborators/${awa}/contact?delegator_id=${kofi}&task_id=${task.rows[0]!.id}`,
      )
      .set('x-internal-token', env.INTERNAL_SERVICE_TOKEN)
      .expect(200);
    expect(withScore.body.last_quiz_score).toBe(4);
  });
});
