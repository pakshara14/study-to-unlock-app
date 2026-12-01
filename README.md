# StudyLock

A modern, responsive **study productivity web app** that helps students stop doom-scrolling Instagram:
you **earn screen-time minutes by completing academic tests**.

Built with **Next.js 15 (App Router) + TypeScript + Tailwind CSS**. 

---

## What it does

- **Dashboard** — welcome message, today's study stats, total tests completed, average score,
  available Instagram reward minutes, and a **Start test** button.
- **Subjects** — build your own study tree: **subject → chapters → topics**. Add, edit, and delete
  subjects, chapters, and topics. Saved in your browser.
- **Test** — multiple-choice questions (4 options), pick **subject / chapter / topic**,
  **difficulty (Easy / Medium / Hard)**, and **number of questions**. Next/previous, a question
  navigator, a progress bar, and safe submission.
- **Results** — score + percentage, correct/incorrect/unanswered, **correct answers + explanations**,
  and **earned reward minutes**. Test results are saved to **localStorage** so they survive refresh.
- **Question sources** — bundled **sample questions** *or* **AI-generated questions** from a topic
  or your own study notes.
- **Rewards** — server-side, **secure** reward engine. Percentage score → **configurable thresholds**
  → **Instagram minutes**. Keeps a **balance**, tracks **earned/spent history**, prevents
  **duplicate rewards**, has an **in-app reward timer**, and lets you configure thresholds/limits.

---

## Running it

```bash
npm install
npm run dev        # http://localhost:3000
```

Production:

```bash
npm run build
npm start
```

Type-check: `npm run typecheck`.

No database to set up. Subjects + test results live in **browser localStorage**;
rewards + generated-quiz answer keys live in a small server-side JSON file at `.studylock/db.json`
(created automatically; gitignored). The app works fully **without any AI key** using sample questions.

---

## Project structure

```
src/
  app/                         # Next.js App Router (pages + API routes)
    layout.tsx                 # root layout + app shell
    page.tsx                   # Dashboard
    subjects/page.tsx          # Subjects page
    test/page.tsx              # Test page (setup + runner + submit)
    results/page.tsx           # latest result
    results/[id]/page.tsx      # a specific result by submission id
    rewards/page.tsx           # Rewards page (balance, timer, settings, history)
    api/
      quiz/generate/route.ts   # POST: AI generation (secure, server-only) + sample fallback
      rewards/route.ts         # GET: reward state
      rewards/complete/route.ts# POST: securely score + award rewards once
      rewards/spend/route.ts   # POST: spend minutes (in-app timer)
      rewards/config/route.ts  # GET/PUT reward configuration

  components/
    layout/   AppShell, Sidebar, BottomNav, Logo, nav      # responsive shell
    ui/       Card, Button, Badge, ProgressBar              # reusable primitives
    subjects/ SubjectManager, ChapterEditor, TopicEditor    # subject tree editing
    test/     TestSetup, TestRunner, QuestionCard,
              AnswerOption, QuestionNavigator,
              ProgressIndicator, DifficultyPicker           # quiz UI
    results/  ResultsView, ResultsSummary, RewardSummary,
              QuestionReview                                # results UI
    rewards/  RewardBalance, RewardTimer, RewardHistory,
              RewardSettings                                # rewards UI

  lib/
    types.ts            # shared TypeScript types
    ids.ts              # id generator
    storage.ts          # safe localStorage + subjects/results persistence
    quiz.ts             # shuffle, buildSampleQuiz, scoreQuiz (pure)
    validateQuestion.ts # strict question JSON validation (shared)
    rewards.ts          # shared reward types + pure reward math + config sanitizer
    hooks/              # useSubjects, useResults, useRewards
    server/             # SERVER-ONLY (never import in client components)
      store.ts          # tiny JSON-file persistence (.studylock/db.json)
      scoring.ts        # re-score raw answers against trusted server answer keys
      rewards.ts        # secure reward processing + duplicate prevention
      ai.ts             # OpenAI-compatible AI generation (secret key here!)

  data/
    sampleQuestions.ts  # bundled sample MCQs (local + server fallback + scoring)
    sampleSubjects.ts   # starter subjects seeded on first run
```

