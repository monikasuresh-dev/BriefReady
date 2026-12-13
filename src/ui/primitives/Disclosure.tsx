import { ChevronDown } from 'lucide-react';
import type { ReactNode } from 'react';

export interface DisclosureProps {
  summary: string;
  defaultOpen?: boolean;
  children: ReactNode;
}

// Native details and summary. The summary is a 44px target; the browser handles keys and state.
export function Disclosure({ summary, defaultOpen = false, children }: DisclosureProps) {
  return (
    <details
      open={defaultOpen}
      className="group rounded-2xl border border-(color:--border-subtle) bg-(--bg-surface)"
    >
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 rounded-2xl px-4 py-2 text-sm font-medium [&::-webkit-details-marker]:hidden">
        {summary}
        <ChevronDown aria-hidden="true" size={16} className="transition-transform group-open:rotate-180" />
      </summary>
      <div className="px-4 pt-1 pb-4 text-sm text-(color:--ink-secondary)">{children}</div>
    </details>
  );
}
