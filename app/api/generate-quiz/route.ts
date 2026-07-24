import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getAnthropicClient, getModel, hasApiKey } from '@/lib/anthropic';
import { GenerateQuizRequestSchema, GeneratedQuizSchema } from '@/lib/validation';
import { checkRateLimit, QUIZ_RATE_LIMIT, getClientIp } from '@/lib/rate-limit';
import { DEMO_QUIZ } from '@/lib/demo-data';
import type { Difficulty, QuestionFormat } from '@/types/quiz';

const MAX_PAYLOAD_BYTES = 25_000;
const REQUEST_TIMEOUT_MS = 55_000;

function buildSystemPrompt(sourceMode: string): string {
  const noteConstraint =
    sourceMode === 'notes_only'
      ? 'You MUST use only information found in the provided study material. Do NOT add facts, definitions, or context from outside the provided notes. If you cannot create a question from the notes, skip it rather than inventing content.'
      : 'Primarily use the provided study material, but you may add a small amount of relevant background knowledge to enrich context. Do not contradict the notes.';

  return `You are an expert educational quiz generator for high school students.

RULES:
1. ${noteConstraint}
2. Create clear, age-appropriate questions for high school students.
3. Avoid trick questions, ambiguous phrasing, and questions with multiple valid answers.
4. Make wrong multiple-choice options plausible but clearly incorrect.
5. Cover different concepts across the notes — do not repeat the same concept.
6. Every question MUST include a sourceExcerpt that is an exact or near-exact quote from the notes.
7. Every question MUST include a concept label (e.g., "Mitochondria", "Photosynthesis").
8. Every question MUST include a clear explanation of the correct answer.
9. Do NOT generate questions containing unsafe, sexual, hateful, violent, or self-harm content.
10. If the study material primarily contains prohibited content, return an error message instead of questions.
11. Return ONLY valid JSON. No markdown, no preamble, no explanation outside the JSON.

OUTPUT FORMAT (strict JSON only):
{
  "quizTitle": "string",
  "sourceSummary": "string (max 200 chars)",
  "questions": [
    {
      "id": "q1",
      "type": "multiple_choice | true_false | fill_blank | short_answer",
      "concept": "string",
      "difficulty": "string",
      "question": "string",
      "options": ["string"] // only for multiple_choice, exactly 4 options
      "correctAnswer": "string",
      "acceptableAnswers": ["string"], // for fill_blank, include variations
      "explanation": "string",
      "sourceExcerpt": "string (quote from notes)",
      "answerCriteria": "string", // only for short_answer
      "requiredIdeas": ["string"], // only for short_answer
      "modelAnswer": "string" // only for short_answer
    }
  ]
}

For true_false questions: correctAnswer must be exactly "true" or "false" (lowercase string).
For multiple_choice: provide exactly 4 options in the options array.
For fill_blank: the question text should contain a blank indicated by ___ and acceptableAnswers must have at least 1 entry.
For short_answer: include answerCriteria, requiredIdeas (array of key ideas student should mention), and modelAnswer.`;
}

