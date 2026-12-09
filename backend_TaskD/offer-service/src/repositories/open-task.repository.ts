import type { QueryResultRow } from 'pg';
import { query } from '../config/db.js';
import type { AttachmentRow } from './offer.repository.js';

export interface OpenTaskRow extends QueryResultRow {
  id: string;
  name: string;
  description: string;
  deadline: Date;
  required_level: string | null;
  places_count: number;
  budget_min: number | null;
  budget_max: number | null;
  offer_currency: string;
  delegator_id: string;
  delegator_name: string;
  places_taken: number;
  already_applied: boolean;
  has_quiz: boolean;
  quiz_questions_count: number;
  created_at: Date;
}

export interface TaskSkillRow extends QueryResultRow {
  task_id: string;
  id: string;
  name: string;
}

const OPEN_CONDITIONS = `t.status = 'published'
                          AND t.deadline > now()
                          AND t.places_count > (
                            SELECT count(*)::int FROM offer.applications a
                             WHERE a.task_id = t.id
                               AND a.status IN ('selected', 'accepted')
                          )`;

const OPEN_COLUMNS = `t.id, t.name, t.description, t.deadline,
                      t.required_level, t.places_count, t.budget_min,
                      t.budget_max, t.created_at,
                       o.currency AS offer_currency,
                       o.delegator_id,
                       u.first_name || ' ' || u.last_name AS delegator_name,
                      (SELECT count(*)::int FROM offer.applications a
                        WHERE a.task_id = t.id
                          AND a.status IN ('selected', 'accepted')) AS places_taken,
                      EXISTS (SELECT 1 FROM offer.applications a
                               WHERE a.task_id = t.id
                                 AND a.collaborator_id = $1) AS already_applied,
                      EXISTS (SELECT 1 FROM offer.quizzes q
                               WHERE q.task_id = t.id) AS has_quiz,
                      (SELECT count(*)::int FROM offer.questions qs
                        JOIN offer.quizzes q ON q.id = qs.quiz_id
                        WHERE q.task_id = t.id) AS quiz_questions_count`;

export class OpenTaskRepository {
  async findOpen(
    collaboratorId: string,
    skillIds: string[],
  ): Promise<OpenTaskRow[]> {
    const result = await query<OpenTaskRow>(
      `SELECT ${OPEN_COLUMNS}
         FROM offer.tasks t
         JOIN offer.offers o ON o.id = t.offer_id
         JOIN identity.users u ON u.id = o.delegator_id
        WHERE ${OPEN_CONDITIONS}
          AND ($2::uuid[] IS NULL OR cardinality($2::uuid[]) = 0
               OR EXISTS (
                 SELECT 1 FROM offer.task_skills ts
                  WHERE ts.task_id = t.id
                    AND ts.skill_id = ANY($2::uuid[])
               ))
        ORDER BY t.created_at DESC, t.id DESC`,
      [collaboratorId, skillIds],
    );
    return result.rows;
  }

  async findOpenDetail(
    collaboratorId: string,
    taskId: string,
  ): Promise<OpenTaskRow | undefined> {
    const result = await query<OpenTaskRow>(
      `SELECT ${OPEN_COLUMNS}
         FROM offer.tasks t
         JOIN offer.offers o ON o.id = t.offer_id
         JOIN identity.users u ON u.id = o.delegator_id
        WHERE t.id = $2 AND ${OPEN_CONDITIONS}
        LIMIT 1`,
      [collaboratorId, taskId],
    );
    return result.rows[0];
  }

  async skillsForTasks(taskIds: string[]): Promise<TaskSkillRow[]> {
    const result = await query<TaskSkillRow>(
      `SELECT ts.task_id, s.id, s.name
         FROM offer.task_skills ts
         JOIN offer.skills s ON s.id = ts.skill_id
        WHERE ts.task_id = ANY($1::uuid[])
        ORDER BY lower(s.name)`,
      [taskIds],
    );
    return result.rows;
  }

  async attachmentsForTasks(taskIds: string[]): Promise<AttachmentRow[]> {
    const result = await query<AttachmentRow>(
      `SELECT id, task_id, name, mime_type,
              size_bytes::int AS size_bytes
         FROM offer.files
        WHERE task_id = ANY($1::uuid[])
        ORDER BY name`,
      [taskIds],
    );
    return result.rows;
  }
}
