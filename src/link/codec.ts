import LZString from 'lz-string';
import type { LinkPayload, LinkQuestion, QuestionType, ReplyAnswer, ReplyPayload, StyleChoice } from './payload';
import { canonicalJson, STYLE_CATALOGUE } from './payload';

/** Longest client link (the part after #c=) that BriefReady will create or open. */
export const MAX_FRAGMENT_LENGTH = 8_000;
/** Longest reply code BriefReady will open. Answers are free text, so this is larger than a link. */
export const MAX_REPLY_CODE_LENGTH = 24_000;
/** Longest JSON text a code may expand to. A hostile code can claim to expand to gigabytes; this is checked after a bounded expansion. */
export const MAX_DECODED_JSON_LENGTH = 64_000;
const MAX_QUESTIONS = 30;
const MAX_OPTIONS = 12;
const MAX_STRING_LEN = 1_000;
const MAX_PARTS = 20;
const VALID_TYPES = new Set<QuestionType>(['date', 'single', 'multi', 'text', 'style']);
/** Ids and topics are letters, digits, "_" and "-" and start with a letter or digit, so they can never be "__proto__". */
const SAFE_NAME = /^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/;

export type DecodeResult<T> = { ok: true; payload: T } | { ok: false; error: string };

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function hasOnlyKeys(obj: Record<string, unknown>, allowed: readonly string[]): boolean {
  return Object.keys(obj).every((k) => allowed.includes(k));
}

function validStr(v: unknown, max = MAX_STRING_LEN): v is string {
  return typeof v === 'string' && v.length > 0 && v.length <= max;
}

function validName(v: unknown): v is string {
  return typeof v === 'string' && SAFE_NAME.test(v);
}

function isPositiveInt(v: unknown, max: number): v is number {
  return typeof v === 'number' && Number.isInteger(v) && v >= 1 && v <= max;
}

export function validateLinkPayload(raw: unknown): DecodeResult<LinkPayload> {
  if (!isPlainObject(raw)) return { ok: false, error: 'Invalid payload.' };
  if (!hasOnlyKeys(raw, ['v', 'id', 'sv', 'q', 'part', 'h'])) return { ok: false, error: 'Unknown keys.' };
  if (raw.v !== 1 || raw.sv !== 1) return { ok: false, error: 'Unsupported version.' };
  if (!validStr(raw.id, 32) || !validName(raw.id) || !validStr(raw.h, 128)) {
    return { ok: false, error: 'Invalid id or hash.' };
  }
  if (!Array.isArray(raw.part) || raw.part.length !== 2) return { ok: false, error: 'Invalid part.' };
  const [partNo, partOf] = raw.part as unknown[];
  if (!isPositiveInt(partNo, MAX_PARTS) || !isPositiveInt(partOf, MAX_PARTS) || partNo > partOf) {
    return { ok: false, error: 'Invalid part.' };
  }
  if (!Array.isArray(raw.q) || raw.q.length === 0 || raw.q.length > MAX_QUESTIONS) {
    return { ok: false, error: 'Invalid questions.' };
  }
  const questions: LinkQuestion[] = [];
  const seenIds = new Set<string>();
  for (const item of raw.q) {
    if (!isPlainObject(item) || !hasOnlyKeys(item, ['id', 't', 'topic', 'x', 'o'])) {
      return { ok: false, error: 'Invalid question.' };
    }
    if (!validName(item.id) || !validName(item.topic) || !validStr(item.x)) {
      return { ok: false, error: 'Invalid question fields.' };
    }
    if (seenIds.has(item.id)) return { ok: false, error: 'Duplicate question id.' };
    seenIds.add(item.id);
    if (!VALID_TYPES.has(item.t as QuestionType)) return { ok: false, error: 'Invalid question type.' };
    let o: string[] | undefined;
    if (item.o !== undefined) {
      if (!Array.isArray(item.o) || item.o.length > MAX_OPTIONS) return { ok: false, error: 'Too many options.' };
      for (const opt of item.o) {
        if (!validStr(opt, 80)) return { ok: false, error: 'Invalid option.' };
      }
      if (new Set(item.o as string[]).size !== item.o.length) return { ok: false, error: 'Duplicate option.' };
      o = item.o as string[];
    }
    // A question the client has to choose from is useless without choices.
    if ((item.t === 'single' || item.t === 'multi') && (!o || o.length === 0)) {
      return { ok: false, error: 'A choice question needs options.' };
    }
    questions.push({
      id: item.id,
      t: item.t as QuestionType,
      topic: item.topic,
      x: item.x,
      ...(o ? { o } : {}),
    });
  }
  return {
    ok: true,
    payload: {
      v: 1,
      id: raw.id,
      sv: 1,
      q: questions,
      part: [partNo, partOf],
      h: raw.h,
    },
  };
}

const STYLE_KEYS = ['hero', 'layout', 'nav', 'palette', 'font', 'motion'] as const;

