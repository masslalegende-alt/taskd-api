import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { afterAll, afterEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../../src/app.js';
import { query } from '../../src/config/db.js';

const kofi = '11111111-1111-4111-8111-111111111111';
const awa = '22222222-2222-4222-8222-222222222222';
const prefix = `Quiz test ${randomUUID()}`;

afterEach(() => vi.restoreAllMocks());
afterAll(async () => {
  await query('DELETE FROM offer.offers WHERE name LIKE $1', [`${prefix}%`]);
});

describe('routes quiz', () => {
  it('enregistre puis relit le quiz avec les bonnes réponses', async () => {
    sessionAs(kofi);
    const taskId = await createTask('lecture');
    const input = quiz();

    const saved = await request(createApp())
      .put(`/api/v1/tasks/${taskId}/quiz`)
      .set('Cookie', 'taskd_session=test')
      .send(input)
      .expect(200);
    expect(saved.body.questions[0].options[0].is_correct).toBe(true);
    expect(saved.body.locked).toBe(false);

    const read = await request(createApp())
      .get(`/api/v1/tasks/${taskId}/quiz`)
      .set('Cookie', 'taskd_session=test')
      .expect(200);
    expect(read.body).toEqual(saved.body);
  });

  it('refuse deux bonnes réponses', async () => {
    sessionAs(kofi);
    const taskId = await createTask('validation');
    const invalid = quiz();
    invalid.questions[0]!.options[0]!.is_correct = true;
    invalid.questions[0]!.options[1]!.is_correct = true;

    const response = await request(createApp())
      .put(`/api/v1/tasks/${taskId}/quiz`)
      .set('Cookie', 'taskd_session=test')
      .send(invalid)
      .expect(422);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('refuse une durée totale hors de 1 à 60 minutes', async () => {
    sessionAs(kofi);
    const taskId = await createTask('duree');

    const tooShort = quiz();
    tooShort.questions[0]!.duration_seconds = 30;
    const shortResponse = await request(createApp())
      .put(`/api/v1/tasks/${taskId}/quiz`)
      .set('Cookie', 'taskd_session=test')
      .send(tooShort)
      .expect(422);
    expect(shortResponse.body.error.details).toEqual([
      { field: 'body.questions', code: 'INVALID_VALUE' },
    ]);

    const tooLong = quiz();
    tooLong.questions[0]!.duration_seconds = 3601;
    await request(createApp())
      .put(`/api/v1/tasks/${taskId}/quiz`)
      .set('Cookie', 'taskd_session=test')
      .send(tooLong)
      .expect(422);
  });

  it('verrouille le quiz après le début d’une tentative', async () => {
    sessionAs(kofi);
    const taskId = await createTask('verrou');
    await request(createApp())
      .put(`/api/v1/tasks/${taskId}/quiz`)
      .set('Cookie', 'taskd_session=test')
      .send(quiz())
      .expect(200);

    const application = await query<{ id: string }>(
      `INSERT INTO offer.applications (task_id, collaborator_id, status)
       VALUES ($1, $2, 'pending_quiz') RETURNING id`,
      [taskId, awa],
    );
    await query(
      `INSERT INTO offer.attempts
         (application_id, attempt_number, status, started_at, expires_at)
       VALUES ($1, 1, 'in_progress', now(), now() + interval '15 minutes')`,
      [application.rows[0]!.id],
    );

    const response = await request(createApp())
      .put(`/api/v1/tasks/${taskId}/quiz`)
      .set('Cookie', 'taskd_session=test')
      .send(quiz())
      .expect(409);
    expect(response.body.error.code).toBe('QUIZ_LOCKED');
  });
});

function quiz() {
  return {
    title: 'Quiz de test',
    questions: [
      {
        statement: 'Quelle réponse est correcte ?',
        duration_seconds: 60,
        options: [
          { label: 'Bonne', is_correct: true },
          { label: 'Mauvaise', is_correct: false },
        ],
      },
    ],
  };
}

async function createTask(suffix: string): Promise<string> {
  const offer = await request(createApp())
    .post('/api/v1/offers')
    .set('Cookie', 'taskd_session=test')
    .send({
      name: `${prefix} ${suffix}`,
      budget: { currency: 'XOF', min: 1000, max: 2000 },
    })
    .expect(201);
  const date = new Date();
  date.setDate(date.getDate() + 3);
  const task = await request(createApp())
    .post(`/api/v1/offers/${offer.body.id}/tasks`)
    .set('Cookie', 'taskd_session=test')
    .send({
      name: `${prefix} tâche ${suffix}`,
      description: 'Description suffisamment longue pour passer la contrainte',
      deadline: date.toISOString(),
    })
    .expect(201);
  return task.body.id as string;
}

function sessionAs(userId: string): void {
  vi.spyOn(globalThis, 'fetch').mockResolvedValue({
    status: 200,
    ok: true,
    json: async () => ({ user_id: userId, role: 'delegator' }),
  } as unknown as Response);
}
