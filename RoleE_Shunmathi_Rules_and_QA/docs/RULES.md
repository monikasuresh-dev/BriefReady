# BriefReady Rules Guide

All rule wording, patterns, reasons, and client questions live in JSON files under `src/rules/`. Matchers in `src/engine/matchers/` compile those patterns once at module load with `giu` flags and never hard-code user-facing wording.

## How to add a vague term

1. Open `src/rules/vague-terms.json` and add an entry to `entries` with a unique `id`, `term` (regex fragment without word boundaries), `kind`, `topic`, `priority`, `reason`, and `question`.
2. Add a table-driven test case in `src/engine/matchers/matchers-phase3.test.ts` verifying the expected `label`, `topic`, and verbatim `quote`.
3. Run `pnpm test` (or `pnpm vitest run --environment node tests/rules`).

## Negation scope (`src/rules/negations.json`)

The `negations` matcher runs **first** in the pipeline and reserves matched spans so `features` does not also emit them as requested features:

- **Negators:** `no`, `not`, `without`, `don't need`, `do not need`, `doesn't need`, `won't need`, `no need for`, `skip`, `exclude`, `excluding`, `never`, `not required`.
- **Scope:** Starts immediately after the negator and scans up to **4 tokens** within the same segment, stopping early at `.`, `;`, `,`, or `but`.
- **Known vs unknown:**
  - `"No login needed."` -> `Confirmed` exclusion (`polarity: "exclude"`, `topic: "features"`, `value: "login"`, `quote: "No login needed"`).
  - `"No animations."` -> `Confirmed` exclusion (`polarity: "exclude"`, `topic: "features"`, `value: undefined`, `quote: "No animations"`).
- **Ignored idioms:** `ignorePhrases` (such as `"not sure"`, `"no later than"`, `"no problem"`) are skipped so hedges and date cues are not misclassified as exclusions.

## Hedging (`src/rules/hedges.json`)

The `hedges` matcher runs after `vagueTerms`. When a hedge phrase (such as `maybe`, `might`, `if possible`, `nice to have`, `optional`, `TBD`, `not sure`) appears in the **same segment** as a `Confirmed` finding of category `feature`, `deliverable`, `constraint`, or `date`:

- The finding is downgraded to `Unclear`.
- Its `reason` is extended with `Hedged with “<hedge>”.`
- The hedge quote and offsets are appended to `related[]` and verified by the quote guard.

Example: `"Include a blog if possible."` -> `blog` becomes `Unclear` with `related: [{ quote: "if possible", ... }]`.

## Conflicts (`src/rules/question-templates.json`)

The `conflicts` matcher runs **last** among matchers and flags three contradiction patterns without inventing facts:

1. **Simple scope vs complex features:** A scope word (`simple`, `basic`, `small`, `minimal`, `lightweight`) alongside **3 or more** `Confirmed` `include` features marked `complex: true` in `src/rules/features.json` emits an `Unclear` finding (`topic: "scope"`) with up to 3 feature quotes in `related[]`.
2. **Inclusion vs exclusion of the same subject:** E.g. `"a contact form, shop and login but no login"` or `"No login needed. Users should have user accounts."` (both map to feature id `login`). Emits an `Unclear` conflict finding quoting both and downgrades both originals to `Unclear`.
3. **Conflicting confirmed values for a single-valued subject:** E.g. `"We need 5 pages. Actually make it 3 pages."` or two different confirmed deadlines (`"15 January"` and `"20 February"`). Emits an `Unclear` conflict finding quoting both and downgrades both originals to `Unclear`.

## How to add a checklist decision (`src/rules/checklists/*.json`)

1. Open the checklist JSON for the project type (`website.json`, `app.json`, `branding.json`, `video.json`, `writing.json`, or `general.json`).
2. Add a decision object to `decisions` with: `id`, `label`, `priority` (`Blocking`, `Important`, or `Nice to know`), `coveredByTopics` (list of finding topics or `features:<id>`), optional `cues` (`{ id, pattern, label, value? }`), `reason`, and `question` (max 25 words, ending with `?`).
3. Add a test case in `src/engine/missing.test.ts` and run `pnpm vitest run --environment node src/engine tests/rules`.

## Changelog

- **Phase 7 (`web-03`):** Reordered `portfolio\\s?sites?` before `portfolios?` in `src/rules/deliverables.json` so `"portfolio site"` matches as a full phrase.
- **Phase 7 (`write-02`):** Added comma-thousands support (`1,500-word`) in `src/engine/matchers/quantities.ts` and `parseNumberWord`.
- **Phase 7 (`app-04`):** Stopped obligation-cue capture before `and <known feature>` in `src/engine/matchers/features.ts`.


