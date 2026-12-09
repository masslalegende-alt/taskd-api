import { AppError } from '../errors/app-error.js';
import { ERROR_CODES } from '../errors/codes.js';
import { WorkSessionRepository, type WorkSessionRow } from '../repositories/work-session.repository.js';

export interface CreateWorkSessionInput {
  collaborator_id: string;
  duration_minutes: number;
}

export interface WorkSession {
  id: string;
  task_id: string;
  application_id: string;
  collaborator_id: string;
  duration_minutes: number;
  created_at: string;
}

export class WorkSessionService {
  constructor(private readonly repository: WorkSessionRepository) {}

  async create(
    delegatorId: string,
    taskId: string,
    input: CreateWorkSessionInput,
  ): Promise<WorkSession> {
    const context = await this.repository.findContext(
      taskId,
      input.collaborator_id,
    );
    if (!context || context.delegator_id !== delegatorId) {
      throw new AppError(ERROR_CODES.TASK_NOT_FOUND, 404);
    }
    if (context.task_status !== 'completed') {
      throw conflict('task', 'NOT_COMPLETED');
    }
    if (
      !context.application_id ||
      context.application_status !== 'accepted'
    ) {
      throw conflict('application', 'NOT_ACCEPTED');
    }

    const row = await this.repository.create(
      taskId,
      context.application_id,
      input.collaborator_id,
      input.duration_minutes,
    );
    if (!row) throw conflict('task_id', 'ALREADY_EXISTS');
    return toWorkSession(row);
  }
}

function conflict(field: string, code: string): AppError {
  return new AppError(ERROR_CODES.WORK_SESSION_CONFLICT, 409, [
    { field, code },
  ]);
}

function toWorkSession(row: WorkSessionRow): WorkSession {
  return {
    id: row.id,
    task_id: row.task_id,
    application_id: row.application_id,
    collaborator_id: row.collaborator_id,
    duration_minutes: Number(row.duration_minutes),
    created_at: row.created_at.toISOString(),
  };
}
