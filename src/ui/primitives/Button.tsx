import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { cx } from './cx';

export type ButtonVariant = 'primary' | 'outline' | 'ghost';

const variants: Record<ButtonVariant, string> = {
  primary:
    'bg-(--bg-contrast) text-(color:--ink-on-contrast) border-transparent hover:bg-(--bg-contrast-elevated)',
  outline:
    'bg-(--bg-surface) text-(color:--ink-primary) border-(color:--border-strong) hover:bg-(--bg-surface-muted)',
  ghost: 'bg-transparent text-(color:--ink-secondary) border-transparent hover:bg-(--bg-surface-muted)',
};

export interface ButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'className'> {
  variant?: ButtonVariant;
  icon?: ReactNode;
  children: ReactNode;
}

// A labelled button, at least 44px tall. The icon is decorative; the words carry the meaning.
export function Button({ variant = 'primary', icon, children, type = 'button', ...rest }: ButtonProps) {
  return (
    <button
      type={type}
      {...rest}
      className={cx(
        'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border px-4 text-sm font-medium',
        'transition-colors disabled:cursor-not-allowed disabled:opacity-55',
        variants[variant],
      )}
    >
      {icon ? <span aria-hidden="true">{icon}</span> : null}
      {children}
    </button>
  );
}
