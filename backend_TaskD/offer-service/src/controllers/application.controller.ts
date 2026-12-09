import type { NextFunction, Request, Response } from 'express';
import { AppError } from '../errors/app-error.js';
import { ERROR_CODES } from '../errors/codes.js';
import { ApplicationRepository } from '../repositories/application.repository.js';
import { ApplicationWriteRepository } from '../repositories/application-write.repository.js';
import {
  applySchema,
  listApplicationsQuerySchema,
  respondApplicationSchema,
} from '../schemas/application.schema.js';
import { ApplicationService } from '../services/application.service.js';
import type { AuthenticatedRequest } from '../types/request.js';

export class ApplicationController {
  private readonly applications = new ApplicationService(
    new ApplicationRepository(),
    new ApplicationWriteRepository(),
  );

  apply = async (
    request: Request,
    response: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const user = this.user(request);
      const result = await this.applications.apply(
        user.id,
        user.profileCompleted,
        this.param(request, 'task_id'),
        applySchema.parse(request.body ?? {}),
      );
      response.status(201).json(result);
    } catch (error) {
      next(error);
    }
  };

  list = async (
    request: Request,
    response: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const candidates = await this.applications.list(
        this.userId(request),
        this.param(request, 'task_id'),
        listApplicationsQuerySchema.parse(request.query),
      );
      response.status(200).json(candidates);
    } catch (error) {
      next(error);
    }
  };

  withdraw = async (
    request: Request,
    response: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      await this.applications.withdraw(
        this.userId(request),
        this.param(request, 'application_id'),
      );
      response.status(204).send();
    } catch (error) {
      next(error);
    }
  };

  respond = async (
    request: Request,
    response: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const application = await this.applications.respond(
        this.userId(request),
        this.param(request, 'application_id'),
        respondApplicationSchema.parse(request.body).decision,
      );
      response.status(200).json(application);
    } catch (error) {
      next(error);
    }
  };

  private user(request: Request) {
    const user = (request as AuthenticatedRequest).user;
    if (!user) throw new AppError(ERROR_CODES.UNAUTHENTICATED, 401);
    return user;
  }

  private userId(request: Request): string {
    return this.user(request).id;
  }

  private param(request: Request, name: string): string {
    return (request.params as Record<string, string>)[name] ?? '';
  }
}
