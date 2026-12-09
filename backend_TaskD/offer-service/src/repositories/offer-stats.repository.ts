import type { QueryResultRow } from 'pg';
import { query } from '../config/db.js';
import type { OfferStatsQuery } from '../schemas/offer-stats.schema.js';

export interface RatingSummaryRow extends QueryResultRow {
  average_rating: number | null;
  reviews_count: number;
}

export interface ReviewRow extends QueryResultRow {
  author_name: string;
  author_function: string;
  rating: number;
  comment: string;
  created_at: Date;
}

export class OfferStatsRepository {
  async ratingSummary(
    userId: string,
    subjectRole: OfferStatsQuery['subject_role'],
  ): Promise<RatingSummaryRow | undefined> {
    const result = await query<RatingSummaryRow>(
      `SELECT count(r.id)::int AS reviews_count,
              round(avg(r.rating)::numeric, 1)::float AS average_rating
         FROM offer.reviews r
        WHERE r.subject_id = $1
          AND r.subject_role = $2`,
      [userId, subjectRole],
    );
    return result.rows[0];
  }

  async reviews(
    userId: string,
    subjectRole: OfferStatsQuery['subject_role'],
  ): Promise<ReviewRow[]> {
    // Le titre du job profile vient de identity en lecture seule : offer-service ne modifie jamais ce schéma.
    const result = await query<ReviewRow>(
      `SELECT u.first_name || ' ' || u.last_name AS author_name,
              coalesce(jp.title, '') AS author_function,
              r.rating::int AS rating,
              coalesce(r.comment, '') AS comment,
              r.created_at
         FROM offer.reviews r
         JOIN identity.users u ON u.id = r.author_id
         LEFT JOIN LATERAL (
           SELECT title
             FROM identity.job_profiles
            WHERE user_id = r.author_id
            ORDER BY position
            LIMIT 1
         ) jp ON true
        WHERE r.subject_id = $1
          AND r.subject_role = $2
        ORDER BY r.created_at DESC, r.id DESC`,
      [userId, subjectRole],
    );
    return result.rows;
  }
}
