import { z } from 'zod';

export const profileCounterParamsSchema = z.strictObject({
  user_id: z.string().uuid(),
});