---

## Major components (beginner guide)

**App shell** — `AppShell`, `Sidebar`, `BottomNav`: the frame around every page. Simple nav on
desktop (sidebar) and a bottom bar on mobile (`md:` breakpoint). Reusable nav config in `nav.ts`.

**UI primitives** — `Card`, `Button`, `Badge`, `ProgressBar`: small building blocks reused
everywhere so styling stays consistent.

**Subjects** — `SubjectManager` (subjects + add), `ChapterEditor` (chapters under a subject),
`TopicEditor` (topics under a chapter; add/edit/delete). State comes from the `useSubjects` hook
and persists to localStorage.

**Test** — `TestSetup`: choose subject/chapter/topic, difficulty, count, and question source
(sample vs AI; AI adds a topic + notes box). `TestRunner`: renders `QuestionCard` + `AnswerOption`,
**Previous/Next**, `QuestionNavigator`, `ProgressIndicator`, **submit-once** + unanswered handling.
`test/page.tsx` scores locally for display, calls the **secure reward API**, saves a `TestResult`,
and routes to results.

**Results** — `ResultsSummary`, `RewardSummary`, `QuestionReview`, wrapped by `ResultsView`.

**Rewards** — `RewardBalance`, `RewardTimer`, `RewardSettings`, `RewardHistory`.

**Data layer** — `storage.ts` (localStorage), `useSubjects`/`useResults`/`useRewards`, and pure
functions in `quiz.ts`. **`lib/server/*` is server-only.**

---

## Quiz functionality

