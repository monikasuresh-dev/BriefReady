import LZString from 'lz-string';
import { describe, expect, it } from 'vitest';
import {
  decodeLink,
  decodeReply,
  encodeCode,
  MAX_DECODED_JSON_LENGTH,
  MAX_FRAGMENT_LENGTH,
  MAX_REPLY_CODE_LENGTH,
  validateLinkPayload,
  validateReplyPayload,
} from './codec';
import { computeQuestionHash, linkIsIntact } from './hash';
import type { LinkPayload, LinkQuestion, ReplyPayload, StyleChoice } from './payload';
import { STYLE_CATALOGUE } from './payload';
import { checkReplyAgainstQuestions, replyFingerprint } from './replyCheck';

const question = (over: Partial<LinkQuestion> = {}): LinkQuestion => ({
  id: 'q1',
  t: 'text',
  topic: 'budget',
  x: 'Do you have a budget range in mind?',
  ...over,
});
const link = (q: unknown, over: Record<string, unknown> = {}) => ({
  v: 1,
  id: 'ABCDEFGH',
  sv: 1,
  q,
  part: [1, 1],
  h: 'hash',
  ...over,
});
const validStyle = (): StyleChoice =>
  Object.fromEntries(
    (Object.keys(STYLE_CATALOGUE) as (keyof typeof STYLE_CATALOGUE)[]).map((k) => [k, STYLE_CATALOGUE[k][0]!.id]),
  ) as unknown as StyleChoice;

describe('link payload rules', () => {
  it('accepts an ordinary link', () => {
    expect(validateLinkPayload(link([question()])).ok).toBe(true);
  });

  it('rejects duplicate question ids', () => {
    expect(validateLinkPayload(link([question(), question()])).ok).toBe(false);
  });

  it.each(['__proto__', '_hidden', 'has space', '', 'a'.repeat(65)])('rejects the unsafe question id %j', (id) => {
    expect(validateLinkPayload(link([question({ id })])).ok).toBe(false);
  });

  it('rejects an unsafe topic name', () => {
    expect(validateLinkPayload(link([question({ topic: '__proto__' })])).ok).toBe(false);
  });

  it('allows a topic that happens to share a name with an Object method (lookups handle it)', () => {
    expect(validateLinkPayload(link([question({ topic: 'constructor' })])).ok).toBe(true);
  });

  it('needs options on a choice question, and no repeated options', () => {
    expect(validateLinkPayload(link([question({ t: 'single' })])).ok).toBe(false);
    expect(validateLinkPayload(link([question({ t: 'multi', o: [] })])).ok).toBe(false);
    expect(validateLinkPayload(link([question({ t: 'single', o: ['Yes', 'Yes'] })])).ok).toBe(false);
    expect(validateLinkPayload(link([question({ t: 'single', o: ['Yes', 'No'] })])).ok).toBe(true);
  });

  it('checks the part numbers and the number of questions', () => {
    expect(validateLinkPayload(link([question()], { part: [2, 1] })).ok).toBe(false);
    expect(validateLinkPayload(link([question()], { part: [0, 1] })).ok).toBe(false);
    expect(validateLinkPayload(link([question()], { part: [1.5, 2] })).ok).toBe(false);
    const many = Array.from({ length: 31 }, (_, i) => question({ id: `q${i + 1}` }));
    expect(validateLinkPayload(link(many)).ok).toBe(false);
  });
});

describe('size limits', () => {
  it('refuses a link longer than the limit before expanding it', () => {
    const result = decodeLink(`BR1.${'A'.repeat(MAX_FRAGMENT_LENGTH + 1)}`);
    expect(result).toEqual({ ok: false, error: 'This code is too long.' });
  });

  it('refuses a reply code longer than its limit', () => {
    expect(decodeReply(`BR1.${'A'.repeat(MAX_REPLY_CODE_LENGTH + 1)}`).ok).toBe(false);
  });

  it('refuses a short code that would expand to something huge', () => {
    // Highly repetitive text compresses to a few hundred characters.
    const json = JSON.stringify({ pad: 'x'.repeat(MAX_DECODED_JSON_LENGTH + 1) });
    const code = `BR1.${LZString.compressToEncodedURIComponent(json)}`;
    expect(code.length).toBeLessThan(MAX_FRAGMENT_LENGTH);
    expect(decodeLink(code)).toEqual({ ok: false, error: 'This code is too large.' });
  });
});

