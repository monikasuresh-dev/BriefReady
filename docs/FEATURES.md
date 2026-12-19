# BriefReady Features

| Feature | Status | Proof |
| --- | --- | --- |
| Paste input with original wording highlighted | Done | `src/ui/review/HighlightedText.tsx` |
| Extraction of deliverables, features, constraints, dates, responsibilities | Done | `src/engine/matchers/` |
| Confirmed, Unclear, Missing labels with quote and plain reason | Done | `src/engine/types.ts`, `src/ui/review/FindingCard.tsx` |
| Vague-term detector (60+ rules) | Done | `src/rules/vague-terms.json` |
| Missing-decision detector from 6 project-type checklists | Done | `src/engine/missing.ts`, `src/rules/checklists/` |
| Editable confirmed-only brief & checklist | Done | `src/ui/draft/BriefTab.tsx`, `ChecklistTab.tsx` |
| Ranked client questions, copy one or all | Done | `src/engine/generate/questions.ts`, `QuestionsTab.tsx` |
| Copy, `.txt` / `.md` download, print | Done | `src/ui/draft/ExportBar.tsx`, `src/index.css` |
| Six one-click sample requests | Done | `src/samples.ts`, `src/samples.test.ts` |
| Conflict & negation checks | Done | `src/engine/matchers/negations.ts`, `conflicts.ts` |
| Optional autosave with Clear all data | Done | `src/store/autosave.ts`, `src/ui/draft/DraftPane.tsx` |
| Quote-verification guard & determinism | Done | `src/engine/guard.ts`, `tests/invariants/invariants.test.ts` |
| Client clarification link + mandatory reply-code copy before returning to import + reply import (Round 3) | Done | `src/link/`, `src/ui/client/ClientApp.tsx`, `src/ui/link/ClientLinkPane.tsx`, `src/engine/reply/merge.ts` |
| Scope-change guard + contradiction detector (Round 3) | Done | `src/engine/scope/`, `src/ui/guard/` |
| Rename projects and keep chosen names through autosave | Done | `src/ui/shell/Sidebar.tsx`, `src/App.tsx`, `src/store/autosave.ts` |
| Manifest V3 browser extension side panel (Round 3) | Done | `extension/` |
