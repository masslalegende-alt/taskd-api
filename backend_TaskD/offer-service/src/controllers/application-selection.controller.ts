import type { NextFunction, Request, Response } from 'express';
import { AppError } from '../errors/app-error.js';
import { ERROR_CODES } from '../errors/codes.js';
import { ApplicationRepository } from '../repositories/application.repository.js';
import { ApplicationSelectionRepository } from '../repositories/application-selection.repository.js';
import { ApplicationWriteRepository } from '../repositories/application-write.repository.js';
import {
  acceptApplicationSchema,
  rejectApplicationSchema,
} from '../schemas/application.schema.js';
import { ApplicationSelectionService } from '../services/application-selection.service.js';
import type { AuthenticatedRequest } from '../types/request.js';

export class ApplicationSelectionController {
  private readonly applications = new ApplicationSelectionService(
    new ApplicationRepository(),
    new ApplicationWriteRepository(),
    new ApplicationSelectionRepository(),
  );

  accept = async (
    request: Request,
    response: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const application = await this.applications.accept(
        this.userId(request),
        this.param(request, 'application_id'),
        acceptApplicationSchema.parse(request.body).agreed_amount,
      );
      response.status(200).json(application);
    } catch (error) {
      next(error);
    }
  };

  reject = async (
    request: Request,
    response: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const application = await this.applications.reject(
        this.userId(request),
        this.param(request, 'application_id'),
        rejectApplicationSchema.parse(request.body ?? {}).reason,
      );
      response.status(200).json(application);
    } catch (error) {
      next(error);
    }
  };

  retest = async (
    request: Request,
    response: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      await this.applications.retest(
        this.userId(request),
        this.param(request, 'application_id'),
      );
      response.status(204).send();
    } catch (error) {
      next(error);
    }
  };

  private userId(request: Request): string {
    const id = (request as AuthenticatedRequest).user?.id;
    if (!id) throw new AppError(ERROR_CODES.UNAUTHENTICATED, 401);
    return id;
  }

  private param(request: Request, name: string): string {
    return (request.params as Record<string, string>)[name] ?? '';
  }
}
