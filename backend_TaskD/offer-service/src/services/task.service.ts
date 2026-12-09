import { AppError } from '../errors/app-error.js';
import { ERROR_CODES } from '../errors/codes.js';
import type { OfferSkillRow, TaskRow } from '../repositories/offer.repository.js';
import { QuizRepository } from '../repositories/quiz.repository.js';
import {
  TaskRepository,
  type TaskWithOfferRow,
} from '../repositories/task.repository.js';
import type { TaskStep1, TaskUpdate } from '../schemas/task.schema.js';
import type { Task } from '../types/offer.js';
import { isDeadlineFarEnough } from '../utils/datetime.js';
import { toTask } from '../utils/task-display.js';

const MAX_TASKS_PER_OFFER = 10;

export class TaskService {
  constructor(
    private readonly tasks: TaskRepository,
    private readonly quizzes: QuizRepository,
  ) {}

  async create(
    delegatorId: string,
    offerId: string,
    input: TaskStep1,
  ): Promise<Task> {
    const offer = await this.tasks.findOwnedOffer(delegatorId, offerId);
    if (!offer) throw new AppError(ERROR_CODES.OFFER_NOT_FOUND, 404);
    assertDeadline(input.deadline);

    if ((await this.tasks.countByOffer(offerId)) >= MAX_TASKS_PER_OFFER) {
      throw new AppError(ERROR_CODES.TOO_MANY_TASKS, 409, [
        { field: 'offer_id', code: 'TASK_LIMIT_REACHED' },
      ]);
    }
    if (await this.tasks.nameExists(offerId, input.name)) {
      throw new AppError(ERROR_CODES.TASK_NAME_EXISTS, 409, [
        { field: 'name', code: 'ALREADY_EXISTS' },
      ]);
    }

    const row = await this.tasks.create(offerId, input);
    return this.build(row, offer.currency);
  }

  async get(delegatorId: string, taskId: string): Promise<Task> {
    const row = await this.ownedForRead(delegatorId, taskId);
    return this.build(row, row.offer_currency);
  }

  async update(
    delegatorId: string,
    taskId: string,
    patch: TaskUpdate,
  ): Promise<Task> {
    const row = await this.ownedForWrite(delegatorId, taskId);
    const { status, ...fields } = patch;
    if (Object.keys(fields).length === 0) {
      const closed =
        status === 'completed' ? await this.tasks.complete(taskId) : row;
      if (!closed) throw new AppError(ERROR_CODES.TASK_NOT_FOUND, 404);
      return this.build(closed, row.offer_currency);
    }

    const name = fields.name ?? row.name;
    const description = fields.description ?? row.description;
    const deadline = fields.deadline ?? row.deadline.toISOString();
    assertDeadline(deadline);

    if (name !== row.name && (await this.tasks.nameExists(row.offer_id, name, taskId))) {
      throw new AppError(ERROR_CODES.TASK_NAME_EXISTS, 409, [
        { field: 'name', code: 'ALREADY_EXISTS' },
      ]);
    }

    const skillIds =
      fields.skill_ids ?? (await this.tasks.taskSkillIds(taskId));
    if (fields.skill_ids && !(await this.tasks.skillsExist(skillIds))) {
      throw new AppError(ERROR_CODES.SKILL_NOT_FOUND, 422, [
        { field: 'skill_ids', code: 'UNKNOWN_SKILL' },
      ]);
    }

    const updated = await this.tasks.update(taskId, {
      name,
      description,
      deadline,
      requiredLevel: fields.required_level ?? row.required_level,
      budgetMin: fields.budget?.min ?? row.budget_min,
      budgetMax: fields.budget?.max ?? row.budget_max,
      placesCount: fields.places_count ?? row.places_count,
      skillIds,
    });
    if (!updated) throw new AppError(ERROR_CODES.TASK_NOT_FOUND, 404);
    const finalRow =
      status === 'completed' ? await this.tasks.complete(taskId) : updated;
    if (!finalRow) throw new AppError(ERROR_CODES.TASK_NOT_FOUND, 404);
    return this.build(finalRow, row.offer_currency);
  }

  async publish(delegatorId: string, taskId: string): Promise<Task> {
    const row = await this.ownedForWrite(delegatorId, taskId);
    const details: { field: string; code: string }[] = [];
    if (!isDeadlineFarEnough(row.deadline)) {
      details.push({ field: 'deadline', code: 'TOO_SOON' });
    }
    if (!row.required_level || row.budget_min === null || row.budget_max === null) {
      details.push({ field: 'task', code: 'INCOMPLETE' });
    }
    const skillIds = await this.tasks.taskSkillIds(taskId);
    if (skillIds.length < 1 || skillIds.length > 8) {
      details.push({ field: 'skill_ids', code: 'INVALID_COUNT' });
    }
    // Un quiz incomplet ne doit pas être publié avec la tâche.
    if (!(await this.quizzes.isValid(taskId))) {
      details.push({ field: 'quiz', code: 'INVALID_QUIZ' });
    }
    if (details.length > 0) {
      throw new AppError(ERROR_CODES.INVALID_TASK, 422, details);
    }

    const published = await this.tasks.publish(taskId);
    if (!published) {
      throw new AppError(ERROR_CODES.INVALID_TASK, 422, [
        { field: 'task', code: 'NOT_PUBLISHABLE' },
      ]);
    }
    return this.build(published, row.offer_currency);
  }

  private async ownedForRead(
    delegatorId: string,
    taskId: string,
  ): Promise<TaskWithOfferRow> {
    const row = await this.tasks.findWithOffer(taskId);
    if (!row || row.offer_delegator_id !== delegatorId) {
      throw new AppError(ERROR_CODES.TASK_NOT_FOUND, 404);
    }
    return row;
  }

  private async ownedForWrite(
    delegatorId: string,
    taskId: string,
  ): Promise<TaskWithOfferRow> {
    const row = await this.tasks.findWithOffer(taskId);
    if (!row || row.offer_delegator_id !== delegatorId) {
      throw new AppError(ERROR_CODES.TASK_NOT_FOUND, 404);
    }
    return row;
  }

  private async build(row: TaskRow, currency: string): Promise<Task> {
    const [skills, attachments, application, hasQuiz] = await Promise.all([
      this.tasks.skillsForTask(row.id),
      this.tasks.attachmentsForTask(row.id),
      this.tasks.applicationForTask(row.id),
      this.tasks.hasQuiz(row.id),
    ]);
    return toTask(row, currency, {
      skills: skills as OfferSkillRow[],
      attachments,
      application,
      hasQuiz,
    });
  }
}

function assertDeadline(value: string): void {
  if (!isDeadlineFarEnough(value)) {
    throw new AppError(ERROR_CODES.INVALID_TASK, 422, [
      { field: 'deadline', code: 'TOO_SOON' },
    ]);
  }
}
