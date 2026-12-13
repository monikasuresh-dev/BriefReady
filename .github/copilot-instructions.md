<!-- Generated from AGENTS.md. Edit AGENTS.md, then copy it here so both stay identical. -->

# BriefReady: instructions for AI coding agents

This file is the master context for every build session (Claude Code, GitHub Copilot agent mode or any other agent). Read it first, every time. Each phase prompt assumes you have read it. `CLAUDE.md` and `.github/copilot-instructions.md` point to the same content.

## A1. What you are building

BriefReady is a browser-only web app that turns one pasted client project request into an editable draft brief, a deliverables checklist and a ranked list of questions for the client. Its users are freelancers and small teams who receive requests as chat messages or emails. It has no server, no accounts, no analytics and no AI at run time.

Three promises, each enforced by code and by tests:

1. **Nothing is invented.** The brief and checklist use only details the client confirmed. Everything else reads "To be confirmed".
2. **Everything is traceable.** Each Confirmed and Unclear point quotes the client's own words, and a guard checks that every quote exists in the pasted text at its recorded position.
3. **The human stays in charge.** The result is an editable draft. Nothing is sent anywhere automatically.

Labels: **Confirmed** is clearly stated. **Unclear** means the phrase is present but vague, hedged, ambiguous or conflicting. **Missing** means an important decision the request does not settle; it has no quote.

The seven-step workflow is: paste, segment and clean, detect type and extract facts, label, verify quotes, draft, then review and export. Steps 2 to 6 are automatic; steps 1 and 7 are the person.

**Worked example (this is a golden test in Phase 10).** Input: `Build a modern website quickly.`

| Point | Label | Quote | Why |
| --- | --- | --- | --- |
| Website wanted | Confirmed | website | The only thing stated outright. |
| Visual style | Unclear | modern | No examples, references or brand direction. |
| Timeline | Unclear | quickly | No date or duration. Could mean days or months. |
| Number and names of pages | Missing | none | Not stated. |
| Features (forms, shop, login, blog) | Missing | none | The request does not say what the site must do. |
| Who supplies text, images, logo | Missing | none | Content ownership not stated. |
| Definition of done and approval | Missing | none | No acceptance criteria or sign-off. |
| Domain, hosting, platform | Missing | none | Technical set-up not decided. |

The brief then says only: Deliverable: website. Style: To be confirmed. Deadline: To be confirmed. Pages: To be confirmed.

## A2. Invariants (each has an automated test; never weaken one to make a test pass)

| # | Invariant | How it is enforced |
| --- | --- | --- |
| I1 | **No invented facts.** Every brief field and checklist item is built only from Confirmed findings: value is `finding.value ?? finding.quote`, joined from its source findings, otherwise exactly `To be confirmed`. A field the user edits is marked "Edited by you" and is exempt. | Property test over corpus and random input. |
| I2 | **Quote integrity.** For every finding with evidence, `original.slice(start, end) === quote`, case-sensitive, no normalisation. Offsets are UTF-16 code-unit positions in the original string, never in a cleaned copy. A last-step guard re-checks all findings; on failure it sets `verified=false`, downgrades Confirmed to Unclear, and the UI never shows that quote. | Guard unit tests including a deliberate corruption test; fuzz test. |
| I3 | **Deterministic.** Same input gives deep-equal output. No `Date.now`, `Math.random`, locale-sensitive sorting or reliance on object key order inside `src/engine`. IDs derive from rule id and offsets. Relative dates such as "next week" are never resolved against today. | Run twice and compare; lint ban. |
| I4 | **Fail-safe.** If a match is ambiguous, hedged, negated or in conflict, label it Unclear or Missing, never Confirmed. Contradiction and change detection compares only like with like and, when unsure, reports a "possible change" for the human to judge. | Corpus cases marked `mustNotConfirm`; seeded pairs. |
| I5 | **Plain text only.** Pasted, imported and captured text renders as text nodes. `dangerouslySetInnerHTML`, `innerHTML`, `eval` and `new Function` are banned. Links, replies and files are validated against a schema with size limits. | ESLint rules; XSS end-to-end test. |
| I6 | **Private by default.** No network request carries user content; no analytics; no third-party scripts, fonts or images. Production CSP forbids them. Nothing is stored unless the user turns on autosave, which has a visible "Clear all data" button. The theme choice is not stored. | Playwright test that fails on any non-same-origin request; CSP check. |
| I7 | **Human in charge.** Every output field is editable; nothing is sent automatically; the UI calls the result a draft and explains each label in plain language. | Component tests. |
| I8 | **Accessible.** Fully keyboard operable; colour is never the only signal (label text, icon and underline style also differ); visible focus; AA contrast in both themes; focus moves to the new heading after each state change; async results use a live region; `prefers-reduced-motion` is respected. | axe with zero serious or critical issues; keyboard-only end-to-end test. |
| I9 | **Engine purity.** `src/engine` is pure TypeScript with no React, DOM, `window`, `document`, `fetch`, storage or Web Crypto. The website, the Web Worker and the browser extension import it unchanged. | ESLint restricted imports plus an import-scan test. |
| I10 | **Honest limits.** The UI states that rule-based review can miss unusual phrasing and that the original should be read. Unsupported languages or mostly non-text input show a clear notice. | Component and end-to-end tests. |

