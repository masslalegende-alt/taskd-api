import { AppError } from '../errors/app-error.js';
import { ERROR_CODES } from '../errors/codes.js';
import {
  RecommendationRepository,
  type RecommendationRow,
} from '../repositories/recommendation.repository.js';

export interface CreateRecommendationInput {
  collaborator_id: string;
}

export interface Recommendation {
  id: string;
  task_id: string;
  author_id: string;
  subject_id: string;
  created_at: string;
}

export class RecommendationService {
  constructor(private readonly repository: RecommendationRepository) {}

  async create(
    delegatorId: string,
    taskId: string,
    input: CreateRecommendationInput,
  ): Promise<Recommendation> {
    const context = await this.repository.findContext(
      taskId,
      input.collaborator_id,
    );
    if (!context || context.delegator_id !== delegatorId) {
      throw new AppError(ERROR_CODES.TASK_NOT_FOUND, 404);
    }
    if (context.task_status !== 'completed') {
      throw conflict('task', 'NOT_COMPLETED');
    }
    if (
      !context.application_id ||
      context.application_status !== 'accepted'
    ) {
      throw conflict('application', 'NOT_ACCEPTED');
    }

    const row = await this.repository.create(
      taskId,
      delegatorId,
      input.collaborator_id,
    );
    if (!row) throw conflict('task_id', 'ALREADY_EXISTS');
    return toRecommendation(row);
  }
}

function conflict(field: string, code: string): AppError {
  return new AppError(ERROR_CODES.RECOMMENDATION_CONFLICT, 409, [
    { field, code },
  ]);
}

function toRecommendation(row: RecommendationRow): Recommendation {
  return {
    id: row.id,
    task_id: row.task_id,
    author_id: row.author_id,
    subject_id: row.subject_id,
    created_at: row.created_at.toISOString(),
  };
}
