import { afterEach, describe, expect, it, vi } from 'vitest';
import { QuizRepository } from '../../src/repositories/quiz.repository.js';
import { TaskRepository, type TaskWithOfferRow } from '../../src/repositories/task.repository.js';
import { TaskService } from '../../src/services/task.service.js';

const delegatorId = '11111111-1111-4111-8111-111111111111';
const offerId = '22222222-2222-4222-8222-222222222222';
const taskId = '44444444-4444-4444-8444-444444444444';
const skillId = '55555555-5555-4555-8555-555555555555';
const quizRepository = {
  isValid: vi.fn().mockResolvedValue(true),
} as unknown as QuizRepository;

afterEach(() => {
  vi.useRealTimers();
});

function future(): string {
  const date = new Date();
  date.setDate(date.getDate() + 3);
  return date.toISOString();
}

function taskRow(overrides: Partial<TaskWithOfferRow> = {}): TaskWithOfferRow {
  return {
    id: taskId,
    offer_id: offerId,
    name: 'Tâche de test',
    description: 'Description suffisamment longue pour passer la contrainte',
    deadline: new Date(future()),
    status: 'draft',
    required_level: null,
    budget_min: null,
    budget_max: null,
    places_count: 1,
    offer_currency: 'XOF',
    offer_delegator_id: delegatorId,
    ...overrides,
  };
}

function fakeRepository(
  overrides: Partial<TaskRepository> = {},
): TaskRepository {
  return {
    findOwnedOffer: vi.fn().mockResolvedValue({ id: offerId, currency: 'XOF' }),
    findWithOffer: vi.fn(),
    countByOffer: vi.fn().mockResolvedValue(0),
    nameExists: vi.fn().mockResolvedValue(false),
    skillsExist: vi.fn().mockResolvedValue(true),
    taskSkillIds: vi.fn().mockResolvedValue([skillId]),
    create: vi.fn().mockResolvedValue(taskRow()),
    update: vi.fn().mockResolvedValue(taskRow()),
    publish: vi.fn().mockResolvedValue(taskRow({ status: 'published' })),
    complete: vi.fn().mockResolvedValue(taskRow({ status: 'completed' })),
    skillsForTask: vi.fn().mockResolvedValue([]),
    attachmentsForTask: vi.fn().mockResolvedValue([]),
    applicationForTask: vi.fn().mockResolvedValue(undefined),
    hasQuiz: vi.fn().mockResolvedValue(false),
    ...overrides,
  } as unknown as TaskRepository;
}

describe('TaskService', () => {
  it('crée une tâche en brouillon', async () => {
    const repository = fakeRepository();
    const result = await new TaskService(repository, quizRepository).create(delegatorId, offerId, {
      name: 'Tâche de test',
      description: 'Description suffisamment longue pour passer la contrainte',
      deadline: future(),
    });

    expect(result.status).toBe('draft');
    expect(result.id).toBe(taskId);
  });

  it('refuse une deadline à demain matin passé', async () => {
    const repository = fakeRepository();
    await expect(
      new TaskService(repository, quizRepository).create(delegatorId, offerId, {
        name: 'Tâche de test',
        description: 'Description suffisamment longue pour passer la contrainte',
        deadline: '2020-01-01T00:00:00Z',
      }),
    ).rejects.toMatchObject({ status: 422, code: 'INVALID_TASK' });
  });

  it('accepte minuit UTC du lendemain comme deadline', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-11-27T23:30:00Z'));
    const repository = fakeRepository();
    const result = await new TaskService(repository, quizRepository).create(delegatorId, offerId, {
      name: 'Tâche de test',
      description: 'Description suffisamment longue pour passer la contrainte',
      deadline: '2026-11-28T00:00:00Z',
    });

    expect(result.status).toBe('draft');
  });

  it('refuse une deadline avant minuit UTC du lendemain', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-11-27T23:30:00Z'));
    const repository = fakeRepository();
    await expect(
      new TaskService(repository, quizRepository).create(delegatorId, offerId, {
        name: 'Tâche de test',
        description: 'Description suffisamment longue pour passer la contrainte',
        deadline: '2026-11-27T23:59:00Z',
      }),
    ).rejects.toMatchObject({
      status: 422,
      code: 'INVALID_TASK',
      details: [{ field: 'deadline', code: 'TOO_SOON' }],
    });
  });

  it('refuse un nom déjà utilisé dans l’offre', async () => {
    const repository = fakeRepository({
      nameExists: vi.fn().mockResolvedValue(true),
    });
    await expect(
      new TaskService(repository, quizRepository).create(delegatorId, offerId, {
        name: 'Tâche de test',
        description: 'Description suffisamment longue pour passer la contrainte',
        deadline: future(),
      }),
    ).rejects.toMatchObject({ status: 409, code: 'TASK_NAME_EXISTS' });
  });

  it('refuse la onzième tâche', async () => {
    const repository = fakeRepository({
      countByOffer: vi.fn().mockResolvedValue(10),
    });
    await expect(
      new TaskService(repository, quizRepository).create(delegatorId, offerId, {
        name: 'Tâche de test',
        description: 'Description suffisamment longue pour passer la contrainte',
        deadline: future(),
      }),
    ).rejects.toMatchObject({ status: 409, code: 'TOO_MANY_TASKS' });
  });

  it('refuse la publication d’une tâche incomplète', async () => {
    const repository = fakeRepository({
      findWithOffer: vi.fn().mockResolvedValue(taskRow()),
    });
    await expect(
      new TaskService(repository, quizRepository).publish(delegatorId, taskId),
    ).rejects.toMatchObject({ status: 422, code: 'INVALID_TASK' });
  });

  it('refuse la publication quand le quiz est invalide', async () => {
    const repository = fakeRepository({
      findWithOffer: vi.fn().mockResolvedValue(
        taskRow({
          required_level: 'intermediate',
          budget_min: 100,
          budget_max: 200,
        }),
      ),
    });
    const invalidQuiz = {
      isValid: vi.fn().mockResolvedValue(false),
    } as unknown as QuizRepository;
    await expect(
      new TaskService(repository, invalidQuiz).publish(delegatorId, taskId),
    ).rejects.toMatchObject({
      status: 422,
      details: [{ field: 'quiz', code: 'INVALID_QUIZ' }],
    });
  });

  it('publie une tâche complète', async () => {
    const repository = fakeRepository({
      findWithOffer: vi.fn().mockResolvedValue(
        taskRow({
          required_level: 'intermediate',
          budget_min: 100,
          budget_max: 200,
        }),
      ),
    });
    const result = await new TaskService(repository, quizRepository).publish(
      delegatorId,
      taskId,
    );
    expect(result.status).toBe('published');
  });

  it('clôture une tâche avec un patch status seulement', async () => {
    const repository = fakeRepository({
      findWithOffer: vi.fn().mockResolvedValue(taskRow()),
    });

    const result = await new TaskService(repository, quizRepository).update(
      delegatorId,
      taskId,
      { status: 'completed' },
    );

    expect(repository.complete).toHaveBeenCalledWith(taskId);
    expect(repository.update).not.toHaveBeenCalled();
    expect(result.status).toBe('completed');
  });
});
