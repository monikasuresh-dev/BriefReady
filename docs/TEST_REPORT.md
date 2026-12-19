# BriefReady Corpus & Automated Test Report

Measured via `pnpm check` (**46 test files, 910 tests passing**, plus 26 browser end-to-end tests) and `tests/corpus/requests.json` (`pnpm test:corpus`).

| Metric | Measured | Target |
| --- | --- | --- |
| Full automated test suite (`pnpm check`) | **46 test files · 910 tests passing** (+ 26 Playwright tests) | Green CI |
| Corpus requests (`tests/corpus/requests.json`) | 40 | >= 40 |
| Vague-term recall | 100.0% (23/23) | >= 90% |
| False Confirmed / Invented facts | 0 (200 `fast-check` runs + 40 corpus) | 0 |
| Quote accuracy | 100.0% (640/640, 0 guard failures) | 100% |
| Key-decision coverage when absent | 100.0% (6/6 project types) | 100% |
| Unseen 20-request check (`tests/invariants/unseen.test.ts`) | 0 guard failures, >= 90% recall | Honest check |
| Accessibility (`vitest-axe`, pale & dark) | 0 serious/critical violations | 0 |
| Notice mismatches | 0 | 0 |

## Per-request results

| ID | Title | Status | Notes |
| --- | --- | --- | --- |
| web-01 | Worked example | PASS | ok |
| web-02 | Bakery website | PASS | ok |
| web-03 | Portfolio site with vague pages | PASS | ok |
| web-04 | Complete website brief | PASS | ok |
| web-05 | E-commerce shop | PASS | ok |
| web-06 | Multi-line email request | PASS | ok |
| web-07 | Bullet list website | PASS | ok |
| app-01 | Conflicting app request | PASS | ok |
| app-02 | iOS and Android Flutter app | PASS | ok |
| app-03 | Web app with API | PASS | ok |
| app-04 | App with unknown obligation | PASS | ok |
| app-05 | App with App Store and Figma | PASS | ok |
| brand-01 | Logo with concepts | PASS | ok |
| brand-02 | Brand identity package | PASS | ok |
| brand-03 | Vague logo request | PASS | ok |
| brand-04 | Branding with business card | PASS | ok |
| vid-01 | Explainer video | PASS | ok |
| vid-02 | Instagram reel | PASS | ok |
| vid-03 | Video with music | PASS | ok |
| vid-04 | Short video missing details | PASS | ok |
| write-01 | Blog post 800 words | PASS | ok |
| write-02 | Whitepaper with revisions | PASS | ok |
| write-03 | Newsletter copy | PASS | ok |
| write-04 | Ebook vague | PASS | ok |
| gen-01 | General unclear project | PASS | ok |
| gen-02 | General consulting | PASS | ok |
| gen-03 | General with budget | PASS | ok |
| edge-01 | Login conflict | PASS | ok |
| edge-02 | Page count conflict | PASS | ok |
| edge-03 | WhatsApp style message | PASS | ok |
| edge-04 | ALL CAPS request | PASS | ok |
| edge-05 | Missing capitals and typos | PASS | ok |
| edge-06 | Hinglish request | PASS | ok |
| edge-07 | Tamil request | PASS | ok |
| edge-08 | Hindi request | PASS | ok |
| edge-09 | Very short input | PASS | ok |
| edge-10 | Emoji before matches | PASS | ok |
| edge-11 | Repeated vague phrases | PASS | ok |
| edge-12 | Deliverable or conflict | PASS | ok |
| edge-13 | 3000 word tender | PASS | ok |

## Rule gaps found and fixed

- `web-03`: `deliverables.json` matched `portfolio` before `portfolio site`; reordered `portfolio\\s?sites?` first.
- `write-02`: `quantities.ts` did not match comma-formatted numbers like `1,500-word`; updated `NUMBER` and `parseNumberWord`.
- `app-04`: `features.ts` obligation cue swallowed trailing `and dark mode`; stopped before `and <claimed feature>`.
