import { compressToEncodedURIComponent, decompressFromEncodedURIComponent } from 'lz-string';

export type AppRoute =
  | { kind: 'workspace'; initialRequest?: string }
  | { kind: 'gallery' }
  | { kind: 'client'; payloadCode: string };

export function encodeRequestHash(text: string): string {
  const trimmed = text.trim().slice(0, 50_000);
  if (!trimmed) return '';
  return `#r=${compressToEncodedURIComponent(trimmed)}`;
}

export function parseRoute(hash: string, isDev = false): AppRoute {
  if (isDev && hash === '#/ui') return { kind: 'gallery' };
  if (hash.startsWith('#c=')) return { kind: 'client', payloadCode: hash.slice(3) };
  if (hash.startsWith('#r=')) {
    try {
      const decoded = decompressFromEncodedURIComponent(hash.slice(3));
      if (typeof decoded === 'string' && decoded.trim().length > 0) {
        return { kind: 'workspace', initialRequest: decoded.slice(0, 50_000) };
      }
    } catch {
      // Ignore malformed fragment and open blank workspace
    }
  }
  return { kind: 'workspace' };
}
