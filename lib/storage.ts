import { QuizSession, QuizResult, QuizSettings } from '@/types/quiz';

const KEYS = {
  CURRENT_SESSION: 'eq_current_session',
  DRAFT_NOTES: 'eq_draft_notes',
  DRAFT_SETTINGS: 'eq_draft_settings',
  RECENT_RESULTS: 'eq_recent_results',
} as const;

const MAX_RECENT_RESULTS = 5;

function isAvailable(): boolean {
  try {
    const test = '__eq_test__';
    localStorage.setItem(test, test);
    localStorage.removeItem(test);
    return true;
  } catch {
    return false;
  }
}

function safeGet<T>(key: string): T | null {
  if (!isAvailable()) return null;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

function safeSet(key: string, value: unknown): boolean {
  if (!isAvailable()) return false;
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    // Storage may be full
    return false;
  }
}

function safeRemove(key: string): void {
  if (!isAvailable()) return;
  try {
    localStorage.removeItem(key);
  } catch {
    // Ignore
  }
}

// ── Current Session ───────────────────────────────────────────────────────────

export function saveCurrentSession(session: QuizSession): boolean {
  return safeSet(KEYS.CURRENT_SESSION, session);
}

export function loadCurrentSession(): QuizSession | null {
  return safeGet<QuizSession>(KEYS.CURRENT_SESSION);
}

export function clearCurrentSession(): void {
  safeRemove(KEYS.CURRENT_SESSION);
}

// ── Draft Notes and Settings ──────────────────────────────────────────────────

export function saveDraftNotes(notes: string): void {
  safeSet(KEYS.DRAFT_NOTES, notes);
}

export function loadDraftNotes(): string {
  return safeGet<string>(KEYS.DRAFT_NOTES) ?? '';
}

export function saveDraftSettings(settings: QuizSettings): void {
  safeSet(KEYS.DRAFT_SETTINGS, settings);
}

export function loadDraftSettings(): QuizSettings | null {
  return safeGet<QuizSettings>(KEYS.DRAFT_SETTINGS);
}

// ── Recent Results ────────────────────────────────────────────────────────────

export function saveResult(result: QuizResult): void {
  const existing = loadRecentResults();
  const updated = [result, ...existing].slice(0, MAX_RECENT_RESULTS);
  safeSet(KEYS.RECENT_RESULTS, updated);
}

export function loadRecentResults(): QuizResult[] {
  return safeGet<QuizResult[]>(KEYS.RECENT_RESULTS) ?? [];
}

// ── Clear All ─────────────────────────────────────────────────────────────────

export function clearAllData(): void {
  Object.values(KEYS).forEach((key) => safeRemove(key));
}

export function storageAvailable(): boolean {
  return isAvailable();
}
