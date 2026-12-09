import type { NextFunction, Request, Response } from 'express';
import { AppError } from '../errors/app-error.js';
import { ERROR_CODES } from '../errors/codes.js';
import { OfferStatsRepository } from '../repositories/offer-stats.repository.js';
import { OpenTaskRepository } from '../repositories/open-task.repository.js';
import {
  listOpenTasksQuerySchema,
  openTaskIdSchema,
} from '../schemas/open-task.schema.js';
import { OfferStatsService } from '../services/offer-stats.service.js';
import { OpenTaskService } from '../services/open-task.service.js';
import type { AuthenticatedRequest } from '../types/request.js';

export class OpenTaskController {
  private readonly openTasks = new OpenTaskService(
    new OpenTaskRepository(),
    new OfferStatsService(new OfferStatsRepository()),
  );

  list = async (
    request: Request,
    response: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const page = await this.openTasks.list(
        this.userId(request),
        listOpenTasksQuerySchema.parse(request.query),
      );
      response.status(200).json(page);
    } catch (error) {
      next(error);
    }
  };

  get = async (
    request: Request,
    response: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const task = await this.openTasks.get(
        this.userId(request),
        openTaskIdSchema.parse(request.params).task_id,
      );
      response.status(200).json(task);
    } catch (error) {
      next(error);
    }
  };

  private userId(request: Request): string {
    const id = (request as AuthenticatedRequest).user?.id;
    if (!id) throw new AppError(ERROR_CODES.UNAUTHENTICATED, 401);
    return id;
  }
}
