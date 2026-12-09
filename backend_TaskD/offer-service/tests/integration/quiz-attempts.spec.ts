import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { afterAll, afterEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../../src/app.js';
import { query } from '../../src/config/db.js';

const kofi = '11111111-1111-4111-8111-111111111111';
const awa = '22222222-2222-4222-8222-222222222222';
const yao = '33333333-3333-4333-8333-333333333333';
const prefix = `Attempt test ${randomUUID()}`;

afterEach(() => vi.restoreAllMocks());
afterAll(async () => {
  await query('DELETE FROM offer.offers WHERE name LIKE $1', [`${prefix}%`]);
});

describe('routes tentative de quiz', () => {
  it('enchaîne les questions, calcule le score et soumet la candidature', async () => {
    const taskId = await createPublishedTask('parcours');
    const application = await apply(taskId);
    const attemptId = application.quiz_attempt.id as string;
    const questions = await readQuestions(taskId);

    sessionAs(awa, 'collaborator', true);
    const first = await request(createApp())
      .get(`/api/v1/quiz-attempts/${attemptId}/current-question`)
      .set('Cookie', 'taskd_session=test')
      .expect(200);
    expect(first.body.current_index).toBe(1);
    expect(first.body.questions_count).toBe(2);
    expect(first.body.question.statement).toBe(questions[0]!.statement);
    expect(first.body.question.options[0]).not.toHaveProperty('is_correct');

    const answered = await request(createApp())
      .post(`/api/v1/quiz-attempts/${attemptId}/answers`)
      .set('Cookie', 'taskd_session=test')
      .send({
        question_id: questions[0]!.id,
        option_id: questions[0]!.correct,
      })
      .expect(200);
    expect(answered.body.current_index).toBe(2);

    const finished = await request(createApp())
      .post(`/api/v1/quiz-attempts/${attemptId}/answers`)
      .set('Cookie', 'taskd_session=test')
      .send({
        question_id: questions[1]!.id,
        option_id: questions[1]!.correct,
      })
      .expect(200);
    expect(finished.body.completed).toBe(true);
    expect(finished.body.result).toEqual({ score: 100, threshold: 50 });

    const context = await query<{ status: string }>(
      'SELECT status FROM offer.applications WHERE id = $1',
      [application.application.id],
    );
    expect(context.rows[0]!.status).toBe('submitted');

    const tests = await request(createApp())
      .get('/api/v1/me/quiz-attempts')
      .set('Cookie', 'taskd_session=test')
      .expect(200);
    expect(tests.body[0]).toMatchObject({
      id: attemptId,
      status: 'completed',
      score: 100,
    });
  });

  it('soumet automatiquement une tentative expirée sans réponse', async () => {
    const taskId = await createPublishedTask('expiration');
    const application = await apply(taskId);
    const attemptId = application.quiz_attempt.id as string;
    await query(
      `UPDATE offer.attempts
          SET expires_at = now() - interval '1 second'
        WHERE id = $1`,
      [attemptId],
    );

    sessionAs(awa, 'collaborator', true);
    const response = await request(createApp())
      .get(`/api/v1/quiz-attempts/${attemptId}/current-question`)
      .set('Cookie', 'taskd_session=test')
      .expect(200);
    expect(response.body.completed).toBe(true);
    expect(response.body.result.score).toBe(0);
  });

  it('refuse une question hors ordre et une option d’une autre question', async () => {
    const taskId = await createPublishedTask('ordre');
    const application = await apply(taskId);
    const attemptId = application.quiz_attempt.id as string;
    const questions = await readQuestions(taskId);

    sessionAs(awa, 'collaborator', true);
    const outOfOrder = await request(createApp())
      .post(`/api/v1/quiz-attempts/${attemptId}/answers`)
      .set('Cookie', 'taskd_session=test')
      .send({
        question_id: questions[1]!.id,
        option_id: questions[1]!.correct,
      })
      .expect(409);
    expect(outOfOrder.body.error.code).toBe('QUESTION_OUT_OF_ORDER');

    const wrongOption = await request(createApp())
      .post(`/api/v1/quiz-attempts/${attemptId}/answers`)
      .set('Cookie', 'taskd_session=test')
      .send({
        question_id: questions[0]!.id,
        option_id: questions[1]!.correct,
      })
      .expect(422);
    expect(wrongOption.body.error.code).toBe('INVALID_OPTION');
  });

  it('démarre l’invitation « Nouveau quiz » et protège la tentative', async () => {
    const taskId = await createPublishedTask('retest');
    const application = await apply(taskId);
    const firstAttempt = application.quiz_attempt.id as string;
    const applicationId = application.application.id as string;
    const questions = await readQuestions(taskId);

    sessionAs(awa, 'collaborator', true);
    await request(createApp())
      .post(`/api/v1/quiz-attempts/${firstAttempt}/answers`)
      .set('Cookie', 'taskd_session=test')
      .send({
        question_id: questions[0]!.id,
        option_id: questions[0]!.correct,
      })
      .expect(200);
    await request(createApp())
      .post(`/api/v1/quiz-attempts/${firstAttempt}/answers`)
      .set('Cookie', 'taskd_session=test')
      .send({
        question_id: questions[1]!.id,
        option_id: questions[1]!.correct,
      })
      .expect(200);

    sessionAs(kofi, 'delegator');
    await request(createApp())
      .post(`/api/v1/applications/${applicationId}/retest`)
      .set('Cookie', 'taskd_session=test')
      .expect(204);

    sessionAs(awa, 'collaborator', true);
    const started = await request(createApp())
      .post('/api/v1/quiz-attempts')
      .set('Cookie', 'taskd_session=test')
      .send({ application_id: applicationId })
      .expect(201);
    const stored = await query<{ attempt_number: number; status: string }>(
      'SELECT attempt_number, status FROM offer.attempts WHERE id = $1',
      [started.body.id],
    );
    expect(stored.rows[0]).toMatchObject({ attempt_number: 2, status: 'in_progress' });

    const state = await request(createApp())
      .get(`/api/v1/quiz-attempts/${started.body.id}/current-question`)
      .set('Cookie', 'taskd_session=test')
      .expect(200);
    expect(state.body.current_index).toBe(1);

    sessionAs(yao, 'collaborator', true);
    await request(createApp())
      .get(`/api/v1/quiz-attempts/${started.body.id}/current-question`)
      .set('Cookie', 'taskd_session=test')
      .expect(404);
    await request(createApp())
      .post('/api/v1/quiz-attempts')
      .set('Cookie', 'taskd_session=test')
      .send({ application_id: applicationId })
      .expect(404);
  });
});

interface QuizQuestionFixture {
  id: string;
  statement: string;
  correct: string;
}

async function apply(taskId: string): Promise<{
  application: { id: string };
  quiz_attempt: { id: string };
}> {
  sessionAs(awa, 'collaborator', true);
  const response = await request(createApp())
    .post(`/api/v1/tasks/${taskId}/applications`)
    .set('Cookie', 'taskd_session=test')
    .send({})
    .expect(201);
  expect(response.body.quiz_attempt).not.toBeNull();
  return response.body as {
    application: { id: string };
    quiz_attempt: { id: string };
  };
}

async function readQuestions(taskId: string): Promise<QuizQuestionFixture[]> {
  const questions = await query<{ id: string; statement: string }>(
    `SELECT qs.id, qs.statement
       FROM offer.questions qs
       JOIN offer.quizzes q ON q.id = qs.quiz_id
      WHERE q.task_id = $1
      ORDER BY qs.position`,
    [taskId],
  );
  const fixtures: QuizQuestionFixture[] = [];
  for (const question of questions.rows) {
    const options = await query<{ id: string; is_correct: boolean }>(
      `SELECT id, is_correct FROM offer.options
        WHERE question_id = $1 ORDER BY label`,
      [question.id],
    );
    fixtures.push({
      id: question.id,
      statement: question.statement,
      correct: options.rows.find((option) => option.is_correct)!.id,
    });
  }
  return fixtures;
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
    })
    .expect(200);
  await request(createApp())
    .put(`/api/v1/tasks/${task.body.id}/quiz`)
    .set('Cookie', 'taskd_session=test')
    .send({
      title: 'Quiz de test',
      questions: [
        {
          statement: 'Première question suffisamment longue ?',
          options: [
            { label: 'Bonne', is_correct: true },
            { label: 'Mauvaise', is_correct: false },
          ],
        },
        {
          statement: 'Deuxième question suffisamment longue ?',
          options: [
            { label: 'Bonne', is_correct: true },
            { label: 'Mauvaise', is_correct: false },
          ],
        },
      ],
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
