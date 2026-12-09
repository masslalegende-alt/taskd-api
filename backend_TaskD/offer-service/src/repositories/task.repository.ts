import { query, transaction } from '../config/db.js';
import type { QueryResultRow } from 'pg';
import type {
  ApplicationCountRow,
  AttachmentRow,
  OfferSkillRow,
  TaskRow,
} from './offer.repository.js';
import type { TaskStep1 } from '../schemas/task.schema.js';

export interface TaskWithOfferRow extends TaskRow {
  offer_currency: string;
  offer_delegator_id: string;
}

interface OfferCurrencyRow extends QueryResultRow {
  id: string;
  currency: string;
}

const TASK_COLUMNS = `id, offer_id, name, description, deadline, status,
                      required_level, budget_min, budget_max, places_count`;
const TASK_JOIN_COLUMNS = `t.id, t.offer_id, t.name, t.description, t.deadline,
                           t.status, t.required_level, t.budget_min,
                           t.budget_max, t.places_count`;

export class TaskRepository {
  async findOwnedOffer(
    delegatorId: string,
    offerId: string,
  ): Promise<OfferCurrencyRow | undefined> {
    const result = await query<OfferCurrencyRow>(
      `SELECT id, currency FROM offer.offers
        WHERE id = $1 AND delegator_id = $2
        LIMIT 1`,
      [offerId, delegatorId],
    );
    return result.rows[0];
  }

  async findWithOffer(taskId: string): Promise<TaskWithOfferRow | undefined> {
    const result = await query<TaskWithOfferRow>(
      `SELECT ${TASK_JOIN_COLUMNS}, o.currency AS offer_currency,
              o.delegator_id AS offer_delegator_id
         FROM offer.tasks t
         JOIN offer.offers o ON o.id = t.offer_id
        WHERE t.id = $1
        LIMIT 1`,
      [taskId],
    );
    return result.rows[0];
  }

  async countByOffer(offerId: string): Promise<number> {
    const result = await query<{ count: number }>(
      `SELECT count(*)::int AS count FROM offer.tasks WHERE offer_id = $1`,
      [offerId],
    );
    return result.rows[0]!.count;
  }

  async nameExists(
    offerId: string,
    name: string,
    excludeTaskId?: string,
  ): Promise<boolean> {
    const result = await query<{ exists: boolean }>(
      `SELECT EXISTS (
         SELECT 1 FROM offer.tasks
          WHERE offer_id = $1
            AND lower(name) = lower($2)
            AND (id IS DISTINCT FROM $3::uuid)
       ) AS exists`,
      [offerId, name, excludeTaskId ?? null],
    );
    return result.rows[0]!.exists;
  }

  async skillsExist(skillIds: string[]): Promise<boolean> {
    const result = await query<{ count: number }>(
      `SELECT count(*)::int AS count
         FROM offer.skills
        WHERE id = ANY($1::uuid[]) AND is_active`,
      [skillIds],
    );
    return result.rows[0]!.count === skillIds.length;
  }

  async taskSkillIds(taskId: string): Promise<string[]> {
    const result = await query<{ skill_id: string }>(
      `SELECT skill_id FROM offer.task_skills WHERE task_id = $1 ORDER BY skill_id`,
      [taskId],
    );
    return result.rows.map((row) => row.skill_id);
  }

  async create(offerId: string, input: TaskStep1): Promise<TaskRow> {
    const result = await query<TaskRow>(
      `INSERT INTO offer.tasks
         (offer_id, name, description, deadline)
       VALUES ($1, $2, $3, $4)
       RETURNING ${TASK_COLUMNS}`,
      [offerId, input.name, input.description, input.deadline],
    );
    return result.rows[0]!;
  }

