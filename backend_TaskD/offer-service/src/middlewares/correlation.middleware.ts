import { randomUUID } from 'node:crypto';
import type { RequestHandler } from 'express';

export const correlationMiddleware: RequestHandler = (request, response, next) => {
  const provided = request.get('x-correlation-id');
  const correlationId = provided?.trim() ? provided : randomUUID();
  response.locals.correlationId = correlationId;
  response.setHeader('X-Correlation-Id', correlationId);
  response.setHeader('Cache-Control', 'no-store');
  next();
};
