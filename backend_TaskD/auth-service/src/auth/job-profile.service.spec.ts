import { describe, expect, it, vi } from 'vitest';
import type {
  JobProfile,
  JobProfileRepository,
} from './job-profile.repository.js';
import { JobProfileService } from './job-profile.service.js';
import type { UsersRepository } from './users.repository.js';

const id = '22222222-2222-4222-8222-222222222222';
const profile: JobProfile = { id, title: 'Node.js', rank: 1 };

function createService(count = 0, hasRole = true) {
  const profiles = {
    list: vi.fn(async () => [profile]),
    count: vi.fn(async () => count),
    create: vi.fn(async () => profile),
    findById: vi.fn(),
    updateTitle: vi.fn(async () => profile),
    remove: vi.fn(async () => true),
  } as unknown as JobProfileRepository;
  const users = {
    hasRole: vi.fn(async () => hasRole),
  } as unknown as UsersRepository;
  return { service: new JobProfileService(profiles, users), profiles, users };
}

describe('JobProfileService', () => {
  it('refuse un profil métier à un non-collaborateur', async () => {
    const { service, profiles } = createService(0, false);

    await expect(service.list(id)).rejects.toMatchObject({
      problem: { code: 'FORBIDDEN', status: 403 },
    });
    expect(profiles.list).not.toHaveBeenCalled();
  });

  it('refuse le sixième profil métier', async () => {
    const { service, profiles } = createService(5);

    await expect(service.create(id, 'React')).rejects.toMatchObject({
      problem: { code: 'JOB_PROFILE_LIMIT_REACHED', status: 409 },
    });
    expect(profiles.create).not.toHaveBeenCalled();
  });

  it('transforme un doublon PostgreSQL en erreur stable', async () => {
    const { service, profiles } = createService();
    vi.mocked(profiles.create).mockRejectedValueOnce({
      code: '23505',
      constraint: 'job_profiles_user_title_uq',
    });

    await expect(service.create(id, 'Node.js')).rejects.toMatchObject({
      problem: { code: 'JOB_PROFILE_TITLE_USED', status: 409 },
    });
  });

  it('signale un profil absent lors de la modification', async () => {
    const { service, profiles } = createService();
    vi.mocked(profiles.updateTitle).mockResolvedValueOnce(undefined);

    await expect(service.update(id, id, 'React')).rejects.toMatchObject({
      problem: { code: 'JOB_PROFILE_NOT_FOUND', status: 404 },
    });
  });

  it('supprime un profil existant', async () => {
    const { service, profiles } = createService();

    await expect(service.remove(id, id)).resolves.toBeUndefined();
    expect(profiles.remove).toHaveBeenCalledWith(id, id);
  });
});
