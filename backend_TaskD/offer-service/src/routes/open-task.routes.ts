import { Router } from 'express';
import { z } from 'zod';
import { OpenTaskController } from '../controllers/open-task.controller.js';
import { requireAuth } from '../middlewares/require-auth.middleware.js';
import { requireRole } from '../middlewares/require-role.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';
import {
  listOpenTasksQuerySchema,
  openTaskIdSchema,
} from '../schemas/open-task.schema.js';

export const openTaskRoutes = Router();
const controller = new OpenTaskController();

// Les routes publiques du catalogue sont pour les collaborateurs, pas les délégueurs.
openTaskRoutes.use(requireAuth(), requireRole('collaborator'));

openTaskRoutes.get(
  '/',
  validate(z.object({ query: listOpenTasksQuerySchema })),
  controller.list,
);
openTaskRoutes.get(
  '/:task_id',
  validate(z.object({ params: openTaskIdSchema })),
  controller.get,
);
