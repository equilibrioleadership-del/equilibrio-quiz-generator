# Equilibrio AI Quiz Generator

Turn your notes into active practice. An AI-powered quiz generator for Equilibrio Leadership students.

---

## Architecture

```
Browser (React/Next.js)
  └── /api/generate-quiz  ──▶  Anthropic Claude API
  └── /api/evaluate-answer ──▶ Anthropic Claude API
```

**The API key never reaches the browser.** All Claude calls happen in Next.js Server Route Handlers. The browser only sends notes text and settings, and receives validated quiz JSON.

---

## Folder Structure

```
equilibrio-quiz/
├── app/
│   ├── layout.tsx              # Root HTML shell, fonts, metadata
│   ├── page.tsx                # Main app: screen routing and state
│   ├── globals.css             # Tailwind base + print styles
│   └── api/
│       ├── generate-quiz/route.ts      # POST: generate quiz from notes
│       └── evaluate-answer/route.ts    # POST: evaluate short answers
├── components/
│   ├── QuizSetup.tsx           # Screen 1: notes input + settings
│   ├── QuizQuestion.tsx        # Screen 2: question + answer + feedback
│   ├── QuizResults.tsx         # Screen 3: results dashboard
│   ├── ProgressBar.tsx
│   ├── Timer.tsx
│   ├── ConfidenceRating.tsx
│   ├── LoadingState.tsx
│   ├── ErrorMessage.tsx
│   └── ui/
│       ├── Button.tsx
│       └── Card.tsx
├── lib/
│   ├── anthropic.ts            # Singleton client + model helper
│   ├── validation.ts           # Zod schemas for all I/O
│   ├── rate-limit.ts           # In-memory rate limiter
│   ├── storage.ts              # localStorage helpers
│   └── demo-data.ts            # Sample quiz for demo/testing
├── types/
│   └── quiz.ts                 # All TypeScript types
├── .env.example
├── next.config.ts
├── tailwind.config.ts
├── tsconfig.json
└── package.json
```

---

## Environment Variables

Copy `.env.example` to `.env.local` and fill in your values:

```bash
cp .env.example .env.local
```

| Variable | Required | Description |
|---|---|---|
| `ANTHROPIC_API_KEY` | Yes (for live mode) | Your Anthropic API key |
| `ANTHROPIC_MODEL` | No | Defaults to `claude-opus-4-5` |

**Never commit `.env.local` to Git.**

---

## Local Installation

```bash
# 1. Clone or unzip the project
cd equilibrio-quiz

# 2. Install dependencies
npm install

# 3. Set up environment
cp .env.example .env.local
# Edit .env.local and add your ANTHROPIC_API_KEY

# 4. Run the development server
npm run dev

# 5. Open in browser
# http://localhost:3000
```

---

## Demo Mode

Demo mode works without an API key. When `ANTHROPIC_API_KEY` is not set, the app automatically returns a prebuilt Cell Biology sample quiz.

To test Demo Mode:
1. Run without setting `ANTHROPIC_API_KEY`
2. Open the app
3. Click **Load Example Notes**
4. Click **Generate My Quiz**
5. The full quiz and results flow works with sample data

The app clearly labels itself as Demo Mode in the quiz header and results screen.

---

## Connecting the Anthropic API

1. Get an API key at https://console.anthropic.com
2. Add to `.env.local`:
   ```
   ANTHROPIC_API_KEY=sk-ant-YOUR_KEY_HERE
   ANTHROPIC_MODEL=claude-opus-4-5
   ```
3. Restart the dev server: `npm run dev`
4. Paste your own notes and generate a real quiz

To change the model without editing code, update `ANTHROPIC_MODEL` in `.env.local` or in your Vercel environment variables.

---

## Deploy on Vercel

```bash
# Install Vercel CLI (optional)
npm i -g vercel

# Deploy
vercel

# Or push to GitHub and import at vercel.com
```

**Set environment variables in Vercel dashboard:**
- Project → Settings → Environment Variables
- Add `ANTHROPIC_API_KEY` and `ANTHROPIC_MODEL`
- Set to Production (and optionally Preview)

