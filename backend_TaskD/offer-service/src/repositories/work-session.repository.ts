import type { QueryResultRow } from 'pg';
import { query } from '../config/db.js';

export interface WorkSessionContextRow extends QueryResultRow {
  delegator_id: string;
  task_status: string;
  application_id: string | null;
  application_status: string | null;
}

export interface WorkSessionRow extends QueryResultRow {
  id: string;
  task_id: string;
  application_id: string;
  collaborator_id: string;
  duration_minutes: number;
  created_at: Date;
}

export class WorkSessionRepository {
  async findContext(
    taskId: string,
    collaboratorId: string,
  ): Promise<WorkSessionContextRow | undefined> {
    const result = await query<WorkSessionContextRow>(
      `SELECT o.delegator_id,
              t.status AS task_status,
              ap.id AS application_id,
              ap.status AS application_status
         FROM offer.tasks t
         JOIN offer.offers o ON o.id = t.offer_id
         LEFT JOIN offer.applications ap
                ON ap.task_id = t.id
               AND ap.collaborator_id = $2
        WHERE t.id = $1
        LIMIT 1`,
      [taskId, collaboratorId],
    );
    return result.rows[0];
  }

  async create(
    taskId: string,
    applicationId: string,
    collaboratorId: string,
    durationMinutes: number,
  ): Promise<WorkSessionRow | undefined> {
    // ON CONFLICT rend l'insertion sûre si deux appels arrivent en même temps.
    const result = await query<WorkSessionRow>(
      `INSERT INTO offer.work_sessions
         (task_id, application_id, collaborator_id, duration_minutes)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (task_id, application_id) DO NOTHING
       RETURNING id, task_id, application_id, collaborator_id,
                 duration_minutes, created_at`,
      [taskId, applicationId, collaboratorId, durationMinutes],
    );
    return result.rows[0];
  }
}
