import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { cx } from './cx';

export interface IconButtonProps extends Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  'className' | 'children'
> {
  /** Required: the accessible name. An icon alone is never a name. */
  'aria-label': string;
  icon: ReactNode;
}

// A 44 by 44 pixel button that shows only an icon.
export function IconButton({ icon, type = 'button', ...rest }: IconButtonProps) {
  return (
    <button
      type={type}
      {...rest}
      className={cx(
        'inline-flex size-11 items-center justify-center rounded-xl border border-(color:--border-strong)',
        'bg-(--bg-surface) text-(color:--ink-primary) transition-colors hover:bg-(--bg-surface-muted)',
        'aria-pressed:bg-(--bg-contrast) aria-pressed:text-(color:--ink-on-contrast) disabled:opacity-55',
      )}
    >
      <span aria-hidden="true">{icon}</span>
    </button>
  );
}
