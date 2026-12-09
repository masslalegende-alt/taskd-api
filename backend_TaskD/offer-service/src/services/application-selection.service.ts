import { AppError } from '../errors/app-error.js';
import { ERROR_CODES } from '../errors/codes.js';
import {
  ApplicationRepository,
  type ApplicationContextRow,
} from '../repositories/application.repository.js';
import { ApplicationSelectionRepository } from '../repositories/application-selection.repository.js';
import { ApplicationWriteRepository } from '../repositories/application-write.repository.js';
import type { Application } from '../types/offer.js';
import { toApplication } from '../utils/application-display.js';

export class ApplicationSelectionService {
  constructor(
    private readonly applications: ApplicationRepository,
    private readonly writes: ApplicationWriteRepository,
    private readonly selection: ApplicationSelectionRepository,
  ) {}

  async accept(
    delegatorId: string,
    applicationId: string,
    agreedAmount: number,
  ): Promise<Application> {
    await this.ownedByDelegator(delegatorId, applicationId);
    const result = await this.selection.accept(applicationId, agreedAmount);
    switch (result.kind) {
      case 'not_found':
        throw new AppError(ERROR_CODES.APPLICATION_NOT_FOUND, 404);
      case 'not_selectable':
        throw new AppError(ERROR_CODES.APPLICATION_NOT_SELECTABLE, 409);
      case 'no_places':
        throw new AppError(ERROR_CODES.NO_PLACES_LEFT, 409);
      case 'ok':
        return toApplication(result.row);
    }
  }

  async reject(
    delegatorId: string,
    applicationId: string,
    reason?: string,
  ): Promise<Application> {
    const row = await this.ownedByDelegator(delegatorId, applicationId);
    if (!['submitted', 'pending_quiz'].includes(row.status)) {
      throw new AppError(ERROR_CODES.APPLICATION_NOT_SELECTABLE, 409);
    }
    if (!(await this.writes.reject(applicationId, reason))) {
      throw new AppError(ERROR_CODES.APPLICATION_NOT_SELECTABLE, 409);
    }
    return this.reload(applicationId);
  }

  async retest(delegatorId: string, applicationId: string): Promise<void> {
    const row = await this.ownedByDelegator(delegatorId, applicationId);
    if (!row.has_quiz || row.status !== 'submitted' || row.has_retest) {
      throw new AppError(ERROR_CODES.RETEST_NOT_ALLOWED, 409);
    }
    if (!(await this.writes.createRetest(applicationId))) {
      throw new AppError(ERROR_CODES.RETEST_NOT_ALLOWED, 409);
    }
  }

  private async ownedByDelegator(
    delegatorId: string,
    applicationId: string,
  ): Promise<ApplicationContextRow> {
    const row = await this.applications.findContext(applicationId);
    if (!row || row.offer_delegator_id !== delegatorId) {
      throw new AppError(ERROR_CODES.APPLICATION_NOT_FOUND, 404);
    }
    return row;
  }

  private async reload(applicationId: string): Promise<Application> {
    const row = await this.applications.findContext(applicationId);
    if (!row) throw new AppError(ERROR_CODES.APPLICATION_NOT_FOUND, 404);
    return toApplication(row);
  }
}
