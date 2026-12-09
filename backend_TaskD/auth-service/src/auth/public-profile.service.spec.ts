import { describe, expect, it, vi } from 'vitest';
import type { CvRepository } from './cv.repository.js';
import type { OfferContactClient } from './offer-contact.client.js';
import type {
  OfferCounterClient,
  ProfileCounters,
} from './offer-counter.client.js';
import type { OfferStats, OfferStatsClient } from './offer-stats.client.js';
import type {
  PublicUserRow,
  PublicProfileRepository,
} from './public-profile.repository.js';
import { PublicProfileService } from './public-profile.service.js';
import type { UsersRepository } from './users.repository.js';

const userId = '22222222-2222-4222-8222-222222222222';
const taskId = '33333333-3333-4333-8333-333333333333';
const applicationId = '44444444-4444-4444-8444-444444444444';
const requesterId = '11111111-1111-4111-8111-111111111111';

const user: PublicUserRow = {
  userId,
  fullName: 'Awa Hounkpe',
  title: 'Développeuse React',
  email: 'awa@example.com',
  phone: '+22997000000',
  isCollaborator: true,
};

function createService(
  found: PublicUserRow | null | undefined = user,
  stats: OfferStats = { average_rating: null, reviews_count: 0, reviews: [] },
  isDelegator = false,
  canSeeContact = false,
  applicationId: string | null = null,
  lastQuizScore: number | null = null,
  counters: ProfileCounters = {
    completed_tasks_count: 0,
    recommendations_count: 0,
    hours_worked: 0,
  },
) {
  const publicProfiles = {
    findUser: vi.fn(async () => found ?? undefined),
  } as unknown as PublicProfileRepository;
  const cvs = {
    find: vi.fn(async () => undefined),
  } as unknown as CvRepository;
  const offerStats = {
    get: vi.fn(async () => stats),
  } as unknown as OfferStatsClient;
  const offerCounters = {
    getByCollaborator: vi.fn(async () => counters),
  } as unknown as OfferCounterClient;
  const offerContact = {
    getEligibility: vi.fn(async () => ({
      has_application: canSeeContact,
      application_id: applicationId,
      last_quiz_score: lastQuizScore,
    })),
  } as unknown as OfferContactClient;
  const users = {
    hasRole: vi.fn(async () => isDelegator),
  } as unknown as UsersRepository;
  return {
    service: new PublicProfileService(
      publicProfiles,
      cvs,
      offerStats,
      offerCounters,
      offerContact,
      users,
    ),
    publicProfiles,
    cvs,
    offerStats,
    offerCounters,
    offerContact,
    users,
  };
}

describe('PublicProfileService', () => {
  it('refuse un utilisateur absent ou qui n est pas collaborateur', async () => {
    const missing = createService(null);
    await expect(missing.service.get(requesterId, userId)).rejects.toMatchObject({
      problem: { code: 'NOT_FOUND', status: 404 },
    });

    const delegator = createService({ ...user, isCollaborator: false });
    await expect(delegator.service.get(requesterId, userId)).rejects.toMatchObject({
      problem: { code: 'NOT_FOUND' },
    });
  });

  it('renvoie un profil public sans coordonnées privées', async () => {
    const { service } = createService();

    const profile = await service.get(requesterId, userId);

    expect(profile).toMatchObject({
      user_id: userId,
      full_name: 'Awa Hounkpe',
      title: 'Développeuse React',
      avatar_url: null,
      completed_tasks_count: 0,
      recommendations_count: 0,
      hours_worked: 0,
      average_rating: null,
      reviews_count: 0,
      reviews: [],
    });
    expect(profile).not.toHaveProperty('email');
    expect(profile).not.toHaveProperty('phone_number');
  });

  it('renvoie les coordonnées au délégueur qui a reçu une candidature', async () => {
    const { service, offerContact } = createService(user, undefined, true, true);

    const profile = await service.get(requesterId, userId);

    expect(offerContact.getEligibility).toHaveBeenCalledWith(
      userId,
      requesterId,
      undefined,
    );
    expect(profile.email).toBe('awa@example.com');
    expect(profile.phone_number).toBe('+22997000000');
  });

  it('utilise les statistiques et les avis venus de offer-service', async () => {
    const { service, offerStats } = createService(user, {
      average_rating: 4.5,
      reviews_count: 1,
      reviews: [
        {
          author_name: 'Kofi Djonou',
          author_function: 'Chef de projet',
          rating: 5,
          comment: 'Travail sérieux',
          created_at: '2026-11-20T10:00:00.000Z',
        },
      ],
    });

    const profile = await service.get(requesterId, userId);

    expect(offerStats.get).toHaveBeenCalledWith(userId, 'collaborator');
    expect(profile.average_rating).toBe(4.5);
    expect(profile.reviews_count).toBe(1);
    expect(profile.reviews[0]?.comment).toBe('Travail sérieux');
  });

  it('utilise les compteurs venus de offer-service', async () => {
    const counters = {
      completed_tasks_count: 2,
      recommendations_count: 3,
      hours_worked: 12,
    };
    const { service, offerCounters } = createService(
      user,
      undefined,
      false,
      false,
      null,
      null,
      counters,
    );

    const profile = await service.get(requesterId, userId);

    expect(offerCounters.getByCollaborator).toHaveBeenCalledWith(userId);
    expect(profile).toMatchObject(counters);
  });

  it('ajoute les champs liés à la tâche quand task_id est fourni', async () => {
    const { service } = createService();

    const profile = await service.get(requesterId, userId, { taskId });

    expect(profile.last_quiz_score).toBeNull();
    expect(profile.application_id).toBeNull();
  });

  it('renvoie le score et la candidature liés à la tâche au délégueur autorisé', async () => {
    const { service, offerContact } = createService(
      user,
      undefined,
      true,
      true,
      applicationId,
      4,
    );

    const profile = await service.get(requesterId, userId, { taskId });

    expect(offerContact.getEligibility).toHaveBeenCalledWith(
      userId,
      requesterId,
      taskId,
    );
    expect(profile.last_quiz_score).toBe(4);
    expect(profile.application_id).toBe(applicationId);
  });
});
