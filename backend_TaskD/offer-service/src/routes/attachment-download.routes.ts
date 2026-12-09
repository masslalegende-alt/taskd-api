import { Router } from 'express';
import { z } from 'zod';
import { AttachmentController } from '../controllers/attachment.controller.js';
import { requireAuth } from '../middlewares/require-auth.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';
import { attachmentIdSchema } from '../schemas/attachment.schema.js';

export const attachmentDownloadRoutes = Router();
const controller = new AttachmentController();

attachmentDownloadRoutes.get(
  '/attachments/:attachment_id/download-url',
  requireAuth(),
  validate(z.object({ params: attachmentIdSchema })),
  controller.downloadUrl,
);
