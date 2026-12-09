import { describe, expect, it, vi } from 'vitest';
import { quizInputSchema } from '../../src/schemas/quiz.schema.js';
import { QuizService } from '../../src/services/quiz.service.js';

const delegatorId = '11111111-1111-4111-8111-111111111111';
const taskId = '44444444-4444-4444-8444-444444444444';

const validQuiz = {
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

function fakeService(replace?: ReturnType<typeof vi.fn>) {
  const tasks = {
    findWithOffer: vi.fn().mockResolvedValue({
      id: taskId,
      offer_delegator_id: delegatorId,
    }),
  };
  const quizzes = {
    find: vi.fn().mockResolvedValue({
      locked: false,
      rows: [
        {
          quiz_id: '77777777-7777-4777-8777-777777777777',
          title: 'Quiz de test',
          question_id: '88888888-8888-4888-8888-888888888888',
          statement: 'Quelle réponse est correcte ?',
          duration_seconds: 60,
          option_label: 'Bonne',
          is_correct: true,
        },
        {
          quiz_id: '77777777-7777-4777-8777-777777777777',
          title: 'Quiz de test',
          question_id: '88888888-8888-4888-8888-888888888888',
          statement: 'Quelle réponse est correcte ?',
          duration_seconds: 60,
          option_label: 'Mauvaise',
          is_correct: false,
        },
      ],
    }),
    replace: replace ?? vi.fn().mockResolvedValue({ locked: false, rows: [] }),
  };
  return new QuizService(quizzes as never, tasks as never);
}

describe('quizInputSchema', () => {
  it('refuse deux bonnes réponses', () => {
    const result = quizInputSchema.safeParse({
      title: 'Quiz',
      questions: [
        {
          statement: 'Une question suffisamment longue',
          options: [
            { label: 'A', is_correct: true },
            { label: 'B', is_correct: true },
          ],
        },
      ],
    });
    expect(result.success).toBe(false);
  });
});

describe('QuizService', () => {
  it('regroupe les options par question', async () => {
    const quiz = await fakeService().get(delegatorId, taskId);
    expect(quiz.questions).toHaveLength(1);
    expect(quiz.questions[0]?.options).toHaveLength(2);
    expect(quiz.locked).toBe(false);
  });

  it('refuse la modification quand un candidat a commencé', async () => {
    const service = fakeService(vi.fn().mockResolvedValue(undefined));
    await expect(service.save(delegatorId, taskId, validQuiz)).rejects.toMatchObject({
      status: 409,
      code: 'QUIZ_LOCKED',
    });
  });
});
