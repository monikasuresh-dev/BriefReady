import { useId, useRef, useState } from 'react';
import type { KeyboardEvent, ReactNode } from 'react';
import { cx } from './cx';

export interface TabItem {
  id: string;
  label: string;
  content: ReactNode;
}

export interface TabsProps {
  label: string;
  tabs: TabItem[];
  defaultTabId?: string;
  activeTabId?: string;
  onChange?: (id: string) => void;
}

// WAI-ARIA tabs: one tab stop, arrow keys move between tabs, Home and End jump to the ends.
export function Tabs({ label, tabs, defaultTabId, activeTabId, onChange }: TabsProps) {
  const base = useId();
  const [internalId, setInternalId] = useState(defaultTabId ?? tabs[0]?.id ?? '');
  const activeId = activeTabId ?? internalId;
  const buttons = useRef<Record<string, HTMLButtonElement | null>>({});

  function select(id: string, moveFocus: boolean): void {
    if (activeTabId === undefined) {
      setInternalId(id);
    }
    onChange?.(id);
    if (moveFocus) buttons.current[id]?.focus();
  }

  function onKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number): void {
    const last = tabs.length - 1;
    const targets: Record<string, number> = {
      ArrowRight: index === last ? 0 : index + 1,
      ArrowLeft: index === 0 ? last : index - 1,
      Home: 0,
      End: last,
    };
    const next = targets[event.key];
    const tab = next === undefined ? undefined : tabs[next];
    if (!tab) return;
    event.preventDefault();
    select(tab.id, true);
  }

  return (
    <div>
      <div role="tablist" aria-label={label} className="flex gap-1 border-b border-(color:--border-subtle)">
        {tabs.map((tab, index) => {
          const selected = tab.id === activeId;
          return (
            <button
              key={tab.id}
              ref={(node) => {
                buttons.current[tab.id] = node;
              }}
              type="button"
              role="tab"
              id={`${base}-tab-${tab.id}`}
              aria-selected={selected}
              aria-controls={`${base}-panel-${tab.id}`}
              tabIndex={selected ? 0 : -1}
              onClick={() => select(tab.id, false)}
              onKeyDown={(event) => onKeyDown(event, index)}
              className={cx(
                'min-h-11 rounded-t-xl border-b-2 px-4 text-sm font-medium',
                selected
                  ? 'border-(color:--accent-teal) text-(color:--ink-primary)'
                  : 'border-transparent text-(color:--ink-muted) hover:text-(color:--ink-primary)',
              )}
            >
              {tab.label}
            </button>
          );
        })}
      </div>
      {tabs.map((tab) => (
        <div
          key={tab.id}
          role="tabpanel"
          id={`${base}-panel-${tab.id}`}
          aria-labelledby={`${base}-tab-${tab.id}`}
          hidden={tab.id !== activeId}
          tabIndex={0}
          className="pt-4"
        >
          {tab.id === activeId ? tab.content : null}
        </div>
      ))}
    </div>
  );
}
