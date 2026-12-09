import { describe, expect, it, vi } from 'vitest';
import { RecommendationService } from '../../src/services/recommendation.service.js';

const delegatorId = '11111111-1111-4111-8111-111111111111';
const collaboratorId = '22222222-2222-4222-8222-222222222222';
const taskId = '33333333-3333-4333-8333-333333333333';

const input = { collaborator_id: collaboratorId };

function context(overrides = {}) {
  return {
    delegator_id: delegatorId,
    task_status: 'completed',
    application_id: '44444444-4444-4444-8444-444444444444',
    application_status: 'accepted',
    ...overrides,
  };
}

function fakeRepository(found = context(), duplicate = false) {
  const created = duplicate
    ? undefined
    : {
        id: '55555555-5555-4555-8555-555555555555',
        task_id: taskId,
        author_id: delegatorId,
        subject_id: collaboratorId,
        created_at: new Date('2026-11-29T10:00:00Z'),
      };
  return {
    findContext: vi.fn().mockResolvedValue(found),
    create: vi.fn().mockResolvedValue(created),
  };
}

describe('RecommendationService', () => {
  it('recommande le collaborateur d une tâche clôturée', async () => {
    const repository = fakeRepository();
    const service = new RecommendationService(repository as never);

    const recommendation = await service.create(delegatorId, taskId, input);

    expect(repository.create).toHaveBeenCalledWith(
      taskId,
      delegatorId,
      collaboratorId,
    );
    expect(recommendation).toMatchObject({
      author_id: delegatorId,
      subject_id: collaboratorId,
      created_at: '2026-11-29T10:00:00.000Z',
    });
  });

  it('refuse une tâche qui n est pas clôturée', async () => {
    const repository = fakeRepository(context({ task_status: 'published' }));
    const service = new RecommendationService(repository as never);

    await expect(
      service.create(delegatorId, taskId, input),
    ).rejects.toMatchObject({
      status: 409,
      code: 'RECOMMENDATION_CONFLICT',
      details: [{ field: 'task', code: 'NOT_COMPLETED' }],
    });
    expect(repository.create).not.toHaveBeenCalled();
  });

  it('refuse une candidature non acceptée', async () => {
    const repository = fakeRepository(
      context({ application_status: 'submitted' }),
    );
    const service = new RecommendationService(repository as never);

    await expect(
      service.create(delegatorId, taskId, input),
    ).rejects.toMatchObject({
      status: 409,
      details: [{ field: 'application', code: 'NOT_ACCEPTED' }],
    });
  });

  it('cache la tâche d un autre délégueur', async () => {
    const repository = fakeRepository(
      context({ delegator_id: '99999999-9999-4999-8999-999999999999' }),
    );
    const service = new RecommendationService(repository as never);

    await expect(
      service.create(delegatorId, taskId, input),
    ).rejects.toMatchObject({ status: 404, code: 'TASK_NOT_FOUND' });
  });

  it('refuse une recommandation déjà écrite', async () => {
    const repository = fakeRepository(context(), true);
    const service = new RecommendationService(repository as never);

    await expect(
      service.create(delegatorId, taskId, input),
    ).rejects.toMatchObject({
      status: 409,
      details: [{ field: 'task_id', code: 'ALREADY_EXISTS' }],
    });
  });
});
