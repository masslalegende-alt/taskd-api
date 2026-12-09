import { describe, expect, it, vi } from 'vitest';
import {
  OfferRepository,
  type OfferRow,
  type TaskRow,
} from '../../src/repositories/offer.repository.js';
import { OfferService } from '../../src/services/offer.service.js';

const delegatorId = '11111111-1111-4111-8111-111111111111';

function offerRow(overrides: Partial<OfferRow> = {}): OfferRow {
  return {
    id: '22222222-2222-4222-8222-222222222222',
    delegator_id: delegatorId,
    name: 'Offre de test',
    description: null,
    status: 'draft',
    currency: 'XOF',
    budget_min: 100,
    budget_max: 200,
    published_at: null,
    created_at: new Date('2026-01-01T00:00:00Z'),
    ...overrides,
  };
}

function taskRow(overrides: Partial<TaskRow> = {}): TaskRow {
  return {
    id: '33333333-3333-4333-8333-333333333333',
    offer_id: '22222222-2222-4222-8222-222222222222',
    name: 'Tâche',
    description: 'Description',
    deadline: new Date('2026-02-01T00:00:00Z'),
    status: 'published',
    required_level: 'intermediate',
    budget_min: 40,
    budget_max: 80,
    places_count: 1,
    ...overrides,
  };
}

function fakeRepository(
  overrides: Partial<OfferRepository> = {},
): OfferRepository {
  return {
    create: vi.fn(),
    findAll: vi.fn().mockResolvedValue([]),
    findOwned: vi.fn(),
    update: vi.fn(),
    publish: vi.fn(),
    tasksForOffers: vi.fn().mockResolvedValue([]),
    skillsForOffers: vi.fn().mockResolvedValue([]),
    applicationsForOffers: vi.fn().mockResolvedValue([]),
    attachmentsForOffers: vi.fn().mockResolvedValue([]),
    quizTaskIds: vi.fn().mockResolvedValue([]),
    ...overrides,
  } as unknown as OfferRepository;
}

describe('OfferService', () => {
  it('crée une offre en brouillon', async () => {
    const row = offerRow();
    const repository = fakeRepository({
      create: vi.fn().mockResolvedValue(row),
    });

    const result = await new OfferService(repository).create(delegatorId, {
      name: 'Offre de test',
      budget: { currency: 'XOF', min: 100, max: 200 },
    });

    expect(result.status).toBe('draft');
    expect(result.id).toBe(row.id);
  });

  it('recherche sans tenir compte des accents ni de la casse', async () => {
    const rows = [
      offerRow({ id: 'a0000000-0000-4000-8000-000000000001', name: 'Café' }),
      offerRow({ id: 'a0000000-0000-4000-8000-000000000002', name: 'cafe' }),
      offerRow({ id: 'a0000000-0000-4000-8000-000000000003', name: 'Autre' }),
    ];
    const repository = fakeRepository({
      findAll: vi.fn().mockResolvedValue(rows),
    });

    const result = await new OfferService(repository).list(delegatorId, {
      q: 'CAFE',
      page: 1,
      page_size: 1,
    });

    expect(result.total).toBe(2);
    expect(result.items).toHaveLength(1);
    expect(result.has_more).toBe(true);
  });

  it('dérive le statut in_progress des tâches attribuées', async () => {
    const row = offerRow({ status: 'published' });
    const repository = fakeRepository({
      findAll: vi.fn().mockResolvedValue([row]),
      tasksForOffers: vi
        .fn()
        .mockResolvedValue([taskRow({ status: 'assigned' })]),
    });

    const result = await new OfferService(repository).list(delegatorId, {
      page: 1,
      page_size: 5,
    });

    expect(result.items[0]?.status).toBe('in_progress');
  });

  it("refuse la lecture d'une offre d'un autre délégueur", async () => {
    const repository = fakeRepository({
      findOwned: vi.fn().mockResolvedValue(undefined),
    });

    await expect(
      new OfferService(repository).get(delegatorId, rowId()),
    ).rejects.toMatchObject({ status: 404, code: 'OFFER_NOT_FOUND' });
  });

  it("refuse la modification d'une offre d'un autre délégueur", async () => {
    const repository = fakeRepository({
      update: vi.fn().mockResolvedValue(undefined),
    });

    await expect(
      new OfferService(repository).update(delegatorId, rowId(), {
        name: 'Nouveau nom',
        budget: { currency: 'XOF', min: 100, max: 200 },
      }),
    ).rejects.toMatchObject({ status: 404, code: 'OFFER_NOT_FOUND' });
  });

  it('refuse la publication sans tâche complète', async () => {
    const row = offerRow();
    const repository = fakeRepository({
      findOwned: vi.fn().mockResolvedValue(row),
      publish: vi.fn().mockResolvedValue(undefined),
    });

    await expect(
      new OfferService(repository).publish(delegatorId, row.id),
    ).rejects.toMatchObject({ status: 422, code: 'VALIDATION_ERROR' });
  });

  it('publie une offre avec une tâche complète', async () => {
    const row = offerRow({ status: 'published' });
    const repository = fakeRepository({
      findOwned: vi.fn().mockResolvedValue(offerRow()),
      publish: vi.fn().mockResolvedValue(row),
      tasksForOffers: vi.fn().mockResolvedValue([taskRow()]),
    });

    const result = await new OfferService(repository).publish(
      delegatorId,
      row.id,
    );

    expect(result.status).toBe('pending');
    expect(result.tasks).toHaveLength(1);
  });

  it('calcule budget_warning sans bloquer la lecture', async () => {
    const row = offerRow();
    const repository = fakeRepository({
      findOwned: vi.fn().mockResolvedValue(row),
      tasksForOffers: vi.fn().mockResolvedValue([
        taskRow({ budget_max: 300 }),
      ]),
    });

    const result = await new OfferService(repository).get(delegatorId, row.id);

    expect(result.budget_warning).toBe(true);
  });
});

function rowId(): string {
  return '22222222-2222-4222-8222-222222222222';
}
