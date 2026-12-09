import { Router } from 'express';
import { z } from 'zod';
import { QuizController } from '../controllers/quiz.controller.js';
import { requireRoleOrNotFound } from '../middlewares/require-role-or-not-found.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';
import { quizInputSchema } from '../schemas/quiz.schema.js';
import { taskIdSchema } from '../schemas/task.schema.js';

export const quizRoutes = Router();
const controller = new QuizController();

quizRoutes.get(
  '/tasks/:task_id/quiz',
  requireRoleOrNotFound('delegator'),
  validate(z.object({ params: taskIdSchema })),
  controller.get,
);
quizRoutes.put(
  '/tasks/:task_id/quiz',
  requireRoleOrNotFound('delegator'),
  validate(z.object({ body: quizInputSchema, params: taskIdSchema })),
  controller.save,
);
