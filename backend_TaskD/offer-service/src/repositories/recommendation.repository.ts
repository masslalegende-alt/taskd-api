import type { QueryResultRow } from 'pg';
import { query } from '../config/db.js';

export interface RecommendationContextRow extends QueryResultRow {
  delegator_id: string;
  task_status: string;
  application_id: string | null;
  application_status: string | null;
}

export interface RecommendationRow extends QueryResultRow {
  id: string;
  task_id: string;
  author_id: string;
  subject_id: string;
  created_at: Date;
}

export class RecommendationRepository {
  async findContext(
    taskId: string,
    collaboratorId: string,
  ): Promise<RecommendationContextRow | undefined> {
    const result = await query<RecommendationContextRow>(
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
    authorId: string,
    subjectId: string,
  ): Promise<RecommendationRow | undefined> {
    // La contrainte d'unicité rend l'insertion sûre si deux appels arrivent ensemble.
    const result = await query<RecommendationRow>(
      `INSERT INTO offer.recommendations (task_id, author_id, subject_id)
       VALUES ($1, $2, $3)
       ON CONFLICT (task_id, author_id, subject_id) DO NOTHING
       RETURNING id, task_id, author_id, subject_id, created_at`,
      [taskId, authorId, subjectId],
    );
    return result.rows[0];
  }
}
