import { Injectable } from '@nestjs/common';
import type { PoolClient } from 'pg';
import { DatabaseService } from '../database/database.service.js';
import type { SaveCvDto } from './dto/save-cv.dto.js';

export interface CvExperience {
  id: string;
  name: string;
  start_date: string;
  end_date: string | null;
  activity: string | null;
}

export interface CvSkill {
  skill_id: string;
  name: string;
  function: string | null;
}

export interface CvData {
  function: string;
  biography: string | null;
  experiences: CvExperience[];
  skills: CvSkill[];
}

@Injectable()
export class CvRepository {
  constructor(private readonly database: DatabaseService) {}

  async find(userId: string): Promise<CvData | undefined> {
    const cvResult = await this.database.query<{
      id: string;
      headline: string;
      biography: string | null;
    }>(
      'SELECT id, headline, biography FROM identity.cvs WHERE user_id = $1',
      [userId],
    );
    const cv = cvResult.rows[0];
    if (!cv) {
      return undefined;
    }

    const experiences = await this.database.query<CvExperience>(
      `SELECT id,
              name,
              to_char(start_date, 'YYYY-MM') AS start_date,
              to_char(end_date, 'YYYY-MM') AS end_date,
              activity
         FROM identity.experiences
        WHERE cv_id = $1
        ORDER BY start_date DESC, name`,
      [cv.id],
    );
    const skills = await this.database.query<CvSkill>(
      `SELECT s.id AS skill_id,
              s.name,
              cs.usage_context AS "function"
         FROM identity.cv_skills cs
         JOIN offer.skills s ON s.id = cs.skill_id
        WHERE cs.cv_id = $1
        ORDER BY lower(s.name)`,
      [cv.id],
    );

    return {
      function: cv.headline,
      biography: cv.biography,
      experiences: experiences.rows,
      skills: skills.rows,
    };
  }

  async replace(
    userId: string,
    input: SaveCvDto,
    skillNames: Map<string, string>,
  ): Promise<CvData> {
    // Tout ou rien : une panne pendant l'insertion ne laisse pas un CV à moitié enregistré.
    return this.database.transaction(async (client: PoolClient) => {
      const saved = await client.query<{ id: string }>(
        `INSERT INTO identity.cvs (user_id, headline, biography)
         VALUES ($1, $2, $3)
         ON CONFLICT (user_id) DO UPDATE
           SET headline = EXCLUDED.headline,
               biography = EXCLUDED.biography,
               updated_at = now()
         RETURNING id`,
        [userId, input.function, input.biography ?? null],
      );
      const cvId = saved.rows[0]!.id;
      await client.query('DELETE FROM identity.experiences WHERE cv_id = $1', [
        cvId,
      ]);
      await client.query('DELETE FROM identity.cv_skills WHERE cv_id = $1', [
        cvId,
      ]);

      const experiences: CvExperience[] = [];
      for (const experience of input.experiences ?? []) {
        const inserted = await client.query<{
          id: string;
          start_date: string;
          end_date: string | null;
        }>(
          `INSERT INTO identity.experiences
             (cv_id, name, start_date, end_date, activity)
           VALUES ($1, $2, to_date($3, 'YYYY-MM'), to_date($4, 'YYYY-MM'), $5)
           RETURNING id,
                     to_char(start_date, 'YYYY-MM') AS start_date,
                     to_char(end_date, 'YYYY-MM') AS end_date`,
          [
            cvId,
            experience.name,
            experience.start_date,
            experience.end_date ?? null,
            experience.activity ?? null,
          ],
        );
        experiences.push({
          id: inserted.rows[0]!.id,
          name: experience.name,
          start_date: inserted.rows[0]!.start_date,
          end_date: inserted.rows[0]!.end_date,
          activity: experience.activity ?? null,
        });
      }

      for (const skill of input.skills ?? []) {
        await client.query(
          `INSERT INTO identity.cv_skills (cv_id, skill_id, usage_context)
           VALUES ($1, $2, $3)`,
          [cvId, skill.skill_id, skill.function ?? null],
        );
      }

      return {
        function: input.function,
        biography: input.biography ?? null,
        experiences,
        skills: [...(input.skills ?? [])]
          .sort((a, b) =>
            (skillNames.get(a.skill_id) ?? '').localeCompare(
              skillNames.get(b.skill_id) ?? '',
            ),
          )
          .map((skill) => ({
            skill_id: skill.skill_id,
            name: skillNames.get(skill.skill_id) ?? '',
            function: skill.function ?? null,
          })),
      };
    });
  }
}
