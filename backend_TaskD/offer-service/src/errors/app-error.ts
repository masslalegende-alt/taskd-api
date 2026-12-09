import { ERROR_CODES, type ErrorCode } from './codes.js';

export interface FieldDetail {
  field: string;
  code: string;
}

export class AppError extends Error {
  readonly code: ErrorCode;
  readonly status: number;
  readonly details?: FieldDetail[];

  constructor(
    code: ErrorCode,
    status: number,
    details?: FieldDetail[],
  ) {
    super(code);
    this.name = 'AppError';
    this.code = code;
    this.status = status;
    this.details = details;
  }
}

export function isAppError(error: unknown): error is AppError {
  return error instanceof AppError;
}

export function internalError(): AppError {
  return new AppError(ERROR_CODES.INTERNAL_ERROR, 500);
}
