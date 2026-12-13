import type { HTMLAttributes, ReactNode } from 'react';
import { cx } from './cx';

export interface CardProps extends Omit<HTMLAttributes<HTMLElement>, 'className'> {
  as?: 'div' | 'section' | 'article' | 'li';
  muted?: boolean;
  children: ReactNode;
}

// A rounded surface with a 1px subtle border.
export function Card({ as: Tag = 'div', muted = false, children, ...rest }: CardProps) {
  return (
    <Tag
      {...rest}
      className={cx(
        'rounded-2xl border border-(color:--border-subtle) p-5',
        muted ? 'bg-(--bg-surface-muted)' : 'bg-(--bg-surface)',
      )}
    >
      {children}
    </Tag>
  );
}
