import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import type { Request } from 'express';
import { ProblemException } from '../common/problem.exception.js';
import { SessionsService } from './sessions.service.js';
import { UsersRepository } from './users.repository.js';

export interface AuthenticatedRequest extends Request {
  userId: string;
  sessionToken: string;
}

@Injectable()
export class SessionGuard implements CanActivate {
  constructor(
    private readonly sessionsService: SessionsService,
    private readonly users: UsersRepository,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const token: unknown = request.cookies?.taskd_session;

    if (typeof token !== 'string') {
      throw unauthenticated();
    }

    const session = await this.sessionsService.findAndRenew(token);
    if (!session) {
      throw unauthenticated();
    }
    // Un compte suspendu doit perdre ses sessions déjà ouvertes, pas seulement le login.
    if (await this.users.isSuspended(session.userId)) {
      await this.sessionsService.revokeAllForUser(session.userId);
      throw suspended();
    }

    request.userId = session.userId;
    request.sessionToken = token;
    return true;
  }
}

function unauthenticated(): ProblemException {
  return new ProblemException({
    code: 'UNAUTHENTICATED',
    type: 'https://taskd.example/errors/unauthenticated',
    title: 'Authentification requise',
    status: 401,
    detail: 'Une session valide est requise.',
  });
}

function suspended(): ProblemException {
  return new ProblemException({
    code: 'ACCOUNT_SUSPENDED',
    type: 'https://taskd.example/errors/account-suspended',
    title: 'Compte suspendu',
    status: 403,
    detail: 'Ce compte est suspendu.',
  });
}
