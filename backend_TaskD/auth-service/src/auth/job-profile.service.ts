import { Injectable } from '@nestjs/common';
import { MAX_JOB_PROFILES } from '../common/constants.js';
import { ERROR_BASE, ProblemException } from '../common/problem.exception.js';
import { JobProfileRepository, type JobProfile } from './job-profile.repository.js';
import { UsersRepository } from './users.repository.js';

@Injectable()
export class JobProfileService {
  constructor(
    private readonly profiles: JobProfileRepository,
    private readonly users: UsersRepository,
  ) {}

  async list(userId: string): Promise<JobProfile[]> {
    await this.ensureCollaborator(userId);
    return this.profiles.list(userId);
  }

  async create(userId: string, title: string): Promise<JobProfile> {
    await this.ensureCollaborator(userId);
    if ((await this.profiles.count(userId)) >= MAX_JOB_PROFILES) {
      throw limitReached();
    }
    try {
      return await this.profiles.create(userId, title);
    } catch (error) {
      if (hasConstraint(error, 'job_profiles_position_range')) {
        throw limitReached();
      }
      if (hasConstraint(error, 'job_profiles_user_title_uq')) {
        throw titleUsed();
      }
      throw error;
    }
  }

  async update(
    userId: string,
    id: string,
    title?: string,
  ): Promise<JobProfile> {
    await this.ensureCollaborator(userId);
    // Le contrat permet un PATCH sans titre : on renvoie le profil existant.
    if (title === undefined) {
      const existing = await this.profiles.findById(userId, id);
      if (!existing) {
        throw notFound();
      }
      return existing;
    }
    try {
      const profile = await this.profiles.updateTitle(userId, id, title);
      if (!profile) {
        throw notFound();
      }
      return profile;
    } catch (error) {
      if (hasConstraint(error, 'job_profiles_user_title_uq')) {
        throw titleUsed();
      }
      throw error;
    }
  }

  async remove(userId: string, id: string): Promise<void> {
    await this.ensureCollaborator(userId);
    if (!(await this.profiles.remove(userId, id))) {
      throw notFound();
    }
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

// Le nom de contrainte vient de la migration : c'est lui qui distingue doublon et limite.
function hasConstraint(error: unknown, constraint: string): boolean {
  if (typeof error !== 'object' || error === null) {
    return false;
  }
  const candidate = error as { code?: unknown; constraint?: unknown };
  return (
    candidate.constraint === constraint &&
    (candidate.code === '23505' || candidate.code === '23514')
  );
}

function limitReached(): ProblemException {
  return new ProblemException({
    code: 'JOB_PROFILE_LIMIT_REACHED',
    type: `${ERROR_BASE}job-profile-limit-reached`,
    title: 'Limite de profils atteinte',
    status: 409,
    detail: 'Un collaborateur ne peut pas déclarer plus de 5 profils métier.',
  });
}

function titleUsed(): ProblemException {
  return new ProblemException({
    code: 'JOB_PROFILE_TITLE_USED',
    type: `${ERROR_BASE}job-profile-title-used`,
    title: 'Titre déjà utilisé',
    status: 409,
    detail: 'Ce titre de profil est déjà utilisé.',
  });
}

function notFound(): ProblemException {
  return new ProblemException({
    code: 'JOB_PROFILE_NOT_FOUND',
    type: `${ERROR_BASE}job-profile-not-found`,
    title: 'Profil introuvable',
    status: 404,
    detail: 'Ce profil métier n existe pas ou n appartient pas à cet utilisateur.',
  });
}