describe('reply payload rules', () => {
  const reply = (over: Record<string, unknown> = {}) => ({ v: 1, id: 'ABCDEFGH', h: 'hash', a: { q1: 'x' }, t: 'now', ...over });

  it('accepts a complete style choice and rejects an empty, partial or invented one', () => {
    expect(validateReplyPayload(reply({ st: validStyle() })).ok).toBe(true);
    expect(validateReplyPayload(reply({ st: {} })).ok).toBe(false);
    expect(validateReplyPayload(reply({ st: { ...validStyle(), hero: 'not-a-real-hero' } })).ok).toBe(false);
    const partial: Record<string, unknown> = { ...validStyle() };
    delete partial.palette;
    expect(validateReplyPayload(reply({ st: partial })).ok).toBe(false);
    expect(validateReplyPayload(reply({ st: { ...validStyle(), palette: { toString: 1 } } })).ok).toBe(false);
  });

  it('rejects answer keys that are not question ids', () => {
    const a = JSON.parse('{"__proto__": "x"}') as Record<string, unknown>;
    expect(validateReplyPayload(reply({ a })).ok).toBe(false);
  });
});

describe('replies are checked against the questions that were asked', () => {
  const questions: LinkQuestion[] = [
    question({ id: 'q1', t: 'date', topic: 'deadline' }),
    question({ id: 'q2', t: 'single', topic: 'done-approval', o: ['I will approve it', 'Someone else will'] }),
    question({ id: 'q3', t: 'multi', topic: 'features', o: ['Contact form', 'Blog'] }),
    question({ id: 'q4', t: 'style', topic: 'style' }),
  ];
  const base = (a: ReplyPayload['a'], st?: ReplyPayload['st']): ReplyPayload => ({
    v: 1,
    id: 'ABCDEFGH',
    h: 'hash',
    a,
    ...(st ? { st } : {}),
    t: 'now',
  });

  it('keeps answers that fit', () => {
    const checked = checkReplyAgainstQuestions(
      base({ q1: '2027-03-15', q2: 'I will approve it', q3: ['Blog'], q4: 'Warm look' }, validStyle()),
      questions,
    );
    expect(checked.dropped).toEqual([]);
    expect(checked.reply.a).toEqual({ q1: '2027-03-15', q2: 'I will approve it', q3: ['Blog'], q4: 'Warm look' });
  });

  it('drops a date that is not a real date, a choice that was never offered, and a style with no look', () => {
    const checked = checkReplyAgainstQuestions(
      base({ q1: '2027-02-31', q2: 'Whatever', q3: 'Blog', q4: 'Warm look' }),
      questions,
    );
    expect(checked.dropped.map((d) => d.id).sort()).toEqual(['q1', 'q2', 'q4']);
    // A single text for a multi-choice question is treated as one choice.
    expect(checked.reply.a.q3).toEqual(['Blog']);
  });

  it('counts answers for questions the link never asked, and keeps a skipped answer as skipped', () => {
    const checked = checkReplyAgainstQuestions(base({ q1: null, q99: 'surprise' }), questions);
    expect(checked.unknown).toBe(1);
    expect(checked.reply.a).toEqual({ q1: null });
  });
});

describe('replyFingerprint', () => {
  const r = (a: ReplyPayload['a'], t = 'then'): ReplyPayload => ({ v: 1, id: 'ABCDEFGH', h: 'hash', a, t });

  it('is the same for the same answers, whenever the code was made', () => {
    expect(replyFingerprint(r({ q1: 'a' }, 'one'))).toBe(replyFingerprint(r({ q1: 'a' }, 'two')));
  });

  it('differs when an answer is corrected', () => {
    expect(replyFingerprint(r({ q1: 'a' }))).not.toBe(replyFingerprint(r({ q1: 'b' })));
  });
});

describe('link integrity', () => {
  const sign = async (q: LinkQuestion[]): Promise<LinkPayload> => {
    const core = { v: 1 as const, id: 'ABCDEFGH', sv: 1 as const, q };
    return { ...core, part: [1, 1], h: await computeQuestionHash(core) };
  };

  it('accepts a link whose questions still match its hash', async () => {
    expect(await linkIsIntact(await sign([question()]))).toBe(true);
  });

  it('rejects a link whose question wording was changed', async () => {
    const signed = await sign([question()]);
    const forged = { ...signed, q: [{ ...signed.q[0]!, x: 'Do you approve a budget of 900000?' }] };
    expect(await linkIsIntact(forged)).toBe(false);
  });

  it('survives a round trip through a BR1 code', async () => {
    const signed = await sign([question({ t: 'single', o: ['Yes', 'No'] })]);
    const decoded = decodeLink(encodeCode(signed));
    expect(decoded.ok && (await linkIsIntact(decoded.payload))).toBe(true);
  });
});
