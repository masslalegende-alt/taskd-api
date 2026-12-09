import type { ValidationError } from 'class-validator';
import {
  ERROR_BASE,
  ProblemException,
  type FieldProblem,
} from './problem.exception.js';

const CODE_PRIORITY = [
  'isNotEmpty',
  'isDefined',
  'whitelistValidation',
  'isString',
  'minLength',
  'maxLength',
  'isEmail',
  'matches',
  'isIn',
  'isBoolean',
  'equals',
  'passwordNeedsLetter',
  'passwordNeedsDigit',
] as const;

const ERROR_CODES: Record<string, string> = {
  isNotEmpty: 'REQUIRED',
  isDefined: 'REQUIRED',
  whitelistValidation: 'UNKNOWN_FIELD',
  isString: 'INVALID_FORMAT',
  minLength: 'TOO_SHORT',
  maxLength: 'TOO_LONG',
  isEmail: 'INVALID_FORMAT',
  matches: 'INVALID_FORMAT',
  isIn: 'INVALID_VALUE',
  isBoolean: 'INVALID_FORMAT',
  equals: 'MUST_BE_TRUE',
  passwordNeedsLetter: 'PASSWORD_NEEDS_LETTER',
  passwordNeedsDigit: 'PASSWORD_NEEDS_DIGIT',
};

export function validationExceptionFactory(
  validationErrors: ValidationError[],
): ProblemException {
  const errors = validationErrors.flatMap(toFieldProblem);
  return new ProblemException({
    code: 'VALIDATION_ERROR',
    type: `${ERROR_BASE}validation-error`,
    title: 'Données invalides',
    status: 422,
    detail: 'Certains champs sont invalides.',
    errors,
  });
}

function toFieldProblem(error: ValidationError): FieldProblem[] {
  if (!error.constraints) {
    return [];
  }

  const constraint = CODE_PRIORITY.find((key) => key in error.constraints!);
  if (!constraint) {
    return [];
  }

  return [
    {
      field: error.property,
      code: validationErrorCode(error.property, constraint),
      message: error.constraints[constraint],
    },
  ];
}

function validationErrorCode(field: string, constraint: string): string {
  if (field === 'password' && constraint === 'minLength') {
    return 'PASSWORD_TOO_SHORT';
  }
  if (
    (field === 'identifier' || field === 'password') &&
    constraint === 'minLength'
  ) {
    return 'REQUIRED';
  }
  return ERROR_CODES[constraint] ?? 'INVALID_FORMAT';
}
