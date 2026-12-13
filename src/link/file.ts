import { validateLinkPayload, validateReplyPayload } from './codec';
import type { DecodeResult } from './codec';
import type { LinkPayload, ReplyPayload } from './payload';

export function serializeLinkFile(payload: LinkPayload): string {
  return JSON.stringify({ kind: 'questions', ...payload }, null, 2);
}

export function serializeReplyFile(payload: ReplyPayload): string {
  return JSON.stringify({ kind: 'reply', ...payload }, null, 2);
}

export function parseReplyFile(rawText: string): DecodeResult<ReplyPayload> {
  try {
    const parsed = JSON.parse(rawText) as Record<string, unknown>;
    if (typeof parsed !== 'object' || parsed === null || parsed.kind !== 'reply') {
      return { ok: false, error: 'Not a BriefReady reply file.' };
    }
    const rest = { ...parsed };
    delete rest.kind;
    return validateReplyPayload(rest);
  } catch {
    return { ok: false, error: 'Invalid JSON file.' };
  }
}

export function parseLinkFile(rawText: string): DecodeResult<LinkPayload> {
  try {
    const parsed = JSON.parse(rawText) as Record<string, unknown>;
    if (typeof parsed !== 'object' || parsed === null || parsed.kind !== 'questions') {
      return { ok: false, error: 'Not a BriefReady questions file.' };
    }
    const rest = { ...parsed };
    delete rest.kind;
    return validateLinkPayload(rest);
  } catch {
    return { ok: false, error: 'Invalid JSON file.' };
  }
}
