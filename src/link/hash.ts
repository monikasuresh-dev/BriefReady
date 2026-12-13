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
