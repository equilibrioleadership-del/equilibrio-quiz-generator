'use client';

import { useState, useEffect, useRef, useId } from 'react';
import { Question, StudentAnswer, AnswerStatus, ConfidenceLevel, EvaluationResult, FeedbackMode } from '@/types/quiz';
import { Button } from './ui/Button';
import { Card } from './ui/Card';
import { ConfidenceRating } from './ConfidenceRating';

interface QuizQuestionProps {
  question: Question;
  questionNumber: number;
  totalQuestions: number;
  feedbackMode: FeedbackMode;
  existingAnswer?: StudentAnswer;
  onAnswer: (answer: StudentAnswer) => void;
  onNext: () => void;
  isLast: boolean;
}

function normalizeAnswer(s: string): string {
  return s.trim().toLowerCase().replace(/[.,!?;:'"]/g, '').replace(/\s+/g, ' ');
}

function checkFillBlank(studentAnswer: string, question: Question): boolean {
  const norm = normalizeAnswer(studentAnswer);
  const correct = normalizeAnswer(question.correctAnswer);
  if (norm === correct) return true;
  if (question.acceptableAnswers) {
    return question.acceptableAnswers.some((a) => normalizeAnswer(a) === norm);
  }
  return false;
}

function getTrueFalseAnswer(question: Question): string {
  const ca = question.correctAnswer.toLowerCase();
  return ca === 'true' ? 'true' : 'false';
}

// ── Feedback Panel ─────────────────────────────────────────────────────────────

interface FeedbackPanelProps {
  status: AnswerStatus;
  explanation: string;
  sourceExcerpt: string;
  correctAnswer: string;
  evaluation?: EvaluationResult;
  markedForReview: boolean;
  onToggleReview: () => void;
  onNext: () => void;
  isLast: boolean;
}

function FeedbackPanel({
  status,
  explanation,
  sourceExcerpt,
  correctAnswer,
  evaluation,
  markedForReview,
  onToggleReview,
  onNext,
  isLast,
}: FeedbackPanelProps) {
  const config = {
    correct: { icon: '✓', label: 'Correct!', color: 'border-green/40 bg-green/8', textColor: 'text-green', badge: 'bg-green/20 text-green' },
    partially_correct: { icon: '◑', label: 'Partially Correct', color: 'border-gold/40 bg-gold/8', textColor: 'text-gold', badge: 'bg-gold/20 text-gold' },
    incorrect: { icon: '✗', label: 'Incorrect', color: 'border-red/40 bg-red/8', textColor: 'text-red', badge: 'bg-red/20 text-red' },
  }[status];

  return (
    <div className={`rounded-xl border ${config.color} p-5 space-y-4 mt-4`} role="region" aria-label="Answer feedback">
      <div className="flex items-center gap-2">
        <span className={`text-lg font-bold ${config.textColor}`} aria-hidden="true">{config.icon}</span>
        <span className={`font-bold ${config.textColor}`}>{config.label}</span>
        {status !== 'correct' && (
          <span className="text-white/70 text-sm">
            — Correct answer: <strong className="text-white">{correctAnswer}</strong>
          </span>
        )}
      </div>

      {evaluation && (
        <div className="space-y-2">
          <p className="text-white/85 text-sm leading-relaxed">{evaluation.feedback}</p>
          {evaluation.includedIdeas.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-green mb-1">What you included:</p>
              <ul className="space-y-0.5">
                {evaluation.includedIdeas.map((idea, i) => (
                  <li key={i} className="text-xs text-white/70 flex gap-2">
                    <span className="text-green shrink-0">✓</span>{idea}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {evaluation.missingIdeas.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-red mb-1">What you missed:</p>
              <ul className="space-y-0.5">
                {evaluation.missingIdeas.map((idea, i) => (
                  <li key={i} className="text-xs text-white/70 flex gap-2">
                    <span className="text-red shrink-0">✗</span>{idea}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {!evaluation && (
        <p className="text-white/80 text-sm leading-relaxed">{explanation}</p>
      )}

      <details className="group">
        <summary className="text-xs font-semibold text-gold/80 hover:text-gold cursor-pointer list-none flex items-center gap-1.5 select-none">
          <span className="group-open:rotate-90 transition-transform inline-block">▶</span>
          From your notes
        </summary>
        <blockquote className="mt-2 border-l-2 border-gold/30 pl-3 text-sm text-white/60 italic leading-relaxed">
          {sourceExcerpt}
        </blockquote>
      </details>

      <div className="flex gap-3 flex-wrap">
        <Button
          variant={markedForReview ? 'success' : 'ghost'}
          size="sm"
          onClick={onToggleReview}
          aria-pressed={markedForReview}
        >
          {markedForReview ? '📌 Marked for Review' : '📌 Mark for Review'}
        </Button>
        <Button variant="primary" size="sm" onClick={onNext}>
          {isLast ? 'See Results →' : 'Next Question →'}
        </Button>
      </div>
    </div>
  );
}

// ── Main Component ─────────────────────────────────────────────────────────────

export function QuizQuestion({
  question,
  questionNumber,
  totalQuestions,
  feedbackMode,
  existingAnswer,
  onAnswer,
  onNext,
  isLast,
}: QuizQuestionProps) {
  const [selectedOption, setSelectedOption] = useState<string>(existingAnswer?.answer ?? '');
  const [textInput, setTextInput] = useState<string>(existingAnswer?.answer ?? '');
  const [confidence, setConfidence] = useState<ConfidenceLevel | undefined>(existingAnswer?.confidence);
  const [submitted, setSubmitted] = useState<boolean>(!!existingAnswer?.status);
  const [currentStatus, setCurrentStatus] = useState<AnswerStatus | undefined>(existingAnswer?.status);
  const [markedForReview, setMarkedForReview] = useState(existingAnswer?.markedForReview ?? false);
  const [evaluation, setEvaluation] = useState<EvaluationResult | undefined>(existingAnswer?.evaluation);
  const [evaluating, setEvaluating] = useState(false);
  const [evalError, setEvalError] = useState<string | null>(null);
  const [shuffledOptions] = useState<string[]>(() => {
    if (question.options && question.options.length > 0) {
      return [...question.options].sort(() => Math.random() - 0.5);
    }
    return [];
  });
  const inputRef = useRef<HTMLInputElement | HTMLTextAreaElement>(null);
  const formId = useId();

  // Focus text input when question loads
  useEffect(() => {
    if (!submitted && (question.type === 'fill_blank' || question.type === 'short_answer')) {
      (inputRef.current as HTMLElement | null)?.focus();
    }
  }, [question.id, submitted, question.type]);

  const getCurrentAnswer = (): string => {
    if (question.type === 'multiple_choice') return selectedOption;
    return textInput;
  };

  const canSubmit = (): boolean => {
    const ans = getCurrentAnswer().trim();
    return ans.length > 0;
  };

  async function handleSubmit() {
    const answer = getCurrentAnswer().trim();
    if (!answer) return;

    let status: AnswerStatus;
    let evalResult: EvaluationResult | undefined;

    if (question.type === 'multiple_choice') {
      status = answer === question.correctAnswer ? 'correct' : 'incorrect';
    } else if (question.type === 'true_false') {
      status = normalizeAnswer(answer) === getTrueFalseAnswer(question) ? 'correct' : 'incorrect';
    } else if (question.type === 'fill_blank') {
      status = checkFillBlank(answer, question) ? 'correct' : 'incorrect';
    } else {
      // short_answer — call backend
      setEvaluating(true);
      setEvalError(null);
      try {
        const res = await fetch('/api/evaluate-answer', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            question: question.question,
            sourceExcerpt: question.sourceExcerpt,
            modelAnswer: question.modelAnswer ?? '',
            requiredIdeas: question.requiredIdeas ?? [],
            answerCriteria: question.answerCriteria ?? '',
            studentAnswer: answer,
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error ?? 'Evaluation failed');
        evalResult = data.evaluation;
        status = evalResult!.status;
      } catch (err) {
        setEvalError(err instanceof Error ? err.message : 'Could not evaluate your answer. Marking as correct for now.');
        status = 'correct';
      } finally {
        setEvaluating(false);
      }
    }

    setCurrentStatus(status);
    setEvaluation(evalResult);
    setSubmitted(true);

    const studentAnswer: StudentAnswer = {
      questionId: question.id,
      answer,
      status,
      confidence,
      markedForReview,
      evaluation: evalResult,
    };

    onAnswer(studentAnswer);
  }

  function handleToggleReview() {
    const next = !markedForReview;
    setMarkedForReview(next);
    if (submitted) {
      onAnswer({
        questionId: question.id,
        answer: getCurrentAnswer(),
        status: currentStatus,
        confidence,
        markedForReview: next,
        evaluation,
      });
    }
  }

  function handleNext() {
    if (!confidence) {
      // If user hasn't rated, default to somewhat_sure and proceed
      onAnswer({
        questionId: question.id,
        answer: getCurrentAnswer(),
        status: currentStatus,
        confidence: 'somewhat_sure',
        markedForReview,
        evaluation,
      });
    }
    onNext();
  }

  const showFeedback = submitted && feedbackMode === 'after_each';

  return (
    <div className="space-y-5">
      {/* Question Header */}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="bg-gold/15 text-gold text-xs font-bold px-2.5 py-1 rounded-full">
            {question.concept}
          </span>
          <span className="text-gray-light text-xs font-medium capitalize">
            {question.difficulty.replace('_', ' ')}
          </span>
        </div>
        <span className="text-gray-light text-sm font-mono">
          {questionNumber} / {totalQuestions}
        </span>
      </div>

      {/* Question Text */}
      <p className="text-white text-lg leading-relaxed font-medium">{question.question}</p>

      {/* Answer Input */}
      {!submitted && (
        <fieldset disabled={submitted} className="space-y-3">
          <legend className="sr-only">Answer options for question {questionNumber}</legend>

          {/* Multiple Choice */}
          {question.type === 'multiple_choice' && (
            <div className="space-y-2">
              {shuffledOptions.map((option, i) => {
                const selected = selectedOption === option;
                return (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setSelectedOption(option)}
                    aria-pressed={selected}
                    className={[
                      'w-full text-left px-4 py-3 rounded-xl border-2 text-sm leading-relaxed transition-all',
                      'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-1 focus-visible:ring-offset-navy cursor-pointer min-h-[52px]',
                      selected
                        ? 'border-gold bg-gold/10 text-white'
                        : 'border-white/15 text-white/80 hover:border-white/40 hover:text-white',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                  >
                    <span className="font-bold text-gold mr-2" aria-hidden="true">
                      {String.fromCharCode(65 + i)}.
                    </span>
                    {option}
                  </button>
                );
              })}
            </div>
          )}

          {/* True / False */}
          {question.type === 'true_false' && (
            <div className="grid grid-cols-2 gap-3">
              {(['true', 'false'] as const).map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setSelectedOption(val)}
                  aria-pressed={selectedOption === val}
                  className={[
                    'py-4 rounded-xl border-2 text-sm font-bold transition-all capitalize',
                    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-1 focus-visible:ring-offset-navy cursor-pointer min-h-[56px]',
                    selectedOption === val
                      ? val === 'true'
                        ? 'border-green bg-green/10 text-green'
                        : 'border-red bg-red/10 text-red'
                      : 'border-white/15 text-white/80 hover:border-white/40',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                >
                  {val === 'true' ? '✓ True' : '✗ False'}
                </button>
              ))}
            </div>
          )}

          {/* Fill in the Blank */}
          {question.type === 'fill_blank' && (
            <div className="space-y-2">
              <label htmlFor={`${formId}-fill`} className="sr-only">
                Fill in the blank
              </label>
              <input
                id={`${formId}-fill`}
                ref={inputRef as React.RefObject<HTMLInputElement>}
                type="text"
                value={textInput}
                onChange={(e) => setTextInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && canSubmit() && handleSubmit()}
                placeholder="Type your answer…"
                aria-label="Fill in the blank answer"
                className="w-full bg-navy/60 border border-white/15 hover:border-white/30 focus:border-gold/50 rounded-xl px-4 py-3 text-white placeholder:text-white/30 focus:outline-none focus:ring-2 focus:ring-gold/40 text-sm transition-colors"
              />
            </div>
          )}

          {/* Short Answer */}
          {question.type === 'short_answer' && (
            <div className="space-y-2">
              <label htmlFor={`${formId}-short`} className="text-xs text-gray-light">
                Write 2–4 sentences. Use your own words — you don&rsquo;t need to match exactly.
              </label>
              <textarea
                id={`${formId}-short`}
                ref={inputRef as React.RefObject<HTMLTextAreaElement>}
                value={textInput}
                onChange={(e) => setTextInput(e.target.value)}
                placeholder="Type your answer here…"
                rows={5}
                aria-label="Short answer"
                className="w-full bg-navy/60 border border-white/15 hover:border-white/30 focus:border-gold/50 rounded-xl px-4 py-3 text-white placeholder:text-white/30 focus:outline-none focus:ring-2 focus:ring-gold/40 text-sm resize-y transition-colors"
              />
            </div>
          )}
        </fieldset>
      )}

      {/* Already answered (all-at-once mode shows the answer) */}
      {submitted && feedbackMode === 'after_all' && (
        <div className="bg-navy/60 border border-white/10 rounded-xl px-4 py-3 text-sm text-white/80">
          <span className="text-gray-light text-xs block mb-1">Your answer:</span>
          {getCurrentAnswer()}
        </div>
      )}

      {/* Confidence (shown after submitting, before next) */}
      {submitted && !showFeedback && (
        <ConfidenceRating value={confidence} onChange={setConfidence} />
      )}

      {/* Evaluation loading */}
      {evaluating && (
        <div className="flex items-center gap-3 text-sm text-gray-light py-2" role="status" aria-live="polite">
          <svg className="animate-spin h-4 w-4 text-gold" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
          </svg>
          Evaluating your answer…
        </div>
      )}

      {evalError && (
        <p className="text-red text-sm bg-red/10 border border-red/30 rounded-xl px-4 py-2.5">
          {evalError}
        </p>
      )}

      {/* Feedback Panel (after_each mode) */}
      {showFeedback && currentStatus && (
        <>
          <ConfidenceRating value={confidence} onChange={setConfidence} />
          <FeedbackPanel
            status={currentStatus}
            explanation={question.explanation}
            sourceExcerpt={question.sourceExcerpt}
            correctAnswer={question.correctAnswer}
            evaluation={evaluation}
            markedForReview={markedForReview}
            onToggleReview={handleToggleReview}
            onNext={handleNext}
            isLast={isLast}
          />
        </>
      )}

      {/* Submit button */}
      {!submitted && (
        <div className="flex items-center gap-3 pt-2">
          <Button
            variant="primary"
            size="lg"
            onClick={handleSubmit}
            disabled={!canSubmit() || evaluating}
            loading={evaluating}
            fullWidth
          >
            Submit Answer
          </Button>
        </div>
      )}

      {/* Next button for after_all mode */}
      {submitted && feedbackMode === 'after_all' && (
        <div className="flex justify-end gap-3 pt-2">
          <Button variant="ghost" size="sm" onClick={handleToggleReview} aria-pressed={markedForReview}>
            {markedForReview ? '📌 Marked for Review' : '📌 Mark for Review'}
          </Button>
          <Button variant="primary" size="md" onClick={handleNext}>
            {isLast ? 'See Results →' : 'Next →'}
          </Button>
        </div>
      )}
    </div>
  );
}