- **Selection**: subject → chapter → topic; **difficulty**; **number of questions**.
- **Source**: `sample` (bundled `SAMPLE_QUESTIONS`, filtered by match, never duplicated,
  count capped to what's available) or `ai`.
- **Scoring** is automatic. Unanswered questions are **counted as incorrect** and clearly shown;
  you get a warning before submitting with unanswered questions.
- **Results saved** to `localStorage` under `studylock.results`, keyed by a unique `submissionId`.
- **No duplicate submission**: the submit button is disabled once used; `submissionId` is created
  once per attempt; local dedupe + server dedupe.

### Sample questions

`src/data/sampleQuestions.ts` ships with ~25 original MCQs across Biology / Mathematics / Physics /
Chemistry, each with a stable id, 4 options, correct index, explanation, and difficulty. Edit freely.

---

## AI-powered quiz generation

`POST /api/quiz/generate` runs **server-side**. The browser sends `{ topic?, notes?, subject?, chapter?, difficulty, numQuestions }`.

Flow:
1. If `OPENAI_API_KEY` is set, call an **OpenAI-compatible** `/chat/completions` endpoint asking for
   **strict JSON only**.
2. **Validate** the response (`validateQuestions`): exactly **4 non-empty distinct options**,
   resolvable **correct answer**, non-empty **explanation**, cap to `numQuestions`. Invalid entries
   are dropped; if nothing valid remains → fallback.
3. **Fallback**: if AI isn't configured, errors, times out, or returns invalid JSON → return
   **bundled sample questions** with a `warning`. A client-side safety net also falls back locally.
4. Assign server-controlled ids, store a **trusted copy server-side** (`quizId`) for secure scoring,
   return `{ quizId, questions, source: 'ai' | 'fallback', warning? }`.

Structured shape returned per question:

```json
{ "question": "...", "options": ["..","..","..",".."], "correctAnswer": 0, "explanation": "..." }
```

**Helpful errors**: bad request, missing topic/notes, AI unreachable, bad status, malformed JSON,
no valid questions → clear `{ error }` + the UI shows it + fallback.

### Configuring your AI API key

1. `cp .env.example .env.local`
2. Set `OPENAI_API_KEY=sk-...`
3. Optional: `OPENAI_MODEL` (default `gpt-4o-mini`), `OPENAI_BASE_URL`
   (default `https://api.openai.com/v1`; works with OpenRouter / Groq / Together / local Ollama
   `http://localhost:11434/v1`).
4. **Restart `npm run dev`.**

> 🔒 **The key is server-only.** It is read in `src/lib/server/ai.ts` inside a Next.js server route,
> **never** exposed to the browser, **never** has a `NEXT_PUBLIC_` prefix, **never** returned in a
> response, and `.env.local` is gitignored. Do not paste keys in client code.

---

## Reward system (secure)

### How minutes are calculated

```
score %  →  highest matching threshold  →  reward minutes  →  caps  →  balance += minutes
```

- `computeRewardMinutes(percentage, config)` (pure, shared) picks the **highest threshold** your
  score reaches, then applies `maxRewardPerTest`; server applies `dailyEarnedCapMinutes`.
- **Configurable** thresholds + limits (`RewardSettings` → `PUT /api/rewards/config`, sanitized +
  persisted **server-side**): score tiers, max per test, daily earned cap, max timer session.

Defaults: `50→5, 70→10, 85→15, 100→20` min; max 20/test; 60/day; 30-min timer.

### Security model — rewards are NOT trusted from the browser

This is the key part. **The browser cannot inflate rewards.**

- The client sends `POST /api/rewards/complete` with **only raw answers + references**
  (`submissionId`, `quizId` or `questionIds`, `answers`). Any `score` / `percentage` /
  `rewardMinutes` fields sent by the browser are **ignored**.
- The **server re-scores** (`lib/server/scoring.ts`) against **trusted answer keys it holds**:
  bundled samples, or AI questions the server generated and stored (`quizId`). It recomputes the
  percentage itself; rewards can only be awarded for questions it can **verify**.
- Thresholds + caps come from **server-stored config**, not the request.
- **Duplicate prevention**: `processedSubmissions` + `submissionId`. A repeat call returns
  `duplicate: true` and adds nothing.
- **Balance + history** are kept server-side in `.studylock/db.json`, not browser state. Balance is
  recomputed by adding/subtracting events; spending re-checks balance server-side.
- API keys, scoring, persistence, and reward logic all live in **`src/lib/server/*`** + API routes.

We verified: sending `rewardMinutes: 9999` in the body has no effect; duplicate submissions don't
double-award; wrong/unanswered answers earn nothing.

### Reward history & timer

Every change is a `RewardEvent { id, type: 'earned'|'spent', minutes, at, reason, submissionId? }`.
**In-app reward timer**: choose minutes (≤ balance, ≤ `timerMaxMinutes`); it `POST /api/rewards/spend`
(securely deducts server-side) and counts down. 

### Server persistence

Single JSON file `.studylock/db.json` (created on first write; gitignored). For production you'd
swap `lib/server/store.ts` for a real database — the rest of the app only uses its small API.

---

## API routes summary

| Route | Method | Purpose |
|---|---|---|
| `/api/quiz/generate` | POST | AI MCQ generation (+sample fallback); returns `quizId`, validated questions |
| `/api/rewards` | GET | reward state: balance, totals, history, config |
| `/api/rewards/complete` | POST | secure score + award rewards once for `submissionId` |
| `/api/rewards/spend` | POST | spend minutes (checks balance server-side) |
| `/api/rewards/config` | GET / PUT | read / update reward thresholds + limits |

---

## Browser storage keys

`studylock.subjects`, `studylock.results`, `studylock.seeded`.
Test results live in `studylock.results`. Nothing sensitive is stored in the browser.
Reward balance/history/config live **server-side** in `.studylock/db.json`, not in the browser.

---

## Design

Lavender + white + soft-purple palette (`tailwind.config.ts`), rounded cards, clean typography,
**mobile-first** responsive layout, sidebar on desktop + bottom nav on mobile.
