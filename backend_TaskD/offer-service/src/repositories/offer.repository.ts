import type { QueryResultRow } from 'pg';
import { query } from '../config/db.js';
import type { OfferInput } from '../schemas/offer.schema.js';

export interface OfferRow extends QueryResultRow {
  id: string;
  delegator_id: string;
  name: string;
  description: string | null;
  status: 'draft' | 'published';
  currency: string;
  budget_min: number;
  budget_max: number;
  published_at: Date | null;
  created_at: Date;
}

export interface TaskRow extends QueryResultRow {
  id: string;
  offer_id: string;
  name: string;
  description: string;
  deadline: Date;
  status: string;
  required_level: string | null;
  budget_min: number | null;
  budget_max: number | null;
  places_count: number;
}

export interface OfferSkillRow extends QueryResultRow {
  offer_id: string;
  task_id: string;
  id: string;
  name: string;
}

export interface ApplicationCountRow extends QueryResultRow {
  task_id: string;
  count: number;
  accepted_count: number;
}

export interface AttachmentRow extends QueryResultRow {
  id: string;
  task_id: string;
  name: string;
  mime_type: string;
  size_bytes: number;
}

const OFFER_COLUMNS = `id, delegator_id, name, description, status, currency,
                      budget_min, budget_max, published_at, created_at`;

export class OfferRepository {
  async create(delegatorId: string, input: OfferInput): Promise<OfferRow> {
    const result = await query<OfferRow>(
      `INSERT INTO offer.offers
         (delegator_id, name, description, currency, budget_min, budget_max)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING ${OFFER_COLUMNS}`,
      [
        delegatorId,
        input.name,
        input.description ?? null,
        input.budget.currency,
        input.budget.min,
        input.budget.max,
      ],
    );
    return result.rows[0]!;
  }

  async findAll(delegatorId: string): Promise<OfferRow[]> {
    const result = await query<OfferRow>(
      `SELECT ${OFFER_COLUMNS}
         FROM offer.offers
        WHERE delegator_id = $1
        ORDER BY created_at DESC, id DESC`,
      [delegatorId],
    );
    return result.rows;
  }

  async findOwned(
    delegatorId: string,
    offerId: string,
  ): Promise<OfferRow | undefined> {
    const result = await query<OfferRow>(
      `SELECT ${OFFER_COLUMNS}
         FROM offer.offers
        WHERE delegator_id = $1 AND id = $2
        LIMIT 1`,
      [delegatorId, offerId],
    );
    return result.rows[0];
  }

  async update(
    delegatorId: string,
    offerId: string,
    input: OfferInput,
  ): Promise<OfferRow | undefined> {
    const result = await query<OfferRow>(
      `UPDATE offer.offers
          SET name = $3,
              description = $4,
              currency = $5,
              budget_min = $6,
              budget_max = $7
        WHERE delegator_id = $1 AND id = $2
        RETURNING ${OFFER_COLUMNS}`,
      [
        delegatorId,
        offerId,
        input.name,
        input.description ?? null,
        input.budget.currency,
        input.budget.min,
        input.budget.max,
      ],
    );
    return result.rows[0];
  }

  async publish(
    delegatorId: string,
    offerId: string,
  ): Promise<OfferRow | undefined> {
    const result = await query<OfferRow>(
      `UPDATE offer.offers o
          SET status = 'published', published_at = now()
        WHERE o.delegator_id = $1
          AND o.id = $2
          AND o.status = 'draft'
          AND EXISTS (
            SELECT 1
              FROM offer.tasks t
             WHERE t.offer_id = o.id
               AND t.required_level IS NOT NULL
               AND t.budget_min IS NOT NULL
               AND t.budget_max IS NOT NULL
          )
        RETURNING ${OFFER_COLUMNS}`,
      [delegatorId, offerId],
    );
    return result.rows[0];
  }

  async tasksForOffers(offerIds: string[]): Promise<TaskRow[]> {
    if (offerIds.length === 0) return [];
    const result = await query<TaskRow>(
      `SELECT id, offer_id, name, description, deadline, status,
              required_level, budget_min, budget_max, places_count
         FROM offer.tasks
        WHERE offer_id = ANY($1::uuid[])
        ORDER BY deadline, id`,
      [offerIds],
    );
    return result.rows;
  }

  async skillsForOffers(offerIds: string[]): Promise<OfferSkillRow[]> {
    if (offerIds.length === 0) return [];
    const result = await query<OfferSkillRow>(
      `SELECT DISTINCT t.offer_id, t.id AS task_id, s.id, s.name,
              lower(s.name) AS sort_name
         FROM offer.tasks t
         JOIN offer.task_skills ts ON ts.task_id = t.id
         JOIN offer.skills s ON s.id = ts.skill_id
        WHERE t.offer_id = ANY($1::uuid[])
        ORDER BY sort_name`,
      [offerIds],
    );
    return result.rows;
  }

  async applicationsForOffers(
    offerIds: string[],
  ): Promise<ApplicationCountRow[]> {
    if (offerIds.length === 0) return [];
    const result = await query<ApplicationCountRow>(
      `SELECT t.id AS task_id,
              count(a.id)::int AS count,
              count(a.id) FILTER (WHERE a.status = 'accepted')::int AS accepted_count
         FROM offer.tasks t
         LEFT JOIN offer.applications a ON a.task_id = t.id
        WHERE t.offer_id = ANY($1::uuid[])
        GROUP BY t.id`,
      [offerIds],
    );
    return result.rows;
  }

  async attachmentsForOffers(offerIds: string[]): Promise<AttachmentRow[]> {
    if (offerIds.length === 0) return [];
    const result = await query<AttachmentRow>(
      `SELECT f.id, f.task_id, f.name, f.mime_type, f.size_bytes::int AS size_bytes
         FROM offer.files f
         JOIN offer.tasks t ON t.id = f.task_id
        WHERE t.offer_id = ANY($1::uuid[])
        ORDER BY f.name`,
      [offerIds],
    );
    return result.rows;
  }

  async quizTaskIds(offerIds: string[]): Promise<{ task_id: string }[]> {
    if (offerIds.length === 0) return [];
    const result = await query<{ task_id: string }>(
      `SELECT q.task_id
         FROM offer.quizzes q
         JOIN offer.tasks t ON t.id = q.task_id
        WHERE t.offer_id = ANY($1::uuid[])`,
      [offerIds],
    );
    return result.rows;
  }
}
