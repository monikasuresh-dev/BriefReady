import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardPaste,
  Download,
  ExternalLink,
  FileText,
  Highlighter,
  Moon,
  ShieldCheck,
  Sparkles,
  Sun,
  Trash2,
} from 'lucide-react';
import { StrictMode, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { analyze, PROJECT_TYPES, questionsToText, toMarkdown, toPlainText } from '../src/engine';
import type { Finding, Label, ProjectType } from '../src/engine';
import { SAMPLES } from '../src/samples';
import { copy, TOPIC_LABELS } from '../src/ui/copy';
import { Button, Card, CopyButton, IconButton, Select, Tabs, TextArea } from '../src/ui/primitives';
import { FindingCard, HighlightedText } from '../src/ui/review';
import { encodeRequestHash } from '../src/ui/route';
import { useTone } from '../src/ui/shell';
import '../src/index.css';
import { captureActiveTab } from './capture';

type FilterValue = 'All' | Label;

interface BannerState {
  kind: 'info' | 'warn';
  message: string;
}

interface ChromeRuntimeListener {
  runtime?: {
    onMessage?: {
      addListener: (cb: (msg: unknown) => void) => void;
      removeListener: (cb: (msg: unknown) => void) => void;
    };
  };
  tabs?: {
    create?: (opts: { url: string }) => Promise<unknown>;
  };
}

function downloadMarkdown(filename: string, content: string): void {
  const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

export function SidePanelApp() {
  const { tone, toggle } = useTone('dark');
  const [draftInput, setDraftInput] = useState('');
  const [reviewedText, setReviewedText] = useState('');
  const [typeOverride, setTypeOverride] = useState<ProjectType | undefined>(undefined);
  const [filter, setFilter] = useState<FilterValue>('All');
  const [activeId, setActiveId] = useState<string | null>(null);
  const [banner, setBanner] = useState<BannerState | null>(null);
  const [editorOpen, setEditorOpen] = useState(true);
  const [inputError, setInputError] = useState<string | undefined>(undefined);
  const [sampleIndex, setSampleIndex] = useState(0);
  const [tickedIds, setTickedIds] = useState<Record<string, boolean>>({});
  const pendingPermissionCaptureRef = useRef<boolean | null>(null);
  const highlightBoxRef = useRef<HTMLDivElement | null>(null);

  const result = useMemo(
    () => (reviewedText.trim() ? analyze(reviewedText, { projectType: typeOverride }) : null),
    [reviewedText, typeOverride],
  );

  const counts = useMemo(() => {
    if (!result) return { Confirmed: 0, Unclear: 0, Missing: 0 };
    let confirmed = 0;
    let unclear = 0;
    let missing = 0;
    for (const f of result.findings) {
      if (f.label === 'Confirmed') confirmed += 1;
      else if (f.label === 'Unclear') unclear += 1;
      else missing += 1;
    }
    return { Confirmed: confirmed, Unclear: unclear, Missing: missing };
  }, [result]);

  const filteredFindings = useMemo(() => {
    if (!result) return [];
    if (filter === 'All') return result.findings;
    return result.findings.filter((f) => f.label === filter);
  }, [result, filter]);

  const handleCapture = useCallback(async (preferSelection: boolean) => {
    setBanner(null);
    setInputError(undefined);
    const res = await captureActiveTab(preferSelection);
    if (res.ok) {
      pendingPermissionCaptureRef.current = null;
      setDraftInput(res.text);
      setReviewedText(res.text);
      setFilter('All');
      setActiveId(null);
      setEditorOpen(false);
      const sourceLabel = res.source === 'selection' ? 'Captured selection' : 'Captured full page';
      const titleSuffix = res.title ? ` from “${res.title.slice(0, 42)}”` : '';
      const infoMsg = res.notice ?? `${sourceLabel}${titleSuffix} (${res.text.length.toLocaleString()} chars).`;
      setBanner({ kind: 'info', message: infoMsg });
    } else {
      pendingPermissionCaptureRef.current = res.kind === 'permission-needed' ? preferSelection : null;
      setBanner({ kind: 'warn', message: res.message });
      setEditorOpen(true);
    }
  }, []);

  // Automatically complete a blocked activeTab capture right when the user clicks the BriefReady toolbar icon.
  useEffect(() => {
    const chromeApi = (globalThis as unknown as { chrome?: ChromeRuntimeListener }).chrome;
    const onMessage = (msg: unknown) => {
      if (
        msg &&
        typeof msg === 'object' &&
        (msg as { type?: string }).type === 'BRIEFREADY_TAB_UNLOCKED'
      ) {
        const pendingPreferSelection = pendingPermissionCaptureRef.current;
        if (pendingPreferSelection !== null) {
          void handleCapture(pendingPreferSelection);
        } else {
          setBanner({
            kind: 'info',
            message: 'Tab unlocked via activeTab. Click "Read full page" or "Read selection".',
          });
        }
      }
    };
    chromeApi?.runtime?.onMessage?.addListener(onMessage);
    return () => {
      chromeApi?.runtime?.onMessage?.removeListener(onMessage);
    };
  }, [handleCapture]);

  function handleReviewManual(): void {
    const trimmed = draftInput.trim();
    if (!trimmed) {
      setInputError('Paste or type a client request before reviewing.');
      return;
    }
    if (!/[A-Za-z0-9]/.test(trimmed) || trimmed.length < 3) {
      setInputError(copy.composerTooShort);
      return;
    }
    setInputError(undefined);
    setBanner(null);
    setReviewedText(draftInput);
    setFilter('All');
    setActiveId(null);
    setEditorOpen(false);
  }

  function handleLoadSample(): void {
    const sample = SAMPLES[sampleIndex % SAMPLES.length] ?? SAMPLES[0];
    if (!sample) return;
    setSampleIndex((prev) => prev + 1);
    setInputError(undefined);
    setDraftInput(sample.text);
    setReviewedText(sample.text);
    setTypeOverride(undefined);
    setFilter('All');
    setActiveId(null);
    setEditorOpen(false);
    setBanner({ kind: 'info', message: `Loaded sample: ${sample.label}` });
  }

  async function handlePasteFromClipboard(): Promise<void> {
    setInputError(undefined);
    try {
      if (!navigator.clipboard?.readText) {
        setBanner({
          kind: 'warn',
          message: 'Direct clipboard read is unavailable here. Click inside the text box and press Ctrl+V (or Cmd+V).',
        });
        setEditorOpen(true);
        return;
      }
      const clipText = (await navigator.clipboard.readText()).trim();
      if (!clipText) {
        setBanner({
          kind: 'warn',
          message: 'Your clipboard is empty. Copy the text from your PDF or document first, then click Paste & review.',
        });
        setEditorOpen(true);
        return;
      }
      setDraftInput(clipText);
      setReviewedText(clipText);
      setFilter('All');
      setActiveId(null);
      setEditorOpen(false);
      setBanner({
        kind: 'info',
        message: `Pasted and reviewed from clipboard (${clipText.length.toLocaleString()} chars).`,
      });
    } catch {
      setBanner({
        kind: 'warn',
        message: 'Browser blocked automatic clipboard read. Click in the text box below and press Ctrl+V (or Cmd+V).',
      });
      setEditorOpen(true);
    }
  }

  function handleClear(): void {
    setDraftInput('');
    setReviewedText('');
    setTypeOverride(undefined);
    setFilter('All');
    setActiveId(null);
    setBanner(null);
    setInputError(undefined);
    setTickedIds({});
    setEditorOpen(true);
  }

  function handleOpenFullWorkspace(): void {
    const sourceText = reviewedText.trim() || draftInput.trim();
    const hash = encodeRequestHash(sourceText);
    const targetUrl = `./workspace.html${hash}`;
    const chromeApi = (globalThis as unknown as { chrome?: ChromeRuntimeListener }).chrome;
    if (chromeApi?.tabs?.create) {
      void chromeApi.tabs.create({ url: targetUrl });
    } else {
      window.open(targetUrl, '_blank', 'noopener,noreferrer');
    }
  }

  function handleSelectHighlight(findingId: string): void {
    setActiveId(findingId);
    const cardEl = document.getElementById(`finding-${findingId}`);
    cardEl?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function handleShowInText(finding: Finding): void {
    setActiveId(finding.id);
    highlightBoxRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  const projectTypeOptions = useMemo(() => {
    const detectedLabel = result ? copy.projectTypes[result.projectType.type] : 'Auto-detect';
    return [
      { value: 'auto', label: result ? `Auto (${detectedLabel})` : 'Auto-detect' },
      ...PROJECT_TYPES.map((pt) => ({
        value: pt,
        label: copy.projectTypes[pt],
      })),
    ];
  }, [result]);

  return (
    <div className="min-h-screen bg-(--bg-page) text-(color:--ink-primary)">
      {/* Sticky Side-Panel Header */}
      <header className="sticky top-0 z-20 border-b border-(color:--border-subtle) bg-(--bg-surface)/95 px-3.5 py-2.5 backdrop-blur-sm">
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <span
              aria-hidden="true"
              className="inline-flex size-8 shrink-0 items-center justify-center rounded-xl bg-(--accent-teal) font-serif text-sm font-bold text-white shadow-xs"
            >
              BR
            </span>
            <div className="min-w-0">
              <h1 className="truncate font-serif text-base leading-tight font-semibold">
                {copy.appName}
              </h1>
              <p className="truncate text-[11px] text-(color:--ink-muted)">
                Side-panel review · Local &amp; private
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <IconButton
              aria-label="Open full BriefReady workspace in a new tab"
              title="Open in full BriefReady workspace"
              onClick={handleOpenFullWorkspace}
              icon={<ExternalLink size={16} />}
            />
            <IconButton
              aria-label={tone === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              title={tone === 'dark' ? 'Light mode' : 'Dark mode'}
              onClick={toggle}
              icon={tone === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
            />
          </div>
        </div>
      </header>

      <main className="space-y-3.5 p-3.5">
        {/* Capture & Paste Card */}
        <Card>
          <div className="flex items-start gap-2 text-xs text-(color:--ink-secondary)">
            <ShieldCheck
              aria-hidden="true"
              size={15}
              className="mt-0.5 shrink-0 text-(color:--accent-teal)"
            />
            <p>Reads the active tab only when you click below. Nothing leaves your browser.</p>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2">
            <Button variant="primary" onClick={() => void handleCapture(false)}>
              <FileText aria-hidden="true" size={15} />
              <span>Read full page</span>
            </Button>
            <Button variant="outline" onClick={() => void handleCapture(true)}>
              <Highlighter aria-hidden="true" size={15} />
              <span>Read selection</span>
            </Button>
          </div>

          {banner ? (
            <div
              role="status"
              className={
                banner.kind === 'info'
                  ? 'mt-3 flex items-start gap-2 rounded-xl border border-(color:--accent-confirmed-border) bg-(--accent-confirmed-bg) px-3 py-2 text-xs text-(color:--accent-confirmed-ink)'
                  : 'mt-3 flex items-start gap-2 rounded-xl border border-(color:--accent-unclear-border) bg-(--accent-unclear-bg) px-3 py-2 text-xs text-(color:--accent-unclear-ink)'
              }
            >
              {banner.kind === 'info' ? (
                <CheckCircle2 aria-hidden="true" size={15} className="mt-0.5 shrink-0" />
              ) : (
                <AlertTriangle aria-hidden="true" size={15} className="mt-0.5 shrink-0" />
              )}
              <span>{banner.message}</span>
            </div>
          ) : null}

          {/* Collapsible Paste / Edit Toggle Strip */}
          <div className="mt-3 border-t border-(color:--border-subtle) pt-2.5">
            <div className="flex flex-wrap items-center justify-between gap-1.5">
              <button
                type="button"
                aria-expanded={editorOpen}
                onClick={() => setEditorOpen((open) => !open)}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-lg px-2 text-xs font-medium text-(color:--ink-secondary) hover:bg-(--bg-surface-muted) hover:text-(color:--ink-primary)"
              >
                {editorOpen ? (
                  <ChevronUp aria-hidden="true" size={14} />
                ) : (
                  <ChevronDown aria-hidden="true" size={14} />
                )}
                <span>{reviewedText ? 'Edit or paste another request' : 'Paste request manually'}</span>
              </button>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={handleLoadSample}
                  className="inline-flex min-h-9 items-center gap-1 rounded-lg px-2 text-xs font-medium text-(color:--accent-teal) hover:bg-(--bg-surface-muted)"
                >
                  <Sparkles aria-hidden="true" size={13} />
                  <span>Try sample</span>
                </button>
                {reviewedText || draftInput ? (
                  <button
                    type="button"
                    onClick={handleClear}
                    className="inline-flex min-h-9 items-center gap-1 rounded-lg px-2 text-xs font-medium text-(color:--ink-muted) hover:bg-(--bg-surface-muted) hover:text-(color:--ink-primary)"
                  >
                    <Trash2 aria-hidden="true" size={13} />
                    <span>Clear</span>
                  </button>
                ) : null}
              </div>
            </div>

            {editorOpen ? (
              <div className="mt-2.5 space-y-2.5">
                <TextArea
                  label="Client request text"
                  hint="Press Ctrl+Enter (or Cmd+Enter) to review."
                  placeholder={copy.composerPlaceholder}
                  rows={4}
                  value={draftInput}
                  error={inputError}
                  onChange={(e) => {
                    setDraftInput(e.target.value);
                    if (inputError) setInputError(undefined);
                  }}
                  onKeyDown={(e) => {
                    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                      e.preventDefault();
                      handleReviewManual();
                    }
                  }}
                />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Button variant="primary" onClick={handleReviewManual}>
                      {copy.composerSubmit}
                    </Button>
                    <Button variant="outline" onClick={() => void handlePasteFromClipboard()}>
                      <ClipboardPaste aria-hidden="true" size={14} />
                      <span>Paste &amp; review</span>
                    </Button>
                  </div>
                  {draftInput.trim() ? (
                    <span className="font-mono text-[11px] text-(color:--ink-muted)">
                      {draftInput.trim().length.toLocaleString()} chars
                    </span>
                  ) : null}
                </div>
              </div>
            ) : null}
          </div>
        </Card>

        {/* Review Summary + Organized Tabs */}
        {result ? (
          <div className="space-y-3.5">
            {/* Engine Notices (short input / unsupported language / truncation) */}
            {result.notices.length > 0 ? (
              <div className="space-y-1.5">
                {result.notices.map((n) => (
                  <p
                    key={n.code}
                    role="status"
                    className="rounded-xl border border-(color:--accent-unclear-border) bg-(--accent-unclear-bg) px-3 py-2 text-xs text-(color:--accent-unclear-ink)"
                  >
                    {n.message}
                  </p>
                ))}
              </div>
            ) : null}

            {/* Summary Dashboard Card */}
            <Card>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1 rounded-full border border-(color:--accent-confirmed-border) bg-(--accent-confirmed-bg) px-2.5 py-0.5 font-mono text-[11px] font-medium text-(color:--accent-confirmed-ink)">
                  <ShieldCheck aria-hidden="true" size={12} />
                  <span>{copy.guardVerified(result.guard.verified, result.guard.total)}</span>
                </span>
                <span className="font-mono text-[11px] text-(color:--ink-muted)">
                  {result.findings.length} points
                </span>
              </div>

              {/* Interactive 3-Column Scoreboard */}
              <div
                role="group"
                aria-label="Filter findings by label"
                className="mt-2.5 grid grid-cols-3 gap-2"
              >
                <button
                  type="button"
                  aria-pressed={filter === 'Confirmed'}
                  onClick={() => setFilter((cur) => (cur === 'Confirmed' ? 'All' : 'Confirmed'))}
                  className={`flex flex-col items-center rounded-xl border px-2 py-2 text-center transition-all ${
                    filter === 'Confirmed'
                      ? 'border-(color:--accent-confirmed-ink) bg-(--accent-confirmed-bg) ring-2 ring-(color:--accent-teal)'
                      : 'border-(color:--accent-confirmed-border) bg-(--accent-confirmed-bg)/70 hover:bg-(--accent-confirmed-bg)'
                  }`}
                >
                  <strong className="font-serif text-lg leading-none font-bold text-(color:--accent-confirmed-ink)">
                    {counts.Confirmed}
                  </strong>
                  <span className="mt-1 text-[11px] font-semibold text-(color:--accent-confirmed-ink)">
                    Confirmed
                  </span>
                </button>

                <button
                  type="button"
                  aria-pressed={filter === 'Unclear'}
                  onClick={() => setFilter((cur) => (cur === 'Unclear' ? 'All' : 'Unclear'))}
                  className={`flex flex-col items-center rounded-xl border px-2 py-2 text-center transition-all ${
                    filter === 'Unclear'
                      ? 'border-(color:--accent-unclear-ink) bg-(--accent-unclear-bg) ring-2 ring-(color:--accent-teal)'
                      : 'border-(color:--accent-unclear-border) bg-(--accent-unclear-bg)/70 hover:bg-(--accent-unclear-bg)'
                  }`}
                >
                  <strong className="font-serif text-lg leading-none font-bold text-(color:--accent-unclear-ink)">
                    {counts.Unclear}
                  </strong>
                  <span className="mt-1 text-[11px] font-semibold text-(color:--accent-unclear-ink)">
                    Unclear
                  </span>
                </button>

                <button
                  type="button"
                  aria-pressed={filter === 'Missing'}
                  onClick={() => setFilter((cur) => (cur === 'Missing' ? 'All' : 'Missing'))}
                  className={`flex flex-col items-center rounded-xl border px-2 py-2 text-center transition-all ${
                    filter === 'Missing'
                      ? 'border-(color:--accent-missing-ink) bg-(--accent-missing-bg) ring-2 ring-(color:--accent-teal)'
                      : 'border-(color:--accent-missing-border) bg-(--accent-missing-bg)/70 hover:bg-(--accent-missing-bg)'
                  }`}
                >
                  <strong className="font-serif text-lg leading-none font-bold text-(color:--accent-missing-ink)">
                    {counts.Missing}
                  </strong>
                  <span className="mt-1 text-[11px] font-semibold text-(color:--accent-missing-ink)">
                    Missing
                  </span>
                </button>
              </div>

              {/* Project Type Override */}
              <div className="mt-3">
                <Select
                  label={copy.projectTypeLabel}
                  value={typeOverride ?? 'auto'}
                  options={projectTypeOptions}
                  onChange={(e) => {
                    const val = e.target.value;
                    setTypeOverride(val === 'auto' ? undefined : (val as ProjectType));
                  }}
                />
              </div>
            </Card>

            {/* Three Organized Side-Panel Tabs */}
            <Tabs
              label="Extension review sections"
              tabs={[
                {
                  id: 'review',
                  label: `Review (${filteredFindings.length})`,
                  content: (
                    <div className="space-y-3">
                      <div ref={highlightBoxRef}>
                        <Card>
                          <div className="mb-2 flex items-center justify-between gap-2">
                            <h2 className="text-xs font-semibold tracking-wide text-(color:--ink-muted) uppercase">
                              {copy.originalHeading} · Verified highlights
                            </h2>
                          </div>
                          <div className="max-h-44 overflow-y-auto pr-1 text-sm">
                            <HighlightedText
                              text={result.input}
                              findings={result.findings}
                              activeFindingId={activeId}
                              onSelectFinding={handleSelectHighlight}
                            />
                          </div>
                        </Card>
                      </div>

                      {filter !== 'All' ? (
                        <div className="flex items-center justify-between rounded-xl bg-(--bg-surface-muted) px-3 py-1.5 text-xs">
                          <span>
                            Showing <strong>{filter}</strong> ({filteredFindings.length})
                          </span>
                          <button
                            type="button"
                            onClick={() => setFilter('All')}
                            className="font-semibold text-(color:--accent-teal) hover:underline"
                          >
                            Show all ({result.findings.length})
                          </button>
                        </div>
                      ) : null}

                      <div className="space-y-2.5">
                        {filteredFindings.length > 0 ? (
                          filteredFindings.map((f) => (
                            <FindingCard
                              key={f.id}
                              finding={f}
                              focused={activeId === f.id}
                              onShowInText={handleShowInText}
                            />
                          ))
                        ) : (
                          <Card muted>
                            <p className="text-xs text-(color:--ink-secondary)">
                              No {filter.toLowerCase()} items in this request.
                            </p>
                          </Card>
                        )}
                      </div>
                    </div>
                  ),
                },
                {
                  id: 'questions',
                  label: `Questions (${result.questions.length})`,
                  content: (
                    <div className="space-y-3">
                      {result.questions.length > 0 ? (
                        <>
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <p className="text-xs text-(color:--ink-secondary)">
                              Ranked so blocking gaps are answered first.
                            </p>
                            <CopyButton
                              text={questionsToText(result.questions)}
                              label={copy.copyAllQuestions}
                            />
                          </div>

                          <div className="space-y-2.5">
                            {result.questions.map((q, idx) => (
                              <Card key={q.id}>
                                <div className="flex items-center justify-between gap-2">
                                  <span className="font-mono text-[11px] font-semibold text-(color:--ink-muted) uppercase">
                                    #{idx + 1} · {TOPIC_LABELS[q.topic] ?? q.topic}
                                  </span>
                                  <span
                                    className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold uppercase ${
                                      q.priority === 'Blocking'
                                        ? 'bg-(--accent-missing-bg) text-(color:--accent-missing-ink)'
                                        : q.priority === 'Important'
                                          ? 'bg-(--accent-unclear-bg) text-(color:--accent-unclear-ink)'
                                          : 'bg-(--bg-surface-muted) text-(color:--ink-secondary)'
                                    }`}
                                  >
                                    {q.priority}
                                  </span>
                                </div>
                                <p className="mt-2 text-sm text-(color:--ink-primary)">{q.text}</p>
                                <div className="mt-2.5 flex justify-end">
                                  <CopyButton text={q.text} label="Copy" />
                                </div>
                              </Card>
                            ))}
                          </div>
                        </>
                      ) : (
                        <Card muted>
                          <p className="text-xs text-(color:--ink-secondary)">
                            No open client questions — every checked decision was confirmed!
                          </p>
                        </Card>
                      )}
                    </div>
                  ),
                },
                {
                  id: 'brief',
                  label: 'Brief',
                  content: (
                    <div className="space-y-3">
                      <div className="flex flex-wrap gap-2">
                        <CopyButton text={toPlainText(result)} label={copy.copyBrief} />
                        <CopyButton text={toMarkdown(result)} label={copy.copyMarkdown} />
                        <Button
                          variant="outline"
                          onClick={() => downloadMarkdown('briefready-draft.md', toMarkdown(result))}
                        >
                          <Download aria-hidden="true" size={14} />
                          <span>.md</span>
                        </Button>
                      </div>

                      <Card>
                        <h2 className="font-serif text-sm font-semibold">
                          Confirmed-only draft brief
                        </h2>
                        <p className="mt-0.5 text-xs text-(color:--ink-muted)">
                          Unstated details stay “To be confirmed” — nothing is guessed.
                        </p>
                        <dl className="mt-3 divide-y divide-(color:--border-subtle)">
                          {result.brief.map((field) => (
                            <div key={field.key} className="py-2 first:pt-0 last:pb-0">
                              <dt className="text-xs font-semibold text-(color:--ink-secondary)">
                                {field.label}
                              </dt>
                              <dd
                                className={
                                  field.status === 'confirmed'
                                    ? 'mt-0.5 text-sm font-medium text-(color:--ink-primary)'
                                    : 'mt-0.5 text-xs italic text-(color:--ink-muted)'
                                }
                              >
                                {field.value}
                              </dd>
                            </div>
                          ))}
                        </dl>
                      </Card>

                      {result.checklist.length > 0 ? (
                        <Card>
                          <h2 className="font-serif text-sm font-semibold">
                            Deliverables checklist ({result.checklist.length})
                          </h2>
                          <ul className="mt-2.5 space-y-2">
                            {result.checklist.map((item) => {
                              const checked = Boolean(tickedIds[item.id]);
                              return (
                                <li key={item.id}>
                                  <label className="flex cursor-pointer items-start gap-2.5 text-sm">
                                    <input
                                      type="checkbox"
                                      checked={checked}
                                      onChange={() =>
                                        setTickedIds((prev) => ({
                                          ...prev,
                                          [item.id]: !prev[item.id],
                                        }))
                                      }
                                      className="mt-1 size-4 shrink-0 rounded accent-(--accent-teal)"
                                    />
                                    <span
                                      className={
                                        checked
                                          ? 'line-through text-(color:--ink-muted)'
                                          : 'text-(color:--ink-primary)'
                                      }
                                    >
                                      {item.text}
                                    </span>
                                  </label>
                                </li>
                              );
                            })}
                          </ul>
                        </Card>
                      ) : null}

                      <Card muted>
                        <p className="text-xs text-(color:--ink-secondary)">
                          Need to edit fields, create a Client Clarification Link with the Visual
                          Style Chooser, or lock Version 1 in Scope Guard?
                        </p>
                        <div className="mt-2.5">
                          <Button variant="outline" onClick={handleOpenFullWorkspace}>
                            <ExternalLink aria-hidden="true" size={14} />
                            <span>Open in full workspace</span>
                          </Button>
                        </div>
                      </Card>
                    </div>
                  ),
                },
              ]}
            />
          </div>
        ) : null}

        <footer className="pb-2 text-center text-[11px] text-(color:--ink-muted)">
          {copy.honestyNote}
        </footer>
      </main>
    </div>
  );
}

const rootEl = document.getElementById('root');
if (rootEl) {
  createRoot(rootEl).render(
    <StrictMode>
      <SidePanelApp />
    </StrictMode>,
  );
}
