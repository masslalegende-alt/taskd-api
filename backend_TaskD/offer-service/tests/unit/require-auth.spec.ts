import cookieParser from 'cookie-parser';
import express from 'express';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { errorMiddleware } from '../../src/middlewares/error.middleware.js';
import { requireAuth } from '../../src/middlewares/require-auth.middleware.js';
import { requireRole } from '../../src/middlewares/require-role.middleware.js';
import type { AuthenticatedRequest } from '../../src/types/request.js';

const userId = '22222222-2222-4222-8222-222222222222';
const fetchMock = vi.fn();

function createProtectedApp() {
  const app = express();
  app.use(cookieParser());
  app.get('/protected', requireAuth(), (req, response) => {
    response.json({ user: (req as AuthenticatedRequest).user });
  });
  app.get(
    '/delegator',
    requireAuth(),
    requireRole('delegator'),
    (_req, response) => {
      response.json({ ok: true });
    },
  );
  app.use(errorMiddleware);
  return app;
}

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

describe('requireAuth', () => {
  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('refuse une requête sans cookie sans appeler auth-service', async () => {
    const response = await request(createProtectedApp())
      .get('/protected')
      .expect(401);

    expect(response.body.error.code).toBe('UNAUTHENTICATED');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('demande la validation du cookie à auth-service', async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse({ user_id: userId, role: 'collaborator' }),
    );

    const response = await request(createProtectedApp())
      .get('/protected')
      .set('Cookie', 'taskd_session=token-de-test')
      .expect(200);

    expect(response.body.user).toEqual({
      id: userId,
      role: 'collaborator',
      profileCompleted: false,
    });
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('/internal/session'),
      expect.objectContaining({
        headers: expect.objectContaining({
          'x-internal-token': 'test-internal-token',
        }),
      }),
    );
  });

  it('refuse un cookie invalide signalé par auth-service', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ error: 'invalid' }, 401));

    const response = await request(createProtectedApp())
      .get('/protected')
      .set('Cookie', 'taskd_session=token-expire')
      .expect(401);

    expect(response.body.error.code).toBe('UNAUTHENTICATED');
  });

  it('signale une réponse interne inattendue', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ user_id: userId }, 200));

    const response = await request(createProtectedApp())
      .get('/protected')
      .set('Cookie', 'taskd_session=token-de-test')
      .expect(503);

    expect(response.body.error.code).toBe('AUTH_SERVICE_UNAVAILABLE');
  });

  it('refuse un collaborateur sur une route délégueur', async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse({ user_id: userId, role: 'collaborator' }),
    );

    const response = await request(createProtectedApp())
      .get('/delegator')
      .set('Cookie', 'taskd_session=token-de-test')
      .expect(403);

    expect(response.body.error.code).toBe('FORBIDDEN');
  });
});
