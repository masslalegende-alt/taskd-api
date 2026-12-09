import { Injectable } from '@nestjs/common';
import type { PoolClient } from 'pg';
import { DatabaseService } from '../database/database.service.js';

interface ResetTokenRow {
  id: string;
  userId: string;
}

@Injectable()
export class PasswordResetRepository {
  constructor(private readonly database: DatabaseService) {}

  async transaction<Result>(
    operation: (client: PoolClient) => Promise<Result>,
  ): Promise<Result> {
    return this.database.transaction(operation);
  }

  async findUserIdByEmail(email: string): Promise<string | undefined> {
    const result = await this.database.query<{ id: string }>(
      'SELECT id FROM identity.users WHERE email = $1',
      [email],
    );
    return result.rows[0]?.id;
  }

  async createToken(
    userId: string,
    tokenHash: string,
    expiresAt: Date,
    client?: PoolClient,
  ): Promise<void> {
    const values = [userId, tokenHash, expiresAt];
    const sql = `INSERT INTO identity.password_reset_tokens (user_id, token_hash, expires_at)
                 VALUES ($1, $2, $3)`;
    if (client) {
      await client.query(sql, values);
    } else {
      await this.database.query(sql, values);
    }
  }

  async findValidToken(
    tokenHash: string,
    client: PoolClient,
  ): Promise<ResetTokenRow | undefined> {
    const result = await client.query<ResetTokenRow>(
      `SELECT id, user_id AS "userId"
         FROM identity.password_reset_tokens
        WHERE token_hash = $1 AND used_at IS NULL AND expires_at > now()
        FOR UPDATE`,
      [tokenHash],
    );
    return result.rows[0];
  }

  async markTokenUsed(tokenId: string, client: PoolClient): Promise<void> {
    await client.query(
      'UPDATE identity.password_reset_tokens SET used_at = now() WHERE id = $1',
      [tokenId],
    );
  }
}
