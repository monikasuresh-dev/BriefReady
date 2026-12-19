// @vitest-environment node
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import scopePairs from '../../../tests/corpus/scope-pairs.json';
import { analyze } from '../analyze';
import { changeNote } from './changeNote';
import { compareToVersion } from './diff';
import { lockVersion } from './lock';
import { acceptChanges } from './version';

describe('Phase 17: scope guard engine and contradiction detector', () => {
  it('has at least 30 seeded pairs', () => {
    expect(scopePairs.pairs.length).toBeGreaterThanOrEqual(30);
  });

  for (const pair of scopePairs.pairs) {
    it(`${pair.id}: "${pair.v1}" -> "${pair.later}"`, () => {
      const r1 = analyze(pair.v1);
      const locked = lockVersion(r1, {}, { id: pair.id, lockedAt: '2026-12-13T00:00:00Z' });
      const snapshot = JSON.stringify(locked);

      const cs = compareToVersion(locked, pair.later, 1);
      // Compare-only: locked is byte-for-byte unchanged
      expect(JSON.stringify(locked)).toBe(snapshot);

      // Both quotes verified against their own source text
      for (const item of cs.items) {
        expect(pair.later.slice(item.later.evidence.start, item.later.evidence.end)).toBe(
          item.later.evidence.quote,
        );
        if (item.locked) {
          const src = locked.sources[item.locked.evidence.source] ?? '';
          expect(src.slice(item.locked.evidence.start, item.locked.evidence.end)).toBe(
            item.locked.evidence.quote,
          );
        }
      }

      if (pair.expect.length === 0) {
        expect(cs.items).toHaveLength(0);
      } else {
        for (const exp of pair.expect) {
          const hit = cs.items.find(
            (i) => (i.subject === exp.subject || i.subject.startsWith(exp.subject)) && i.kind === exp.kind,
          );
          expect(hit, `expected ${exp.kind} on ${exp.subject}`).toBeDefined();
        }
      }
    });
  }

  it('acceptChanges creates version 2 without mutating version 1, and changeNote formats Markdown', () => {
    const r1 = analyze('Build a 5-page website.');
    const v1 = lockVersion(r1, {}, { id: 'V1TEST', lockedAt: '2026-12-13T00:00:00Z' });
    const cs = compareToVersion(v1, 'Actually 3 pages and add a blog.', 1);

    const v2 = acceptChanges(v1, cs.items, cs.laterMessage, 'later:1', '2026-12-13T01:00:00Z');
    expect(v1.version).toBe(1);
    expect(v2.version).toBe(2);
    expect(v2.history.length).toBe(cs.items.length);

    const note = changeNote(cs, Object.fromEntries(cs.items.map((i) => [i.id, 'accept' as const])));
    expect(note).toContain('# Scope Change Note');
    expect(note).toContain('3 pages');
  });

  it.each(['Actually, change it to 15 page.', 'Actually, change it to 15 pages.'])(
    'compares a singular or plural later page count against the locked count',
    (laterMessage) => {
      const base = analyze('Build a website with 3 page.');
      const v1 = lockVersion(base, {}, { id: 'PAGECOUNT', lockedAt: '2026-12-17T00:00:00Z' });
      const changes = compareToVersion(v1, laterMessage, 1);
      const pageChange = changes.items.find((item) => item.subject === 'pages');

      expect(v1.subjects.find((subject) => subject.subject === 'pages')?.value).toEqual({
        type: 'number',
        value: 3,
      });
      expect(pageChange?.kind).toBe('conflict');
      expect(pageChange?.summary).toContain('3 page');
      expect(pageChange?.summary).toContain('15 page');
    },
  );

  it('uses the accepted page count as the next Scope Guard baseline', () => {
    const v1 = lockVersion(
      analyze('Build a website with 3 page.'),
      {},
      {
        id: 'NEXT-PAGECOUNT',
        lockedAt: '2026-12-17T00:00:00Z',
      },
    );
    const firstChange = compareToVersion(v1, 'Actually, change it to 15 page.', 1);
    const pageChange = firstChange.items.find((item) => item.subject === 'pages');
    expect(pageChange).toBeDefined();
    if (!pageChange) return;

    const v2 = acceptChanges(v1, [pageChange], firstChange.laterMessage, 'later:1', '2026-12-17T01:00:00Z');
    const nextChange = compareToVersion(v2, 'Now make it 8 page.', 2);
    const nextPageChange = nextChange.items.find((item) => item.subject === 'pages');

    expect(nextPageChange?.kind).toBe('conflict');
    expect(nextPageChange?.summary).toContain('15 page');
    expect(nextPageChange?.summary).toContain('8 page');
  });

  it('fast-check: compareToVersion never throws on random later messages', () => {
    const r1 = analyze('Build a 5-page website by 15 January. No login needed.');
    const v1 = lockVersion(r1, {}, { id: 'FUZZ1', lockedAt: '2026-12-13T00:00:00Z' });
    fc.assert(
      fc.property(fc.string({ maxLength: 200 }), (msg) => {
        const cs = compareToVersion(v1, msg, 1);
        expect(cs.items.length).toBeGreaterThanOrEqual(0);
      }),
      { numRuns: 100 },
    );
  });
});