function buildUserPrompt(
  notes: string,
  questionCount: number,
  questionFormat: QuestionFormat,
  difficulty: Difficulty,
  missedConceptLabels?: string[],
  targetDifficulty?: Difficulty
): string {
  const difficultyMap: Record<Difficulty, string> = {
    basic_recall: 'Basic Recall — test straightforward memorization of facts and definitions',
    understanding: 'Understanding — test comprehension, relationships, and the "why" behind facts',
    application: 'Application — test the ability to apply knowledge to new or practical situations',
    challenge: 'Challenge — test synthesis, evaluation, and deeper analysis',
  };

  const formatMap: Record<QuestionFormat, string> = {
    multiple_choice: 'All questions must be multiple choice with exactly 4 options.',
    true_false: 'All questions must be true or false.',
    fill_blank: 'All questions must be fill-in-the-blank.',
    short_answer: 'All questions must be short answer requiring 2–4 sentence responses.',
    mixed: 'Mix the question types: aim for roughly 40% multiple choice, 20% true/false, 20% fill-in-the-blank, 20% short answer.',
  };

  const effectiveDifficulty = targetDifficulty ?? difficulty;

  let focusNote = '';
  if (missedConceptLabels && missedConceptLabels.length > 0) {
    focusNote = `\n\nPRIORITY: Focus especially on these concepts the student previously struggled with: ${missedConceptLabels.join(', ')}. Create new questions on these topics rather than repeating the exact same wording from before.`;
  }

  return `STUDY MATERIAL:
---
${notes}
---

QUIZ REQUIREMENTS:
- Number of questions: ${questionCount}
- Question format: ${formatMap[questionFormat]}
- Difficulty level: ${difficultyMap[effectiveDifficulty]}${focusNote}

Generate the quiz now. Return only the JSON object.`;
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  // ── Rate limiting ──────────────────────────────────────────────────────────
  const ip = getClientIp(request);
  const { allowed, remaining } = checkRateLimit(`quiz:${ip}`, QUIZ_RATE_LIMIT);
  if (!allowed) {
    return NextResponse.json(
      { error: 'Too many requests. Please wait a moment and try again.' },
      { status: 429, headers: { 'X-RateLimit-Remaining': '0' } }
    );
  }

  // ── Payload size check ─────────────────────────────────────────────────────
  const contentLength = request.headers.get('content-length');
  if (contentLength && parseInt(contentLength, 10) > MAX_PAYLOAD_BYTES) {
    return NextResponse.json({ error: 'Request payload too large.' }, { status: 413 });
  }

  // ── Parse and validate body ────────────────────────────────────────────────
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request format.' }, { status: 400 });
  }

  const parsed = GenerateQuizRequestSchema.safeParse(body);
  if (!parsed.success) {
    const firstError = parsed.error.errors[0];
    return NextResponse.json(
      { error: firstError?.message ?? 'Invalid request data.' },
      { status: 400 }
    );
  }

  const { notes, settings, isDemoMode, missedConceptLabels, targetDifficulty } = parsed.data;

  // ── Demo mode ──────────────────────────────────────────────────────────────
  if (isDemoMode || !hasApiKey()) {
    await new Promise((r) => setTimeout(r, 1500)); // Simulate latency
    return NextResponse.json({ quiz: DEMO_QUIZ, isDemo: true });
  }

  // ── Call Anthropic API with timeout ───────────────────────────────────────
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const anthropic = getAnthropicClient();
    const model = getModel();

    const message = await anthropic.messages.create(
      {
        model,
        max_tokens: 4096,
        system: buildSystemPrompt(settings.sourceMode),
        messages: [
          {
            role: 'user',
            content: buildUserPrompt(
              notes,
              settings.questionCount,
              settings.questionFormat,
              settings.difficulty,
              missedConceptLabels,
              targetDifficulty
            ),
          },
        ],
      },
      { signal: controller.signal }
    );

    clearTimeout(timeoutId);

    // ── Extract text content ───────────────────────────────────────────────
    const rawText = message.content
      .filter((block) => block.type === 'text')
      .map((block) => (block as { type: 'text'; text: string }).text)
      .join('');

    // ── Parse JSON ─────────────────────────────────────────────────────────
    let rawData: unknown;
    try {
      // Strip any accidental markdown code fences
      const cleaned = rawText.replace(/^```json\s*/i, '').replace(/```\s*$/i, '').trim();
      rawData = JSON.parse(cleaned);
    } catch {
      console.error('[generate-quiz] JSON parse failed');
      return NextResponse.json(
        { error: 'We could not generate your quiz right now. Your notes are still saved. Please wait a moment and try again.' },
        { status: 502 }
      );
    }

    // ── Validate with Zod ──────────────────────────────────────────────────
    const validated = GeneratedQuizSchema.safeParse(rawData);
    if (!validated.success) {
      console.error('[generate-quiz] Validation failed', validated.error.flatten());
      return NextResponse.json(
        { error: 'We could not generate your quiz right now. Your notes are still saved. Please wait a moment and try again.' },
        { status: 502 }
      );
    }

    return NextResponse.json(
      { quiz: validated.data },
      { headers: { 'X-RateLimit-Remaining': String(remaining) } }
    );
  } catch (err) {
    clearTimeout(timeoutId);

    if (err instanceof Error && err.name === 'AbortError') {
      return NextResponse.json(
        { error: 'The quiz generation took too long. Please try again with shorter notes.' },
        { status: 504 }
      );
    }

    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: 'Invalid request data.' }, { status: 400 });
    }

    // Check for Anthropic rate limit
    const message = err instanceof Error ? err.message : '';
    if (message.includes('rate_limit') || message.includes('429')) {
      return NextResponse.json(
        { error: 'Our AI service is busy right now. Please wait 30 seconds and try again.' },
        { status: 429 }
      );
    }

    console.error('[generate-quiz] Unexpected error:', message);
    return NextResponse.json(
      { error: 'We could not generate your quiz right now. Your notes are still saved. Please wait a moment and try again.' },
      { status: 500 }
    );
  }
}
