import type { QueryResultRow } from 'pg';
import { query } from '../config/db.js';

export interface ApplicationRow extends QueryResultRow {
  id: string;
  task_id: string;
  status: string;
  motivation_message: string | null;
  applied_at: Date;
  quiz_score: number | null;
  agreed_amount: number | null;
  respond_before: Date | null;
  collaborator_id: string;
  full_name: string;
  title: string;
  avatar_path: string | null;
}

export interface ApplicationContextRow extends ApplicationRow {
  offer_delegator_id: string;
  task_status: string;
  deadline: Date;
  places_count: number;
  places_taken: number;
  has_quiz: boolean;
  has_retest: boolean;
}

export interface ApplicationTaskRow extends QueryResultRow {
  id: string;
  offer_delegator_id: string;
  status: string;
  deadline: Date;
  places_count: number;
  places_taken: number;
  has_quiz: boolean;
  quiz_questions_count: number;
}

export const APPLICATION_COLUMNS = `ap.id, ap.task_id, ap.status, ap.motivation_message,
                             ap.applied_at, ap.agreed_amount, ap.respond_before,
                             last_attempt.score AS quiz_score,
                             ap.collaborator_id,
                             u.first_name || ' ' || u.last_name AS full_name,
                             u.profession AS title,
                             u.avatar_path`;

export const APPLICATION_FROM = `FROM offer.applications ap`;

export const APPLICATION_JOIN = `JOIN identity.users u ON u.id = ap.collaborator_id
                          LEFT JOIN LATERAL (
                            SELECT a.score FROM offer.attempts a
                             WHERE a.application_id = ap.id
                               AND a.status = 'completed'
                             ORDER BY a.attempt_number DESC
                             LIMIT 1
                          ) last_attempt ON true`;

export class ApplicationRepository {
  async findTask(taskId: string): Promise<ApplicationTaskRow | undefined> {
    const result = await query<ApplicationTaskRow>(
      `SELECT t.id, o.delegator_id AS offer_delegator_id, t.status,
              t.deadline, t.places_count,
              (SELECT count(*)::int FROM offer.applications a
                WHERE a.task_id = t.id
                  AND a.status IN ('selected', 'accepted')) AS places_taken,
              EXISTS (SELECT 1 FROM offer.quizzes q WHERE q.task_id = t.id) AS has_quiz,
              (SELECT count(*)::int FROM offer.questions qs
                JOIN offer.quizzes q ON q.id = qs.quiz_id
                WHERE q.task_id = t.id) AS quiz_questions_count
         FROM offer.tasks t
         JOIN offer.offers o ON o.id = t.offer_id
        WHERE t.id = $1`,
      [taskId],
    );
    return result.rows[0];
  }

  async existsForTask(
    taskId: string,
    collaboratorId: string,
  ): Promise<boolean> {
    const result = await query<{ exists: boolean }>(
      `SELECT EXISTS (
         SELECT 1 FROM offer.applications
          WHERE task_id = $1 AND collaborator_id = $2
       ) AS exists`,
      [taskId, collaboratorId],
    );
    return result.rows[0]!.exists;
  }

  async findContext(
    applicationId: string,
  ): Promise<ApplicationContextRow | undefined> {
    const result = await query<ApplicationContextRow>(
      `SELECT ${APPLICATION_COLUMNS}, o.delegator_id AS offer_delegator_id,
              t.status AS task_status, t.deadline, t.places_count,
              (SELECT count(*)::int FROM offer.applications a
                WHERE a.task_id = t.id
                  AND a.status IN ('selected', 'accepted')) AS places_taken,
              EXISTS (SELECT 1 FROM offer.quizzes q WHERE q.task_id = t.id) AS has_quiz,
              EXISTS (SELECT 1 FROM offer.attempts a
                       WHERE a.application_id = ap.id
                         AND a.attempt_number = 2) AS has_retest
          ${APPLICATION_FROM}
          ${APPLICATION_JOIN}
          JOIN offer.tasks t ON t.id = ap.task_id
         JOIN offer.offers o ON o.id = t.offer_id
        WHERE ap.id = $1`,
      [applicationId],
    );
    return result.rows[0];
  }

  async list(
    taskId: string,
    includeRejected: boolean,
  ): Promise<ApplicationRow[]> {
    const result = await query<ApplicationRow>(
       `SELECT ${APPLICATION_COLUMNS}
          ${APPLICATION_FROM}
          ${APPLICATION_JOIN}
         WHERE ap.task_id = $1
          AND ap.status <> 'pending_quiz'
          AND ($2 OR ap.status NOT IN ('rejected', 'declined', 'withdrawn'))
        ORDER BY last_attempt.score DESC NULLS LAST, ap.applied_at ASC`,
      [taskId, includeRejected],
    );
    return result.rows;
  }
}
