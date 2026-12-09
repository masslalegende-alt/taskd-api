import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { randomUUID } from 'node:crypto';
import { ERROR_BASE, ProblemException } from './problem.exception.js';

@Catch()
export class ProblemDetailsFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost): void {
    const http = host.switchToHttp();
    const request = http.getRequest<Request>();
    const response = http.getResponse<
      Response & { locals: { correlationId?: string } }
    >();

    let problem: ProblemException['problem'];
    if (exception instanceof ProblemException) {
      problem = exception.problem;
    } else if (exception instanceof HttpException) {
      const status = exception.getStatus();
      if (status === 400 || status === 422) {
        problem = {
          code: 'VALIDATION_ERROR',
          type: `${ERROR_BASE}validation-error`,
          title: 'Données invalides',
          status,
          detail: 'Certains champs sont invalides.',
        };
      } else if (status === 401) {
        problem = {
          code: 'UNAUTHENTICATED',
          type: `${ERROR_BASE}unauthenticated`,
          title: 'Authentification requise',
          status,
          detail: 'Une session valide est requise.',
        };
      } else if (status === 415) {
        problem = {
          code: 'UNSUPPORTED_MEDIA_TYPE',
          type: `${ERROR_BASE}unsupported-media-type`,
          title: 'Format non pris en charge',
          status,
          detail: 'Le type de contenu application/json est requis.',
        };
      } else if (status === 404) {
        // Le framework Nest (route inconnue) lève NotFoundException : sans
        // cette branche, elle dérivait en 500 alors que le contrat prévoit
        // la réponse NotFound.
        problem = {
          code: 'NOT_FOUND',
          type: `${ERROR_BASE}not-found`,
          title: 'Ressource introuvable',
          status,
          detail: 'La ressource demandée est introuvable.',
        };
      } else if (status === 403) {
        problem = {
          code: 'FORBIDDEN',
          type: `${ERROR_BASE}forbidden`,
          title: 'Accès refusé',
          status,
          detail: 'Vous n’êtes pas autorisé à effectuer cette action.',
        };
      } else if (status === 409) {
        problem = {
          code: 'CONFLICT',
          type: `${ERROR_BASE}conflict`,
          title: 'Conflit',
          status,
          detail: 'L’opération est en conflit avec l’état actuel.',
        };
      } else {
        problem = internalError();
      }
    } else {
      problem = internalError();
    }

    // Une erreur 500 sans cause journalisée est indiagnosticable
    // (constaté le 2026-12-02 : impossible de savoir pourquoi le login
    // renvoyait 500, la base Docker étant arrêtée). Le détail part dans les
    // journaux du serveur, jamais dans la réponse (l'API ne renvoie que
    // des codes stables).
    if (problem.status === 500) {
      console.error(
        `[${request.method} ${request.url}] INTERNAL_ERROR :`,
        exception instanceof Error
          ? (exception.stack ?? exception.message)
          : exception,
      );
    }

    response.setHeader('Cache-Control', 'no-store');
    for (const [name, value] of Object.entries(problem.headers ?? {})) {
      response.setHeader(name, value);
    }
    response
      .status(problem.status)
      .type('application/json')
      .json({
        error: {
          code: httpErrorCode(problem),
          ...(problem.errors
            ? {
                details: problem.errors.map((detail) => ({
                  field: detail.field,
                  code: detail.code,
                })),
              }
            : {}),
          correlation_id:
            response.locals.correlationId ?? randomUUID(),
        },
      });
  }
}

function internalError(): ProblemException['problem'] {
  return {
    code: 'INTERNAL_ERROR',
    type: `${ERROR_BASE}internal-error`,
    title: 'Une erreur est survenue',
    status: 500,
    detail: 'Une erreur interne est survenue.',
  };
}

function httpErrorCode(problem: ProblemException['problem']): string {
  if (problem.code) return problem.code;
  if (problem.status === 400) return 'VALIDATION_ERROR';
  if (problem.status === 401) return 'UNAUTHENTICATED';
  if (problem.status === 403) return 'FORBIDDEN';
  if (problem.status === 404) return 'NOT_FOUND';
  if (problem.status === 409) return 'CONFLICT';
  if (problem.status === 415) return 'UNSUPPORTED_MEDIA_TYPE';
  return 'INTERNAL_ERROR';
}
