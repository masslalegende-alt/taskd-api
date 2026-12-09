import type { NextFunction, Request, Response } from 'express';
import { ProfileCounterRepository } from '../repositories/profile-counter.repository.js';
import { profileCounterParamsSchema } from '../schemas/profile-counter.schema.js';
import { ProfileCounterService } from '../services/profile-counter.service.js';

export class ProfileCounterController {
  private readonly counters = new ProfileCounterService(
    new ProfileCounterRepository(),
  );

  get = async (
    request: Request,
    response: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const { user_id: userId } = profileCounterParamsSchema.parse(
        request.params,
      );
      response.status(200).json(await this.counters.getByCollaborator(userId));
    } catch (error) {
      next(error);
    }
  };
}
