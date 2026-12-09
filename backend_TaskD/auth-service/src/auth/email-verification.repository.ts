import { Injectable } from '@nestjs/common';
import type { PoolClient } from 'pg';
import { DatabaseService } from '../database/database.service.js';

interface VerificationTokenRow {
  id: string;
  userId: string;
}

@Injectable()
export class EmailVerificationRepository {
  constructor(private readonly database: DatabaseService) {}

  async transaction<Result>(
    operation: (client: PoolClient) => Promise<Result>,
  ): Promise<Result> {
    return this.database.transaction(operation);
  }

  async createToken(
    userId: string,
    tokenHash: string,
    expiresAt: Date,
    client: PoolClient,
  ): Promise<void> {
    await client.query(
      `INSERT INTO identity.email_verification_tokens
         (user_id, token_hash, expires_at)
       VALUES ($1, $2, $3)`,
      [userId, tokenHash, expiresAt],
    );
  }

  async findValidToken(
    tokenHash: string,
    client: PoolClient,
  ): Promise<VerificationTokenRow | undefined> {
    // FOR UPDATE : deux confirmations en parallèle avec le même lien ne doivent pas réussir.
    const result = await client.query<VerificationTokenRow>(
      `SELECT id, user_id AS "userId"
         FROM identity.email_verification_tokens
        WHERE token_hash = $1 AND used_at IS NULL AND expires_at > now()
        FOR UPDATE`,
      [tokenHash],
    );
    return result.rows[0];
  }

  async markTokenUsed(tokenId: string, client: PoolClient): Promise<void> {
    await client.query(
      'UPDATE identity.email_verification_tokens SET used_at = now() WHERE id = $1',
      [tokenId],
    );
  }
}
