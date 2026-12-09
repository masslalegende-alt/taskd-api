import { AppError } from '../errors/app-error.js';
import { ERROR_CODES } from '../errors/codes.js';
import {
  ApplicationRepository,
  type ApplicationTaskRow,
} from '../repositories/application.repository.js';
import { ApplicationWriteRepository } from '../repositories/application-write.repository.js';
import type {
  ApplyInput,
  ListApplicationsQuery,
} from '../schemas/application.schema.js';
import type { Application, QuizAttempt } from '../types/offer.js';
import { toApplication } from '../utils/application-display.js';
import { isDeadlineOpen } from '../utils/datetime.js';

export class ApplicationService {
  constructor(
    private readonly applications: ApplicationRepository,
    private readonly writes: ApplicationWriteRepository,
  ) {}

  async apply(
    collaboratorId: string,
    profileCompleted: boolean,
    taskId: string,
    input: ApplyInput,
  ): Promise<{ application: Application; quiz_attempt: QuizAttempt | null }> {
    if (!profileCompleted) {
      throw new AppError(ERROR_CODES.PROFILE_INCOMPLETE, 403);
    }
    const task = await this.applications.findTask(taskId);
    if (!task) throw new AppError(ERROR_CODES.TASK_NOT_FOUND, 404);
    if (task.offer_delegator_id === collaboratorId) {
      throw new AppError(ERROR_CODES.OWN_TASK, 403);
    }
    if (await this.applications.existsForTask(taskId, collaboratorId)) {
      throw new AppError(ERROR_CODES.ALREADY_APPLIED, 409);
    }
    if (!this.isOpen(task)) {
      throw new AppError(ERROR_CODES.TASK_NOT_OPEN, 409);
    }

    const created = await this.writes.create(
      taskId,
      collaboratorId,
      input.motivation_message,
      task.has_quiz,
    );
    const row = await this.applications.findContext(created.applicationId);
    if (!row) throw new AppError(ERROR_CODES.APPLICATION_NOT_FOUND, 404);
    const attempt = created.attempt
      ? {
          id: created.attempt.id,
          task_id: taskId,
          questions_count: created.attempt.questions_count,
          started_at: created.attempt.started_at.toISOString(),
          expires_at: created.attempt.expires_at.toISOString(),
        }
      : null;
    return { application: toApplication(row), quiz_attempt: attempt };
  }

  async list(
    delegatorId: string,
    taskId: string,
    query: ListApplicationsQuery,
  ): Promise<Application[]> {
    const task = await this.applications.findTask(taskId);
    if (!task || task.offer_delegator_id !== delegatorId) {
      throw new AppError(ERROR_CODES.TASK_NOT_FOUND, 404);
    }
    const rows = await this.applications.list(taskId, query.include_rejected);
    return rows.map(toApplication);
  }

  async withdraw(
    collaboratorId: string,
    applicationId: string,
  ): Promise<void> {
    const row = await this.collaboratorOwned(collaboratorId, applicationId);
    if (!['submitted', 'pending_quiz'].includes(row.status)) {
      throw new AppError(ERROR_CODES.APPLICATION_NOT_WITHDRAWABLE, 409);
    }
    if (!(await this.writes.withdraw(applicationId, collaboratorId))) {
      throw new AppError(ERROR_CODES.APPLICATION_NOT_WITHDRAWABLE, 409);
    }
  }

  async respond(
    collaboratorId: string,
    applicationId: string,
    decision: 'accept' | 'decline',
  ): Promise<Application> {
    const row = await this.collaboratorOwned(collaboratorId, applicationId);
    if (row.status !== 'selected') {
      throw new AppError(ERROR_CODES.APPLICATION_NOT_SELECTABLE, 409);
    }
    if (!row.respond_before || row.respond_before <= new Date()) {
      throw new AppError(ERROR_CODES.RESPONSE_EXPIRED, 409);
    }
    if (!(await this.writes.respond(applicationId, decision === 'accept'))) {
      throw new AppError(ERROR_CODES.RESPONSE_EXPIRED, 409);
    }
    const updated = await this.applications.findContext(applicationId);
    if (!updated) throw new AppError(ERROR_CODES.APPLICATION_NOT_FOUND, 404);
    return toApplication(updated);
  }

  private async collaboratorOwned(
    collaboratorId: string,
    applicationId: string,
  ) {
    const row = await this.applications.findContext(applicationId);
    if (!row || row.collaborator_id !== collaboratorId) {
      throw new AppError(ERROR_CODES.APPLICATION_NOT_FOUND, 404);
    }
    return row;
  }

  private isOpen(task: ApplicationTaskRow): boolean {
    return (
      task.status === 'published' &&
      isDeadlineOpen(task.deadline) &&
      task.places_taken < task.places_count
    );
  }
}
