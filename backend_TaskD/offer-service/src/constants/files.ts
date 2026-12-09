export const MAX_FILE_SIZE = 50 * 1024 * 1024;
export const MAX_TASK_FILES = 10;
export const MAX_TASK_TOTAL_SIZE = 250 * 1024 * 1024;
export const SIGNED_URL_TTL_SECONDS = 15 * 60;

export const ALLOWED_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
] as const;

export type AllowedMimeType = (typeof ALLOWED_MIME_TYPES)[number];
