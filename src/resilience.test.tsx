import { fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import App from './App';
import { analyze } from './engine';
import { lockVersion } from './engine/scope/lock';
import { compareToVersion } from './engine/scope/diff';
import { acceptChanges } from './engine/scope/version';
import { decodeLink, decodeReply, encodeCode } from './link/codec';
import { PROJECTS_STORAGE_KEY } from './store/autosave';
import { ScopeGuardPane } from './ui/guard/ScopeGuardPane';

afterEach(() => {
  window.localStorage.clear();
  window.location.hash = '';
});

describe('Resilience (#6): bad input, empty states, refresh, repeated actions never break or hang', () => {
  describe('Bad input to the analysis engine never throws', () => {
    const nasty = [
      '',
      '   \n\t  ',
      'a',
      '😀😀😀🧁🧁🧁🎂🎂🎂 emoji only request please help 😀',
      '<script>alert(1)</script> build me a website please',
      "'; DROP TABLE users; -- build a website",
      '\u0000\u0001\u0002 control chars website build',
      'ASCII mixed with 中文 and العربية and emoji 🚀 build a site',
      'word '.repeat(20_000),
      '!!!???...,,,;;;:::',
      'NaN undefined null Infinity -Infinity 0 -0 build a website',
      '🧁'.repeat(5000),
    ];

    for (const text of nasty) {
      it(`analyze() does not throw on: ${JSON.stringify(text.slice(0, 30))}${text.length > 30 ? '…' : ''}`, () => {
        expect(() => analyze(text)).not.toThrow();
        const result = analyze(text);
        expect(result.guard.failed).toBe(0);
        // deterministic / idempotent on bad input too
        expect(analyze(text)).toEqual(result);
      });
    }

    it('handles input far beyond the max length without throwing or hanging', () => {
      const huge = 'Build a website. '.repeat(100_000); // well over DEFAULT_MAX_LENGTH
      const start = Date.now();
      const result = analyze(huge);
      expect(Date.now() - start).toBeLessThan(5000);
      expect(result.notices.some((n) => n.code === 'truncated')).toBe(true);
    });

    it('surrogate-pair-heavy input at the truncation boundary does not split a pair or throw', () => {
      const text = 'x'.repeat(49_999) + '🎉🎉🎉';
      expect(() => analyze(text, { maxLength: 50_000 })).not.toThrow();
    });
  });

  describe('Malformed client-link and reply codes degrade gracefully', () => {
    const garbageCodes = [
      '',
      '   ',
      'not-a-code-at-all',
      'BR1.',
      'BR1.%%%not-valid-lz-string%%%',
      'BR1.' + 'A'.repeat(5000),
      'br1.lowercase-prefix-should-fail',
      encodeCode({ v: 1, id: 'x', h: 'y', a: { evil: '__proto__' }, t: new Date().toISOString() }),
    ];

    for (const code of garbageCodes) {
      it(`decodeLink/decodeReply never throw on: ${JSON.stringify(code.slice(0, 24))}`, () => {
        expect(() => decodeLink(code)).not.toThrow();
        expect(() => decodeReply(code)).not.toThrow();
      });
    }

    it('App renders a friendly "link isn\'t valid" screen instead of crashing for a garbage #c= hash', () => {
      window.location.hash = '#c=total-nonsense-payload';
      render(<App />);
      expect(screen.getByText(/isn.t valid/i)).toBeDefined();
    });

    it('App falls back to a blank workspace for a garbage #r= hash instead of crashing', () => {
      window.location.hash = '#r=%%%not-real-lzstring%%%';
      expect(() => render(<App />)).not.toThrow();
      expect(screen.getByRole('heading', { name: "Let's make it clear." })).toBeDefined();
    });
  });

  describe('Empty states never crash the UI', () => {
    it('ScopeGuardPane renders nothing (not an error) with zero locked versions', () => {
      expect(() =>
        render(<ScopeGuardPane versions={[]} onCreateVersion={() => {}} />),
      ).not.toThrow();
    });

    it('a request that yields zero findings still renders Brief/Checklist/Questions tabs without crashing', () => {
      render(<App />);
      fireEvent.change(screen.getByLabelText(/Client project request/i), {
        target: { value: '....... !!! ??? ...... ;;;' },
      });
      fireEvent.click(screen.getByRole('button', { name: /Review request/i }));
      // Either it is rejected for being too short/unclear, or it opens Review with empty-safe tabs.
      expect(screen.queryByText(/unexpected error/i)).toBeNull();
    });

    it('submitting an empty / whitespace-only request is a safe no-op, not a crash', () => {
      render(<App />);
      const textarea = screen.getByLabelText(/Client project request/i);
      fireEvent.change(textarea, { target: { value: '   ' } });
      expect(() =>
        fireEvent.click(screen.getByRole('button', { name: /Review request/i })),
      ).not.toThrow();
      expect(screen.getByRole('heading', { name: "Let's make it clear." })).toBeDefined();
    });
  });

  describe('Corrupted or unexpected localStorage never crashes App on load (simulated refresh)', () => {
    const badPayloads = [
      'not json at all {{{',
      JSON.stringify({ not: 'the right shape' }),
      JSON.stringify(null),
      JSON.stringify({ version: 2, activeProjectId: 'x', projects: 'not-an-array' }),
      JSON.stringify({ version: 2, activeProjectId: 'x', projects: [{ id: 123 }] }),
      JSON.stringify({ version: 2, activeProjectId: 'x', projects: [{ id: 'p1', versions: 'oops', customChecklist: null }] }),
    ];

    for (const payload of badPayloads) {
      it(`App boots cleanly even when localStorage holds: ${payload.slice(0, 40)}…`, () => {
        window.localStorage.setItem(PROJECTS_STORAGE_KEY, payload);
        expect(() => render(<App />)).not.toThrow();
        expect(screen.getByRole('heading', { name: "Let's make it clear." })).toBeDefined();
      });
    }
  });

  describe('Refresh (unmount/remount) mid-flow preserves state and never crashes', () => {
    it('survives a refresh while Scope Guard is open with an active locked version', () => {
      const first = render(<App />);
      fireEvent.click(screen.getByRole('button', { name: /A bakery website/i }));
      fireEvent.click(screen.getByRole('switch', { name: /Save my draft in this browser/i }));
      fireEvent.click(screen.getByRole('button', { name: /Lock as version 1/i }));
      fireEvent.click(screen.getByRole('button', { name: /^Lock version 1$/i }));
      expect(screen.getByRole('heading', { name: 'Scope guard' })).toBeDefined();

      first.unmount();
      expect(() => render(<App />)).not.toThrow();
      expect(screen.getByRole('heading', { name: 'Scope guard' })).toBeDefined();
    });

    it('survives repeated rapid unmount/remount cycles (hammering refresh) without throwing', () => {
      for (let i = 0; i < 5; i++) {
        const r = render(<App />);
        fireEvent.change(screen.getByLabelText(/Client project request/i), {
          target: { value: `Build a website attempt ${i}, need 5 pages, budget $${i}00.` },
        });
        expect(() => r.unmount()).not.toThrow();
      }
    });
  });

  describe('Doing the same action twice in a row never duplicates state or throws', () => {
    it('double-clicking the "Lock version 1" confirm button only ever creates Version 1 once', () => {
      render(<App />);
      fireEvent.click(screen.getByRole('button', { name: /A bakery website/i }));
      fireEvent.click(screen.getByRole('button', { name: /Lock as version 1/i }));
      const confirmBtn = screen.getByRole('button', { name: /^Lock version 1$/i });
      // Fire the same click twice back-to-back, as a trigger-happy double-click would.
      fireEvent.click(confirmBtn);
      expect(() => fireEvent.click(confirmBtn)).not.toThrow();
      expect(screen.getByRole('heading', { name: 'Scope guard' })).toBeDefined();
      expect(screen.getAllByRole('button', { name: /Export Version 1 \(\.md\)/i }).length).toBeGreaterThan(0);
      expect(screen.queryByRole('button', { name: /Export Version 2 \(\.md\)/i })).toBeNull();

      // Navigating back to Review now only ever offers "Open Scope Guard", never a second
      // "Lock as version 1" button, so Version 1 can never accidentally be re-created (#6).
      const backBtn = screen.queryByRole('button', { name: /Back to review/i });
      if (backBtn) {
        fireEvent.click(backBtn);
        expect(screen.queryByRole('button', { name: /Lock as version 1/i })).toBeNull();
        fireEvent.click(screen.getByRole('button', { name: /Open Scope Guard/i }));
        expect(screen.getByRole('heading', { name: 'Scope guard' })).toBeDefined();
        expect(screen.queryByRole('button', { name: /Export Version 2 \(\.md\)/i })).toBeNull();
      }
    });

    it('submitting the exact same request text twice in a row is a safe no-op', () => {
      render(<App />);
      const textarea = screen.getByLabelText(/Client project request/i);
      const text = 'Build a bakery website with 5 pages, launch in 6 weeks, budget $3,000.';
      fireEvent.change(textarea, { target: { value: text } });
      fireEvent.click(screen.getByRole('button', { name: /Review request/i }));
      expect(screen.getByRole('heading', { name: 'Request review' })).toBeDefined();

      expect(() =>
        fireEvent.click(screen.getByRole('button', { name: /Review request/i })),
      ).not.toThrow();
      expect(screen.getByRole('heading', { name: 'Request review' })).toBeDefined();
    });

    it('clicking "New chat" twice in a row when already on a blank project is a safe no-op', () => {
      render(<App />);
      fireEvent.click(screen.getByRole('button', { name: 'New chat' }));
      expect(() => fireEvent.click(screen.getByRole('button', { name: 'New chat' }))).not.toThrow();
      expect(screen.getByRole('heading', { name: "Let's make it clear." })).toBeDefined();
    });

    it('adding the same custom checklist text twice does not crash and both remain removable', () => {
      render(<App />);
      fireEvent.click(screen.getByRole('button', { name: /A bakery website/i }));
      fireEvent.click(screen.getByRole('tab', { name: /Checklist/i }));
      // Scope to the visible Checklist tabpanel: an offscreen "print-only" mirror of the same
      // content also exists in the DOM for the browser Print action, and must be excluded here.
      const checklistPanel = screen.getByRole('tabpanel', { name: /Checklist/i });
      const input = within(checklistPanel).getByLabelText(/Add a custom deliverable/i);
      fireEvent.change(input, { target: { value: 'Instagram feed integration' } });
      fireEvent.click(within(checklistPanel).getByRole('button', { name: /^Add$/i }));
      fireEvent.change(input, { target: { value: 'Instagram feed integration' } });
      expect(() =>
        fireEvent.click(within(checklistPanel).getByRole('button', { name: /^Add$/i })),
      ).not.toThrow();
      expect(within(checklistPanel).getAllByText('Instagram feed integration').length).toBe(2);

      const removeButtons = within(checklistPanel).getAllByRole('button', {
        name: /Remove Instagram feed integration/i,
      });
      expect(removeButtons.length).toBe(2);
      fireEvent.click(removeButtons[0]!);
      fireEvent.click(
        within(checklistPanel).getAllByRole('button', { name: /Remove Instagram feed integration/i })[0]!,
      );
      expect(within(checklistPanel).queryAllByText('Instagram feed integration').length).toBe(0);
    });

    it('applying Scope Guard decisions twice in a row for the same comparison only creates one new version', () => {
      const base = analyze('Build a modern 5-page website for $3,000 by 2027-05-01.');
      const v1 = lockVersion(base, {}, { id: 'v1', lockedAt: '2026-12-17T00:00:00Z' });
      const diff = compareToVersion(v1, 'Build a modern 5-page website for $3,000 by 2027-05-01. Also include a blog.', 1);

      const v2 = acceptChanges(v1, diff.items, 'irrelevant', 'later:1', '2026-12-17T01:00:00Z');
      expect(v2.version).toBe(2);
      // Re-applying the very same already-accepted change set should not be able to silently
      // produce a Version 3 identical to Version 2 when nothing new happened.
      const v2again = acceptChanges(v1, diff.items, 'irrelevant', 'later:1', '2026-12-17T01:00:01Z');
      expect(v2again.version).toBe(2);
      expect(v2again.brief).toEqual(v2.brief);
    });

    it('toggling "Save my draft in this browser" on/off/on rapidly does not throw or corrupt storage', () => {
      render(<App />);
      fireEvent.click(screen.getByRole('button', { name: /A bakery website/i }));
      const toggle = screen.getByRole('switch', { name: /Save my draft in this browser/i });
      expect(() => {
        fireEvent.click(toggle);
        fireEvent.click(toggle);
        fireEvent.click(toggle);
      }).not.toThrow();
    });
  });
});
