import type { NextFunction, Request, RequestHandler, Response } from 'express';
import { AppError } from '../errors/app-error.js';
import { ERROR_CODES } from '../errors/codes.js';
import type { AuthenticatedRequest, UserRole } from '../types/request.js';

export function requireRole(...allowed: UserRole[]): RequestHandler {
  return (
    request: Request,
    _response: Response,
    next: NextFunction,
  ): void => {
    const user = (request as AuthenticatedRequest).user;
    if (!user) {
      next(new AppError(ERROR_CODES.UNAUTHENTICATED, 401));
      return;
    }
    if (!allowed.includes(user.role)) {
      next(new AppError(ERROR_CODES.FORBIDDEN, 403));
      return;
    }
    next();
  };
}
