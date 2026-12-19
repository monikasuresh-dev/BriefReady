import type { LinkPayload } from './payload';
import { canonicalQuestionCore } from './payload';

const BASE32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

export function hasWebCrypto(): boolean {
  return (
    typeof globalThis.crypto !== 'undefined' &&
    typeof globalThis.crypto.subtle !== 'undefined' &&
    typeof globalThis.crypto.getRandomValues === 'function'
  );
}

export async function sha256Hex(input: string): Promise<string> {
  if (!hasWebCrypto()) throw new Error('Web Crypto unavailable');
  const bytes = new TextEncoder().encode(input);
  const digest = await globalThis.crypto.subtle.digest('SHA-256', bytes);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export function newBriefId(): string {
  if (!hasWebCrypto()) throw new Error('Web Crypto unavailable');
  const bytes = new Uint8Array(8);
  globalThis.crypto.getRandomValues(bytes);
  return [...bytes].map((b) => BASE32[b % 32]).join('');
}

/** The integrity hash of a question set: what a link carries in `h`, and what a reply echoes back. */
export async function computeQuestionHash(payload: Pick<LinkPayload, 'v' | 'id' | 'sv' | 'q'>): Promise<string> {
  return sha256Hex(canonicalQuestionCore(payload));
}

/**
 * True only when the questions in a link still match the hash the link carries. It catches a link that was
 * cut short, edited or mixed up on the way. It is not a signature: anyone can recompute a hash, so a link
 * is still only as trustworthy as the person who sent it.
 */
export async function linkIsIntact(payload: LinkPayload): Promise<boolean> {
  try {
    return (await computeQuestionHash(payload)) === payload.h;
  } catch {
    return false;
  }
}
