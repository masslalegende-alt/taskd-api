import { Router } from 'express';
import { z } from 'zod';
import { AttachmentController } from '../controllers/attachment.controller.js';
import { validate } from '../middlewares/validate.middleware.js';
import {
  attachmentIdSchema,
  signedFileQuerySchema,
} from '../schemas/attachment.schema.js';

export const publicAttachmentRoutes = Router();
const controller = new AttachmentController();

publicAttachmentRoutes.get(
  '/:attachment_id/file',
  validate(
    z.object({ params: attachmentIdSchema, query: signedFileQuerySchema }),
  ),
  controller.serve,
);
