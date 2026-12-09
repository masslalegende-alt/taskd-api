import type { NextFunction, Request, RequestHandler, Response } from 'express';
import { z } from 'zod';
import { env } from '../config/env.js';
import { AppError } from '../errors/app-error.js';
import { ERROR_CODES } from '../errors/codes.js';
import type { AuthenticatedRequest } from '../types/request.js';

const sessionSchema = z.object({
  user_id: z.string().uuid(),
  role: z.enum(['delegator', 'collaborator']),
  profile_completed: z.boolean().optional().default(false),
});

export function requireAuth(): RequestHandler {
  return async (
    request: Request,
    _response: Response,
    next: NextFunction,
  ): Promise<void> => {
    const token = request.cookies?.taskd_session;
    if (typeof token !== 'string' || !token) {
      next(new AppError(ERROR_CODES.UNAUTHENTICATED, 401));
      return;
    }

    try {
      // Le cookie ne quitte jamais le serveur : seul le service d'identité le lit.
      const response = await fetch(`${env.AUTH_SERVICE_URL}/internal/session`, {
        headers: {
          cookie: `taskd_session=${token}`,
          'x-internal-token': env.INTERNAL_SERVICE_TOKEN,
        },
      });

      if (response.status === 401) {
        next(new AppError(ERROR_CODES.UNAUTHENTICATED, 401));
        return;
      }
      if (!response.ok) {
        next(new AppError(ERROR_CODES.AUTH_SERVICE_UNAVAILABLE, 503));
        return;
      }

      const session = sessionSchema.parse(await response.json());
      (request as AuthenticatedRequest).user = {
        id: session.user_id,
        role: session.role,
        profileCompleted: session.profile_completed,
      };
      next();
    } catch {
      next(new AppError(ERROR_CODES.AUTH_SERVICE_UNAVAILABLE, 503));
    }
  };
}
