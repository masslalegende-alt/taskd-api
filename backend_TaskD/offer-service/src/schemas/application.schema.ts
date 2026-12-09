import { z } from 'zod';

export const applicationIdSchema = z.strictObject({
  application_id: z.string().uuid(),
});

export const applySchema = z.strictObject({
  motivation_message: z.string().max(1000).optional(),
});

export const listApplicationsQuerySchema = z.strictObject({
  include_rejected: z.coerce.boolean().default(false),
});

export const acceptApplicationSchema = z.strictObject({
  agreed_amount: z.number().int().positive(),
});

export const rejectApplicationSchema = z.strictObject({
  reason: z.string().max(500).optional(),
});

export const respondApplicationSchema = z.strictObject({
  decision: z.enum(['accept', 'decline']),
});

export type ApplyInput = z.infer<typeof applySchema>;
export type ListApplicationsQuery = z.infer<
  typeof listApplicationsQuerySchema
>;
