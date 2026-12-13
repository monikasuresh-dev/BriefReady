# BriefReady Accessibility Verification

## Screen-reader script (NVDA / VoiceOver)

1. Land on `Let's make it clear.` (`<h1>`), Tab to `Client project request` textarea.
2. Paste request, press `Ctrl+Enter` -> focus moves to `Request review` (`<h1>`), live region announces `Review ready: n confirmed, n unclear, n missing.`
3. Tab through `FilterChips` (`aria-pressed`), `FindingCard`s, and `Tabs` (`Brief`, `Checklist`, `Questions` with arrow keys).
4. In Scope guard, trigger a conflict -> `role="alert"` contradiction banner is focused and announced before decision controls.

## Status

- Automated axe checks: `tests/e2e/journey.spec.ts` / Phase 20 Playwright run (pending browser execution in CI).
- Manual NVDA / VoiceOver run: pending human screen-reader check.
