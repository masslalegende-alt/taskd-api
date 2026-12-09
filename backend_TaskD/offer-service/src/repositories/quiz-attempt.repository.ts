import type { PoolClient, QueryResultRow } from 'pg';
import { query, transaction } from '../config/db.js';
import { MAX_QUIZ_ATTEMPTS } from '../constants/quiz-attempt.js';

export interface AttemptRow extends QueryResultRow {
  id: string;
  application_id: string;
  collaborator_id: string;
  attempt_number: number;
  status: string;
  started_at: Date | null;
  expires_at: Date | null;
  submitted_at: Date | null;
  created_at: Date;
  score: number | null;
  questions_count: number;
  answered_count: number;
  task_id: string;
  task_name: string;
  task_status: string;
  task_deadline: Date;
  offer_name: string;
}

export interface InvitationRow extends QueryResultRow {
  application_id: string;
  application_status: string;
  task_id: string;
  task_status: string;
  task_deadline: Date;
  attempt_id: string | null;
  attempt_status: string | null;
  invited_expires_at: Date | null;
}

export interface AttemptSummaryRow extends QueryResultRow {
  id: string;
  task_name: string;
  offer_name: string;
  status: string;
  started_at: Date | null;
  expires_at: Date | null;
  submitted_at: Date | null;
  created_at: Date;
  score: number | null;
  task_status: string;
  task_deadline: Date;
}

export interface PublicQuestion {
  id: string;
  position: number;
  statement: string;
  options: { id: string; label: string }[];
}

export type AnswerResult =
  | { kind: 'not_found' }
  | { kind: 'not_active' }
  | { kind: 'expired'; row: AttemptRow }
  | { kind: 'out_of_order' }
  | { kind: 'invalid_option' }
  | { kind: 'ok'; row: AttemptRow };

const ATTEMPT_SELECT = `SELECT a.id, a.application_id, ap.collaborator_id,
       a.attempt_number, a.status, a.started_at, a.expires_at,
       a.submitted_at, a.created_at, a.score,
       (SELECT count(*)::int FROM offer.questions qs
          JOIN offer.quizzes q ON q.id = qs.quiz_id
         WHERE q.task_id = t.id) AS questions_count,
       (SELECT count(*)::int FROM offer.attempt_answers aa
         WHERE aa.attempt_id = a.id) AS answered_count,
       t.id AS task_id, t.name AS task_name, t.status AS task_status,
       t.deadline AS task_deadline, o.name AS offer_name
  FROM offer.attempts a
  JOIN offer.applications ap ON ap.id = a.application_id
  JOIN offer.tasks t ON t.id = ap.task_id
  JOIN offer.offers o ON o.id = t.offer_id`;

export class QuizAttemptRepository {
  async findForUser(
    attemptId: string,
    collaboratorId: string,
  ): Promise<AttemptRow | undefined> {
    const result = await query<AttemptRow>(
      `${ATTEMPT_SELECT} WHERE a.id = $1 AND ap.collaborator_id = $2`,
      [attemptId, collaboratorId],
    );
    return result.rows[0];
  }

  async findInvitation(
    applicationId: string,
    collaboratorId: string,
  ): Promise<InvitationRow | undefined> {
    const result = await query<InvitationRow>(
      `SELECT ap.id AS application_id, ap.status AS application_status,
              t.id AS task_id, t.status AS task_status, t.deadline AS task_deadline,
              a.id AS attempt_id, a.status AS attempt_status,
              a.expires_at AS invited_expires_at
         FROM offer.applications ap
         JOIN offer.tasks t ON t.id = ap.task_id
         LEFT JOIN offer.attempts a ON a.application_id = ap.id
                                   AND a.attempt_number = $3
        WHERE ap.id = $1 AND ap.collaborator_id = $2`,
      [applicationId, collaboratorId, MAX_QUIZ_ATTEMPTS],
    );
    return result.rows[0];
  }

  async startInvited(
    attemptId: string,
    taskId: string,
  ): Promise<AttemptRow | undefined> {
    // Le verrou empêche deux clics « À passer » de démarrer deux fois la même invitation.
    return transaction(async (client) => {
      const locked = await client.query<{ status: string }>(
        `SELECT status FROM offer.attempts WHERE id = $1 FOR UPDATE`,
        [attemptId],
      );
      if (locked.rows[0]?.status !== 'invited') return undefined;

      await client.query(
        `UPDATE offer.attempts
            SET status = 'in_progress', started_at = now(),
                expires_at = now() + make_interval(secs => (
                  SELECT COALESCE(sum(qs.duration_seconds), 60)::int
                    FROM offer.questions qs
                   WHERE qs.quiz_id = (
                     SELECT id FROM offer.quizzes WHERE task_id = $2
                   )
                ))
          WHERE id = $1`,
        [attemptId, taskId],
      );
      const result = await client.query<AttemptRow>(
        `${ATTEMPT_SELECT} WHERE a.id = $1`,
        [attemptId],
      );
      return result.rows[0];
    });
  }

  async listForUser(collaboratorId: string): Promise<AttemptSummaryRow[]> {
    const result = await query<AttemptSummaryRow>(
      `SELECT a.id, t.name AS task_name, o.name AS offer_name, a.status,
              a.started_at, a.expires_at, a.submitted_at, a.created_at, a.score,
              t.status AS task_status, t.deadline AS task_deadline
         FROM offer.attempts a
         JOIN offer.applications ap ON ap.id = a.application_id
         JOIN offer.tasks t ON t.id = ap.task_id
         JOIN offer.offers o ON o.id = t.offer_id
        WHERE ap.collaborator_id = $1
        ORDER BY COALESCE(a.submitted_at, a.started_at, a.created_at) DESC`,
      [collaboratorId],
    );
    return result.rows;
  }

