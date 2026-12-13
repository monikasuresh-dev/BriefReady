// @vitest-environment node
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { CSP, CSP_DIRECTIVES } from '../../config/csp';

const headers = readFileSync(fileURLToPath(new URL('../../public/_headers', import.meta.url)), 'utf8');

describe('invariant I6: private by default (policy)', () => {
  it('allows only the same origin, plus data: for images', () => {
    expect(CSP).toContain("default-src 'self'");
    expect(CSP).not.toMatch(/https?:/);
    expect(CSP).not.toContain("'unsafe-inline'");
    expect(CSP).not.toContain("'unsafe-eval'");
    expect(CSP_DIRECTIVES).toContain("img-src 'self' data:");
    expect(CSP_DIRECTIVES).toContain("object-src 'none'");
  });

  it('is repeated exactly in public/_headers, which also forbids framing', () => {
    expect(headers).toContain(`Content-Security-Policy: ${CSP}; frame-ancestors 'none'`);
    expect(headers).toContain('X-Content-Type-Options: nosniff');
    expect(headers).toContain('Referrer-Policy: no-referrer');
    expect(headers).toContain('Permissions-Policy: camera=(), microphone=(), geolocation=()');
  });
});
