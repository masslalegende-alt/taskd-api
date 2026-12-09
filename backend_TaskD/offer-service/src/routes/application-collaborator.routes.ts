import { Router } from 'express';
import { z } from 'zod';
import { ApplicationController } from '../controllers/application.controller.js';
import { requireAuth } from '../middlewares/require-auth.middleware.js';
import { requireRole } from '../middlewares/require-role.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';
import {
  applicationIdSchema,
  applySchema,
  respondApplicationSchema,
} from '../schemas/application.schema.js';
import { taskIdSchema } from '../schemas/task.schema.js';

export const collaboratorApplicationRoutes = Router();
const controller = new ApplicationController();

collaboratorApplicationRoutes.post(
  '/tasks/:task_id/applications',
  requireAuth(),
  requireRole('collaborator'),
  validate(z.object({ body: applySchema, params: taskIdSchema })),
  controller.apply,
);
collaboratorApplicationRoutes.delete(
  '/applications/:application_id',
  requireAuth(),
  requireRole('collaborator'),
  validate(z.object({ params: applicationIdSchema })),
  controller.withdraw,
);
collaboratorApplicationRoutes.post(
  '/applications/:application_id/respond',
  requireAuth(),
  requireRole('collaborator'),
  validate(
    z.object({ body: respondApplicationSchema, params: applicationIdSchema }),
  ),
  controller.respond,
);
