// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { analyze } from './engine';
import { SAMPLES } from './samples';

describe('Phase 10: golden tests for all six samples', () => {
  it('sample 1 (quick-website): matches A1 table and Phase 6 brief', () => {
    const sample = SAMPLES.find((s) => s.id === 'quick-website')!;
    const res = analyze(sample.text);
    expect(res.guard.failed).toBe(0);
    expect(res.projectType.type).toBe('website');
    expect(res.findings.find((f) => f.topic === 'deliverable')?.label).toBe('Confirmed');
    expect(res.findings.find((f) => f.topic === 'style')?.label).toBe('Unclear');
    expect(res.findings.find((f) => f.topic === 'deadline')?.label).toBe('Unclear');
    for (const t of ['pages', 'features', 'content-owner', 'done-approval', 'platform-hosting', 'devices', 'budget']) {
      expect(res.findings.find((f) => f.topic === t)?.label).toBe('Missing');
    }
    expect(res.brief.find((b) => b.key === 'deliverable')?.value).toBe('website');
    expect(res.brief.find((b) => b.key === 'pages')?.value).toBe('To be confirmed');
  });

  it('sample 2 (bakery): matches Phase 4 acceptance', () => {
    const sample = SAMPLES.find((s) => s.id === 'bakery')!;
    const res = analyze(sample.text);
    expect(res.guard.failed).toBe(0);
    expect(res.projectType.type).toBe('website');
    expect(res.findings.find((f) => f.topic === 'pages')?.value).toBe('5 pages');
    expect(res.findings.find((f) => f.topic === 'deadline')?.value).toBe('15 January');
    expect(res.findings.find((f) => f.polarity === 'exclude' && f.value === 'login')?.label).toBe('Confirmed');
    expect(res.findings.find((f) => f.topic === 'content-owner')?.value).toBe('client');
  });

  it('sample 3 (mixed-app): matches Phase 4 conflicting app acceptance', () => {
    const sample = SAMPLES.find((s) => s.id === 'mixed-app')!;
    const res = analyze(sample.text);
    expect(res.guard.failed).toBe(0);
    expect(res.projectType.type).toBe('app');
    const conflict = res.findings.find((f) => f.topic === 'scope' && f.label === 'Unclear');
    expect(conflict?.quote).toBe('simple');
    expect(conflict?.related.length).toBe(3);
    expect(res.findings.find((f) => f.topic === 'deadline')?.label).toBe('Unclear');
  });

  it('sample 4 (logo-clear): branding with Confirmed logo + deadline, Missing revisions + formats', () => {
    const sample = SAMPLES.find((s) => s.id === 'logo-clear')!;
    const res = analyze(sample.text);
    expect(res.guard.failed).toBe(0);
    expect(res.projectType.type).toBe('branding');
    expect(res.findings.find((f) => f.topic === 'deliverable')?.label).toBe('Confirmed');
    expect(res.findings.find((f) => f.topic === 'deadline')?.label).toBe('Confirmed');
    expect(res.findings.find((f) => f.topic === 'revisions')?.label).toBe('Missing');
    expect(res.findings.find((f) => f.topic === 'deliverables-formats')?.label).toBe('Missing');
  });

  it('sample 5 (video-short): video Missing length, format-platform, footage-script', () => {
    const sample = SAMPLES.find((s) => s.id === 'video-short')!;
    const res = analyze(sample.text);
    expect(res.guard.failed).toBe(0);
    expect(res.projectType.type).toBe('video');
    expect(res.findings.find((f) => f.topic === 'deliverable')?.label).toBe('Confirmed');
    expect(res.findings.find((f) => f.topic === 'length')?.label).toBe('Missing');
    expect(res.findings.find((f) => f.topic === 'format-platform')?.label).toBe('Missing');
    expect(res.findings.find((f) => f.topic === 'footage-script')?.label).toBe('Missing');
  });

  it('sample 6 (whatsapp-long): website with negation, hedges and relative date', () => {
    const sample = SAMPLES.find((s) => s.id === 'whatsapp-long')!;
    const res = analyze(sample.text);
    expect(res.guard.failed).toBe(0);
    expect(res.projectType.type).toBe('website');
    expect(res.findings.find((f) => f.polarity === 'exclude' && f.value === 'login')?.label).toBe('Confirmed');
    expect(res.findings.find((f) => f.value === 'blog')?.label).toBe('Unclear');
    expect(res.findings.find((f) => f.value === 'gallery')?.label).toBe('Unclear');
    expect(res.findings.find((f) => f.topic === 'deadline')?.label).toBe('Unclear');
  });
});