Vercel automatically:
- Runs `npm run build`
- Deploys API routes as serverless functions
- Keeps environment variables server-side only

---

## Embed in Skool

### Option 1: Direct Link (Recommended)
Share your Vercel URL directly in Skool as a classroom link or pinned post:
```
https://your-app.vercel.app
```

### Option 2: Embed via iframe
In a Skool post or classroom description, use:
```html
<iframe
  src="https://your-app.vercel.app"
  width="100%"
  height="800"
  frameborder="0"
  allowfullscreen
></iframe>
```
Note: Skool's rich text editor may or may not support iframes depending on your plan. The direct link option is more reliable.

---

## Production Rate Limiting (Upstash Redis)

The current in-memory rate limiter resets when the serverless function cold-starts. For production, replace it with Upstash Redis:

```bash
npm install @upstash/ratelimit @upstash/redis
```

Then in `lib/rate-limit.ts`, replace `checkRateLimit` with:

```typescript
import { Ratelimit } from '@upstash/ratelimit';
import { Redis } from '@upstash/redis';

const ratelimit = new Ratelimit({
  redis: Redis.fromEnv(),
  limiter: Ratelimit.slidingWindow(10, '1 m'),
});

export async function checkRateLimit(identifier: string) {
  return ratelimit.limit(identifier);
}
```

Add to `.env.local`:
```
UPSTASH_REDIS_REST_URL=https://...
UPSTASH_REDIS_REST_TOKEN=...
```

---

## Testing Checklist

- [ ] Demo mode works without API key
- [ ] Notes under 200 chars shows validation error
- [ ] Notes over 20,000 chars shows validation error
- [ ] All 5 question formats generate correctly
- [ ] Multiple choice answers are shuffled
- [ ] True/False accepts case-insensitive input
- [ ] Fill-in-blank accepts acceptable alternatives
- [ ] Short answer sends to evaluate-answer endpoint
- [ ] Confidence rating saves with each answer
- [ ] Mark for Review persists through the quiz
- [ ] Progress bar updates as questions are answered
- [ ] Timer runs during quiz
- [ ] Results show correct/partial/incorrect counts
- [ ] Concept breakdown renders
- [ ] Retry Missed Questions generates a new quiz
- [ ] Harder/Easier quiz adjusts difficulty
- [ ] Print/Save as PDF opens print dialog
- [ ] Copy Study Recommendations copies to clipboard
- [ ] Unfinished quiz saves to localStorage
- [ ] Resume prompt appears on page reload mid-quiz
- [ ] Delete My Saved Quiz Data clears storage
- [ ] Keyboard navigation works throughout
- [ ] Mobile layout is usable

---

## Security Checklist

- [x] API key only in server environment variables
- [x] API key never in client-side code or bundles
- [x] All AI responses validated with Zod before use
- [x] Input length limits enforced on server
- [x] Rate limiting on both API routes
- [x] No dangerouslySetInnerHTML for student content
- [x] User-facing errors never expose stack traces
- [x] API key never logged
- [x] Student notes never stored on server
- [x] `Content-Security-Policy` restricts iframe embedding to Skool domains
- [x] Request timeouts on all Anthropic calls

---

## Suggested Version 2 Improvements

1. **User accounts** — Save quiz history across devices with Clerk or NextAuth
2. **Spaced repetition scheduling** — Track weak concepts and remind students when to review
3. **Class dashboard** — Teacher view showing aggregate student performance
4. **Image support** — Allow students to paste screenshots of notes
5. **PDF note extraction** — Accept uploaded PDFs as study material
6. **Upstash Redis rate limiting** — Replace in-memory limiter for multi-region reliability
7. **Quiz sharing** — Generate a shareable link for a specific quiz
8. **Audio mode** — Text-to-speech for questions and answers
9. **Progress streaks** — Gamified daily practice tracking
10. **Export to Anki** — Convert quiz questions to flashcard format

---

*Equilibrio Leadership · Balance. Lead. Impact.*
