import { transaction } from '../config/db.js';
import { SELECT_RESPONSE_HOURS } from '../constants/applications.js';
import {
  APPLICATION_COLUMNS,
  APPLICATION_JOIN,
  type ApplicationRow,
} from './application.repository.js';

export type AcceptResult =
  | { kind: 'not_found' }
  | { kind: 'not_selectable' }
  | { kind: 'no_places' }
  | { kind: 'ok'; row: ApplicationRow };

export class ApplicationSelectionRepository {
  async accept(
    applicationId: string,
    agreedAmount: number,
  ): Promise<AcceptResult> {
    // Deux clics simultanés pour la dernière place : sans verrou, les deux
    // peuvent lire "une place libre" avant d'écrire, et dépasser le quota.
    return transaction(async (client) => {
      const locked = await client.query<{
        status: string;
        task_id: string;
        places_count: number;
      }>(
        `SELECT ap.status, t.id AS task_id, t.places_count
           FROM offer.applications ap
           JOIN offer.tasks t ON t.id = ap.task_id
          WHERE ap.id = $1
          FOR UPDATE OF t`,
        [applicationId],
      );
      const current = locked.rows[0];
      if (!current) return { kind: 'not_found' };
      if (!['submitted', 'pending_quiz'].includes(current.status)) {
        return { kind: 'not_selectable' };
      }
      // Le compte est fait après le verrou : la transaction concurrente a
      // alors terminé, sinon les deux demandes verraient la même place libre.
      const places = await client.query<{ places_taken: number }>(
        `SELECT count(*)::int AS places_taken
           FROM offer.applications
          WHERE task_id = $1
            AND status IN ('selected', 'accepted')`,
        [current.task_id],
      );
      const placesTaken = places.rows[0]?.places_taken ?? 0;
      if (placesTaken >= current.places_count) {
        return { kind: 'no_places' };
      }

      const updated = await client.query(
        `WITH selected AS (
           UPDATE offer.applications
              SET status = 'selected', agreed_amount = $2,
                  respond_before = now() + make_interval(hours => $3),
                  decided_at = now()
            WHERE id = $1
           RETURNING *
         )
          SELECT ${APPLICATION_COLUMNS}
            FROM selected ap
            ${APPLICATION_JOIN}`,
        [applicationId, agreedAmount, SELECT_RESPONSE_HOURS],
      );
      const row = updated.rows[0];
      if (!row) return { kind: 'not_found' };

      if (placesTaken + 1 >= current.places_count) {
        await client.query(
          `UPDATE offer.tasks SET status = 'assigned', updated_at = now()
            WHERE id = $1 AND status = 'published'`,
          [current.task_id],
        );
      }
      return { kind: 'ok', row };
    });
  }
}
