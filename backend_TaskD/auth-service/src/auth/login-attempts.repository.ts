import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../database/database.service.js';

export interface LoginAttemptFilters {
  identifier: string;
  since: Date;
}

@Injectable()
export class LoginAttemptsRepository {
  constructor(private readonly database: DatabaseService) {}

  async countFailures({
    identifier,
    since,
  }: LoginAttemptFilters): Promise<number> {
    const result = await this.database.query<{ count: string }>(
      `SELECT count(*)::text AS count
         FROM identity.login_attempts
        WHERE identifier = $1 AND succeeded = false AND attempted_at >= $2`,
      [identifier, since],
    );
    return Number(result.rows[0]?.count ?? '0');
  }

  async oldestFailure({
    identifier,
    since,
  }: LoginAttemptFilters): Promise<Date | undefined> {
    const result = await this.database.query<{ attempted_at: Date }>(
      `SELECT min(attempted_at) AS attempted_at
         FROM identity.login_attempts
        WHERE identifier = $1 AND succeeded = false AND attempted_at >= $2`,
      [identifier, since],
    );
    return result.rows[0]?.attempted_at ?? undefined;
  }

  async record(
    identifier: string,
    userId: string | null,
    succeeded: boolean,
  ): Promise<void> {
    await this.database.query(
      `INSERT INTO identity.login_attempts (identifier, user_id, succeeded)
       VALUES ($1, $2, $3)`,
      [identifier, userId, succeeded],
    );
  }
}
