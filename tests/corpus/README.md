# BriefReady Request Corpus

This folder holds the regression corpus (`requests.json`) and the scoring runner (`runner.test.ts`).

## How to add a request

1. Append a new entry to `requests.json` with a unique `id`, `title`, `text`, and `expect`:
   - `projectType`: one of `website`, `app`, `branding`, `video`, `writing`, `general`.
   - `points`: expected findings `{ topic, label, quote?, polarity? }` derived from the Round 1 definitions in `AGENTS.md` (A1–A2).
   - `mustNotConfirm`: topics or quotes that must never be labelled `Confirmed`.
   - `vagueTerms`: exact vague terms present in `text` that must be flagged `Unclear`.
   - `notices`: expected notice codes (`too-short`, `unsupported-language`, `truncated`, `general-checklist`).
2. Write expectations from the definitions **before** running the engine. Never copy engine output into expectations.
3. Run `pnpm test:corpus` to verify all targets (vague recall >= 90%, false Confirmed = 0, quote accuracy = 100%, key-decision coverage = 100%).
