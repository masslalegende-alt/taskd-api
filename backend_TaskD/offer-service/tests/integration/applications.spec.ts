import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { afterAll, afterEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../../src/app.js';
import { query } from '../../src/config/db.js';

const kofi = '11111111-1111-4111-8111-111111111111';
const awa = '22222222-2222-4222-8222-222222222222';
const prefix = `Apply test ${randomUUID()}`;

afterEach(() => vi.restoreAllMocks());
afterAll(async () => {
  await query('DELETE FROM offer.offers WHERE name LIKE $1', [`${prefix}%`]);
});

describe('routes candidature', () => {
  it('postule, apparaît au délégueur puis se retire', async () => {
    const taskId = await createPublishedTask('cycle');

    sessionAs(awa, 'collaborator', true);
    const created = await request(createApp())
      .post(`/api/v1/tasks/${taskId}/applications`)
      .set('Cookie', 'taskd_session=test')
      .send({ motivation_message: 'Je suis disponible.' })
      .expect(201);
    expect(created.body.application.status).toBe('submitted');
    expect(created.body.quiz_attempt).toBeNull();

    const duplicate = await request(createApp())
      .post(`/api/v1/tasks/${taskId}/applications`)
      .set('Cookie', 'taskd_session=test')
      .send({})
      .expect(409);
    expect(duplicate.body.error.code).toBe('ALREADY_APPLIED');

    sessionAs(kofi, 'delegator');
    const candidates = await request(createApp())
      .get(`/api/v1/tasks/${taskId}/applications`)
      .set('Cookie', 'taskd_session=test')
      .expect(200);
    expect(candidates.body).toHaveLength(1);
    expect(candidates.body[0].candidate.user_id).toBe(awa);

    sessionAs(awa, 'collaborator', true);
    await request(createApp())
      .delete(`/api/v1/applications/${created.body.application.id}`)
      .set('Cookie', 'taskd_session=test')
      .expect(204);
    await request(createApp())
      .delete(`/api/v1/applications/${created.body.application.id}`)
      .set('Cookie', 'taskd_session=test')
      .expect(409);
  });

  it('refuse profil incomplet, tâche propre et tâche fermée', async () => {
    const taskId = await createPublishedTask('refus');
    sessionAs(awa, 'collaborator', false);
    await request(createApp())
      .post(`/api/v1/tasks/${taskId}/applications`)
      .set('Cookie', 'taskd_session=test')
      .send({})
      .expect(403);

    sessionAs(kofi, 'collaborator', true);
    const own = await request(createApp())
      .post(`/api/v1/tasks/${taskId}/applications`)
      .set('Cookie', 'taskd_session=test')
      .send({})
      .expect(403);
    expect(own.body.error.code).toBe('OWN_TASK');

    await query('UPDATE offer.tasks SET deadline = now() - interval \'1 day\' WHERE id = $1', [
      taskId,
    ]);
    sessionAs(awa, 'collaborator', true);
    const closed = await request(createApp())
      .post(`/api/v1/tasks/${taskId}/applications`)
      .set('Cookie', 'taskd_session=test')
      .send({})
      .expect(409);
    expect(closed.body.error.code).toBe('TASK_NOT_OPEN');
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

function sessionAs(userId: string, role: string, profileCompleted = false): void {
  vi.spyOn(globalThis, 'fetch').mockResolvedValue({
    status: 200,
    ok: true,
    json: async () => ({ user_id: userId, role, profile_completed: profileCompleted }),
  } as unknown as Response);
}
