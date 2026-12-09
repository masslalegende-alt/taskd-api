import { Injectable } from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import type { PoolClient, QueryResultRow } from 'pg';
import { DatabaseService } from '../database/database.service.js';
import { sha256Hex } from '../utils/hash.js';

interface SessionRow extends QueryResultRow {
  userId: string;
}

@Injectable()
export class SessionsService {
  constructor(private readonly database: DatabaseService) {}

  async create(userId: string, client?: PoolClient): Promise<string> {
    const token = randomBytes(32).toString('base64url');
    const values = [userId, sha256Hex(token)];

    if (client) {
      await client.query(
        'INSERT INTO identity.sessions (user_id, token_hash) VALUES ($1, $2)',
        values,
      );
    } else {
      await this.database.query(
        'INSERT INTO identity.sessions (user_id, token_hash) VALUES ($1, $2)',
        values,
      );
    }
    return token;
  }

  async findAndRenew(token: string): Promise<{ userId: string } | undefined> {
    const result = await this.database.query<SessionRow>(
      `UPDATE identity.sessions
       SET last_activity_at = now()
       WHERE token_hash = $1
         AND invalidated_at IS NULL
         AND last_activity_at > now() - INTERVAL '7 days'
       RETURNING user_id AS "userId"`,
      [sha256Hex(token)],
    );
    return result.rows[0];
  }

  async revoke(token: string): Promise<void> {
    await this.database.query(
      `UPDATE identity.sessions
       SET invalidated_at = now()
       WHERE token_hash = $1 AND invalidated_at IS NULL`,
      [sha256Hex(token)],
    );
  }

  async revokeAllForUser(userId: string, client?: PoolClient): Promise<void> {
    const sql = `UPDATE identity.sessions
                 SET invalidated_at = now()
                 WHERE user_id = $1 AND invalidated_at IS NULL`;
    if (client) {
      await client.query(sql, [userId]);
    } else {
      await this.database.query(sql, [userId]);
    }
  }
}
