import { randomUUID } from 'node:crypto';
import { ValidationPipe, type INestApplication } from '@nestjs/common';
import { Test, type TestingModule } from '@nestjs/testing';
import cookieParser from 'cookie-parser';
import type { NextFunction, Request, Response } from 'express';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { ProblemDetailsFilter } from '../src/common/problem-details.filter.js';
import { DatabaseService } from '../src/database/database.service.js';
import { InMemoryEmailSender } from '../src/auth/email-sender.js';
import { UsersRepository } from '../src/auth/users.repository.js';
import { sha256Hex } from '../src/utils/hash.js';
import { validationExceptionFactory } from '../src/common/validation.js';

// Les tests doivent monter la même application que main.ts, sinon ils
// vérifieraient un comportement différent de celui de la production.

// Chaque compte demandé pendant la session est noté ici, puis supprimé dans
// afterAll : les tests ne laissent aucun orphelin dans la base de dev.
const emailsToCleanup = new Set<string>();

describe('Auth API (e2e)', () => {
  let app: INestApplication<App>;
  const server = () => app.getHttpServer();

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api/v1');
    app.use(cookieParser());
    app.use((_request: Request, response: Response, next: NextFunction) => {
      response.setHeader('Cache-Control', 'no-store');
      response.locals.correlationId = randomUUID();
      next();
    });
    app.useGlobalFilters(new ProblemDetailsFilter());
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
        exceptionFactory: validationExceptionFactory,
      }),
    );
    app.enableCors({
      origin: 'http://localhost:3000',
      credentials: true,
      methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type'],
    });
    await app.init();
  });

  afterAll(async () => {
    if (app) {
      const emails = [...emailsToCleanup];
      if (emails.length > 0) {
        // Les clés étrangères pointant vers identity.users sont en CASCADE
        // (sessions, rôles, CV, profils métier...) : une seule suppression
        // suffit à tout nettoyer.
        await app.get(DatabaseService).query(
          'DELETE FROM identity.users WHERE lower(email) = ANY($1)',
          [emails],
        );
      }
      await app.close();
    }
  });

  const registerWithCookie = async (
    email: string,
    role: 'delegator' | 'collaborator' = 'collaborator',
  ) => {
    const response = await request(server())
      .post('/api/v1/auth/register')
      .send(validRegistration(email, role))
      .expect(201);
    const cookie = getSessionCookie(response.headers['set-cookie']).split(
      ';',
      1,
    )[0]!;
    return { id: response.body.id as string, cookie };
  };

  const getSkills = async () => {
    const result = await app.get(DatabaseService).query<{
      id: string;
      name: string;
    }>('SELECT id, name FROM offer.skills ORDER BY name LIMIT 2');
    return result.rows;
  };

  it('accepte une requête préalable CORS avec identifiants', async () => {
    const response = await request(server())
      .options('/api/v1/auth/login')
      .set('Origin', 'http://localhost:3000')
      .set('Access-Control-Request-Method', 'POST')
      .set('Access-Control-Request-Headers', 'Content-Type')
      .expect(204);

    expect(response.headers['access-control-allow-origin']).toBe(
      'http://localhost:3000',
    );
    expect(response.headers['access-control-allow-credentials']).toBe('true');
  });

  it('refuse /me sans cookie de session', async () => {
    const response = await request(server())
      .get('/api/v1/me')
      .expect(401);

    expect(response.body.error.code).toBe('UNAUTHENTICATED');
    expect(response.body.error.correlation_id).toBeDefined();
    expect(response.headers['cache-control']).toBe('no-store');
  });

  it('inscrit un utilisateur et pose le cookie de session', async () => {
    const email = `register-${randomUUID()}@example.com`;
    const response = await request(server())
      .post('/api/v1/auth/register')
      .send(validRegistration(email))
      .expect(201);

    expect(response.body).toMatchObject({
      email,
      roles: ['collaborator'],
      profile_completed: false,
      avatar_url: null,
    });
    expect(response.body).not.toHaveProperty('password_hash');

    const cookie = getSessionCookie(response.headers['set-cookie']);
    expect(cookie).toMatch(/HttpOnly/i);
    // En HTTP local le navigateur ignore un cookie Secure : il n'est ajouté qu'en production.
    if (process.env.NODE_ENV === 'production') {
      expect(cookie).toMatch(/Secure/i);
    } else {
      expect(cookie).not.toMatch(/Secure/i);
    }
    expect(cookie).toMatch(/SameSite=Lax/i);
    expect(cookie).toMatch(/Max-Age=604800/i);
  });

  it('refuse un email déjà utilisé, quelle que soit la casse', async () => {
    const email = `duplicate-${randomUUID()}@example.com`;
    await request(server())
      .post('/api/v1/auth/register')
      .send(validRegistration(email))
      .expect(201);

    const response = await request(server())
      .post('/api/v1/auth/register')
      .send(validRegistration(email.toUpperCase()))
      .expect(409);

    expect(response.body.error.code).toBe('EMAIL_ALREADY_USED');
  });

  it('renvoie les erreurs de validation au format du contrat', async () => {
    const response = await request(server())
      .post('/api/v1/auth/register')
      .send({
        ...validRegistration(`invalid-${randomUUID()}@example.com`),
        phone_number: '2290197123456',
        password: 'SansChiffre',
        accept_cgu: false,
        champInconnu: 'interdit',
      })
      .expect(422);

    expect(response.body.error.code).toBe('VALIDATION_ERROR');
    expect(response.body.error.details).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ field: 'phone_number', code: 'INVALID_FORMAT' }),
        expect.objectContaining({
          field: 'password',
          code: 'PASSWORD_NEEDS_DIGIT',
        }),
        expect.objectContaining({ field: 'accept_cgu', code: 'MUST_BE_TRUE' }),
        expect.objectContaining({ field: 'champInconnu', code: 'UNKNOWN_FIELD' }),
      ]),
    );
  });

  it('refuse un corps qui n’est pas du JSON', async () => {
    const response = await request(server())
      .post('/api/v1/auth/login')
      .set('Content-Type', 'text/plain')
      .send('{}')
      .expect(415);

    expect(response.body.error.code).toBe('UNSUPPORTED_MEDIA_TYPE');
  });

  // Régression du 2026-12-02 : une route inconnue dérivait en 500
  // (NotFoundException non mappée dans ProblemDetailsFilter).
  it('renvoie 404 au format du contrat pour une route inconnue', async () => {
    const response = await request(server())
      .get('/api/v1/chemin-inexistant')
      .expect(404);

    expect(response.body.error.code).toBe('NOT_FOUND');
    expect(response.body.error.correlation_id).toBeTruthy();
  });

  it('donne la même erreur pour un email inconnu et un mauvais mot de passe', async () => {
    const email = `login-${randomUUID()}@example.com`;
    await request(server())
      .post('/api/v1/auth/register')
      .send(validRegistration(email))
      .expect(201);

    const unknown = await request(server())
      .post('/api/v1/auth/login')
      .send({
        identifier: `unknown-${randomUUID()}@example.com`,
        password: 'Motdepasse2026',
      })
      .expect(401);
    const wrong = await request(server())
      .post('/api/v1/auth/login')
      .send({ identifier: email, password: 'MauvaisMot1' })
      .expect(401);

    expect(unknown.body.error.code).toBe('INVALID_CREDENTIALS');
    expect(unknown.body.error.code).toBe(wrong.body.error.code);
  });

  it('connecte, lit le profil puis révoque la session', async () => {
    const email = `session-${randomUUID()}@example.com`;
    await request(server())
      .post('/api/v1/auth/register')
      .send(validRegistration(email))
      .expect(201);

    const login = await request(server())
      .post('/api/v1/auth/login')
      .send({ identifier: email.toUpperCase(), password: 'Motdepasse2026' })
      .expect(200);
    expect(login.body.email).toBe(email);

    const cookiePair = getSessionCookie(login.headers['set-cookie']).split(
      ';',
      1,
    )[0];
    await request(server())
      .get('/api/v1/me')
      .set('Cookie', cookiePair)
      .expect(200);

    await request(server())
      .post('/api/v1/auth/logout')
      .set('Cookie', cookiePair)
      .expect(204);

    await request(server())
      .get('/api/v1/me')
      .set('Cookie', cookiePair)
      .expect(401);
  });

  it('change le rôle actif quand le compte possède les deux rôles', async () => {
    const email = `role-ok-${randomUUID()}@example.com`;
    const registration = await request(server())
      .post('/api/v1/auth/register')
      .send(validRegistration(email))
      .expect(201);

    // L'inscription ne donne qu'un rôle : on ajoute le second comme le ferait un administrateur.
    await app.get(DatabaseService).query(
      'INSERT INTO identity.user_roles (user_id, role) VALUES ($1, $2) ON CONFLICT DO NOTHING',
      [registration.body.id, 'delegator'],
    );

    const login = await request(server())
      .post('/api/v1/auth/login')
      .send({ identifier: email, password: 'Motdepasse2026' })
      .expect(200);
    const cookiePair = getSessionCookie(login.headers['set-cookie']).split(
      ';',
      1,
    )[0];

    const me = await request(server())
      .get('/api/v1/me')
      .set('Cookie', cookiePair)
      .expect(200);
    expect(me.body.roles).toEqual(['collaborator', 'delegator']);

    const response = await request(server())
      .patch('/api/v1/auth/active-role')
      .set('Cookie', cookiePair)
      .send({ activeRole: 'delegator' })
      .expect(200);

    expect(response.body).toEqual({ role: 'delegator', activeRole: 'delegator' });
  });

  it('refuse un rôle non possédé et un champ absent', async () => {
    const email = `role-ko-${randomUUID()}@example.com`;
    await request(server())
      .post('/api/v1/auth/register')
      .send(validRegistration(email))
      .expect(201);

    const login = await request(server())
      .post('/api/v1/auth/login')
      .send({ identifier: email, password: 'Motdepasse2026' })
      .expect(200);
    const cookiePair = getSessionCookie(login.headers['set-cookie']).split(
      ';',
      1,
    )[0];

    const forbidden = await request(server())
      .patch('/api/v1/auth/active-role')
      .set('Cookie', cookiePair)
      .send({ activeRole: 'delegator' })
      .expect(403);
    expect(forbidden.body.error.code).toBe('ROLE_NOT_OWNED');

    const missing = await request(server())
      .patch('/api/v1/auth/active-role')
      .set('Cookie', cookiePair)
      .send({})
      .expect(422);
    expect(missing.body.error.code).toBe('VALIDATION_ERROR');
    expect(missing.body.error.details).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ field: 'activeRole', code: 'REQUIRED' }),
      ]),
    );
  });

  it('verrouille un identifiant après 5 échecs en 15 minutes', async () => {
    const identifier = `locked-${randomUUID()}@example.com`;
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const failed = await request(server())
        .post('/api/v1/auth/login')
        .send({ identifier, password: 'Motdepasse2026' })
        .expect(401);
      expect(failed.body.error.code).toBe('INVALID_CREDENTIALS');
    }

    const locked = await request(server())
      .post('/api/v1/auth/login')
      .send({ identifier, password: 'Motdepasse2026' })
      .expect(429);
    expect(locked.body.error.code).toBe('ACCOUNT_LOCKED');
    expect(Number(locked.headers['retry-after'])).toBeGreaterThan(0);
  });

  it('invalide les sessions d un compte suspendu', async () => {
    const email = `suspended-${randomUUID()}@example.com`;
    const registration = await request(server())
      .post('/api/v1/auth/register')
      .send(validRegistration(email))
      .expect(201);
    const login = await request(server())
      .post('/api/v1/auth/login')
      .send({ identifier: email, password: 'Motdepasse2026' })
      .expect(200);
    const cookiePair = getSessionCookie(login.headers['set-cookie']).split(
      ';',
      1,
    )[0];

    await request(server())
      .get('/api/v1/me')
      .set('Cookie', cookiePair)
      .expect(200);

    await app.get(UsersRepository).suspend(registration.body.id);

    const denied = await request(server())
      .get('/api/v1/me')
      .set('Cookie', cookiePair)
      .expect(403);
    expect(denied.body.error.code).toBe('ACCOUNT_SUSPENDED');

    await request(server())
      .post('/api/v1/auth/login')
      .send({ identifier: email, password: 'Motdepasse2026' })
      .expect(403);
  });

  it('répond 202 à forgot même pour un email inconnu', async () => {
    const sender = app.get(InMemoryEmailSender);
    sender.sent.length = 0;

    await request(server())
      .post('/api/v1/auth/password/forgot')
      .send({ email: `inconnu-${randomUUID()}@example.com` })
      .expect(202);
    expect(sender.sent).toHaveLength(0);

    const email = `forgot-${randomUUID()}@example.com`;
    await request(server())
      .post('/api/v1/auth/register')
      .send(validRegistration(email))
      .expect(201);
    await request(server())
      .post('/api/v1/auth/password/forgot')
      .send({ email })
      .expect(202);
    expect(sender.sent).toHaveLength(1);
    expect(sender.sent[0]?.email).toBe(email);
  });

  it('réinitialise le mot de passe et invalide les sessions', async () => {
    const email = `reset-${randomUUID()}@example.com`;
    await request(server())
      .post('/api/v1/auth/register')
      .send(validRegistration(email))
      .expect(201);
    const login = await request(server())
      .post('/api/v1/auth/login')
      .send({ identifier: email, password: 'Motdepasse2026' })
      .expect(200);
    const cookiePair = getSessionCookie(login.headers['set-cookie']).split(
      ';',
      1,
    )[0];

    const sender = app.get(InMemoryEmailSender);
    await request(server())
      .post('/api/v1/auth/password/forgot')
      .send({ email })
      .expect(202);
    const token = sender.sent.at(-1)?.token;
    expect(token).toBeDefined();

    await request(server())
      .post('/api/v1/auth/password/reset')
      .send({ token, new_password: 'Nouveaumotdepasse2026' })
      .expect(204);

    await request(server())
      .get('/api/v1/me')
      .set('Cookie', cookiePair)
      .expect(401);
    await request(server())
      .post('/api/v1/auth/login')
      .send({ identifier: email, password: 'Motdepasse2026' })
      .expect(401);
    await request(server())
      .post('/api/v1/auth/login')
      .send({ identifier: email, password: 'Nouveaumotdepasse2026' })
      .expect(200);

    const reused = await request(server())
      .post('/api/v1/auth/password/reset')
      .send({ token, new_password: 'Autremotdepasse2026' })
      .expect(400);
    expect(reused.body.error.code).toBe('INVALID_OR_EXPIRED_TOKEN');
  });

  it('refuse un jeton de réinitialisation expiré', async () => {
    const email = `expired-${randomUUID()}@example.com`;
    await request(server())
      .post('/api/v1/auth/register')
      .send(validRegistration(email))
      .expect(201);

    const sender = app.get(InMemoryEmailSender);
    await request(server())
      .post('/api/v1/auth/password/forgot')
      .send({ email })
      .expect(202);
    const token = sender.sent.at(-1)?.token;
    await app.get(DatabaseService).query(
      `UPDATE identity.password_reset_tokens
          SET expires_at = now() - interval '1 second'
        WHERE token_hash = $1`,
      [sha256Hex(token ?? '')],
    );

    const expired = await request(server())
      .post('/api/v1/auth/password/reset')
      .send({ token, new_password: 'Nouveaumotdepasse2026' })
      .expect(400);
    expect(expired.body.error.code).toBe('INVALID_OR_EXPIRED_TOKEN');
  });

  it('confirme une adresse email avec le jeton envoyé à l inscription', async () => {
    const email = `verify-${randomUUID()}@example.com`;
    const registration = await request(server())
      .post('/api/v1/auth/register')
      .send(validRegistration(email))
      .expect(201);

    const sender = app.get(InMemoryEmailSender);
    const lastEmail = sender.emailVerifications.at(-1);
    expect(lastEmail?.email).toBe(email);
    const token = lastEmail?.token;
    expect(token).toBeDefined();

    await request(server())
      .post('/api/v1/auth/email/verify')
      .send({})
      .expect(422);
    await request(server())
      .post('/api/v1/auth/email/verify')
      .send({ token })
      .expect(204);

    const verified = await app.get(DatabaseService).query<{
      email_verified_at: Date | null;
    }>('SELECT email_verified_at FROM identity.users WHERE id = $1', [
      registration.body.id,
    ]);
    expect(verified.rows[0]?.email_verified_at).not.toBeNull();

    const reused = await request(server())
      .post('/api/v1/auth/email/verify')
      .send({ token })
      .expect(400);
    expect(reused.body.error.code).toBe('INVALID_OR_EXPIRED_TOKEN');
  });

  it('refuse un jeton de confirmation expiré', async () => {
    const email = `verify-expired-${randomUUID()}@example.com`;
    await request(server())
      .post('/api/v1/auth/register')
      .send(validRegistration(email))
      .expect(201);

    const sender = app.get(InMemoryEmailSender);
    const token = sender.emailVerifications.at(-1)?.token;
    await app.get(DatabaseService).query(
      `UPDATE identity.email_verification_tokens
          SET expires_at = now() - interval '1 second'
        WHERE token_hash = $1`,
      [sha256Hex(token ?? '')],
    );

    const expired = await request(server())
      .post('/api/v1/auth/email/verify')
      .send({ token })
      .expect(400);
    expect(expired.body.error.code).toBe('INVALID_OR_EXPIRED_TOKEN');
  });

  it('gère les profils métier avec des rangs continus', async () => {
    const { cookie } = await registerWithCookie(
      `job-profile-${randomUUID()}@example.com`,
    );

    const first = await request(server())
      .post('/api/v1/me/job-profiles')
      .set('Cookie', cookie)
      .send({ title: 'Développeur front-end' })
      .expect(201);
    const second = await request(server())
      .post('/api/v1/me/job-profiles')
      .set('Cookie', cookie)
      .send({ title: 'Designer UI' })
      .expect(201);
    expect(first.body.rank).toBe(1);
    expect(second.body.rank).toBe(2);

    const list = await request(server())
      .get('/api/v1/me/job-profiles')
      .set('Cookie', cookie)
      .expect(200);
    expect(list.body.map((profile: { title: string }) => profile.title)).toEqual(
      ['Développeur front-end', 'Designer UI'],
    );

    const updated = await request(server())
      .patch(`/api/v1/me/job-profiles/${first.body.id}`)
      .set('Cookie', cookie)
      .send({ title: 'Développeur React' })
      .expect(200);
    expect(updated.body.title).toBe('Développeur React');

    const unchanged = await request(server())
      .patch(`/api/v1/me/job-profiles/${first.body.id}`)
      .set('Cookie', cookie)
      .send({})
      .expect(200);
    expect(unchanged.body.title).toBe('Développeur React');

    await request(server())
      .delete(`/api/v1/me/job-profiles/${first.body.id}`)
      .set('Cookie', cookie)
      .expect(204);

    const afterDelete = await request(server())
      .get('/api/v1/me/job-profiles')
      .set('Cookie', cookie)
      .expect(200);
    expect(afterDelete.body).toHaveLength(1);
    expect(afterDelete.body[0].rank).toBe(1);
    expect(afterDelete.body[0].title).toBe('Designer UI');
  });

  it('refuse un doublon et un sixième profil métier', async () => {
    const { cookie } = await registerWithCookie(
      `job-limit-${randomUUID()}@example.com`,
    );

    await request(server())
      .post('/api/v1/me/job-profiles')
      .set('Cookie', cookie)
      .send({ title: 'Développeur PHP' })
      .expect(201);

    const duplicate = await request(server())
      .post('/api/v1/me/job-profiles')
      .set('Cookie', cookie)
      .send({ title: 'développeur php' })
      .expect(409);
    expect(duplicate.body.error.code).toBe('JOB_PROFILE_TITLE_USED');

    for (let index = 2; index <= 5; index += 1) {
      await request(server())
        .post('/api/v1/me/job-profiles')
        .set('Cookie', cookie)
        .send({ title: `Profil ${index}` })
        .expect(201);
    }

    const sixth = await request(server())
      .post('/api/v1/me/job-profiles')
      .set('Cookie', cookie)
      .send({ title: 'Profil six' })
      .expect(409);
    expect(sixth.body.error.code).toBe('JOB_PROFILE_LIMIT_REACHED');
  });

  it('refuse les profils métier aux délégueurs et protège les profils des autres', async () => {
    const delegator = await registerWithCookie(
      `job-delegator-${randomUUID()}@example.com`,
      'delegator',
    );
    const denied = await request(server())
      .get('/api/v1/me/job-profiles')
      .set('Cookie', delegator.cookie)
      .expect(403);
    expect(denied.body.error.code).toBe('FORBIDDEN');

    const owner = await registerWithCookie(
      `job-owner-${randomUUID()}@example.com`,
    );
    const other = await registerWithCookie(
      `job-other-${randomUUID()}@example.com`,
    );
    const profile = await request(server())
      .post('/api/v1/me/job-profiles')
      .set('Cookie', owner.cookie)
      .send({ title: 'Chef de projet' })
      .expect(201);

    const hiddenUpdate = await request(server())
      .patch(`/api/v1/me/job-profiles/${profile.body.id}`)
      .set('Cookie', other.cookie)
      .send({ title: 'Autre titre' })
      .expect(404);
    expect(hiddenUpdate.body.error.code).toBe('JOB_PROFILE_NOT_FOUND');

    const hiddenDelete = await request(server())
      .delete(`/api/v1/me/job-profiles/${profile.body.id}`)
      .set('Cookie', other.cookie)
      .expect(404);
    expect(hiddenDelete.body.error.code).toBe('JOB_PROFILE_NOT_FOUND');
  });

  it('enregistre un CV complet et met à jour profile_completed', async () => {
    const { cookie } = await registerWithCookie(
      `cv-${randomUUID()}@example.com`,
    );

    const before = await request(server())
      .get('/api/v1/me/cv')
      .set('Cookie', cookie)
      .expect(200);
    expect(before.body).toEqual({
      function: '',
      biography: null,
      experiences: [],
      skills: [],
    });
    const meBefore = await request(server())
      .get('/api/v1/me')
      .set('Cookie', cookie)
      .expect(200);
    expect(meBefore.body.profile_completed).toBe(false);

    const skills = await getSkills();
    const saved = await request(server())
      .put('/api/v1/me/cv')
      .set('Cookie', cookie)
      .send(cvPayload(skills.map((skill) => skill.id)))
      .expect(200);
    expect(saved.body.experiences).toHaveLength(1);
    expect(saved.body.skills).toHaveLength(2);

    const reloaded = await request(server())
      .get('/api/v1/me/cv')
      .set('Cookie', cookie)
      .expect(200);
    expect(reloaded.body.function).toBe('Développeuse front-end');
    expect(reloaded.body.skills[0].name).toBe(skills[0].name);

    const meAfter = await request(server())
      .get('/api/v1/me')
      .set('Cookie', cookie)
      .expect(200);
    expect(meAfter.body.profile_completed).toBe(true);
  });

  it('accepte un CV avec seulement la fonction', async () => {
    const { cookie } = await registerWithCookie(
      `cv-minimal-${randomUUID()}@example.com`,
    );

    const saved = await request(server())
      .put('/api/v1/me/cv')
      .set('Cookie', cookie)
      .send({ function: 'Développeuse front-end' })
      .expect(200);
    expect(saved.body).toMatchObject({
      function: 'Développeuse front-end',
      experiences: [],
      skills: [],
    });

    const me = await request(server())
      .get('/api/v1/me')
      .set('Cookie', cookie)
      .expect(200);
    expect(me.body.profile_completed).toBe(false);
  });

  it('remplace le CV et refuse les dates futures ou les compétences inconnues', async () => {
    const { cookie } = await registerWithCookie(
      `cv-replace-${randomUUID()}@example.com`,
    );
    const skills = await getSkills();
    await request(server())
      .put('/api/v1/me/cv')
      .set('Cookie', cookie)
      .send(cvPayload(skills.map((skill) => skill.id)))
      .expect(200);

    const replacement = cvPayload([skills[1]!.id]);
    replacement.function = 'Lead front-end';
    replacement.experiences = [
      { name: 'Nouvelle expérience', start_date: '2023-01', end_date: null },
    ];
    const replaced = await request(server())
      .put('/api/v1/me/cv')
      .set('Cookie', cookie)
      .send(replacement)
      .expect(200);
    expect(replaced.body.function).toBe('Lead front-end');
    expect(replaced.body.experiences).toHaveLength(1);
    expect(replaced.body.experiences[0].end_date).toBeNull();
    expect(replaced.body.skills).toHaveLength(1);
    expect(replaced.body.skills[0].skill_id).toBe(skills[1]!.id);

    const future = new Date();
    future.setUTCMonth(future.getUTCMonth() + 2);
    const futureMonth = future.toISOString().slice(0, 7);
    const futurePayload = cvPayload(skills.map((skill) => skill.id));
    futurePayload.experiences[0]!.start_date = futureMonth;
    const invalidDate = await request(server())
      .put('/api/v1/me/cv')
      .set('Cookie', cookie)
      .send(futurePayload)
      .expect(422);
    expect(invalidDate.body.error.details[0].code).toBe('DATE_IN_FUTURE');

    const unknownSkill = await request(server())
      .put('/api/v1/me/cv')
      .set('Cookie', cookie)
      .send(cvPayload([randomUUID(), randomUUID()]))
      .expect(422);
    expect(unknownSkill.body.error.details[0].code).toBe('UNKNOWN_SKILL');

    const duplicateSkill = await request(server())
      .put('/api/v1/me/cv')
      .set('Cookie', cookie)
      .send(cvPayload([skills[0]!.id, skills[0]!.id]))
      .expect(422);
    expect(duplicateSkill.body.error.details[0].code).toBe('DUPLICATE_SKILL');
  });

  it('réserve le CV aux collaborateurs et protège GET /skills', async () => {
    const delegator = await registerWithCookie(
      `cv-delegator-${randomUUID()}@example.com`,
      'delegator',
    );
    const forbidden = await request(server())
      .get('/api/v1/me/cv')
      .set('Cookie', delegator.cookie)
      .expect(403);
    expect(forbidden.body.error.code).toBe('FORBIDDEN');
    const skills = await getSkills();
    await request(server())
      .put('/api/v1/me/cv')
      .set('Cookie', delegator.cookie)
      .send(cvPayload(skills.map((skill) => skill.id)))
      .expect(403);

    const { cookie } = await registerWithCookie(
      `cv-skills-${randomUUID()}@example.com`,
    );
    const results = await request(server())
      .get('/api/v1/skills?q=Docker')
      .set('Cookie', cookie)
      .expect(200);
    expect(results.body.some((skill: { name: string }) => skill.name === 'Docker')).toBe(true);

    await request(server()).get('/api/v1/skills').expect(401);
  });

  it('renvoie le profil public avec le CV et sans données privées', async () => {
    const owner = await registerWithCookie(
      `public-owner-${randomUUID()}@example.com`,
    );
    const visitor = await registerWithCookie(
      `public-visitor-${randomUUID()}@example.com`,
    );

    await request(server())
      .post('/api/v1/me/job-profiles')
      .set('Cookie', owner.cookie)
      .send({ title: 'Développeuse React' })
      .expect(201);
    const skills = await getSkills();
    await request(server())
      .put('/api/v1/me/cv')
      .set('Cookie', owner.cookie)
      .send(cvPayload(skills.map((skill) => skill.id)))
      .expect(200);

    const profile = await request(server())
      .get(`/api/v1/collaborators/${owner.id}/profile`)
      .set('Cookie', visitor.cookie)
      .expect(200);
    expect(profile.body).toMatchObject({
      user_id: owner.id,
      full_name: 'Awa Hounkpe',
      title: 'Développeuse React',
      avatar_url: null,
      completed_tasks_count: 0,
      recommendations_count: 0,
      hours_worked: 0,
      average_rating: null,
      reviews_count: 0,
      reviews: [],
    });
    expect(profile.body.cv.skills).toHaveLength(2);
    expect(profile.body).not.toHaveProperty('email');
    expect(profile.body).not.toHaveProperty('phone_number');
    expect(profile.body).not.toHaveProperty('last_quiz_score');
    expect(profile.body).not.toHaveProperty('application_id');
  });

  it('gère task_id, les profils absents et les identifiants invalides', async () => {
    const owner = await registerWithCookie(
      `public-task-${randomUUID()}@example.com`,
    );
    const visitor = await registerWithCookie(
      `public-task-visitor-${randomUUID()}@example.com`,
    );
    const taskId = randomUUID();

    const withTask = await request(server())
      .get(`/api/v1/collaborators/${owner.id}/profile?task_id=${taskId}`)
      .set('Cookie', visitor.cookie)
      .expect(200);
    expect(withTask.body.last_quiz_score).toBeNull();
    expect(withTask.body.application_id).toBeNull();

    await request(server())
      .get(`/api/v1/collaborators/${randomUUID()}/profile`)
      .set('Cookie', visitor.cookie)
      .expect(404);

    const delegator = await registerWithCookie(
      `public-delegator-${randomUUID()}@example.com`,
      'delegator',
    );
    const hidden = await request(server())
      .get(`/api/v1/collaborators/${delegator.id}/profile`)
      .set('Cookie', visitor.cookie)
      .expect(404);
    expect(hidden.body.error.code).toBe('NOT_FOUND');

    await request(server())
      .get(`/api/v1/collaborators/${owner.id}/profile?task_id=not-a-uuid`)
      .set('Cookie', visitor.cookie)
      .expect(422);
    await request(server())
      .get(`/api/v1/collaborators/${owner.id}/profile`)
      .expect(401);
  });

  it('valide une session pour un appel interne', async () => {
    const token = 'internal-token-for-tests';
    process.env.INTERNAL_SERVICE_TOKEN = token;
    const { cookie, id } = await registerWithCookie(
      `internal-session-${randomUUID()}@example.com`,
    );

    const session = await request(server())
      .get('/api/v1/internal/session')
      .set('Cookie', cookie)
      .set('x-internal-token', token)
      .expect(200);
    expect(session.body).toEqual({
      user_id: id,
      role: 'collaborator',
      profile_completed: false,
    });

    await request(server())
      .get('/api/v1/internal/session')
      .set('Cookie', cookie)
      .expect(403);
    await request(server())
      .get('/api/v1/internal/session')
      .set('x-internal-token', token)
      .expect(401);
  });
});

