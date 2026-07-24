'use client';

import { useState, useId } from 'react';
import { Button } from './ui/Button';
import { Card } from './ui/Card';
import { ErrorMessage } from './ErrorMessage';
import { LoadingState } from './LoadingState';
import { QuizSettings, GeneratedQuiz } from '@/types/quiz';
import { DEMO_NOTES, DEMO_SETTINGS } from '@/lib/demo-data';
import { saveDraftNotes, saveDraftSettings, storageAvailable } from '@/lib/storage';

const MIN_CHARS = 200;
const MAX_CHARS = 20000;

const DEFAULT_SETTINGS: QuizSettings = {
  questionCount: 10,
  questionFormat: 'mixed',
  difficulty: 'understanding',
  quizMode: 'one_at_a_time',
  feedbackMode: 'after_each',
  sourceMode: 'notes_only',
};

interface QuizSetupProps {
  initialNotes?: string;
  initialSettings?: QuizSettings | null;
  isDemoMode: boolean;
  onQuizGenerated: (quiz: GeneratedQuiz, notes: string, settings: QuizSettings) => void;
}

export function QuizSetup({ initialNotes = '', initialSettings, isDemoMode, onQuizGenerated }: QuizSetupProps) {
  const [notes, setNotes] = useState(initialNotes);
  const [settings, setSettings] = useState<QuizSettings>(initialSettings ?? DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const formId = useId();

  const charCount = notes.length;
  const charCountColor =
    charCount < MIN_CHARS ? 'text-red' : charCount > MAX_CHARS * 0.9 ? 'text-gold' : 'text-gray-light';

  function handleNotesChange(value: string) {
    if (value.length <= MAX_CHARS) {
      setNotes(value);
      saveDraftNotes(value);
    }
  }

  function handleSettingChange<K extends keyof QuizSettings>(key: K, value: QuizSettings[K]) {
    const next = { ...settings, [key]: value };
    setSettings(next);
    saveDraftSettings(next);
  }

  function loadExampleNotes() {
    setNotes(DEMO_NOTES);
    setSettings(DEMO_SETTINGS);
    saveDraftNotes(DEMO_NOTES);
    saveDraftSettings(DEMO_SETTINGS);
  }

  async function handleGenerate() {
    setError(null);

    if (charCount < MIN_CHARS) {
      setError(`Please paste at least ${MIN_CHARS} characters of study material before generating a quiz.`);
      return;
    }
    if (charCount > MAX_CHARS) {
      setError(`Your notes exceed ${MAX_CHARS.toLocaleString()} characters. Please shorten them and try again.`);
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/generate-quiz', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ notes, settings, isDemoMode }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error ?? 'We could not generate your quiz right now. Please try again.');
        return;
      }

      onQuizGenerated(data.quiz, notes, settings);
    } catch {
      if (!navigator.onLine) {
        setError('You appear to be offline. Please check your internet connection and try again.');
      } else {
        setError('We could not generate your quiz right now. Your notes are still saved. Please wait a moment and try again.');
      }
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return (
      <div className="bg-navy-secondary rounded-2xl border border-white/8">
        <LoadingState />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {isDemoMode && (
        <div className="bg-gold/10 border border-gold/30 rounded-xl px-5 py-4 flex gap-3 items-start" role="status">
          <span className="text-gold text-lg shrink-0" aria-hidden="true">🎭</span>
          <div>
            <p className="text-gold font-semibold text-sm">Demo Mode Active</p>
            <p className="text-white/70 text-sm mt-0.5">
              No API key is configured. Click &ldquo;Load Example Notes&rdquo; below and generate a quiz to see the full experience.
            </p>
          </div>
        </div>
      )}

      {!storageAvailable() && (
        <div className="bg-white/5 border border-white/15 rounded-xl px-5 py-3 text-sm text-gray-light">
          Auto-save is unavailable in this browser mode. Your notes won&rsquo;t be saved between sessions.
        </div>
      )}

      {/* Notes Input */}
      <Card>
        <div className="space-y-4">
          <div className="flex items-start justify-between gap-4 flex-wrap">
            <div>
              <label htmlFor={`${formId}-notes`} className="text-white font-semibold text-base block">
                Paste Your Study Material
              </label>
              <p className="text-gray-light text-sm mt-1">
                Paste class notes, vocabulary, a study guide, or a chapter summary. The quiz will be created only from the information you provide.
              </p>
            </div>
            <Button variant="ghost" size="sm" onClick={loadExampleNotes} type="button">
              Load Example Notes
            </Button>
          </div>

          <div className="relative">
            <textarea
              id={`${formId}-notes`}
              value={notes}
              onChange={(e) => handleNotesChange(e.target.value)}
              placeholder="Paste your study material here… (minimum 200 characters)"
              rows={12}
              aria-describedby={`${formId}-charcount ${formId}-privacy`}
              className={[
                'w-full bg-navy/60 border rounded-xl px-4 py-3 text-white/90 text-sm leading-relaxed',
                'placeholder:text-white/30 focus:outline-none focus:ring-2 focus:ring-gold/50 resize-y',
                'transition-colors duration-150',
                charCount > 0 && charCount < MIN_CHARS ? 'border-red/40' : 'border-white/15 hover:border-white/30',
              ]
                .filter(Boolean)
                .join(' ')}
            />
          </div>

          <div className="flex items-center justify-between flex-wrap gap-2">
            <p id={`${formId}-privacy`} className="text-xs text-gray-light/70">
              ⚠ Do not paste private, sensitive, or personally identifying information.
            </p>
            <div className="flex items-center gap-3">
              <span id={`${formId}-charcount`} className={`text-xs font-mono ${charCountColor}`} aria-live="polite">
                {charCount.toLocaleString()} / {MAX_CHARS.toLocaleString()}
              </span>
              {notes.length > 0 && (
                <button
                  type="button"
                  onClick={() => handleNotesChange('')}
                  className="text-xs text-gray-light hover:text-white transition-colors"
                  aria-label="Clear notes"
                >
                  Clear
                </button>
              )}
            </div>
          </div>
        </div>
      </Card>

      {/* Settings */}
      <Card>
        <h2 className="text-white font-semibold text-base mb-5">Quiz Settings</h2>
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">

          {/* Question Count */}
          <fieldset>
            <legend className="text-sm font-medium text-gray-light mb-3">Number of Questions</legend>
            <div className="grid grid-cols-4 gap-2">
              {([5, 10, 15, 20] as const).map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => handleSettingChange('questionCount', n)}
                  aria-pressed={settings.questionCount === n}
                  className={[
                    'py-2 rounded-lg text-sm font-semibold border-2 transition-all min-h-[40px] cursor-pointer',
                    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-1 focus-visible:ring-offset-navy-secondary',
                    settings.questionCount === n
                      ? 'border-gold bg-gold/15 text-gold'
                      : 'border-white/15 text-gray-light hover:border-white/35 hover:text-white',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                >
                  {n}
                </button>
              ))}
            </div>
          </fieldset>

          {/* Question Format */}
          <fieldset>
            <legend className="text-sm font-medium text-gray-light mb-3">Question Format</legend>
            <div className="space-y-2">
              {(
                [
                  { value: 'mixed', label: 'Mixed (Recommended)' },
                  { value: 'multiple_choice', label: 'Multiple Choice' },
                  { value: 'true_false', label: 'True or False' },
                  { value: 'fill_blank', label: 'Fill in the Blank' },
                  { value: 'short_answer', label: 'Short Answer' },
                ] as const
              ).map(({ value, label }) => (
                <label key={value} className="flex items-center gap-2.5 cursor-pointer group">
                  <input
                    type="radio"
                    name={`${formId}-format`}
                    value={value}
                    checked={settings.questionFormat === value}
                    onChange={() => handleSettingChange('questionFormat', value)}
                    className="accent-gold w-4 h-4 cursor-pointer"
                  />
                  <span className="text-sm text-gray-light group-hover:text-white transition-colors">
                    {label}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          {/* Difficulty */}
          <fieldset>
            <legend className="text-sm font-medium text-gray-light mb-3">Difficulty</legend>
            <div className="space-y-2">
              {(
                [
                  { value: 'basic_recall', label: 'Basic Recall' },
                  { value: 'understanding', label: 'Understanding' },
                  { value: 'application', label: 'Application' },
                  { value: 'challenge', label: 'Challenge' },
                ] as const
              ).map(({ value, label }) => (
                <label key={value} className="flex items-center gap-2.5 cursor-pointer group">
                  <input
                    type="radio"
                    name={`${formId}-difficulty`}
                    value={value}
                    checked={settings.difficulty === value}
                    onChange={() => handleSettingChange('difficulty', value)}
                    className="accent-gold w-4 h-4 cursor-pointer"
                  />
                  <span className="text-sm text-gray-light group-hover:text-white transition-colors">
                    {label}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          {/* Quiz Mode */}
          <fieldset>
            <legend className="text-sm font-medium text-gray-light mb-3">Quiz Mode</legend>
            <div className="space-y-2">
              {(
                [
                  { value: 'one_at_a_time', label: 'One question at a time' },
                  { value: 'all_at_once', label: 'All questions at once' },
                ] as const
              ).map(({ value, label }) => (
                <label key={value} className="flex items-center gap-2.5 cursor-pointer group">
                  <input
                    type="radio"
                    name={`${formId}-quizmode`}
                    value={value}
                    checked={settings.quizMode === value}
                    onChange={() => handleSettingChange('quizMode', value)}
                    className="accent-gold w-4 h-4 cursor-pointer"
                  />
                  <span className="text-sm text-gray-light group-hover:text-white transition-colors">
                    {label}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          {/* Feedback Mode */}
          <fieldset>
            <legend className="text-sm font-medium text-gray-light mb-3">Feedback Mode</legend>
            <div className="space-y-2">
              {(
                [
                  { value: 'after_each', label: 'After every question' },
                  { value: 'after_all', label: 'After completing the quiz' },
                ] as const
              ).map(({ value, label }) => (
                <label key={value} className="flex items-center gap-2.5 cursor-pointer group">
                  <input
                    type="radio"
                    name={`${formId}-feedback`}
                    value={value}
                    checked={settings.feedbackMode === value}
                    onChange={() => handleSettingChange('feedbackMode', value)}
                    className="accent-gold w-4 h-4 cursor-pointer"
                  />
                  <span className="text-sm text-gray-light group-hover:text-white transition-colors">
                    {label}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          {/* Source Mode */}
          <fieldset>
            <legend className="text-sm font-medium text-gray-light mb-3">Source Mode</legend>
            <div className="space-y-2">
              <label className="flex items-start gap-2.5 cursor-pointer group">
                <input
                  type="radio"
                  name={`${formId}-source`}
                  value="notes_only"
                  checked={settings.sourceMode === 'notes_only'}
                  onChange={() => handleSettingChange('sourceMode', 'notes_only')}
                  className="accent-gold w-4 h-4 mt-0.5 cursor-pointer"
                />
                <span className="text-sm text-gray-light group-hover:text-white transition-colors">
                  <strong className="text-white block">Use only my notes</strong>
                  <span className="text-xs text-gray-light">Recommended — questions come entirely from your notes.</span>
                </span>
              </label>
              <label className="flex items-start gap-2.5 cursor-pointer group">
                <input
                  type="radio"
                  name={`${formId}-source`}
                  value="notes_plus"
                  checked={settings.sourceMode === 'notes_plus'}
                  onChange={() => handleSettingChange('sourceMode', 'notes_plus')}
                  className="accent-gold w-4 h-4 mt-0.5 cursor-pointer"
                />
                <span className="text-sm text-gray-light group-hover:text-white transition-colors">
                  <strong className="text-white block">My notes + background knowledge</strong>
                  <span className="text-xs text-gray-light">Adds limited related context from the AI.</span>
                </span>
              </label>
            </div>
          </fieldset>

        </div>
      </Card>

      {/* Error */}
      {error && (
        <ErrorMessage
          message={error}
          onDismiss={() => setError(null)}
        />
      )}

      {/* Generate Button */}
      <div className="flex flex-col items-center gap-4">
        <Button
          variant="primary"
          size="lg"
          fullWidth
          onClick={handleGenerate}
          disabled={loading}
          aria-label="Generate my quiz"
        >
          ✨ Generate My Quiz
        </Button>

        {charCount > 0 && charCount < MIN_CHARS && (
          <p className="text-red text-sm" role="status" aria-live="polite">
            {MIN_CHARS - charCount} more characters needed
          </p>
        )}
      </div>
    </div>
  );
}
