import type { ReactNode } from 'react';

// Text for screen readers only. Use it for prefixes such as "Confirmed:" inside highlights.
export function VisuallyHidden({ children }: { children: ReactNode }) {
  return <span className="sr-only">{children}</span>;
}
