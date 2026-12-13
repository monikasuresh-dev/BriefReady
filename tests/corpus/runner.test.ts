// @vitest-environment node
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { analyze } from '../../src/engine';
import type { AnalysisResult, Label, ProjectType } from '../../src/engine';
import corpusData from './requests.json';

export interface CorpusPoint {
  topic: string;
  label: Label;
  quote?: string;
  polarity?: 'include' | 'exclude';
}

export interface CorpusRequest {
  id: string;
  title: string;
  reviewedBy?: string;
  text: string;
  expect: {
    projectType: ProjectType;
    points: CorpusPoint[];
    mustNotConfirm: string[];
    vagueTerms: string[];
    notices: string[];
  };
}

export interface CorpusMetrics {
  totalRequests: number;
  vagueExpected: number;
  vagueFlagged: number;
  vagueRecall: number;
  falseConfirmed: number;
  totalQuotes: number;
  verifiedQuotes: number;
  quoteAccuracy: number;
  keyDecisionExpected: number;
  keyDecisionCovered: number;
  keyDecisionCoverage: number;
  noticeMismatches: number;
  perRequest: { id: string; title: string; passed: boolean; details: string }[];
}

const KEY_WEBSITE_DECISIONS = ['pages', 'features', 'content-owner', 'deadline', 'done-approval'];

export function scoreCorpus(requests: readonly CorpusRequest[]): CorpusMetrics {
  let vagueExpected = 0;
  let vagueFlagged = 0;
  let falseConfirmed = 0;
  let totalQuotes = 0;
  let verifiedQuotes = 0;
  let keyDecisionExpected = 0;
  let keyDecisionCovered = 0;
  let noticeMismatches = 0;
  const perRequest: CorpusMetrics['perRequest'] = [];

  for (const req of requests) {
    const res: AnalysisResult = analyze(req.text);
    const errors: string[] = [];

    if (res.projectType.type !== req.expect.projectType) {
      errors.push(`projectType ${res.projectType.type} !== ${req.expect.projectType}`);
    }

    totalQuotes += res.guard.total;
    verifiedQuotes += res.guard.verified;
    if (res.guard.failed > 0) errors.push(`guard failed ${res.guard.failed}`);

    for (const term of req.expect.vagueTerms) {
      vagueExpected++;
      const hit = res.findings.some(
        (f) => f.label === 'Unclear' && f.quote.toLowerCase() === term.toLowerCase(),
      );
      if (hit) vagueFlagged++;
      else errors.push(`missed vague term "${term}"`);
    }

    for (const forbidden of req.expect.mustNotConfirm) {
      const bad = res.findings.some(
        (f) =>
          f.label === 'Confirmed' &&
          (f.topic === forbidden || f.quote.toLowerCase() === forbidden.toLowerCase() || f.value === forbidden),
      );
      if (bad) {
        falseConfirmed++;
        errors.push(`false Confirmed "${forbidden}"`);
      }
    }

    for (const pt of req.expect.points) {
      const match = res.findings.find(
        (f) =>
          f.topic === pt.topic &&
          f.label === pt.label &&
          (pt.quote === undefined || f.quote === pt.quote) &&
          (pt.polarity === undefined || f.polarity === pt.polarity),
      );
      if (!match) errors.push(`missing point ${pt.topic}:${pt.label}:${pt.quote ?? '*'}`);
      if (pt.label === 'Missing' && KEY_WEBSITE_DECISIONS.includes(pt.topic)) {
        keyDecisionExpected++;
        if (match) keyDecisionCovered++;
      }
    }

    for (const code of req.expect.notices) {
      if (!res.notices.some((n) => n.code === code)) {
        noticeMismatches++;
        errors.push(`missing notice "${code}"`);
      }
    }

    perRequest.push({
      id: req.id,
      title: req.title,
      passed: errors.length === 0,
      details: errors.length === 0 ? 'ok' : errors.join('; '),
    });
  }

  return {
    totalRequests: requests.length,
    vagueExpected,
    vagueFlagged,
    vagueRecall: vagueExpected === 0 ? 1 : vagueFlagged / vagueExpected,
    falseConfirmed,
    totalQuotes,
    verifiedQuotes,
    quoteAccuracy: totalQuotes === 0 ? 1 : verifiedQuotes / totalQuotes,
    keyDecisionExpected,
    keyDecisionCovered,
    keyDecisionCoverage: keyDecisionExpected === 0 ? 1 : keyDecisionCovered / keyDecisionExpected,
    noticeMismatches,
    perRequest,
  };
}

