import type { NextFunction, Request, Response } from 'express';
import { AppError } from '../errors/app-error.js';
import { ERROR_CODES } from '../errors/codes.js';
import { QuizRepository } from '../repositories/quiz.repository.js';
import { TaskRepository } from '../repositories/task.repository.js';
import {
  taskStep1Schema,
  taskUpdateSchema,
} from '../schemas/task.schema.js';
import { TaskService } from '../services/task.service.js';
import type { AuthenticatedRequest } from '../types/request.js';

export class TaskController {
  private readonly tasks = new TaskService(
    new TaskRepository(),
    new QuizRepository(),
  );

  create = async (
    request: Request,
    response: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const task = await this.tasks.create(
        this.userId(request),
        this.param(request, 'offer_id'),
        taskStep1Schema.parse(request.body),
      );
      response.status(201).json(task);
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
      const task = await this.tasks.get(
        this.userId(request),
        this.param(request, 'task_id'),
      );
      response.status(200).json(task);
    } catch (error) {
      next(error);
    }
  };

  update = async (
    request: Request,
    response: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const task = await this.tasks.update(
        this.userId(request),
        this.param(request, 'task_id'),
        taskUpdateSchema.parse(request.body),
      );
      response.status(200).json(task);
    } catch (error) {
      next(error);
    }
  };

  publish = async (
    request: Request,
    response: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const task = await this.tasks.publish(
        this.userId(request),
        this.param(request, 'task_id'),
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

  private param(request: Request, name: string): string {
    return (request.params as Record<string, string>)[name] ?? '';
  }
}
