export type CaptureFailureKind =
  | 'restricted-page'
  | 'pdf-viewer'
  | 'canvas-editor'
  | 'cross-origin-frame'
  | 'no-selection'
  | 'permission-needed'
  | 'file-url'
  | 'unknown';

export interface CaptureResult {
  ok: true;
  text: string;
  title: string;
  source: 'selection' | 'page';
  notice?: string;
}

export interface CaptureFailure {
  ok: false;
  kind: CaptureFailureKind;
  message: string;
}

export interface ClassifyFailureExtra {
  hasCanvasEditor?: boolean;
  hasPdfEmbed?: boolean;
}

const RESTRICTED_PREFIXES = [
  'chrome://',
  'edge://',
  'about:',
  'chrome-extension://',
  'devtools://',
  'view-source:',
  'brave://',
  'vivaldi://',
  'opera://',
  'https://chromewebstore.google.com',
  'https://chrome.google.com/webstore',
  'https://microsoftedge.microsoft.com/addons',
];

const CANVAS_HOSTS = [
  'docs.google.com',
  'www.figma.com',
  'figma.com',
  'miro.com',
  'www.miro.com',
  'www.canva.com',
  'canva.com',
];

export function isRestrictedTabUrl(url: string): boolean {
  const lower = url.trim().toLowerCase();
  return RESTRICTED_PREFIXES.some((prefix) => lower.startsWith(prefix));
}

