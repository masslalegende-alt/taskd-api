import type { NextFunction, Request, Response } from 'express';
import { AppError } from '../errors/app-error.js';
import { ERROR_CODES } from '../errors/codes.js';
import {
  AttachmentService,
  type UploadedFile,
} from '../services/attachment.service.js';
import type {
  AuthenticatedRequest,
  UserRole,
} from '../types/request.js';

export class AttachmentController {
  private readonly attachments = new AttachmentService();

  upload = async (
    request: Request,
    response: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const file = (request as Request & { file?: Express.Multer.File }).file;
      if (!file) {
        throw new AppError(ERROR_CODES.VALIDATION_ERROR, 422, [
          { field: 'file', code: 'REQUIRED' },
        ]);
      }
      const attachment = await this.attachments.upload(
        this.userId(request),
        this.param(request, 'task_id'),
        file as UploadedFile,
      );
      response.status(201).json(attachment);
    } catch (error) {
      next(error);
    }
  };

  remove = async (
    request: Request,
    response: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      await this.attachments.remove(
        this.userId(request),
        this.param(request, 'task_id'),
        this.param(request, 'attachment_id'),
      );
      response.status(204).send();
    } catch (error) {
      next(error);
    }
  };

  downloadUrl = async (
    request: Request,
    response: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const link = await this.attachments.downloadUrl(
        this.userId(request),
        this.userRole(request),
        this.param(request, 'attachment_id'),
      );
      response.status(200).json(link);
    } catch (error) {
      next(error);
    }
  };

  serve = async (
    request: Request,
    response: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const expires = Number(request.query.expires);
      const token = String(request.query.token ?? '');
      const file = await this.attachments.serve(
        this.param(request, 'attachment_id'),
        expires,
        token,
      );
      response.setHeader('Content-Type', file.mimeType);
      response.setHeader(
        'Content-Disposition',
        `attachment; filename="${encodeURIComponent(file.name)}"`,
      );
      response.status(200).send(file.content);
    } catch (error) {
      next(error);
    }
  };

  private userId(request: Request): string {
    const id = (request as AuthenticatedRequest).user?.id;
    if (!id) throw new AppError(ERROR_CODES.UNAUTHENTICATED, 401);
    return id;
  }

  private userRole(request: Request): UserRole {
    const role = (request as AuthenticatedRequest).user?.role;
    if (!role) throw new AppError(ERROR_CODES.UNAUTHENTICATED, 401);
    return role;
  }

  private param(request: Request, name: string): string {
    return (request.params as Record<string, string>)[name] ?? '';
  }
}
