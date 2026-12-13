import { ChefHat, Smartphone, Zap } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { copy } from '../copy';

export interface ExampleCardItem {
  id: string;
  label: string;
  note: string;
}

const icons: Record<string, LucideIcon> = { 'quick-website': Zap, bakery: ChefHat, 'mixed-app': Smartphone };

export interface ExampleCardsProps {
  examples: readonly ExampleCardItem[];
  onSelect: (id: string) => void;
}

// Three one-click examples. They are presentational: the parent decides what a click does.
export function ExampleCards({ examples, onSelect }: ExampleCardsProps) {
  return (
    <section aria-labelledby="examples-title" className="mt-10">
      <h2
        id="examples-title"
        className="mb-3 font-mono text-[11px] tracking-[0.18em] text-(color:--ink-muted) uppercase"
      >
        {copy.examplesHeading}
      </h2>
      <ul className="grid gap-3 sm:grid-cols-3">
        {examples.map((example) => {
          const Icon = icons[example.id] ?? Zap;
          return (
            <li key={example.id}>
              <button
                type="button"
                onClick={() => onSelect(example.id)}
                className="flex min-h-11 h-full w-full flex-col items-start gap-2 rounded-2xl border border-(color:--border-subtle) bg-(--bg-surface) p-4 text-left transition-colors hover:bg-(--bg-surface-muted)"
              >
                <Icon aria-hidden="true" size={18} className="text-(color:--accent-teal)" />
                <span className="text-sm font-medium">{example.label}</span>
                <span className="text-xs text-(color:--ink-muted)">{example.note}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
