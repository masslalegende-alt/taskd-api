import { Router } from 'express';
import { z } from 'zod';
import { TaskController } from '../controllers/task.controller.js';
import { WorkSessionController } from '../controllers/work-session.controller.js';
import { RecommendationController } from '../controllers/recommendation.controller.js';
import { requireRole } from '../middlewares/require-role.middleware.js';
import { requireRoleOrNotFound } from '../middlewares/require-role-or-not-found.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';
import { offerIdSchema } from '../schemas/offer.schema.js';
import {
  taskIdSchema,
  taskStep1Schema,
  taskUpdateSchema,
} from '../schemas/task.schema.js';
import { createWorkSessionSchema } from '../schemas/work-session.schema.js';
import { createRecommendationSchema } from '../schemas/recommendation.schema.js';

export const taskRoutes = Router();
const controller = new TaskController();
const sessions = new WorkSessionController();
const recommendations = new RecommendationController();

taskRoutes.post(
  '/offers/:offer_id/tasks',
  requireRole('delegator'),
  validate(z.object({ body: taskStep1Schema, params: offerIdSchema })),
  controller.create,
);
taskRoutes.get(
  '/tasks/:task_id',
  requireRole('delegator'),
  validate(z.object({ params: taskIdSchema })),
  controller.get,
);
taskRoutes.patch(
  '/tasks/:task_id',
  requireRole('delegator'),
  validate(z.object({ body: taskUpdateSchema, params: taskIdSchema })),
  controller.update,
);
taskRoutes.post(
  '/tasks/:task_id/publish',
  requireRoleOrNotFound('delegator'),
  validate(z.object({ params: taskIdSchema })),
  controller.publish,
);
taskRoutes.post(
  '/tasks/:task_id/work-sessions',
  requireRole('delegator'),
  validate(
    z.object({ params: taskIdSchema, body: createWorkSessionSchema }),
  ),
  sessions.create,
);
taskRoutes.post(
  '/tasks/:task_id/recommendations',
  requireRole('delegator'),
  validate(
    z.object({ params: taskIdSchema, body: createRecommendationSchema }),
  ),
  recommendations.create,
);
