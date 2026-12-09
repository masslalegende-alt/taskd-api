import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthService } from './auth.service.js';
import type { EmailVerificationRepository } from './email-verification.repository.js';
import type { InMemoryEmailSender } from './email-sender.js';
import type { LoginAttemptsRepository } from './login-attempts.repository.js';
import type { SessionsService } from './sessions.service.js';
import type { UserRow, UsersRepository } from './users.repository.js';

const { compareMock } = vi.hoisted(() => ({
  compareMock: vi.fn(async () => true),
}));

vi.mock('bcryptjs', () => ({
  hash: vi.fn(async () => 'hash'),
  compare: compareMock,
}));

const users = {
  findByIdentifier: vi.fn(),
  findById: vi.fn(),
  create: vi.fn(),
  hasRole: vi.fn(),
  setActiveRole: vi.fn(),
} as unknown as UsersRepository;

const sessions = {
  create: vi.fn(async () => 'token'),
  revoke: vi.fn(),
  revokeAllForUser: vi.fn(),
} as unknown as SessionsService;

const attempts = {
  countFailures: vi.fn(),
  oldestFailure: vi.fn(),
  record: vi.fn(),
} as unknown as LoginAttemptsRepository;

const verifications = {
  transaction: vi.fn(
    async (operation: (client: unknown) => Promise<unknown>) => operation({}),
  ),
  createToken: vi.fn(),
} as unknown as EmailVerificationRepository;

const emailSender = {
  sendEmailVerification: vi.fn(),
  sendPasswordReset: vi.fn(),
} as unknown as InMemoryEmailSender;

const service = new AuthService(
  users,
  sessions,
  attempts,
  verifications,
  emailSender,
);

function user(): UserRow {
  return {
    id: '22222222-2222-4222-8222-222222222222',
    lastName: 'Hounkpe',
    firstNames: 'Awa',
    username: 'awa.hounkpe',
    profession: 'Développeuse front-end',
    phone: '+22997000002',
    email: 'awa@example.com',
    passwordHash: 'hash',
    role: 'collaborator',
    activeRole: 'collaborator',
    profileCompleted: false,
    createdAt: new Date('2026-11-25T10:00:00Z'),
    isSuspended: false,
  };
}

describe('AuthService — verrouillage de la connexion', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(attempts.countFailures).mockResolvedValue(0);
    vi.mocked(users.findByIdentifier).mockResolvedValue(user());
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('enregistre une tentative réussie et normalise l identifiant', async () => {
    await service.login({
      identifier: '  AWA@example.com ',
      password: 'Motdepasse2026',
    });

    expect(attempts.record).toHaveBeenCalledWith(
      'awa@example.com',
      user().id,
      true,
    );
  });

  it('enregistre un échec quand le mot de passe est faux', async () => {
    compareMock.mockResolvedValueOnce(false);

    await expect(
      service.login({ identifier: 'awa@example.com', password: 'faux' }),
    ).rejects.toMatchObject({ problem: { code: 'INVALID_CREDENTIALS' } });
    expect(attempts.record).toHaveBeenCalledWith(
      'awa@example.com',
      user().id,
      false,
    );
  });

  it('révoque les sessions d un compte suspendu', async () => {
    vi.mocked(users.findByIdentifier).mockResolvedValue({
      ...user(),
      isSuspended: true,
    });

    await expect(
      service.login({ identifier: 'awa@example.com', password: 'Motdepasse2026' }),
    ).rejects.toMatchObject({ problem: { code: 'ACCOUNT_SUSPENDED' } });
    expect(sessions.revokeAllForUser).toHaveBeenCalledWith(user().id);
  });

  it('bloque après 5 échecs et calcule Retry-After depuis le plus ancien', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-11-25T10:00:00Z'));
    vi.mocked(attempts.countFailures).mockResolvedValue(5);
    vi.mocked(attempts.oldestFailure).mockResolvedValue(
      new Date('2026-11-25T09:50:00Z'),
    );

    await expect(
      service.login({ identifier: 'awa@example.com', password: 'faux' }),
    ).rejects.toMatchObject({
      problem: {
        code: 'ACCOUNT_LOCKED',
        status: 429,
        headers: { 'Retry-After': '300' },
      },
    });
    expect(attempts.record).toHaveBeenCalledWith(
      'awa@example.com',
      null,
      false,
    );
  });
});
