import { Router, type RequestHandler } from 'express';
import multer, { MulterError } from 'multer';
import { z } from 'zod';
import { AttachmentController } from '../controllers/attachment.controller.js';
import { MAX_FILE_SIZE } from '../constants/files.js';
import { AppError } from '../errors/app-error.js';
import { ERROR_CODES } from '../errors/codes.js';
import { requireRoleOrNotFound } from '../middlewares/require-role-or-not-found.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';
import { taskAttachmentParamsSchema } from '../schemas/attachment.schema.js';
import { taskIdSchema } from '../schemas/task.schema.js';

export const attachmentRoutes = Router();
const controller = new AttachmentController();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_SIZE },
}).single('file');

const uploadFile: RequestHandler = (request, response, next) => {
  upload(request, response, (error) => {
    if (error instanceof MulterError && error.code === 'LIMIT_FILE_SIZE') {
      next(
        new AppError(ERROR_CODES.FILE_TOO_LARGE, 413, [
          { field: 'file', code: 'TOO_LARGE' },
        ]),
      );
      return;
    }
    next(error);
  });
};

attachmentRoutes.post(
  '/tasks/:task_id/attachments',
  requireRoleOrNotFound('delegator'),
  validate(z.object({ params: taskIdSchema })),
  uploadFile,
  controller.upload,
);
attachmentRoutes.delete(
  '/tasks/:task_id/attachments/:attachment_id',
  requireRoleOrNotFound('delegator'),
  validate(z.object({ params: taskAttachmentParamsSchema })),
  controller.remove,
);
