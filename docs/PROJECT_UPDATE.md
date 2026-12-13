# BriefReady — Round 2 Updated Project Document

**Team:** Vedalams (`codeencoders`)  
**Institutions:** SSN College of Engineering · RMK Engineering College · Shiv Nadar University  
**Tagline:** *From a vague project request to a clear, editable brief, without guessing.*

---

## 1. Problem & Restraint-First Solution

Client project requests typically arrive as short emails or chat messages that omit page counts, core features, content ownership, target dates, and sign-off rules. Filling those gaps by guessing leads to scope disputes and unpaid rework.

**BriefReady** is a browser-only web application that turns one pasted client message into an editable draft brief, a deliverables checklist, and a ranked list of client questions—governed by three code-enforced promises:

1. **Nothing is invented (Invariant I1):** Every brief field and checklist item is built exclusively from verified `Confirmed` findings; unconfirmed fields read `To be confirmed` (or `None stated` for exclusions).
2. **Everything is traceable (Invariant I2):** Every `Confirmed` and `Unclear` point cites the client's exact words (`original.slice(start, end) === quote`), re-checked by an independent final guard.
3. **The human stays in charge & private (Invariants I5–I7):** Pasted text never leaves the browser. There is no server, no account, no analytics, and no runtime AI.

---

## 2. Architecture & Eight-Step Engine Pipeline

```text
Input (Paste / 6 Samples / Extension Capture / Client Reply)
   │
   ▼
Pure Engine (src/engine/ — zero DOM, network, storage, clock, or randomness)
  1. Length limit (50,000 chars) & language/short-input notices
  2. Sentence, bullet & clause segmentation with original UTF-16 offsets
  3. Weighted project-type detection (website, app, branding, video, writing, general) + override
  4. Nine rule-driven matchers in fixed order:
     negations → deliverables → quantities → dates → features → responsibilities → vagueTerms → hedges → conflicts
  5. Overlap resolution (Unclear beats Confirmed; longer span wins; deterministic tie-break)
  6. Missing-decision detection against project-type checklists & cues
  7. Independent Quote-Verification Guard (downgrades any unverified quote)
  8. Confirmed-only Brief, Checklist, Ranked Questions & Markdown/Text export builders
   │
   ▼
Store & Worker (src/store/, src/worker/analyze.worker.ts for inputs > 8,000 chars)
   │
   ▼
Accessible UI (Review Highlights + Editable Draft + Client Link & Style Chooser + Scope Guard)
```

---

## 3. Completed Features in Round 2

- **Two-Pane Review & Draft Workspace:** Side-by-side highlighted original request (`Confirmed` solid underline, `Unclear` dashed underline, click-to-focus card & `Show in text`) paired with a sticky Draft Brief, Deliverables Checklist, and Ranked Questions editor.
- **Six Project Types & Override:** Complete JSON checklists and brief templates for Website, Mobile/Web App, Logo/Branding, Video, Content Writing, and General projects.
- **Fail-Safe Conflict, Hedge & Negation Handling:** Distinguishes `"No login needed"` as an explicit exclusion, downgrades hedged statements (`"maybe a blog"`), and flags `"simple"` alongside 3+ complex features with verbatim related quotes.
- **Frictionless Export & Privacy:** Copy single question, copy all ranked questions, copy plain text or Markdown brief, download `.txt` / `.md`, clean `@media print` view, and opt-in `localStorage` autosave (off by default) with `Clear all data`.
- **Six One-Click Judge Samples:** Worked example (`"Build a modern website quickly."`), bakery website, conflicting mobile app, coffee-shop logo, promo video, and multi-line WhatsApp chat.

---

## 4. Measured Quality & Corpus Results

All targets from Section 9 of our Round 1 Plan were measured via automated Vitest suites (`pnpm check`):

| Measure | Round 1 Target | Measured Result | Proof |
| --- | --- | --- | --- |
| Automated test suite | Green CI | **34 test files · 436 tests passing** | `pnpm check` |
| Automated review speed | Responsive | **`< 5 ms` typical brief · `< 80 ms` 3,000-word tender · `2.18 s` scripted 3-demo Playwright run** | `tests/e2e/`, Web Worker |
| Quote accuracy on corpus | 100% verbatim | **100.0%** (`0` guard failures) | `tests/corpus/runner.test.ts` |
| Invented facts in generated briefs | 0 | **0** (200 `fast-check` runs + 40 corpus) | `tests/invariants/invariants.test.ts` |
| Vague-term recall on 40-request corpus | >= 90% | **100.0%** | `docs/TEST_REPORT.md` |
| Key-decision coverage when absent | 100% | **100.0%** | `src/engine/missing.test.ts` |
| Unseen 20-request evaluation | Honest check | **0 guard failures, >= 90% recall** | `tests/invariants/unseen.test.ts` |
| Accessibility (`vitest-axe`, pale & dark) | 0 serious/critical | **0 violations** across workspace, gallery & client page | `shell.test.tsx`, `ClientApp.test.tsx`, `ReviewFlow.test.tsx` |

---

## 5. Two-Minute Judge Demo Path

