import { Router } from 'express';
import { z } from 'zod';
import { QuizAttemptController } from '../controllers/quiz-attempt.controller.js';
import { requireAuth } from '../middlewares/require-auth.middleware.js';
import { requireRole } from '../middlewares/require-role.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';
import {
  answerSchema,
  attemptIdSchema,
  startAttemptSchema,
} from '../schemas/quiz-attempt.schema.js';

export const quizAttemptRoutes = Router();
const controller = new QuizAttemptController();

// Ces routes sont réservées au candidat : le délégueur ne passe jamais le quiz.
quizAttemptRoutes.post(
  '/quiz-attempts',
  requireAuth(),
  requireRole('collaborator'),
  validate(z.object({ body: startAttemptSchema })),
  controller.start,
);
quizAttemptRoutes.get(
  '/me/quiz-attempts',
  requireAuth(),
  requireRole('collaborator'),
  controller.list,
);
quizAttemptRoutes.get(
  '/quiz-attempts/:attempt_id/current-question',
  requireAuth(),
  requireRole('collaborator'),
  validate(z.object({ params: attemptIdSchema })),
  controller.currentQuestion,
);
quizAttemptRoutes.post(
  '/quiz-attempts/:attempt_id/answers',
  requireAuth(),
  requireRole('collaborator'),
  validate(z.object({ body: answerSchema, params: attemptIdSchema })),
  controller.answer,
);
