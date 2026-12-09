import type { QueryResultRow } from 'pg';
import { query, transaction } from '../config/db.js';
import {
  MAX_QUIZ_TOTAL_SECONDS,
  MIN_QUIZ_TOTAL_SECONDS,
} from '../constants/quiz.js';
import type { QuizInput } from '../schemas/quiz.schema.js';

export interface QuizRow extends QueryResultRow {
  quiz_id: string;
  title: string;
  question_id: string | null;
  statement: string | null;
  duration_seconds: number | null;
  option_label: string | null;
  is_correct: boolean | null;
}

export interface QuizData {
  locked: boolean;
  rows: QuizRow[];
}

export interface QuizValidity {
  has_quiz: boolean;
  questions: number;
  invalid_questions: number;
  total_seconds: number;
}

const QUIZ_READ = `SELECT q.id AS quiz_id, q.title,
                          qs.id AS question_id, qs.statement,
                          qs.duration_seconds,
                          o.label AS option_label, o.is_correct
                     FROM offer.quizzes q
                     LEFT JOIN offer.questions qs ON qs.quiz_id = q.id
                     LEFT JOIN offer.options o ON o.question_id = qs.id
                    WHERE q.task_id = $1
                    ORDER BY qs.position, o.label`;

const QUIZ_LOCKED = `SELECT EXISTS (
                        SELECT 1
                          FROM offer.attempts a
                          JOIN offer.applications ap ON ap.id = a.application_id
                         WHERE ap.task_id = $1
                      ) AS locked`;

const QUIZ_VALIDITY = `WITH counts AS (
                         SELECT qs.id,
                                count(o.id)::int AS option_count,
                                count(o.id) FILTER (WHERE o.is_correct)::int AS correct_count
                           FROM offer.quizzes q
                           JOIN offer.questions qs ON qs.quiz_id = q.id
                           LEFT JOIN offer.options o ON o.question_id = qs.id
                          WHERE q.task_id = $1
                          GROUP BY qs.id
                       )
                       SELECT EXISTS (
                                SELECT 1 FROM offer.quizzes WHERE task_id = $1
                              ) AS has_quiz,
                              (SELECT count(*)::int FROM counts) AS questions,
                               (SELECT count(*)::int FROM counts
                                 WHERE option_count NOT BETWEEN 2 AND 6
                                    OR correct_count <> 1) AS invalid_questions,
                               (SELECT COALESCE(sum(qs.duration_seconds), 0)::int
                                  FROM offer.quizzes q
                                  JOIN offer.questions qs ON qs.quiz_id = q.id
                                 WHERE q.task_id = $1) AS total_seconds`;


export class QuizRepository {
  async isValid(taskId: string): Promise<boolean> {
    // Le quiz est vérifié à la publication pour attraper toute donnée incomplète.
    const result = await query<QuizValidity>(QUIZ_VALIDITY, [taskId]);
    const row = result.rows[0]!;
    if (!row.has_quiz) return true;
    return (
      row.questions >= 1 &&
      row.questions <= 30 &&
      row.invalid_questions === 0 &&
      row.total_seconds >= MIN_QUIZ_TOTAL_SECONDS &&
      row.total_seconds <= MAX_QUIZ_TOTAL_SECONDS
    );
  }

  async find(taskId: string): Promise<QuizData | undefined> {
    const [locked, quiz] = await Promise.all([
      query<{ locked: boolean }>(QUIZ_LOCKED, [taskId]),
      query<QuizRow>(QUIZ_READ, [taskId]),
    ]);
    if (quiz.rows.length === 0) return undefined;
    return { locked: locked.rows[0]!.locked, rows: quiz.rows };
  }

  async replace(taskId: string, input: QuizInput): Promise<QuizData | undefined> {
    // Toutes les tables du quiz changeront ensemble, ou aucune ne changera.
    return transaction(async (client) => {
      await client.query('SELECT id FROM offer.tasks WHERE id = $1 FOR UPDATE', [
        taskId,
      ]);
      const locked = await client.query<{ locked: boolean }>(QUIZ_LOCKED, [
        taskId,
      ]);
      if (locked.rows[0]!.locked) return undefined;

      await client.query('DELETE FROM offer.quizzes WHERE task_id = $1', [
        taskId,
      ]);
      const quiz = await client.query<{ id: string }>(
        `INSERT INTO offer.quizzes (task_id, title) VALUES ($1, $2)
         RETURNING id`,
        [taskId, input.title],
      );
      const quizId = quiz.rows[0]!.id;

      for (const [index, question] of input.questions.entries()) {
        const inserted = await client.query<{ id: string }>(
          `INSERT INTO offer.questions
             (quiz_id, position, statement, duration_seconds)
           VALUES ($1, $2, $3, $4)
           RETURNING id`,
          [quizId, index + 1, question.statement, question.duration_seconds],
        );
        const questionId = inserted.rows[0]!.id;
        for (const option of question.options) {
          await client.query(
            `INSERT INTO offer.options (question_id, label, is_correct)
             VALUES ($1, $2, $3)`,
            [questionId, option.label, option.is_correct],
          );
        }
      }

      const rows = await client.query<QuizRow>(QUIZ_READ, [taskId]);
      const finalLock = await client.query<{ locked: boolean }>(QUIZ_LOCKED, [
        taskId,
      ]);
      return { locked: finalLock.rows[0]!.locked, rows: rows.rows };
    });
  }
}
