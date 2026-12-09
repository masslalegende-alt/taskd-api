import { Router } from 'express';
import { z } from 'zod';
import { ApplicationSelectionController } from '../controllers/application-selection.controller.js';
import { ApplicationController } from '../controllers/application.controller.js';
import { requireRole } from '../middlewares/require-role.middleware.js';
import { requireRoleOrNotFound } from '../middlewares/require-role-or-not-found.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';
import {
  acceptApplicationSchema,
  applicationIdSchema,
  listApplicationsQuerySchema,
  rejectApplicationSchema,
} from '../schemas/application.schema.js';
import { taskIdSchema } from '../schemas/task.schema.js';

export const applicationRoutes = Router();
const controller = new ApplicationController();
const selection = new ApplicationSelectionController();

applicationRoutes.get(
  '/tasks/:task_id/applications',
  requireRole('delegator'),
  validate(
    z.object({ query: listApplicationsQuerySchema, params: taskIdSchema }),
  ),
  controller.list,
);
applicationRoutes.post(
  '/applications/:application_id/accept',
  requireRole('delegator'),
  validate(
    z.object({ body: acceptApplicationSchema, params: applicationIdSchema }),
  ),
  selection.accept,
);
applicationRoutes.post(
  '/applications/:application_id/reject',
  requireRole('delegator'),
  validate(
    z.object({ body: rejectApplicationSchema, params: applicationIdSchema }),
  ),
  selection.reject,
);
applicationRoutes.post(
  '/applications/:application_id/retest',
  requireRoleOrNotFound('delegator'),
  validate(z.object({ params: applicationIdSchema })),
  selection.retest,
);
