import { AppError, internalError } from '../errors/app-error.js';
import { ERROR_CODES } from '../errors/codes.js';
import { QUIZ_SCORE_THRESHOLD } from '../constants/quiz-attempt.js';
import {
  QuizAttemptRepository,
  type AttemptRow,
} from '../repositories/quiz-attempt.repository.js';
import type { AnswerInput, StartAttemptInput } from '../schemas/quiz-attempt.schema.js';
import type {
  AttemptState,
  QuizAttempt,
  QuizAttemptSummary,
} from '../types/offer.js';
import { isDeadlineOpen } from '../utils/datetime.js';

export class QuizAttemptService {
  constructor(private readonly attempts: QuizAttemptRepository) {}

  async start(
    collaboratorId: string,
    input: StartAttemptInput,
  ): Promise<QuizAttempt> {
    const invitation = await this.attempts.findInvitation(
      input.application_id,
      collaboratorId,
    );
    if (!invitation) throw new AppError(ERROR_CODES.APPLICATION_NOT_FOUND, 404);
    if (
      invitation.task_status !== 'published' ||
      !isDeadlineOpen(invitation.task_deadline)
    ) {
      throw new AppError(ERROR_CODES.TASK_NOT_OPEN, 409);
    }
    if (!invitation.attempt_id) {
      throw new AppError(ERROR_CODES.RETEST_NOT_ALLOWED, 409);
    }
    if (invitation.attempt_status === 'in_progress') {
      const current = await this.owned(invitation.attempt_id, collaboratorId);
      return this.toQuizAttempt(current);
    }
    if (invitation.attempt_status === 'completed') {
      throw new AppError(ERROR_CODES.ATTEMPT_NOT_ACTIVE, 409);
    }
    if (
      invitation.invited_expires_at &&
      invitation.invited_expires_at <= new Date()
    ) {
      throw new AppError(ERROR_CODES.ATTEMPT_EXPIRED, 409);
    }

    const started = await this.attempts.startInvited(
      invitation.attempt_id,
      invitation.task_id,
    );
    if (!started) throw new AppError(ERROR_CODES.ATTEMPT_NOT_ACTIVE, 409);
    return this.toQuizAttempt(started);
  }

  async list(collaboratorId: string): Promise<QuizAttemptSummary[]> {
    const rows = await this.attempts.listForUser(collaboratorId);
    return rows.map((row) => {
      const takeable =
        (row.status === 'invited' || row.status === 'in_progress') &&
        !!row.expires_at &&
        row.expires_at > new Date() &&
        row.task_status === 'published' &&
        isDeadlineOpen(row.task_deadline);
      const status =
        row.status === 'completed'
          ? 'completed'
          : takeable
            ? 'to_take'
            : 'expired';
      return {
        id: row.id,
        task_name: row.task_name,
        offer_name: row.offer_name,
        status,
        score: status === 'completed' ? row.score : null,
        date: (row.submitted_at ?? row.started_at ?? row.created_at).toISOString(),
      };
    });
  }

  async currentQuestion(
    collaboratorId: string,
    attemptId: string,
  ): Promise<AttemptState> {
    const row = await this.owned(attemptId, collaboratorId);
    if (row.status === 'invited') {
      throw new AppError(ERROR_CODES.ATTEMPT_NOT_STARTED, 409);
    }
    if (row.status === 'completed') return this.completedState(row);

    if (row.expires_at && row.expires_at <= new Date()) {
      const expired = await this.attempts.finalizeIfExpired(attemptId);
      if (expired) return this.completedState(expired);
    }
    if (row.answered_count >= row.questions_count) {
      const finished = await this.attempts.finalizeNow(attemptId);
      if (finished) return this.completedState(finished);
    }
    return this.activeState(row);
  }

  async answer(
    collaboratorId: string,
    attemptId: string,
    input: AnswerInput,
  ): Promise<AttemptState> {
    const result = await this.attempts.answer(
      attemptId,
      collaboratorId,
      input.question_id,
      input.option_id,
    );
    switch (result.kind) {
      case 'not_found':
        throw new AppError(ERROR_CODES.ATTEMPT_NOT_FOUND, 404);
      case 'not_active':
        throw new AppError(ERROR_CODES.ATTEMPT_NOT_ACTIVE, 409);
      case 'out_of_order':
        // Interdit de répondre à une question déjà passée ou à venir.
        throw new AppError(ERROR_CODES.QUESTION_OUT_OF_ORDER, 409);
      case 'invalid_option':
        throw new AppError(ERROR_CODES.INVALID_OPTION, 422, [
          { field: 'option_id', code: 'INVALID_VALUE' },
        ]);
      case 'expired':
        return this.completedState(result.row);
      case 'ok':
        return result.row.status === 'completed'
          ? this.completedState(result.row)
          : this.activeState(result.row);
    }
  }

  private async owned(
    attemptId: string,
    collaboratorId: string,
  ): Promise<AttemptRow> {
    const row = await this.attempts.findForUser(attemptId, collaboratorId);
    if (!row) throw new AppError(ERROR_CODES.ATTEMPT_NOT_FOUND, 404);
    return row;
  }

  private async activeState(row: AttemptRow): Promise<AttemptState> {
    const index = row.answered_count + 1;
    const question = await this.attempts.findPublicQuestion(
      row.task_id,
      index,
    );
    if (!question || !row.expires_at) throw internalError();
    return {
      completed: false,
      current_index: index,
      questions_count: row.questions_count,
      expires_at: row.expires_at.toISOString(),
      question,
      result: null,
    };
  }

  private completedState(row: AttemptRow): AttemptState {
    if (row.score === null || !row.expires_at) throw internalError();
    return {
      completed: true,
      current_index: row.questions_count,
      questions_count: row.questions_count,
      expires_at: row.expires_at.toISOString(),
      question: null,
      result: { score: row.score, threshold: QUIZ_SCORE_THRESHOLD },
    };
  }

  private toQuizAttempt(row: AttemptRow): QuizAttempt {
    if (!row.started_at || !row.expires_at) throw internalError();
    return {
      id: row.id,
      task_id: row.task_id,
      questions_count: row.questions_count,
      started_at: row.started_at.toISOString(),
      expires_at: row.expires_at.toISOString(),
    };
  }
}
