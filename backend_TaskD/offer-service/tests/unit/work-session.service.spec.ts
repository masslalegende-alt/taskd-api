import { describe, expect, it, vi } from 'vitest';
import { WorkSessionService } from '../../src/services/work-session.service.js';

const delegatorId = '11111111-1111-4111-8111-111111111111';
const collaboratorId = '22222222-2222-4222-8222-222222222222';
const taskId = '33333333-3333-4333-8333-333333333333';
const applicationId = '44444444-4444-4444-8444-444444444444';

const input = { collaborator_id: collaboratorId, duration_minutes: 150 };

function context(overrides = {}) {
  return {
    delegator_id: delegatorId,
    task_status: 'completed',
    application_id: applicationId,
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
        application_id: applicationId,
        collaborator_id: collaboratorId,
        duration_minutes: 150,
        created_at: new Date('2026-11-29T10:00:00Z'),
      };
  return {
    findContext: vi.fn().mockResolvedValue(found),
    create: vi.fn().mockResolvedValue(created),
  };
}

describe('WorkSessionService', () => {
  it('enregistre les minutes pour une candidature acceptée sur une tâche clôturée', async () => {
    const repository = fakeRepository();
    const service = new WorkSessionService(repository as never);

    const session = await service.create(delegatorId, taskId, input);

    expect(repository.findContext).toHaveBeenCalledWith(
      taskId,
      collaboratorId,
    );
    expect(repository.create).toHaveBeenCalledWith(
      taskId,
      applicationId,
      collaboratorId,
      150,
    );
    expect(session).toMatchObject({
      duration_minutes: 150,
      created_at: '2026-11-29T10:00:00.000Z',
    });
  });

  it('refuse une tâche qui n est pas clôturée', async () => {
    const repository = fakeRepository(context({ task_status: 'published' }));
    const service = new WorkSessionService(repository as never);

    await expect(
      service.create(delegatorId, taskId, input),
    ).rejects.toMatchObject({
      status: 409,
      code: 'WORK_SESSION_CONFLICT',
      details: [{ field: 'task', code: 'NOT_COMPLETED' }],
    });
    expect(repository.create).not.toHaveBeenCalled();
  });

  it('refuse une candidature non acceptée', async () => {
    const repository = fakeRepository(
      context({ application_status: 'submitted' }),
    );
    const service = new WorkSessionService(repository as never);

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
    const service = new WorkSessionService(repository as never);

    await expect(
      service.create(delegatorId, taskId, input),
    ).rejects.toMatchObject({ status: 404, code: 'TASK_NOT_FOUND' });
  });

  it('refuse une seconde session pour la même candidature', async () => {
    const repository = fakeRepository(context(), true);
    const service = new WorkSessionService(repository as never);

    await expect(
      service.create(delegatorId, taskId, input),
    ).rejects.toMatchObject({
      status: 409,
      details: [{ field: 'task_id', code: 'ALREADY_EXISTS' }],
    });
  });
});
