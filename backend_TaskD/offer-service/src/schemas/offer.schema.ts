import { z } from 'zod';

export const offerStatusSchema = z.enum([
  'draft',
  'pending',
  'in_progress',
  'completed',
]);

export const moneySchema = z
  .strictObject({
    currency: z.string().regex(/^[A-Z]{3}$/).default('XOF'),
    min: z.number().int().positive(),
    max: z.number().int().positive(),
  })
  .refine((value) => value.max > value.min, {
    path: ['max'],
    message: 'max must be greater than min',
  });

export const offerInputSchema = z.strictObject({
  name: z.string().min(5).max(120),
  description: z.string().optional(),
  budget: moneySchema,
});

export const offerIdSchema = z.strictObject({
  offer_id: z.string().uuid(),
});

export const listOffersQuerySchema = z.strictObject({
  q: z.string().min(2).optional(),
  status: offerStatusSchema.optional(),
  page: z.coerce.number().int().positive().default(1),
  page_size: z.coerce.number().int().min(1).max(50).default(5),
});

export type OfferInput = z.infer<typeof offerInputSchema>;
export type ListOffersQuery = z.infer<typeof listOffersQuerySchema>;
export type OfferStatus = z.infer<typeof offerStatusSchema>;
