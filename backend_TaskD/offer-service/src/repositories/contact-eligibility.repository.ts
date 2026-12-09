import type { QueryResultRow } from 'pg';
import { query } from '../config/db.js';

export interface ContactEligibilityRow extends QueryResultRow {
  has_application: boolean;
}

export interface ApplicationSummaryRow extends QueryResultRow {
  application_id: string | null;
  last_quiz_score: number | null;
}

const APPLICATION_EXISTS = `SELECT EXISTS (
                              SELECT 1
                                FROM offer.applications ap
                                JOIN offer.tasks t ON t.id = ap.task_id
                                JOIN offer.offers o ON o.id = t.offer_id
                               WHERE ap.collaborator_id = $1
                                 AND o.delegator_id = $2
                             ) AS has_application`;

const APPLICATION_SUMMARY = `SELECT ap.id AS application_id,
                                    (
                                      SELECT a.score
                                        FROM offer.attempts a
                                       WHERE a.application_id = ap.id
                                         AND a.status = 'completed'
                                       ORDER BY COALESCE(a.submitted_at, a.updated_at) DESC,
                                                a.attempt_number DESC
                                       LIMIT 1
                                    ) AS last_quiz_score
                               FROM offer.applications ap
                               JOIN offer.tasks t ON t.id = ap.task_id
                               JOIN offer.offers o ON o.id = t.offer_id
                              WHERE ap.collaborator_id = $1
                                AND o.delegator_id = $2
                                AND ap.task_id = $3
                              ORDER BY ap.created_at DESC
                              LIMIT 1`;

export class ContactEligibilityRepository {
  async hasApplication(
    collaboratorId: string,
    delegatorId: string,
  ): Promise<boolean> {
    // Le droit dépend des candidatures du schéma offer, pas d'une règle locale.
    const result = await query<ContactEligibilityRow>(APPLICATION_EXISTS, [
      collaboratorId,
      delegatorId,
    ]);
    return result.rows[0]?.has_application === true;
  }

  async findApplicationSummary(
    collaboratorId: string,
    delegatorId: string,
    taskId: string,
  ): Promise<ApplicationSummaryRow> {
    // Le score affiché est celui de la dernière tentative terminée pour cette tâche.
    const result = await query<ApplicationSummaryRow>(APPLICATION_SUMMARY, [
      collaboratorId,
      delegatorId,
      taskId,
    ]);
    return result.rows[0] ?? { application_id: null, last_quiz_score: null };
  }
}