export function classifyCaptureFailure(
  url: string,
  text: string,
  hasIframes: boolean,
  contentType = '',
  extra: ClassifyFailureExtra = {},
): CaptureFailure {
  const lowerUrl = url.trim().toLowerCase();
  const trimmedText = text.trim();

  if (isRestrictedTabUrl(lowerUrl)) {
    return {
      ok: false,
      kind: 'restricted-page',
      message: 'Browser internal and store pages cannot be read by extensions. Paste the text below instead.',
    };
  }

  if (
    /\.pdf(?:[?#]|$)/i.test(lowerUrl) ||
    contentType.toLowerCase().includes('application/pdf') ||
    extra.hasPdfEmbed
  ) {
    return {
      ok: false,
      kind: 'pdf-viewer',
      message:
        "Chrome's built-in PDF viewer blocks extensions from reading PDF text directly (even with file URL access enabled). Copy the text from the PDF and paste it below.",
    };
  }

  if (lowerUrl.startsWith('file://')) {
    return {
      ok: false,
      kind: 'file-url',
      message:
        'Local file:// tabs require "Allow access to file URLs" enabled for BriefReady in chrome://extensions, or paste the text below.',
    };
  }

  try {
    const host = new URL(url).hostname.toLowerCase();
    if (CANVAS_HOSTS.includes(host) && trimmedText.length === 0) {
      return {
        ok: false,
        kind: 'canvas-editor',
        message:
          'Canvas-based editors like Google Docs, Figma, Miro, or Canva do not expose readable DOM text. Copy and paste it below.',
      };
    }
  } catch {
    // Ignore unparseable URL
  }

  if (extra.hasCanvasEditor && trimmedText.length < 40) {
    return {
      ok: false,
      kind: 'canvas-editor',
      message:
        'This page renders inside a canvas editor rather than selectable page text. Copy the request text and paste it below.',
    };
  }

  if (trimmedText.length === 0 && hasIframes) {
    return {
      ok: false,
      kind: 'cross-origin-frame',
      message:
        'The page text lives inside a cross-origin frame that browsers isolate from activeTab. Copy and paste the text below instead.',
    };
  }

  return {
    ok: false,
    kind: 'unknown',
    message: 'No readable text was found on this tab. Paste the message below instead.',
  };
}

export function classifyExecutionError(tabUrl: string, error: unknown): CaptureFailure {
  const errMsg = (error instanceof Error ? error.message : String(error ?? '')).toLowerCase();

  if (
    isRestrictedTabUrl(tabUrl) ||
    errMsg.includes('chrome://') ||
    errMsg.includes('edge://') ||
    errMsg.includes('about:') ||
    errMsg.includes('chrome-extension://') ||
    errMsg.includes('devtools://') ||
    errMsg.includes('webstore') ||
    errMsg.includes('gallery')
  ) {
    return {
      ok: false,
      kind: 'restricted-page',
      message: 'Browser internal and store pages cannot be read by extensions. Paste the text below instead.',
    };
  }

  if (/\.pdf(?:[?#]|$)/i.test(tabUrl.toLowerCase()) || errMsg.includes('.pdf')) {
    return {
      ok: false,
      kind: 'pdf-viewer',
      message:
        "Chrome's built-in PDF viewer blocks extensions from reading PDF text directly (even with file URL access enabled). Copy the text from the PDF and paste it below.",
    };
  }

  if (tabUrl.toLowerCase().startsWith('file://') || errMsg.includes('file://')) {
    return {
      ok: false,
      kind: 'file-url',
      message:
        'Local file:// tabs require "Allow access to file URLs" enabled for BriefReady in chrome://extensions, or paste the text below.',
    };
  }

  if (
    errMsg.includes('must request permission') ||
    errMsg.includes('cannot access contents of url') ||
    errMsg.includes('missing host permission') ||
    errMsg.includes('activeTab'.toLowerCase())
  ) {
    return {
      ok: false,
      kind: 'permission-needed',
      message:
        'Click the BriefReady icon in your browser toolbar once on this tab to unlock activeTab reading, or paste the request below.',
    };
  }

  return classifyCaptureFailure(tabUrl, '', false);
}

interface InjectedSnapshot {
  url: string;
  selection: string;
  mainText: string;
  title: string;
  hasIframes: boolean;
  crossOriginFrames: number;
  hasCanvasEditor: boolean;
  hasPdfEmbed: boolean;
  contentType: string;
}

interface ChromeTabInfo {
  id?: number;
  url?: string;
  title?: string;
}

interface ChromeTabsScripting {
  tabs?: {
    query: (q: { active: boolean; currentWindow?: boolean; lastFocusedWindow?: boolean }) => Promise<ChromeTabInfo[]>;
  };
  scripting?: {
    executeScript: (opts: {
      target: { tabId: number };
      func: () => InjectedSnapshot;
    }) => Promise<{ result?: InjectedSnapshot }[]>;
  };
}

// Self-contained function serialized and executed inside the target tab.
function extractTabSnapshotInPage(): InjectedSnapshot {
  const MAX_CHARS = 50_000;

  // 1. Gather highlighted selection from window, focused input/textarea, or same-origin iframes.
  let selection = (window.getSelection()?.toString() ?? '').trim();
  if (!selection) {
    const active = document.activeElement;
    if (
      (active instanceof HTMLTextAreaElement || active instanceof HTMLInputElement) &&
      typeof active.selectionStart === 'number' &&
      typeof active.selectionEnd === 'number' &&
      active.selectionEnd > active.selectionStart
    ) {
      selection = active.value.slice(active.selectionStart, active.selectionEnd).trim();
    }
  }

  const iframes = Array.from(document.querySelectorAll('iframe'));
  let crossOriginFrames = 0;
  const sameOriginFrameTexts: string[] = [];

  for (const frame of iframes) {
    try {
      const doc = frame.contentDocument;
      const win = frame.contentWindow;
      if (!doc) {
        if (frame.src && !frame.src.startsWith('about:')) crossOriginFrames += 1;
        continue;
      }
      if (!selection) {
        const frameSel = (win?.getSelection()?.toString() ?? '').trim();
        if (frameSel) selection = frameSel;
      }
      const frameBody = (doc.body?.innerText ?? '').trim();
      if (frameBody) sameOriginFrameTexts.push(frameBody);
    } catch {
      crossOriginFrames += 1;
    }
  }

  // 2. Gather semantic main-page text with fallback when <main>/<article> is empty or just a header stub.
  const semanticCandidates: string[] = [];
  const mainNodes = Array.from(document.querySelectorAll('main, [role="main"]'));
  for (const node of mainNodes) {
    if (node instanceof HTMLElement) {
      const t = (node.innerText ?? '').trim();
      if (t) semanticCandidates.push(t);
    }
  }

  const articleNodes = Array.from(document.querySelectorAll('article'));
  const articleTexts = articleNodes
    .map((node) => (node instanceof HTMLElement ? (node.innerText ?? '').trim() : ''))
    .filter((t) => t.length > 0);
  if (articleTexts.length > 0) {
    semanticCandidates.push(articleTexts.join('\n\n'));
  }

  let bestSemantic = '';
  for (const candidate of semanticCandidates) {
    if (candidate.length > bestSemantic.length) bestSemantic = candidate;
  }

  const bodyText = (document.body?.innerText || document.documentElement?.innerText || '').trim();

  let mainText = bestSemantic;
  if (mainText.length < 40 || (mainText.length < 180 && bodyText.length > mainText.length * 3)) {
    mainText = bodyText;
  }

  if (mainText.length < 40 && sameOriginFrameTexts.length > 0) {
    mainText = sameOriginFrameTexts.join('\n\n');
  } else if (sameOriginFrameTexts.length > 0 && mainText.length < 200) {
    mainText = [mainText, ...sameOriginFrameTexts].filter(Boolean).join('\n\n');
  }

  // 3. Open Shadow DOM fallback for web-component apps if standard innerText was empty.
  if (!mainText && document.body) {
    const shadowParts: string[] = [];
    const allElements = Array.from(document.body.querySelectorAll('*'));
    for (const el of allElements) {
      if (el.shadowRoot) {
        const st = (el.shadowRoot.textContent ?? '').replace(/\s+/g, ' ').trim();
        if (st) shadowParts.push(st);
      }
    }
    if (shadowParts.length > 0) {
      mainText = shadowParts.join('\n');
    }
  }

  const canvases = Array.from(document.querySelectorAll('canvas'));
  const hasCanvasEditor = canvases.some((c) => c.width > 300 && c.height > 200);
  const hasPdfEmbed = Boolean(
    document.querySelector('embed[type="application/pdf"], object[type="application/pdf"]'),
  );

  return {
    url: window.location.href ?? '',
    selection: selection.slice(0, MAX_CHARS),
    mainText: mainText.slice(0, MAX_CHARS),
    title: document.title ?? '',
    hasIframes: iframes.length > 0,
    crossOriginFrames,
    hasCanvasEditor,
    hasPdfEmbed,
    contentType: document.contentType ?? '',
  };
}

export function evaluateCaptureSnapshot(
  snapshot: InjectedSnapshot,
  preferSelection: boolean,
  fallbackUrl = '',
): CaptureResult | CaptureFailure {
  const effectiveUrl = snapshot.url || fallbackUrl;

  if (
    isRestrictedTabUrl(effectiveUrl) ||
    /\.pdf(?:[?#]|$)/i.test(effectiveUrl) ||
    snapshot.contentType.toLowerCase().includes('application/pdf') ||
    snapshot.hasPdfEmbed
  ) {
    return classifyCaptureFailure(
      effectiveUrl,
      '',
      snapshot.crossOriginFrames > 0 || snapshot.hasIframes,
      snapshot.contentType,
      { hasCanvasEditor: snapshot.hasCanvasEditor, hasPdfEmbed: snapshot.hasPdfEmbed },
    );
  }

  if (preferSelection) {
    if (snapshot.selection.length > 0) {
      return {
        ok: true,
        text: snapshot.selection,
        title: snapshot.title,
        source: 'selection',
      };
    }
    // Check if the page itself is a canvas editor or cross-origin frame before reporting no-selection.
    if (!snapshot.mainText) {
      const pageBlock = classifyCaptureFailure(
        effectiveUrl,
        '',
        snapshot.crossOriginFrames > 0 || snapshot.hasIframes,
        snapshot.contentType,
        { hasCanvasEditor: snapshot.hasCanvasEditor, hasPdfEmbed: snapshot.hasPdfEmbed },
      );
      if (pageBlock.kind !== 'unknown') return pageBlock;
    }
    return {
      ok: false,
      kind: 'no-selection',
      message:
        'No text is highlighted on this tab. Highlight the client message on the page first, or click "Read full page".',
    };
  }

  const pageText = snapshot.mainText || snapshot.selection;
  if (!pageText) {
    return classifyCaptureFailure(
      effectiveUrl,
      '',
      snapshot.crossOriginFrames > 0 || snapshot.hasIframes,
      snapshot.contentType,
      { hasCanvasEditor: snapshot.hasCanvasEditor, hasPdfEmbed: snapshot.hasPdfEmbed },
    );
  }

  const notice =
    snapshot.crossOriginFrames > 0
      ? `Captured main page text (${snapshot.crossOriginFrames} cross-origin frame${snapshot.crossOriginFrames === 1 ? '' : 's'} skipped for browser privacy).`
      : undefined;

  return {
    ok: true,
    text: pageText,
    title: snapshot.title,
    source: snapshot.mainText ? 'page' : 'selection',
    notice,
  };
}

export async function captureActiveTab(preferSelection: boolean): Promise<CaptureResult | CaptureFailure> {
  const chromeApi = (globalThis as unknown as { chrome?: ChromeTabsScripting }).chrome;
  if (!chromeApi?.tabs || !chromeApi.scripting) {
    return classifyCaptureFailure('', '', false);
  }

  let [tab] = await chromeApi.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id) {
    [tab] = await chromeApi.tabs.query({ active: true, lastFocusedWindow: true });
  }

  const tabId = tab?.id;
  const tabUrl = tab?.url ?? '';
  if (tabId === undefined) {
    return {
      ok: false,
      kind: 'unknown',
      message: 'No active browser tab was found. Paste the client message below instead.',
    };
  }

  if (tabUrl && (isRestrictedTabUrl(tabUrl) || /\.pdf(?:[?#]|$)/i.test(tabUrl))) {
    return classifyCaptureFailure(tabUrl, '', false);
  }

  try {
    const [exec] = await chromeApi.scripting.executeScript({
      target: { tabId },
      func: extractTabSnapshotInPage,
    });
    const res = exec?.result;
    if (!res) {
      return classifyCaptureFailure(tabUrl, '', false);
    }
    return evaluateCaptureSnapshot(res, preferSelection, tabUrl);
  } catch (error) {
    return classifyExecutionError(tabUrl, error);
  }
}
