import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { OfferStatsClient } from './offer-stats.client.js';

const userId = '22222222-2222-4222-8222-222222222222';

beforeEach(() => {
  vi.stubEnv('OFFER_SERVICE_URL', 'http://offer.test');
  vi.stubEnv('INTERNAL_SERVICE_TOKEN', 'test-token');
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe('OfferStatsClient', () => {
  it('récupère les avis du rôle demandé avec le jeton interne', async () => {
    const body = {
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
    };
    const fetchMock = vi.fn(async () => ({
      ok: true,
      json: async () => body,
    })) as unknown as ReturnType<typeof vi.fn>;
    vi.stubGlobal('fetch', fetchMock);

    const stats = await new OfferStatsClient().get(userId, 'collaborator');

    expect(stats).toEqual(body);
    expect(fetchMock).toHaveBeenCalledWith(
      new URL(
        `/api/v1/internal/users/${userId}/stats?subject_role=collaborator`,
        'http://offer.test',
      ),
      expect.objectContaining({
        headers: { 'x-internal-token': 'test-token' },
      }),
    );
  });

  it('retourne des statistiques vides si offer-service refuse ou répond mal', async () => {
    const forbidden = vi.fn(async () => ({ ok: false })) as unknown as ReturnType<
      typeof vi.fn
    >;
    vi.stubGlobal('fetch', forbidden);
    expect(await new OfferStatsClient().get(userId, 'collaborator')).toEqual({
      average_rating: null,
      reviews_count: 0,
      reviews: [],
    });

    const invalid = vi.fn(async () => ({
      ok: true,
      json: async () => ({ average_rating: 4, reviews_count: 1 }),
    })) as unknown as ReturnType<typeof vi.fn>;
    vi.stubGlobal('fetch', invalid);
    expect(await new OfferStatsClient().get(userId, 'delegator')).toEqual({
      average_rating: null,
      reviews_count: 0,
      reviews: [],
    });
  });

  it('n’appelle pas offer-service sans configuration', async () => {
    vi.stubEnv('OFFER_SERVICE_URL', '');
    const fetchMock = vi.fn() as unknown as ReturnType<typeof vi.fn>;
    vi.stubGlobal('fetch', fetchMock);

    expect(await new OfferStatsClient().get(userId, 'collaborator')).toEqual({
      average_rating: null,
      reviews_count: 0,
      reviews: [],
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
