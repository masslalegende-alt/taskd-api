import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../../src/app.js';

describe('GET /health', () => {
  it('répond sans base ni session', async () => {
    const response = await request(createApp()).get('/health').expect(200);

    expect(response.body).toEqual({ status: 'ok' });
    expect(response.headers['cache-control']).toBe('no-store');
    expect(response.headers['x-correlation-id']).toBeDefined();
  });

  it('renvoie une erreur stable pour une route inconnue', async () => {
    const response = await request(createApp()).get('/inconnu').expect(404);

    expect(response.body.error.code).toBe('NOT_FOUND');
    expect(response.body.error.correlation_id).toBeDefined();
  });
});
