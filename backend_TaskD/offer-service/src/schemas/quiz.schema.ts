import { z } from 'zod';
import {
  DEFAULT_QUESTION_DURATION,
  MAX_QUIZ_OPTIONS,
  MAX_QUIZ_QUESTIONS,
  MAX_QUIZ_TOTAL_SECONDS,
  MIN_QUIZ_OPTIONS,
  MIN_QUIZ_QUESTIONS,
  MIN_QUIZ_TOTAL_SECONDS,
} from '../constants/quiz.js';

const quizOptionSchema = z.strictObject({
  label: z.string().min(1).max(300),
  is_correct: z.boolean(),
});

const quizQuestionSchema = z
  .strictObject({
    statement: z.string().min(10).max(500),
    duration_seconds: z
      .number()
      .int()
      .positive()
      .default(DEFAULT_QUESTION_DURATION),
    options: z
      .array(quizOptionSchema)
      .min(MIN_QUIZ_OPTIONS)
      .max(MAX_QUIZ_OPTIONS),
  })
  .superRefine((question, context) => {
    // Une seule bonne réponse évite les scores ambigus côté candidat.
    const correct = question.options.filter((option) => option.is_correct);
    if (correct.length !== 1) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['options'],
        message: 'exactly_one_correct_option',
      });
    }
    const labels = question.options.map((option) => option.label.toLowerCase());
    if (new Set(labels).size !== labels.length) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['options'],
        message: 'duplicate_label',
      });
    }
  });

export const quizInputSchema = z
  .strictObject({
    title: z.string().min(1).max(150),
    questions: z
      .array(quizQuestionSchema)
      .min(MIN_QUIZ_QUESTIONS)
      .max(MAX_QUIZ_QUESTIONS),
  })
  .superRefine((quiz, context) => {
    // US-45 : la durée totale est bornée, même si chaque question est valide.
    const total = quiz.questions.reduce(
      (sum, question) => sum + question.duration_seconds,
      0,
    );
    if (total < MIN_QUIZ_TOTAL_SECONDS || total > MAX_QUIZ_TOTAL_SECONDS) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['questions'],
        message: 'invalid_total_duration',
      });
    }
  });

export type QuizInput = z.infer<typeof quizInputSchema>;
