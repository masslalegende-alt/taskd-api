import { Injectable } from '@nestjs/common';

export interface EmailSender {
  sendPasswordReset(email: string, token: string): Promise<void>;
  sendEmailVerification(email: string, token: string): Promise<void>;
}

// Pas de fournisseur mail en développement : on garde les liens en mémoire pour les tests.
// Le jeton n'est jamais journalisé, sinon il apparaîtrait dans les logs.
@Injectable()
export class InMemoryEmailSender implements EmailSender {
  readonly sent: { email: string; token: string }[] = [];
  readonly emailVerifications: { email: string; token: string }[] = [];

  async sendPasswordReset(email: string, token: string): Promise<void> {
    this.sent.push({ email, token });
  }

  async sendEmailVerification(email: string, token: string): Promise<void> {
    this.emailVerifications.push({ email, token });
  }
}
