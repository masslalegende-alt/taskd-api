import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../database/database.service.js';

export interface JobProfile {
  id: string;
  title: string;
  rank: number;
}

@Injectable()
export class JobProfileRepository {
  constructor(private readonly database: DatabaseService) {}

  async list(userId: string): Promise<JobProfile[]> {
    const result = await this.database.query<JobProfile>(
      `SELECT id, title, position AS rank
         FROM identity.job_profiles
        WHERE user_id = $1
        ORDER BY position`,
      [userId],
    );
    return result.rows;
  }

  async count(userId: string): Promise<number> {
    const result = await this.database.query<{ count: number }>(
      'SELECT count(*)::int AS count FROM identity.job_profiles WHERE user_id = $1',
      [userId],
    );
    return result.rows[0]?.count ?? 0;
  }

  async create(userId: string, title: string): Promise<JobProfile> {
    // La position est calculée dans la transaction : deux ajouts en parallèle ne prennent pas la même place.
    return this.database.transaction(async (client) => {
      const positionResult = await client.query<{ next_position: number }>(
        `SELECT COALESCE(MAX(position), 0) + 1 AS next_position
           FROM identity.job_profiles
          WHERE user_id = $1`,
        [userId],
      );
      const position = positionResult.rows[0]?.next_position ?? 1;
      const inserted = await client.query<JobProfile>(
        `INSERT INTO identity.job_profiles (user_id, title, position)
         VALUES ($1, $2, $3)
         RETURNING id, title, position AS rank`,
        [userId, title, position],
      );
      return inserted.rows[0]!;
    });
  }

  async findById(userId: string, id: string): Promise<JobProfile | undefined> {
    const result = await this.database.query<JobProfile>(
      `SELECT id, title, position AS rank
         FROM identity.job_profiles
        WHERE user_id = $1 AND id = $2`,
      [userId, id],
    );
    return result.rows[0];
  }

  async updateTitle(
    userId: string,
    id: string,
    title: string,
  ): Promise<JobProfile | undefined> {
    const result = await this.database.query<JobProfile>(
      `UPDATE identity.job_profiles
          SET title = $3
        WHERE user_id = $1 AND id = $2
        RETURNING id, title, position AS rank`,
      [userId, id, title],
    );
    return result.rows[0];
  }

  async remove(userId: string, id: string): Promise<boolean> {
    // Tout ou rien : on supprime puis on comble le trou pour garder les rangs 1, 2, 3...
    return this.database.transaction(async (client) => {
      const deleted = await client.query<{ position: number }>(
        `DELETE FROM identity.job_profiles
          WHERE user_id = $1 AND id = $2
          RETURNING position`,
        [userId, id],
      );
      const position = deleted.rows[0]?.position;
      if (position === undefined) {
        return false;
      }
      await client.query(
        `UPDATE identity.job_profiles
            SET position = position - 1
          WHERE user_id = $1 AND position > $2`,
        [userId, position],
      );
      return true;
    });
  }
}
