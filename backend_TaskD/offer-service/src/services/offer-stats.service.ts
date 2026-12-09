import { OfferStatsRepository } from '../repositories/offer-stats.repository.js';
import type { OfferStatsQuery } from '../schemas/offer-stats.schema.js';
import type { OfferStats, Review } from '../types/offer.js';

export class OfferStatsService {
  constructor(private readonly offerStats: OfferStatsRepository) {}

  async get(
    userId: string,
    subjectRole: OfferStatsQuery['subject_role'],
  ): Promise<OfferStats> {
    const [summary, reviews] = await Promise.all([
      this.offerStats.ratingSummary(userId, subjectRole),
      this.offerStats.reviews(userId, subjectRole),
    ]);

    // Une note absente reste null : on ne transforme pas « pas encore évalué » en zéro.
    return {
      average_rating: summary?.average_rating ?? null,
      reviews_count: summary?.reviews_count ?? 0,
      reviews: reviews.map(toReview),
    };
  }
}

function toReview(row: {
  author_name: string;
  author_function: string;
  rating: number;
  comment: string;
  created_at: Date;
}): Review {
  return {
    author_name: row.author_name,
    author_function: row.author_function,
    rating: Number(row.rating),
    comment: row.comment,
    created_at: row.created_at.toISOString(),
  };
}
