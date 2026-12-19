# Architecture

BriefReady is four modules that never reach into each other's internals: **Input**, **Engine**, **Store** and **UI**.
The engine (`src/engine`) is pure TypeScript: no React, DOM, storage, network, clock or randomness (I3, I9).
Rule wording and data live in JSON under `src/rules`.

## The analyze() pipeline (A5)

`analyze(input, options)` always runs these steps in this order:

1. **Limit and notices.** Truncate at 50,000 characters (never splitting a surrogate pair) and add `truncated`.
   `language.ts` adds `too-short` (under 3 words or 10 characters) and `unsupported-language` (under 60% Latin
   letters, no letters at all, or 12+ words with under 8% common English words).
2. **Segment.** `segment.ts` returns sentences, phrases and bullets with offsets in the original string. Items are
   sorted, never overlap, never start or end with whitespace, and cover every non-whitespace character.
3. **Project type.** `projectType.ts` scores keywords from `project-types.json`. Each keyword counts at most 3 times;
   a total under 2 gives `general`; a tie goes to the type whose keyword appears first; an override wins.
4. **Matchers** (`matchers/index.ts`, fixed order). Applies the configured deterministic
   rules to identify Confirmed and Unclear findings using source evidence, rule definitions,
   and the corresponding matching logic.
5. **Resolve overlaps** (`resolve.ts`). Two findings with the same source and topic and overlapping spans are
   duplicates; Unclear beats Confirmed, then the longer span wins, then the smaller `ruleId`.
   Findings about different topics never compete, and Missing findings are untouched.
6. **Missing decisions.** Identifies important project decisions that are not explicitly
   addressed in the input and generates Missing findings for the relevant project type.
7. **Guard** (`guard.ts`). Applies the independent quote-verification process described
   in the Quote Guard section before findings are used for brief and question generation.
8. **Generate** brief, checklist and questions. Produces a structured project brief using
   confirmed information, a checklist of unresolved decisions, and clarification questions
   based on Unclear and Missing findings.

## Offsets and folding

All offsets are UTF-16 code-unit positions in the **original** string. Matchers run on `foldForMatching(text)`,
which replaces curly quotes, non-breaking spaces and zero-width characters one code unit for one code unit, so
the folded text has the same length. `String.prototype.normalize` is never used because it can change length.

## The quote guard (I2)

`verifyFindings(sources, findings)` is the independent last step. It never trusts an earlier `verified` value and
re-checks, case-sensitively and without normalisation, that `sources[source].slice(start, end) === quote` for the
main evidence and every `related` evidence. A finding fails when the range is out of bounds, an offset is not an
integer, the quote is empty (and the label is not Missing), the source is unknown, or the slice differs.
A failing finding gets `verified: false`; if it was Confirmed it becomes Unclear and its reason gains
"Its quote could not be verified, so it was not treated as confirmed." Missing findings pass only with an empty
quote and offsets of -1. Inputs are never mutated.

## Decision log

- `ids.ts` holds `findingId`, `missingId` and the locale-free comparators, so matchers can import them without a cycle.
- `resolve.ts` groups by `(source, topic)` so a deliverable and a feature on the same words can both survive.
- A keyword in `project-types.json` with a space or hyphen needs a real separator ("web site" does not match
  "website"), otherwise one word would be scored twice.
- An inline `2.` at the start of a piece is a list number, not a sentence end.
