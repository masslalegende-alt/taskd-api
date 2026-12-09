import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import type { Request } from 'express';
import { ProblemException } from './problem.exception.js';

@Injectable()
export class JsonContentTypeGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Request>();
    const contentType = request.headers['content-type']
      ?.split(';', 1)[0]
      ?.trim()
      .toLowerCase();

    if (contentType !== 'application/json') {
      throw new ProblemException({
        code: 'UNSUPPORTED_MEDIA_TYPE',
        type: 'https://taskd.example/errors/unsupported-media-type',
        title: 'Format non pris en charge',
        status: 415,
        detail: 'Le type de contenu application/json est requis.',
      });
    }

    return true;
  }
}
