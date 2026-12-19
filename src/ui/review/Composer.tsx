import { ArrowRight, Eraser } from 'lucide-react';
import { useState } from 'react';
import type { KeyboardEvent, RefObject } from 'react';
import { DEFAULT_MAX_LENGTH } from '../../engine';
import { copy } from '../copy';
import { Button, LiveRegion, TextArea } from '../primitives';

export interface ComposerProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: (value: string) => void;
  compact?: boolean;
  textareaRef?: RefObject<HTMLTextAreaElement | null>;
}

function wordCount(text: string): number {
  const trimmed = text.trim();
  return trimmed ? trimmed.split(/\s+/).length : 0;
}

export function Composer({ value, onChange, onSubmit, compact = false, textareaRef }: ComposerProps) {
  const [shortNotice, setShortNotice] = useState('');
  const trimmed = value.trim();
  const words = wordCount(value);
  const isEmpty = trimmed.length === 0;
  const nearLimit = value.length >= DEFAULT_MAX_LENGTH * 0.85;

  function attemptSubmit() {
    if (isEmpty) return;
    if (words < 3 || trimmed.length < 10) {
      setShortNotice(copy.composerTooShort);
      return;
    }
    setShortNotice('');
    onSubmit(trimmed);
  }

  function onKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      attemptSubmit();
    }
  }

  return (
    <div
      className={`${
        compact ? 'mt-2 p-3.5 sm:p-4' : 'mt-6 p-4 sm:p-5'
      } rounded-2xl border border-(color:--border-subtle) bg-(--bg-surface) shadow-xs`}
    >
      <TextArea
        textareaRef={textareaRef}
        compact={compact}
        label={copy.composerLabel}
        hint={compact ? 'Edit directly here or press Ctrl+Enter (Cmd+Enter) to re-run review.' : copy.composerHint}
        placeholder={copy.composerPlaceholder}
        value={value}
        rows={compact ? 2 : 5}
        maxLength={DEFAULT_MAX_LENGTH}
        error={shortNotice || undefined}
        onKeyDown={onKeyDown}
        onChange={(e) => {
          onChange(e.target.value);
          if (shortNotice && wordCount(e.target.value) >= 3 && e.target.value.trim().length >= 10) {
            setShortNotice('');
          }
        }}
      />

      <div className="mt-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 text-xs text-(color:--ink-muted)">
          <span className={nearLimit ? 'font-mono font-medium text-(color:--accent-unclear-ink)' : 'font-mono'}>
            {words > 0 ? `${words} words · ` : ''}
            {value.length.toLocaleString()} / {DEFAULT_MAX_LENGTH.toLocaleString()} chars
          </span>
          <LiveRegion message={shortNotice} />
        </div>

        <div className="flex items-center gap-2">
          {!isEmpty ? (
            <Button
              variant="ghost"
              onClick={() => {
                onChange('');
                setShortNotice('');
              }}
            >
              <Eraser aria-hidden="true" size={14} />
              <span>Clear</span>
            </Button>
          ) : null}
          <Button variant="primary" disabled={isEmpty} onClick={attemptSubmit}>
            <span>{copy.composerSubmit}</span>
            <ArrowRight aria-hidden="true" size={16} />
          </Button>
        </div>
      </div>

      {!compact ? <p className="mt-3 text-xs text-(color:--ink-muted)">{copy.howItWorks}</p> : null}
    </div>
  );
}
