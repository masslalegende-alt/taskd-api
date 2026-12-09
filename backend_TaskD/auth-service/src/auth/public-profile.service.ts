import { Injectable } from '@nestjs/common';
import { ERROR_BASE, ProblemException } from '../common/problem.exception.js';
import { CvRepository, type CvData } from './cv.repository.js';
import { OfferContactClient } from './offer-contact.client.js';
import { OfferCounterClient } from './offer-counter.client.js';
import { OfferStatsClient, type OfferReview } from './offer-stats.client.js';
import { PublicProfileRepository } from './public-profile.repository.js';
import { UsersRepository } from './users.repository.js';

export interface PublicProfileOptions {
  taskId?: string;
}

export interface PublicProfile {
  user_id: string;
  full_name: string;
  title: string;
  avatar_url: string | null;
  completed_tasks_count: number;
  recommendations_count: number;
  hours_worked: number;
  average_rating: number | null;
  reviews_count: number;
  email?: string;
  phone_number?: string;
  last_quiz_score?: number | null;
  application_id?: string | null;
  cv: CvData;
  reviews: OfferReview[];
}

@Injectable()
export class PublicProfileService {
  constructor(
    private readonly publicProfiles: PublicProfileRepository,
    private readonly cvs: CvRepository,
    private readonly offerStats: OfferStatsClient,
    private readonly offerCounters: OfferCounterClient,
    private readonly offerContact: OfferContactClient,
    private readonly users: UsersRepository,
  ) {}

  async get(
    requesterId: string,
    userId: string,
    options: PublicProfileOptions = {},
  ): Promise<PublicProfile> {
    const user = await this.publicProfiles.findUser(userId);
    if (!user || !user.isCollaborator) {
      throw notFound();
    }

    // Les stats, avis et compteurs appartiennent au schéma offer. On les demande par API interne :
    // identity-service ne lit jamais directement les tables de l'autre service.
    const [cvRow, stats, counters, isDelegator] = await Promise.all([
      this.cvs.find(userId),
      this.offerStats.get(userId, 'collaborator'),
      this.offerCounters.getByCollaborator(userId),
      this.users.hasRole(requesterId, 'delegator'),
    ]);
    // Les coordonnées ne sortent que si un délégueur a reçu une candidature de ce collaborateur.
    const eligibility = isDelegator
      ? await this.offerContact.getEligibility(
          userId,
          requesterId,
          options.taskId,
        )
      : { has_application: false, application_id: null, last_quiz_score: null };
    const cv = cvRow ?? emptyCv();
    return {
      user_id: user.userId,
      full_name: user.fullName,
      title: user.title ?? '',
      avatar_url: null,
      completed_tasks_count: counters.completed_tasks_count,
      recommendations_count: counters.recommendations_count,
      hours_worked: counters.hours_worked,
      average_rating: stats.average_rating,
      reviews_count: stats.reviews_count,
      ...(eligibility.has_application
        ? { email: user.email, phone_number: user.phone }
        : {}),
      // Avec task_id, le contrat attend ces champs, y compris quand ils sont nuls.
      ...(options.taskId
        ? {
            last_quiz_score: eligibility.last_quiz_score,
            application_id: eligibility.application_id,
          }
        : {}),
      cv,
      reviews: stats.reviews,
    };
  }
}

function notFound(): ProblemException {
  return new ProblemException({
    code: 'NOT_FOUND',
    type: `${ERROR_BASE}not-found`,
    title: 'Introuvable',
    status: 404,
    detail: 'Ce collaborateur est introuvable.',
  });
}

function emptyCv(): CvData {
  return { function: '', biography: null, experiences: [], skills: [] };
}
