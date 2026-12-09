import { randomUUID } from 'node:crypto';
import type { ErrorRequestHandler, RequestHandler } from 'express';
import { AppError, isAppError } from '../errors/app-error.js';
import { ERROR_CODES } from '../errors/codes.js';

export const errorMiddleware: ErrorRequestHandler = (
  error: unknown,
  _request,
  response,
  _next,
) => {
  const appError = isAppError(error) ? error : new AppError(ERROR_CODES.INTERNAL_ERROR, 500);
  const correlationId = String(response.locals.correlationId ?? randomUUID());

  response.status(appError.status).json({
    error: {
      code: appError.code,
      ...(appError.details ? { details: appError.details } : {}),
      correlation_id: correlationId,
    },
  });
};

export const notFoundMiddleware: RequestHandler = (_request, _response, next) => {
  next(new AppError(ERROR_CODES.NOT_FOUND, 404));
};