## A3. Stack (fixed; do not swap anything without asking)

| Layer | Choice | Notes |
| --- | --- | --- |
| Language and build | TypeScript (strict), Vite, pnpm | Use the demo's majors as the baseline: React 19, Tailwind 4, TypeScript 5.7 or newer. |
| UI | React, Tailwind CSS v4, `lucide-react` icons | Plain React state with `useReducer` and context. No router, no state library. |
| Fonts | `@fontsource-variable/fraunces`, `@fontsource-variable/dm-sans`, `@fontsource-variable/jetbrains-mono` | Bundled so the app works offline. |
| Client link (Round 3) | `lz-string`, Web Crypto SHA-256 | Only other runtime dependency. |
| Unit and component tests | Vitest, `@testing-library/react`, jsdom, `vitest-axe`, `fast-check` | `fast-check` gives property and fuzz tests. |
| End-to-end and accessibility | Playwright with `@axe-core/playwright` | Chromium, Firefox and WebKit. |
| Quality | ESLint (typescript-eslint, react-hooks, jsx-a11y), Prettier | Replace the demo's `oxfmt`. |
| Delivery | GitHub Actions, GitHub Pages | Static hosting only. |

Runtime dependencies are exactly `react`, `react-dom`, `lucide-react` and (from Phase 14) `lz-string`. Everything else is a dev dependency. If a package will not install or build, report it; do not substitute. List every significant library with its licence in `DISCLOSURES.md`.

## A4. Architecture and folder layout

Everything runs in the browser in four modules that never reach into each other's internals: **Input** (paste, samples, extension capture), **Engine** (segment, detect, extract, label, verify, generate), **Store** (current request, findings, user edits) and **UI**. The engine takes a string and returns a result object, which is why the website, a Web Worker and the browser extension share one implementation.

Diagram, in words: the website UI, the Web Worker and the extension side panel all import the same pure Engine. The Store sits between the UI and the Engine. Rules are JSON files that only the Engine reads. The Link codec (Round 3) sits beside the Store and imports no UI.

Module rules: the UI reaches the engine only through `src/store`. `src/link` imports no UI. `extension/` imports `src/engine` and `src/rules` by relative path and nothing from `src/ui` except shared primitives. Routing is hash-based with a tiny parser in `src/ui/route.ts` and no router library: `#/` is the workspace and `#c=<payload>` is the client page (Round 3). Workspace modes (Review, Client link, Scope guard) are state, not routes.

