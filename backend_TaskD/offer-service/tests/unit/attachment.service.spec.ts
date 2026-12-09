import { describe, expect, it, vi } from 'vitest';
import { MAX_FILE_SIZE } from '../../src/constants/files.js';
import { AttachmentService } from '../../src/services/attachment.service.js';

const delegatorId = '11111111-1111-4111-8111-111111111111';
const collaboratorId = '22222222-2222-4222-8222-222222222222';
const taskId = '44444444-4444-4444-8444-444444444444';
const attachmentId = '66666666-6666-4666-8666-666666666666';
const pngSignature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

function accessRow(overrides: Record<string, unknown> = {}) {
  return {
    id: attachmentId,
    task_id: taskId,
    name: 'test.pdf',
    mime_type: 'application/pdf',
    size_bytes: 8,
    storage_path: 'stored-file',
    offer_delegator_id: delegatorId,
    task_status: 'published',
    deadline: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
    places_count: 1,
    places_taken: 0,
    accepted_by_user: false,
    ...overrides,
  };
}

function fakeService(overrides: Record<string, unknown> = {}) {
  const attachments = {
    stats: vi.fn().mockResolvedValue({ count: 0, totalSize: 0 }),
    create: vi.fn().mockResolvedValue({
      id: attachmentId,
      task_id: taskId,
      name: 'test.pdf',
      mime_type: 'application/pdf',
      size_bytes: 8,
    }),
    findOwned: vi.fn().mockResolvedValue({
      id: attachmentId,
      task_id: taskId,
      name: 'test.pdf',
      mime_type: 'application/pdf',
      size_bytes: 8,
      storage_path: 'stored-file',
      offer_delegator_id: delegatorId,
    }),
    findAccessContext: vi.fn().mockResolvedValue(accessRow()),
    findAny: vi.fn(),
    remove: vi.fn(),
    ...overrides,
  };
  const tasks = {
    findWithOffer: vi.fn().mockResolvedValue({
      id: taskId,
      offer_delegator_id: delegatorId,
    }),
  };
  const storage = {
    save: vi.fn().mockResolvedValue({ storagePath: 'stored-file' }),
    remove: vi.fn(),
    read: vi.fn().mockResolvedValue(Buffer.from('%PDF-1.7')),
    sign: vi.fn().mockReturnValue('token'),
    verify: vi.fn().mockReturnValue(true),
  };
  return {
    service: new AttachmentService(
      attachments as never,
      tasks as never,
      storage as never,
    ),
    attachments,
    storage,
  };
}

describe('AttachmentService', () => {
  it('refuse un fichier dont le contenu ne correspond pas', async () => {
    const { service } = fakeService();
    await expect(
      service.upload(delegatorId, taskId, {
        originalname: 'faux.pdf',
        buffer: Buffer.from('texte simple'),
        size: 12,
      }),
    ).rejects.toMatchObject({ status: 415, code: 'FILE_TYPE_NOT_ALLOWED' });
  });

  it('refuse un fichier de plus de 50 Mo', async () => {
    const { service } = fakeService();
    await expect(
      service.upload(delegatorId, taskId, {
        originalname: 'gros.png',
        buffer: pngSignature,
        size: MAX_FILE_SIZE + 1,
      }),
    ).rejects.toMatchObject({ status: 413, code: 'FILE_TOO_LARGE' });
  });

  it('produit un lien signé valable 15 minutes', async () => {
    const { service } = fakeService();
    const link = await service.downloadUrl(delegatorId, 'delegator', attachmentId);
    expect(link.url).toMatch(/^http:\/\/localhost:8080\/api\/v1\/attachments\//);
    expect(link.url).toContain('token=token');
    expect(new Date(link.expires_at).getTime()).toBeGreaterThan(Date.now());
  });

  it('autorise un collaborateur sur une tâche ouverte', async () => {
    const { service } = fakeService();
    const link = await service.downloadUrl(
      collaboratorId,
      'collaborator',
      attachmentId,
    );
    expect(link.url).toContain('token=token');
  });

  it('autorise un collaborateur sur une tâche attribuée', async () => {
    const { service } = fakeService({
      findAccessContext: vi.fn().mockResolvedValue(
        accessRow({
          task_status: 'assigned',
          accepted_by_user: true,
          places_taken: 1,
        }),
      ),
    });
    const link = await service.downloadUrl(
      collaboratorId,
      'collaborator',
      attachmentId,
    );
    expect(link.url).toContain('token=token');
  });

  it('refuse un collaborateur sur une tâche fermée non attribuée', async () => {
    const { service } = fakeService({
      findAccessContext: vi.fn().mockResolvedValue(
        accessRow({ deadline: new Date(Date.now() - 1000) }),
      ),
    });
    await expect(
      service.downloadUrl(collaboratorId, 'collaborator', attachmentId),
    ).rejects.toMatchObject({ status: 404, code: 'ATTACHMENT_NOT_FOUND' });
  });

  it('refuse un délégueur qui ne possède pas la tâche', async () => {
    const { service } = fakeService({
      findAccessContext: vi.fn().mockResolvedValue(
        accessRow({ offer_delegator_id: collaboratorId }),
      ),
    });
    await expect(
      service.downloadUrl(delegatorId, 'delegator', attachmentId),
    ).rejects.toMatchObject({ status: 404, code: 'ATTACHMENT_NOT_FOUND' });
  });

  it('refuse un lien dont la signature est invalide', async () => {
    const { service, attachments } = fakeService({
      findAny: vi.fn().mockResolvedValue({
        id: attachmentId,
        storage_path: 'stored-file',
      }),
    });
    attachments.findAny.mockResolvedValue({
      id: attachmentId,
      storage_path: 'stored-file',
    });
    const storage = {
      save: vi.fn(),
      remove: vi.fn(),
      read: vi.fn(),
      sign: vi.fn(),
      verify: vi.fn().mockReturnValue(false),
    };
    const serviceWithBadToken = new AttachmentService(
      attachments as never,
      { findWithOffer: vi.fn() } as never,
      storage as never,
    );
    await expect(
      serviceWithBadToken.serve(attachmentId, 9999999999, 'mauvais'),
    ).rejects.toMatchObject({ status: 403, code: 'INVALID_SIGNATURE' });
    expect(service).toBeDefined();
  });
});
