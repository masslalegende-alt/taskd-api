import { z } from 'zod';

export const offerStatsParamsSchema = z.strictObject({
  user_id: z.string().uuid(),
});

export const offerStatsQuerySchema = z.strictObject({
  subject_role: z.enum(['delegator', 'collaborator']),
});

export type OfferStatsQuery = z.infer<typeof offerStatsQuerySchema>;
