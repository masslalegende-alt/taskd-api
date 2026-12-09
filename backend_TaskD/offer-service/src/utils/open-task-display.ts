import { SUMMARY_DESCRIPTION_LENGTH } from '../constants/open-tasks.js';
import type {
  AttachmentRow,
} from '../repositories/offer.repository.js';
import type {
  OpenTaskRow,
  TaskSkillRow,
} from '../repositories/open-task.repository.js';
import type {
  OfferStats,
  OpenTaskDetail,
  OpenTaskSummary,
} from '../types/offer.js';

export interface OpenTaskContext {
  skills: TaskSkillRow[];
  attachments: AttachmentRow[];
  reputation: OfferStats;
}

export function toOpenTaskSummary(
  row: OpenTaskRow,
  skills: TaskSkillRow[],
): OpenTaskSummary {
  return {
    id: row.id,
    name: row.name,
    description: truncate(row.description),
    skills: skills.map((skill) => ({ id: skill.id, name: skill.name })),
    budget: {
      currency: row.offer_currency.trim(),
      min: row.budget_min!,
      max: row.budget_max!,
    },
    deadline: row.deadline.toISOString(),
    delegator_name: row.delegator_name,
    already_applied: row.already_applied,
  };
}

export function toOpenTaskDetail(
  row: OpenTaskRow,
  context: OpenTaskContext,
): OpenTaskDetail {
  return {
    ...toOpenTaskSummary(row, context.skills),
    description: row.description,
    ...(row.required_level ? { required_level: row.required_level } : {}),
    places_left: Math.max(0, row.places_count - row.places_taken),
    attachments: context.attachments.map((attachment) => ({
      id: attachment.id,
      name: attachment.name,
      type: attachment.mime_type,
      size: attachment.size_bytes,
    })),
    has_quiz: row.has_quiz,
    quiz_questions_count: row.quiz_questions_count,
    delegator_average_rating: context.reputation.average_rating,
    delegator_reviews_count: context.reputation.reviews_count,
    delegator_reviews: context.reputation.reviews,
  };
}

function truncate(value: string): string {
  return value.length <= SUMMARY_DESCRIPTION_LENGTH
    ? value
    : `${value.slice(0, SUMMARY_DESCRIPTION_LENGTH - 1)}…`;
}
