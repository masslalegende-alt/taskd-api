import { HttpException } from '@nestjs/common';

// Une seule adresse de base pour les codes d'erreur : elle était recopiée
// dans le filtre et dans la validation, avec un risque de divergence.
export const ERROR_BASE = 'https://taskd.example/errors/';

export interface FieldProblem {
  field: string;
  code: string;
  message: string;
}

export interface ProblemDefinition {
  code?: string;
  type: string;
  title: string;
  status: number;
  detail: string;
  errors?: FieldProblem[];
  headers?: Record<string, string>;
}

export class ProblemException extends HttpException {
  readonly problem: ProblemDefinition;

  constructor(problem: ProblemDefinition) {
    super(problem.detail, problem.status);
    this.problem = problem;
  }
}
