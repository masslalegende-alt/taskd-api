import type { NextFunction, Request, Response } from 'express';
import { AppError } from '../errors/app-error.js';
import { ERROR_CODES } from '../errors/codes.js';
import { WorkSessionRepository } from '../repositories/work-session.repository.js';
import { createWorkSessionSchema } from '../schemas/work-session.schema.js';
import { WorkSessionService } from '../services/work-session.service.js';
import type { AuthenticatedRequest } from '../types/request.js';

export class WorkSessionController {
  private readonly sessions = new WorkSessionService(
    new WorkSessionRepository(),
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
      const session = await this.sessions.create(
        delegatorId,
        taskId,
        createWorkSessionSchema.parse(request.body),
      );
      response.status(201).json(session);
    } catch (error) {
      next(error);
    }
  };
}
