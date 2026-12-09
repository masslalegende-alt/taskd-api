import { describe, expect, it, vi } from 'vitest';
import type { CvRepository } from './cv.repository.js';
import { CvService } from './cv.service.js';
import type { SaveCvDto } from './dto/save-cv.dto.js';
import type { SkillRepository } from './skill.repository.js';
import type { UsersRepository } from './users.repository.js';

const userId = '22222222-2222-4222-8222-222222222222';
const skillId = '33333333-3333-4333-8333-333333333333';

function input(): SaveCvDto {
  return {
    function: 'Développeuse',
    biography: 'Bio',
    experiences: [
      { name: 'Premier poste', start_date: '2020-01', end_date: '2021-02' },
    ],
    skills: [{ skill_id: skillId, function: 'Node.js' }],
  };
}

function createService(hasRole = true) {
  const cvs = {
    find: vi.fn(),
    replace: vi.fn(async (_userId: string, value: SaveCvDto) => value),
  } as unknown as CvRepository;
  const skills = {
    findByIds: vi.fn(async () => [{ id: skillId, name: 'Node.js' }]),
  } as unknown as SkillRepository;
  const users = {
    hasRole: vi.fn(async () => hasRole),
  } as unknown as UsersRepository;
  return { service: new CvService(cvs, skills, users), cvs, skills, users };
}

describe('CvService', () => {
  it('refuse un CV à un non-collaborateur', async () => {
    const { service, cvs } = createService(false);

    await expect(service.get(userId)).rejects.toMatchObject({
      problem: { code: 'FORBIDDEN' },
    });
    expect(cvs.find).not.toHaveBeenCalled();
  });

  it('refuse une expérience dans le futur', async () => {
    const { service, cvs } = createService();
    const value = input();
    value.experiences[0]!.start_date = '2999-01';
    value.experiences[0]!.end_date = null;

    await expect(service.save(userId, value)).rejects.toMatchObject({
      problem: {
        code: 'VALIDATION_ERROR',
        errors: [{ field: 'experiences[0].start_date', code: 'DATE_IN_FUTURE' }],
      },
    });
    expect(cvs.replace).not.toHaveBeenCalled();
  });

  it('refuse une compétence en double', async () => {
    const { service } = createService();
    const value = input();
    value.skills.push({ skill_id: skillId, function: 'Autre usage' });

    await expect(service.save(userId, value)).rejects.toMatchObject({
      problem: {
        errors: [{ field: 'skills[1].skill_id', code: 'DUPLICATE_SKILL' }],
      },
    });
  });

  it('refuse une compétence absente du référentiel', async () => {
    const { service, skills } = createService();
    vi.mocked(skills.findByIds).mockResolvedValueOnce([]);

    await expect(service.save(userId, input())).rejects.toMatchObject({
      problem: {
        errors: [{ field: 'skills[0].skill_id', code: 'UNKNOWN_SKILL' }],
      },
    });
  });

  it('trie les expériences avant l enregistrement', async () => {
    const { service, cvs } = createService();
    const value = input();
    value.experiences.push({
      name: 'Dernier poste',
      start_date: '2023-05',
      end_date: null,
    });

    await service.save(userId, value);

    const saved = vi.mocked(cvs.replace).mock.calls[0]![1];
    expect(saved.experiences.map((item) => item.start_date)).toEqual([
      '2023-05',
      '2020-01',
    ]);
  });
});
