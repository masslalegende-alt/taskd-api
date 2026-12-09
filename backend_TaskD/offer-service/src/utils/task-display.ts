import type {
  ApplicationCountRow,
  AttachmentRow,
  OfferSkillRow,
  TaskRow,
} from '../repositories/offer.repository.js';
import type { Task } from '../types/offer.js';

export interface TaskViewContext {
  skills: OfferSkillRow[];
  attachments: AttachmentRow[];
  application?: ApplicationCountRow;
  hasQuiz: boolean;
}

export function toTask(
  task: TaskRow,
  currency: string,
  context: TaskViewContext,
): Task {
  return {
    id: task.id,
    offer_id: task.offer_id,
    name: task.name,
    description: task.description,
    deadline: task.deadline.toISOString(),
    status: task.status,
    ...(task.required_level ? { required_level: task.required_level } : {}),
    ...(task.budget_min !== null && task.budget_max !== null
      ? {
          budget: {
            currency,
            min: task.budget_min,
            max: task.budget_max,
          },
        }
      : {}),
    places_count: task.places_count,
    places_left: Math.max(
      0,
      task.places_count - (context.application?.accepted_count ?? 0),
    ),
    skills: context.skills.map((skill) => ({
      id: skill.id,
      name: skill.name,
    })),
    attachments: context.attachments.map((attachment) => ({
      id: attachment.id,
      name: attachment.name,
      type: attachment.mime_type,
      size: attachment.size_bytes,
    })),
    has_quiz: context.hasQuiz,
    applications_count: context.application?.count ?? 0,
  };
}
