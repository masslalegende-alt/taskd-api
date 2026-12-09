import { Injectable } from '@nestjs/common';
import { ProblemException } from '../common/problem.exception.js';
import { sha256Hex } from '../utils/hash.js';
import type { VerifyEmailDto } from './dto/verify-email.dto.js';
import { EmailVerificationRepository } from './email-verification.repository.js';
import { UsersRepository } from './users.repository.js';

@Injectable()
export class EmailVerificationService {
  constructor(
    private readonly verifications: EmailVerificationRepository,
    private readonly users: UsersRepository,
  ) {}

  async verify(body: VerifyEmailDto): Promise<void> {
    const tokenHash = sha256Hex(body.token);

    await this.verifications.transaction(async (client) => {
      const token = await this.verifications.findValidToken(tokenHash, client);
      if (!token) {
        throw invalidToken();
      }
      await this.users.markEmailVerified(token.userId, client);
      await this.verifications.markTokenUsed(token.id, client);
    });
  }
}

function invalidToken(): ProblemException {
  return new ProblemException({
    code: 'INVALID_OR_EXPIRED_TOKEN',
    type: 'https://taskd.example/errors/invalid-or-expired-token',
    title: 'Jeton invalide ou expiré',
    status: 400,
    detail: 'Le lien de confirmation est invalide ou a expiré.',
  });
}
