import { Link2, ShieldAlert, ShieldCheck, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { ReactNode, RefObject } from 'react';
import { PROJECT_TYPES } from '../../engine';
import type { AnalysisResult, Finding, ProjectType } from '../../engine';
import type { FilterOption } from '../../store';
import { copy } from '../copy';
import { Button, Card, Disclosure, LabelChip, Select } from '../primitives';
import { FindingCard } from './FindingCard';
import { HighlightedText } from './HighlightedText';

export interface ReviewPaneProps {
  result: AnalysisResult;
  filter: FilterOption;
  onFilterChange: (filter: FilterOption) => void;
  onTypeOverride: (type: ProjectType) => void;
  onOpenClientLink?: () => void;
  headingRef: RefObject<HTMLHeadingElement | null>;
  rightPane: ReactNode;
  isFirstReview: boolean;
}

export function ReviewPane({
  result,
  filter,
  onFilterChange,
  onTypeOverride,
  onOpenClientLink,
  headingRef,
  rightPane,
  isFirstReview,
}: ReviewPaneProps) {
  const [activeFindingId, setActiveFindingId] = useState<string | null>(null);
  const [tipDismissed, setTipDismissed] = useState(false);
  const flashTimer = useRef<number | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    return () => {
      if (flashTimer.current !== null) window.clearTimeout(flashTimer.current);
    };
  }, []);

  const counts = {
    All: result.findings.length,
    Confirmed: result.findings.filter((f) => f.label === 'Confirmed').length,
    Unclear: result.findings.filter((f) => f.label === 'Unclear').length,
    Missing: result.findings.filter((f) => f.label === 'Missing').length,
  };

  const visibleFindings =
    filter === 'All' ? result.findings : result.findings.filter((f) => f.label === filter);

  function handleSelectFromText(findingId: string) {
    setActiveFindingId(findingId);
    const el = document.getElementById(`finding-${findingId}`);
    el?.focus();
    el?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function handleShowInText(finding: Finding) {
    setActiveFindingId(finding.id);
    const mark = containerRef.current?.querySelector(
      `mark[data-finding-ids*="${CSS.escape(finding.id)}"]`,
    );
    if (mark instanceof HTMLElement) {
      mark.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    if (flashTimer.current !== null) window.clearTimeout(flashTimer.current);
    flashTimer.current = window.setTimeout(() => setActiveFindingId(null), 1600);
  }

  const typeOptions = PROJECT_TYPES.map((t) => ({ value: t, label: copy.projectTypes[t] }));

  return (
    <div ref={containerRef} className="mt-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1
          ref={headingRef}
          tabIndex={-1}
          className="font-serif text-2xl font-semibold tracking-tight focus:outline-none sm:text-3xl"
        >
          {copy.reviewHeading}
        </h1>
        <div
          className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium ${
            result.guard.failed > 0
              ? 'border-(color:--accent-unclear-border) bg-(--accent-unclear-bg) text-(color:--accent-unclear-ink)'
              : 'border-(color:--accent-confirmed-border) bg-(--accent-confirmed-bg) text-(color:--accent-confirmed-ink)'
          }`}
        >
          {result.guard.failed > 0 ? (
            <ShieldAlert aria-hidden="true" size={14} />
          ) : (
            <ShieldCheck aria-hidden="true" size={14} />
          )}
          <span>{copy.guardVerified(result.guard.verified, result.guard.total)}</span>
        </div>
      </div>

      {result.guard.failed > 0 ? (
        <p
          role="status"
          className="mt-3 rounded-xl border border-(color:--accent-unclear-border) bg-(--accent-unclear-bg) px-4 py-2.5 text-sm text-(color:--accent-unclear-ink)"
        >
          {copy.guardFailed(result.guard.failed)}
        </p>
      ) : null}

      {result.notices.length > 0 ? (
        <div role="status" className="mt-3 space-y-2">
          {result.notices.map((notice) => (
            <p
              key={notice.code}
              className="rounded-xl border border-(color:--border-strong) bg-(--bg-surface) px-4 py-2.5 text-sm text-(color:--ink-secondary)"
            >
              {notice.message}
            </p>
          ))}
        </div>
      ) : null}

      {!tipDismissed && result.findings.some((f) => f.label !== 'Missing') ? (
        <div className="mt-3 flex items-center justify-between gap-3 rounded-xl border border-(color:--border-subtle) bg-(--bg-surface) px-4 py-2.5 text-xs text-(color:--ink-secondary)">
          <span>{copy.highlightTip}</span>
          <Button variant="ghost" onClick={() => setTipDismissed(true)}>
            <X aria-hidden="true" size={14} />
            <span>{copy.dismissTip}</span>
          </Button>
        </div>
      ) : null}

      <div className="mt-5 grid gap-6 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        {/* Left pane: original text, legend, type selector, summary tiles, filter chips, finding cards */}
        <div className="space-y-5">
          <Card>
            <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
              <h2 className="font-mono text-[11px] tracking-[0.18em] text-(color:--ink-muted) uppercase">
                {copy.originalHeading}
              </h2>
              <div className="w-48">
                <Select
                  label={copy.projectTypeLabel}
                  value={result.projectType.type}
                  options={typeOptions}
                  onChange={(e) => onTypeOverride(e.target.value as ProjectType)}
                />
              </div>
            </div>

            <HighlightedText
              text={result.input}
              findings={result.findings}
              activeFindingId={activeFindingId}
              onSelectFinding={handleSelectFromText}
            />

            <div className="mt-4">
              <Disclosure summary={copy.legendTitle} defaultOpen={isFirstReview}>
                <ul className="space-y-2">
                  {(['Confirmed', 'Unclear', 'Missing'] as const).map((label) => (
                    <li key={label} className="flex flex-wrap items-center gap-2">
                      <LabelChip label={label} />
                      <span>{copy.labels[label]}</span>
                    </li>
                  ))}
                </ul>
              </Disclosure>
            </div>
          </Card>

          <div className="grid grid-cols-3 gap-3">
            {(['Confirmed', 'Unclear', 'Missing'] as const).map((label) => {
              const borderTone =
                label === 'Confirmed'
                  ? 'border-(color:--accent-confirmed-border)'
                  : label === 'Unclear'
                    ? 'border-(color:--accent-unclear-border)'
                    : 'border-(color:--accent-missing-border)';
              return (
                <div
                  key={label}
                  className={`rounded-2xl border ${borderTone} bg-(--bg-surface) p-3.5`}
                >
                  <LabelChip label={label} />
                  <p className="mt-2 font-serif text-2xl font-semibold">{counts[label]}</p>
                </div>
              );
            })}
          </div>

          {onOpenClientLink && counts.Unclear + counts.Missing > 0 ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-(color:--border-subtle) bg-(--bg-surface) px-4 py-3">
              <div className="text-xs text-(color:--ink-secondary)">
                <strong className="text-(color:--ink-primary)">
                  {counts.Unclear + counts.Missing} open points to clarify.
                </strong>{' '}
                Send a interactive client link with a visual style chooser.
              </div>
              <Button variant="outline" onClick={onOpenClientLink}>
                <Link2 aria-hidden="true" size={14} />
                <span>Create client link</span>
              </Button>
            </div>
          ) : null}

          <div className="flex flex-wrap gap-2" role="group" aria-label="Filter points by label">
            {(['All', 'Confirmed', 'Unclear', 'Missing'] as const).map((option) => {
              const active = filter === option;
              return (
                <button
                  key={option}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onFilterChange(option)}
                  className={`min-h-11 rounded-xl border px-3.5 py-2 text-sm font-medium transition-colors ${
                    active
                      ? 'border-transparent bg-(--bg-contrast) text-(color:--ink-on-contrast)'
                      : 'border-(color:--border-strong) bg-(--bg-surface) text-(color:--ink-primary) hover:bg-(--bg-surface-muted)'
                  }`}
                >
                  {option === 'All' ? copy.filterAll : option} ({counts[option]})
                </button>
              );
            })}
          </div>

          {result.findings.length === 0 ? (
            <Card>
              <p className="text-sm text-(color:--ink-secondary)">{copy.noFindings}</p>
            </Card>
          ) : (
            <div className="space-y-3">
              {visibleFindings.map((finding) => (
                <FindingCard
                  key={finding.id}
                  finding={finding}
                  focused={activeFindingId === finding.id}
                  onShowInText={handleShowInText}
                />
              ))}
            </div>
          )}

          <div className="space-y-1 pt-2 text-xs text-(color:--ink-muted)">
            <p>{copy.honestyNote}</p>
            <p>{copy.privacyLine}</p>
          </div>
        </div>

        {/* Right pane: Phase 9 Draft UI */}
        <div className="lg:sticky lg:top-6 lg:self-start">{rightPane}</div>
      </div>
    </div>
  );
}
