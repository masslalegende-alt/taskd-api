import { describe, expect, it, vi } from 'vitest';
import { InternalService } from './internal.service.js';
import type { UsersRepository } from './users.repository.js';

const userId = '22222222-2222-4222-8222-222222222222';

function createService(
  found: unknown = { id: userId, role: 'collaborator', profileCompleted: false },
) {
  const users = {
    findById: vi.fn(async () => found),
  } as unknown as UsersRepository;
  return { service: new InternalService(users), users };
}

describe('InternalService', () => {
  it('renvoie l identifiant et le rôle actif de la session', async () => {
    const { service } = createService();

    await expect(service.getSession(userId)).resolves.toEqual({
      user_id: userId,
      role: 'collaborator',
      profile_completed: false,
    });
  });

  it('refuse une session dont le compte a disparu', async () => {
    const { service } = createService(null);

    await expect(service.getSession(userId)).rejects.toMatchObject({
      problem: { code: 'UNAUTHENTICATED', status: 401 },
    });
  });
});
