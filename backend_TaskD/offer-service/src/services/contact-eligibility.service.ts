import {
  ContactEligibilityRepository,
  type ApplicationSummaryRow,
} from '../repositories/contact-eligibility.repository.js';

export class ContactEligibilityService {
  constructor(private readonly repository: ContactEligibilityRepository) {}

  async canSeeContact(
    collaboratorId: string,
    delegatorId: string,
  ): Promise<boolean> {
    return this.repository.hasApplication(collaboratorId, delegatorId);
  }

  async findApplicationSummary(
    collaboratorId: string,
    delegatorId: string,
    taskId: string,
  ): Promise<ApplicationSummaryRow> {
    return this.repository.findApplicationSummary(
      collaboratorId,
      delegatorId,
      taskId,
    );
  }
}
