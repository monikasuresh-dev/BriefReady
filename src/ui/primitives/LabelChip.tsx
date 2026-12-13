import { AlertTriangle, CheckCircle2, HelpCircle } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { cx } from './cx';

export type LabelName = 'Confirmed' | 'Unclear' | 'Missing';

const styles: Record<LabelName, { Icon: LucideIcon; classes: string }> = {
  Confirmed: {
    Icon: CheckCircle2,
    classes:
      'bg-(--accent-confirmed-bg) text-(color:--accent-confirmed-ink) border-(color:--accent-confirmed-border)',
  },
  Unclear: {
    Icon: AlertTriangle,
    classes:
      'bg-(--accent-unclear-bg) text-(color:--accent-unclear-ink) border-(color:--accent-unclear-border)',
  },
  Missing: {
    Icon: HelpCircle,
    classes:
      'bg-(--accent-missing-bg) text-(color:--accent-missing-ink) border-(color:--accent-missing-border)',
  },
};

// The label chip always shows an icon and the word, so colour is never the only signal (I8).
export function LabelChip({ label, count }: { label: LabelName; count?: number }) {
  const { Icon, classes } = styles[label];
  return (
    <span
      className={cx(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold',
        classes,
      )}
    >
      <Icon aria-hidden="true" size={14} />
      {label}
      {count === undefined ? null : <span className="font-mono">{count}</span>}
    </span>
  );
}
