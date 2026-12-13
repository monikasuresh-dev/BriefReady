import { useId } from 'react';

export interface SwitchProps {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  hint?: string;
}

// An on or off setting. The state is spoken as "on" or "off" by role switch, and shown as text too.
export function Switch({ label, checked, onChange, hint }: SwitchProps) {
  const hintId = useId();
  return (
    <div className="flex items-start gap-3">
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-describedby={hint ? hintId : undefined}
        onClick={() => onChange(!checked)}
        className="inline-flex min-h-11 items-center gap-3 rounded-xl px-1 text-sm font-medium"
      >
        <span
          aria-hidden="true"
          className={`relative h-6 w-11 shrink-0 rounded-full border border-(color:--border-strong) ${checked ? 'bg-(--accent-teal)' : 'bg-(--bg-surface-muted)'}`}
        >
          <span
            className={`absolute top-0.5 size-4 rounded-full bg-(--bg-surface) shadow transition-[left] ${checked ? 'left-6' : 'left-0.5'}`}
          />
        </span>
        <span>{label}</span>
        <span className="font-mono text-xs text-(color:--ink-muted)">{checked ? 'On' : 'Off'}</span>
      </button>
      {hint ? (
        <p id={hintId} className="self-center text-xs text-(color:--ink-muted)">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
