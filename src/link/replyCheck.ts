import type { LinkQuestion, ReplyAnswer, ReplyPayload } from './payload';
import { canonicalJson } from './payload';

export interface DroppedAnswer {
  id: string;
  reason: string;
}

export interface ReplyCheck {
  /** The reply with every answer that does not fit its question removed. */
  reply: ReplyPayload;
  /** Answers that were removed, so the developer can be told. */
  dropped: DroppedAnswer[];
  /** Answers for question ids this link never asked. */
  unknown: number;
}

function isRealIsoDate(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

function checkAnswer(q: LinkQuestion, answer: ReplyAnswer, hasStyle: boolean): { ok: true; value: ReplyAnswer } | { ok: false; reason: string } {
  switch (q.t) {
    case 'date':
      return typeof answer === 'string' && isRealIsoDate(answer)
        ? { ok: true, value: answer }
        : { ok: false, reason: 'not a real date' };
    case 'single':
      return typeof answer === 'string' && (q.o ?? []).includes(answer)
        ? { ok: true, value: answer }
        : { ok: false, reason: 'not one of the options that was offered' };
    case 'multi': {
      // The client page swaps "Other" for what the client typed, so any text is a valid multi-choice entry.
      const list = typeof answer === 'string' ? [answer] : answer;
      return Array.isArray(list) && list.length > 0
        ? { ok: true, value: list }
        : { ok: false, reason: 'no choice made' };
    }
    case 'style':
      return typeof answer === 'string' && hasStyle
        ? { ok: true, value: answer }
        : { ok: false, reason: 'no valid look was chosen' };
    case 'text':
      return typeof answer === 'string' || Array.isArray(answer)
        ? { ok: true, value: Array.isArray(answer) ? answer.join(', ') : answer }
        : { ok: false, reason: 'not text' };
  }
}

/**
 * Checks a reply against the questions the link actually asked. A reply is just a code someone pasted,
 * so a date that is not a date, a choice that was never offered or a look the chooser cannot make is
 * dropped here rather than turning into a Confirmed brief field.
 */
export function checkReplyAgainstQuestions(reply: ReplyPayload, questions: readonly LinkQuestion[]): ReplyCheck {
  const byId = new Map(questions.map((q) => [q.id, q] as const));
  const answers: Record<string, ReplyAnswer> = {};
  const dropped: DroppedAnswer[] = [];
  let unknown = 0;
  for (const [id, answer] of Object.entries(reply.a)) {
    const q = byId.get(id);
    if (!q) {
      unknown++;
      continue;
    }
    if (answer === null) {
      answers[id] = null;
      continue;
    }
    const checked = checkAnswer(q, answer, reply.st !== undefined);
    if (checked.ok) answers[id] = checked.value;
    else dropped.push({ id, reason: checked.reason });
  }
  return { reply: { ...reply, a: answers }, dropped, unknown };
}

/** 53-bit non-cryptographic hash (cyrb53). Only used to recognise a reply that was already imported. */
function cyrb53(text: string): number {
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < text.length; i++) {
    const ch = text.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return 4294967296 * (2097151 & h2) + (h1 >>> 0);
}

/**
 * Identifies a reply by what it says, not by which link it answers. The same reply pasted twice is a
 * duplicate; a corrected reply to the same link is not, and must be allowed through.
 */
export function replyFingerprint(reply: ReplyPayload): string {
  return `r1-${cyrb53(canonicalJson({ id: reply.id, h: reply.h, a: reply.a, st: reply.st ?? null })).toString(36)}`;
}
