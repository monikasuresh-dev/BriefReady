# ROUND 2 SUBMISSION PACKAGE | THE BUILD

**Project:** BriefReady — *From a vague project request to a clear, editable brief, without guessing.*  
**Problem Statement:** Project Brief Review (BriefReady)  
**Team Name:** Vedalams  
**Event / Track:** codeencoders  
**Institutions:** SSN College of Engineering (team lead's institution), RMK Engineering College, Shiv Nadar University  

---

## 1. Links (Fill before submitting)

- **Live Application Link:** `https://monikasuresh-dev.github.io/BriefReady/` *(deployed automatically via `.github/workflows/deploy.yml` on push to `main`)*
- **Source Repository:** `https://github.com/monikasuresh-dev/BriefReady` *(if private, grant read access to the judge accounts listed on the event portal under Settings → Collaborators)*
- **Updated Project PDF:** Generate with `pnpm docs:pdf` from `docs/PROJECT_UPDATE.md` (outputs `docs/PROJECT_UPDATE.pdf`).

---

## 2. Completed Features (Round 2 Build)

Every **Must-have** (Section 5.1) and **Should-have** (Section 5.2) commitment from Team Vedalams' Round 1 Plan is complete, tested, and running end-to-end in the browser with no walkthrough required:

| Commitment (Round 1 Plan) | Status | Implementation & Automated Proof |
| --- | --- | --- |
| **Paste input with original wording highlighted** (5.1) | Complete | `src/ui/review/Composer.tsx`, `src/ui/review/HighlightedText.tsx`, `src/ui/review/HighlightedText.test.ts` |
| **Extraction of deliverables, features, constraints, dates, responsibilities** (5.1) | Complete | 9 pure rule-driven matchers in `src/engine/matchers/` + JSON rules in `src/rules/` |
| **Confirmed / Unclear / Missing labels with verbatim quote & plain reason** (5.1) | Complete | `src/engine/analyze.ts`, `src/ui/review/FindingCard.tsx`, `src/engine/matchers/matchers-phase3.test.ts`, `matchers-phase4.test.ts` |
| **Independent quote-verification guard** (6.3) | Complete | `src/engine/guard.ts`, `src/engine/guard.test.ts` (23 tests including deliberate offset-corruption downgrade test) |
| **Vague-term detector (60+ entries across style, time, scope, open-ended)** (5.1) | Complete | `src/rules/vague-terms.json`, `src/engine/matchers/vagueTerms.ts` |
| **Missing-decision detector across all 6 project types** (`website`, `app`, `branding`, `video`, `writing`, `general`) with user override (5.1, 6.4) | Complete | `src/engine/missing.ts`, `src/rules/checklists/*.json`, `src/engine/missing.test.ts` |
| **Confirmed-only editable brief & deliverables checklist** (`To be confirmed` for anything unconfirmed) (5.1) | Complete | `src/engine/generate/brief.ts`, `checklist.ts`, `src/ui/draft/BriefTab.tsx`, `ChecklistTab.tsx`, `tests/invariants/invariants.test.ts` |
| **Prioritised client questions (`Blocking`, `Important`, `Nice to know`), copy one or all** (5.1) | Complete | `src/engine/generate/questions.ts`, `src/ui/draft/QuestionsTab.tsx` |
| **Copy to clipboard, `.txt` and `.md` download, clean print stylesheet** (5.1, 6.1) | Complete | `src/engine/generate/markdown.ts`, `src/ui/draft/ExportBar.tsx`, `src/index.css` (`@media print`) |
| **Six one-click sample requests** (including `"Build a modern website quickly."`) (5.2) | Complete | `src/samples.ts`, `src/samples.test.ts` |
| **Conflict, hedge & negation checks** (`"no login needed"` as exclusion, `"simple"` vs 3+ complex features, conflicting counts/dates) (5.2, 4) | Complete | `src/engine/matchers/negations.ts`, `hedges.ts`, `conflicts.ts` |
| **Opt-in local draft autosave (OFF by default) with `Clear all data`** (5.2, 6.6) | Complete | `src/store/autosave.ts`, `src/ui/draft/DraftPane.tsx` |
| **Accessible pale & dark themes, keyboard navigation, colour-independent labels** (5.2, 6.6) | Complete | `src/ui/primitives/`, `src/ui/shell/`, `vitest-axe` zero-violation checks |

---

## 3. Technology & Implementation Details

- **Stack:** React 19, TypeScript 5.9 (`strict`, `noUncheckedIndexedAccess`), Vite 8, Tailwind CSS v4, `lucide-react`, self-hosted variable fonts (`@fontsource-variable/fraunces`, `dm-sans`, `jetbrains-mono`), `lz-string` + Web Crypto SHA-256 (client link fragment), Vitest 5 + Testing Library + `vitest-axe` + `fast-check`, Playwright, ESLint 9 + Prettier, GitHub Actions CI & GitHub Pages.
- **Pure Deterministic Engine (`src/engine/`):** Zero React, DOM, storage, network, clock (`Date.now` / `new Date`), randomness (`Math.random`), or locale-dependent calls—enforced by both ESLint rules and an AST/import purity test (`tests/invariants/engine-purity.test.ts`). Same input always produces deep-equal output.
- **Length-Preserving Folding & Quote Guard:** `foldForMatching()` normalises curly quotes, zero-width characters, and non-breaking spaces without changing UTF-16 string length, so every matcher offset slices the original pasted string verbatim (`original.slice(start, end) === quote`). `verifyFindings()` re-checks every finding and related evidence as an independent final step; any mismatch is stripped of `Confirmed` status.
- **Responsive Long-Input Handling:** Requests up to 8,000 characters run synchronously in `useMemo`; longer texts (up to 50,000 characters) run off the main thread in `src/worker/analyze.worker.ts`.
- **Privacy & Security by Design:** All text renders via React text nodes (`dangerouslySetInnerHTML`, `eval`, `new Function` banned by ESLint). Production builds inject a strict Content Security Policy (`default-src 'self'`, zero third-party requests), and `localStorage` remains completely empty unless the user explicitly enables autosave.
- **Measured Quality Metrics:**
  - **436 automated tests passing across 34 test suites** (`pnpm check`).
  - **40-request regression corpus (`tests/corpus/requests.json`):** `100%` quote accuracy, `0` false Confirmed / invented facts, `100%` key-decision coverage, `100%` notice accuracy, `>= 90%` vague-term recall.
  - **20 unseen requests (`tests/invariants/unseen.test.ts`):** `0` guard failures and `>= 90%` recall on untouched requests.

---

## 4. What Changed From the Round 1 Plan

1. **All six project types delivered in Round 2:** Our Round 1 plan committed to `website` and `app` checklists in Round 2 and the remaining types in Round 3. Because checklists live cleanly in JSON (`src/rules/checklists/`), all six project types (`website`, `app`, `branding`, `video`, `writing`, and `general` fallback) are already active and tested.
2. **Web Worker for long tenders:** To guarantee our Round 1 responsiveness target on 3,000+ word tenders (up to 50,000 characters), we added a dedicated module Web Worker (`src/worker/analyze.worker.ts`) with synchronous fallback.
3. **Self-hosted variable fonts under strict CSP:** Replaced external font loading with bundled `@fontsource-variable` packages so the app works 100% offline with zero third-party network requests.
4. **Early foundation for Round 3 tracks:** Source tracking (`SourceId`), client questionnaire validation, visual style previews, scope-guard diffing, and the Manifest V3 side-panel scaffold are already wired on the shared engine for final Round 3 usability testing and polish.

---

## 5. The Three Named Round 3 Improvements

1. **Browser extension (Manifest V3 side panel):** Reviews selected text or main page text on the current tab using the same pure engine and minimal `activeTab`, `scripting`, and `sidePanel` permissions—with clear plain-language notices and a paste fallback on restricted browser pages, PDFs, and canvas editors.
2. **Client clarification link and visual style chooser:** Packs selected open questions into a `#c=` URL fragment compressed with `lz-string` and tied to the brief via Web Crypto SHA-256 (zero server storage). Gives non-technical clients a step-by-step validated questionnaire (date, single choice, multi-choice, short text, `"Not sure yet"`) plus a live miniature CSS/SVG website style chooser across 6 axes (648 combinations), producing a verified `BR1.` reply code/file that merges answers back as `Confirmed · client reply`.
3. **Scope-change guard with client contradiction detector:** Locks the approved brief as immutable Version 1, compares follow-up client messages by normalised subject and value (page counts, deadlines, budgets, durations, platforms, and included/excluded features), alerts on contradictions with side-by-side verbatim quotes before anything changes, and lets the developer accept into Version 2, keep Version 1, or copy a drafted clarification question and Markdown change note.

---

## 6. Individual Member Role Lines (One Entry per Member)

Each member copies their own block below when submitting their individual Round 2 entry:

- **1. Mohammed Aadhil — Product and research lead (Role A, Team Lead, SSN College of Engineering):**  
  *Defined the three-way Confirmed/Unclear/Missing review workflow, authored the plain-language label explanations, client question templates and six realistic sample requests, validated outputs against sample briefs, and prepared the Round 2 project update and demo flow.*

- **2. S. Mirthula Fernando — Analysis engine lead (Role B, SSN College of Engineering):**  
  *Built the pure deterministic TypeScript analysis pipeline (`src/engine/`): length-preserving text folding, sentence/bullet segmentation, weighted project-type detection, the nine rule-driven matchers, overlap resolution, the independent quote-verification guard, and the confirmed-only brief/checklist/question generators.*

- **3. Ligitha S — Front-end lead (Role C, SSN College of Engineering):**  
  *Built the accessible pale/dark workspace UI (`src/ui/`): reusable token-driven primitives, the composer with short-input guidance, original-text highlight viewer with card linking, filterable review cards, editable draft brief/checklist/questions tabs, clipboard/Markdown/text exports, print stylesheet, and opt-in autosave.*

- **4. Monika S — Extension and delivery lead (Role D, RMK Engineering College):**  
  *Set up the Vite/TypeScript/pnpm scaffold, strict ESLint purity and security guardrails, Content Security Policy injection, GitHub Actions CI and GitHub Pages deployment workflows, Web Worker integration, and the Manifest V3 side-panel extension build pipeline.*

- **5. Shunmathi M — Rules and QA lead (Role E, RMK Engineering College):**  
  *Authored the JSON rule lexicons (60+ vague terms, deliverables, quantities, dates, 45 features/platforms, negations, responsibilities, hedges) and six project-type checklists, built the 40-request regression corpus and 20-request unseen evaluation, and wrote property/invariant, ReDoS, and axe accessibility test suites.*

- **6. Thuyilan VJ — Client link and style chooser lead (Role F, Shiv Nadar University):**  
  *Designed the `BR1.` URL-fragment link and reply schema with `lz-string` compression and SHA-256 integrity hashing, built the validated step-by-step client questionnaire, and created the pure CSS/SVG miniature live style chooser across all six visual axes (648 combinations).*