interface CvPayload {
  function: string;
  biography: string;
  experiences: {
    name: string;
    start_date: string;
    end_date: string | null;
    activity?: string;
  }[];
  skills: { skill_id: string; function: string }[];
}

function cvPayload(skillIds: string[]): CvPayload {
  return {
    function: 'Développeuse front-end',
    biography: 'Passionnée par les interfaces accessibles.',
    experiences: [
      {
        name: 'Développeuse chez TaskD',
        start_date: '2022-03',
        end_date: '2024-06',
        activity: 'Conception d interfaces et intégration.',
      },
    ],
    skills: skillIds.map((skill_id, index) => ({
      skill_id,
      function: index === 0 ? 'Intégration' : 'Déploiement',
    })),
  };
}

function validRegistration(
  email: string,
  role: 'delegator' | 'collaborator' = 'collaborator',
) {
  emailsToCleanup.add(email.trim().toLowerCase());
  return {
    last_name: 'Hounkpe',
    first_name: 'Awa',
    phone_number: '+22997000002',
    email,
    profession: 'Développeuse front-end',
    password: 'Motdepasse2026',
    role,
    accept_cgu: true,
  };
}

function getSessionCookie(cookieHeader: string | string[] | undefined): string {
  const headers = Array.isArray(cookieHeader)
    ? cookieHeader
    : cookieHeader
      ? [cookieHeader]
      : [];
  const cookie = headers.find((value) => value.startsWith('taskd_session='));
  if (!cookie) {
    throw new Error('La réponse ne contient pas le cookie de session.');
  }
  return cookie;
}
