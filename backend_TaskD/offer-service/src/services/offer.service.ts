import { AppError } from '../errors/app-error.js';
import { ERROR_CODES } from '../errors/codes.js';
import { OfferRepository, type OfferRow } from '../repositories/offer.repository.js';
import type { ListOffersQuery, OfferInput } from '../schemas/offer.schema.js';
import type { Offer, OfferSummary, Page } from '../types/offer.js';
import {
  createOfferContext,
  normalizeSearch,
  toOffer,
  type OfferContext,
} from '../utils/offer-display.js';

export class OfferService {
  constructor(private readonly offers: OfferRepository) {}

  async create(delegatorId: string, input: OfferInput): Promise<Offer> {
    const row = await this.offers.create(delegatorId, input);
    return this.buildOffer(row, true);
  }

  async list(
    delegatorId: string,
    query: ListOffersQuery,
  ): Promise<Page<OfferSummary>> {
    const rows = await this.offers.findAll(delegatorId);
    const context = await this.loadContext(rows);
    const search = query.q ? normalizeSearch(query.q) : undefined;

    const items = rows
      .map((row) => toOffer(row, context, false))
      .filter((offer) => {
        if (query.status && offer.status !== query.status) return false;
        if (!search) return true;
        return normalizeSearch(`${offer.name} ${offer.description ?? ''}`).includes(
          search,
        );
      });

    const start = (query.page - 1) * query.page_size;
    return {
      items: items.slice(start, start + query.page_size),
      page: query.page,
      page_size: query.page_size,
      total: items.length,
      has_more: start + query.page_size < items.length,
    };
  }

  async get(delegatorId: string, offerId: string): Promise<Offer> {
    const row = await this.offers.findOwned(delegatorId, offerId);
    if (!row) {
      throw new AppError(ERROR_CODES.OFFER_NOT_FOUND, 404);
    }
    return this.buildOffer(row, true);
  }

  async update(
    delegatorId: string,
    offerId: string,
    input: OfferInput,
  ): Promise<Offer> {
    const row = await this.offers.update(delegatorId, offerId, input);
    if (!row) {
      throw new AppError(ERROR_CODES.OFFER_NOT_FOUND, 404);
    }
    return this.buildOffer(row, true);
  }

  async publish(delegatorId: string, offerId: string): Promise<Offer> {
    const existing = await this.offers.findOwned(delegatorId, offerId);
    if (!existing) {
      throw new AppError(ERROR_CODES.OFFER_NOT_FOUND, 404);
    }
    const row =
      existing.status === 'published'
        ? existing
        : await this.offers.publish(delegatorId, offerId);

    if (!row) {
      throw new AppError(ERROR_CODES.VALIDATION_ERROR, 422, [
        { field: 'offer_id', code: 'NO_COMPLETE_TASK' },
      ]);
    }
    return this.buildOffer(row, true);
  }

  private async buildOffer(row: OfferRow, withTasks: boolean): Promise<Offer> {
    return toOffer(row, await this.loadContext([row]), withTasks);
  }

  private async loadContext(rows: OfferRow[]): Promise<OfferContext> {
    const ids = rows.map((row) => row.id);
    const [tasks, skills, applications, attachments, quizzes] =
      await Promise.all([
        this.offers.tasksForOffers(ids),
        this.offers.skillsForOffers(ids),
        this.offers.applicationsForOffers(ids),
        this.offers.attachmentsForOffers(ids),
        this.offers.quizTaskIds(ids),
      ]);
    return createOfferContext(tasks, skills, applications, attachments, quizzes);
  }
}
