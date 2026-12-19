# BriefReady Testing Guide

## Test pyramid

1. **Unit & matcher tests** (`src/**/*.test.ts`): table-driven tests for normalisation, segmentation, language notices, project type scoring, all 9 matchers, missing decisions, generators, client link codec, reply merge, and scope guard.
2. **Rule validation** (`tests/rules/rules.test.ts`): verifies unique IDs, required fields, and valid `giu` regex compilation across every JSON file in `src/rules/`.
3. **Invariant & ReDoS tests** (`tests/invariants/`): `fast-check` property tests for I1 (no invented facts), I2 (quote integrity), I3 (determinism), I9 (engine purity import scan), CSP build check, and 100,000-character ReDoS budgets.
4. **Corpus regression** (`tests/corpus/runner.test.ts`): scores 40+ realistic requests against hand-written expectations (`>= 90%` vague recall, `0` false Confirmed, `100%` quote accuracy, `100%` key-decision coverage).
5. **End-to-end & accessibility** (`tests/e2e/*.spec.ts`): Playwright tests for smoke, main journey, client round trip, scope guard, zero third-party network requests, and `@axe-core/playwright`.

## Commands

- `pnpm test` — run all unit, invariant, rules, and corpus tests
- `pnpm test:corpus` — run corpus regression suite
- `pnpm test:invariants` — run invariant and ReDoS suites
- `pnpm e2e` — run Playwright E2E suite
- `pnpm check` — typecheck, lint, test, and build

## Policy

Expectations in `tests/corpus/requests.json` are written from the Round 1 definitions (`AGENTS.md` A1–A2), never by copying engine output.

## Round 3 regression suites

Each of these fails on the Round 3 code from before the audit and passes now:

- `src/engine/perf-adversarial.test.ts`: 50,000 characters of numbers, amounts, dates and repeated tokens must be reviewed in well under 2.5 s (they took up to 80 s).
- `src/link/hardening.test.ts`: link and reply rules, size limits, answer checks, integrity hash.
- `src/engine/reply/topic-answers.test.ts`: random words are refused for every written-answer topic, real answers (including Tamil and Hindi) are accepted.
- `src/engine/generate/export-safety.test.ts`: hostile text cannot change the structure of an export; edited and custom questions are exported.
- `src/store/sanitize.test.ts`: damaged saved data loads without crashing.
- `src/audit-regressions.test.tsx`: cross-project isolation, forged links, corrected replies, answers surviving a type change, scope-guard versions, delete confirmation, two-tab saving, review watchdog, finding pagination.
- `tests/e2e/round3.spec.ts`: the same journeys in a real browser, plus phone layout, bad input and refreshes. It also fails the run on any console error or request to another site.
