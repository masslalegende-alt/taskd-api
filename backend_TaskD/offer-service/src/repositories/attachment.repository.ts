import { query } from '../config/db.js';
import type { QueryResultRow } from 'pg';
import type { AttachmentRow } from './offer.repository.js';

interface AttachmentOwnerRow extends AttachmentRow {
  offer_delegator_id: string;
}

interface AttachmentStatsRow extends QueryResultRow {
  count: number;
  total_size: string;
}

export interface AttachmentAccessRow extends AttachmentRow {
  storage_path: string;
  offer_delegator_id: string;
  task_status: string;
  deadline: Date;
  places_count: number;
  places_taken: number;
  accepted_by_user: boolean;
}

export class AttachmentRepository {
  async stats(taskId: string): Promise<{ count: number; totalSize: number }> {
    const result = await query<AttachmentStatsRow>(
      `SELECT count(*)::int AS count,
              COALESCE(sum(size_bytes), 0)::text AS total_size
         FROM offer.files
        WHERE task_id = $1`,
      [taskId],
    );
    const row = result.rows[0]!;
    return { count: row.count, totalSize: Number(row.total_size) };
  }

  async create(
    taskId: string,
    uploadedBy: string,
    name: string,
    mimeType: string,
    sizeBytes: number,
    storagePath: string,
  ): Promise<AttachmentRow> {
    const result = await query<AttachmentRow>(
      `INSERT INTO offer.files
         (task_id, uploaded_by, name, mime_type, size_bytes, storage_path)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id, task_id, name, mime_type, size_bytes::int AS size_bytes`,
      [taskId, uploadedBy, name, mimeType, sizeBytes, storagePath],
    );
    return result.rows[0]!;
  }

  async findOwned(
    delegatorId: string,
    attachmentId: string,
  ): Promise<AttachmentOwnerRow | undefined> {
    const result = await query<AttachmentOwnerRow>(
      `SELECT f.id, f.task_id, f.name, f.mime_type,
              f.size_bytes::int AS size_bytes, o.delegator_id AS offer_delegator_id,
              f.storage_path
         FROM offer.files f
         JOIN offer.tasks t ON t.id = f.task_id
         JOIN offer.offers o ON o.id = t.offer_id
        WHERE f.id = $1 AND o.delegator_id = $2
        LIMIT 1`,
      [attachmentId, delegatorId],
    );
    return result.rows[0];
  }

  async findAccessContext(
    userId: string,
    attachmentId: string,
  ): Promise<AttachmentAccessRow | undefined> {
    const result = await query<AttachmentAccessRow>(
      `SELECT f.id, f.task_id, f.name, f.mime_type,
              f.size_bytes::int AS size_bytes, f.storage_path,
              o.delegator_id AS offer_delegator_id,
              t.status AS task_status, t.deadline, t.places_count,
              (SELECT count(*)::int FROM offer.applications a
                WHERE a.task_id = t.id
                  AND a.status IN ('selected', 'accepted')) AS places_taken,
              EXISTS (SELECT 1 FROM offer.applications a
                       WHERE a.task_id = t.id
                         AND a.collaborator_id = $2
                         AND a.status = 'accepted') AS accepted_by_user
         FROM offer.files f
         JOIN offer.tasks t ON t.id = f.task_id
         JOIN offer.offers o ON o.id = t.offer_id
        WHERE f.id = $1
        LIMIT 1`,
      [attachmentId, userId],
    );
    return result.rows[0];
  }

  async findAny(
    attachmentId: string,
  ): Promise<(AttachmentRow & { storage_path: string }) | undefined> {
    const result = await query<AttachmentRow & { storage_path: string }>(
      `SELECT id, task_id, name, mime_type,
              size_bytes::int AS size_bytes, storage_path
         FROM offer.files
        WHERE id = $1
        LIMIT 1`,
      [attachmentId],
    );
    return result.rows[0];
  }

  async remove(attachmentId: string): Promise<void> {
    await query(`DELETE FROM offer.files WHERE id = $1`, [attachmentId]);
  }
}
