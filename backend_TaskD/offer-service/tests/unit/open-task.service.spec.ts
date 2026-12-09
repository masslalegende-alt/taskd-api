import { describe, expect, it, vi } from 'vitest';
import { OpenTaskService } from '../../src/services/open-task.service.js';
import type { OfferStats } from '../../src/types/offer.js';

const collaboratorId = '22222222-2222-4222-8222-222222222222';

function row(id: string, name: string) {
  return {
    id,
    name,
    description: 'Une description suffisamment longue pour la carte',
    deadline: new Date('2027-01-01T00:00:00Z'),
    required_level: 'beginner',
    places_count: 2,
    budget_min: 1000,
    budget_max: 2000,
    offer_currency: 'XOF',
    delegator_id: '11111111-1111-4111-8111-111111111111',
    delegator_name: 'Kofi Djonou',
    places_taken: 0,
    already_applied: false,
    has_quiz: false,
    quiz_questions_count: 0,
    created_at: new Date('2026-11-27T00:00:00Z'),
  };
}

function fakeRepository(rows = [row('a', 'Développeur React')]) {
  return {
    findOpen: vi.fn().mockResolvedValue(rows),
    findOpenDetail: vi.fn().mockResolvedValue(rows[0]),
    skillsForTasks: vi.fn().mockResolvedValue([]),
    attachmentsForTasks: vi.fn().mockResolvedValue([]),
  };
}

function fakeOfferStats(
  reputation: OfferStats = {
    average_rating: null,
    reviews_count: 0,
    reviews: [],
  },
) {
  return { get: vi.fn().mockResolvedValue(reputation) };
}

describe('OpenTaskService', () => {
  it('filtre la recherche sans tenir compte des accents', async () => {
    const service = new OpenTaskService(
      fakeRepository() as never,
      fakeOfferStats() as never,
    );
    const page = await service.list(collaboratorId, {
      q: 'developpeur',
      page: 1,
      page_size: 10,
    });
    expect(page.total).toBe(1);
    expect(page.items[0]?.name).toBe('Développeur React');
  });

  it('renvoie un détail avec avis vide', async () => {
    const service = new OpenTaskService(
      fakeRepository() as never,
      fakeOfferStats() as never,
    );
    const task = await service.get(collaboratorId, 'a');
    expect(task.places_left).toBe(2);
    expect(task.delegator_average_rating).toBeNull();
    expect(task.delegator_reviews).toEqual([]);
  });

  it('affiche la réputation du délégueur', async () => {
    const reputation = {
      average_rating: 4.5,
      reviews_count: 1,
      reviews: [
        {
          author_name: 'Awa Hounkpe',
          author_function: 'Développeuse React',
          rating: 5,
          comment: 'Mission claire',
          created_at: '2026-11-20T10:00:00.000Z',
        },
      ],
    };
    const offerStats = fakeOfferStats(reputation);
    const service = new OpenTaskService(
      fakeRepository() as never,
      offerStats as never,
    );

    const task = await service.get(collaboratorId, 'a');

    expect(offerStats.get).toHaveBeenCalledWith(
      '11111111-1111-4111-8111-111111111111',
      'delegator',
    );
    expect(task.delegator_average_rating).toBe(4.5);
    expect(task.delegator_reviews_count).toBe(1);
    expect(task.delegator_reviews[0]?.comment).toBe('Mission claire');
  });
});
