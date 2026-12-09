import type { ZodIssue } from 'zod';

export interface ValidationDetail {
  field: string;
  code: string;
}

export function toValidationDetails(
  issues: readonly ZodIssue[],
): ValidationDetail[] {
  return issues.flatMap(toDetails);
}

function toDetails(issue: ZodIssue): ValidationDetail[] {
  const field = issue.path.join('.') || 'body';
  if (issue.code === 'unrecognized_keys') {
    return issue.keys.map((key) => ({
      field: issue.path.length > 0 ? `${field}.${key}` : key,
      code: 'UNKNOWN_FIELD',
    }));
  }
  return [{ field, code: detailCode(issue) }];
}

function detailCode(issue: ZodIssue): string {
  switch (issue.code) {
    case 'too_small':
      return issue.origin === 'string' ? 'TOO_SHORT' : 'INVALID_VALUE';
    case 'too_big':
      return issue.origin === 'string' ? 'TOO_LONG' : 'INVALID_VALUE';
    case 'invalid_format':
    case 'invalid_type':
      return 'INVALID_FORMAT';
    default:
      return 'INVALID_VALUE';
  }
}
