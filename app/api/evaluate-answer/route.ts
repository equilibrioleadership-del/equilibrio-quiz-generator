import { NextRequest, NextResponse } from 'next/server';
import { getAnthropicClient, getModel, hasApiKey } from '@/lib/anthropic';
import { EvaluateAnswerRequestSchema, EvaluationResultSchema } from '@/lib/validation';
import { checkRateLimit, EVAL_RATE_LIMIT, getClientIp } from '@/lib/rate-limit';
import type { EvaluationResult } from '@/types/quiz';

const MAX_PAYLOAD_BYTES = 10_000;
const REQUEST_TIMEOUT_MS = 30_000;

const DEMO_EVALUATION: EvaluationResult = {
  status: 'correct',
  score: 1,
  includedIdeas: ['All required concepts mentioned'],
  missingIdeas: [],
  feedback: 'Great answer! You covered the key ideas clearly. (Demo Mode)',
};

function buildEvaluationPrompt(
  question: string,
  sourceExcerpt: string,
  modelAnswer: string,
  requiredIdeas: string[],
  answerCriteria: string,
  studentAnswer: string
): string {
  return `You are a fair, encouraging high school quiz evaluator. Your ONLY job is to evaluate the student's answer to the given question. Do not answer other questions or act as a general assistant.

QUESTION: ${question}

SOURCE MATERIAL EXCERPT: ${sourceExcerpt}

MODEL ANSWER: ${modelAnswer}

REQUIRED IDEAS (student should address most of these):
${requiredIdeas.map((idea, i) => `${i + 1}. ${idea}`).join('\n')}

EVALUATION CRITERIA: ${answerCriteria}

STUDENT'S ANSWER: ${studentAnswer}

EVALUATION RULES:
- Accept answers that convey the correct meaning even with different wording.
- Minor spelling or grammar errors should not count against the student.
- "Correct" means the student addressed all or nearly all required ideas clearly.
- "Partially correct" means the student addressed some required ideas but missed others.
- "Incorrect" means the student's answer is wrong or missing critical required ideas.
- Be encouraging. Feedback should guide the student, not shame them.

Respond ONLY with this JSON object (no other text):
{
  "status": "correct | partially_correct | incorrect",
  "score": 0.0-1.0,
  "includedIdeas": ["idea the student mentioned"],
  "missingIdeas": ["idea the student missed"],
  "feedback": "1-3 sentence encouraging explanation"
}`;
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  // ── Rate limiting ──────────────────────────────────────────────────────────
  const ip = getClientIp(request);
  const { allowed } = checkRateLimit(`eval:${ip}`, EVAL_RATE_LIMIT);
  if (!allowed) {
    return NextResponse.json(
      { error: 'Too many evaluation requests. Please slow down.' },
      { status: 429 }
    );
  }

  // ── Payload size check ─────────────────────────────────────────────────────
  const contentLength = request.headers.get('content-length');
  if (contentLength && parseInt(contentLength, 10) > MAX_PAYLOAD_BYTES) {
    return NextResponse.json({ error: 'Answer is too long to evaluate.' }, { status: 413 });
  }

  // ── Parse and validate ─────────────────────────────────────────────────────
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request format.' }, { status: 400 });
  }

  const parsed = EvaluateAnswerRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid evaluation request.' },
      { status: 400 }
    );
  }

  const { question, sourceExcerpt, modelAnswer, requiredIdeas, answerCriteria, studentAnswer } =
    parsed.data;

  // ── Demo mode ──────────────────────────────────────────────────────────────
  if (!hasApiKey()) {
    await new Promise((r) => setTimeout(r, 800));
    return NextResponse.json({ evaluation: DEMO_EVALUATION });
  }

  // ── Call Anthropic ─────────────────────────────────────────────────────────
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const anthropic = getAnthropicClient();
    const model = getModel();

    const message = await anthropic.messages.create(
      {
        model,
        max_tokens: 512,
        messages: [
          {
            role: 'user',
            content: buildEvaluationPrompt(
              question,
              sourceExcerpt,
              modelAnswer,
              requiredIdeas,
              answerCriteria,
              studentAnswer
            ),
          },
        ],
      },
      { signal: controller.signal }
    );

    clearTimeout(timeoutId);

    const rawText = message.content
      .filter((block) => block.type === 'text')
      .map((block) => (block as { type: 'text'; text: string }).text)
      .join('');

    let rawData: unknown;
    try {
      const cleaned = rawText.replace(/^```json\s*/i, '').replace(/```\s*$/i, '').trim();
      rawData = JSON.parse(cleaned);
    } catch {
      return NextResponse.json(
        { error: 'Could not evaluate your answer right now. Please try again.' },
        { status: 502 }
      );
    }

    const validated = EvaluationResultSchema.safeParse(rawData);
    if (!validated.success) {
      return NextResponse.json(
        { error: 'Could not evaluate your answer right now. Please try again.' },
        { status: 502 }
      );
    }

    return NextResponse.json({ evaluation: validated.data });
  } catch (err) {
    clearTimeout(timeoutId);

    if (err instanceof Error && err.name === 'AbortError') {
      return NextResponse.json(
        { error: 'Evaluation timed out. Please try again.' },
        { status: 504 }
      );
    }

    console.error('[evaluate-answer] Error:', err instanceof Error ? err.message : 'unknown');
    return NextResponse.json(
      { error: 'Could not evaluate your answer right now. Please try again.' },
      { status: 500 }
    );
  }
}
