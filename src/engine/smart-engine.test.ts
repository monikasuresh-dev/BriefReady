// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { analyze } from './analyze';
import { compareToVersion } from './scope/diff';
import { lockVersion } from './scope/lock';
import { parseAmount } from './scope/normalise';

describe('Smart engine upgrades: calendar/year validation, page lists, shorthand budgets, replacement cues', () => {
  it('never confirms past or implausible years such as 2007', () => {
    for (const input of [
      'Launch the website by 2007-05-15.',
      'Deadline is 15/01/2007.',
      'We need it live by 15 January 2007.',
    ]) {
      const res = analyze(input);
      expect(res.guard.failed).toBe(0);
      const deadline = res.findings.find((f) => f.topic === 'deadline');
      expect(deadline?.label).toBe('Unclear');
      expect(res.brief.find((b) => b.key === 'deadline')?.value).toBe('To be confirmed');
    }
  });

  it('flags impossible calendar dates (e.g. 31 February, non-leap 29 Feb) as Unclear', () => {
    for (const input of [
      'Launch by 31 February 2027.',
      'Due 2027-02-29 for launch.',
      'Deadline is 31/04/2027.',
    ]) {
      const res = analyze(input);
      expect(res.guard.failed).toBe(0);
      const deadline = res.findings.find((f) => f.topic === 'deadline');
      expect(deadline?.label).toBe('Unclear');
    }
  });

  it('recognises post-date deadline cues, duration ranges, and broad quarter/month qualifiers', () => {
    const postCue = analyze('Build a website. 20 March 2027 is our launch.');
    expect(postCue.findings.find((f) => f.topic === 'deadline')).toMatchObject({
      label: 'Confirmed',
      quote: '20 March 2027',
    });

    const durRange = analyze('Build a website within 2 to 3 weeks.');
    expect(durRange.findings.find((f) => f.topic === 'deadline')).toMatchObject({
      label: 'Unclear',
      quote: 'within 2 to 3 weeks',
    });

    const earlyMonth = analyze('Build a website by early January.');
    expect(earlyMonth.findings.find((f) => f.topic === 'deadline')).toMatchObject({
      label: 'Unclear',
      quote: 'early January',
    });

    const quarter = analyze('Launch the app in Q2 2027.');
    expect(quarter.findings.find((f) => f.topic === 'deadline')).toMatchObject({
      label: 'Unclear',
      quote: 'Q2 2027',
    });
  });

  it('extracts explicit named page lists and flags open-ended page lists as Unclear', () => {
    const exactList = analyze('Build a website with Home, About, Services and Contact.');
    expect(exactList.guard.failed).toBe(0);
    const pages = exactList.findings.find((f) => f.topic === 'pages');
    expect(pages).toMatchObject({
      label: 'Confirmed',
      quote: 'Home, About, Services and Contact',
    });
    expect(exactList.brief.find((b) => b.key === 'pages')?.value).toBe('Home, About, Services and Contact');

    const openList = analyze('Build a website with Home, About, Services, etc.');
    expect(openList.findings.find((f) => f.topic === 'pages')?.label).toBe('Unclear');
  });

  it('handles $2.5k / lakh shorthand budgets, budget ranges, and Scope Guard equivalence', () => {
    expect(parseAmount('$2.5k')).toEqual({ type: 'amount', currency: 'USD', amount: 2500 });
    expect(parseAmount('2 lakhs')).toEqual({ type: 'amount', currency: 'INR', amount: 200000 });

    const kBudget = analyze('Build a website. Budget is $2.5k.');
    expect(kBudget.findings.find((f) => f.topic === 'budget')?.label).toBe('Confirmed');

    const rangeBudget = analyze('Build a website with a budget of $1,000 - $2,000.');
    expect(rangeBudget.findings.find((f) => f.topic === 'budget')?.label).toBe('Unclear');

    // Scope guard treats "$2,500" and "$2.5k" as identical (no false conflict)
    const v1 = lockVersion(analyze('Build a website. Budget is $2,500.'), {}, { id: 'B1', lockedAt: '2026-12-13T00:00:00Z' });
    const sameCheck = compareToVersion(v1, 'Confirming budget is $2.5k.', 1);
    expect(sameCheck.items).toHaveLength(0);
  });

  it('understands "instead of X" replacement phrases in requests and Scope Guard', () => {
    const plat = analyze('Instead of WordPress, build the website on Shopify.');
    expect(plat.findings.find((f) => f.topic === 'platform-hosting' && f.polarity === 'include')?.value).toBe('Shopify');
    expect(plat.findings.find((f) => f.polarity === 'exclude')?.value).toBe('platform-wordpress');

    const v1 = lockVersion(analyze('Build a 5-page website.'), {}, { id: 'P1', lockedAt: '2026-12-13T00:00:00Z' });
    const diff = compareToVersion(v1, 'Instead of 5 pages, we want 3 pages.', 1);
    expect(diff.counts.conflict).toBe(1);
    expect(diff.items[0]).toMatchObject({ subject: 'pages', kind: 'conflict' });
  });

  it('contextualizes Unclear client questions with the client’s own verified word under 25 words', () => {
    const res = analyze('Build a modern website quickly.');
    const deadlineQ = res.questions.find((q) => q.topic === 'deadline');
    expect(deadlineQ?.text).toContain('“quickly”');
    for (const q of res.questions) {
      expect(q.text.endsWith('?')).toBe(true);
      expect(q.text.trim().split(/\s+/).length).toBeLessThanOrEqual(25);
    }
  });

  it('ignores WhatsApp chat timestamps and mobile email signatures while keeping exact offsets', () => {
    const chat = '[13/12/2026, 10:42 AM] Client: Build a 5-page website by 20 March 2027.\nSent from my iPhone';
    const res = analyze(chat);
    expect(res.guard.failed).toBe(0);

    const deadlines = res.findings.filter((f) => f.topic === 'deadline');
    expect(deadlines).toHaveLength(1);
    expect(deadlines[0]).toMatchObject({ label: 'Confirmed', quote: '20 March 2027' });

    const iosPlatform = res.findings.find((f) => f.ruleId === 'platform:platform-ios');
    expect(iosPlatform).toBeUndefined();
  });

  it('flags unbounded scope terms as Unclear and confirms branding/video format specs', () => {
    const vague = analyze('Build a web app with unlimited users, real-time sync, and works on all devices.');
    expect(vague.guard.failed).toBe(0);
    expect(vague.findings.some((f) => f.label === 'Unclear' && f.quote.toLowerCase() === 'unlimited')).toBe(true);
    expect(vague.findings.some((f) => f.label === 'Unclear' && f.quote.toLowerCase() === 'real-time')).toBe(true);
    expect(vague.findings.some((f) => f.label === 'Unclear' && f.quote.toLowerCase() === 'all devices')).toBe(true);

    const branding = analyze('Design a coffee shop logo delivered as SVG and transparent PNG.');
    expect(branding.findings.some((f) => f.label === 'Confirmed' && f.topic === 'deliverables-formats')).toBe(true);

    const video = analyze('Edit a 60 second promo video in 4K 16:9 MP4 format.');
    expect(video.findings.some((f) => f.label === 'Confirmed' && f.topic === 'format-platform')).toBe(true);
  });

  it('does not flag unrelated webpage prices or multiple amounts as project budgets', () => {
    const pricingPage = analyze(
      'Starter plan $19/month. Pro plan $49/month. Save $20 on annual billing. Free shipping over $50. Tickets are $15 each.',
    );
    expect(pricingPage.findings.filter((f) => f.topic === 'budget' && f.label !== 'Missing')).toHaveLength(0);

    const mixedPage = analyze(
      'Items on the store cost $12, $45, and $120. Our project budget is $2,500 for the redesign.',
    );
    const budgets = mixedPage.findings.filter((f) => f.topic === 'budget');
    expect(budgets).toHaveLength(1);
    expect(budgets[0]).toMatchObject({ label: 'Confirmed', quote: '$2,500' });

    const singleUncued = analyze('Build a 5-page website. $1,500.');
    const bareBudget = singleUncued.findings.find((f) => f.topic === 'budget');
    expect(bareBudget).toMatchObject({ label: 'Unclear', quote: '$1,500' });
  });
});
