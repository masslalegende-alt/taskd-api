import { ProfileCounterRepository } from '../repositories/profile-counter.repository.js';
import type { ProfileCounters } from '../types/offer.js';

export class ProfileCounterService {
  constructor(private readonly repository: ProfileCounterRepository) {}

  async getByCollaborator(userId: string): Promise<ProfileCounters> {
    // Les compteurs viennent de la base : le service ne fait que normaliser les types.
    const counters = await this.repository.findByCollaborator(userId);
    return {
      completed_tasks_count: Number(counters.completed_tasks_count),
      recommendations_count: Number(counters.recommendations_count),
      hours_worked: Number(counters.hours_worked),
    };
  }
}