  async update(
    taskId: string,
    values: {
      name: string;
      description: string;
      deadline: string;
      requiredLevel: string | null;
      budgetMin: number | null;
      budgetMax: number | null;
      placesCount: number;
      skillIds: string[];
    },
  ): Promise<TaskRow | undefined> {
    return transaction(async (client) => {
      const result = await client.query<TaskRow>(
        `UPDATE offer.tasks
            SET name = $2, description = $3, deadline = $4,
                required_level = $5, budget_min = $6, budget_max = $7,
                places_count = $8
          WHERE id = $1
          RETURNING ${TASK_COLUMNS}`,
        [
          taskId,
          values.name,
          values.description,
          values.deadline,
          values.requiredLevel,
          values.budgetMin,
          values.budgetMax,
          values.placesCount,
        ],
      );
      const row = result.rows[0];
      if (!row) return undefined;

      await client.query(
        `DELETE FROM offer.task_skills WHERE task_id = $1`,
        [taskId],
      );
      for (const skillId of values.skillIds) {
        await client.query(
          `INSERT INTO offer.task_skills (task_id, skill_id)
           VALUES ($1, $2)`,
          [taskId, skillId],
        );
      }
      return row;
    });
  }

  async publish(taskId: string): Promise<TaskRow | undefined> {
    const result = await query<TaskRow>(
      `UPDATE offer.tasks
          SET status = 'published', published_at = now()
        WHERE id = $1
          AND status = 'draft'
          AND name IS NOT NULL
          AND description IS NOT NULL
          AND deadline IS NOT NULL
          AND required_level IS NOT NULL
          AND budget_min IS NOT NULL
          AND budget_max IS NOT NULL
          AND EXISTS (
            SELECT 1 FROM offer.task_skills WHERE task_id = $1
          )
        RETURNING ${TASK_COLUMNS}`,
      [taskId],
    );
    return result.rows[0];
  }

  async complete(taskId: string): Promise<TaskRow | undefined> {
    // La clôture est idempotente : un second appel ne change pas la date initiale.
    const result = await query<TaskRow>(
      `UPDATE offer.tasks
          SET status = 'completed', completed_at = coalesce(completed_at, now())
        WHERE id = $1
        RETURNING ${TASK_COLUMNS}`,
      [taskId],
    );
    return result.rows[0];
  }

  async skillsForTask(taskId: string): Promise<OfferSkillRow[]> {
    const result = await query<OfferSkillRow>(
      `SELECT DISTINCT t.offer_id, t.id AS task_id, s.id, s.name,
              lower(s.name) AS sort_name
         FROM offer.task_skills ts
         JOIN offer.tasks t ON t.id = ts.task_id
         JOIN offer.skills s ON s.id = ts.skill_id
        WHERE ts.task_id = $1
        ORDER BY sort_name`,
      [taskId],
    );
    return result.rows;
  }

  async attachmentsForTask(taskId: string): Promise<AttachmentRow[]> {
    const result = await query<AttachmentRow>(
      `SELECT f.id, f.task_id, f.name, f.mime_type,
              f.size_bytes::int AS size_bytes
         FROM offer.files f
        WHERE f.task_id = $1
        ORDER BY f.name`,
      [taskId],
    );
    return result.rows;
  }

  async applicationForTask(
    taskId: string,
  ): Promise<ApplicationCountRow | undefined> {
    const result = await query<ApplicationCountRow>(
      `SELECT t.id AS task_id,
              count(a.id)::int AS count,
              count(a.id) FILTER (WHERE a.status = 'accepted')::int AS accepted_count
         FROM offer.tasks t
         LEFT JOIN offer.applications a ON a.task_id = t.id
        WHERE t.id = $1
        GROUP BY t.id`,
      [taskId],
    );
    return result.rows[0];
  }

  async hasQuiz(taskId: string): Promise<boolean> {
    const result = await query<{ exists: boolean }>(
      `SELECT EXISTS (SELECT 1 FROM offer.quizzes WHERE task_id = $1) AS exists`,
      [taskId],
    );
    return result.rows[0]!.exists;
  }
}
