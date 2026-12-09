import { describe, expect, it, vi } from 'vitest';
import { ProfileCounterService } from '../../src/services/profile-counter.service.js';

const userId = '22222222-2222-4222-8222-222222222222';

function fakeRepository() {
  return {
    findByCollaborator: vi.fn().mockResolvedValue({
      completed_tasks_count: 2,
      recommendations_count: 3,
      hours_worked: 12,
    }),
  };
}

describe('ProfileCounterService', () => {
  it('renvoie les compteurs du collaborateur', async () => {
    const repository = fakeRepository();
    const service = new ProfileCounterService(repository as never);

    expect(await service.getByCollaborator(userId)).toEqual({
      completed_tasks_count: 2,
      recommendations_count: 3,
      hours_worked: 12,
    });
    expect(repository.findByCollaborator).toHaveBeenCalledWith(userId);
  });
});
