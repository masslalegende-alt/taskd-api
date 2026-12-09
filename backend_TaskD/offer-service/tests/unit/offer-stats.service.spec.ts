import { describe, expect, it, vi } from 'vitest';
import { OfferStatsService } from '../../src/services/offer-stats.service.js';

const userId = '22222222-2222-4222-8222-222222222222';

function fakeRepository() {
  return {
    ratingSummary: vi.fn().mockResolvedValue({
      average_rating: 4.3,
      reviews_count: 2,
    }),
    reviews: vi.fn().mockResolvedValue([
      {
        author_name: 'Kofi Djonou',
        author_function: 'Chef de projet',
        rating: 4,
        comment: 'Travail sérieux',
        created_at: new Date('2026-11-20T10:00:00Z'),
      },
    ]),
  };
}

describe('OfferStatsService', () => {
  it('renvoie les notes et les avis du rôle demandé', async () => {
    const repository = fakeRepository();
    const service = new OfferStatsService(repository as never);

    const stats = await service.get(userId, 'collaborator');

    expect(repository.ratingSummary).toHaveBeenCalledWith(
      userId,
      'collaborator',
    );
    expect(repository.reviews).toHaveBeenCalledWith(userId, 'collaborator');
    expect(stats.average_rating).toBe(4.3);
    expect(stats.reviews_count).toBe(2);
    expect(stats.reviews[0]?.created_at).toBe('2026-11-20T10:00:00.000Z');
  });

  it('renvoie une note nulle sans avis', async () => {
    const repository = fakeRepository();
    repository.ratingSummary.mockResolvedValue({
      average_rating: null,
      reviews_count: 0,
    });
    repository.reviews.mockResolvedValue([]);
    const service = new OfferStatsService(repository as never);

    expect(await service.get(userId, 'delegator')).toEqual({
      average_rating: null,
      reviews_count: 0,
      reviews: [],
    });
  });
});