/** A style choice is valid only if it has all six parts and each is a value the chooser can produce. */
function validateStyleChoice(raw: unknown): StyleChoice | null {
  if (!isPlainObject(raw) || !hasOnlyKeys(raw, STYLE_KEYS)) return null;
  const out: Record<string, string> = {};
  for (const key of STYLE_KEYS) {
    const value = raw[key];
    const allowed: readonly { readonly id: string }[] = STYLE_CATALOGUE[key];
    if (typeof value !== 'string' || !allowed.some((option) => option.id === value)) return null;
    out[key] = value;
  }
  return out as unknown as StyleChoice;
}

export function validateReplyPayload(raw: unknown): DecodeResult<ReplyPayload> {
  if (!isPlainObject(raw)) return { ok: false, error: 'Invalid reply.' };
  if (!hasOnlyKeys(raw, ['v', 'id', 'h', 'a', 'st', 't'])) return { ok: false, error: 'Unknown keys.' };
  if (raw.v !== 1) return { ok: false, error: 'Unsupported version.' };
  if (!validStr(raw.id, 32) || !validName(raw.id) || !validStr(raw.h, 128) || !validStr(raw.t, 64)) {
    return { ok: false, error: 'Invalid reply header.' };
  }
  if (!isPlainObject(raw.a)) return { ok: false, error: 'Invalid answers.' };
  const keys = Object.keys(raw.a);
  if (keys.length > MAX_QUESTIONS) return { ok: false, error: 'Too many answers.' };
  const answers: Record<string, ReplyAnswer> = {};
  for (const k of keys) {
    if (!validName(k)) return { ok: false, error: 'Invalid answer id.' };
    const val = raw.a[k];
    if (val === null) {
      answers[k] = null;
    } else if (typeof val === 'string') {
      const trimmed = val.trim();
      if (trimmed.length === 0 || val.length > MAX_STRING_LEN) {
        return { ok: false, error: 'Invalid or empty answer string.' };
      }
      answers[k] = trimmed;
    } else if (Array.isArray(val)) {
      if (
        val.length === 0 ||
        val.length > MAX_OPTIONS ||
        !val.every((item) => typeof item === 'string' && item.trim().length > 0 && item.length <= MAX_STRING_LEN)
      ) {
        return { ok: false, error: 'Invalid multi answer.' };
      }
      answers[k] = (val as string[]).map((s) => s.trim());
    } else {
      return { ok: false, error: 'Invalid answer value.' };
    }
  }
  let st: StyleChoice | undefined;
  if (raw.st !== undefined) {
    const checked = validateStyleChoice(raw.st);
    if (!checked) return { ok: false, error: 'Invalid style choice.' };
    st = checked;
  }
  return { ok: true, payload: { v: 1, id: raw.id, h: raw.h, a: answers, ...(st ? { st } : {}), t: raw.t } };
}

export function encodeCode(payload: LinkPayload | ReplyPayload): string {
  return `BR1.${LZString.compressToEncodedURIComponent(canonicalJson(payload))}`;
}

function decodeRawCode(code: string, maxLength: number): DecodeResult<unknown> {
  const trimmed = code.trim();
  if (!trimmed.startsWith('BR1.')) return { ok: false, error: 'Missing BR1 prefix.' };
  const body = trimmed.slice(4);
  if (!body) return { ok: false, error: 'Empty payload.' };
  // Checked before expanding: a short hostile code can expand to gigabytes, so length is capped first.
  if (body.length > maxLength) return { ok: false, error: 'This code is too long.' };
  try {
    const json = LZString.decompressFromEncodedURIComponent(body);
    if (!json) return { ok: false, error: 'Decompression failed.' };
    if (json.length > MAX_DECODED_JSON_LENGTH) return { ok: false, error: 'This code is too large.' };
    return { ok: true, payload: JSON.parse(json) as unknown };
  } catch {
    return { ok: false, error: 'Malformed payload.' };
  }
}

export function decodeLink(code: string): DecodeResult<LinkPayload> {
  const raw = decodeRawCode(code, MAX_FRAGMENT_LENGTH);
  if (!raw.ok) return raw;
  return validateLinkPayload(raw.payload);
}

export function decodeReply(code: string): DecodeResult<ReplyPayload> {
  const raw = decodeRawCode(code, MAX_REPLY_CODE_LENGTH);
  if (!raw.ok) return raw;
  return validateReplyPayload(raw.payload);
}

export function buildClientUrl(originAndPath: string, payload: LinkPayload): string {
  return `${originAndPath}#c=${encodeCode(payload)}`;
}

export function splitQuestionChunks(questions: readonly LinkQuestion[], maxPerChunk = 10): LinkQuestion[][] {
  if (questions.length <= maxPerChunk) return [questions.slice()];
  const chunks: LinkQuestion[][] = [];
  for (let i = 0; i < questions.length; i += maxPerChunk) {
    chunks.push(questions.slice(i, i + maxPerChunk));
  }
  return chunks;
}
