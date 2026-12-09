import { env } from '../config/env.js';
import { AppError } from '../errors/app-error.js';
import { ERROR_CODES } from '../errors/codes.js';
import {
  MAX_FILE_SIZE,
  MAX_TASK_FILES,
  MAX_TASK_TOTAL_SIZE,
  SIGNED_URL_TTL_SECONDS,
} from '../constants/files.js';
import {
  AttachmentRepository,
  type AttachmentAccessRow,
} from '../repositories/attachment.repository.js';
import { TaskRepository } from '../repositories/task.repository.js';
import { fileStorage, type FileStorage } from '../storage/file-storage.js';
import type { Attachment } from '../types/offer.js';
import type { UserRole } from '../types/request.js';
import { isDeadlineOpen } from '../utils/datetime.js';
import { detectMimeType } from '../utils/file-signatures.js';

export interface UploadedFile {
  originalname: string;
  buffer: Buffer;
  size: number;
}

export interface DownloadLink {
  url: string;
  expires_at: string;
}

export class AttachmentService {
  constructor(
    private readonly attachments: AttachmentRepository = new AttachmentRepository(),
    private readonly tasks: TaskRepository = new TaskRepository(),
    private readonly storage: FileStorage = fileStorage,
  ) {}

  async upload(
    delegatorId: string,
    taskId: string,
    file: UploadedFile,
  ): Promise<Attachment> {
    await this.ownedTask(delegatorId, taskId);
    const mimeType = detectMimeType(file.buffer);
    if (!mimeType) {
      throw new AppError(ERROR_CODES.FILE_TYPE_NOT_ALLOWED, 415, [
        { field: 'file', code: 'CONTENT_MISMATCH' },
      ]);
    }
    if (file.size > MAX_FILE_SIZE) {
      throw new AppError(ERROR_CODES.FILE_TOO_LARGE, 413, [
        { field: 'file', code: 'TOO_LARGE' },
      ]);
    }

    const stats = await this.attachments.stats(taskId);
    if (stats.count >= MAX_TASK_FILES) {
      throw new AppError(ERROR_CODES.FILE_LIMIT_REACHED, 422, [
        { field: 'task_id', code: 'FILE_COUNT_LIMIT' },
      ]);
    }
    if (stats.totalSize + file.size > MAX_TASK_TOTAL_SIZE) {
      throw new AppError(ERROR_CODES.FILE_TOO_LARGE, 413, [
        { field: 'file', code: 'TASK_SIZE_LIMIT' },
      ]);
    }

    const stored = await this.storage.save(file.buffer);
    try {
      const row = await this.attachments.create(
        taskId,
        delegatorId,
        file.originalname,
        mimeType,
        file.size,
        stored.storagePath,
      );
      return {
        id: row.id,
        name: row.name,
        type: row.mime_type,
        size: row.size_bytes,
      };
    } catch (error) {
      // Le système de fichiers et PostgreSQL ne partagent pas de transaction.
      await this.storage.remove(stored.storagePath);
      throw error;
    }
  }

  async remove(
    delegatorId: string,
    taskId: string,
    attachmentId: string,
  ): Promise<void> {
    await this.ownedTask(delegatorId, taskId);
    const row = await this.attachments.findOwned(delegatorId, attachmentId);
    if (!row || row.task_id !== taskId) {
      throw new AppError(ERROR_CODES.ATTACHMENT_NOT_FOUND, 404);
    }
    await this.attachments.remove(attachmentId);
    await this.storage.remove(row.storage_path);
  }

  async downloadUrl(
    userId: string,
    role: UserRole,
    attachmentId: string,
  ): Promise<DownloadLink> {
    const row = await this.attachments.findAccessContext(userId, attachmentId);
    // On répond 404 aussi quand le fichier existe mais n'est pas accessible à ce rôle.
    if (!row || !this.canDownload(row, userId, role)) {
      throw new AppError(ERROR_CODES.ATTACHMENT_NOT_FOUND, 404);
    }

    const expiresAt = new Date(Date.now() + SIGNED_URL_TTL_SECONDS * 1000);
    const expires = Math.floor(expiresAt.getTime() / 1000);
    const token = this.storage.sign(attachmentId, row.storage_path, expiresAt);
    const path = `/api/v1/attachments/${attachmentId}/file?expires=${expires}&token=${token}`;
    return {
      url: new URL(path, env.PUBLIC_API_ORIGIN).toString(),
      expires_at: expiresAt.toISOString(),
    };
  }

  async serve(
    attachmentId: string,
    expires: number,
    token: string,
  ): Promise<{ content: Buffer; mimeType: string; name: string }> {
    const row = await this.attachments.findAny(attachmentId);
    if (!row) throw new AppError(ERROR_CODES.ATTACHMENT_NOT_FOUND, 404);
    if (
      Date.now() > expires * 1000 ||
      !this.storage.verify(attachmentId, row.storage_path, expires, token)
    ) {
      throw new AppError(ERROR_CODES.INVALID_SIGNATURE, 403);
    }
    return {
      content: await this.storage.read(row.storage_path),
      mimeType: row.mime_type,
      name: row.name,
    };
  }

  private canDownload(
    row: AttachmentAccessRow,
    userId: string,
    role: UserRole,
  ): boolean {
    if (role === 'delegator') {
      return row.offer_delegator_id === userId;
    }
    const isOpen =
      row.task_status === 'published' &&
      isDeadlineOpen(row.deadline) &&
      row.places_taken < row.places_count;
    return isOpen || row.accepted_by_user;
  }

  private async ownedTask(delegatorId: string, taskId: string): Promise<void> {
    const task = await this.tasks.findWithOffer(taskId);
    if (!task || task.offer_delegator_id !== delegatorId) {
      throw new AppError(ERROR_CODES.TASK_NOT_FOUND, 404);
    }
  }
}
