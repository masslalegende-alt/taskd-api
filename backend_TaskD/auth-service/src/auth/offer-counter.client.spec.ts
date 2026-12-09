import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { OfferCounterClient } from './offer-counter.client.js';

const userId = '22222222-2222-4222-8222-222222222222';

beforeEach(() => {
  vi.stubEnv('OFFER_SERVICE_URL', 'http://offer.test');
  vi.stubEnv('INTERNAL_SERVICE_TOKEN', 'test-token');
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe('OfferCounterClient', () => {
  it('récupère les compteurs avec le jeton interne', async () => {
    const body = {
      completed_tasks_count: 2,
      recommendations_count: 3,
      hours_worked: 12,
    };
    const fetchMock = vi.fn(async () => ({
      ok: true,
      json: async () => body,
    })) as unknown as ReturnType<typeof vi.fn>;
    vi.stubGlobal('fetch', fetchMock);

    expect(await new OfferCounterClient().getByCollaborator(userId)).toEqual(
      body,
    );
    expect(fetchMock).toHaveBeenCalledWith(
      new URL(
        `/api/v1/internal/collaborators/${userId}/counters`,
        'http://offer.test',
      ),
      expect.objectContaining({
        headers: { 'x-internal-token': 'test-token' },
      }),
    );
  });

  it('retourne des compteurs nuls si offer-service refuse ou répond mal', async () => {
    const forbidden = vi.fn(async () => ({ ok: false })) as unknown as ReturnType<
      typeof vi.fn
    >;
    vi.stubGlobal('fetch', forbidden);
    expect(
      await new OfferCounterClient().getByCollaborator(userId),
    ).toEqual({
      completed_tasks_count: 0,
      recommendations_count: 0,
      hours_worked: 0,
    });

    const invalid = vi.fn(async () => ({
      ok: true,
      json: async () => ({ completed_tasks_count: 1 }),
    })) as unknown as ReturnType<typeof vi.fn>;
    vi.stubGlobal('fetch', invalid);
    expect(
      await new OfferCounterClient().getByCollaborator(userId),
    ).toEqual({
      completed_tasks_count: 0,
      recommendations_count: 0,
      hours_worked: 0,
    });
  });

  it('n’appelle pas offer-service sans configuration', async () => {
    vi.stubEnv('OFFER_SERVICE_URL', '');
    const fetchMock = vi.fn() as unknown as ReturnType<typeof vi.fn>;
    vi.stubGlobal('fetch', fetchMock);

    expect(
      await new OfferCounterClient().getByCollaborator(userId),
    ).toEqual({
      completed_tasks_count: 0,
      recommendations_count: 0,
      hours_worked: 0,
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
