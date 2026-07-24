'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { QuizSetup } from '@/components/QuizSetup';
import { QuizQuestion } from '@/components/QuizQuestion';
import { QuizResults } from '@/components/QuizResults';
import { ProgressBar } from '@/components/ProgressBar';
import { Timer } from '@/components/Timer';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import {
  AppScreen, GeneratedQuiz, QuizSettings, QuizSession, QuizResult,
  StudentAnswer, ConceptBreakdown, ConfidenceBreakdown, Difficulty,
} from '@/types/quiz';
import {
  saveCurrentSession, loadCurrentSession, clearCurrentSession,
  loadDraftNotes, loadDraftSettings, saveResult, clearAllData, storageAvailable,
} from '@/lib/storage';
import { hasApiKey } from '@/lib/anthropic';

function buildResult(session: QuizSession): QuizResult {
  const { quiz, answers, startTime, endTime, settings } = session;

  let correct = 0;
  let partiallyCorrect = 0;
  let incorrect = 0;
  const confidenceBreakdown: ConfidenceBreakdown = { knewIt: 0, somewhatSure: 0, guessed: 0, needReview: 0 };
  const conceptMap = new Map<string, { total: number; correct: number; partial: number; incorrect: number }>();

  for (const q of quiz.questions) {
    const answer = answers.find((a) => a.questionId === q.id);
    const status = answer?.status ?? 'incorrect';

    if (status === 'correct') correct++;
    else if (status === 'partially_correct') partiallyCorrect++;
    else incorrect++;

    const conf = answer?.confidence;
    if (conf === 'knew_it') confidenceBreakdown.knewIt++;
    else if (conf === 'somewhat_sure') confidenceBreakdown.somewhatSure++;
    else if (conf === 'guessed') confidenceBreakdown.guessed++;
    else if (conf === 'need_review') confidenceBreakdown.needReview++;

    const concept = q.concept;
    const existing = conceptMap.get(concept) ?? { total: 0, correct: 0, partial: 0, incorrect: 0 };
    existing.total++;
    if (status === 'correct') existing.correct++;
    else if (status === 'partially_correct') existing.partial++;
    else existing.incorrect++;
    conceptMap.set(concept, existing);
  }

  const total = quiz.questions.length;
  const score = correct + partiallyCorrect * 0.5;
  const percentage = Math.round((score / total) * 100);

  const conceptBreakdown: ConceptBreakdown[] = Array.from(conceptMap.entries()).map(([concept, data]) => ({
    concept,
    total: data.total,
    correct: data.correct,
    partiallyCorrect: data.partial,
    incorrect: data.incorrect,
  }));

  return {
    sessionId: session.id,
    quizTitle: quiz.quizTitle,
    totalQuestions: total,
    correct,
    partiallyCorrect,
    incorrect,
    score,
    percentage,
    timeSpent: (endTime ?? Date.now()) - startTime,
    answers,
    questions: quiz.questions,
    completedAt: endTime ?? Date.now(),
    confidenceBreakdown,
    conceptBreakdown,
    notes: session.notes,
    settings,
  };
}

function isDemoMode(): boolean {
  if (typeof window === 'undefined') return false;
  // Demo if no API key is available (server returns a flag or we detect via env)
  return false; // server decides; we use the isDemo flag from the response
}

