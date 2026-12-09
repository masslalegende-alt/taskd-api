import { z } from 'zod';
import { applicationIdSchema } from './application.schema.js';

export const startAttemptSchema = applicationIdSchema;

export const attemptIdSchema = z.strictObject({
  attempt_id: z.string().uuid(),
});

export const answerSchema = z.strictObject({
  question_id: z.string().uuid(),
  option_id: z.string().uuid(),
});

export type StartAttemptInput = z.infer<typeof startAttemptSchema>;
export type AnswerInput = z.infer<typeof answerSchema>;
