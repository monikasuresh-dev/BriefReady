import { Component, lazy, Suspense, useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { ENGINE_VERSION, RULES_VERSION } from './engine';
import type { AnalysisResult } from './engine';
import { lockVersion } from './engine/scope/lock';
import type { LockedVersion } from './engine/scope/lock';
import { SAMPLES } from './samples';
import {
  clearAllSavedData,
  loadDraft,
  ReviewProvider,
  saveDraft,
  useAnalysis,
  useReviewStore,
} from './store';
import type { SavedDraft } from './store';
import { ClientApp } from './ui/client/ClientApp';
import { copy } from './ui/copy';
import { DraftPane } from './ui/draft';
import { ScopeGuardPane } from './ui/guard/ScopeGuardPane';
import { ClientLinkPane } from './ui/link/ClientLinkPane';
import type { IssuedLinkRecord } from './ui/link/ClientLinkPane';
import { Button, Card, CopyButton, Dialog, Disclosure, LiveRegion } from './ui/primitives';
import { Composer, ReviewPane } from './ui/review';
import { parseRoute } from './ui/route';
import { AppShell, useFocusHeading, useTone } from './ui/shell';
import { ExampleCards } from './ui/shell/ExampleCards';
import { Intro } from './ui/shell/Intro';
import type { WorkspaceMode } from './ui/shell/Sidebar';

const Gallery = import.meta.env.DEV ? lazy(() => import('./ui/Gallery')) : null;

class GlobalErrorBoundary extends Component<{ children: ReactNode }, { errorMessage: string | null }> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { errorMessage: null };
  }

  static getDerivedStateFromError(error: Error) {
    return { errorMessage: error.message || 'Unexpected error' };
  }

  override render() {
    if (this.state.errorMessage) {
      const diag = `BriefReady error\nEngine: ${ENGINE_VERSION}\nRules: ${RULES_VERSION}\nMessage: ${this.state.errorMessage}`;
      return (
        <div className="mx-auto max-w-xl p-8">
          <Card>
            <h1 className="font-serif text-2xl font-semibold">Something went wrong</h1>
            <p className="mt-2 text-sm text-(color:--ink-secondary)">
              BriefReady hit an unexpected error. Your pasted text has not been sent anywhere.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <CopyButton text={diag} label="Copy diagnostic" />
              <Button variant="outline" onClick={() => this.setState({ errorMessage: null })}>
                Try again
              </Button>
            </div>
          </Card>
        </div>
      );
    }
    return this.props.children;
  }
}

