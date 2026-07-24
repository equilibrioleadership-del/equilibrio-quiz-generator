import { z } from 'zod';

// ── Question schemas ──────────────────────────────────────────────────────────

const QuestionTypeSchema = z.enum(['multiple_choice', 'true_false', 'fill_blank', 'short_answer']);

const BaseQuestionSchema = z.object({
  id: z.string().min(1),
  type: QuestionTypeSchema,
  concept: z.string().min(1).max(100),
  difficulty: z.string().min(1),
  question: z.string().min(5).max(1000),
  correctAnswer: z.string().min(1).max(500),
  explanation: z.string().min(5).max(1000),
  sourceExcerpt: z.string().min(5).max(1000),
  acceptableAnswers: z.array(z.string()).optional().default([]),
  options: z.array(z.string()).optional(),
  answerCriteria: z.string().optional(),
  requiredIdeas: z.array(z.string()).optional(),
  modelAnswer: z.string().optional(),
});

const MultipleChoiceQuestionSchema = BaseQuestionSchema.extend({
  type: z.literal('multiple_choice'),
  options: z.array(z.string()).min(2).max(6),
});

const TrueFalseQuestionSchema = BaseQuestionSchema.extend({
  type: z.literal('true_false'),
  correctAnswer: z.enum(['true', 'false', 'True', 'False']),
});

const FillBlankQuestionSchema = BaseQuestionSchema.extend({
  type: z.literal('fill_blank'),
  acceptableAnswers: z.array(z.string()).min(1),
});

const ShortAnswerQuestionSchema = BaseQuestionSchema.extend({
  type: z.literal('short_answer'),
  answerCriteria: z.string().min(5),
  requiredIdeas: z.array(z.string()).min(1),
  modelAnswer: z.string().min(5),
});

// Discriminated union for strict per-type validation
export const QuestionSchema = z.discriminatedUnion('type', [
  MultipleChoiceQuestionSchema,
  TrueFalseQuestionSchema,
  FillBlankQuestionSchema,
  ShortAnswerQuestionSchema,
]);

// ── Quiz response schema ──────────────────────────────────────────────────────

export const GeneratedQuizSchema = z.object({
  quizTitle: z.string().min(3).max(200),
  sourceSummary: z.string().min(10).max(500),
  questions: z.array(QuestionSchema).min(1).max(25),
});

// ── Evaluation response schema ────────────────────────────────────────────────

export const EvaluationResultSchema = z.object({
  status: z.enum(['correct', 'partially_correct', 'incorrect']),
  score: z.number().min(0).max(1),
  includedIdeas: z.array(z.string()),
  missingIdeas: z.array(z.string()),
  feedback: z.string().min(1).max(500),
});

// ── Request schemas ───────────────────────────────────────────────────────────

export const QuizSettingsSchema = z.object({
  questionCount: z.union([z.literal(5), z.literal(10), z.literal(15), z.literal(20)]),
  questionFormat: z.enum(['multiple_choice', 'true_false', 'fill_blank', 'short_answer', 'mixed']),
  difficulty: z.enum(['basic_recall', 'understanding', 'application', 'challenge']),
  quizMode: z.enum(['one_at_a_time', 'all_at_once']),
  feedbackMode: z.enum(['after_each', 'after_all']),
  sourceMode: z.enum(['notes_only', 'notes_plus']),
});

export const GenerateQuizRequestSchema = z.object({
  notes: z.string().min(200, 'Notes must be at least 200 characters.').max(20000, 'Notes cannot exceed 20,000 characters.'),
  settings: QuizSettingsSchema,
  isDemoMode: z.boolean().optional().default(false),
  missedConceptLabels: z.array(z.string()).optional(),
  targetDifficulty: z.enum(['basic_recall', 'understanding', 'application', 'challenge']).optional(),
});

export const EvaluateAnswerRequestSchema = z.object({
  question: z.string().min(5).max(1000),
  sourceExcerpt: z.string().min(5).max(1000),
  modelAnswer: z.string().min(5).max(1000),
  requiredIdeas: z.array(z.string()).min(1).max(20),
  answerCriteria: z.string().min(5).max(500),
  studentAnswer: z.string().min(1).max(2000),
});

// ── Type exports ──────────────────────────────────────────────────────────────

export type ValidatedGeneratedQuiz = z.infer<typeof GeneratedQuizSchema>;
export type ValidatedEvaluationResult = z.infer<typeof EvaluationResultSchema>;
export type ValidatedQuizSettings = z.infer<typeof QuizSettingsSchema>;
