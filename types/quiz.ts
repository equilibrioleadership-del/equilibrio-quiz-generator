export type QuestionType = 'multiple_choice' | 'true_false' | 'fill_blank' | 'short_answer';
export type Difficulty = 'basic_recall' | 'understanding' | 'application' | 'challenge';
export type QuestionFormat = 'multiple_choice' | 'true_false' | 'fill_blank' | 'short_answer' | 'mixed';
export type QuizMode = 'one_at_a_time' | 'all_at_once';
export type FeedbackMode = 'after_each' | 'after_all';
export type SourceMode = 'notes_only' | 'notes_plus';
export type AnswerStatus = 'correct' | 'partially_correct' | 'incorrect';
export type ConfidenceLevel = 'knew_it' | 'somewhat_sure' | 'guessed' | 'need_review';

export interface QuizSettings {
  questionCount: 5 | 10 | 15 | 20;
  questionFormat: QuestionFormat;
  difficulty: Difficulty;
  quizMode: QuizMode;
  feedbackMode: FeedbackMode;
  sourceMode: SourceMode;
}

export interface Question {
  id: string;
  type: QuestionType;
  concept: string;
  difficulty: string;
  question: string;
  options?: string[];
  correctAnswer: string;
  acceptableAnswers?: string[];
  explanation: string;
  sourceExcerpt: string;
  answerCriteria?: string;
  requiredIdeas?: string[];
  modelAnswer?: string;
}

export interface GeneratedQuiz {
  quizTitle: string;
  sourceSummary: string;
  questions: Question[];
}

export interface EvaluationResult {
  status: AnswerStatus;
  score: number;
  includedIdeas: string[];
  missingIdeas: string[];
  feedback: string;
}

export interface StudentAnswer {
  questionId: string;
  answer: string;
  status?: AnswerStatus;
  confidence?: ConfidenceLevel;
  markedForReview: boolean;
  evaluation?: EvaluationResult;
  timeSpent?: number;
}

export interface QuizSession {
  id: string;
  quiz: GeneratedQuiz;
  settings: QuizSettings;
  notes: string;
  answers: StudentAnswer[];
  startTime: number;
  endTime?: number;
  currentQuestionIndex: number;
  completed: boolean;
}

export interface ConceptBreakdown {
  concept: string;
  total: number;
  correct: number;
  partiallyCorrect: number;
  incorrect: number;
}

export interface ConfidenceBreakdown {
  knewIt: number;
  somewhatSure: number;
  guessed: number;
  needReview: number;
}

export interface QuizResult {
  sessionId: string;
  quizTitle: string;
  totalQuestions: number;
  correct: number;
  partiallyCorrect: number;
  incorrect: number;
  score: number;
  percentage: number;
  timeSpent: number;
  answers: StudentAnswer[];
  questions: Question[];
  completedAt: number;
  confidenceBreakdown: ConfidenceBreakdown;
  conceptBreakdown: ConceptBreakdown[];
  notes: string;
  settings: QuizSettings;
}

export type AppScreen = 'setup' | 'quiz' | 'results';

export interface GenerateQuizRequest {
  notes: string;
  settings: QuizSettings;
  isDemoMode?: boolean;
  missedConceptLabels?: string[];
  targetDifficulty?: Difficulty;
}

export interface EvaluateAnswerRequest {
  question: string;
  sourceExcerpt: string;
  modelAnswer: string;
  requiredIdeas: string[];
  answerCriteria: string;
  studentAnswer: string;
}
