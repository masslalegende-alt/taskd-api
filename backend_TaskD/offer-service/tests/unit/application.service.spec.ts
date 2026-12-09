import { describe, expect, it, vi } from 'vitest';
import { ApplicationService } from '../../src/services/application.service.js';

const collaboratorId = '22222222-2222-4222-8222-222222222222';
const taskId = '44444444-4444-4444-8444-444444444444';

const task = {
  id: taskId,
  offer_delegator_id: '11111111-1111-4111-8111-111111111111',
  status: 'published',
  deadline: new Date('2027-01-01T00:00:00Z'),
  places_count: 1,
  places_taken: 0,
  has_quiz: false,
  quiz_questions_count: 0,
};

const context = {
  id: '66666666-6666-4666-8666-666666666666',
  task_id: taskId,
  status: 'submitted',
  motivation_message: null,
  applied_at: new Date('2026-11-27T00:00:00Z'),
  quiz_score: null,
  agreed_amount: null,
  respond_before: null,
  collaborator_id: collaboratorId,
  full_name: 'Awa Hounkpe',
  title: 'Développeuse',
  avatar_path: null,
};

function fakeService(overrides: Record<string, unknown> = {}) {
  const applications = {
    findTask: vi.fn().mockResolvedValue(task),
    existsForTask: vi.fn().mockResolvedValue(false),
    findContext: vi.fn().mockResolvedValue(context),
    list: vi.fn().mockResolvedValue([]),
    ...overrides,
  };
  const writes = {
    create: vi.fn().mockResolvedValue({ applicationId: context.id }),
    withdraw: vi.fn().mockResolvedValue(true),
    respond: vi.fn().mockResolvedValue(true),
  };
  return {
    service: new ApplicationService(applications as never, writes as never),
    applications,
    writes,
  };
}

describe('ApplicationService', () => {
  it('refuse une candidature avec profil incomplet', async () => {
    const { service } = fakeService();
    await expect(
      service.apply(collaboratorId, false, taskId, {}),
    ).rejects.toMatchObject({ status: 403, code: 'PROFILE_INCOMPLETE' });
  });

  it('refuse de postuler à sa propre tâche', async () => {
    const { service } = fakeService();
    await expect(
      service.apply(task.offer_delegator_id, true, taskId, {}),
    ).rejects.toMatchObject({ status: 403, code: 'OWN_TASK' });
  });

  it('refuse une seconde candidature', async () => {
    const { service } = fakeService({ existsForTask: vi.fn().mockResolvedValue(true) });
    await expect(
      service.apply(collaboratorId, true, taskId, {}),
    ).rejects.toMatchObject({ status: 409, code: 'ALREADY_APPLIED' });
  });

  it('crée une candidature sans quiz au statut submitted', async () => {
    const { service, writes } = fakeService();
    const result = await service.apply(collaboratorId, true, taskId, {});
    expect(result.application.status).toBe('submitted');
    expect(result.quiz_attempt).toBeNull();
    expect(writes.create).toHaveBeenCalledWith(taskId, collaboratorId, undefined, false);
  });
});
