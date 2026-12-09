import type { NextFunction, Request, Response } from 'express';
import { AppError } from '../errors/app-error.js';
import { ERROR_CODES } from '../errors/codes.js';
import { QuizAttemptRepository } from '../repositories/quiz-attempt.repository.js';
import {
  answerSchema,
  startAttemptSchema,
} from '../schemas/quiz-attempt.schema.js';
import { QuizAttemptService } from '../services/quiz-attempt.service.js';
import type { AuthenticatedRequest } from '../types/request.js';

export class QuizAttemptController {
  private readonly service = new QuizAttemptService(
    new QuizAttemptRepository(),
  );

  start = async (
    request: Request,
    response: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const attempt = await this.service.start(
        this.userId(request),
        startAttemptSchema.parse(request.body),
      );
      response.status(201).json(attempt);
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
      const tests = await this.service.list(this.userId(request));
      response.status(200).json(tests);
    } catch (error) {
      next(error);
    }
  };

  currentQuestion = async (
    request: Request,
    response: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const state = await this.service.currentQuestion(
        this.userId(request),
        this.param(request, 'attempt_id'),
      );
      response.status(200).json(state);
    } catch (error) {
      next(error);
    }
  };

  answer = async (
    request: Request,
    response: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const state = await this.service.answer(
        this.userId(request),
        this.param(request, 'attempt_id'),
        answerSchema.parse(request.body),
      );
      response.status(200).json(state);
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