```text
briefready/
  AGENTS.md  CLAUDE.md  README.md  DISCLOSURES.md  .github/copilot-instructions.md
  docs/                 ARCHITECTURE.md RULES.md TESTING.md FEATURES.md USABILITY.md
  src/
    engine/             pure TypeScript (invariant I9)
      types.ts normalize.ts segment.ts language.ts projectType.ts guard.ts analyze.ts index.ts
      matchers/         deliverables vague dates quantities features negations
                        responsibilities hedges conflicts   (one file each)
      missing.ts
      generate/         brief.ts checklist.ts questions.ts markdown.ts
      reply/            merge.ts                              (Phase 16)
      scope/            subjects normalise lock diff contradictions changeNote   (Phases 13, 17)
    rules/              JSON only
      project-types.json vague-terms.json dates.json quantities.json features.json
      negations.json responsibilities.json hedges.json deliverables.json
      question-templates.json subjects.json brief-fields.json abbreviations.json english-words.json
      checklists/       website.json app.json branding.json video.json writing.json general.json
    link/               payload.ts codec.ts hash.ts file.ts                (Phase 14)
    store/              reviewReducer.ts ReviewContext.tsx useAnalysis.ts autosave.ts
    worker/             analyze.worker.ts
    ui/                 shell/ primitives/ review/ draft/ client/ guard/ styles/ copy.ts route.ts
    main.tsx  App.tsx
  extension/            manifest.json background.ts sidepanel.html sidepanel.tsx capture.ts   (Phase 19)
  tests/                corpus/requests.json  corpus/scope-pairs.json  invariants/  e2e/
  public/               favicon.png  _headers
  .github/workflows/    ci.yml  deploy.yml
```

Unit and component tests sit next to their source as `*.test.ts(x)`. The corpus and end-to-end tests live in `tests/`.

## A5. Data model and engine pipeline

These types are the contract. Put them in `src/engine/types.ts` first and do not rename fields.

```ts
export type Label = 'Confirmed' | 'Unclear' | 'Missing';
export type Priority = 'Blocking' | 'Important' | 'Nice to know';
export type Category = 'deliverable' | 'feature' | 'constraint' | 'date' | 'responsibility' | 'style' | 'decision';
export type ProjectType = 'website' | 'app' | 'branding' | 'video' | 'writing' | 'general';

// Where a quote lives: the pasted request, a client reply (Round 3) or a later message (Round 3).
export type SourceId = 'original' | `reply:${string}` | `later:${number}`;
export interface Evidence { source: SourceId; quote: string; start: number; end: number }

export interface Finding {
  id: string;                  // deterministic: `${ruleId}@${start}` or `missing:${topic}`
  label: Label;
  category: Category;
  topic: string;               // decision or subject key from rule data: 'pages', 'deadline', 'login', ...
  polarity: 'include' | 'exclude';   // 'no login needed' is an 'exclude' constraint, not a feature
  value?: string;              // canonical value taken from rule data only, never free text
  quote: string; start: number; end: number;   // '' / -1 / -1 for Missing
  source: SourceId;
  related: Evidence[];         // extra quotes, e.g. the long feature list behind a 'simple' conflict
  reason: string;              // plain language
  priority: Priority;
  question?: string;           // plain-language client question that would settle it
  ruleId: string;
  verified: boolean;           // set only by the guard
}

export interface BriefField { key: string; label: string; value: string; status: 'confirmed' | 'tbc'; sourceFindingIds: string[] }
export interface ChecklistItem { id: string; text: string; sourceFindingId: string }   // ticked state lives in the store
export interface Question { id: string; priority: Priority; text: string; topic: string; findingId: string }
export interface Notice { code: 'too-short' | 'unsupported-language' | 'truncated' | 'general-checklist'; message: string }

export interface AnalysisResult {
  input: string;
  projectType: { type: ProjectType; scores: Record<ProjectType, number>; overridden: boolean };
  findings: Finding[];         // sorted by start (Missing last), then ruleId
  brief: BriefField[]; checklist: ChecklistItem[]; questions: Question[];
  notices: Notice[];
  guard: { total: number; verified: number; failed: number };
  engineVersion: string; rulesVersion: string;
}

export function analyze(input: string, options?: { projectType?: ProjectType; maxLength?: number }): AnalysisResult;
export function verifyFindings(sources: Record<SourceId, string>, findings: Finding[]): { findings: Finding[]; guard: AnalysisResult['guard'] };
```

