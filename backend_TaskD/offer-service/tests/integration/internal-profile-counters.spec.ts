import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { afterAll, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app.js';
import { query } from '../../src/config/db.js';
import { env } from '../../src/config/env.js';

const delegator = '11111111-1111-4111-8111-111111111111';
const collaborator = '22222222-2222-4222-8222-222222222222';
const prefix = `Counters ${randomUUID()}`;
const url = `/api/v1/internal/collaborators/${collaborator}/counters`;

afterAll(async () => {
  await query('DELETE FROM offer.offers WHERE name LIKE $1', [`${prefix}%`]);
});

describe('route interne des compteurs du profil', () => {
  it('refuse un appel sans jeton de service', async () => {
    await request(createApp()).get(url).expect(403);
  });

  it('valide l’identifiant du collaborateur', async () => {
    await request(createApp())
      .get('/api/v1/internal/collaborators/pas-un-uuid/counters')
      .set('x-internal-token', env.INTERNAL_SERVICE_TOKEN)
      .expect(422);
  });

  it('renvoie les compteurs calculés depuis la base', async () => {
    const before = await request(createApp())
      .get(url)
      .set('x-internal-token', env.INTERNAL_SERVICE_TOKEN)
      .expect(200);
    expect(before.body).toEqual({
      completed_tasks_count: 0,
      recommendations_count: 0,
      hours_worked: 0,
    });

    const offer = await query<{ id: string }>(
      `INSERT INTO offer.offers (delegator_id, name, budget_min, budget_max)
       VALUES ($1, $2, 1000, 2000) RETURNING id`,
      [delegator, `${prefix} offre`],
    );
    const task = await query<{ id: string }>(
      `INSERT INTO offer.tasks
         (offer_id, name, description, deadline, status, required_level,
          budget_min, budget_max, published_at, completed_at)
       VALUES ($1, $2, $3, now() + interval '2 days', 'completed', 'beginner',
               1000, 2000, now(), now())
       RETURNING id`,
      [
        offer.rows[0]!.id,
        `${prefix} tache`,
        'Description suffisamment longue pour passer la contrainte de la table.',
      ],
    );
    const application = await query<{ id: string }>(
      `INSERT INTO offer.applications
         (task_id, collaborator_id, status, agreed_amount)
       VALUES ($1, $2, 'accepted', 1500) RETURNING id`,
      [task.rows[0]!.id, collaborator],
    );
    await query(
      `INSERT INTO offer.work_sessions
         (task_id, application_id, collaborator_id, duration_minutes)
       VALUES ($1, $2, $3, 150)`,
      [task.rows[0]!.id, application.rows[0]!.id, collaborator],
    );
    await query(
      `INSERT INTO offer.recommendations (task_id, author_id, subject_id)
       VALUES ($1, $2, $3)`,
      [task.rows[0]!.id, delegator, collaborator],
    );

    const after = await request(createApp())
      .get(url)
      .set('x-internal-token', env.INTERNAL_SERVICE_TOKEN)
      .expect(200);
    expect(after.body).toEqual({
      completed_tasks_count: 1,
      recommendations_count: 1,
      hours_worked: 2,
    });
  });
});
