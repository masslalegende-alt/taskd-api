import { Injectable } from '@nestjs/common';
import { INTERNAL_REQUEST_TIMEOUT_MS } from '../common/constants.js';

export interface ProfileCounters {
  completed_tasks_count: number;
  recommendations_count: number;
  hours_worked: number;
}

@Injectable()
export class OfferCounterClient {
  async getByCollaborator(userId: string): Promise<ProfileCounters> {
    const baseUrl = process.env.OFFER_SERVICE_URL;
    const token = process.env.INTERNAL_SERVICE_TOKEN;
    if (!baseUrl || !token) return emptyCounters();

    try {
      const path = `/api/v1/internal/collaborators/${encodeURIComponent(userId)}/counters`;
      const response = await fetch(new URL(path, baseUrl), {
        headers: { 'x-internal-token': token },
        signal: AbortSignal.timeout(INTERNAL_REQUEST_TIMEOUT_MS),
      });
      if (!response.ok) return emptyCounters();

      const body: unknown = await response.json();
      // Un compteur invalide ne doit pas faire échouer un profil public.
      return isProfileCounters(body) ? body : emptyCounters();
    } catch {
      return emptyCounters();
    }
  }
}

function emptyCounters(): ProfileCounters {
  return {
    completed_tasks_count: 0,
    recommendations_count: 0,
    hours_worked: 0,
  };
}

function isProfileCounters(value: unknown): value is ProfileCounters {
  if (typeof value !== 'object' || value === null) return false;
  const counters = value as Record<string, unknown>;
  return (
    typeof counters.completed_tasks_count === 'number' &&
    Number.isInteger(counters.completed_tasks_count) &&
    typeof counters.recommendations_count === 'number' &&
    Number.isInteger(counters.recommendations_count) &&
    typeof counters.hours_worked === 'number' &&
    Number.isInteger(counters.hours_worked)
  );
}
