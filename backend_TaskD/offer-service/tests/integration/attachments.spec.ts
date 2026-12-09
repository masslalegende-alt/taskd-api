import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { afterAll, afterEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../../src/app.js';
import { query } from '../../src/config/db.js';

const kofi = '11111111-1111-4111-8111-111111111111';
const awa = '22222222-2222-4222-8222-222222222222';
const yao = '33333333-3333-4333-8333-333333333333';
const prefix = `Attachment test ${randomUUID()}`;
const png = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  Buffer.from('contenu de test'),
]);

afterEach(() => vi.restoreAllMocks());
afterAll(async () => {
  await query('DELETE FROM offer.offers WHERE name LIKE $1', [`${prefix}%`]);
});

describe('routes pièces jointes', () => {
  it('upload, lien signé, téléchargement et suppression', async () => {
    sessionAs(kofi);
    const taskId = await createTask('cycle');

    const upload = await request(createApp())
      .post(`/api/v1/tasks/${taskId}/attachments`)
      .set('Cookie', 'taskd_session=test')
      .attach('file', png, { filename: 'test.png', contentType: 'image/png' })
      .expect(201);
    expect(upload.body.type).toBe('image/png');

    const link = await request(createApp())
      .get(`/api/v1/attachments/${upload.body.id}/download-url`)
      .set('Cookie', 'taskd_session=test')
      .expect(200);

    const signedUrl = new URL(link.body.url);
    expect(signedUrl.origin).toBe('http://localhost:8080');
    const downloaded = await request(createApp())
      .get(`${signedUrl.pathname}${signedUrl.search}`)
      .expect(200);
    expect(Buffer.from(downloaded.body)).toEqual(png);

    await request(createApp())
      .delete(`/api/v1/tasks/${taskId}/attachments/${upload.body.id}`)
      .set('Cookie', 'taskd_session=test')
      .expect(204);

    await request(createApp())
      .get(`/api/v1/attachments/${upload.body.id}/download-url`)
      .set('Cookie', 'taskd_session=test')
      .expect(404);
  });

  it('autorise un collaborateur sur une tâche ouverte', async () => {
    sessionAs(kofi);
    const taskId = await createTask('ouvert');
    await publishTask(taskId);
    const upload = await uploadFile(taskId);

    sessionAs(awa, 'collaborator');
    await request(createApp())
      .get(`/api/v1/attachments/${upload.body.id}/download-url`)
      .set('Cookie', 'taskd_session=test')
      .expect(200);
  });

  it('autorise le collaborateur attribué et refuse les autres', async () => {
    sessionAs(kofi);
    const taskId = await createTask('attribue');
    const upload = await uploadFile(taskId);
    await query(
      `INSERT INTO offer.applications
         (task_id, collaborator_id, status, agreed_amount)
       VALUES ($1, $2, 'accepted', 1500)`,
      [taskId, awa],
    );
    await publishTask(taskId);
    await query(
      `UPDATE offer.tasks SET status = 'assigned' WHERE id = $1`,
      [taskId],
    );

    sessionAs(awa, 'collaborator');
    await request(createApp())
      .get(`/api/v1/attachments/${upload.body.id}/download-url`)
      .set('Cookie', 'taskd_session=test')
      .expect(200);

    sessionAs(yao, 'collaborator');
    await request(createApp())
      .get(`/api/v1/attachments/${upload.body.id}/download-url`)
      .set('Cookie', 'taskd_session=test')
      .expect(404);
  });

  it('refuse un collaborateur sur une tâche en brouillon', async () => {
    sessionAs(kofi);
    const taskId = await createTask('brouillon');
    const upload = await uploadFile(taskId);

    sessionAs(awa, 'collaborator');
    await request(createApp())
      .get(`/api/v1/attachments/${upload.body.id}/download-url`)
      .set('Cookie', 'taskd_session=test')
      .expect(404);
  });

  it('refuse un fichier dont le contenu n’est pas autorisé', async () => {
    sessionAs(kofi);
    const taskId = await createTask('refus');

    await request(createApp())
      .post(`/api/v1/tasks/${taskId}/attachments`)
      .set('Cookie', 'taskd_session=test')
      .attach('file', Buffer.from('texte simple'), {
        filename: 'faux.pdf',
        contentType: 'application/pdf',
      })
      .expect(415);
  });
});

async function uploadFile(taskId: string) {
  return request(createApp())
    .post(`/api/v1/tasks/${taskId}/attachments`)
    .set('Cookie', 'taskd_session=test')
    .attach('file', png, { filename: 'test.png', contentType: 'image/png' })
    .expect(201);
}

async function publishTask(taskId: string): Promise<void> {
  await query(
    `UPDATE offer.tasks
        SET status = 'published', required_level = 'beginner',
            budget_min = 1000, budget_max = 2000, published_at = now()
      WHERE id = $1`,
    [taskId],
  );
}

async function createTask(suffix: string): Promise<string> {
  const offer = await request(createApp())
    .post('/api/v1/offers')
    .set('Cookie', 'taskd_session=test')
    .send({
      name: `${prefix} ${suffix}`,
      budget: { currency: 'XOF', min: 1000, max: 2000 },
    })
    .expect(201);
  const date = new Date();
  date.setDate(date.getDate() + 3);
  const task = await request(createApp())
    .post(`/api/v1/offers/${offer.body.id}/tasks`)
    .set('Cookie', 'taskd_session=test')
    .send({
      name: `${prefix} tâche`,
      description: 'Description suffisamment longue pour passer la contrainte',
      deadline: date.toISOString(),
    })
    .expect(201);
  return task.body.id as string;
}

function sessionAs(
  userId: string,
  role: 'delegator' | 'collaborator' = 'delegator',
): void {
  vi.spyOn(globalThis, 'fetch').mockResolvedValue({
    status: 200,
    ok: true,
    json: async () => ({ user_id: userId, role, profile_completed: true }),
  } as unknown as Response);
}
