import { useId } from 'react';
import type {
  InputHTMLAttributes,
  ReactNode,
  RefObject,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from 'react';
import { cx } from './cx';

interface FieldFrameProps {
  label: string;
  hint?: string;
  error?: string;
  id: string;
}

const control =
  'w-full rounded-xl border border-(color:--border-strong) bg-(--bg-surface) px-3 text-sm text-(color:--ink-primary) placeholder:text-(color:--ink-muted)';

function describedBy(id: string, hint?: string, error?: string): string | undefined {
  const ids = [hint ? `${id}-hint` : '', error ? `${id}-error` : ''].filter(Boolean);
  return ids.length > 0 ? ids.join(' ') : undefined;
}

function Frame({ label, hint, error, id, children }: FieldFrameProps & { children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      {hint ? (
        <p id={`${id}-hint`} className="text-xs text-(color:--ink-muted)">
          {hint}
        </p>
      ) : null}
      {children}
      {error ? (
        <p id={`${id}-error`} className="text-xs font-medium text-(color:--accent-missing-ink)">
          {error}
        </p>
      ) : null}
    </div>
  );
}

type FieldExtras = { label: string; hint?: string; error?: string };

export function TextField({
  label,
  hint,
  error,
  ...rest
}: FieldExtras & Omit<InputHTMLAttributes<HTMLInputElement>, 'className' | 'id'>) {
  const id = useId();
  return (
    <Frame id={id} label={label} hint={hint} error={error}>
      <input
        {...rest}
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, hint, error)}
        className={cx(control, 'min-h-11')}
      />
    </Frame>
  );
}

export function TextArea({
  label,
  hint,
  error,
  textareaRef,
  compact = false,
  ...rest
}: FieldExtras & {
  textareaRef?: RefObject<HTMLTextAreaElement | null>;
  compact?: boolean;
} & Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'className' | 'id'>) {
  const id = useId();
  return (
    <Frame id={id} label={label} hint={hint} error={error}>
      <textarea
        {...rest}
        ref={textareaRef}
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, hint, error)}
        className={cx(control, compact ? 'min-h-11 py-2 leading-snug' : 'min-h-28 py-2')}
      />
    </Frame>
  );
}

export interface SelectOption {
  value: string;
  label: string;
}

export function Select({
  label,
  hint,
  error,
  options,
  ...rest
}: FieldExtras & { options: SelectOption[] } & Omit<
    SelectHTMLAttributes<HTMLSelectElement>,
    'className' | 'id' | 'children'
  >) {
  const id = useId();
  return (
    <Frame id={id} label={label} hint={hint} error={error}>
      <select
        {...rest}
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, hint, error)}
        className={cx(control, 'min-h-11')}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </Frame>
  );
}
