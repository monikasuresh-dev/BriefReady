// @vitest-environment node
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { analyze } from '../../src/engine';
import { NONE_STATED_LITERAL, TBC_LITERAL } from '../../src/engine/generate/brief';

const SAMPLE_TOKENS = [
  'website', 'mobile app', 'logo', 'video', 'article', '5 pages', 'a few pages',
  'modern', 'clean', 'quickly', 'ASAP', 'by 15 January', 'next week',
  'contact form', 'online shop', 'login', 'no login needed', 'blog', 'maybe',
  'I will provide photos and logo', 'up to you', '$500', 'simple', '\n', '.',
];

describe('Invariants I1, I2, I3', () => {
  it('I1 + I2 + I3 hold over 200 fast-check generated requests', () => {
    fc.assert(
      fc.property(fc.array(fc.constantFrom(...SAMPLE_TOKENS), { minLength: 0, maxLength: 25 }), (parts) => {
        const text = parts.join(' ');
        const r1 = analyze(text);
        const r2 = analyze(text);

        // I3: deterministic
        expect(r1).toEqual(r2);

        // I2: quote integrity
        expect(r1.guard.failed).toBe(0);
        for (const f of r1.findings) {
          if (f.label === 'Missing') {
            expect(f.quote).toBe('');
            expect(f.start).toBe(-1);
            expect(f.end).toBe(-1);
          } else {
            expect(f.verified).toBe(true);
            expect(r1.input.slice(f.start, f.end)).toBe(f.quote);
            for (const rel of f.related) {
              expect(r1.input.slice(rel.start, rel.end)).toBe(rel.quote);
            }
          }
        }

        // I1: no invented facts in brief, checklist, or questions
        const findingMap = new Map(r1.findings.map((f) => [f.id, f]));
        for (const field of r1.brief) {
          if (field.status === 'tbc') {
            expect([TBC_LITERAL, NONE_STATED_LITERAL]).toContain(field.value);
            expect(field.sourceFindingIds).toEqual([]);
          } else {
            expect(field.sourceFindingIds.length).toBeGreaterThan(0);
            for (const id of field.sourceFindingIds) {
              const src = findingMap.get(id);
              expect(src?.label).toBe('Confirmed');
              expect(src?.verified).toBe(true);
            }
          }
        }
        for (const item of r1.checklist) {
          const src = findingMap.get(item.sourceFindingId);
          expect(src?.label).toBe('Confirmed');
          expect(src?.verified).toBe(true);
        }
        for (const q of r1.questions) {
          const src = findingMap.get(q.findingId);
          expect(src).toBeDefined();
          expect(src?.label === 'Unclear' || src?.label === 'Missing').toBe(true);
        }
      }),
      { numRuns: 200 },
    );
  });
});
