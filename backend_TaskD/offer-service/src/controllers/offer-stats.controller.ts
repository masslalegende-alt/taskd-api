import type { NextFunction, Request, Response } from 'express';
import { OfferStatsRepository } from '../repositories/offer-stats.repository.js';
import {
  offerStatsParamsSchema,
  offerStatsQuerySchema,
} from '../schemas/offer-stats.schema.js';
import { OfferStatsService } from '../services/offer-stats.service.js';

export class OfferStatsController {
  private readonly offerStats = new OfferStatsService(
    new OfferStatsRepository(),
  );

  get = async (
    request: Request,
    response: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const { user_id: userId } = offerStatsParamsSchema.parse(request.params);
      const { subject_role: subjectRole } = offerStatsQuerySchema.parse(
        request.query,
      );
      response.status(200).json(await this.offerStats.get(userId, subjectRole));
    } catch (error) {
      next(error);
    }
  };
}