export default function HomePage() {
  const [screen, setScreen] = useState<AppScreen>('setup');
  const [session, setSession] = useState<QuizSession | null>(null);
  const [result, setResult] = useState<QuizResult | null>(null);
  const [draftNotes, setDraftNotes] = useState('');
  const [draftSettings, setDraftSettings] = useState<QuizSettings | null>(null);
  const [isDemo, setIsDemo] = useState(false);
  const [resumePrompt, setResumePrompt] = useState(false);
  const savedSessionRef = useRef<QuizSession | null>(null);

  // Load draft notes and check for incomplete session on mount
  useEffect(() => {
    const notes = loadDraftNotes();
    const settings = loadDraftSettings();
    if (notes) setDraftNotes(notes);
    if (settings) setDraftSettings(settings);

    const existing = loadCurrentSession();
    if (existing && !existing.completed) {
      savedSessionRef.current = existing;
      setResumePrompt(true);
    }
  }, []);

  // Persist session changes
  useEffect(() => {
    if (session) saveCurrentSession(session);
  }, [session]);

  function handleQuizGenerated(quiz: GeneratedQuiz, notes: string, settings: QuizSettings, isD = false) {
    const newSession: QuizSession = {
      id: `session_${Date.now()}`,
      quiz,
      settings,
      notes,
      answers: [],
      startTime: Date.now(),
      currentQuestionIndex: 0,
      completed: false,
    };
    setSession(newSession);
    setIsDemo(isD);
    setScreen('quiz');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // Wrapper to receive the isDemo flag from the API response
  async function handleQuizGeneratedFromSetup(quiz: GeneratedQuiz, notes: string, settings: QuizSettings) {
    handleQuizGenerated(quiz, notes, settings, false);
  }

  function handleAnswer(answer: StudentAnswer) {
    if (!session) return;
    const existing = session.answers.findIndex((a) => a.questionId === answer.questionId);
    const updatedAnswers =
      existing >= 0
        ? session.answers.map((a, i) => (i === existing ? answer : a))
        : [...session.answers, answer];

    setSession({ ...session, answers: updatedAnswers });
  }

  function handleNext() {
    if (!session) return;
    const nextIndex = session.currentQuestionIndex + 1;

    if (nextIndex >= session.quiz.questions.length) {
      // Quiz complete
      const completed = { ...session, currentQuestionIndex: nextIndex - 1, endTime: Date.now(), completed: true };
      setSession(completed);
      const r = buildResult(completed);
      setResult(r);
      saveResult(r);
      clearCurrentSession();
      setScreen('results');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      setSession({ ...session, currentQuestionIndex: nextIndex });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  function handleExitQuiz() {
    if (session) {
      saveCurrentSession({ ...session, completed: false });
    }
    setScreen('setup');
  }

  function handleResumeSession() {
    const s = savedSessionRef.current;
    if (!s) return;
    setSession(s);
    setIsDemo(false);
    setScreen('quiz');
    setResumePrompt(false);
  }

  function handleDiscardSession() {
    clearCurrentSession();
    savedSessionRef.current = null;
    setResumePrompt(false);
  }

  // Results actions
  function handleRetryMissed() {
    if (!result) return;
    const missedConcepts = result.conceptBreakdown
      .filter((c) => c.incorrect > 0 || c.partiallyCorrect > 0)
      .map((c) => c.concept);

    const newSettings: QuizSettings = {
      ...result.settings,
      questionCount: Math.min(10, missedConcepts.length * 2 || 5) as 5 | 10 | 15 | 20,
    };

    triggerRetryQuiz(result.notes, newSettings, missedConcepts, undefined);
  }

  function handleHarderQuiz() {
    if (!result) return;
    const difficultyMap: Record<Difficulty, Difficulty> = {
      basic_recall: 'understanding',
      understanding: 'application',
      application: 'challenge',
      challenge: 'challenge',
    };
    const next = difficultyMap[result.settings.difficulty];
    triggerRetryQuiz(result.notes, result.settings, undefined, next);
  }

  function handleEasierQuiz() {
    if (!result) return;
    const difficultyMap: Record<Difficulty, Difficulty> = {
      basic_recall: 'basic_recall',
      understanding: 'basic_recall',
      application: 'understanding',
      challenge: 'application',
    };
    const next = difficultyMap[result.settings.difficulty];
    triggerRetryQuiz(result.notes, result.settings, undefined, next);
  }

  async function triggerRetryQuiz(
    notes: string,
    settings: QuizSettings,
    missedConceptLabels?: string[],
    targetDifficulty?: Difficulty
  ) {
    setScreen('setup');
    // Brief delay for UX, then auto-generate
    setTimeout(async () => {
      try {
        const res = await fetch('/api/generate-quiz', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ notes, settings, missedConceptLabels, targetDifficulty }),
        });
        const data = await res.json();
        if (res.ok) {
          handleQuizGenerated(data.quiz, notes, settings, data.isDemo ?? false);
        }
      } catch {
        // Fall through to setup screen — user can retry manually
      }
    }, 100);
  }

  function handleNewQuiz() {
    setScreen('setup');
    setSession(null);
    setResult(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleClearData() {
    if (confirm('Delete all saved quiz data from this browser? This cannot be undone.')) {
      clearAllData();
      setSession(null);
      setResult(null);
      setDraftNotes('');
      setDraftSettings(null);
      setResumePrompt(false);
      savedSessionRef.current = null;
    }
  }

  const currentQ = session ? session.quiz.questions[session.currentQuestionIndex] : null;
  const answeredCount = session?.answers.filter(
    (a) => a.status !== undefined
  ).length ?? 0;

  return (
    <div className="min-h-screen bg-navy">
      {/* Header */}
      <header className="border-b border-white/8 bg-navy/95 backdrop-blur-sm sticky top-0 z-40 print:hidden">
        <div className="max-w-2xl mx-auto px-4 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-white font-black text-base sm:text-lg tracking-tight leading-none">
              EQUILIBRIO <span className="text-gold">LEADERSHIP</span>
            </h1>
            <p className="text-gray-light text-xs mt-0.5 font-medium tracking-wide">AI QUIZ GENERATOR</p>
          </div>
          <div className="flex items-center gap-3">
            {isDemo && (
              <span className="bg-gold/15 text-gold text-xs font-bold px-2.5 py-1 rounded-full border border-gold/30">
                DEMO
              </span>
            )}
            {screen === 'quiz' && session && (
              <Button variant="ghost" size="sm" onClick={handleExitQuiz}>
                Save & Exit
              </Button>
            )}
          </div>
        </div>
      </header>

      {/* Main content */}
      <main className="max-w-2xl mx-auto px-4 py-8 pb-16">

        {/* Hero (setup screen only) */}
        {screen === 'setup' && (
          <div className="text-center mb-8">
            <h2 className="text-3xl sm:text-4xl font-black text-white leading-tight mb-2">
              Turn Your Notes Into<br />
              <span className="text-gold">Active Practice.</span>
            </h2>
            <p className="text-gray-light text-sm sm:text-base max-w-sm mx-auto">
              Paste your study material below and we&rsquo;ll generate a personalized quiz — using only your notes.
            </p>
          </div>
        )}

        {/* Resume prompt */}
        {resumePrompt && screen === 'setup' && (
          <Card className="mb-6 border-gold/30 bg-gold/5">
            <div className="flex items-start gap-3">
              <span className="text-2xl" aria-hidden="true">📂</span>
              <div className="flex-1">
                <p className="text-white font-semibold">You have an unfinished quiz</p>
                <p className="text-gray-light text-sm mt-0.5">
                  Question {(savedSessionRef.current?.currentQuestionIndex ?? 0) + 1} of{' '}
                  {savedSessionRef.current?.quiz.questions.length} —{' '}
                  {savedSessionRef.current?.quiz.quizTitle}
                </p>
                <div className="flex gap-3 mt-3">
                  <Button variant="primary" size="sm" onClick={handleResumeSession}>
                    Resume Quiz
                  </Button>
                  <Button variant="ghost" size="sm" onClick={handleDiscardSession}>
                    Start Fresh
                  </Button>
                </div>
              </div>
            </div>
          </Card>
        )}

        {/* Setup Screen */}
        {screen === 'setup' && (
          <QuizSetup
            initialNotes={draftNotes}
            initialSettings={draftSettings}
            isDemoMode={false}
            onQuizGenerated={handleQuizGeneratedFromSetup}
          />
        )}

        {/* Quiz Screen */}
        {screen === 'quiz' && session && currentQ && (
          <div className="space-y-5">
            {/* Quiz header */}
            <div className="space-y-3">
              <div className="flex items-center justify-between flex-wrap gap-3">
                <h2 className="text-white font-bold text-lg leading-tight pr-4">
                  {session.quiz.quizTitle}
                </h2>
                <Timer startTime={session.startTime} />
              </div>
              <ProgressBar
                current={answeredCount}
                total={session.quiz.questions.length}
                label="Questions answered"
              />
            </div>

            {/* Question card */}
            <Card>
              <QuizQuestion
                question={currentQ}
                questionNumber={session.currentQuestionIndex + 1}
                totalQuestions={session.quiz.questions.length}
                feedbackMode={session.settings.feedbackMode}
                existingAnswer={session.answers.find((a) => a.questionId === currentQ.id)}
                onAnswer={handleAnswer}
                onNext={handleNext}
                isLast={session.currentQuestionIndex === session.quiz.questions.length - 1}
              />
            </Card>

            {/* Encouraging micro-copy */}
            <p className="text-center text-gray-light/60 text-xs">
              {session.currentQuestionIndex === 0
                ? 'A wrong answer shows you exactly what to study next.'
                : `${session.quiz.questions.length - session.currentQuestionIndex - 1} question${session.quiz.questions.length - session.currentQuestionIndex - 1 !== 1 ? 's' : ''} remaining.`}
            </p>
          </div>
        )}

        {/* Results Screen */}
        {screen === 'results' && result && (
          <QuizResults
            result={result}
            isDemoMode={isDemo}
            onRetryMissed={handleRetryMissed}
            onNewQuiz={handleNewQuiz}
            onHarderQuiz={handleHarderQuiz}
            onEasierQuiz={handleEasierQuiz}
            onReturnToSetup={() => setScreen('setup')}
          />
        )}

        {/* Footer */}
        {screen === 'setup' && (
          <div className="mt-12 pt-8 border-t border-white/8 flex flex-col items-center gap-3 text-center">
            <p className="text-gold font-black text-sm tracking-widest">BALANCE. LEAD. IMPACT.</p>
            <p className="text-gray-light/50 text-xs max-w-sm leading-relaxed">
              Equilibrio Leadership &bull; AI Quiz Generator &bull; Practice makes memory stronger.
            </p>
            {storageAvailable() && (
              <button
                type="button"
                onClick={handleClearData}
                className="text-xs text-gray-light/40 hover:text-gray-light transition-colors underline underline-offset-2 mt-2"
              >
                Delete My Saved Quiz Data
              </button>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
