import type { OfferStatus } from '../schemas/offer.schema.js';
import type {
  ApplicationCountRow,
  AttachmentRow,
  OfferRow,
  OfferSkillRow,
  TaskRow,
} from '../repositories/offer.repository.js';
import type { Offer, OfferSummary } from '../types/offer.js';
import { toTask } from './task-display.js';

export interface OfferContext {
  tasks: Map<string, TaskRow[]>;
  skills: Map<string, Skill[]>;
  taskSkills: Map<string, OfferSkillRow[]>;
  applications: Map<string, ApplicationCountRow>;
  attachments: Map<string, AttachmentRow[]>;
  quizTaskIds: Set<string>;
}

interface Skill {
  id: string;
  name: string;
}

export function createOfferContext(
  tasks: TaskRow[],
  skills: OfferSkillRow[],
  applications: ApplicationCountRow[],
  attachments: AttachmentRow[],
  quizzes: { task_id: string }[],
): OfferContext {
  return {
    tasks: groupBy(tasks, (task) => task.offer_id),
    skills: groupBy(skills, (skill) => skill.offer_id),
    taskSkills: groupBy(skills, (skill) => skill.task_id),
    applications: new Map(applications.map((item) => [item.task_id, item])),
    attachments: groupBy(attachments, (item) => item.task_id),
    quizTaskIds: new Set(quizzes.map((quiz) => quiz.task_id)),
  };
}

export function normalizeSearch(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

export function deriveStatus(row: OfferRow, tasks: TaskRow[]): OfferStatus {
  if (row.status === 'draft') return 'draft';
  const active = tasks.filter((task) => task.status !== 'cancelled');
  if (active.length === 0) return 'completed';
  if (active.some((task) => task.status === 'assigned')) return 'in_progress';
  return 'pending';
}

export function toOffer(
  row: OfferRow,
  context: OfferContext,
  withTasks: boolean,
): Offer {
  const tasks = context.tasks.get(row.id) ?? [];
  const activeTasks = tasks.filter((task) => task.status !== 'cancelled');
  const applicationsCount = tasks.reduce(
    (total, task) => total + (context.applications.get(task.id)?.count ?? 0),
    0,
  );
  const availableTasksCount = tasks.filter((task) => {
    const accepted = context.applications.get(task.id)?.accepted_count ?? 0;
    return task.status === 'published' && accepted < task.places_count;
  }).length;
  const nearestDeadline = activeTasks.reduce<Date | null>(
    (nearest, task) =>
      !nearest || task.deadline < nearest ? task.deadline : nearest,
    null,
  );

  const summary: OfferSummary = {
    id: row.id,
    name: row.name,
    ...(row.description !== null ? { description: row.description } : {}),
    status: deriveStatus(row, tasks),
    budget: {
      currency: row.currency,
      min: row.budget_min,
      max: row.budget_max,
    },
    skills: context.skills.get(row.id) ?? [],
    nearest_deadline: nearestDeadline?.toISOString() ?? null,
    tasks_count: tasks.length,
    applications_count: applicationsCount,
    created_at: row.created_at.toISOString(),
  };

  return {
    ...summary,
    available_tasks_count: availableTasksCount,
    // Un dépassement de budget est un avertissement, pas un blocage.
    budget_warning: tasks.some(
      (task) => (task.budget_max ?? 0) > row.budget_max,
    ),
    ...(withTasks
      ? {
          tasks: tasks.map((task) =>
            toTask(task, row.currency, {
              skills: context.taskSkills.get(task.id) ?? [],
              attachments: context.attachments.get(task.id) ?? [],
              application: context.applications.get(task.id),
              hasQuiz: context.quizTaskIds.has(task.id),
            }),
          ),
        }
      : {}),
  };
}

function groupBy<T>(items: T[], key: (item: T) => string): Map<string, T[]> {
  const result = new Map<string, T[]>();
  for (const item of items) {
    const id = key(item);
    const group = result.get(id) ?? [];
    group.push(item);
    result.set(id, group);
  }
  return result;
}
