import { z } from 'zod';
import { moneySchema } from './offer.schema.js';

const dateTime = z.string().refine((value) => !Number.isNaN(Date.parse(value)), {
  message: 'invalid date-time',
});

const levelSchema = z.enum([
  'beginner',
  'intermediate',
  'advanced',
  'expert',
]);

export const taskStep1Schema = z.strictObject({
  name: z.string().min(5).max(120),
  description: z.string().min(30).max(5000),
  deadline: dateTime,
});

export const taskUpdateSchema = z.strictObject({
  name: z.string().min(5).max(120).optional(),
  description: z.string().min(30).max(5000).optional(),
  deadline: dateTime.optional(),
  skill_ids: z.array(z.string().uuid()).min(1).max(8).optional(),
  required_level: levelSchema.optional(),
  budget: moneySchema.optional(),
  places_count: z.number().int().min(1).optional(),
  status: z.literal('completed').optional(),
});

export const taskIdSchema = z.strictObject({
  task_id: z.string().uuid(),
});

export type TaskStep1 = z.infer<typeof taskStep1Schema>;
export type TaskUpdate = z.infer<typeof taskUpdateSchema>;
