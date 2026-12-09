import { query, transaction } from '../config/db.js';

export interface CreatedAttemptRow {
  id: string;
  application_id: string;
  started_at: Date;
  expires_at: Date;
  questions_count: number;
}

export class ApplicationWriteRepository {
  async create(
    taskId: string,
    collaboratorId: string,
    motivationMessage: string | undefined,
    withQuiz: boolean,
  ): Promise<{ applicationId: string; attempt?: CreatedAttemptRow }> {
    return transaction(async (client) => {
      const created = await client.query<{ id: string }>(
        `INSERT INTO offer.applications
           (task_id, collaborator_id, status, motivation_message)
         VALUES ($1, $2, $3, $4)
         RETURNING id`,
        [
          taskId,
          collaboratorId,
          withQuiz ? 'pending_quiz' : 'submitted',
          motivationMessage ?? null,
        ],
      );
      const applicationId = created.rows[0]!.id;
      if (!withQuiz) return { applicationId };

      // L'expiration vient de la durée totale des questions, jamais du client.
      const attempt = await client.query<CreatedAttemptRow>(
        `INSERT INTO offer.attempts
           (application_id, attempt_number, status, started_at, expires_at)
         VALUES ($1, 1, 'in_progress', now(),
                 now() + make_interval(secs => (
                   SELECT COALESCE(sum(qs.duration_seconds), 60)::int
                     FROM offer.questions qs
                     JOIN offer.quizzes q ON q.id = qs.quiz_id
                    WHERE q.task_id = $2
                 )))
         RETURNING id, application_id, started_at, expires_at,
                   (SELECT count(*)::int FROM offer.questions qs
                      JOIN offer.quizzes q ON q.id = qs.quiz_id
                     WHERE q.task_id = $2) AS questions_count`,
        [applicationId, taskId],
      );
      return { applicationId, attempt: attempt.rows[0] };
    });
  }

  async withdraw(
    applicationId: string,
    collaboratorId: string,
  ): Promise<boolean> {
    const result = await query(
      `UPDATE offer.applications
          SET status = 'withdrawn', withdrawn_at = now()
        WHERE id = $1 AND collaborator_id = $2
          AND status IN ('submitted', 'pending_quiz')`,
      [applicationId, collaboratorId],
    );
    return (result.rowCount ?? 0) > 0;
  }

  async reject(applicationId: string, reason?: string): Promise<boolean> {
    const result = await query(
      `UPDATE offer.applications
          SET status = 'rejected', rejection_reason = $2, decided_at = now()
        WHERE id = $1 AND status IN ('submitted', 'pending_quiz')`,
      [applicationId, reason ?? null],
    );
    return (result.rowCount ?? 0) > 0;
  }

  async respond(applicationId: string, accept: boolean): Promise<boolean> {
    const result = await query(
      `UPDATE offer.applications
          SET status = $2, collaborator_responded_at = now()
        WHERE id = $1 AND status = 'selected' AND respond_before > now()`,
      [applicationId, accept ? 'accepted' : 'declined'],
    );
    return (result.rowCount ?? 0) > 0;
  }

  async createRetest(applicationId: string): Promise<boolean> {
    const result = await query(
      `INSERT INTO offer.attempts
         (application_id, attempt_number, status, expires_at)
       VALUES ($1, 2, 'invited', now() + interval '1 day')
       ON CONFLICT (application_id, attempt_number) DO NOTHING`,
      [applicationId],
    );
    return (result.rowCount ?? 0) > 0;
  }
}