`analyze` runs these steps in this order, always:

1. **Limit and notices.** Truncate at 50,000 characters (add a `truncated` notice). Add `too-short` under 3 words or 10 characters. Add `unsupported-language` when fewer than 60% of letters are Latin or fewer than 8% of words are common English words.
2. **Segment.** Split into sentences and phrases with their offsets in the original string. Handle newlines, bullets, numbered lists, semicolons, and abbreviations such as e.g., i.e., vs. and decimals.
3. **Project type.** Keyword scorer over `project-types.json`. Use the override if given. Below a minimum score the type is `general`.
4. **Matchers**, in fixed order: negations (they reserve spans), deliverables, quantities, dates, features (skipping negated spans), responsibilities, vague terms, hedges (downgrade nearby Confirmed to Unclear), conflicts.
5. **Resolve overlaps and duplicates.** Unclear beats Confirmed on the same span; a longer span beats a shorter one; ties go to `ruleId` order.
6. **Missing decisions.** Compare the project-type checklist with the topics already covered; add a Missing finding for each uncovered decision.
7. **Guard.** `verifyFindings` re-checks every quote against its source text.
8. **Generate** the brief, checklist and questions from verified Confirmed findings only, then return.

## A6. Design system and screens

Port the demo's look exactly. These tokens go in `src/ui/styles/tokens.css`, with Tailwind v4 `@theme` mapping the three font families.

```css
:root, [data-tone='pale'] {
  --bg-page:#f4e7d4; --bg-sand:#e4c194; --bg-sand-soft:#edd6b7; --bg-surface:#fbf6ee; --bg-surface-muted:#f2e5d2;
  --bg-contrast:#1b1510; --bg-contrast-elevated:#271f18;
  --ink-primary:#1a140f; --ink-secondary:#4a3b2c; --ink-muted:#6e5a46; --ink-on-contrast:#f6ecdd; --ink-on-contrast-muted:#cbb394;
  --border-subtle:rgba(26,20,15,.13); --border-strong:rgba(26,20,15,.26);
  --accent-confirmed-bg:#dff0ec; --accent-confirmed-ink:#11574e; --accent-confirmed-border:#8ec5bc;
  --accent-unclear-bg:#fae6cd;   --accent-unclear-ink:#8f4707;   --accent-unclear-border:#d99f62;
  --accent-missing-bg:#f8e0dd;   --accent-missing-ink:#922626;   --accent-missing-border:#d88f8a;
  --accent-teal:#155e55; --accent-amber:#a8560b; --brand-sand:#e4c194;
}
[data-tone='dark'] {
  --bg-page:#15110d; --bg-sand:#211a13; --bg-sand-soft:#2a2118; --bg-surface:#1e1711; --bg-surface-muted:#292017;
  --bg-contrast:#e4c194; --bg-contrast-elevated:#d8b180;
  --ink-primary:#f6ead9; --ink-secondary:#d7c0a3; --ink-muted:#a68d6f; --ink-on-contrast:#1a140f; --ink-on-contrast-muted:#4b3a29;
  --border-subtle:rgba(228,193,148,.16); --border-strong:rgba(228,193,148,.34);
  --accent-confirmed-bg:rgba(45,168,150,.16); --accent-confirmed-ink:#72decb; --accent-confirmed-border:rgba(114,222,203,.35);
  --accent-unclear-bg:rgba(228,193,148,.18);  --accent-unclear-ink:#f0c27b;  --accent-unclear-border:rgba(240,194,123,.42);
  --accent-missing-bg:rgba(224,98,92,.16);    --accent-missing-ink:#f59c97;  --accent-missing-border:rgba(245,156,151,.36);
  --accent-teal:#5ec9b7; --accent-amber:#e4c194; --brand-sand:#e4c194;
}
```

If axe reports a contrast failure, change only the lightness of the ink token involved and record it in `docs/ARCHITECTURE.md`.

