import { z } from 'zod';

export const contactEligibilityParamsSchema = z.strictObject({
  user_id: z.string().uuid(),
});

export const contactEligibilityQuerySchema = z.strictObject({
  delegator_id: z.string().uuid(),
  task_id: z.string().uuid().optional(),
});
