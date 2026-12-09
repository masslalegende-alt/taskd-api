import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../src/config/db.js', () => ({ query: vi.fn() }));

import { query } from '../../src/config/db.js';
import { ProfileCounterRepository } from '../../src/repositories/profile-counter.repository.js';

const userId = '22222222-2222-4222-8222-222222222222';
const queryMock = vi.mocked(query);

describe('ProfileCounterRepository', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('compte les tâches, recommandations et heures avec un seul paramètre', async () => {
    queryMock.mockResolvedValue({
      rows: [
        {
          completed_tasks_count: 2,
          recommendations_count: 3,
          hours_worked: 12,
        },
      ],
    } as never);

    const counters = await new ProfileCounterRepository().findByCollaborator(
      userId,
    );

    expect(queryMock).toHaveBeenCalledTimes(1);
    const [sql, values] = queryMock.mock.calls[0]!;
    expect(values).toEqual([userId]);
    expect(sql).toContain("ap.status = 'accepted'");
    expect(sql).toContain("t.status = 'completed'");
    expect(sql).toContain('r.subject_id = $1');
    expect(sql).toContain('ws.collaborator_id = $1');
    expect(counters).toEqual({
      completed_tasks_count: 2,
      recommendations_count: 3,
      hours_worked: 12,
    });
  });

  it('renvoie des compteurs nuls sans ligne', async () => {
    queryMock.mockResolvedValue({ rows: [] } as never);

    expect(
      await new ProfileCounterRepository().findByCollaborator(userId),
    ).toEqual({
      completed_tasks_count: 0,
      recommendations_count: 0,
      hours_worked: 0,
    });
  });
});
