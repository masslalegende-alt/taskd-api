import { AppError } from '../errors/app-error.js';
import { ERROR_CODES } from '../errors/codes.js';
import { OpenTaskRepository } from '../repositories/open-task.repository.js';
import { OfferStatsService } from './offer-stats.service.js';
import type { ListOpenTasksQuery } from '../schemas/open-task.schema.js';
import type { OpenTaskDetail, OpenTaskSummary, Page } from '../types/offer.js';
import {
  toOpenTaskDetail,
  toOpenTaskSummary,
} from '../utils/open-task-display.js';
import { normalizeSearch } from '../utils/offer-display.js';

export class OpenTaskService {
  constructor(
    private readonly openTasks: OpenTaskRepository,
    private readonly offerStats: OfferStatsService,
  ) {}

  async list(
    collaboratorId: string,
    query: ListOpenTasksQuery,
  ): Promise<Page<OpenTaskSummary>> {
    const rows = await this.openTasks.findOpen(
      collaboratorId,
      query.skill_ids ?? [],
    );
    const search = query.q ? normalizeSearch(query.q) : undefined;
    const matching = rows.filter((row) => {
      if (!search) return true;
      return normalizeSearch(
        `${row.name} ${row.description} ${row.delegator_name}`,
      ).includes(search);
    });

    const start = (query.page - 1) * query.page_size;
    const pageRows = matching.slice(start, start + query.page_size);
    const skills = await this.openTasks.skillsForTasks(
      pageRows.map((row) => row.id),
    );
    const byTask = new Map<string, typeof skills>();
    for (const skill of skills) {
      byTask.set(skill.task_id, [...(byTask.get(skill.task_id) ?? []), skill]);
    }

    return {
      items: pageRows.map((row) =>
        toOpenTaskSummary(row, byTask.get(row.id) ?? []),
      ),
      page: query.page,
      page_size: query.page_size,
      total: matching.length,
      has_more: start + query.page_size < matching.length,
    };
  }

  async get(
    collaboratorId: string,
    taskId: string,
  ): Promise<OpenTaskDetail> {
    const row = await this.openTasks.findOpenDetail(collaboratorId, taskId);
    if (!row) throw new AppError(ERROR_CODES.TASK_NOT_FOUND, 404);
    // La réputation du délégueur vient de la même source que GET /users/:id/stats.
    const [skills, attachments, reputation] = await Promise.all([
      this.openTasks.skillsForTasks([taskId]),
      this.openTasks.attachmentsForTasks([taskId]),
      this.offerStats.get(row.delegator_id, 'delegator'),
    ]);
    return toOpenTaskDetail(row, { skills, attachments, reputation });
  }
}
