import { Injectable } from '@nestjs/common';
import { INTERNAL_REQUEST_TIMEOUT_MS } from '../common/constants.js';

export interface OfferReview {
  author_name: string;
  author_function: string;
  rating: number;
  comment: string;
  created_at: string;
}

export interface OfferStats {
  average_rating: number | null;
  reviews_count: number;
  reviews: OfferReview[];
}

export type OfferSubjectRole = 'delegator' | 'collaborator';

@Injectable()
export class OfferStatsClient {
  async get(
    userId: string,
    subjectRole: OfferSubjectRole,
  ): Promise<OfferStats> {
    const baseUrl = process.env.OFFER_SERVICE_URL;
    const token = process.env.INTERNAL_SERVICE_TOKEN;
    if (!baseUrl || !token) return emptyStats();

    try {
      const path = `/api/v1/internal/users/${encodeURIComponent(userId)}/stats?subject_role=${subjectRole}`;
      const response = await fetch(new URL(path, baseUrl), {
        headers: { 'x-internal-token': token },
        signal: AbortSignal.timeout(INTERNAL_REQUEST_TIMEOUT_MS),
      });
      if (!response.ok) return emptyStats();

      const body: unknown = await response.json();
      // Une réponse interne invalide ne doit jamais casser un profil public.
      return isOfferStats(body) ? body : emptyStats();
    } catch {
      return emptyStats();
    }
  }
}

function emptyStats(): OfferStats {
  return { average_rating: null, reviews_count: 0, reviews: [] };
}

function isOfferStats(value: unknown): value is OfferStats {
  if (typeof value !== 'object' || value === null) return false;
  const stats = value as Record<string, unknown>;
  return (
    (stats.average_rating === null ||
      typeof stats.average_rating === 'number') &&
    typeof stats.reviews_count === 'number' &&
    Number.isInteger(stats.reviews_count) &&
    Array.isArray(stats.reviews) &&
    stats.reviews.every(isOfferReview)
  );
}

function isOfferReview(value: unknown): value is OfferReview {
  if (typeof value !== 'object' || value === null) return false;
  const review = value as Record<string, unknown>;
  return (
    typeof review.author_name === 'string' &&
    typeof review.author_function === 'string' &&
    typeof review.rating === 'number' &&
    Number.isInteger(review.rating) &&
    typeof review.comment === 'string' &&
    typeof review.created_at === 'string'
  );
}
