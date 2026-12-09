import { Injectable } from '@nestjs/common';
import type { QueryResultRow } from 'pg';
import { DatabaseService } from '../database/database.service.js';

export interface PublicUserRow extends QueryResultRow {
  userId: string;
  fullName: string;
  title: string | null;
  email: string;
  phone: string;
  isCollaborator: boolean;
}

@Injectable()
export class PublicProfileRepository {
  constructor(private readonly database: DatabaseService) {}

  async findUser(userId: string): Promise<PublicUserRow | undefined> {
    const result = await this.database.query<PublicUserRow>(
      `SELECT u.id AS "userId",
              u.first_name || ' ' || u.last_name AS "fullName",
              (
                SELECT jp.title
                  FROM identity.job_profiles jp
                 WHERE jp.user_id = u.id
                   AND jp.position = 1
               ) AS title,
               u.email,
               u.phone_number AS phone,
               EXISTS (
                SELECT 1
                  FROM identity.user_roles ur
                 WHERE ur.user_id = u.id
                   AND ur.role = 'collaborator'
              ) AS "isCollaborator"
         FROM identity.users u
        WHERE u.id = $1
        LIMIT 1`,
      [userId],
    );
    return result.rows[0];
  }
}
