// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { analyze } from '../../src/engine';
import featuresData from '../../src/rules/features.json';
import hedgesData from '../../src/rules/hedges.json';
import negationsData from '../../src/rules/negations.json';
import responsibilitiesData from '../../src/rules/responsibilities.json';

function collectPatterns(raw: unknown, out: string[]): void {
  if (Array.isArray(raw)) {
    for (const item of raw) collectPatterns(item, out);
    return;
  }
  if (typeof raw !== 'object' || raw === null) return;
  const rec = raw as Record<string, unknown>;
  if (typeof rec.pattern === 'string') out.push(rec.pattern);
  if (Array.isArray(rec.patterns)) {
    for (const p of rec.patterns) if (typeof p === 'string') out.push(p);
  }
  for (const child of Object.values(rec)) collectPatterns(child, out);
}

describe('ReDoS: phase 4 patterns and matchers stay fast on adversarial input', () => {
  it('every Phase 4 compiled pattern runs on 100,000 adversarial chars under 200 ms', () => {
    const patterns: string[] = [];
    collectPatterns(negationsData, patterns);
    collectPatterns(featuresData, patterns);
    collectPatterns(responsibilitiesData, patterns);
    collectPatterns(hedgesData, patterns);

    const adversarial = `${'no not without must have maybe '.repeat(3000)}${'a'.repeat(10_000)}`.slice(0, 100_000);
    for (const source of patterns) {
      const re = new RegExp(`(?<![\\p{L}\\p{N}])(?:${source})(?![\\p{L}\\p{N}])`, 'giu');
      const start = performance.now();
      let count = 0;
      for (const match of adversarial.matchAll(re)) {
        if (match[0].length > 0) count++;
      }
      const elapsed = performance.now() - start;
      expect(count).toBeGreaterThanOrEqual(0);
      expect(elapsed, `pattern ${source} took ${elapsed}ms`).toBeLessThan(200);
    }
  });

  it('analyze() handles 100,000 adversarial characters under budget', () => {
    const adversarial = `${'a'.repeat(50_000)} without ${' '.repeat(49_900)}login`;
    const start = performance.now();
    const result = analyze(adversarial, { maxLength: 100_000 });
    expect(result.guard.failed).toBe(0);
    expect(performance.now() - start).toBeLessThan(2000);
  });
});
