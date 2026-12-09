import type { RequestHandler } from 'express';
import type { ZodType } from 'zod';
import { AppError } from '../errors/app-error.js';
import { ERROR_CODES } from '../errors/codes.js';
import { toValidationDetails } from '../utils/validation-details.js';

export function validate(schema: ZodType): RequestHandler {
  return (request, _response, next) => {
    const result = schema.safeParse({
      body: request.body ?? {},
      query: request.query,
      params: request.params,
    });

    if (!result.success) {
      next(
        new AppError(
          ERROR_CODES.VALIDATION_ERROR,
          422,
          toValidationDetails(result.error.issues),
        ),
      );
      return;
    }
    next();
  };
}
