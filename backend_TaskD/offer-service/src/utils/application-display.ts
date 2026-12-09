import type { ApplicationRow } from '../repositories/application.repository.js';
import type { Application } from '../types/offer.js';

export function toApplication(row: ApplicationRow): Application {
  return {
    id: row.id,
    task_id: row.task_id,
    status: row.status,
    motivation_message: row.motivation_message,
    applied_at: row.applied_at.toISOString(),
    quiz_score: row.quiz_score,
    agreed_amount: row.agreed_amount,
    respond_before: row.respond_before?.toISOString() ?? null,
    candidate: {
      user_id: row.collaborator_id,
      full_name: row.full_name,
      title: row.title,
      avatar_url: row.avatar_path,
      average_rating: null,
      reviews_count: 0,
      bio_excerpt: '',
    },
  };
}