  async findPublicQuestion(
    taskId: string,
    position: number,
  ): Promise<PublicQuestion | undefined> {
    const result = await query<{
      id: string;
      position: number;
      statement: string;
    }>(
      `SELECT qs.id, qs.position, qs.statement
         FROM offer.questions qs
         JOIN offer.quizzes q ON q.id = qs.quiz_id
        WHERE q.task_id = $1 AND qs.position = $2`,
      [taskId, position],
    );
    const question = result.rows[0];
    if (!question) return undefined;

    // La requête publique ne sélectionne volontairement pas options.is_correct.
    const options = await query<{ id: string; label: string }>(
      `SELECT id, label FROM offer.options WHERE question_id = $1 ORDER BY label`,
      [question.id],
    );
    return { ...question, options: options.rows };
  }

  async finalizeIfExpired(
    attemptId: string,
  ): Promise<AttemptRow | undefined> {
    return transaction(async (client) => {
      const locked = await client.query<AttemptRow>(
        `${ATTEMPT_SELECT} WHERE a.id = $1 FOR UPDATE OF a`,
        [attemptId],
      );
      const current = locked.rows[0];
      if (
        !current ||
        current.status !== 'in_progress' ||
        !current.expires_at ||
        current.expires_at > new Date()
      ) {
        return undefined;
      }
      return this.finalize(client, attemptId, current.questions_count);
    });
  }

  async finalizeNow(attemptId: string): Promise<AttemptRow | undefined> {
    return transaction(async (client) => {
      const locked = await client.query<AttemptRow>(
        `${ATTEMPT_SELECT} WHERE a.id = $1 FOR UPDATE OF a`,
        [attemptId],
      );
      const current = locked.rows[0];
      if (!current || current.status !== 'in_progress') return undefined;
      return this.finalize(client, attemptId, current.questions_count);
    });
  }

  async answer(
    attemptId: string,
    collaboratorId: string,
    questionId: string,
    optionId: string,
  ): Promise<AnswerResult> {
    // Question, réponse, score et candidature changent ensemble ou pas du tout.
    return transaction(async (client) => {
      const locked = await client.query<AttemptRow>(
        `${ATTEMPT_SELECT} WHERE a.id = $1 AND ap.collaborator_id = $2
           FOR UPDATE OF a`,
        [attemptId, collaboratorId],
      );
      const current = locked.rows[0];
      if (!current) return { kind: 'not_found' };
      if (current.status !== 'in_progress') return { kind: 'not_active' };

      if (current.expires_at && current.expires_at <= new Date()) {
        const expired = await this.finalize(
          client,
          attemptId,
          current.questions_count,
        );
        return expired ? { kind: 'expired', row: expired } : { kind: 'not_active' };
      }

      const expected = await client.query<{ id: string }>(
        `SELECT qs.id
           FROM offer.questions qs
           JOIN offer.quizzes q ON q.id = qs.quiz_id
          WHERE q.task_id = $1 AND qs.position = $2`,
        [current.task_id, current.answered_count + 1],
      );
      if (expected.rows[0]?.id !== questionId) {
        return { kind: 'out_of_order' };
      }

      const option = await client.query<{ exists: boolean }>(
        `SELECT EXISTS (
           SELECT 1 FROM offer.options
            WHERE id = $1 AND question_id = $2
         ) AS exists`,
        [optionId, questionId],
      );
      if (!option.rows[0]!.exists) return { kind: 'invalid_option' };

      await client.query(
        `INSERT INTO offer.attempt_answers (attempt_id, question_id, option_id)
         VALUES ($1, $2, $3)`,
        [attemptId, questionId, optionId],
      );

      if (current.answered_count + 1 >= current.questions_count) {
        const completed = await this.finalize(
          client,
          attemptId,
          current.questions_count,
        );
        return completed ? { kind: 'ok', row: completed } : { kind: 'not_active' };
      }

      const next = await client.query<AttemptRow>(
        `${ATTEMPT_SELECT} WHERE a.id = $1`,
        [attemptId],
      );
      return { kind: 'ok', row: next.rows[0]! };
    });
  }

  private async finalize(
    client: PoolClient,
    attemptId: string,
    questionsCount: number,
  ): Promise<AttemptRow | undefined> {
    // Le score est calculé en base : le navigateur n'envoie jamais de score.
    await client.query(
      `UPDATE offer.attempts a
          SET status = 'completed', submitted_at = now(),
              score = (
                SELECT round(
                         100.0 * count(*) FILTER (WHERE o.is_correct)
                         / NULLIF($2, 0)
                       )::int
                  FROM offer.attempt_answers aa
                  JOIN offer.options o ON o.id = aa.option_id
                 WHERE aa.attempt_id = $1
              )
        WHERE a.id = $1 AND a.status = 'in_progress'`,
      [attemptId, questionsCount],
    );
    await client.query(
      `UPDATE offer.applications
          SET status = 'submitted'
        WHERE id = (SELECT application_id FROM offer.attempts WHERE id = $1)
          AND status = 'pending_quiz'`,
      [attemptId],
    );
    const result = await client.query<AttemptRow>(
      `${ATTEMPT_SELECT} WHERE a.id = $1`,
      [attemptId],
    );
    return result.rows[0];
  }
}
