import type { NextFunction, Request, Response } from 'express';
import { AppError } from '../errors/app-error.js';
import { ERROR_CODES } from '../errors/codes.js';
import { QuizRepository } from '../repositories/quiz.repository.js';
import { TaskRepository } from '../repositories/task.repository.js';
import { quizInputSchema } from '../schemas/quiz.schema.js';
import { QuizService } from '../services/quiz.service.js';
import type { AuthenticatedRequest } from '../types/request.js';

export class QuizController {
  private readonly quizzes = new QuizService(
    new QuizRepository(),
    new TaskRepository(),
  );

  get = async (
    request: Request,
    response: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const quiz = await this.quizzes.get(
        this.userId(request),
        this.param(request, 'task_id'),
      );
      response.status(200).json(quiz);
    } catch (error) {
      next(error);
    }
  };

  save = async (
    request: Request,
    response: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const quiz = await this.quizzes.save(
        this.userId(request),
        this.param(request, 'task_id'),
        quizInputSchema.parse(request.body),
      );
      response.status(200).json(quiz);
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
