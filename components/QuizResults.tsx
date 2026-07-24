'use client';

import { useCallback } from 'react';
import { QuizResult, Difficulty } from '@/types/quiz';
import { Button } from './ui/Button';
import { Card } from './ui/Card';

interface QuizResultsProps {
  result: QuizResult;
  isDemoMode: boolean;
  onRetryMissed: () => void;
  onNewQuiz: () => void;
  onHarderQuiz: () => void;
  onEasierQuiz: () => void;
  onReturnToSetup: () => void;
}

function formatTime(ms: number): string {
  const s = Math.floor(ms / 1000);
  const m = Math.floor(s / 60);
  const rem = s % 60;
  if (m === 0) return `${rem}s`;
  return `${m}m ${rem}s`;
}

function scoreColor(pct: number): string {
  if (pct >= 80) return 'text-green';
  if (pct >= 60) return 'text-gold';
  return 'text-red';
}

function scoreLabel(pct: number): string {
  if (pct >= 90) return 'Excellent!';
  if (pct >= 80) return 'Great Work!';
  if (pct >= 70) return 'Good Job!';
  if (pct >= 60) return 'Keep Going!';
  return 'Keep Practicing!';
}

function AnswerStatusBadge({ status }: { status: string }) {
  const config = {
    correct: 'bg-green/15 text-green border-green/30',
    partially_correct: 'bg-gold/15 text-gold border-gold/30',
    incorrect: 'bg-red/15 text-red border-red/30',
  }[status] ?? 'bg-white/10 text-white/60 border-white/20';

  const label = {
    correct: '✓ Correct',
    partially_correct: '◑ Partial',
    incorrect: '✗ Incorrect',
  }[status] ?? status;

  return (
    <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border ${config}`}>
      {label}
    </span>
  );
}

export function QuizResults({
  result,
  isDemoMode,
  onRetryMissed,
  onNewQuiz,
  onHarderQuiz,
  onEasierQuiz,
  onReturnToSetup,
}: QuizResultsProps) {
  const { percentage, correct, partiallyCorrect, incorrect, totalQuestions, timeSpent, conceptBreakdown, confidenceBreakdown, answers, questions } = result;

  const missedCount = incorrect + partiallyCorrect;
  const markedCount = answers.filter((a) => a.markedForReview).length;

  const handlePrint = useCallback(() => {
    window.print();
  }, []);

  const handleCopyRecommendations = useCallback(async () => {
    const weakConcepts = conceptBreakdown
      .filter((c) => c.incorrect > 0 || c.partiallyCorrect > 0)
      .map((c) => `• ${c.concept}`);

    const text = [
      `Quiz: ${result.quizTitle}`,
      `Score: ${correct}/${totalQuestions} (${percentage}%)`,
      `Time: ${formatTime(timeSpent)}`,
      '',
      'Areas to Review:',
      ...(weakConcepts.length > 0 ? weakConcepts : ['• Great work — no weak areas detected!']),
      '',
      'Practice makes memory stronger. A wrong answer shows you what to study next.',
    ].join('\n');

    try {
      await navigator.clipboard.writeText(text);
      alert('Study recommendations copied to clipboard!');
    } catch {
      alert('Could not copy to clipboard. Please copy manually.');
    }
  }, [result, correct, totalQuestions, percentage, timeSpent, conceptBreakdown]);

  const handleSavePDF = useCallback(() => {
    window.print();
  }, []);

  const strongConcepts = conceptBreakdown.filter(
    (c) => c.total > 0 && c.correct / c.total >= 0.75
  );
  const weakConcepts = conceptBreakdown.filter(
    (c) => c.total > 0 && c.correct / c.total < 0.75
  );

  return (
    <div className="space-y-6 print:space-y-4">
      {/* Score Header */}
      <Card glow className="text-center space-y-4 print:shadow-none print:border-gray-300">
        <div>
          <p className="text-gray-light text-sm font-medium mb-1">Quiz Complete</p>
          <h2 className="text-white text-2xl font-bold">{result.quizTitle}</h2>
        </div>

        <div className={`text-7xl font-black ${scoreColor(percentage)}`} aria-label={`${percentage} percent`}>
          {percentage}%
        </div>
        <p className={`text-xl font-bold ${scoreColor(percentage)}`}>{scoreLabel(percentage)}</p>

        {isDemoMode && (
          <p className="text-gold/80 text-sm bg-gold/10 rounded-lg px-4 py-2">
            🎭 Demo Mode — Connect an API key to quiz from your own notes.
          </p>
        )}

        {/* Stat Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
          {[
            { label: 'Correct', value: correct, color: 'text-green' },
            { label: 'Partial', value: partiallyCorrect, color: 'text-gold' },
            { label: 'Incorrect', value: incorrect, color: 'text-red' },
            { label: 'Time', value: formatTime(timeSpent), color: 'text-white' },
          ].map(({ label, value, color }) => (
            <div key={label} className="bg-navy/50 rounded-xl p-3">
              <div className={`text-2xl font-bold ${color}`}>{value}</div>
              <div className="text-xs text-gray-light mt-0.5">{label}</div>
            </div>
          ))}
        </div>

        {/* Confidence Breakdown */}
        <div className="border-t border-white/10 pt-4 grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
          {[
            { label: 'Knew It', value: confidenceBreakdown.knewIt, emoji: '💪' },
            { label: 'Somewhat Sure', value: confidenceBreakdown.somewhatSure, emoji: '🤔' },
            { label: 'Guessed', value: confidenceBreakdown.guessed, emoji: '🎲' },
            { label: 'Need Review', value: confidenceBreakdown.needReview, emoji: '📖' },
          ].map(({ label, value, emoji }) => (
            <div key={label}>
              <div className="text-lg">{emoji}</div>
              <div className="text-lg font-bold text-white">{value}</div>
              <div className="text-xs text-gray-light">{label}</div>
            </div>
          ))}
        </div>

        {markedCount > 0 && (
          <p className="text-sm text-gold/80 bg-gold/8 rounded-lg px-4 py-2">
            📌 {markedCount} question{markedCount !== 1 ? 's' : ''} marked for review
          </p>
        )}
      </Card>

      {/* Concept Breakdown */}
      {conceptBreakdown.length > 0 && (
        <Card className="print:break-inside-avoid">
          <h3 className="text-white font-semibold text-base mb-4">Concept Breakdown</h3>
          <div className="grid gap-3 sm:grid-cols-2">
            {conceptBreakdown.map((concept) => {
              const pct = Math.round((concept.correct / concept.total) * 100);
              const isStrong = pct >= 75;
              return (
                <div
                  key={concept.concept}
                  className="bg-navy/50 rounded-xl p-3 flex items-center justify-between gap-3"
                >
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-white truncate">{concept.concept}</p>
                    <div className="mt-1.5 h-1.5 bg-white/10 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${isStrong ? 'bg-green' : pct >= 50 ? 'bg-gold' : 'bg-red'}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                  <span className={`text-sm font-bold shrink-0 ${isStrong ? 'text-green' : pct >= 50 ? 'text-gold' : 'text-red'}`}>
                    {pct}%
                  </span>
                </div>
              );
            })}
          </div>

          {(strongConcepts.length > 0 || weakConcepts.length > 0) && (
            <div className="mt-4 grid gap-4 sm:grid-cols-2 border-t border-white/10 pt-4">
              {strongConcepts.length > 0 && (
                <div>
                  <p className="text-xs font-bold text-green mb-2 uppercase tracking-wide">Strongest Areas</p>
                  <ul className="space-y-1">
                    {strongConcepts.map((c) => (
                      <li key={c.concept} className="text-sm text-white/70 flex gap-2">
                        <span className="text-green">✓</span>{c.concept}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {weakConcepts.length > 0 && (
                <div>
                  <p className="text-xs font-bold text-gold mb-2 uppercase tracking-wide">Needs More Practice</p>
                  <ul className="space-y-1">
                    {weakConcepts.map((c) => (
                      <li key={c.concept} className="text-sm text-white/70 flex gap-2">
                        <span className="text-gold">→</span>{c.concept}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </Card>
      )}

      {/* Action Buttons */}
      <div className="grid gap-3 sm:grid-cols-2 print:hidden">
        {missedCount > 0 && (
          <Button variant="primary" size="md" fullWidth onClick={onRetryMissed}>
            🔄 Retry Missed Questions ({missedCount})
          </Button>
        )}
        <Button variant="primary" size="md" fullWidth onClick={() => {/* handled in parent */onNewQuiz()}}>
          ✨ Create a New Quiz
        </Button>
        <Button variant="secondary" size="md" fullWidth onClick={onHarderQuiz}>
          📈 Generate a Harder Quiz
        </Button>
        <Button variant="secondary" size="md" fullWidth onClick={onEasierQuiz}>
          📉 Generate an Easier Quiz
        </Button>
        {missedCount > 0 && (
          <Button variant="secondary" size="md" fullWidth onClick={onRetryMissed}>
            ⚡ 5-Question Review Quiz
          </Button>
        )}
        <Button variant="ghost" size="md" fullWidth onClick={handleCopyRecommendations}>
          📋 Copy Study Recommendations
        </Button>
        <Button variant="ghost" size="md" fullWidth onClick={handleSavePDF}>
          📄 Print / Save as PDF
        </Button>
        <Button variant="ghost" size="md" fullWidth onClick={onReturnToSetup}>
          ← Return to Study Material
        </Button>
      </div>

      {/* Encouraging message */}
      <p className="text-center text-gray-light text-sm italic px-4 print:hidden">
        Practice makes memory stronger. A wrong answer shows you what to study next.
      </p>

      {/* Full Review */}
      <div className="space-y-4 print:block">
        <h3 className="text-white font-semibold text-base print:text-black">Full Question Review</h3>
        {questions.map((q, i) => {
          const answer = answers.find((a) => a.questionId === q.id);
          const status = answer?.status ?? 'incorrect';
          return (
            <Card key={q.id} className="space-y-3 print:break-inside-avoid print:border-gray-300 print:bg-white">
              <div className="flex items-start justify-between gap-3 flex-wrap">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-gray-light text-xs font-mono print:text-gray-600">Q{i + 1}</span>
                  <span className="bg-gold/15 text-gold text-xs font-semibold px-2 py-0.5 rounded-full print:bg-yellow-100 print:text-yellow-800">
                    {q.concept}
                  </span>
                  <AnswerStatusBadge status={status} />
                  {answer?.markedForReview && (
                    <span className="text-xs text-gold bg-gold/10 px-2 py-0.5 rounded-full border border-gold/30">
                      📌 Marked
                    </span>
                  )}
                </div>
                {answer?.confidence && (
                  <span className="text-xs text-gray-light capitalize">
                    {{
                      knew_it: '💪 Knew it',
                      somewhat_sure: '🤔 Somewhat sure',
                      guessed: '🎲 Guessed',
                      need_review: '📖 Needs review',
                    }[answer.confidence]}
                  </span>
                )}
              </div>

              <p className="text-white text-sm font-medium print:text-black">{q.question}</p>

              <div className="grid gap-2 text-sm sm:grid-cols-2">
                <div>
                  <p className="text-xs text-gray-light mb-1 print:text-gray-600">Your answer:</p>
                  <p className={`${status === 'correct' ? 'text-green' : status === 'partially_correct' ? 'text-gold' : 'text-red'} print:text-black`}>
                    {answer?.answer || <em className="text-gray-light">No answer</em>}
                  </p>
                </div>
                {status !== 'correct' && (
                  <div>
                    <p className="text-xs text-gray-light mb-1 print:text-gray-600">Correct answer:</p>
                    <p className="text-green print:text-black">{q.correctAnswer}</p>
                  </div>
                )}
              </div>

              {answer?.evaluation && (
                <p className="text-sm text-white/75 bg-white/5 rounded-lg px-3 py-2 print:bg-gray-50 print:text-black">
                  {answer.evaluation.feedback}
                </p>
              )}

              <p className="text-sm text-white/70 print:text-black">{q.explanation}</p>

              <details className="group">
                <summary className="text-xs text-gold/70 hover:text-gold cursor-pointer list-none flex items-center gap-1.5 select-none print:hidden">
                  <span className="group-open:rotate-90 transition-transform inline-block">▶</span>
                  Source excerpt
                </summary>
                <blockquote className="mt-2 border-l-2 border-gold/30 pl-3 text-xs text-white/50 italic print:block print:text-black">
                  {q.sourceExcerpt}
                </blockquote>
              </details>
            </Card>
          );
        })}
      </div>

      {/* Disclaimer */}
      <p className="text-xs text-gray-light/60 text-center px-4 leading-relaxed print:text-gray-600">
        This tool creates practice questions from the material provided. Students should compare results with their teacher&rsquo;s instructions and official course materials. Generated answers are not guaranteed to be correct.
      </p>
    </div>
  );
}
