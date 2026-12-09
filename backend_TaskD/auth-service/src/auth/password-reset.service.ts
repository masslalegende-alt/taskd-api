import { Injectable } from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import * as bcrypt from 'bcryptjs';
import { PASSWORD_RESET_TOKEN_MS } from '../common/constants.js';
import { ProblemException } from '../common/problem.exception.js';
import { sha256Hex } from '../utils/hash.js';
import type { ForgotPasswordDto } from './dto/forgot-password.dto.js';
import type { ResetPasswordDto } from './dto/reset-password.dto.js';
import { InMemoryEmailSender } from './email-sender.js';
import { PasswordResetRepository } from './password-reset.repository.js';
import { SessionsService } from './sessions.service.js';
import { UsersRepository } from './users.repository.js';

@Injectable()
export class PasswordResetService {
  constructor(
    private readonly resets: PasswordResetRepository,
    private readonly users: UsersRepository,
    private readonly sessions: SessionsService,
    private readonly emailSender: InMemoryEmailSender,
  ) {}

  async forgot(body: ForgotPasswordDto): Promise<void> {
    const userId = await this.resets.findUserIdByEmail(body.email);
    if (!userId) {
      return;
    }
    const token = randomBytes(32).toString('base64url');
    const expiresAt = new Date(Date.now() + PASSWORD_RESET_TOKEN_MS);
    await this.resets.createToken(userId, sha256Hex(token), expiresAt);
    await this.emailSender.sendPasswordReset(body.email, token);
  }

  async reset(body: ResetPasswordDto): Promise<void> {
    const tokenHash = sha256Hex(body.token);
    const passwordHash = await bcrypt.hash(sha256Hex(body.new_password), 12);

    await this.resets.transaction(async (client) => {
      // Verrouiller la ligne du jeton évite deux réinitialisations simultanées avec le même lien.
      const token = await this.resets.findValidToken(tokenHash, client);
      if (!token) {
        throw invalidToken();
      }
      await this.users.updatePassword(token.userId, passwordHash, client);
      await this.resets.markTokenUsed(token.id, client);
      await this.sessions.revokeAllForUser(token.userId, client);
    });
  }
}

function invalidToken(): ProblemException {
  return new ProblemException({
    code: 'INVALID_OR_EXPIRED_TOKEN',
    type: 'https://taskd.example/errors/invalid-or-expired-token',
    title: 'Jeton invalide ou expiré',
    status: 400,
    detail: 'Le lien de réinitialisation est invalide ou a expiré.',
  });
}
