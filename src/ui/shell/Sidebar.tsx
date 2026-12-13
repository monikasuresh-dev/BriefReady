import { Link2, Lock, MessageSquarePlus, ScanSearch, ShieldCheck } from 'lucide-react';
import { copy } from '../copy';
import { Button } from '../primitives';
import { BrandIcon } from './BrandIcon';

export type WorkspaceMode = 'review' | 'client-link' | 'scope-guard';

export interface SidebarProps {
  onNewChat: () => void;
  mode?: WorkspaceMode;
  onModeChange?: (mode: WorkspaceMode) => void;
  showClientLink?: boolean;
  showScopeGuard?: boolean;
}

// Brand, New chat, the Workspace modes and the privacy footer. Only built modes appear (never "coming soon").
export function Sidebar({
  onNewChat,
  mode = 'review',
  onModeChange,
  showClientLink = false,
  showScopeGuard = false,
}: SidebarProps) {
  return (
    <aside
      aria-label="BriefReady"
      className="flex flex-wrap items-center gap-3 border-b border-(color:--border-subtle) bg-(--bg-surface-muted) p-3 md:sticky md:top-0 md:h-screen md:w-[230px] md:shrink-0 md:flex-col md:items-stretch md:gap-5 md:border-r md:border-b-0 md:p-4"
    >
      <div className="flex items-center gap-2.5">
        <BrandIcon />
        <span className="font-serif text-lg tracking-tight">{copy.appName}</span>
      </div>
      <Button variant="outline" icon={<MessageSquarePlus size={16} />} onClick={onNewChat}>
        {copy.newChat}
      </Button>
      <nav aria-label={copy.workspace} className="md:mt-2">
        <p className="mb-2 hidden font-mono text-[11px] tracking-[0.18em] text-(color:--ink-muted) uppercase md:block">
          {copy.workspace}
        </p>
        <ul className="flex gap-1 md:flex-col">
          <li>
            <button
              type="button"
              aria-pressed={mode === 'review'}
              onClick={() => onModeChange?.('review')}
              className="inline-flex min-h-11 w-full items-center gap-2 rounded-xl px-3 text-sm font-medium aria-pressed:bg-(--bg-contrast) aria-pressed:text-(color:--ink-on-contrast)"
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
                className="inline-flex min-h-11 w-full items-center gap-2 rounded-xl px-3 text-sm font-medium aria-pressed:bg-(--bg-contrast) aria-pressed:text-(color:--ink-on-contrast)"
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
                className="inline-flex min-h-11 w-full items-center gap-2 rounded-xl px-3 text-sm font-medium aria-pressed:bg-(--bg-contrast) aria-pressed:text-(color:--ink-on-contrast)"
              >
                <ShieldCheck aria-hidden="true" size={16} />
                Scope guard
              </button>
            </li>
          ) : null}
        </ul>
      </nav>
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
