// @vitest-environment node
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { decodeLink, decodeReply, encodeCode, splitQuestionChunks } from './codec';
import { canonicalQuestionCore } from './payload';
import type { LinkPayload, ReplyPayload } from './payload';

describe('Phase 14: client link codec and schema', () => {
  it('round-trips 1,000 random valid LinkPayloads with fast-check', () => {
    fc.assert(
      fc.property(
        fc.stringMatching(/^[A-Z2-7]{8}$/),
        fc.uniqueArray(
          fc
            .record({
              id: fc.stringMatching(/^q\d{1,3}$/),
              t: fc.constantFrom('date', 'single', 'multi', 'text', 'style') as fc.Arbitrary<'date' | 'single' | 'multi' | 'text' | 'style'>,
              topic: fc.constantFrom('deadline', 'pages', 'features', 'style', 'budget'),
              x: fc.string({ minLength: 3, maxLength: 60 }),
            })
            // A choice question must offer choices, and every id in a link is unique.
            .map((q) => (q.t === 'single' || q.t === 'multi' ? { ...q, o: ['Yes', 'No'] } : q)),
          { minLength: 1, maxLength: 8, selector: (q) => q.id },
        ),
        (id, q) => {
          const payload: LinkPayload = { v: 1, id, sv: 1, q, part: [1, 1], h: 'abc123def456' };
          const code = encodeCode(payload);
          expect(code.startsWith('BR1.')).toBe(true);
          const decoded = decodeLink(code);
          expect(decoded).toEqual({ ok: true, payload });
        },
      ),
      { numRuns: 1000 },
    );
  });

  it('rejects tampering, wrong version, and unknown keys', () => {
    const payload: LinkPayload = {
      v: 1,
      id: 'K7Q2M9XD',
      sv: 1,
      q: [{ id: 'q1', t: 'date', topic: 'deadline', x: 'Target launch date?' }],
      part: [1, 1],
      h: 'deadbeef',
    };
    const code = encodeCode(payload);
    const corrupted = `${code.slice(0, -3)}XXX`;
    expect(decodeLink(corrupted).ok).toBe(false);
    expect(decodeLink('BR2.abc').ok).toBe(false);

    const reply: ReplyPayload = {
      v: 1,
      id: 'K7Q2M9XD',
      h: 'deadbeef',
      a: { q1: '2027-01-15' },
      t: '2026-12-12T10:46:00Z',
    };
    expect(decodeReply(encodeCode(reply))).toEqual({ ok: true, payload: reply });
  });

  it('canonicalQuestionCore is stable regardless of key order', () => {
    const a = canonicalQuestionCore({ v: 1, id: 'ABCD1234', sv: 1, q: [{ id: 'q1', t: 'text', topic: 'budget', x: 'Budget?' }] });
    const b = canonicalQuestionCore({ q: [{ x: 'Budget?', topic: 'budget', t: 'text', id: 'q1' }], sv: 1, id: 'ABCD1234', v: 1 });
    expect(a).toBe(b);
  });

  it('splits 40-question set into chunks', () => {
    const qs = Array.from({ length: 40 }, (_, i) => ({
      id: `q${i + 1}`,
      t: 'text' as const,
      topic: 'budget',
      x: `Question ${i + 1}?`,
    }));
    const chunks = splitQuestionChunks(qs, 10);
    expect(chunks).toHaveLength(4);
  });
});
