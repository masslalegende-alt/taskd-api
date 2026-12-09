import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { afterAll, afterEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../../src/app.js';
import { query } from '../../src/config/db.js';

const kofi = '11111111-1111-4111-8111-111111111111';
const awa = '22222222-2222-4222-8222-222222222222';
const yao = '33333333-3333-4333-8333-333333333333';
const prefix = `Tâche test ${randomUUID()}`;

afterEach(() => {
  vi.restoreAllMocks();
});

afterAll(async () => {
  await query('DELETE FROM offer.offers WHERE name LIKE $1', [`${prefix}%`]);
});

describe('routes tâches', () => {
  it('crée puis publie une tâche complète', async () => {
    sessionAs(kofi);
    const offer = await createOffer('publication');
    const skills = await activeSkillIds();

    const created = await request(createApp())
      .post(`/api/v1/offers/${offer.body.id}/tasks`)
      .set('Cookie', 'taskd_session=test')
      .send({
        name: `${prefix} publication`,
        description: 'Description suffisamment longue pour passer la contrainte',
        deadline: future(),
      })
      .expect(201);
    expect(created.body.status).toBe('draft');

    await request(createApp())
      .patch(`/api/v1/tasks/${created.body.id}`)
      .set('Cookie', 'taskd_session=test')
      .send({
        skill_ids: skills,
        required_level: 'intermediate',
        budget: { currency: 'XOF', min: 100, max: 200 },
      })
      .expect(200);

    const published = await request(createApp())
      .post(`/api/v1/tasks/${created.body.id}/publish`)
      .set('Cookie', 'taskd_session=test')
      .expect(200);
    expect(published.body.status).toBe('published');
  });

  it('accepte un patch vide et renvoie la tâche inchangée', async () => {
    sessionAs(kofi);
    const offer = await createOffer('patch vide');
    const created = await request(createApp())
      .post(`/api/v1/offers/${offer.body.id}/tasks`)
      .set('Cookie', 'taskd_session=test')
      .send({
        name: `${prefix} patch vide`,
        description: 'Description suffisamment longue pour passer la contrainte',
        deadline: future(),
      })
      .expect(201);

    const patched = await request(createApp())
      .patch(`/api/v1/tasks/${created.body.id}`)
      .set('Cookie', 'taskd_session=test')
      .send({})
      .expect(200);

    expect(patched.body).toMatchObject({
      id: created.body.id,
      name: created.body.name,
      description: created.body.description,
      status: 'draft',
    });
  });

  it('clôture une tâche avec PATCH status completed', async () => {
    sessionAs(kofi);
    const offer = await createOffer('clôture');
    const skills = await activeSkillIds();
    const created = await request(createApp())
      .post(`/api/v1/offers/${offer.body.id}/tasks`)
      .set('Cookie', 'taskd_session=test')
      .send({
        name: `${prefix} clôture`,
        description: 'Description suffisamment longue pour passer la contrainte',
        deadline: future(),
      })
      .expect(201);

    await request(createApp())
      .patch(`/api/v1/tasks/${created.body.id}`)
      .set('Cookie', 'taskd_session=test')
      .send({
        skill_ids: skills,
        required_level: 'intermediate',
        budget: { currency: 'XOF', min: 100, max: 200 },
      })
      .expect(200);
    await request(createApp())
      .post(`/api/v1/tasks/${created.body.id}/publish`)
      .set('Cookie', 'taskd_session=test')
      .expect(200);

    const closed = await request(createApp())
      .patch(`/api/v1/tasks/${created.body.id}`)
      .set('Cookie', 'taskd_session=test')
      .send({ status: 'completed' })
      .expect(200);
    expect(closed.body.status).toBe('completed');

    const stored = await query<{ status: string; completed_at: Date | null }>(
      'SELECT status, completed_at FROM offer.tasks WHERE id = $1',
      [created.body.id],
    );
    expect(stored.rows[0]?.status).toBe('completed');
    expect(stored.rows[0]?.completed_at).not.toBeNull();

    await request(createApp())
      .patch(`/api/v1/tasks/${created.body.id}`)
      .set('Cookie', 'taskd_session=test')
      .send({ status: 'published' })
      .expect(422);
  });

  it('refuse la publication avec un quiz invalide', async () => {
    sessionAs(kofi);
    const offer = await createOffer('quiz invalide');
    const skills = await activeSkillIds();

    const created = await request(createApp())
      .post(`/api/v1/offers/${offer.body.id}/tasks`)
      .set('Cookie', 'taskd_session=test')
      .send({
        name: `${prefix} quiz invalide`,
        description: 'Description suffisamment longue pour passer la contrainte',
        deadline: future(),
      })
      .expect(201);

    await request(createApp())
      .patch(`/api/v1/tasks/${created.body.id}`)
      .set('Cookie', 'taskd_session=test')
      .send({
        skill_ids: skills,
        required_level: 'intermediate',
        budget: { currency: 'XOF', min: 100, max: 200 },
      })
      .expect(200);

    // On écrit un quiz incomplet en base pour tester le garde-fou de publication.
    const quiz = await query<{ id: string }>(
      `INSERT INTO offer.quizzes (task_id, title) VALUES ($1, $2) RETURNING id`,
      [created.body.id, `${prefix} quiz`],
    );
    const question = await query<{ id: string }>(
      `INSERT INTO offer.questions (quiz_id, position, statement, duration_seconds)
       VALUES ($1, 1, $2, 60) RETURNING id`,
      [quiz.rows[0]!.id, 'Question invalide'],
    );
    await query(
      `INSERT INTO offer.options (question_id, label, is_correct)
       VALUES ($1, $2, true)`,
      [question.rows[0]!.id, 'Une seule option'],
    );

    const response = await request(createApp())
      .post(`/api/v1/tasks/${created.body.id}/publish`)
      .set('Cookie', 'taskd_session=test')
      .expect(422);
    expect(response.body.error.details).toEqual(
      expect.arrayContaining([{ field: 'quiz', code: 'INVALID_QUIZ' }]),
    );
  });

  it('cache aux collaborateurs les routes owner-only sans 403 au contrat', async () => {
    sessionAs(kofi);
    const offer = await createOffer('role collaborateur');
    const created = await request(createApp())
      .post(`/api/v1/offers/${offer.body.id}/tasks`)
      .set('Cookie', 'taskd_session=test')
      .send({
        name: `${prefix} role collaborateur`,
        description: 'Description suffisamment longue pour passer la contrainte',
        deadline: future(),
      })
      .expect(201);

    sessionAs(awa, 'collaborator');
    await request(createApp())
      .post(`/api/v1/offers/${offer.body.id}/publish`)
      .set('Cookie', 'taskd_session=test')
      .expect(404);
    await request(createApp())
      .post(`/api/v1/tasks/${created.body.id}/publish`)
      .set('Cookie', 'taskd_session=test')
      .expect(404);
    await request(createApp())
      .get(`/api/v1/tasks/${created.body.id}/quiz`)
      .set('Cookie', 'taskd_session=test')
      .expect(404);
    await request(createApp())
      .post(`/api/v1/tasks/${created.body.id}/attachments`)
      .set('Cookie', 'taskd_session=test')
      .expect(404);
    await request(createApp())
      .delete(`/api/v1/tasks/${created.body.id}/attachments/${randomUUID()}`)
      .set('Cookie', 'taskd_session=test')
      .expect(404);
    await request(createApp())
      .post(`/api/v1/applications/${randomUUID()}/retest`)
      .set('Cookie', 'taskd_session=test')
      .expect(404);

    const listed = await request(createApp())
      .get('/api/v1/me/offers')
      .set('Cookie', 'taskd_session=test')
      .expect(403);
    expect(listed.body.error.code).toBe('FORBIDDEN');
  });

  it('refuse l’accès d’un autre délégueur', async () => {
    sessionAs(kofi);
    const offer = await createOffer('isolation');
    const created = await request(createApp())
      .post(`/api/v1/offers/${offer.body.id}/tasks`)
      .set('Cookie', 'taskd_session=test')
      .send({
        name: `${prefix} isolation`,
        description: 'Description suffisamment longue pour passer la contrainte',
        deadline: future(),
      })
      .expect(201);

    sessionAs(yao);
    await request(createApp())
      .get(`/api/v1/tasks/${created.body.id}`)
      .set('Cookie', 'taskd_session=test')
      .expect(404);
    await request(createApp())
      .patch(`/api/v1/tasks/${created.body.id}`)
      .set('Cookie', 'taskd_session=test')
      .send({ name: `${prefix} modifiée` })
      .expect(404);
  });
});

async function createOffer(suffix: string) {
  return request(createApp())
    .post('/api/v1/offers')
    .set('Cookie', 'taskd_session=test')
    .send({
      name: `${prefix} ${suffix}`,
      budget: { currency: 'XOF', min: 1000, max: 2000 },
    })
    .expect(201);
}

async function activeSkillIds(): Promise<string[]> {
  const result = await query<{ id: string }>(
    `SELECT id FROM offer.skills WHERE is_active ORDER BY id LIMIT 2`,
  );
  return result.rows.map((row) => row.id);
}

function future(): string {
  const date = new Date();
  date.setDate(date.getDate() + 3);
  return date.toISOString();
}

function sessionAs(
  userId: string,
  role: 'delegator' | 'collaborator' = 'delegator',
): void {
  vi.spyOn(globalThis, 'fetch').mockResolvedValue({
    status: 200,
    ok: true,
    json: async () => ({ user_id: userId, role }),
  } as unknown as Response);
}