- **Type.** Fraunces for headings (hero h1 `clamp(2.25rem, 5vw, 3.65rem)`, tracking `-0.045em`), DM Sans for body at 14 to 16px, JetBrains Mono for small uppercase section labels (11px, wide tracking) and offsets.
- **Shape.** Cards `rounded-2xl` with a 1px `--border-subtle`. Buttons `rounded-xl`, minimum height 44px. Primary buttons use `--bg-contrast` fill with `--ink-on-contrast` text.
- **Tone.** Start from `prefers-color-scheme`; a header toggle switches `data-tone` on the root element; the choice is not stored.
- **Label chips** always carry an icon and the word: Confirmed with `CheckCircle2`, Unclear with `AlertTriangle`, Missing with `HelpCircle` (lucide).
- **Highlights** in the original text use `<mark>`: Confirmed has a solid 2px underline, Unclear a dashed one, both in the label tokens, each with a visually hidden "Confirmed:" or "Unclear:" prefix. Overlapping spans split into segments styled by the worst label (Unclear over Confirmed). Clicking a highlight focuses its card, and each card has a "Show in text" button that scrolls to and briefly flashes the highlight (no flash under reduced motion).
- **Wording.** Plain language at roughly a grade 8 reading level. Say "point", not "finding". Every user-visible string lives in `src/ui/copy.ts`.

| Screen | What it holds | Demo source |
| --- | --- | --- |
| Intro (empty state) | Brand icon, tag "Project brief assistant", h1 "Let's make it clear.", one helper sentence, composer, three example cards, privacy line. | `ChatWorkspace` intro and composer |
| Review | Left (about 58%): the request with highlights, a label legend, the guard badge "Guard: n of n quotes verified", a detected-type selector, review cards with filter chips All, Confirmed, Unclear, Missing (each with a count). Right (about 42%): tabs Brief, Checklist, Questions with editable fields, a source tag on each field and the copy and export bar. On phones everything stacks. | `InteractiveSandbox` developer tab plus `ChatWorkspace` review |
| Client page (Round 3) | One question at a time with Back and "Not sure yet", style chooser, summary, reply code. | `ChatWorkspace` client mode, `StylePreview`, Sandbox client tab |
| Scope guard (Round 3) | Lock version 1, later-message composer, change list, contradiction alert with both quotes side by side, three actions, version 2. | Sandbox guard tab |

The sidebar holds the brand, "New chat", a Workspace nav (Review now; Client link and Scope guard appear only when they are built) and the "Private by design" footer. Never show a "coming soon" item.

## A7. Coding rules

- TypeScript strict. No `any`; no `!` outside tests; exhaustive `switch` with a `never` check.
- Functions under 60 lines, files under 300, one matcher per file. Prefer pure functions; no hidden module state.
- Rule data lives in JSON, never in matcher code. Every rule has `id`, `reason`, `question` and `priority`. A rule change needs a corpus case.
- Build every RegExp from JSON once at load, always with explicit flags, and iterate with `matchAll`, never a shared `lastIndex`. No nested quantifiers. All patterns must pass the ReDoS test (100,000 adversarial characters in under 200 ms).
- Components are small with typed props and no business logic. They call the engine only through the store hooks.
- Prefer native elements (`button`, `details`, `fieldset`, `dialog`, `label`) and add ARIA only when a native element cannot do the job.
- Tests sit next to the code, are table-driven, and name behaviour. No snapshot tests of engine output: write expectations by hand from the brief, never by pasting what the engine returned.
- No `console.log`, no unexplained `TODO`, no new dependency outside A3, no network call with user content, no history rewriting or force-push. Commit as `phase-N: title`.

## A8. Definition of done and report block

A phase is done only when all of these hold:

1. `pnpm check` passes (typecheck, lint, tests, build).
2. Every acceptance item in the phase is met, and the agent names the file or test that proves each.
3. New behaviour has tests, and `pnpm test:invariants` is green. No invariant was weakened.
4. New UI passes axe in both tones and works by keyboard alone.
5. `docs/` is updated when behaviour or rules changed.

Every phase ends with this report, in this order: (1) what was built, as a file list; (2) the acceptance list with proof for each item; (3) commands run and their results; (4) deviations from the prompt and why; (5) open questions for the human; (6) anything not done.

