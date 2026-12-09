import { z } from 'zod';
import {
  DEFAULT_OPEN_TASKS_PAGE_SIZE,
  MAX_OPEN_TASKS_PAGE_SIZE,
} from '../constants/open-tasks.js';

const skillIdsQuery = z.preprocess(
  (value) => (typeof value === 'string' ? value.split(',').filter(Boolean) : value),
  z.array(z.string().uuid()).optional(),
);

export const listOpenTasksQuerySchema = z.strictObject({
  q: z.string().optional(),
  skill_ids: skillIdsQuery,
  page: z.coerce.number().int().positive().default(1),
  page_size: z.coerce
    .number()
    .int()
    .min(1)
    .max(MAX_OPEN_TASKS_PAGE_SIZE)
    .default(DEFAULT_OPEN_TASKS_PAGE_SIZE),
});

export const openTaskIdSchema = z.strictObject({
  task_id: z.string().uuid(),
});

export type ListOpenTasksQuery = z.infer<typeof listOpenTasksQuerySchema>;
