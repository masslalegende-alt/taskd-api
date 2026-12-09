import { describe, expect, it, vi } from 'vitest';
import { QuizAttemptRepository, type AttemptRow } from '../../src/repositories/quiz-attempt.repository.js';
import { QuizAttemptService } from '../../src/services/quiz-attempt.service.js';

const collaboratorId = '22222222-2222-4222-8222-222222222222';
const attemptId = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const taskId = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const questionId = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
const optionId = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';

function row(overrides: Partial<AttemptRow> = {}): AttemptRow {
  return {
    id: attemptId,
    application_id: 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',
    collaborator_id: collaboratorId,
    attempt_number: 1,
    status: 'in_progress',
    started_at: new Date('2026-11-28T10:00:00Z'),
    expires_at: new Date('2026-11-28T10:02:00Z'),
    submitted_at: null,
    created_at: new Date('2026-11-28T10:00:00Z'),
    score: null,
    questions_count: 2,
    answered_count: 0,
    task_id: taskId,
    task_name: 'Tâche',
    task_status: 'published',
    task_deadline: new Date('2026-12-01T00:00:00Z'),
    offer_name: 'Offre',
    ...overrides,
  };
}

function fake(overrides: Record<string, unknown> = {}) {
  const repo = {
    findForUser: vi.fn().mockResolvedValue(row()),
    findInvitation: vi.fn().mockResolvedValue({
      application_id: row().application_id,
      application_status: 'pending_quiz',
      task_id: taskId,
      task_status: 'published',
      task_deadline: new Date('2026-12-01T00:00:00Z'),
      attempt_id: attemptId,
      attempt_status: 'in_progress',
      invited_expires_at: null,
    }),
    startInvited: vi.fn().mockResolvedValue(row()),
    listForUser: vi.fn().mockResolvedValue([]),
    findPublicQuestion: vi.fn().mockResolvedValue({
      id: questionId,
      position: 1,
      statement: 'Question publique ?',
      options: [{ id: optionId, label: 'Réponse A' }],
    }),
    finalizeIfExpired: vi.fn().mockResolvedValue(undefined),
    finalizeNow: vi.fn().mockResolvedValue(undefined),
    answer: vi.fn().mockResolvedValue({ kind: 'ok', row: row() }),
    ...overrides,
  };
  return new QuizAttemptService(repo as unknown as QuizAttemptRepository);
}

describe('QuizAttemptService', () => {
  it('ne renvoie jamais la bonne réponse au candidat', async () => {
    const state = await fake().currentQuestion(collaboratorId, attemptId);
    expect(state.current_index).toBe(1);
    expect(state.question?.options[0]).toEqual({
      id: optionId,
      label: 'Réponse A',
    });
    expect(state.question?.options[0]).not.toHaveProperty('is_correct');
  });

  it('renvoie le score calculé par le serveur avec le seuil indicatif', async () => {
    const state = await fake().currentQuestion(collaboratorId, attemptId);
    const service = fake({
      findForUser: vi.fn().mockResolvedValue(
        row({ status: 'completed', score: 67 }),
      ),
    });
    const result = await service.currentQuestion(collaboratorId, attemptId);
    expect(state.result).toBeNull();
    expect(result.result).toEqual({ score: 67, threshold: 50 });
  });

  it('refuse une réponse hors ordre', async () => {
    const service = fake({
      answer: vi.fn().mockResolvedValue({ kind: 'out_of_order' }),
    });
    await expect(
      service.answer(collaboratorId, attemptId, {
        question_id: questionId,
        option_id: optionId,
      }),
    ).rejects.toMatchObject({ status: 409, code: 'QUESTION_OUT_OF_ORDER' });
  });

  it('refuse une option appartenant à une autre question', async () => {
    const service = fake({
      answer: vi.fn().mockResolvedValue({ kind: 'invalid_option' }),
    });
    await expect(
      service.answer(collaboratorId, attemptId, {
        question_id: questionId,
        option_id: optionId,
      }),
    ).rejects.toMatchObject({ status: 422, code: 'INVALID_OPTION' });
  });

  it('termine la tentative à la dernière réponse', async () => {
    const service = fake({
      answer: vi.fn().mockResolvedValue({
        kind: 'ok',
        row: row({ status: 'completed', score: 100, answered_count: 2 }),
      }),
    });
    const state = await service.answer(collaboratorId, attemptId, {
      question_id: questionId,
      option_id: optionId,
    });
    expect(state.completed).toBe(true);
    expect(state.result?.score).toBe(100);
  });

  it('soumet automatiquement une tentative expirée', async () => {
    const service = fake({
      findForUser: vi.fn().mockResolvedValue(
        row({ expires_at: new Date('2020-01-01T00:00:00Z') }),
      ),
      finalizeIfExpired: vi.fn().mockResolvedValue(
        row({ status: 'completed', score: 50 }),
      ),
    });
    const state = await service.currentQuestion(collaboratorId, attemptId);
    expect(state.completed).toBe(true);
    expect(state.result?.score).toBe(50);
  });

  it('classe les tests en à passer, terminés et expirés', async () => {
    const service = fake({
      listForUser: vi.fn().mockResolvedValue([
        {
          id: attemptId,
          task_name: 'Tâche',
          offer_name: 'Offre',
          status: 'completed',
          score: 80,
          created_at: new Date('2026-11-27T10:00:00Z'),
          started_at: new Date('2026-11-27T10:00:00Z'),
          submitted_at: new Date('2026-11-27T10:02:00Z'),
          expires_at: new Date('2026-11-27T10:02:00Z'),
          task_status: 'published',
          task_deadline: new Date('2026-12-01T00:00:00Z'),
        },
        {
          id: '99999999-9999-4999-8999-999999999999',
          task_name: 'Tâche',
          offer_name: 'Offre',
          status: 'invited',
          score: null,
          created_at: new Date('2026-11-26T10:00:00Z'),
          started_at: null,
          submitted_at: null,
          expires_at: new Date('2020-01-01T00:00:00Z'),
          task_status: 'published',
          task_deadline: new Date('2026-12-01T00:00:00Z'),
        },
      ]),
    });
    const tests = await service.list(collaboratorId);
    expect(tests.map((test) => test.status)).toEqual(['completed', 'expired']);
    expect(tests[0]?.score).toBe(80);
    expect(tests[1]?.score).toBeNull();
  });
});
