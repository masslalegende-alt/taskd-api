import cookieParser from 'cookie-parser';
import express from 'express';
import {
  errorMiddleware,
  notFoundMiddleware,
} from './middlewares/error.middleware.js';
import { correlationMiddleware } from './middlewares/correlation.middleware.js';
import { apiRoutes } from './routes/api.routes.js';
import { collaboratorApplicationRoutes } from './routes/application-collaborator.routes.js';
import { attachmentDownloadRoutes } from './routes/attachment-download.routes.js';
import { publicAttachmentRoutes } from './routes/attachment-public.routes.js';
import { healthRoutes } from './routes/health.routes.js';
import { internalRoutes } from './routes/internal.routes.js';
import { openTaskRoutes } from './routes/open-task.routes.js';
import { quizAttemptRoutes } from './routes/quiz-attempt.routes.js';

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.use(cookieParser());
  app.use(correlationMiddleware);
  app.use(express.json({ limit: '1mb' }));
  app.use(healthRoutes);
  app.use('/api/v1/open-tasks', openTaskRoutes);
  app.use('/api/v1', collaboratorApplicationRoutes);
  app.use('/api/v1', attachmentDownloadRoutes);
  app.use('/api/v1/attachments', publicAttachmentRoutes);
  app.use('/api/v1', internalRoutes);
  app.use('/api/v1', quizAttemptRoutes);
  app.use('/api/v1', apiRoutes);
  app.use(notFoundMiddleware);
  app.use(errorMiddleware);
  return app;
}
