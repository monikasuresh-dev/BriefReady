import { Check, Copy } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Button } from './Button';

export const COPIED_MESSAGE = 'Copied.';
export const COPY_FAILED_MESSAGE = 'Could not copy. Select the text to copy it manually.';
export const COPY_RESET_MS = 1800;

type CopyState = 'idle' | 'copied' | 'failed';

export interface CopyButtonProps {
  text: string;
  label?: string;
  variant?: 'primary' | 'outline' | 'ghost';
  onCopyAttempt?: () => void;
}

// Copies text and says what happened. Success clears after 1.8 seconds; a failure stays until the next try.
export function CopyButton({ text, label = 'Copy', variant = 'outline', onCopyAttempt }: CopyButtonProps) {
  const [state, setState] = useState<CopyState>('idle');
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  async function copy(): Promise<void> {
    clearTimeout(timer.current);
    onCopyAttempt?.();
    try {
      await navigator.clipboard.writeText(text);
      setState('copied');
      timer.current = setTimeout(() => setState('idle'), COPY_RESET_MS);
    } catch {
      setState('failed');
    }
  }

  const message = state === 'copied' ? COPIED_MESSAGE : state === 'failed' ? COPY_FAILED_MESSAGE : '';
  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <Button
        variant={variant}
        icon={state === 'copied' ? <Check size={16} /> : <Copy size={16} />}
        onClick={copy}
      >
        {label}
      </Button>
      <span
        role="status"
        aria-live="polite"
        className={state === 'failed' ? 'text-sm text-(color:--accent-missing-ink)' : 'sr-only'}
      >
        {message}
      </span>
    </span>
  );
}
