import { Router } from 'express';
import { applicationRoutes } from './application.routes.js';
import { attachmentRoutes } from './attachment.routes.js';
import { requireAuth } from '../middlewares/require-auth.middleware.js';
import { offerRoutes } from './offer.routes.js';
import { quizRoutes } from './quiz.routes.js';
import { taskRoutes } from './task.routes.js';

export const apiRoutes = Router();

// Chaque route porte son propre garde de rôle : 403 documenté ou 404 pour les routes owner-only.
apiRoutes.use(
  requireAuth(),
  applicationRoutes,
  offerRoutes,
  taskRoutes,
  quizRoutes,
  attachmentRoutes,
);
