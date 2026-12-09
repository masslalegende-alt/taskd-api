import { Router } from 'express';
import { z } from 'zod';
import { OfferController } from '../controllers/offer.controller.js';
import { requireRole } from '../middlewares/require-role.middleware.js';
import { requireRoleOrNotFound } from '../middlewares/require-role-or-not-found.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';
import {
  listOffersQuerySchema,
  offerIdSchema,
  offerInputSchema,
} from '../schemas/offer.schema.js';

export const offerRoutes = Router();
const controller = new OfferController();

offerRoutes.get(
  '/me/offers',
  requireRole('delegator'),
  validate(z.object({ query: listOffersQuerySchema })),
  controller.list,
);
offerRoutes.post(
  '/offers',
  requireRole('delegator'),
  validate(z.object({ body: offerInputSchema })),
  controller.create,
);
offerRoutes.get(
  '/offers/:offer_id',
  requireRole('delegator'),
  validate(z.object({ params: offerIdSchema })),
  controller.get,
);
offerRoutes.patch(
  '/offers/:offer_id',
  requireRole('delegator'),
  validate(z.object({ body: offerInputSchema, params: offerIdSchema })),
  controller.update,
);
offerRoutes.post(
  '/offers/:offer_id/publish',
  requireRoleOrNotFound('delegator'),
  validate(z.object({ params: offerIdSchema })),
  controller.publish,
);
