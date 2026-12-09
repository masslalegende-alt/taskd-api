import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { afterAll, afterEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../../src/app.js';
import { query } from '../../src/config/db.js';

const kofi = '11111111-1111-4111-8111-111111111111';
const awa = '22222222-2222-4222-8222-222222222222';
const yao = '33333333-3333-4333-8333-333333333333';
const prefix = `Open task test ${randomUUID()}`;

afterEach(() => vi.restoreAllMocks());
afterAll(async () => {
  await query('DELETE FROM offer.offers WHERE name LIKE $1', [`${prefix}%`]);
});

describe('routes open-tasks', () => {
  it('liste et détaille une tâche ouverte pour un collaborateur', async () => {
    const taskId = await createPublishedTask('visible');
    await query(
      `INSERT INTO offer.reviews
         (task_id, author_id, subject_id, subject_role, rating, comment)
       VALUES ($1, $2, $3, 'delegator', 5, 'Mission tres claire')`,
      [taskId, yao, kofi],
    );

    sessionAs(awa, 'collaborator');
    const list = await request(createApp())
      .get('/api/v1/open-tasks')
      .set('Cookie', 'taskd_session=test')
      .query({ q: `${prefix} visible` })
      .expect(200);
    expect(list.body.items.some((item: { id: string }) => item.id === taskId)).toBe(
      true,
    );
    expect(list.body.items[0].already_applied).toBe(false);

    const detail = await request(createApp())
      .get(`/api/v1/open-tasks/${taskId}`)
      .set('Cookie', 'taskd_session=test')
      .expect(200);
    expect(detail.body.places_left).toBe(1);
    expect(detail.body.delegator_average_rating).toBe(5);
    expect(detail.body.delegator_reviews_count).toBe(1);
    expect(detail.body.delegator_reviews[0].comment).toBe('Mission tres claire');

    await query(
      `INSERT INTO offer.applications (task_id, collaborator_id, status)
       VALUES ($1, $2, 'submitted')`,
      [taskId, awa],
    );
    const afterApply = await request(createApp())
      .get('/api/v1/open-tasks')
      .set('Cookie', 'taskd_session=test')
      .query({ q: `${prefix} visible` })
      .expect(200);
    expect(afterApply.body.items[0].already_applied).toBe(true);
  });

  it('exclut les tâches expirées et complètes', async () => {
    const expiredId = await createPublishedTask('expiree');
    await query('UPDATE offer.tasks SET deadline = now() - interval \'1 day\' WHERE id = $1', [
      expiredId,
    ]);
    const fullId = await createPublishedTask('complete');
    await query('UPDATE offer.tasks SET places_count = 1 WHERE id = $1', [fullId]);
    await query(
      `INSERT INTO offer.applications (task_id, collaborator_id, status, agreed_amount)
       VALUES ($1, $2, 'selected', 1500)`,
      [fullId, yao],
    );

    sessionAs(awa, 'collaborator');
    const expired = await request(createApp())
      .get('/api/v1/open-tasks')
      .set('Cookie', 'taskd_session=test')
      .query({ q: `${prefix} expiree` })
      .expect(200);
    expect(expired.body.total).toBe(0);

    const full = await request(createApp())
      .get('/api/v1/open-tasks')
      .set('Cookie', 'taskd_session=test')
      .query({ q: `${prefix} complete` })
      .expect(200);
    expect(full.body.total).toBe(0);
  });

  it('refuse le catalogue à un délégueur', async () => {
    sessionAs(kofi, 'delegator');
    await request(createApp())
      .get('/api/v1/open-tasks')
      .set('Cookie', 'taskd_session=test')
      .expect(403);
  });
});

async function createPublishedTask(suffix: string): Promise<string> {
  sessionAs(kofi, 'delegator');
  const offer = await request(createApp())
    .post('/api/v1/offers')
    .set('Cookie', 'taskd_session=test')
    .send({
      name: `${prefix} ${suffix}`,
      budget: { currency: 'XOF', min: 1000, max: 2000 },
    })
    .expect(201);
  const deadline = new Date();
  deadline.setDate(deadline.getDate() + 3);
  const task = await request(createApp())
    .post(`/api/v1/offers/${offer.body.id}/tasks`)
    .set('Cookie', 'taskd_session=test')
    .send({
      name: `${prefix} ${suffix}`,
      description: 'Description suffisamment longue pour passer la contrainte',
      deadline: deadline.toISOString(),
    })
    .expect(201);
  const skills = await query<{ id: string }>(
    'SELECT id FROM offer.skills WHERE is_active LIMIT 1',
  );
  await request(createApp())
    .patch(`/api/v1/tasks/${task.body.id}`)
    .set('Cookie', 'taskd_session=test')
    .send({
      skill_ids: [skills.rows[0]!.id],
      required_level: 'beginner',
      budget: { currency: 'XOF', min: 1000, max: 2000 },
    })
    .expect(200);
  await request(createApp())
    .post(`/api/v1/tasks/${task.body.id}/publish`)
    .set('Cookie', 'taskd_session=test')
    .expect(200);
  return task.body.id as string;
}

function sessionAs(userId: string, role: string): void {
  vi.spyOn(globalThis, 'fetch').mockResolvedValue({
    status: 200,
    ok: true,
    json: async () => ({ user_id: userId, role }),
  } as unknown as Response);
}
