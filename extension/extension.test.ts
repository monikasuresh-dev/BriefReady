// @vitest-environment node
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { encodeRequestHash, parseRoute } from '../src/ui/route';
import {
  captureActiveTab,
  classifyCaptureFailure,
  classifyExecutionError,
  evaluateCaptureSnapshot,
} from './capture';

describe('Phase 19: browser extension manifest and capture classification', () => {
  it('manifest.json has exact minimal permissions, CSP, and no host_permissions or content_scripts', () => {
    const manifest = JSON.parse(
      readFileSync(join(import.meta.dirname, 'manifest.json'), 'utf8'),
    ) as Record<string, unknown>;
    expect(manifest.manifest_version).toBe(3);
    expect(manifest.permissions).toEqual(['activeTab', 'scripting', 'sidePanel']);
    expect(manifest.host_permissions).toBeUndefined();
    expect(manifest.content_scripts).toBeUndefined();
    expect(manifest.content_security_policy).toEqual({
      extension_pages:
        "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'none'; worker-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'",
    });
  });

  it('classifies restricted pages, PDFs, canvas editors, cross-origin frames, file URLs, and unknown failures', () => {
    expect(classifyCaptureFailure('chrome://extensions', '', false).kind).toBe('restricted-page');
    expect(classifyCaptureFailure('https://example.com/spec.pdf', '', false, 'application/pdf').kind).toBe('pdf-viewer');
    expect(classifyCaptureFailure('https://example.com/spec.pdf?dl=1#page=2', '', false).kind).toBe('pdf-viewer');
    expect(classifyCaptureFailure('file:///home/user/BriefReady_Plan.pdf', '', false).kind).toBe('pdf-viewer');
    expect(classifyCaptureFailure('https://docs.google.com/document/d/1', '', false).kind).toBe('canvas-editor');
    expect(
      classifyCaptureFailure('https://app.example.com/board', '', false, 'text/html', {
        hasCanvasEditor: true,
      }).kind,
    ).toBe('canvas-editor');
    expect(classifyCaptureFailure('https://example.com', '', true).kind).toBe('cross-origin-frame');
    expect(classifyCaptureFailure('file:///tmp/brief.html', '', false).kind).toBe('file-url');
    expect(classifyCaptureFailure('https://example.com', '', false).kind).toBe('unknown');
  });

  it('classifies activeTab scripting execution errors into actionable permission-needed or restricted notices', () => {
    expect(
      classifyExecutionError(
        '',
        new Error('Cannot access contents of url "https://mail.example.com". Extension manifest must request permission to access this host.'),
      ).kind,
    ).toBe('permission-needed');

    expect(
      classifyExecutionError('', new Error('Cannot access a chrome:// URL')).kind,
    ).toBe('restricted-page');

    expect(
      classifyExecutionError('', new Error('Cannot access contents of url "file:///home/user/spec.txt"')).kind,
    ).toBe('file-url');
  });

  it('distinguishes empty selection from readable full page and preserves cross-origin frame notices', () => {
    const baseSnap = {
      url: 'https://jobs.example.com/post/42',
      selection: '',
      mainText: 'Need a 5-page website by 20 March 2027. No login needed.',
      title: 'Website Project Post',
      hasIframes: true,
      crossOriginFrames: 2,
      hasCanvasEditor: false,
      hasPdfEmbed: false,
      contentType: 'text/html',
    };

    const selAttempt = evaluateCaptureSnapshot(baseSnap, true);
    expect(selAttempt.ok).toBe(false);
    if (!selAttempt.ok) {
      expect(selAttempt.kind).toBe('no-selection');
      expect(selAttempt.message).toContain('No text is highlighted');
    }

    const pageAttempt = evaluateCaptureSnapshot(baseSnap, false);
    expect(pageAttempt.ok).toBe(true);
    if (pageAttempt.ok) {
      expect(pageAttempt.source).toBe('page');
      expect(pageAttempt.text).toContain('5-page website');
      expect(pageAttempt.notice).toContain('2 cross-origin frames skipped');
    }
  });

  it('captures via chrome.tabs + chrome.scripting mock and reports permission-needed when activeTab is locked', async () => {
    const g = globalThis as unknown as { chrome?: unknown };
    const prev = g.chrome;
    try {
      g.chrome = {
        tabs: {
          query: async () => [{ id: 17, url: '' }],
        },
        scripting: {
          executeScript: async () => {
            throw new Error(
              'Cannot access contents of url "https://client.example.com/brief". Extension manifest must request permission to access this host.',
            );
          },
        },
      };

      const blocked = await captureActiveTab(false);
      expect(blocked.ok).toBe(false);
      if (!blocked.ok) {
        expect(blocked.kind).toBe('permission-needed');
        expect(blocked.message).toContain('BriefReady icon in your browser toolbar');
      }

      // Local non-PDF file:// tab should call executeScript and succeed when file URL access is enabled
      g.chrome = {
        tabs: {
          query: async () => [{ id: 18, url: 'file:///home/user/client-brief.html', title: 'Local Brief' }],
        },
        scripting: {
          executeScript: async () => [
            {
              result: {
                url: 'file:///home/user/client-brief.html',
                selection: '',
                mainText: 'Build a 5-page website by 20 March 2027.',
                title: 'Local Brief',
                hasIframes: false,
                crossOriginFrames: 0,
                hasCanvasEditor: false,
                hasPdfEmbed: false,
                contentType: 'text/html',
              },
            },
          ],
        },
      };

      const localHtml = await captureActiveTab(false);
      expect(localHtml.ok).toBe(true);
      if (localHtml.ok) {
        expect(localHtml.text).toContain('5-page website');
      }
    } finally {
      g.chrome = prev;
    }
  });

  it('round-trips captured request text via #r= workspace fragment without touching storage or network', () => {
    const sample = 'Build a 5-page bakery website by 20 March 2027. No login needed.';
    const hash = encodeRequestHash(sample);
    expect(hash.startsWith('#r=')).toBe(true);
    const route = parseRoute(hash);
    expect(route).toEqual({ kind: 'workspace', initialRequest: sample });
  });
});
