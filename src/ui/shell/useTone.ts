import { useCallback, useEffect, useState } from 'react';

export type Tone = 'pale' | 'dark';

function initialTone(): Tone {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return 'pale';
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'pale';
}

// Starts from defaultTone (if provided) or the system setting, and sets data-tone on the root element.
// The choice is never stored anywhere (I6).
export function useTone(defaultTone?: Tone): { tone: Tone; toggle: () => void } {
  const [tone, setTone] = useState<Tone>(() => defaultTone ?? initialTone());

  useEffect(() => {
    document.documentElement.dataset.tone = tone;
  }, [tone]);

  const toggle = useCallback(() => setTone((current) => (current === 'dark' ? 'pale' : 'dark')), []);
  return { tone, toggle };
}
