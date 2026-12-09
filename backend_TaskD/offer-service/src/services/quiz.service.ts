import { AppError } from '../errors/app-error.js';
import { ERROR_CODES } from '../errors/codes.js';
import { QuizRepository, type QuizRow } from '../repositories/quiz.repository.js';
import { TaskRepository } from '../repositories/task.repository.js';
import type { QuizInput } from '../schemas/quiz.schema.js';
import type { Quiz } from '../types/offer.js';

export class QuizService {
  constructor(
    private readonly quizzes: QuizRepository,
    private readonly tasks: TaskRepository,
  ) {}

  async get(delegatorId: string, taskId: string): Promise<Quiz> {
    await this.owned(delegatorId, taskId);
    const data = await this.quizzes.find(taskId);
    if (!data) throw new AppError(ERROR_CODES.QUIZ_NOT_FOUND, 404);
    return this.build(data);
  }

  async save(
    delegatorId: string,
    taskId: string,
    input: QuizInput,
  ): Promise<Quiz> {
    await this.owned(delegatorId, taskId);
    const data = await this.quizzes.replace(taskId, input);
    // Le repository renvoie undefined quand la transaction a vu une tentative.
    if (!data) throw new AppError(ERROR_CODES.QUIZ_LOCKED, 409);
    return this.build(data);
  }

  private async owned(delegatorId: string, taskId: string): Promise<void> {
    const task = await this.tasks.findWithOffer(taskId);
    if (!task || task.offer_delegator_id !== delegatorId) {
      throw new AppError(ERROR_CODES.TASK_NOT_FOUND, 404);
    }
  }

  private build(data: {
    locked: boolean;
    rows: QuizRow[];
  }): Quiz {
    const first = data.rows[0]!;
    const questions = new Map<
      string,
      { statement: string; duration_seconds: number; options: Quiz['questions'][number]['options'] }
    >();
    for (const row of data.rows) {
      if (!row.question_id) continue;
      let question = questions.get(row.question_id);
      if (!question) {
        question = {
          statement: row.statement ?? '',
          duration_seconds: row.duration_seconds ?? 60,
          options: [],
        };
        questions.set(row.question_id, question);
      }
      if (row.option_label !== null) {
        question.options.push({
          label: row.option_label,
          is_correct: row.is_correct ?? false,
        });
      }
    }
    return {
      id: first.quiz_id,
      title: first.title,
      locked: data.locked,
      questions: [...questions.values()],
    };
  }
}