1. **Instant Value (20s):** Open BriefReady and click **A quick website** (`"Build a modern website quickly."`). See `website` Confirmed, `modern` and `quickly` flagged Unclear, 7 Missing decisions surfaced, and `Guard: 3 of 3 quotes verified`.
2. **Rich Extraction & Negation (30s):** Click **A bakery website**. Click a highlighted phrase in the original text to jump to its card; verify `"No login needed"` is recorded under **Explicit exclusions** rather than features.
3. **Human-in-Charge Editing & Export (30s):** Edit **Pages** in the Brief tab (`Edited by you` badge + `Reset to generated`), open **Questions**, copy all ranked questions, and click **Download .md**.
4. **Conflict Detection (20s):** Click **A mixed-up app request** to see `"simple"` flagged against 4 complex features with verbatim related evidence.

---

## 6. Known Limitations & User-Research Status

- **User-research status:** During the 3-day Round 2 build window we prioritised the 40-request seeded corpus (`tests/corpus/requests.json`) and 20-request unseen evaluation (`tests/invariants/unseen.test.ts`). Formal timed external freelancer sessions and 3–5 client role-play trials move to Round 3 (`docs/USABILITY.md`); no assumed participant figures are reported.
- **Rule-based phrasing limits:** Unusual idioms or implied requirements not in `src/rules/*.json` fall back to `Unclear` or `Missing` rather than being guessed, paired with a permanent UI note reminding users to read the original request.
- **English as primary language:** Non-English or mixed-script briefs trigger an explicit incomplete-review warning notice (`src/engine/language.ts`).
- **Manual zero-server link/reply exchange:** `#c=` links (~2,000-char URL budget with `.briefready.json` file fallback) and `BR1.` reply codes travel manually over the user's existing chat/email channel to preserve zero-server privacy.
- **Browser extension host boundaries:** Under minimal `activeTab` permissions, `chrome://` pages, built-in PDF viewers, cross-origin iframes, and canvas editors (Google Docs, Figma, Miro) block DOM scripting and open the 1-click clipboard/paste fallback.

---

## 7. Changes From Round 1 Plan & Three Named Round 3 Improvements

- **Changes from Round 1 Plan:** Delivered all 6 project-type checklists in Round 2 (ahead of the Round 1 baseline of Website + App), added a Web Worker for >8,000-character tenders, and self-hosted variable fonts under a strict `default-src 'self'` CSP.
- **Named Round 3 Improvements:**
  1. **Browser extension** — Manifest V3 side panel reviewing selected or main page text with `activeTab`, `scripting`, and `sidePanel` only, plus clear notices on restricted pages.
  2. **Client clarification link & style chooser** — `#c=` URL-fragment step-by-step validated questionnaire with a 648-combination live CSS/SVG website style chooser and `BR1.` SHA-256 verified reply import.
  3. **Scope-change guard with client contradiction detector** — Immutable Version 1 lock, side-by-side quote contradiction alerts on follow-up messages (30 seeded test pairs), and human-approved Version 2 history.

---

## 8. Team Vedalams, Build-Window Evidence & Disclosures

- **Live Link:** `https://monikasuresh-dev.github.io/BriefReady/` · **Repository:** `https://github.com/monikasuresh-dev/BriefReady`
- **Build-Window & Git Evidence:** Zero product code, repository or rule files existed before the official build window opened. All repository files were created inside the build window and committed per owned module across all six team members (`Role D → Role E → Role B → Role F → Role C → Role A`).
- **Round 2 Built Contributions:**
  1. **Mohammed Aadhil (Role A — Product & Research Lead):** Plain-language UI copy & label explanations (`src/ui/copy.ts`), question template bank (`src/rules/question-templates.json`), 6 sample briefs (`src/samples.ts`), `DISCLOSURES.md`, and Round 2 submission/usability docs (`docs/`).
  2. **S. Mirthula Fernando (Role B — Analysis Engine Lead):** Pure deterministic TypeScript engine (`src/engine/`): folding, segmentation, project-type detection, 9 matchers, overlap resolution, independent Quote-Verification Guard (`guard.ts`), generators, reply merge, and Scope Guard diff engine.
  3. **Ligitha S (Role C — Front-End Lead):** Pale/Dark editorial workspace UI (`src/ui/`, `src/store/`, `src/App.tsx`): tokens, WAI-ARIA primitives, composer, highlight viewer, finding cards, editable Draft Brief/Checklist/Questions, exports, print CSS, opt-in autosave, and Scope Guard UI.
  4. **Monika S (Role D — Extension & Delivery Lead):** Vite/TS/Tailwind scaffold, ESLint purity/security rules, production CSP (`config/csp.ts`), GitHub Actions CI & Pages deployment (`.github/workflows/`), Web Worker (`src/worker/`), and Chrome/Firefox MV3 side-panel extension (`extension/`).
  5. **Shunmathi M (Role E — Rules & QA Lead):** Declarative JSON rule lexicons & all 6 project-type checklists (`src/rules/`), 40-request corpus, 20 unseen briefs, 30 scope-guard pairs (`tests/corpus/`), and invariant/purity/ReDoS/CSP/axe test suites (`tests/`, `docs/TEST_REPORT.md`).
  6. **Thuyilan VJ (Role F — Client Link & Style Chooser Lead):** `#c=` / `BR1.` `lz-string` + SHA-256 codec (`src/link/`), validated step-by-step client page (`ClientApp.tsx`), and 648-combination CSS/SVG Visual Style Chooser with live animated 3-slide carousel (`StyleChooser.tsx`, `SamplePage.tsx`).
- **Disclosures:** Planned and built with assistance from Claude, Gemini, and GPT; **zero AI is used at run time**. Visual palette/typography inspired by the team's Figma Make design reference (no code copied). All open-source licences are listed in `DISCLOSURES.md`.
