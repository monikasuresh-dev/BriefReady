import {
  Check,
  FolderKanban,
  Link2,
  Lock,
  MessageSquarePlus,
  Pencil,
  ScanSearch,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { FormEvent, KeyboardEvent } from 'react';
import { copy } from '../copy';
import { Button, IconButton } from '../primitives';
import { BrandIcon } from './BrandIcon';

export type WorkspaceMode = 'review' | 'client-link' | 'scope-guard';

export interface SidebarProjectSummary {
  id: string;
  title: string;
  hasRequest: boolean;
  lockedVersion?: number;
}

export interface SidebarProps {
  onNewChat: () => void;
  mode?: WorkspaceMode;
  onModeChange?: (mode: WorkspaceMode) => void;
  showClientLink?: boolean;
  showScopeGuard?: boolean;
  projects?: readonly SidebarProjectSummary[];
  activeProjectId?: string;
  onSelectProject?: (id: string) => void;
  onRenameProject?: (id: string, title: string) => void;
  onDeleteProject?: (id: string) => void;
}

// Brand, New chat, Workspace modes, ChatGPT-style Project conversations list, and privacy footer.
export function Sidebar({
  onNewChat,
  mode = 'review',
  onModeChange,
  showClientLink = false,
  showScopeGuard = false,
  projects = [],
  activeProjectId,
  onSelectProject,
  onRenameProject,
  onDeleteProject,
}: SidebarProps) {
  const [renamingProjectId, setRenamingProjectId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const renameInputRef = useRef<HTMLInputElement>(null);
  const visibleProjects = projects.filter((p) => p.hasRequest || projects.length > 1);

  useEffect(() => {
    if (renamingProjectId) renameInputRef.current?.focus();
  }, [renamingProjectId]);

  function cancelRename() {
    setRenamingProjectId(null);
    setRenameValue('');
  }

  function saveRename(event: FormEvent<HTMLFormElement>, projectId: string) {
    event.preventDefault();
    const title = renameValue.trim();
    if (!title) return;
    onRenameProject?.(projectId, title);
    cancelRename();
  }

  function handleRenameKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Escape') {
      event.preventDefault();
      cancelRename();
    }
  }

  return (
    <aside
      aria-label="BriefReady"
      className="flex flex-wrap items-center gap-3 border-b border-(color:--border-subtle) bg-(--bg-surface-muted) p-3 md:sticky md:top-0 md:h-screen md:w-[248px] md:shrink-0 md:flex-col md:items-stretch md:gap-4 md:overflow-y-auto md:border-r md:border-b-0 md:p-4"
    >
      <div className="flex items-center gap-2.5">
        <BrandIcon />
        <span className="font-serif text-lg tracking-tight">{copy.appName}</span>
      </div>

      <Button variant="outline" icon={<MessageSquarePlus size={16} />} onClick={onNewChat}>
        {copy.newChat}
      </Button>

      <nav aria-label={copy.workspace} className="md:mt-1">
        <p className="mb-1.5 hidden font-mono text-[11px] tracking-[0.18em] text-(color:--ink-muted) uppercase md:block">
          {copy.workspace}
        </p>
        <ul className="flex gap-1 md:flex-col">
          <li>
            <button
              type="button"
              aria-pressed={mode === 'review'}
              onClick={() => onModeChange?.('review')}
              className="inline-flex min-h-10 w-full items-center gap-2 rounded-xl px-3 text-sm font-medium aria-pressed:bg-(--bg-contrast) aria-pressed:text-(color:--ink-on-contrast)"
            >
              <ScanSearch aria-hidden="true" size={16} />
              {copy.modeReview}
            </button>
          </li>
          {showClientLink ? (
            <li>
              <button
                type="button"
                aria-pressed={mode === 'client-link'}
                onClick={() => onModeChange?.('client-link')}
                className="inline-flex min-h-10 w-full items-center gap-2 rounded-xl px-3 text-sm font-medium aria-pressed:bg-(--bg-contrast) aria-pressed:text-(color:--ink-on-contrast)"
              >
                <Link2 aria-hidden="true" size={16} />
                Client link
              </button>
            </li>
          ) : null}
          {showScopeGuard ? (
            <li>
              <button
                type="button"
                aria-pressed={mode === 'scope-guard'}
                onClick={() => onModeChange?.('scope-guard')}
                className="inline-flex min-h-10 w-full items-center gap-2 rounded-xl px-3 text-sm font-medium aria-pressed:bg-(--bg-contrast) aria-pressed:text-(color:--ink-on-contrast)"
              >
                <ShieldCheck aria-hidden="true" size={16} />
                Scope guard
              </button>
            </li>
          ) : null}
        </ul>
      </nav>

      {visibleProjects.length > 1 && onSelectProject ? (
        <div className="w-full md:hidden">
          <label
            htmlFor="project-switcher"
            className="block font-mono text-[11px] tracking-[0.18em] text-(color:--ink-muted) uppercase"
          >
            Switch project
          </label>
          <select
            id="project-switcher"
            value={activeProjectId}
            onChange={(event) => onSelectProject(event.target.value)}
            className="mt-1 h-11 w-full rounded-xl border border-(color:--border-strong) bg-(--bg-surface) px-3 text-sm text-(color:--ink-primary) focus:outline-2 focus:outline-(color:--accent-teal)"
          >
            {projects.map((proj) => (
              <option key={proj.id} value={proj.id}>
                {proj.title}
                {proj.lockedVersion ? ` (v${proj.lockedVersion})` : ''}
              </option>
            ))}
          </select>
        </div>
      ) : null}

      {visibleProjects.length > 0 ? (
        <div className="hidden border-t border-(color:--border-subtle) pt-3 md:flex md:min-h-0 md:flex-1 md:flex-col">
          <p className="mb-1.5 font-mono text-[11px] tracking-[0.18em] text-(color:--ink-muted) uppercase">
            Projects ({projects.length})
          </p>
          <ul className="space-y-1 overflow-y-auto pr-0.5">
            {projects.map((proj) => {
              const active = proj.id === activeProjectId;
              return (
                <li key={proj.id} className="group flex items-center gap-1">
                  {renamingProjectId === proj.id ? (
                    <form
                      className="flex min-w-0 flex-1 items-center gap-1"
                      onSubmit={(event) => saveRename(event, proj.id)}
                    >
                      <input
                        ref={renameInputRef}
                        aria-label="Project name"
                        autoComplete="off"
                        maxLength={60}
                        value={renameValue}
                        onChange={(event) => setRenameValue(event.target.value)}
                        onKeyDown={handleRenameKeyDown}
                        className="h-11 min-w-0 flex-1 rounded-lg border border-(color:--border-strong) bg-(--bg-surface) px-2 text-xs text-(color:--ink-primary) focus:outline-2 focus:outline-(color:--accent-teal)"
                      />
                      <IconButton
                        type="submit"
                        aria-label="Save project name"
                        disabled={!renameValue.trim()}
                        icon={<Check size={14} />}
                      />
                      <IconButton
                        aria-label="Cancel project rename"
                        icon={<X size={14} />}
                        onClick={cancelRename}
                      />
                    </form>
                  ) : (
                    <>
                      <button
                        type="button"
                        aria-current={active ? 'true' : undefined}
                        onClick={() => onSelectProject?.(proj.id)}
                        className={`flex min-h-9 min-w-0 flex-1 items-center justify-between gap-1.5 rounded-xl px-2.5 py-1.5 text-left text-xs transition-colors ${
                          active
                            ? 'bg-(--bg-surface) font-semibold text-(color:--ink-primary) ring-1 ring-(color:--border-strong)'
                            : 'text-(color:--ink-secondary) hover:bg-(--bg-surface)/70 hover:text-(color:--ink-primary)'
                        }`}
                      >
                        <span className="flex min-w-0 items-center gap-1.5">
                          <FolderKanban aria-hidden="true" size={13} className="shrink-0 opacity-75" />
                          <span className="truncate">{proj.title}</span>
                        </span>
                        {proj.lockedVersion ? (
                          <span className="shrink-0 rounded-md bg-(--accent-confirmed-bg) px-1.5 py-0.5 font-mono text-[10px] font-semibold text-(color:--accent-confirmed-ink)">
                            v{proj.lockedVersion}
                          </span>
                        ) : null}
                      </button>
                      {onRenameProject ? (
                        <IconButton
                          aria-label={`Rename project ${proj.title}`}
                          icon={<Pencil size={13} />}
                          onClick={() => {
                            setRenameValue(proj.title);
                            setRenamingProjectId(proj.id);
                          }}
                        />
                      ) : null}
                    </>
                  )}
                  {renamingProjectId !== proj.id && projects.length > 1 && onDeleteProject ? (
                    <button
                      type="button"
                      aria-label={`Delete project ${proj.title}`}
                      onClick={() => onDeleteProject(proj.id)}
                      className="inline-flex size-7 shrink-0 items-center justify-center rounded-lg text-(color:--ink-muted) opacity-70 hover:bg-(--bg-surface) hover:text-(color:--accent-missing-ink) hover:opacity-100"
                    >
                      <Trash2 aria-hidden="true" size={13} />
                    </button>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}

      <p className="hidden items-start gap-2 text-xs text-(color:--ink-muted) md:mt-auto md:flex">
        <Lock aria-hidden="true" size={14} className="mt-0.5 shrink-0" />
        <span>
          <span className="font-medium text-(color:--ink-secondary)">{copy.privateByDesign}.</span>{' '}
          {copy.privacyLine}
        </span>
      </p>
    </aside>
  );
}
