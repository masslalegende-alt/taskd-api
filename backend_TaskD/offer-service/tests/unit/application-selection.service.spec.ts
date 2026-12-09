import { describe, expect, it, vi } from 'vitest';
import { ApplicationSelectionService } from '../../src/services/application-selection.service.js';

const delegatorId = '11111111-1111-4111-8111-111111111111';
const applicationId = '66666666-6666-4666-8666-666666666666';

const row = {
  id: applicationId,
  task_id: '44444444-4444-4444-8444-444444444444',
  status: 'submitted',
  motivation_message: null,
  applied_at: new Date('2026-11-27T00:00:00Z'),
  quiz_score: null,
  agreed_amount: null,
  respond_before: null,
  collaborator_id: '22222222-2222-4222-8222-222222222222',
  full_name: 'Awa Hounkpe',
  title: 'Développeuse',
  avatar_path: null,
  offer_delegator_id: delegatorId,
  has_quiz: true,
  has_retest: false,
};

function fakeService(result: unknown = { kind: 'ok', row }) {
  const applications = {
    findContext: vi.fn().mockResolvedValue(row),
  };
  const writes = {
    reject: vi.fn().mockResolvedValue(true),
    createRetest: vi.fn().mockResolvedValue(true),
  };
  const selection = {
    accept: vi.fn().mockResolvedValue(result),
  };
  return {
    service: new ApplicationSelectionService(
      applications as never,
      writes as never,
      selection as never,
    ),
    applications,
    writes,
  };
}

describe('ApplicationSelectionService', () => {
  it('refuse la sélection si la dernière place est prise', async () => {
    const { service } = fakeService({ kind: 'no_places' });
    await expect(
      service.accept(delegatorId, applicationId, 1500),
    ).rejects.toMatchObject({ status: 409, code: 'NO_PLACES_LEFT' });
  });

  it('autorise un nouveau quiz une seule fois', async () => {
    const { service, writes } = fakeService();
    await service.retest(delegatorId, applicationId);
    expect(writes.createRetest).toHaveBeenCalledWith(applicationId);
  });

  it('refuse un second nouveau quiz', async () => {
    const { service, applications } = fakeService();
    applications.findContext.mockResolvedValue({
      ...row,
      has_retest: true,
    });
    await expect(
      service.retest(delegatorId, applicationId),
    ).rejects.toMatchObject({ status: 409, code: 'RETEST_NOT_ALLOWED' });
  });
});
