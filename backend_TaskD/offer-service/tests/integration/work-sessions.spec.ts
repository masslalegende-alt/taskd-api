import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { afterAll, afterEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../../src/app.js';
import { query } from '../../src/config/db.js';

const kofi = '11111111-1111-4111-8111-111111111111';
const yao = '33333333-3333-4333-8333-333333333333';
const awa = yao;
const prefix = `Work session ${randomUUID()}`;

afterEach(() => vi.restoreAllMocks());
afterAll(async () => {
  await query('DELETE FROM offer.offers WHERE name LIKE $1', [`${prefix}%`]);
});

describe('route POST /tasks/:task_id/work-sessions', () => {
  it('enregistre une session pour le délégueur propriétaire', async () => {
    const { taskId, applicationId } = await setup();
    sessionAs(kofi, 'delegator');

    const created = await request(createApp())
      .post(`/api/v1/tasks/${taskId}/work-sessions`)
      .set('Cookie', 'taskd_session=test')
      .send({ collaborator_id: awa, duration_minutes: 150 })
      .expect(201);
    expect(created.body).toMatchObject({
      task_id: taskId,
      application_id: applicationId,
      collaborator_id: awa,
      duration_minutes: 150,
    });
    expect(created.body.created_at).toBeTruthy();

    const duplicate = await request(createApp())
      .post(`/api/v1/tasks/${taskId}/work-sessions`)
      .set('Cookie', 'taskd_session=test')
      .send({ collaborator_id: awa, duration_minutes: 60 })
      .expect(409);
    expect(duplicate.body.error.code).toBe('WORK_SESSION_CONFLICT');
  });

  it('refuse un collaborateur et un délégueur non propriétaire', async () => {
    const { taskId } = await setup();

    sessionAs(awa, 'collaborator');
    await request(createApp())
      .post(`/api/v1/tasks/${taskId}/work-sessions`)
      .set('Cookie', 'taskd_session=test')
      .send({ collaborator_id: awa, duration_minutes: 60 })
      .expect(403);

    sessionAs(yao, 'delegator');
    await request(createApp())
      .post(`/api/v1/tasks/${taskId}/work-sessions`)
      .set('Cookie', 'taskd_session=test')
      .send({ collaborator_id: awa, duration_minutes: 60 })
      .expect(404);
  });

  it('valide les champs du corps', async () => {
    const { taskId } = await setup();
    sessionAs(kofi, 'delegator');

    await request(createApp())
      .post(`/api/v1/tasks/${taskId}/work-sessions`)
      .set('Cookie', 'taskd_session=test')
      .send({ collaborator_id: awa, duration_minutes: 0 })
      .expect(422);

    await request(createApp())
      .post(`/api/v1/tasks/${taskId}/work-sessions`)
      .set('Cookie', 'taskd_session=test')
      .send({ collaborator_id: 'pas-un-uuid', duration_minutes: 60 })
      .expect(422);
  });
});

async function setup(): Promise<{ taskId: string; applicationId: string }> {
  const offer = await query<{ id: string }>(
    `INSERT INTO offer.offers (delegator_id, name, budget_min, budget_max)
     VALUES ($1, $2, 1000, 2000) RETURNING id`,
    [kofi, `${prefix} offre`],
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
    [task.rows[0]!.id, awa],
  );
  return {
    taskId: task.rows[0]!.id,
    applicationId: application.rows[0]!.id,
  };
}

function sessionAs(userId: string, role: string): void {
  vi.spyOn(globalThis, 'fetch').mockResolvedValue({
    status: 200,
    ok: true,
    json: async () => ({ user_id: userId, role }),
  } as unknown as Response);
}
