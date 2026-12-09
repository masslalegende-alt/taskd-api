import { Injectable } from '@nestjs/common';
import type { PoolClient, QueryResultRow } from 'pg';
import { DatabaseService } from '../database/database.service.js';
import type { RequestedRole } from './dto/register.dto.js';

export interface UserRow extends QueryResultRow {
  id: string;
  lastName: string;
  firstNames: string;
  username: string;
  profession: string;
  phone: string;
  email: string;
  passwordHash: string;
  role: RequestedRole;
  roles: RequestedRole[];
  activeRole: RequestedRole;
  profileCompleted: boolean;
  createdAt: Date;
  isSuspended: boolean;
}

@Injectable()
export class UsersRepository {
  constructor(private readonly database: DatabaseService) {}

  async create(
    values: {
      lastName: string;
      firstNames: string;
      username: string;
      phone: string;
      email: string;
      profession: string;
      passwordHash: string;
      role: RequestedRole;
    },
    client?: PoolClient,
  ): Promise<UserRow> {
    if (client) {
      return this.createWithClient(values, client);
    }
    return this.database.transaction((transactionClient) =>
      this.createWithClient(values, transactionClient),
    );
  }

  private async createWithClient(
    values: {
      lastName: string;
      firstNames: string;
      username: string;
      phone: string;
      email: string;
      profession: string;
      passwordHash: string;
      role: RequestedRole;
    },
    client: PoolClient,
  ): Promise<UserRow> {
    const result = await client.query<UserRow>(
      `INSERT INTO identity.users
         (last_name, first_name, username, phone_number, email,
          profession, password_hash, accepted_cgu_at, active_role)
       VALUES ($1, $2, $3, $4, $5, $6, $7, now(), $8)
       RETURNING id,
                 last_name AS "lastName",
                 first_name AS "firstNames",
                 username,
                 phone_number AS phone,
                 email,
                 profession,
                 password_hash AS "passwordHash",
                 active_role AS "activeRole",
                 created_at AS "createdAt",
                 is_suspended AS "isSuspended"`,
      [
        values.lastName,
        values.firstNames,
        values.username,
        values.phone,
        values.email,
        values.profession,
        values.passwordHash,
        values.role,
      ],
    );

    const user = result.rows[0];
    await client.query(
      'INSERT INTO identity.user_roles (user_id, role) VALUES ($1, $2)',
      [user.id, values.role],
    );

    return {
      ...user,
      role: values.role,
      // Le rôle demandé à l'inscription est le seul rôle inséré dans la transaction.
      roles: [values.role],
      profileCompleted: false,
    };
  }

  async findByIdentifier(identifier: string): Promise<UserRow | undefined> {
    const result = await this.database.query<UserRow>(
      `SELECT u.id,
              u.last_name AS "lastName",
              u.first_name AS "firstNames",
              u.username,
              u.phone_number AS phone,
              u.email,
              u.profession,
              u.password_hash AS "passwordHash",
               COALESCE(u.active_role, ur.role) AS role,
               ur.roles,
               u.active_role AS "activeRole",
              u.created_at AS "createdAt",
              u.is_suspended AS "isSuspended",
              CASE
                WHEN COALESCE(u.active_role, ur.role) <> 'collaborator' THEN false
                ELSE EXISTS (
                  SELECT 1
                    FROM identity.cvs cv
                   WHERE cv.user_id = u.id
                     AND EXISTS (SELECT 1 FROM identity.experiences e WHERE e.cv_id = cv.id)
                     AND EXISTS (SELECT 1 FROM identity.cv_skills cs WHERE cs.cv_id = cv.id)
                )
              END AS "profileCompleted"
       FROM identity.users u
        LEFT JOIN LATERAL (
          SELECT min(role) AS role,
                 COALESCE(array_agg(role ORDER BY role), '{}') AS roles
          FROM identity.user_roles
          WHERE user_id = u.id
        ) ur ON true
       WHERE lower(u.email) = lower($1)
          OR lower(u.username) = lower($1)
       LIMIT 1`,
      [identifier],
    );
    return result.rows[0];
  }

  async findById(userId: string): Promise<UserRow | undefined> {
    const result = await this.database.query<UserRow>(
      `SELECT u.id,
              u.last_name AS "lastName",
              u.first_name AS "firstNames",
              u.username,
              u.phone_number AS phone,
              u.email,
              u.profession,
              u.password_hash AS "passwordHash",
               COALESCE(u.active_role, ur.role) AS role,
               ur.roles,
               u.active_role AS "activeRole",
              u.created_at AS "createdAt",
              u.is_suspended AS "isSuspended",
              CASE
                WHEN COALESCE(u.active_role, ur.role) <> 'collaborator' THEN false
                ELSE EXISTS (
                  SELECT 1
                    FROM identity.cvs cv
                   WHERE cv.user_id = u.id
                     AND EXISTS (SELECT 1 FROM identity.experiences e WHERE e.cv_id = cv.id)
                     AND EXISTS (SELECT 1 FROM identity.cv_skills cs WHERE cs.cv_id = cv.id)
                )
              END AS "profileCompleted"
       FROM identity.users u
        LEFT JOIN LATERAL (
          SELECT min(role) AS role,
                 COALESCE(array_agg(role ORDER BY role), '{}') AS roles
          FROM identity.user_roles
          WHERE user_id = u.id
        ) ur ON true
       WHERE u.id = $1
       LIMIT 1`,
      [userId],
    );
    return result.rows[0];
  }

  async hasRole(userId: string, role: RequestedRole): Promise<boolean> {
    const result = await this.database.query<{ exists: boolean }>(
      'SELECT EXISTS (SELECT 1 FROM identity.user_roles WHERE user_id = $1 AND role = $2) AS exists',
      [userId, role],
    );
    return result.rows[0]?.exists === true;
  }

  async setActiveRole(
    userId: string,
    role: RequestedRole,
  ): Promise<UserRow | undefined> {
    await this.database.query(
      'UPDATE identity.users SET active_role = $2, updated_at = now() WHERE id = $1',
      [userId, role],
    );
    return this.findById(userId);
  }

  async updatePassword(
    userId: string,
    passwordHash: string,
    client: PoolClient,
  ): Promise<void> {
    await client.query(
      'UPDATE identity.users SET password_hash = $2, updated_at = now() WHERE id = $1',
      [userId, passwordHash],
    );
  }

  async markEmailVerified(userId: string, client: PoolClient): Promise<void> {
    await client.query(
      'UPDATE identity.users SET email_verified_at = now(), updated_at = now() WHERE id = $1',
      [userId],
    );
  }

  async suspend(userId: string): Promise<void> {
    await this.database.query(
      'UPDATE identity.users SET is_suspended = true, updated_at = now() WHERE id = $1',
      [userId],
    );
  }

  async isSuspended(userId: string): Promise<boolean> {
    const result = await this.database.query<{ is_suspended: boolean }>(
      'SELECT is_suspended FROM identity.users WHERE id = $1',
      [userId],
    );
    return result.rows[0]?.is_suspended === true;
  }
}
