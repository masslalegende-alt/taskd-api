import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { afterAll, afterEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../../src/app.js';
import { query } from '../../src/config/db.js';

const kofi = '11111111-1111-4111-8111-111111111111';
const awa = '22222222-2222-4222-8222-222222222222';
const yao = '33333333-3333-4333-8333-333333333333';
const prefix = `Selection test ${randomUUID()}`;

afterEach(() => vi.restoreAllMocks());
afterAll(async () => {
  await query('DELETE FROM offer.offers WHERE name LIKE $1', [`${prefix}%`]);
});

describe('sélection des candidats', () => {
  it('ne sélectionne qu’un candidat pour la dernière place', async () => {
    const taskId = await createPublishedTask('concurrence');
    const first = await insertApplication(taskId, awa);
    const second = await insertApplication(taskId, yao);

    sessionAs(kofi, 'delegator');
    const results = await Promise.all([
      request(createApp())
        .post(`/api/v1/applications/${first}/accept`)
        .set('Cookie', 'taskd_session=test')
        .send({ agreed_amount: 1500 }),
      request(createApp())
        .post(`/api/v1/applications/${second}/accept`)
        .set('Cookie', 'taskd_session=test')
        .send({ agreed_amount: 1500 }),
    ]);
    expect(results.map((result) => result.status).sort()).toEqual([200, 409]);
    expect(results.find((result) => result.status === 409)?.body.error.code).toBe(
      'NO_PLACES_LEFT',
    );

    const task = await query<{ status: string }>(
      'SELECT status FROM offer.tasks WHERE id = $1',
      [taskId],
    );
    expect(task.rows[0]?.status).toBe('assigned');

    const acceptedId = results.find((result) => result.status === 200)?.body.id as string;
    const collaborator = acceptedId === first ? awa : yao;
    sessionAs(collaborator, 'collaborator', true);
    const response = await request(createApp())
      .post(`/api/v1/applications/${acceptedId}/respond`)
      .set('Cookie', 'taskd_session=test')
      .send({ decision: 'accept' })
      .expect(200);
    expect(response.body.status).toBe('accepted');
  });

  it('cache les candidatures des autres utilisateurs', async () => {
    const taskId = await createPublishedTask('isolation');
    const applicationId = await insertApplication(taskId, awa);

    sessionAs(yao, 'delegator');
    const accept = await request(createApp())
      .post(`/api/v1/applications/${applicationId}/accept`)
      .set('Cookie', 'taskd_session=test')
      .send({ agreed_amount: 1500 })
      .expect(404);
    expect(accept.body.error.code).toBe('APPLICATION_NOT_FOUND');
    await request(createApp())
      .post(`/api/v1/applications/${applicationId}/retest`)
      .set('Cookie', 'taskd_session=test')
      .expect(404);

    sessionAs(yao, 'collaborator', true);
    const withdraw = await request(createApp())
      .delete(`/api/v1/applications/${applicationId}`)
      .set('Cookie', 'taskd_session=test')
      .expect(404);
    expect(withdraw.body.error.code).toBe('APPLICATION_NOT_FOUND');
  });

  it('rejette et propose un nouveau quiz une seule fois', async () => {
    const taskId = await createPublishedTask('quiz');
    sessionAs(kofi, 'delegator');
    await request(createApp())
      .put(`/api/v1/tasks/${taskId}/quiz`)
      .set('Cookie', 'taskd_session=test')
      .send({
        title: 'Quiz',
        questions: [
          {
            statement: 'Une question suffisamment longue',
            options: [
              { label: 'Oui', is_correct: true },
              { label: 'Non', is_correct: false },
            ],
          },
        ],
      })
      .expect(200);

    sessionAs(awa, 'collaborator', true);
    const applied = await request(createApp())
      .post(`/api/v1/tasks/${taskId}/applications`)
      .set('Cookie', 'taskd_session=test')
      .send({})
      .expect(201);
    expect(applied.body.application.status).toBe('pending_quiz');
    expect(applied.body.quiz_attempt).not.toBeNull();

    const applicationId = applied.body.application.id as string;
    await query(
      'UPDATE offer.applications SET status = $2 WHERE id = $1',
      [applicationId, 'submitted'],
    );
    sessionAs(kofi, 'delegator');
    await request(createApp())
      .post(`/api/v1/applications/${applicationId}/retest`)
      .set('Cookie', 'taskd_session=test')
      .expect(204);
    await request(createApp())
      .post(`/api/v1/applications/${applicationId}/retest`)
      .set('Cookie', 'taskd_session=test')
      .expect(409);

    const rejectedId = await insertApplication(taskId, yao);
    const rejected = await request(createApp())
      .post(`/api/v1/applications/${rejectedId}/reject`)
      .set('Cookie', 'taskd_session=test')
      .send({ reason: 'Profil non retenu' })
      .expect(200);
    expect(rejected.body.status).toBe('rejected');
  });
});

async function insertApplication(taskId: string, userId: string): Promise<string> {
  const result = await query<{ id: string }>(
    `INSERT INTO offer.applications (task_id, collaborator_id, status)
     VALUES ($1, $2, 'submitted') RETURNING id`,
    [taskId, userId],
  );
  return result.rows[0]!.id;
}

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
      places_count: 1,
    })
    .expect(200);
  await request(createApp())
    .post(`/api/v1/tasks/${task.body.id}/publish`)
    .set('Cookie', 'taskd_session=test')
    .expect(200);
  return task.body.id as string;
}

function sessionAs(userId: string, role: string, profileCompleted = false): void {
  vi.spyOn(globalThis, 'fetch').mockResolvedValue({
    status: 200,
    ok: true,
    json: async () => ({ user_id: userId, role, profile_completed: profileCompleted }),
  } as unknown as Response);
}
