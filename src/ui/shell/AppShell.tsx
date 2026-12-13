import { Moon, Sun } from 'lucide-react';
import type { ReactNode } from 'react';
import { copy } from '../copy';
import { IconButton } from '../primitives';
import { Sidebar } from './Sidebar';
import type { WorkspaceMode } from './Sidebar';
import type { Tone } from './useTone';

export interface AppShellProps {
  tone: Tone;
  onToggleTone: () => void;
  onNewChat: () => void;
  modeName: string;
  mode?: WorkspaceMode;
  onModeChange?: (mode: WorkspaceMode) => void;
  showClientLink?: boolean;
  showScopeGuard?: boolean;
  wide?: boolean;
  children: ReactNode;
}

// Sidebar from 768px up, a compact top block below. One header, one main landmark.
export function AppShell({
  tone,
  onToggleTone,
  onNewChat,
  modeName,
  mode,
  onModeChange,
  showClientLink,
  showScopeGuard,
  wide = false,
  children,
}: AppShellProps) {
  const dark = tone === 'dark';
  return (
    <div className="min-h-screen md:flex">
      <Sidebar
        onNewChat={onNewChat}
        mode={mode}
        onModeChange={onModeChange}
        showClientLink={showClientLink}
        showScopeGuard={showScopeGuard}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex min-h-14 items-center justify-between gap-3 border-b border-(color:--border-subtle) bg-(--bg-surface)/60 px-4 backdrop-blur-xs md:px-8">
          <p className="font-mono text-[11px] tracking-[0.18em] text-(color:--ink-muted) uppercase">
            {modeName}
          </p>
          <IconButton
            aria-label={copy.darkMode}
            aria-pressed={dark}
            icon={dark ? <Sun size={18} /> : <Moon size={18} />}
            onClick={onToggleTone}
          />
        </header>
        <main
          className={`mx-auto w-full flex-1 px-4 py-8 md:px-8 md:py-12 ${
            wide ? 'max-w-6xl' : 'max-w-4xl'
          }`}
        >
          {children}
        </main>
      </div>
    </div>
  );
}
