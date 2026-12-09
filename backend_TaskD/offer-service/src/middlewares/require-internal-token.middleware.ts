import { timingSafeEqual } from 'node:crypto';
import type { RequestHandler } from 'express';
import { env } from '../config/env.js';
import { AppError } from '../errors/app-error.js';
import { ERROR_CODES } from '../errors/codes.js';

export function requireInternalToken(): RequestHandler {
  return (request, _response, next) => {
    const provided = request.header('x-internal-token');
    const expected = env.INTERNAL_SERVICE_TOKEN;

    // Sans secret configuré, on refuse : une route interne ne doit jamais être ouverte par défaut.
    if (!provided || !expected || !sameSecret(provided, expected)) {
      next(new AppError(ERROR_CODES.FORBIDDEN, 403));
      return;
    }
    next();
  };
}

function sameSecret(provided: string, expected: string): boolean {
  const left = Buffer.from(provided);
  const right = Buffer.from(expected);
  return left.length === right.length && timingSafeEqual(left, right);
}
