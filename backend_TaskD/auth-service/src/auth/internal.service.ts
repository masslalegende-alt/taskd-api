import { Injectable } from '@nestjs/common';
import { ERROR_BASE, ProblemException } from '../common/problem.exception.js';
import type { RequestedRole } from './dto/register.dto.js';
import { UsersRepository } from './users.repository.js';

export interface InternalSession {
  user_id: string;
  role: RequestedRole;
  profile_completed: boolean;
}

@Injectable()
export class InternalService {
  constructor(private readonly users: UsersRepository) {}

  async getSession(userId: string): Promise<InternalSession> {
    const user = await this.users.findById(userId);
    if (!user) {
      throw unauthenticated();
    }
    return {
      user_id: user.id,
      role: user.role,
      profile_completed: user.profileCompleted,
    };
  }
}

function unauthenticated(): ProblemException {
  return new ProblemException({
    code: 'UNAUTHENTICATED',
    type: `${ERROR_BASE}unauthenticated`,
    title: 'Authentification requise',
    status: 401,
    detail: 'Une session valide est requise.',
  });
}
