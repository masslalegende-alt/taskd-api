import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto';
import { mkdir, readFile, unlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { env } from '../config/env.js';
import type { AllowedMimeType } from '../constants/files.js';

export interface StoredFile {
  storagePath: string;
}

export interface FileStorage {
  save(contents: Buffer): Promise<StoredFile>;
  remove(storagePath: string): Promise<void>;
  read(storagePath: string): Promise<Buffer>;
  sign(attachmentId: string, storagePath: string, expiresAt: Date): string;
  verify(
    attachmentId: string,
    storagePath: string,
    expires: number,
    token: string,
  ): boolean;
}

export class LocalFileStorage implements FileStorage {
  private readonly directory = env.FILE_STORAGE_DIR;

  async save(contents: Buffer): Promise<StoredFile> {
    await mkdir(this.directory, { recursive: true });
    const storagePath = randomUUID();
    await writeFile(join(this.directory, storagePath), contents);
    return { storagePath };
  }

  async remove(storagePath: string): Promise<void> {
    await unlink(this.pathOf(storagePath));
  }

  async read(storagePath: string): Promise<Buffer> {
    return readFile(this.pathOf(storagePath));
  }

  sign(attachmentId: string, storagePath: string, expiresAt: Date): string {
    const expires = Math.floor(expiresAt.getTime() / 1000) * 1000;
    return this.digest(attachmentId, storagePath, expires);
  }

  verify(
    attachmentId: string,
    storagePath: string,
    expires: number,
    token: string,
  ): boolean {
    const expected = this.digest(attachmentId, storagePath, expires * 1000);
    const left = Buffer.from(expected);
    const right = Buffer.from(token);
    return left.length === right.length && timingSafeEqual(left, right);
  }

  private digest(
    attachmentId: string,
    storagePath: string,
    expires: number,
  ): string {
    return createHmac('sha256', env.FILE_SIGNING_SECRET)
      .update(`${attachmentId}.${storagePath}.${expires}`)
      .digest('hex');
  }

  private pathOf(storagePath: string): string {
    return join(this.directory, storagePath.replace(/[^a-f0-9-]/gi, ''));
  }
}

export const fileStorage: FileStorage = new LocalFileStorage();

export function extensionOf(mimeType: AllowedMimeType): string {
  return {
    'image/jpeg': '.jpg',
    'image/png': '.png',
    'application/pdf': '.pdf',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document':
      '.docx',
    'application/vnd.ms-powerpoint': '.ppt',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation':
      '.pptx',
  }[mimeType];
}
