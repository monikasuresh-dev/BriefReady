# BriefReady

**From a vague client project request to a clear, editable brief — without guessing.**

BriefReady is a 100% browser-local web app (and Manifest V3 side-panel extension) built by **Team Vedalams** for freelancers and small teams. Paste an email or chat request to separate what the client **Confirmed**, what is **Unclear**, and what key decisions are **Missing**—then export an editable draft brief, deliverables checklist, ranked questions, or a zero-server client clarification link with a live visual style chooser.

## Three Code-Enforced Promises

1. **Nothing is invented (`I1`):** Brief fields and checklist items are generated exclusively from guard-verified `Confirmed` findings. Everything else reads `To be confirmed`.
2. **Everything is traceable (`I2`):** Every `Confirmed` and `Unclear` point quotes the client's exact words at verified UTF-16 offsets (`original.slice(start, end) === quote`).
3. **Private & human-led (`I5–I7`):** Zero servers, zero accounts, zero analytics, zero third-party requests, and zero runtime AI. Strictly enforced by Content Security Policy (`default-src 'self'`) and opt-in-only local autosave.

## Quick Start

Requires **Node.js >= 22** and **pnpm**.

```bash
pnpm install
pnpm dev            # start local dev server
pnpm check          # typecheck + lint + all Vitest suites + production build
pnpm build:extension # build Manifest V3 Chrome side-panel extension into dist-extension/
pnpm e2e            # run Playwright end-to-end & zero-network checks
```

## Architecture

```mermaid
flowchart LR
  Input["Input\n(Paste · 6 Samples · Extension · Client Reply)"] --> Store["Store & Web Worker\n(src/store · src/worker)"]
  Store --> Engine["Pure Deterministic Engine\n(src/engine + src/rules JSON)"]
  Engine --> Guard["Quote-Verification Guard\n(src/engine/guard.ts)"]
  Guard --> UI["Accessible Pale/Dark UI\n(Review · Draft · Client Link · Scope Guard)"]
```

- `src/engine/` — Pure TypeScript analysis pipeline (segmentation, project-type scoring, 9 matchers, missing-decision checklists, quote guard, brief/checklist/question generators, reply merge, and scope-change contradiction detector).
- `src/rules/` — Declarative JSON lexicons and checklists across 6 project types (`website`, `app`, `branding`, `video`, `writing`, `general`).
- `src/link/` — Zero-server `BR1.` URL-fragment codec (`lz-string` + Web Crypto SHA-256) and `.briefready.json` backup files.
- `src/ui/` — Accessible React 19 + Tailwind v4 interface (`review/`, `draft/`, `client/`, `link/`, `guard/`, `primitives/`, `shell/`).
- `extension/` — Manifest V3 Chrome side-panel extension (`activeTab`, `scripting`, `sidePanel` only).

## Documentation

- [Round 2 Updated Project PDF](docs/PROJECT_UPDATE.pdf) · [Round 2 Submission Package](docs/ROUND2_SUBMISSION.md) · [Updated Project Markdown](docs/PROJECT_UPDATE.md)
- [Measured Test Report (`34` suites · `436` tests)](docs/TEST_REPORT.md) · [Disclosures & Open-Source Licences](DISCLOSURES.md)
- [Architecture & Guard](docs/ARCHITECTURE.md) · [Rules Guide](docs/RULES.md) · [Testing Guide](docs/TESTING.md)
- [Features Matrix](docs/FEATURES.md) · [Browser Extension Guide](docs/EXTENSION.md) · [3-Minute Demo Script](docs/DEMO_SCRIPT.md)
- [Accessibility](docs/ACCESSIBILITY.md) · [Usability Protocol](docs/USABILITY.md) · [Changes From Round 1 Plan](docs/CHANGES_FROM_PLAN.md)
