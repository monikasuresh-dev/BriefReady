// The Content-Security-Policy for production builds (invariant I6).
// vite.config.ts injects it as a <meta> tag at build time. public/_headers repeats it
// (plus frame-ancestors, which a meta tag cannot carry) and tests/invariants/csp.test.ts
// fails if the two drift apart.
//
// If the browser console ever reports violations from React inline style props, add only
// "style-src-attr 'unsafe-inline'". Never add "style-src 'unsafe-inline'".
export const CSP_DIRECTIVES = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self'",
  "img-src 'self' data:",
  "font-src 'self'",
  "connect-src 'self'",
  "worker-src 'self'",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'none'",
] as const;

export const CSP = CSP_DIRECTIVES.join('; ');
