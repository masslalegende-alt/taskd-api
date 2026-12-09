import { Injectable } from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import * as bcrypt from 'bcryptjs';
import {
  EMAIL_VERIFICATION_TOKEN_MS,
  LOGIN_FAILURE_LIMIT,
  LOGIN_LOCK_WINDOW_MS,
} from '../common/constants.js';
import { ProblemException } from '../common/problem.exception.js';
import { sha256Hex } from '../utils/hash.js';
import type { RegisterDto, RequestedRole } from './dto/register.dto.js';
import { EmailVerificationRepository } from './email-verification.repository.js';
import { InMemoryEmailSender } from './email-sender.js';
import { LoginAttemptsRepository } from './login-attempts.repository.js';
import type { LoginDto } from './dto/login.dto.js';
import type { ActiveRole } from './dto/active-role.dto.js';
import { SessionsService } from './sessions.service.js';
import { UsersRepository } from './users.repository.js';

export interface PublicUser {
  id: string;
  last_name: string;
  first_name: string;
  username: string;
  email: string;
  phone_number: string;
  profession: string;
  roles: RequestedRole[];
  profile_completed: boolean;
  avatar_url: null;
  unread_notifications: number;
  unread_messages: number;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly users: UsersRepository,
    private readonly sessions: SessionsService,
    private readonly loginAttempts: LoginAttemptsRepository,
    private readonly emailVerifications: EmailVerificationRepository,
    private readonly emailSender: InMemoryEmailSender,
  ) {}

  async register(body: RegisterDto): Promise<{
    user: PublicUser;
    sessionToken: string;
  }> {
    const email = body.email.trim().toLowerCase();
    const passwordHash = await bcrypt.hash(
      sha256Hex(body.password),
      12,
    );
    const suffix = randomBytes(4).toString('hex');
    const username =
      email.split('@')[0]?.replace(/[^a-zA-Z0-9]/g, '').slice(0, 35) ||
      `user${suffix}`;
    const verificationToken = randomBytes(32).toString('base64url');
    const verificationExpiresAt = new Date(
      Date.now() + EMAIL_VERIFICATION_TOKEN_MS,
    );

    try {
      // Tout ou rien : le compte, son jeton de confirmation ET sa session sont
      // créés dans la MÊME transaction. Si l'une des trois écritures échoue,
      // PostgreSQL annule les trois (une transaction = tout réussit ou rien).
      const result = await this.emailVerifications.transaction(async (client) => {
        const user = await this.users.create(
          {
            lastName: body.last_name,
            firstNames: body.first_name,
            username: `${username}${suffix}`.slice(0, 50),
            phone: body.phone_number,
            email,
            profession: body.profession,
            passwordHash,
            role: body.role,
          },
          client,
        );
        await this.emailVerifications.createToken(
          user.id,
          sha256Hex(verificationToken),
          verificationExpiresAt,
          client,
        );
        const sessionToken = await this.sessions.create(user.id, client);
        return { user, sessionToken };
      });
      await this.emailSender.sendEmailVerification(email, verificationToken);
      return {
        user: this.publicUser({ ...result.user, role: body.role }),
        sessionToken: result.sessionToken,
      };
    } catch (error) {
      if (this.isUniqueViolation(error)) {
        throw new ProblemException({
          code: 'EMAIL_ALREADY_USED',
          type: 'https://taskd.example/errors/email-already-used',
          title: 'Email déjà utilisé',
          status: 409,
          detail: 'Cet email est déjà associé à un compte.',
        });
      }
      throw error;
    }
  }

  async login(body: LoginDto): Promise<{
    user: PublicUser;
    sessionToken: string;
  }> {
    const identifier = body.identifier.trim().toLowerCase();
    const now = new Date();
    const filters = {
      identifier,
      since: new Date(now.getTime() - LOGIN_LOCK_WINDOW_MS),
    };
    const failures = await this.loginAttempts.countFailures(filters);
    if (failures >= LOGIN_FAILURE_LIMIT) {
      const oldest = await this.loginAttempts.oldestFailure(filters);
      const retryAfter = Math.max(
        1,
        Math.ceil(
          ((oldest?.getTime() ?? filters.since.getTime()) +
            LOGIN_LOCK_WINDOW_MS -
            now.getTime()) /
            1000,
        ),
      );
      await this.loginAttempts.record(identifier, null, false);
      throw new ProblemException({
        code: 'ACCOUNT_LOCKED',
        type: 'https://taskd.example/errors/account-locked',
        title: 'Compte temporairement bloqué',
        status: 429,
        detail: 'Trop de tentatives de connexion infructueuses.',
        headers: { 'Retry-After': String(retryAfter) },
      });
    }

    const user = await this.users.findByIdentifier(identifier);
    const passwordValid = user
      ? await bcrypt.compare(sha256Hex(body.password), user.passwordHash)
      : false;
    if (!user || !passwordValid) {
      await this.loginAttempts.record(identifier, user?.id ?? null, false);
      throw this.invalidCredentials();
    }
    if (user.isSuspended) {
      await this.loginAttempts.record(identifier, user.id, false);
      await this.sessions.revokeAllForUser(user.id);
      throw new ProblemException({
        code: 'ACCOUNT_SUSPENDED',
        type: 'https://taskd.example/errors/account-suspended',
        title: 'Compte suspendu',
        status: 403,
        detail: 'Ce compte est suspendu.',
      });
    }

    await this.loginAttempts.record(identifier, user.id, true);
    const sessionToken = await this.sessions.create(user.id);
    return { user: this.publicUser(user), sessionToken };
  }

  async me(userId: string): Promise<PublicUser> {
    const user = await this.users.findById(userId);
    if (!user) {
      throw this.invalidCredentials();
    }
    return this.publicUser(user);
  }

  async logout(token: string): Promise<void> {
    await this.sessions.revoke(token);
  }

  async setActiveRole(
    userId: string,
    role: ActiveRole,
  ): Promise<{ role: RequestedRole; activeRole: RequestedRole }> {
    if (!(await this.users.hasRole(userId, role))) {
      throw new ProblemException({
        code: 'ROLE_NOT_OWNED',
        type: 'https://taskd.example/errors/role-not-owned',
        title: 'Rôle non disponible',
        status: 403,
        detail: "Ce rôle n'est pas associé à votre compte.",
      });
    }

    const user = await this.users.setActiveRole(userId, role);
    if (!user) {
      throw this.invalidCredentials();
    }
    return { role: user.role, activeRole: role };
  }

  private publicUser(user: {
    id: string;
    lastName: string;
    firstNames: string;
    username: string;
    email: string;
    phone: string;
    profession: string;
    role: RequestedRole;
    roles: RequestedRole[];
    profileCompleted: boolean;
    createdAt: Date | string;
  }): PublicUser {
    return {
      id: user.id,
      last_name: user.lastName,
      first_name: user.firstNames,
      username: user.username,
      email: user.email,
      phone_number: user.phone,
      profession: user.profession,
      roles: user.roles,
      profile_completed: user.profileCompleted,
      avatar_url: null,
      unread_notifications: 0,
      unread_messages: 0,
    };
  }

  private invalidCredentials(): ProblemException {
    return new ProblemException({
      code: 'INVALID_CREDENTIALS',
      type: 'https://taskd.example/errors/invalid-credentials',
      title: 'Identifiants invalides',
      status: 401,
      detail: 'Email ou mot de passe incorrect.',
    });
  }

  private isUniqueViolation(error: unknown): boolean {
    return (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      (error as { code?: string }).code === '23505'
    );
  }
}
