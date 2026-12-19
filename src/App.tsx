import {
  Component,
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { ReactNode } from "react";
import { ENGINE_VERSION, RULES_VERSION } from "./engine";
import type { AnalysisResult, Finding, ProjectType } from "./engine";
import { foldReplies } from "./engine/reply/merge";
import { lockVersion } from "./engine/scope/lock";
import { SAMPLES } from "./samples";
import {
  clearAllSavedData,
  createEmptyProject,
  deriveProjectTitle,
  loadProjectsStore,
  PROJECTS_STORAGE_KEY,
  saveProjectsStore,
  useAnalysis,
  ANALYSIS_TIMEOUT_MESSAGE,
} from "./store";
import type { FilterOption, ProjectSession } from "./store";
import { ClientApp } from "./ui/client/ClientApp";
import { copy } from "./ui/copy";
import { DraftPane } from "./ui/draft";
import { ScopeGuardPane } from "./ui/guard/ScopeGuardPane";
import { ClientLinkPane } from "./ui/link/ClientLinkPane";
import type { IssuedLinkRecord } from "./ui/link/ClientLinkPane";
import {
  Button,
  Card,
  CopyButton,
  Dialog,
  Disclosure,
  LiveRegion,
} from "./ui/primitives";
import { Composer, ReviewPane } from "./ui/review";
import { parseRoute } from "./ui/route";
import { AppShell, useFocusHeading, useTone } from "./ui/shell";
import { ExampleCards } from "./ui/shell/ExampleCards";
import { Intro } from "./ui/shell/Intro";
import type { SidebarProjectSummary, WorkspaceMode } from "./ui/shell/Sidebar";

const Gallery = import.meta.env.DEV ? lazy(() => import("./ui/Gallery")) : null;

export class GlobalErrorBoundary extends Component<
  { children: ReactNode },
  { errorMessage: string | null }
> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { errorMessage: null };
  }

  static getDerivedStateFromError(error: Error) {
    return { errorMessage: error.message || "Unexpected error" };
  }

  override render() {
    if (this.state.errorMessage) {
      const diag = `BriefReady error\nEngine: ${ENGINE_VERSION}\nRules: ${RULES_VERSION}\nMessage: ${this.state.errorMessage}`;
      return (
        <div className="mx-auto max-w-xl p-8">
          <Card>
            <h1 className="font-serif text-2xl font-semibold">
              Something went wrong
            </h1>
            <p className="mt-2 text-sm text-(color:--ink-secondary)">
              BriefReady hit an unexpected error. Your pasted text has not been
              sent anywhere.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <CopyButton text={diag} label="Copy diagnostic" />
              <Button
                variant="outline"
                onClick={() => this.setState({ errorMessage: null })}
              >
                Try again
              </Button>
              <Button
                variant="outline"
                onClick={() => {
                  clearAllSavedData();
                  window.location.reload();
                }}
              >
                Clear saved data and reload
              </Button>
            </div>
            <p className="mt-3 text-xs text-(color:--ink-muted)">
              If &ldquo;Try again&rdquo; keeps failing, clearing saved data
              removes the projects kept in this browser and starts fresh.
            </p>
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
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);
  return parseRoute(hash, import.meta.env.DEV);
}

interface InitialStoreBoot {
  projects: ProjectSession[];
  activeProjectId: string;
  autosave: boolean;
  storageError: boolean;
}

function bootInitialStore(): InitialStoreBoot {
  const loaded = loadProjectsStore();
  if (loaded.store && loaded.store.projects.length > 0) {
    return {
      projects: loaded.store.projects,
      activeProjectId: loaded.store.activeProjectId,
      autosave: true,
      storageError: loaded.error,
    };
  }
  const first = createEmptyProject("proj-1");
  return {
    projects: [first],
    activeProjectId: first.id,
    autosave: false,
    storageError: loaded.error,
  };
}

/**
 * Filters out open questions whose topic corresponds to a Brief field that the user
 * has explicitly filled in via manual Brief edits (so resolved items do not keep nagging).
 */
function withResolvedEditsApplied(
  result: AnalysisResult | null,
  edits: Readonly<Record<string, string>>,
): AnalysisResult | null {
  if (!result) return null;
  const manuallyResolvedTopics = new Set<string>();
  for (const field of result.brief) {
    const edited = edits[field.key]?.trim();
    if (edited && edited !== "To be confirmed" && edited !== "None stated") {
      manuallyResolvedTopics.add(field.key);
      if (field.key === "deliverables")
        manuallyResolvedTopics.add("deliverable");
    }
  }
  if (manuallyResolvedTopics.size === 0) return result;
  const remainingQuestions = result.questions.filter(
    (q) => !manuallyResolvedTopics.has(q.topic),
  );
  if (remainingQuestions.length === result.questions.length) return result;
  return {
    ...result,
    questions: remainingQuestions,
  };
}

function Workspace({ initialRequest }: { initialRequest?: string }) {
  const { tone, toggle } = useTone();
  const { ref, request: focusHeading } = useFocusHeading();
  const boot = useMemo(() => bootInitialStore(), []);

  const [projects, setProjects] = useState<ProjectSession[]>(
    () => boot.projects,
  );
  const [activeProjectId, setActiveProjectId] = useState<string>(
    () => boot.activeProjectId,
  );
  const [autosave, setAutosave] = useState<boolean>(() => boot.autosave);
  const [storageError, setStorageError] = useState<boolean>(
    () => boot.storageError,
  );
  const [filter, setFilter] = useState<FilterOption>("All");
  const [reviewSeq, setReviewSeq] = useState<number>(() =>
    boot.projects.some((p) => p.request.length > 0) ? 1 : 0,
  );
  const [lockDialogOpen, setLockDialogOpen] = useState(false);
  const [deleteCandidateId, setDeleteCandidateId] = useState<string | null>(null);
  // Set when another tab changes or clears the saved projects after this tab loaded them.
  const [staleTab, setStaleTab] = useState(false);
  const [announcement, setAnnouncement] = useState("");

  const composerTextareaRef = useRef<HTMLTextAreaElement | null>(null);
  const consumedInitialRef = useRef(false);
  const lastSeqRef = useRef(0);
  const lastRequestRef = useRef("");
  const nextProjCounterRef = useRef(boot.projects.length + 1);

  const activeProject: ProjectSession =
    projects.find((p) => p.id === activeProjectId) ??
    projects[0] ??
    createEmptyProject("proj-1");

  const updateProject = useCallback(
    (projectId: string, updater: (prev: ProjectSession) => ProjectSession) => {
      setProjects((prev) =>
        prev.map((p) =>
          p.id === projectId
            ? { ...updater(p), updatedAt: new Date().toISOString() }
            : p,
        ),
      );
    },
    [],
  );

  const updateActiveProject = useCallback(
    (updater: (prev: ProjectSession) => ProjectSession) => {
      updateProject(activeProject.id, updater);
    },
    [activeProject.id, updateProject],
  );

  const analysis = useAnalysis(
    activeProject.request,
    activeProject.typeOverride,
  );
  // Imported client replies are re-applied on top of the current review, so they survive a change of
  // project type or a corrected request. (`mergedResult` is only present in older saves.)
  const rawActiveResult = useMemo(() => {
    const base = activeProject.mergedResult ?? analysis.result;
    if (!base || activeProject.replies.length === 0) return base;
    try {
      return foldReplies(base, activeProject.replies);
    } catch {
      return base;
    }
  }, [activeProject.mergedResult, activeProject.replies, analysis.result]);
  const activeResult = useMemo(
    () => withResolvedEditsApplied(rawActiveResult, activeProject.edits),
    [rawActiveResult, activeProject.edits],
  );

  const customQuestionViews = activeProject.customQuestions.map((c) => {
    const sent = activeProject.issuedLinks
      .flatMap((l) => l.questions)
      .find((q) => q.id === c.id);
    const reply = activeResult?.findings.find(
      (f) => f.source.startsWith("reply:") && f.source.endsWith(`:${c.id}`),
    );
    return {
      id: c.id,
      text: sent?.x ?? c.text,
      status: reply
        ? ("Answered" as const)
        : sent
          ? ("Sent to client" as const)
          : ("Not sent yet" as const),
      answer: reply?.quote,
    };
  });

  useEffect(() => {
    if (consumedInitialRef.current || !initialRequest) return;
    consumedInitialRef.current = true;
    const trimmed = initialRequest.trim();
    if (trimmed) {
      if (activeProject.request.length > 0 || activeProject.input.trim()) {
        const freshId = `proj-${Date.now()}-${nextProjCounterRef.current++}`;
        const fresh: ProjectSession = {
          ...createEmptyProject(freshId),
          title: deriveProjectTitle(trimmed),
          input: trimmed,
          request: trimmed,
        };
        setProjects((prev) => [fresh, ...prev]);
        setActiveProjectId(freshId);
      } else {
        updateActiveProject((p) => ({
          ...p,
          title: p.titleEdited ? p.title : deriveProjectTitle(trimmed),
          input: trimmed,
          request: trimmed,
          mode: "review",
        }));
      }
      setReviewSeq((s) => s + 1);
    }
    if (
      typeof window !== "undefined" &&
      window.location.hash.startsWith("#r=")
    ) {
      window.history.replaceState(
        null,
        "",
        window.location.pathname + window.location.search,
      );
    }
  }, [
    initialRequest,
    activeProject.request.length,
    activeProject.input,
    updateActiveProject,
  ]);

  // Keep project title smartly updated from deliverable or request words
  useEffect(() => {
    if (!rawActiveResult || !activeProject.request || activeProject.titleEdited)
      return;
    const deliv = rawActiveResult.brief.find(
      (b) => b.key === "deliverable" || b.key === "deliverables",
    )?.value;
    const nextTitle = deriveProjectTitle(activeProject.request, deliv);
    if (nextTitle !== activeProject.title) {
      setProjects((prev) =>
        prev.map((p) =>
          p.id === activeProject.id ? { ...p, title: nextTitle } : p,
        ),
      );
    }
  }, [
    rawActiveResult,
    activeProject.id,
    activeProject.request,
    activeProject.title,
    activeProject.titleEdited,
  ]);

  useEffect(() => {
    if (reviewSeq === 0 || reviewSeq === lastSeqRef.current) return;
    if (analysis.status !== "done" || !analysis.result) return;
    lastSeqRef.current = reviewSeq;
    focusHeading();
    if (activeProject.request === lastRequestRef.current) {
      setAnnouncement(copy.sameRequestNotice);
    } else {
      lastRequestRef.current = activeProject.request;
      const confirmed = analysis.result.findings.filter(
        (f) => f.label === "Confirmed",
      ).length;
      const unclear = analysis.result.findings.filter(
        (f) => f.label === "Unclear",
      ).length;
      const missing = analysis.result.findings.filter(
        (f) => f.label === "Missing",
      ).length;
      setAnnouncement(copy.reviewReady(confirmed, unclear, missing));
    }
  }, [
    analysis.status,
    analysis.result,
    reviewSeq,
    activeProject.request,
    focusHeading,
  ]);

  useEffect(() => {
    if (!autosave) return;
    const onStorage = (event: StorageEvent) => {
      if (event.storageArea !== window.localStorage) return;
      if (event.key === null || event.key === PROJECTS_STORAGE_KEY) {
        setStaleTab(true);
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [autosave]);

  // Immediate persistence whenever autosave is enabled (#8, #14, #15)
  useEffect(() => {
    if (!autosave || staleTab) return;
    const ok = saveProjectsStore({
      version: 2,
      activeProjectId: activeProject.id,
      projects,
    });
    if (!ok) setStorageError(true);
  }, [autosave, staleTab, activeProject.id, projects]);

  function handleSubmit(text: string) {
    const trimmed = text.trim();
    if (!trimmed) return;
    const same = trimmed === activeProject.request;
    // Lock in the detected projectType when updating an existing project's request so clarifications
    // don't unexpectedly flip projectType and spawn repetitive new Missing questions (#2).
    const preservedType: ProjectType | undefined =
      activeProject.typeOverride ??
      (activeProject.request && rawActiveResult
        ? rawActiveResult.projectType.type
        : undefined);

    updateActiveProject((p) => ({
      ...p,
      title: p.titleEdited ? p.title : deriveProjectTitle(trimmed),
      input: trimmed,
      request: trimmed,
      typeOverride: preservedType,
      mergedResult: same ? p.mergedResult : null,
      mode: "review",
    }));
    setReviewSeq((s) => s + 1);
  }

  function handleSelectSample(id: string) {
    const sample = SAMPLES.find((s) => s.id === id);
    if (!sample) return;
    if (
      activeProject.request.length > 0 &&
      activeProject.request !== sample.text
    ) {
      const freshId = `proj-${Date.now()}-${nextProjCounterRef.current++}`;
      const fresh: ProjectSession = {
        ...createEmptyProject(freshId),
        title: sample.label,
        input: sample.text,
        request: sample.text,
      };
      setProjects((prev) => [fresh, ...prev]);
      setActiveProjectId(freshId);
    } else {
      updateActiveProject((p) => ({
        ...p,
        title: p.titleEdited ? p.title : sample.label,
        input: sample.text,
        request: sample.text,
        typeOverride: undefined,
        edits: {},
        ticks: {},
        mergedResult: null,
        mode: "review",
      }));
    }
    setFilter("All");
    setReviewSeq((s) => s + 1);
  }

  function handleNewChat() {
    // If current project is already blank, simply focus the intro heading (idempotent, #6).
    if (!activeProject.request && !activeProject.input.trim()) {
      updateActiveProject((p) => ({ ...p, mode: "review" }));
      focusHeading();
      return;
    }
    const existingEmpty = projects.find((p) => !p.request && !p.input.trim());
    if (existingEmpty) {
      setActiveProjectId(existingEmpty.id);
    } else {
      const freshId = `proj-${Date.now()}-${nextProjCounterRef.current++}`;
      const fresh = createEmptyProject(freshId);
      setProjects((prev) => [fresh, ...prev]);
      setActiveProjectId(freshId);
    }
    setFilter("All");
    lastRequestRef.current = "";
    setAnnouncement("");
    window.setTimeout(() => focusHeading(), 0);
  }

  function handleSelectProject(id: string) {
    if (id === activeProject.id) return;
    setActiveProjectId(id);
    setFilter("All");
    setLockDialogOpen(false);
  }

  function handleRenameProject(id: string, title: string) {
    const trimmed = title.trim().replace(/\s+/g, " ");
    if (!trimmed) return;
    updateProject(id, (project) => ({
      ...project,
      title: trimmed,
      titleEdited: true,
    }));
  }

  function handleDeleteProject(id: string) {
    const remaining = projects.filter((p) => p.id !== id);
    if (remaining.length === 0) {
      const fresh = createEmptyProject(
        `proj-${Date.now()}-${nextProjCounterRef.current++}`,
      );
      setProjects([fresh]);
      setActiveProjectId(fresh.id);
      return;
    }
    setProjects(remaining);
    if (id === activeProject.id && remaining[0]) {
      setActiveProjectId(remaining[0].id);
    }
  }

  /** A project with nothing in it is removed at once; anything with work in it asks first. */
  function requestDeleteProject(id: string) {
    const project = projects.find((p) => p.id === id);
    if (!project) return;
    if (!project.request && !project.input.trim()) {
      handleDeleteProject(id);
      return;
    }
    setDeleteCandidateId(id);
  }

  function handleClearAllData() {
    const ok = clearAllSavedData();
    if (!ok) setStorageError(true);
    const fresh = createEmptyProject("proj-1");
    setAutosave(false);
    setProjects([fresh]);
    setActiveProjectId(fresh.id);
    setFilter("All");
    lastRequestRef.current = "";
    focusHeading();
  }

  function handleConfirmLock() {
    if (!activeResult) return;
    // Idempotent guard if already locked (#6)
    if (activeProject.versions.length > 0) {
      setLockDialogOpen(false);
      updateActiveProject((p) => ({ ...p, mode: "scope-guard" }));
      return;
    }
    const locked = lockVersion(activeResult, activeProject.edits, {
      id: `v1-${activeProject.id}-${reviewSeq}`,
      lockedAt: new Date().toISOString(),
    });
    updateActiveProject((p) => ({
      ...p,
      versions: [locked],
      mode: "scope-guard",
    }));
    setLockDialogOpen(false);
  }

  function handleSelectSpanInEditor(finding: Finding) {
    const el = composerTextareaRef.current;
    if (!el || finding.start < 0 || !finding.quote) return;
    const text = el.value;
    let selStart = finding.start;
    let selEnd = finding.end;
    if (text.slice(selStart, selEnd) !== finding.quote) {
      const foundIdx = text.indexOf(finding.quote);
      if (foundIdx === -1) return;
      selStart = foundIdx;
      selEnd = foundIdx + finding.quote.length;
    }
    if (typeof el.scrollIntoView === "function") {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
    }
    el.focus();
    el.setSelectionRange(selStart, selEnd);
  }

  const mode: WorkspaceMode =
    activeProject.mode === "scope-guard" && activeProject.versions.length === 0
      ? "review"
      : activeProject.mode === "client-link" && !activeResult
        ? "review"
        : activeProject.mode;

  const setMode = (nextMode: WorkspaceMode) => {
    updateActiveProject((p) => ({ ...p, mode: nextMode }));
  };

  const showIntro = !activeProject.request;
  const modeLabel =
    mode === "client-link"
      ? "Client link"
      : mode === "scope-guard"
        ? "Scope guard"
        : copy.modeReview;

  const sidebarProjects: SidebarProjectSummary[] = projects.map((p) => ({
    id: p.id,
    title: p.title,
    hasRequest: p.request.length > 0,
    lockedVersion: p.versions[p.versions.length - 1]?.version,
  }));

  return (
    <AppShell
      tone={tone}
      onToggleTone={toggle}
      onNewChat={handleNewChat}
      modeName={modeLabel}
      mode={mode}
      onModeChange={setMode}
      showClientLink={Boolean(activeResult)}
      showScopeGuard={activeProject.versions.length > 0}
      projects={sidebarProjects}
      activeProjectId={activeProject.id}
      onSelectProject={handleSelectProject}
      onRenameProject={handleRenameProject}
      onDeleteProject={requestDeleteProject}
      wide={!showIntro}
    >
      <LiveRegion message={announcement} />

      {staleTab ? (
        <div
          role="alert"
          className="no-print mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-(color:--accent-unclear-border) bg-(--accent-unclear-bg) px-4 py-3 text-sm text-(color:--accent-unclear-ink)"
        >
          <span>
            Your saved projects were changed in another tab. This tab has
            paused saving so it doesn&apos;t overwrite them.
          </span>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="primary"
              onClick={() => window.location.reload()}
            >
              Reload to see them
            </Button>
            <Button variant="outline" onClick={() => setStaleTab(false)}>
              Keep this tab&apos;s version
            </Button>
          </div>
        </div>
      ) : null}

      <div className="no-print">
        {mode === "client-link" && activeResult ? (
          <ClientLinkPane
            key={activeProject.id}
            result={activeResult}
            issuedLinks={activeProject.issuedLinks as IssuedLinkRecord[]}
            importedHashes={activeProject.importedHashes}
            autosave={autosave}
            onEnableAutosave={() => setAutosave(true)}
            askedTopics={activeProject.askedTopics}
            customQuestions={activeProject.customQuestions}
            onAddCustomQuestion={(question) =>
              updateActiveProject((p) => ({
                ...p,
                customQuestions: [...p.customQuestions, question],
              }))
            }
            onBackToReview={() => setMode("review")}
            onIssueLink={(rec) =>
              updateActiveProject((p) => {
                const newlyAsked = rec.questions
                  .map((q) => q.topic)
                  .filter((t) => t !== "scope" && !p.askedTopics.includes(t));
                return {
                  ...p,
                  issuedLinks: [...p.issuedLinks, rec],
                  askedTopics: [...p.askedTopics, ...newlyAsked],
                };
              })
            }
            onImportReply={(saved, unclearTopics) => {
              updateActiveProject((p) => ({
                ...p,
                // Unanswered topics go back into the link builder.
                askedTopics: p.askedTopics.filter(
                  (t) => !unclearTopics.includes(t),
                ),
                replies: [...p.replies, saved],
                importedHashes: [...p.importedHashes, saved.fingerprint],
              }));
            }}
          />
        ) : mode === "scope-guard" && activeProject.versions.length > 0 ? (
          <ScopeGuardPane
            key={activeProject.id}
            versions={activeProject.versions}
            parkedItems={activeProject.parkedScopeItems}
            onBackToReview={() => setMode("review")}
            onParkedChange={(items) =>
              updateActiveProject((p) => ({ ...p, parkedScopeItems: items }))
            }
            onCreateVersion={(next) =>
              updateActiveProject((p) => ({
                ...p,
                versions: [...p.versions, next],
              }))
            }
          />
        ) : showIntro ? (
          <>
            <Intro headingRef={ref} />
            <Composer
              textareaRef={composerTextareaRef}
              value={activeProject.input}
              onChange={(input) =>
                updateActiveProject((p) => ({ ...p, input }))
              }
              onSubmit={handleSubmit}
            />
            <ExampleCards
              examples={SAMPLES.slice(0, 3)}
              onSelect={handleSelectSample}
            />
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
                        <span className="text-sm font-medium text-(color:--ink-primary)">
                          {sample.label}
                        </span>
                        <span className="text-xs text-(color:--ink-muted)">
                          {sample.note}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </Disclosure>
            </div>
            <p className="mt-8 text-sm text-(color:--ink-muted)">
              {copy.privacyLine}
            </p>
          </>
        ) : (
          <>
            <Composer
              textareaRef={composerTextareaRef}
              value={activeProject.input}
              onChange={(input) =>
                updateActiveProject((p) => ({ ...p, input }))
              }
              onSubmit={handleSubmit}
              compact
            />

            {analysis.status === "running" ? (
              <div className="mt-6">
                <Card>
                  <p
                    role="status"
                    className="text-sm text-(color:--ink-secondary)"
                  >
                    {copy.runningAnalysis}
                  </p>
                </Card>
              </div>
            ) : null}

            {analysis.status === "error" ? (
              <div className="mt-6">
                <Card>
                  <p
                    role="alert"
                    className="text-sm text-(color:--accent-missing-ink)"
                  >
                    {analysis.error === ANALYSIS_TIMEOUT_MESSAGE
                      ? ANALYSIS_TIMEOUT_MESSAGE
                      : copy.analysisError}
                  </p>
                  <div className="mt-3">
                    <Button variant="outline" onClick={handleNewChat}>
                      {copy.startOver}
                    </Button>
                  </div>
                </Card>
              </div>
            ) : null}

            {analysis.status === "done" && activeResult ? (
              <ReviewPane
                key={activeProject.id}
                result={activeResult}
                filter={filter}
                onFilterChange={setFilter}
                onTypeOverride={(projectType) =>
                  updateActiveProject((p) => ({
                    ...p,
                    typeOverride: projectType,
                    mergedResult: null,
                  }))
                }
                onOpenClientLink={() => setMode("client-link")}
                onSelectSpanInEditor={handleSelectSpanInEditor}
                headingRef={ref}
                isFirstReview={reviewSeq <= 1}
                rightPane={
                  <DraftPane
                    customQuestions={customQuestionViews}
                    result={activeResult}
                    edits={activeProject.edits}
                    ticks={activeProject.ticks}
                    customChecklist={activeProject.customChecklist}
                    questionEdits={activeProject.questionEdits}
                    autosave={autosave}
                    storageError={storageError}
                    lockedVersionNumber={
                      activeProject.versions[activeProject.versions.length - 1]
                        ?.version
                    }
                    onLockVersion1={() => setLockDialogOpen(true)}
                    onOpenScopeGuard={() => setMode("scope-guard")}
                    onEdit={(key, value) =>
                      updateActiveProject((p) => ({
                        ...p,
                        edits: { ...p.edits, [key]: value },
                      }))
                    }
                    onResetEdit={(key) =>
                      updateActiveProject((p) => {
                        const next = { ...p.edits };
                        delete next[key];
                        return { ...p, edits: next };
                      })
                    }
                    onToggleTick={(id) =>
                      updateActiveProject((p) => ({
                        ...p,
                        ticks: { ...p.ticks, [id]: !p.ticks[id] },
                      }))
                    }
                    onAddCustomChecklist={(text) =>
                      updateActiveProject((p) => ({
                        ...p,
                        customChecklist: [
                          ...p.customChecklist,
                          {
                            id: `custom-${Date.now()}-${p.customChecklist.length + 1}`,
                            text,
                          },
                        ],
                      }))
                    }
                    onRemoveCustomChecklist={(id) =>
                      updateActiveProject((p) => ({
                        ...p,
                        customChecklist: p.customChecklist.filter(
                          (c) => c.id !== id,
                        ),
                      }))
                    }
                    onEditQuestion={(id, value) =>
                      updateActiveProject((p) => ({
                        ...p,
                        questionEdits: { ...p.questionEdits, [id]: value },
                      }))
                    }
                    onToggleAutosave={(enabled) => {
                      if (!enabled) clearAllSavedData();
                      setAutosave(enabled);
                    }}
                    onClearAllData={handleClearAllData}
                  />
                }
              />
            ) : null}
          </>
        )}
      </div>

      {analysis.status === "done" && activeResult ? (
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
                  <dd>{activeProject.edits[f.key] ?? f.value}</dd>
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
              {activeProject.customChecklist.map((item) => (
                <li key={item.id}>{item.text}</li>
              ))}
            </ul>
          </div>
          <div>
            <h2 className="text-lg font-semibold">Questions for the client</h2>
            <ol className="mt-2 list-decimal pl-5">
              {activeResult.questions.map((q) => (
                <li key={q.id}>
                  [{q.priority}] {activeProject.questionEdits[q.id] ?? q.text}
                </li>
              ))}
              {customQuestionViews
                .filter((q) => q.status !== "Answered")
                .map((q) => (
                  <li key={q.id}>[Custom] {q.text}</li>
                ))}
            </ol>
          </div>
          <p className="pt-4 text-xs">{copy.printFooter}</p>
        </section>
      ) : null}

      <Dialog
        open={deleteCandidateId !== null}
        title="Delete this project?"
        onClose={() => setDeleteCandidateId(null)}
      >
        <p className="text-sm text-(color:--ink-secondary)">
          &ldquo;
          {projects.find((p) => p.id === deleteCandidateId)?.title ?? "This project"}
          &rdquo; will be removed from this browser, including its brief,
          client links, replies and saved versions. This can&apos;t be undone.
        </p>
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="outline" onClick={() => setDeleteCandidateId(null)}>
            {copy.cancel}
          </Button>
          <Button
            variant="primary"
            onClick={() => {
              if (deleteCandidateId) handleDeleteProject(deleteCandidateId);
              setDeleteCandidateId(null);
            }}
          >
            Delete project
          </Button>
        </div>
      </Dialog>

      <Dialog
        open={lockDialogOpen}
        title="Lock as version 1?"
        onClose={() => setLockDialogOpen(false)}
      >
        <p className="text-sm text-(color:--ink-secondary)">
          This locks the brief as it stands (including your edits) as version 1.
          You can still view and export version 1 at any time.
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
    </AppShell>
  );
}

export default function App() {
  const route = useAppRoute();
  if (route.kind === "gallery" && Gallery) {
    return (
      <GlobalErrorBoundary>
        <Suspense fallback={null}>
          <Gallery />
        </Suspense>
      </GlobalErrorBoundary>
    );
  }
  if (route.kind === "client") {
    return (
      <GlobalErrorBoundary>
        <ClientApp payloadCode={route.payloadCode} />
      </GlobalErrorBoundary>
    );
  }
  return (
    <GlobalErrorBoundary>
      <Workspace
        initialRequest={
          route.kind === "workspace" ? route.initialRequest : undefined
        }
      />
    </GlobalErrorBoundary>
  );
}
