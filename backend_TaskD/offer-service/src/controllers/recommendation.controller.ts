import type { NextFunction, Request, Response } from 'express';
import { AppError } from '../errors/app-error.js';
import { ERROR_CODES } from '../errors/codes.js';
import { RecommendationRepository } from '../repositories/recommendation.repository.js';
import { createRecommendationSchema } from '../schemas/recommendation.schema.js';
import { RecommendationService } from '../services/recommendation.service.js';
import type { AuthenticatedRequest } from '../types/request.js';

export class RecommendationController {
  private readonly recommendations = new RecommendationService(
    new RecommendationRepository(),
  );

  create = async (
    request: Request,
    response: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const delegatorId = (request as AuthenticatedRequest).user?.id;
      if (!delegatorId) {
        throw new AppError(ERROR_CODES.UNAUTHENTICATED, 401);
      }
      const taskId = (request.params as Record<string, string>).task_id ?? '';
      const recommendation = await this.recommendations.create(
        delegatorId,
        taskId,
        createRecommendationSchema.parse(request.body),
      );
      response.status(201).json(recommendation);
    } catch (error) {
      next(error);
    }
  };
}
