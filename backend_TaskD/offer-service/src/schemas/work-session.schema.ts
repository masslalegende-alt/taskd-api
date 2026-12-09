import { z } from 'zod';

export const createWorkSessionSchema = z.strictObject({
  collaborator_id: z.string().uuid(),
  duration_minutes: z.number().int().positive(),
});

export type CreateWorkSessionBody = z.infer<typeof createWorkSessionSchema>;