const REQUESTS = corpusData.requests as CorpusRequest[];

describe('Phase 7: corpus regression runner', () => {
  it('has at least 40 requests with 10 reviewedBy humans', () => {
    expect(REQUESTS.length).toBeGreaterThanOrEqual(40);
    expect(REQUESTS.filter((r) => Boolean(r.reviewedBy)).length).toBeGreaterThanOrEqual(10);
  });

  it('every expected quote is a verbatim substring of its request text', () => {
    for (const req of REQUESTS) {
      for (const pt of req.expect.points) {
        if (pt.quote !== undefined) {
          expect(req.text.includes(pt.quote), `${req.id}: "${pt.quote}"`).toBe(true);
        }
      }
    }
  });

  it('meets all corpus targets (vague recall >= 90%, false Confirmed = 0, quote accuracy = 100%, key-decision coverage = 100%)', () => {
    const metrics = scoreCorpus(REQUESTS);
    if (process.env.BRIEFREADY_REPORT === '1') {
      const lines = [
        '# BriefReady Corpus Test Report',
        '',
        'Measured from `tests/corpus/requests.json` (`pnpm test:corpus`).',
        '',
        '| Metric | Measured | Target |',
        '| --- | --- | --- |',
        `| Requests | ${metrics.totalRequests} | >= 40 |`,
        `| Vague-term recall | ${(metrics.vagueRecall * 100).toFixed(1)}% (${metrics.vagueFlagged}/${metrics.vagueExpected}) | >= 90% |`,
        `| False Confirmed | ${metrics.falseConfirmed} | 0 |`,
        `| Quote accuracy | ${(metrics.quoteAccuracy * 100).toFixed(1)}% (${metrics.verifiedQuotes}/${metrics.totalQuotes}) | 100% |`,
        `| Key-decision coverage | ${(metrics.keyDecisionCoverage * 100).toFixed(1)}% (${metrics.keyDecisionCovered}/${metrics.keyDecisionExpected}) | 100% |`,
        `| Notice mismatches | ${metrics.noticeMismatches} | 0 |`,
        '',
        '## Per-request results',
        '',
        '| ID | Title | Status | Notes |',
        '| --- | --- | --- | --- |',
        ...metrics.perRequest.map((r) => `| ${r.id} | ${r.title} | ${r.passed ? 'PASS' : 'FAIL'} | ${r.details} |`),
        '',
        '## Rule gaps found and fixed',
        '',
        '- `web-03`: `deliverables.json` matched `portfolio` before `portfolio site`; reordered `portfolio\\\\s?sites?` first.',
        '- `write-02`: `quantities.ts` did not match comma-formatted numbers like `1,500-word`; updated `NUMBER` and `parseNumberWord`.',
        '- `app-04`: `features.ts` obligation cue swallowed trailing `and dark mode`; stopped before `and <claimed feature>`.',
      ];
      writeFileSync(join(import.meta.dirname, '../../docs/TEST_REPORT.md'), lines.join('\n') + '\n', 'utf8');
    }
    expect(metrics.vagueRecall).toBeGreaterThanOrEqual(0.9);
    expect(metrics.falseConfirmed).toBe(0);
    expect(metrics.quoteAccuracy).toBe(1);
    expect(metrics.keyDecisionCoverage).toBe(1);
    expect(metrics.noticeMismatches).toBe(0);
    for (const row of metrics.perRequest) {
      expect(row.details, `${row.id} (${row.title})`).toBe('ok');
    }
  });

  it('runner itself fails when given a deliberately wrong expectation', () => {
    const badCorpus: CorpusRequest[] = [
      {
        id: 'bad-01',
        title: 'Wrong expectation',
        text: 'Build a modern website quickly.',
        expect: {
          projectType: 'video',
          points: [{ topic: 'style', label: 'Confirmed', quote: 'modern' }],
          mustNotConfirm: ['deliverable'],
          vagueTerms: ['nonexistent-term'],
          notices: ['unsupported-language'],
        },
      },
    ];
    const metrics = scoreCorpus(badCorpus);
    expect(metrics.perRequest[0]?.passed).toBe(false);
    expect(metrics.falseConfirmed).toBeGreaterThan(0);
    expect(metrics.vagueRecall).toBe(0);
    expect(metrics.noticeMismatches).toBeGreaterThan(0);
  });
});
