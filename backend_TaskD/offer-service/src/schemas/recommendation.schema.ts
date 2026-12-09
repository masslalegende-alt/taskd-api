import { z } from 'zod';

export const createRecommendationSchema = z.strictObject({
  collaborator_id: z.string().uuid(),
});

export type CreateRecommendationBody = z.infer<
  typeof createRecommendationSchema
>;
