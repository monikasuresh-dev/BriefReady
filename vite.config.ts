import { fileURLToPath } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vitest/config';
import { CSP } from './config/csp.ts';

const dir = (path: string): string => fileURLToPath(new URL(path, import.meta.url));

// BASE_PATH is the repository name on GitHub Pages ("briefready" or "/briefready/"). Default: "/".
const trimmedBase = (process.env.BASE_PATH ?? '').replace(/^\/+|\/+$/g, '');
const base = trimmedBase === '' ? '/' : `/${trimmedBase}/`;

// Production only: the dev server needs inline scripts for hot reload, the built site does not.
function cspMeta(): Plugin {
  return {
    name: 'briefready-csp-meta',
    apply: 'build',
    transformIndexHtml: () => [
      {
        tag: 'meta',
        attrs: { 'http-equiv': 'Content-Security-Policy', content: CSP },
        injectTo: 'head-prepend',
      },
    ],
  };
}

export default defineConfig({
  base,
  plugins: [react(), tailwindcss(), cspMeta()],
  resolve: {
    alias: {
      '@engine': dir('./src/engine'),
      '@rules': dir('./src/rules'),
      '@ui': dir('./src/ui'),
      '@store': dir('./src/store'),
      '@link': dir('./src/link'),
    },
  },
  build: {
    target: 'es2022',
    // Never inline fonts or images as data: URLs; the CSP allows data: for images only.
    assetsInlineLimit: 0,
  },
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.{ts,tsx}', 'tests/**/*.test.{ts,tsx}', 'extension/**/*.test.{ts,tsx}'],
    setupFiles: ['./tests/setup.ts'],
  },
});
