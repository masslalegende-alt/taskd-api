import {
  CanActivate,
  ExecutionContext,
  Injectable,
} from '@nestjs/common';
import { timingSafeEqual } from 'node:crypto';
import type { Request } from 'express';
import { ERROR_BASE, ProblemException } from '../common/problem.exception.js';

@Injectable()
export class InternalServiceGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Request>();
    const expected = process.env.INTERNAL_SERVICE_TOKEN;
    const provided = request.get('x-internal-token');

    // Sans secret configuré, on refuse : une route interne ne doit jamais être ouverte par défaut.
    if (!expected || !provided || !sameSecret(provided, expected)) {
      throw forbidden();
    }
    return true;
  }
}

function sameSecret(provided: string, expected: string): boolean {
  const left = Buffer.from(provided);
  const right = Buffer.from(expected);
  return left.length === right.length && timingSafeEqual(left, right);
}

function forbidden(): ProblemException {
  return new ProblemException({
    code: 'INTERNAL_SERVICE_UNAUTHORIZED',
    type: `${ERROR_BASE}internal-service-unauthorized`,
    title: 'Appel interne refusé',
    status: 403,
    detail: 'Le jeton de service interne est absent ou invalide.',
  });
}
