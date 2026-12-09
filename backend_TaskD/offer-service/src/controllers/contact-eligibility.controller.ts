import type { NextFunction, Request, Response } from 'express';
import { ContactEligibilityRepository } from '../repositories/contact-eligibility.repository.js';
import {
  contactEligibilityParamsSchema,
  contactEligibilityQuerySchema,
} from '../schemas/contact-eligibility.schema.js';
import { ContactEligibilityService } from '../services/contact-eligibility.service.js';

export class ContactEligibilityController {
  private readonly eligibility = new ContactEligibilityService(
    new ContactEligibilityRepository(),
  );

  get = async (
    request: Request,
    response: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const { user_id: collaboratorId } = contactEligibilityParamsSchema.parse(
        request.params,
      );
      const { delegator_id: delegatorId, task_id: taskId } =
        contactEligibilityQuerySchema.parse(request.query);
      const summary = taskId
        ? await this.eligibility.findApplicationSummary(
            collaboratorId,
            delegatorId,
            taskId,
          )
        : { application_id: null, last_quiz_score: null };
      response.status(200).json({
        has_application: await this.eligibility.canSeeContact(
          collaboratorId,
          delegatorId,
        ),
        ...summary,
      });
    } catch (error) {
      next(error);
    }
  };
}
