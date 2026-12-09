import { z } from 'zod';

export const attachmentIdSchema = z.strictObject({
  attachment_id: z.string().uuid(),
});

export const taskAttachmentParamsSchema = z.strictObject({
  task_id: z.string().uuid(),
  attachment_id: z.string().uuid(),
});

export const signedFileQuerySchema = z.strictObject({
  expires: z.coerce.number().int().positive(),
  token: z.string().min(1),
});