function useAppRoute() {
  const [hash, setHash] = useState(() => window.location.hash);
  useEffect(() => {
    const onHash = () => setHash(window.location.hash);
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);
  return parseRoute(hash, import.meta.env.DEV);
}

function Workspace({ initialRequest }: { initialRequest?: string }) {
  const { tone, toggle } = useTone();
  const { ref, request: focusHeading } = useFocusHeading();
  const { state, dispatch } = useReviewStore();
  const analysis = useAnalysis(state.request, state.typeOverride);
  const consumedInitialRef = useRef(false);

  useEffect(() => {
    if (consumedInitialRef.current || !initialRequest) return;
    consumedInitialRef.current = true;
    dispatch({ type: 'SUBMIT_REQUEST', request: initialRequest });
    if (typeof window !== 'undefined' && window.location.hash.startsWith('#r=')) {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
  }, [initialRequest, dispatch]);

  const [mode, setMode] = useState<WorkspaceMode>('review');
  const [mergedResult, setMergedResult] = useState<AnalysisResult | null>(null);
  const [issuedLinks, setIssuedLinks] = useState<IssuedLinkRecord[]>([]);
  const [importedHashes, setImportedHashes] = useState<string[]>([]);
  const [versions, setVersions] = useState<LockedVersion[]>([]);
  const [lockDialogOpen, setLockDialogOpen] = useState(false);

  const [pendingAction, setPendingAction] = useState<(() => void) | null>(null);
  const [pendingRestore, setPendingRestore] = useState<SavedDraft | null>(() => loadDraft().draft);
  const [storageError, setStorageError] = useState(false);
  const [announcement, setAnnouncement] = useState('');
  const lastSeqRef = useRef(0);
  const lastRequestRef = useRef('');

  const activeResult = mergedResult ?? analysis.result;
  const hasEdits = Object.keys(state.edits).length > 0;

  useEffect(() => {
    setMergedResult(null);
  }, [state.request, state.typeOverride]);

  useEffect(() => {
    if (state.reviewSeq === 0 || state.reviewSeq === lastSeqRef.current) return;
    if (analysis.status !== 'done' || !analysis.result) return;
    lastSeqRef.current = state.reviewSeq;
    focusHeading();
    if (state.request === lastRequestRef.current) {
      setAnnouncement(copy.sameRequestNotice);
    } else {
      lastRequestRef.current = state.request;
      const confirmed = analysis.result.findings.filter((f) => f.label === 'Confirmed').length;
      const unclear = analysis.result.findings.filter((f) => f.label === 'Unclear').length;
      const missing = analysis.result.findings.filter((f) => f.label === 'Missing').length;
      setAnnouncement(copy.reviewReady(confirmed, unclear, missing));
    }
  }, [analysis.status, analysis.result, state.reviewSeq, state.request, focusHeading]);

  useEffect(() => {
    if (!state.autosave) return;
    const timer = window.setTimeout(() => {
      const ok = saveDraft({
        input: state.request || state.input,
        typeOverride: state.typeOverride,
        edits: state.edits,
        ticks: state.ticks,
      });
      if (!ok) setStorageError(true);
    }, 500);
    return () => window.clearTimeout(timer);
  }, [state.autosave, state.request, state.input, state.typeOverride, state.edits, state.ticks]);

  function guardEdits(action: () => void) {
    if (hasEdits) setPendingAction(() => action);
    else action();
  }

  function handleSubmit(text: string) {
    if (text !== state.request && hasEdits) {
      setPendingAction(() => () => dispatch({ type: 'SUBMIT_REQUEST', request: text }));
      return;
    }
    setMode('review');
    dispatch({ type: 'SUBMIT_REQUEST', request: text });
  }

  function handleSelectSample(id: string) {
    const sample = SAMPLES.find((s) => s.id === id);
    if (!sample) return;
    guardEdits(() => {
      setMode('review');
      dispatch({ type: 'SUBMIT_REQUEST', request: sample.text });
    });
  }

  function handleNewChat() {
    guardEdits(() => {
      dispatch({ type: 'RESET_ALL' });
      setMergedResult(null);
      setVersions([]);
      setMode('review');
      lastRequestRef.current = '';
      setAnnouncement('');
      focusHeading();
    });
  }

  function handleClearAllData() {
    const ok = clearAllSavedData();
    if (!ok) setStorageError(true);
    dispatch({ type: 'SET_AUTOSAVE', enabled: false });
    dispatch({ type: 'RESET_ALL' });
    setMergedResult(null);
    setVersions([]);
    setMode('review');
    lastRequestRef.current = '';
    focusHeading();
  }

  function handleConfirmLock() {
    if (!activeResult) return;
    const locked = lockVersion(activeResult, state.edits, {
      id: `v1-${state.reviewSeq}`,
      lockedAt: new Date().toISOString(),
    });
    setVersions([locked]);
    setLockDialogOpen(false);
    setMode('scope-guard');
  }

  const showIntro = !state.request;
  const modeLabel = mode === 'client-link' ? 'Client link' : mode === 'scope-guard' ? 'Scope guard' : copy.modeReview;

  return (
    <AppShell
      tone={tone}
      onToggleTone={toggle}
      onNewChat={handleNewChat}
      modeName={modeLabel}
      mode={mode}
      onModeChange={setMode}
      showClientLink={Boolean(activeResult)}
      showScopeGuard={versions.length > 0}
      wide={!showIntro}
    >
      <LiveRegion message={announcement} />

      <div className="no-print">
        {mode === 'client-link' && activeResult ? (
          <ClientLinkPane
            result={activeResult}
            issuedLinks={issuedLinks}
            importedHashes={importedHashes}
            onIssueLink={(rec) => setIssuedLinks((prev) => [...prev, rec])}
            onImportReply={(nextResult, replyHash) => {
              setMergedResult(nextResult);
              setImportedHashes((prev) => [...prev, replyHash]);
            }}
          />
        ) : mode === 'scope-guard' && versions.length > 0 ? (
          <ScopeGuardPane
            versions={versions}
            onCreateVersion={(next) => setVersions((prev) => [...prev, next])}
          />
        ) : showIntro ? (
          <>
            <Intro headingRef={ref} />
            <Composer
              value={state.input}
              onChange={(input) => dispatch({ type: 'SET_INPUT', input })}
              onSubmit={handleSubmit}
            />
            <ExampleCards examples={SAMPLES.slice(0, 3)} onSelect={handleSelectSample} />
            <div className="mt-4">
              <Disclosure summary={copy.moreExamples}>
                <ul className="grid gap-2 sm:grid-cols-3">
                  {SAMPLES.slice(3).map((sample) => (
                    <li key={sample.id}>
                      <button
                        type="button"
                        onClick={() => handleSelectSample(sample.id)}
                        className="flex min-h-11 w-full flex-col items-start gap-1 rounded-xl border border-(color:--border-subtle) bg-(--bg-surface) p-3 text-left hover:bg-(--bg-surface-muted)"
                      >
                        <span className="text-sm font-medium text-(color:--ink-primary)">{sample.label}</span>
                        <span className="text-xs text-(color:--ink-muted)">{sample.note}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </Disclosure>
            </div>
            <p className="mt-8 text-sm text-(color:--ink-muted)">{copy.privacyLine}</p>
          </>
        ) : (
          <>
            <Composer
              value={state.input}
              onChange={(input) => dispatch({ type: 'SET_INPUT', input })}
              onSubmit={handleSubmit}
              compact
            />

            {analysis.status === 'running' ? (
              <div className="mt-6">
                <Card>
                  <p role="status" className="text-sm text-(color:--ink-secondary)">
                    {copy.runningAnalysis}
                  </p>
                </Card>
              </div>
            ) : null}

            {analysis.status === 'error' ? (
              <div className="mt-6">
                <Card>
                  <p role="alert" className="text-sm text-(color:--accent-missing-ink)">
                    {copy.analysisError}
                  </p>
                  <div className="mt-3">
                    <Button variant="outline" onClick={handleNewChat}>
                      {copy.startOver}
                    </Button>
                  </div>
                </Card>
              </div>
            ) : null}

            {analysis.status === 'done' && activeResult ? (
              <ReviewPane
                result={activeResult}
                filter={state.filter}
                onFilterChange={(filter) => dispatch({ type: 'SET_FILTER', filter })}
                onTypeOverride={(projectType) => dispatch({ type: 'SET_TYPE_OVERRIDE', projectType })}
                onOpenClientLink={() => setMode('client-link')}
                headingRef={ref}
                isFirstReview={state.reviewSeq <= 1}
                rightPane={
                  <DraftPane
                    result={activeResult}
                    edits={state.edits}
                    ticks={state.ticks}
                    autosave={state.autosave}
                    storageError={storageError}
                    lockedVersionNumber={versions[versions.length - 1]?.version}
                    onLockVersion1={() => setLockDialogOpen(true)}
                    onEdit={(key, value) => dispatch({ type: 'SET_EDIT', key, value })}
                    onResetEdit={(key) => dispatch({ type: 'RESET_EDIT', key })}
                    onToggleTick={(id) => dispatch({ type: 'TOGGLE_TICK', id })}
                    onToggleAutosave={(enabled) => {
                      if (!enabled) clearAllSavedData();
                      dispatch({ type: 'SET_AUTOSAVE', enabled });
                    }}
                    onClearAllData={handleClearAllData}
                  />
                }
              />
            ) : null}
          </>
        )}
      </div>

      {analysis.status === 'done' && activeResult ? (
        <section className="print-only space-y-6 p-4">
          <h1 className="text-2xl font-bold">Draft brief</h1>
          <p className="text-xs">
            Engine {ENGINE_VERSION} · Rules {RULES_VERSION}
          </p>
          <div>
            <h2 className="text-lg font-semibold">Brief</h2>
            <dl className="mt-2 space-y-1">
              {activeResult.brief.map((f) => (
                <div key={f.key} className="flex gap-2">
                  <dt className="font-semibold">{f.label}:</dt>
                  <dd>{state.edits[f.key] ?? f.value}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div>
            <h2 className="text-lg font-semibold">Deliverables checklist</h2>
            <ul className="mt-2 list-disc pl-5">
              {activeResult.checklist.map((item) => (
                <li key={item.id}>{item.text}</li>
              ))}
            </ul>
          </div>
          <div>
            <h2 className="text-lg font-semibold">Questions for the client</h2>
            <ol className="mt-2 list-decimal pl-5">
              {activeResult.questions.map((q) => (
                <li key={q.id}>
                  [{q.priority}] {q.text}
                </li>
              ))}
            </ol>
          </div>
          <p className="pt-4 text-xs">{copy.printFooter}</p>
        </section>
      ) : null}

      <Dialog open={lockDialogOpen} title="Lock as version 1?" onClose={() => setLockDialogOpen(false)}>
        <p className="text-sm text-(color:--ink-secondary)">
          This locks the brief as it stands (including your edits) as version 1. You can still view and export version 1 at any time.
        </p>
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="outline" onClick={() => setLockDialogOpen(false)}>
            {copy.cancel}
          </Button>
          <Button variant="primary" onClick={handleConfirmLock}>
            Lock version 1
          </Button>
        </div>
      </Dialog>

      <Dialog open={pendingAction !== null} title={copy.editProtectTitle} onClose={() => setPendingAction(null)}>
        <p className="text-sm text-(color:--ink-secondary)">{copy.editProtectBody}</p>
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="outline" onClick={() => setPendingAction(null)}>
            {copy.cancel}
          </Button>
          <Button
            variant="primary"
            onClick={() => {
              const fn = pendingAction;
              setPendingAction(null);
              fn?.();
            }}
          >
            {copy.continueAction}
          </Button>
        </div>
      </Dialog>

      <Dialog open={pendingRestore !== null} title={copy.restoreTitle} onClose={() => setPendingRestore(null)}>
        <p className="text-sm text-(color:--ink-secondary)">{copy.restoreBody}</p>
        <div className="mt-4 flex justify-end gap-2">
          <Button
            variant="outline"
            onClick={() => {
              clearAllSavedData();
              setPendingRestore(null);
            }}
          >
            {copy.discardAction}
          </Button>
          <Button
            variant="primary"
            onClick={() => {
              if (pendingRestore) dispatch({ type: 'RESTORE_DRAFT', draft: pendingRestore });
              setPendingRestore(null);
            }}
          >
            {copy.restoreAction}
          </Button>
        </div>
      </Dialog>
    </AppShell>
  );
}

export default function App() {
  const route = useAppRoute();
  if (route.kind === 'gallery' && Gallery) {
    return (
      <GlobalErrorBoundary>
        <Suspense fallback={null}>
          <Gallery />
        </Suspense>
      </GlobalErrorBoundary>
    );
  }
  if (route.kind === 'client') {
    return (
      <GlobalErrorBoundary>
        <ClientApp payloadCode={route.payloadCode} />
      </GlobalErrorBoundary>
    );
  }
  return (
    <GlobalErrorBoundary>
      <ReviewProvider>
        <Workspace initialRequest={route.kind === 'workspace' ? route.initialRequest : undefined} />
      </ReviewProvider>
    </GlobalErrorBoundary>
  );
}
