import type { QueryResultRow } from 'pg';
import { query } from '../config/db.js';

export interface ProfileCountersRow extends QueryResultRow {
  completed_tasks_count: number;
  recommendations_count: number;
  hours_worked: number;
}

const PROFILE_COUNTERS = `SELECT (
                            SELECT count(DISTINCT t.id)::int
                              FROM offer.applications ap
                              JOIN offer.tasks t ON t.id = ap.task_id
                             WHERE ap.collaborator_id = $1
                               AND ap.status = 'accepted'
                               AND t.status = 'completed'
                          ) AS completed_tasks_count,
                          (
                            SELECT count(*)::int
                              FROM offer.recommendations r
                             WHERE r.subject_id = $1
                          ) AS recommendations_count,
                          (
                            SELECT coalesce(sum(ws.duration_minutes) / 60, 0)::int
                              FROM offer.work_sessions ws
                             WHERE ws.collaborator_id = $1
                          ) AS hours_worked`;

export class ProfileCounterRepository {
  async findByCollaborator(userId: string): Promise<ProfileCountersRow> {
    // Un seul paramètre évite d'envoyer trois fois la même valeur à PostgreSQL.
    const result = await query<ProfileCountersRow>(PROFILE_COUNTERS, [userId]);
    return (
      result.rows[0] ?? {
        completed_tasks_count: 0,
        recommendations_count: 0,
        hours_worked: 0,
      }
    );
  }
}
