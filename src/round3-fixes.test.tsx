import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import App from './App';
import { analyze } from './engine';
import { mergeReply } from './engine/reply/merge';
import { compareToVersion } from './engine/scope/diff';
import { lockVersion } from './engine/scope/lock';
import { acceptChanges } from './engine/scope/version';
import { singleVersionMarkdown } from './ui/guard/ScopeGuardPane';

afterEach(() => {
  window.localStorage.clear();
  window.location.hash = '';
});

describe('Round 3 feedback & organizer resilience regression suite', () => {
  it('flags bare "quick" as an unclear time word just like "quickly" (#1)', () => {
    const res = analyze('Need a quick website for our studio.');
    const quickFinding = res.findings.find((f) => f.label === 'Unclear' && f.quote.toLowerCase() === 'quick');
    expect(quickFinding).toBeDefined();
    expect(quickFinding?.topic).toBe('deadline');
  });

  it('detects "under 5k" as a Confirmed budget and suppresses vague "cheap" budget cards (#17)', () => {
    const res = analyze('Build a cheap website for our shop, budget under 5k.');
    const budgetBrief = res.brief.find((b) => b.key === 'budget');
    expect(budgetBrief?.status).toBe('confirmed');
    expect(budgetBrief?.value.toLowerCase()).toContain('under 5k');

    const cheapBudgetFindings = res.findings.filter((f) => f.topic === 'budget' && f.label === 'Unclear');
    expect(cheapBudgetFindings).toEqual([]);
    expect(res.questions.some((q) => q.topic === 'budget')).toBe(false);
  });

  it('includes both Android app and iOS app in Deliverable for "Android and iOS app" (#18)', () => {
    const res = analyze('Build a landing page. Also make an Android and iOS app.');
    const deliv = res.brief.find((b) => b.key === 'deliverable' || b.key === 'deliverables');
    expect(deliv?.value).toContain('Android app');
    expect(deliv?.value).toContain('iOS app');
  });

  it('flags scope & rush contradictions, formats readable feature labels, and avoids double-counting "admin" (#19, #20)', () => {
    const res = analyze(
      'Build a simple one-page website with user login, a blog, an online shop with online payments, and an admin dashboard. Also make an Android and iOS app. Need it in 2 days under 5k.',
    );

    const conflicts = res.findings.filter((f) => f.ruleId.startsWith('conflict:'));
    expect(conflicts.some((f) => f.ruleId === 'conflict:simple-complex')).toBe(true);
    expect(conflicts.some((f) => f.ruleId === 'conflict:rush-complex')).toBe(true);

    const featureBrief = res.brief.find((b) => b.key === 'features' || b.key === 'core-features');
    expect(featureBrief?.value).toContain('Online shop');
    expect(featureBrief?.value).toContain('Admin dashboard');
    expect(featureBrief?.value).not.toContain('online-shop');
    expect(featureBrief?.value).not.toContain('admin-dashboard');

    // "admin" inside "admin dashboard" must not be double-counted as a separate Confirmed user-roles finding
    const doubleCountedAdminRole = res.findings.find(
      (f) => f.topic === 'user-roles' && f.quote.toLowerCase() === 'admin',
    );
    expect(doubleCountedAdminRole).toBeUndefined();
  });

  it('Scope Guard ignores repeated unchanged text, baselines against Version 2, and exports complete v2 document (#2, #4)', () => {
    const originalText = 'Build a modern 5-page website for $3,000 by 2027-05-01.';
    const base = analyze(originalText);
    const v1 = lockVersion(base, {}, { id: 'v1', lockedAt: '2026-12-17T00:00:00Z' });

    // Pasting the exact same request + one new feature only flags the new feature, not repeated text (#2)
    const repeatedPlusNew = `${originalText} Also include a blog.`;
    const diff1 = compareToVersion(v1, repeatedPlusNew, 1);
    expect(diff1.items.map((i) => i.subject)).toEqual(['features:blog']);

    // Accept change -> Version 2
    const v2 = acceptChanges(v1, diff1.items, repeatedPlusNew, 'later:1', '2026-12-17T01:00:00Z');
    expect(v2.version).toBe(2);

    // Version 2 exports complete Approved Brief document, not just change count (#4)
    const v2Md = singleVersionMarkdown(v2);
    expect(v2Md).toContain('Locked Version 2');
    expect(v2Md).toContain('## Approved Brief');
    expect(v2Md).toContain('5 pages');
    expect(v2Md).toContain('Blog');

    // Comparing a new contradiction against Version 2 uses Version 2 as baseline, not Version 1 (#4)
    const diff2 = compareToVersion(v2, 'Actually make it 8 pages and add a newsletter.', 2);
    const pagesConflict = diff2.items.find((i) => i.subject === 'pages');
    expect(pagesConflict?.kind).toBe('conflict');
    expect(pagesConflict?.summary).toContain('Version 2');
    expect(pagesConflict?.summary).not.toContain('Version 1');
    // Blog was already accepted in Version 2, so adding newsletter does not re-flag blog
    expect(diff2.items.some((i) => i.subject === 'features:newsletter')).toBe(true);
  });

  it('preserves verified client replies across 2+ communication rounds without re-opening answered questions (#2, #5)', () => {
    const base = analyze('Build a modern website quickly.');
    const round1 = mergeReply(
      base,
      {
        id: 'ROUND1AA',
        h: 'h1',
        a: { q1: ['Home', 'About', 'Contact'], q2: '2027-04-10' },
      },
      { original: base.input },
      [
        { id: 'q1', topic: 'pages', t: 'multi' },
        { id: 'q2', topic: 'deadline', t: 'date' },
      ],
    );
    expect(round1.result.guard.failed).toBe(0);
    expect(round1.result.questions.some((q) => q.topic === 'pages' || q.topic === 'deadline')).toBe(false);

    // Round 2 communication passing only { original } still preserves Round 1 reply sources!
    const round2 = mergeReply(
      round1.result,
      {
        id: 'ROUND2BB',
        h: 'h2',
        a: { q1: '$4,000', q2: "I'll provide them" },
      },
      { original: round1.result.input },
      [
        { id: 'q1', topic: 'budget', t: 'text' },
        { id: 'q2', topic: 'content-owner', t: 'single' },
      ],
    );
    expect(round2.result.guard.failed).toBe(0);
    expect(round2.result.brief.find((b) => b.key === 'pages')?.status).toBe('confirmed');
    expect(round2.result.brief.find((b) => b.key === 'deadline')?.status).toBe('confirmed');
    expect(round2.result.brief.find((b) => b.key === 'budget')?.value).toBe('$4,000');
    expect(
      round2.result.questions.some((q) => ['pages', 'deadline', 'budget', 'content-owner'].includes(q.topic)),
    ).toBe(false);
  });

  it('persists Checklist custom items across tabs, selects spans directly in editor, supports multi-project sidebar, and auto-restores Scope Guard on refresh (#7, #8, #9, #10, #12, #14, #15, #16)', () => {
    const firstRender = render(<App />);

    // Load bakery sample
    fireEvent.click(screen.getByRole('button', { name: /A bakery website/i }));

    // Keep the focused export actions below the draft sections.
    expect(screen.queryByRole('button', { name: /Copy as Markdown/i })).toBeNull();
    expect(screen.queryByRole('button', { name: /Download \.txt/i })).toBeNull();
    expect(screen.queryByRole('button', { name: /^Print$/i })).toBeNull();
    const exportButton = screen.getByRole('button', { name: 'Copy all questions' });
    const draftPanel = screen.getByRole('tabpanel', { name: 'Brief' });
    expect(draftPanel.compareDocumentPosition(exportButton) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(screen.getByRole('button', { name: /Lock as version 1/i })).toBeDefined();

    // Separate review category tabs (#10)
    fireEvent.click(screen.getByRole('tab', { name: /Unclear \(\d+\)/i }));
    const showInTextButtons = screen.getAllByRole('button', { name: /Show in text/i });
    expect(showInTextButtons.length).toBeGreaterThan(0);

    // Clicking "Show in text" selects the unclear phrase directly in the editable request textarea (#2)
    fireEvent.click(showInTextButtons[0]!);
    const editor = screen.getByLabelText(/Client project request/i) as HTMLTextAreaElement;
    expect(editor.selectionEnd).toBeGreaterThan(editor.selectionStart);

    // Add custom item in Checklist -> switch to Brief -> switch back -> item still exists (#14)
    fireEvent.click(screen.getByRole('tab', { name: /Checklist/i }));
    fireEvent.change(screen.getByLabelText(/Add a custom deliverable/i), {
      target: { value: 'Instagram feed integration' },
    });
    fireEvent.click(screen.getByRole('button', { name: /^Add$/i }));
    expect(screen.getAllByText('Instagram feed integration').length).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole('tab', { name: /^Brief$/i }));
    fireEvent.click(screen.getByRole('tab', { name: /Checklist/i }));
    expect(screen.getAllByText('Instagram feed integration').length).toBeGreaterThan(0);

    // Turn on Save draft -> Lock as Version 1 -> opens Scope Guard (#7, #8, #15)
    fireEvent.click(screen.getByRole('switch', { name: /Save my draft in this browser/i }));
    fireEvent.click(screen.getByRole('button', { name: /Lock as version 1/i }));
    fireEvent.click(screen.getByRole('button', { name: /^Lock version 1$/i }));
    expect(screen.getByRole('heading', { name: 'Scope guard' })).toBeDefined();

    // Create a second project conversation via New chat -> sidebar shows both projects (#9)
    fireEvent.click(screen.getByRole('button', { name: 'New chat' }));
    fireEvent.click(screen.getByRole('button', { name: /A quick website/i }));
    expect(screen.getByText(/Projects \(2\)/i)).toBeDefined();

    // Switch back to first project -> Scope Guard button & locked v1 are intact
    const v1ProjectBtn = screen.getAllByRole('button').find((b) => b.textContent?.includes('v1'));
    expect(v1ProjectBtn).toBeDefined();
    fireEvent.click(v1ProjectBtn!);
    expect(screen.getByRole('button', { name: 'Scope guard' })).toBeDefined();

    // Unmount and re-mount App to simulate browser refresh -> Scope Guard & custom checklist survive! (#8, #15)
    firstRender.unmount();
    render(<App />);
    expect(screen.getByRole('button', { name: 'Scope guard' })).toBeDefined();
    fireEvent.click(screen.getByRole('button', { name: 'Review' }));
    fireEvent.click(screen.getByRole('tab', { name: /Checklist/i }));
    expect(screen.getAllByText('Instagram feed integration').length).toBeGreaterThan(0);
  });
});
