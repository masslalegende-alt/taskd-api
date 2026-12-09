import { Injectable } from '@nestjs/common';
import { ERROR_BASE, ProblemException, type FieldProblem } from '../common/problem.exception.js';
import { CvRepository, type CvData } from './cv.repository.js';
import type { SaveCvDto } from './dto/save-cv.dto.js';
import { SkillRepository } from './skill.repository.js';
import { UsersRepository } from './users.repository.js';

@Injectable()
export class CvService {
  constructor(
    private readonly cvs: CvRepository,
    private readonly skills: SkillRepository,
    private readonly users: UsersRepository,
  ) {}

  async get(userId: string): Promise<CvData> {
    await this.ensureCollaborator(userId);
    return (await this.cvs.find(userId)) ?? emptyCv();
  }

  async save(userId: string, input: SaveCvDto): Promise<CvData> {
    await this.ensureCollaborator(userId);
    const problems: FieldProblem[] = [];
    const currentMonth = new Date().toISOString().slice(0, 7);

    (input.experiences ?? []).forEach((experience, index) => {
      const prefix = `experiences[${index}]`;
      if (experience.start_date > currentMonth) {
        problems.push(field(`${prefix}.start_date`, 'DATE_IN_FUTURE'));
      }
      if (experience.end_date) {
        if (experience.end_date > currentMonth) {
          problems.push(field(`${prefix}.end_date`, 'DATE_IN_FUTURE'));
        }
        if (experience.end_date < experience.start_date) {
          problems.push(field(`${prefix}.end_date`, 'INVALID_DATE_RANGE'));
        }
      }
    });

    const seenSkills = new Set<string>();
    (input.skills ?? []).forEach((skill, index) => {
      if (seenSkills.has(skill.skill_id)) {
        problems.push(field(`skills[${index}].skill_id`, 'DUPLICATE_SKILL'));
      }
      seenSkills.add(skill.skill_id);
    });
    if (problems.length > 0) {
      throw validationError(problems);
    }

    const foundSkills = await this.skills.findByIds([...seenSkills]);
    const skillNames = new Map(foundSkills.map((skill) => [skill.id, skill.name]));
    (input.skills ?? []).forEach((skill, index) => {
      if (!skillNames.has(skill.skill_id)) {
        problems.push(field(`skills[${index}].skill_id`, 'UNKNOWN_SKILL'));
      }
    });
    if (problems.length > 0) {
      throw validationError(problems);
    }

    const experiences = [...(input.experiences ?? [])].sort((a, b) =>
      b.start_date.localeCompare(a.start_date),
    );
    return this.cvs.replace(userId, { ...input, experiences }, skillNames);
  }

  private async ensureCollaborator(userId: string): Promise<void> {
    if (!(await this.users.hasRole(userId, 'collaborator'))) {
      throw new ProblemException({
        code: 'FORBIDDEN',
        type: `${ERROR_BASE}forbidden`,
        title: 'Accès refusé',
        status: 403,
        detail: 'Cette route est réservée aux collaborateurs.',
      });
    }
  }
}

function field(path: string, code: string): FieldProblem {
  return { field: path, code, message: 'Valeur invalide.' };
}

function validationError(errors: FieldProblem[]): ProblemException {
  return new ProblemException({
    code: 'VALIDATION_ERROR',
    type: `${ERROR_BASE}validation-error`,
    title: 'Données invalides',
    status: 422,
    detail: 'Certains champs sont invalides.',
    errors,
  });
}

function emptyCv(): CvData {
  return { function: '', biography: null, experiences: [], skills: [] };
}
