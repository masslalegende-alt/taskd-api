import { Injectable } from '@nestjs/common';
import { INTERNAL_REQUEST_TIMEOUT_MS } from '../common/constants.js';

export interface ContactEligibility {
  has_application: boolean;
  application_id: string | null;
  last_quiz_score: number | null;
}

@Injectable()
export class OfferContactClient {
  async getEligibility(
    collaboratorId: string,
    delegatorId: string,
    taskId?: string,
  ): Promise<ContactEligibility> {
    const baseUrl = process.env.OFFER_SERVICE_URL;
    const token = process.env.INTERNAL_SERVICE_TOKEN;
    if (!baseUrl || !token) return emptyEligibility();

    try {
      const taskPart = taskId
        ? `&task_id=${encodeURIComponent(taskId)}`
        : '';
      const path = `/api/v1/internal/collaborators/${encodeURIComponent(collaboratorId)}/contact?delegator_id=${encodeURIComponent(delegatorId)}${taskPart}`;
      const response = await fetch(new URL(path, baseUrl), {
        headers: { 'x-internal-token': token },
        signal: AbortSignal.timeout(INTERNAL_REQUEST_TIMEOUT_MS),
      });
      if (!response.ok) return emptyEligibility();

      const body: unknown = await response.json();
      // Une réponse interne invalide ne doit jamais révéler de coordonnées.
      return isContactEligibility(body) ? body : emptyEligibility();
    } catch {
      return emptyEligibility();
    }
  }
}

function emptyEligibility(): ContactEligibility {
  return {
    has_application: false,
    application_id: null,
    last_quiz_score: null,
  };
}

function isContactEligibility(value: unknown): value is ContactEligibility {
  if (typeof value !== 'object' || value === null) return false;
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.has_application === 'boolean' &&
    (candidate.application_id === null ||
      typeof candidate.application_id === 'string') &&
    (candidate.last_quiz_score === null ||
      typeof candidate.last_quiz_score === 'number')
  );
}
