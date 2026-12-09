import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { afterAll, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app.js';
import { env } from '../../src/config/env.js';
import { query } from '../../src/config/db.js';

const kofi = '11111111-1111-4111-8111-111111111111';
const awa = '22222222-2222-4222-8222-222222222222';
const prefix = `Statistiques ${randomUUID()}`;

afterAll(async () => {
  await query('DELETE FROM offer.offers WHERE name LIKE $1', [`${prefix}%`]);
});

describe('route interne des statistiques', () => {
  it('refuse un appel sans jeton de service', async () => {
    await request(createApp())
      .get(`/api/v1/internal/users/${awa}/stats?subject_role=collaborator`)
      .expect(403);
  });

  it('valide les paramètres et le rôle', async () => {
    await request(createApp())
      .get('/api/v1/internal/users/pas-un-uuid/stats?subject_role=collaborator')
      .set('x-internal-token', env.INTERNAL_SERVICE_TOKEN)
      .expect(422);

    await request(createApp())
      .get(`/api/v1/internal/users/${awa}/stats?subject_role=admin`)
      .set('x-internal-token', env.INTERNAL_SERVICE_TOKEN)
      .expect(422);
  });

  it('renvoie les avis du rôle demandé', async () => {
    const taskId = await createReviewedTask();

    const collaborator = await request(createApp())
      .get(`/api/v1/internal/users/${awa}/stats?subject_role=collaborator`)
      .set('x-internal-token', env.INTERNAL_SERVICE_TOKEN)
      .expect(200);

    expect(collaborator.body.reviews_count).toBeGreaterThanOrEqual(1);
    expect(collaborator.body.average_rating).not.toBeNull();
    expect(collaborator.body.reviews).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          rating: 4,
          comment: 'Travail sérieux',
          author_name: expect.any(String),
          author_function: expect.any(String),
          created_at: expect.any(String),
        }),
      ]),
    );

    const noReview = await request(createApp())
      .get(`/api/v1/internal/users/${awa}/stats?subject_role=delegator`)
      .set('x-internal-token', env.INTERNAL_SERVICE_TOKEN)
      .expect(200);
    expect(
      noReview.body.reviews.some(
        (review: { comment: string }) =>
          review.comment === 'Collaboration claire',
      ),
    ).toBe(false);

    await query('DELETE FROM offer.tasks WHERE id = $1', [taskId]);
  });
});

async function createReviewedTask(): Promise<string> {
  const offer = await query<{ id: string }>(
    `INSERT INTO offer.offers (delegator_id, name, budget_min, budget_max)
     VALUES ($1, $2, 1000, 2000)
     RETURNING id`,
    [kofi, `${prefix} offre`],
  );
  const offerId = offer.rows[0]!.id;

  const task = await query<{ id: string }>(
    `INSERT INTO offer.tasks (offer_id, name, description, deadline)
     VALUES ($1, $2, $3, now() + interval '2 days')
     RETURNING id`,
    [
      offerId,
      `${prefix} tache`,
      'Description suffisamment longue pour passer la contrainte de la table.',
    ],
  );
  const taskId = task.rows[0]!.id;

  await query(
    `INSERT INTO offer.reviews
       (task_id, author_id, subject_id, subject_role, rating, comment)
     VALUES ($1, $2, $3, 'collaborator', 4, 'Travail sérieux'),
            ($1, $3, $2, 'delegator', 5, 'Collaboration claire')`,
    [taskId, kofi, awa],
  );
  return taskId;
}
