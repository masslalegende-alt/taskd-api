import { Router } from 'express';
import { z } from 'zod';
import { ContactEligibilityController } from '../controllers/contact-eligibility.controller.js';
import { OfferStatsController } from '../controllers/offer-stats.controller.js';
import { ProfileCounterController } from '../controllers/profile-counter.controller.js';
import { requireInternalToken } from '../middlewares/require-internal-token.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';
import {
  contactEligibilityParamsSchema,
  contactEligibilityQuerySchema,
} from '../schemas/contact-eligibility.schema.js';
import {
  offerStatsParamsSchema,
  offerStatsQuerySchema,
} from '../schemas/offer-stats.schema.js';
import { profileCounterParamsSchema } from '../schemas/profile-counter.schema.js';

export const internalRoutes = Router();
const controller = new OfferStatsController();
const eligibility = new ContactEligibilityController();
const counters = new ProfileCounterController();

// Ces statistiques ne sont pas publiques : seul un autre service peut les demander.
// Le garde-fou est posé sur cette route seulement, sinon il bloque tout /api/v1.
internalRoutes.get(
  '/internal/users/:user_id/stats',
  requireInternalToken(),
  validate(
    z.object({
      params: offerStatsParamsSchema,
      query: offerStatsQuerySchema,
    }),
  ),
  controller.get,
);

internalRoutes.get(
  '/internal/collaborators/:user_id/contact',
  requireInternalToken(),
  validate(
    z.object({
      params: contactEligibilityParamsSchema,
      query: contactEligibilityQuerySchema,
    }),
  ),
  eligibility.get,
);

internalRoutes.get(
  '/internal/collaborators/:user_id/counters',
  requireInternalToken(),
  validate(z.object({ params: profileCounterParamsSchema })),
  counters.get,
);
