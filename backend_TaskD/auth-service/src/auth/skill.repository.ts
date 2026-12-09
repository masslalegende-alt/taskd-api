import { Injectable } from '@nestjs/common';
import { SKILL_SEARCH_LIMIT } from '../common/constants.js';
import { DatabaseService } from '../database/database.service.js';

export interface Skill {
  id: string;
  name: string;
}

@Injectable()
export class SkillRepository {
  constructor(private readonly database: DatabaseService) {}

  async search(query?: string): Promise<Skill[]> {
    const pattern = query?.trim() ? `%${query.trim()}%` : '%';
    const result = await this.database.query<Skill>(
      `SELECT id, name
         FROM offer.skills
        WHERE name ILIKE $1
        ORDER BY lower(name)
        LIMIT $2`,
      [pattern, SKILL_SEARCH_LIMIT],
    );
    return result.rows;
  }

  async findByIds(ids: string[]): Promise<Skill[]> {
    if (ids.length === 0) {
      return [];
    }
    const result = await this.database.query<Skill>(
      'SELECT id, name FROM offer.skills WHERE id = ANY($1::uuid[])',
      [ids],
    );
    return result.rows;
  }
}
