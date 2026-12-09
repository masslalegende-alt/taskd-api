import express from 'express';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { errorMiddleware } from '../../src/middlewares/error.middleware.js';
import { validate } from '../../src/middlewares/validate.middleware.js';

const schema = z.object({
  body: z.strictObject({
    title: z.string().min(3).max(20),
    email: z.email().optional(),
  }),
});

function createApp() {
  const app = express();
  app.use(express.json());
  app.post('/test', validate(schema), (_req, response) => {
    response.status(204).send();
  });
  app.use(errorMiddleware);
  return app;
}

describe('validate', () => {
  it('accepte un corps conforme', async () => {
    await request(createApp())
      .post('/test')
      .send({ title: 'Offre valide' })
      .expect(204);
  });

  it('refuse un champ trop court avec un détail stable', async () => {
    const response = await request(createApp())
      .post('/test')
      .send({ title: 'x' })
      .expect(422);

    expect(response.body.error.code).toBe('VALIDATION_ERROR');
    expect(response.body.error.details[0]).toEqual({
      field: 'body.title',
      code: 'TOO_SHORT',
    });
  });

  it('signale un format invalide', async () => {
    const response = await request(createApp())
      .post('/test')
      .send({ title: 'Offre valide', email: 'pas-un-email' })
      .expect(422);

    expect(response.body.error.details).toEqual([
      { field: 'body.email', code: 'INVALID_FORMAT' },
    ]);
  });

  it('signale un champ inconnu', async () => {
    const response = await request(createApp())
      .post('/test')
      .send({ title: 'Offre valide', extra: true })
      .expect(422);

    expect(response.body.error.details).toEqual([
      { field: 'body.extra', code: 'UNKNOWN_FIELD' },
    ]);
  });
});
