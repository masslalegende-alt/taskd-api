import { describe, expect, it } from 'vitest';
import { resolveService } from '../src/routes.js';

// Les 38 chemins du contrat (docs/taskd-api-contract.openapi.yaml), chacun
// rangé chez le service qui l'implémente. Si ce test casse après l'ajout
// d'une route, c'est qu'il faut mettre routes.ts à jour.
const AUTH_PATHS = [
  '/auth/register',
  '/auth/login',
  '/auth/logout',
  '/auth/active-role',
  '/auth/password/forgot',
  '/auth/password/reset',
  '/auth/email/verify',
  '/me',
  '/me/job-profiles',
  '/me/job-profiles/3f1c',
  '/me/cv',
  '/collaborators/9a2b/profile',
  '/skills',
];

const OFFER_PATHS = [
  '/me/offers',
  '/offers',
  '/offers/9a2b',
  '/offers/9a2b/publish',
  '/offers/9a2b/tasks',
  '/tasks/9a2b',
  '/tasks/9a2b/publish',
  '/tasks/9a2b/work-sessions',
  '/tasks/9a2b/recommendations',
  '/tasks/9a2b/attachments',
  '/tasks/9a2b/attachments/7c4d',
  '/attachments/7c4d/download-url',
  '/tasks/9a2b/quiz',
  '/tasks/9a2b/applications',
  '/open-tasks',
  '/open-tasks/9a2b',
  '/applications/7c4d',
  '/applications/7c4d/accept',
  '/applications/7c4d/reject',
  '/applications/7c4d/retest',
  '/applications/7c4d/respond',
  '/quiz-attempts',
  '/me/quiz-attempts',
  '/quiz-attempts/5e6f/current-question',
  '/quiz-attempts/5e6f/answers',
];

describe('resolveService — routes du contrat', () => {
  it('range chaque chemin d\'auth-service chez auth', () => {
    for (const path of AUTH_PATHS) {
      expect(resolveService(path), path).toBe('auth');
    }
  });

  it('range chaque chemin d\'offer-service chez offer', () => {
    for (const path of OFFER_PATHS) {
      expect(resolveService(path), path).toBe('offer');
    }
  });

  it('classe les 38 chemins du contrat sans oubli', () => {
    expect(AUTH_PATHS.length + OFFER_PATHS.length).toBe(38);
    const tous = [...AUTH_PATHS, ...OFFER_PATHS];
    expect(tous.every((path) => resolveService(path) !== null)).toBe(true);
  });
});

describe('resolveService — cas particuliers', () => {
  it('distingue /me (auth) de /me/offers et /me/quiz-attempts (offer)', () => {
    expect(resolveService('/me')).toBe('auth');
    expect(resolveService('/me/offers')).toBe('offer');
    expect(resolveService('/me/quiz-attempts')).toBe('offer');
  });

  it('accepte les sous-chemins d\'une ressource', () => {
    expect(resolveService('/tasks/9a2b/attachments/7c4d/download-url')).toBe(
      'offer',
    );
    expect(resolveService('/me/job-profiles/3f1c')).toBe('auth');
  });

  it('confie /health à offer-service (auth-service ne l\'a pas)', () => {
    expect(resolveService('/health')).toBe('offer');
  });
});

describe('resolveService — chemins inconnus', () => {
  it('refuse les chemins qui ressemblent à une route sans l\'être', () => {
    expect(resolveService('/author')).toBeNull();
    expect(resolveService('/me/offersx')).toBeNull();
    expect(resolveService('/tasksx')).toBeNull();
    expect(resolveService('/skill')).toBeNull();
  });

  it('refuse les chemins hors contrat', () => {
    expect(resolveService('/admin/users')).toBeNull();
    expect(resolveService('/internal/session')).toBeNull();
    expect(resolveService('/')).toBeNull();
  });
});
