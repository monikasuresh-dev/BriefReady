import { AlertTriangle, CalendarClock, Link2, ShieldAlert, ShieldCheck, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { ReactNode, RefObject } from 'react';
import { PROJECT_TYPES } from '../../engine';
import type { AnalysisResult, Finding, ProjectType } from '../../engine';
import type { FilterOption } from '../../store';
import { hasRelativeTimeframe } from '../../engine/scope/normalise';
import { copy } from '../copy';
import { Button, Card, Disclosure, LabelChip, Select, Tabs } from '../primitives';
import { FindingCard } from './FindingCard';
import { HighlightedText } from './HighlightedText';

export interface ReviewPaneProps {
  result: AnalysisResult;
  filter: FilterOption;
  onFilterChange: (filter: FilterOption) => void;
  onTypeOverride: (type: ProjectType) => void;
  onOpenClientLink?: () => void;
  onSelectSpanInEditor?: (finding: Finding) => void;
  headingRef: RefObject<HTMLHeadingElement | null>;
  rightPane: ReactNode;
  isFirstReview: boolean;
}

/** A long request can have thousands of findings; showing them all at once makes the page unusable. */
export const FINDINGS_PAGE_SIZE = 80;

function FindingsList({
  items,
  activeFindingId,
  onShowInText,
}: {
  items: readonly Finding[];
  activeFindingId: string | null;
  onShowInText: (finding: Finding) => void;
}) {
  const [limit, setLimit] = useState(FINDINGS_PAGE_SIZE);
  // A finding picked in the text is always shown, even if it is further down than the current limit.
  const activeIndex = activeFindingId ? items.findIndex((f) => f.id === activeFindingId) : -1;
  const shown = Math.max(limit, activeIndex + 1);
  const hidden = items.length - shown;
  return (
    <div className="space-y-3 lg:max-h-[60vh] lg:overflow-y-auto lg:pr-1">
      {items.slice(0, shown).map((finding) => (
        <FindingCard
          key={finding.id}
          finding={finding}
          focused={activeFindingId === finding.id}
          onShowInText={onShowInText}
        />
      ))}
      {hidden > 0 ? (
        <div className="flex justify-center pt-1">
          <Button variant="outline" onClick={() => setLimit(shown + FINDINGS_PAGE_SIZE)}>
            Show {Math.min(hidden, FINDINGS_PAGE_SIZE)} more ({hidden} hidden)
          </Button>
        </div>
      ) : null}
    </div>
  );
}

export function ReviewPane({
  result,
  filter,
  onFilterChange,
  onTypeOverride,
  onOpenClientLink,
  onSelectSpanInEditor,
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

  const conflictFindings = result.findings.filter((f) => f.ruleId.startsWith('conflict:'));
  const hasRelativeDuration = result.findings.some(
    (f) => f.topic === 'deadline' && f.quote.length > 0 && hasRelativeTimeframe(f.quote),
  );

  function handleSelectFromText(findingId: string) {
    const target = result.findings.find((f) => f.id === findingId);
    if (target && filter !== 'All' && filter !== target.label) {
      onFilterChange(target.label);
    }
    setActiveFindingId(findingId);
    window.setTimeout(() => {
      const el = document.getElementById(`finding-${findingId}`);
      el?.focus();
      if (el && typeof el.scrollIntoView === 'function') {
        el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    }, 20);
  }

  function handleShowInText(finding: Finding) {
    setActiveFindingId(finding.id);
    onSelectSpanInEditor?.(finding);
    const mark = containerRef.current?.querySelector(`mark[data-finding-ids*="${CSS.escape(finding.id)}"]`);
    if (mark instanceof HTMLElement && typeof mark.scrollIntoView === 'function') {
      mark.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
    if (flashTimer.current !== null) window.clearTimeout(flashTimer.current);
    flashTimer.current = window.setTimeout(() => setActiveFindingId(null), 2000);
  }

  const typeOptions = PROJECT_TYPES.map((t) => ({ value: t, label: copy.projectTypes[t] }));

  function renderFindingsList(items: readonly Finding[], emptyText: string) {
    if (items.length === 0) {
      return (
        <Card>
          <p className="text-sm text-(color:--ink-secondary)">{emptyText}</p>
        </Card>
      );
    }
    return (
      <FindingsList
        items={items}
        activeFindingId={activeFindingId}
        onShowInText={handleShowInText}
      />
    );
  }

  const findingTabs = [
    {
      id: 'All',
      label: `${copy.filterAll} (${counts.All})`,
      content: renderFindingsList(result.findings, copy.noFindings),
    },
    {
      id: 'Unclear',
      label: `Unclear (${counts.Unclear})`,
      content: renderFindingsList(
        result.findings.filter((f) => f.label === 'Unclear'),
        'No unclear wording flagged in this request.',
      ),
    },
    {
      id: 'Missing',
      label: `Missing (${counts.Missing})`,
      content: renderFindingsList(
        result.findings.filter((f) => f.label === 'Missing'),
        'All standard checklist decisions are covered.',
      ),
    },
    {
      id: 'Confirmed',
      label: `Confirmed (${counts.Confirmed})`,
      content: renderFindingsList(
        result.findings.filter((f) => f.label === 'Confirmed'),
        'No confirmed facts detected yet.',
      ),
    },
  ];

  return (
    <div ref={containerRef} className="mt-4">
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

      {conflictFindings.length > 0 ? (
        <div
          role="status"
          className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-(color:--accent-missing-border) bg-(--accent-missing-bg) px-4 py-2.5 text-xs text-(color:--accent-missing-ink)"
        >
          <div className="flex items-start gap-2">
            <AlertTriangle aria-hidden="true" size={16} className="mt-0.5 shrink-0" />
            <span>
              <strong>
                {conflictFindings.length === 1
                  ? '1 scope or timeline contradiction detected:'
                  : `${conflictFindings.length} scope or timeline contradictions detected:`}
              </strong>{' '}
              {conflictFindings[0]?.reason}
            </span>
          </div>
          <Button
            variant="outline"
            onClick={() => {
              onFilterChange('Unclear');
              const first = conflictFindings[0];
              if (first) {
                setActiveFindingId(first.id);
                window.setTimeout(() => {
                  const firstEl = document.getElementById(`finding-${first.id}`);
                  if (firstEl && typeof firstEl.scrollIntoView === 'function') {
                    firstEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                  }
                }, 20);
              }
            }}
          >
            View contradiction
          </Button>
        </div>
      ) : null}

      {hasRelativeDuration ? (
        <p className="mt-2.5 flex items-center gap-2 rounded-xl border border-(color:--border-subtle) bg-(--bg-surface) px-3.5 py-2 text-xs text-(color:--ink-secondary)">
          <CalendarClock aria-hidden="true" size={14} className="shrink-0 text-(color:--accent-teal)" />
          <span>
            <strong>Check today&apos;s date:</strong> Relative timelines (like &ldquo;6 weeks&rdquo; or
            &ldquo;2 days&rdquo;) depend on the date the client originally sent the message.
          </span>
        </p>
      ) : null}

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
        <div className="mt-2.5 flex items-center justify-between gap-3 rounded-xl border border-(color:--border-subtle) bg-(--bg-surface) px-3.5 py-2 text-xs text-(color:--ink-secondary)">
          <span>{copy.highlightTip}</span>
          <Button variant="ghost" onClick={() => setTipDismissed(true)}>
            <X aria-hidden="true" size={14} />
            <span>{copy.dismissTip}</span>
          </Button>
        </div>
      ) : null}

      {onOpenClientLink && counts.Unclear + counts.Missing > 0 ? (
        <div className="mt-4 flex flex-col gap-4 rounded-2xl border border-(color:--accent-confirmed-border) bg-(--bg-surface) p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div className="flex items-start gap-3">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-(--accent-confirmed-bg) text-(color:--accent-confirmed-ink)">
              <Link2 aria-hidden="true" size={20} />
            </span>
            <div>
              <p className="font-mono text-[10px] tracking-[0.16em] text-(color:--accent-confirmed-ink) uppercase">
                Make the next step easy
              </p>
              <h2 className="mt-1 font-serif text-lg font-semibold text-(color:--ink-primary)">
                Get the missing details from your client
              </h2>
              <p className="mt-1 text-sm text-(color:--ink-secondary)">
                {counts.Unclear + counts.Missing} open points to clarify. Send a simple link with a visual
                style chooser.
              </p>
            </div>
          </div>
          <Button variant="primary" onClick={onOpenClientLink}>
            <Link2 aria-hidden="true" size={16} />
            <span>Create client link</span>
          </Button>
        </div>
      ) : null}

      <div className="mt-4 grid gap-5 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        {/* Left pane: original text, summary tiles, and separate tabs for All / Unclear / Missing / Confirmed */}
        <div className="space-y-4">
          <Card>
            <div className="mb-2.5 flex flex-wrap items-end justify-between gap-3">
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

            <div className="max-h-44 overflow-y-auto pr-1">
              <HighlightedText
                text={result.input}
                findings={result.findings}
                activeFindingId={activeFindingId}
                onSelectFinding={handleSelectFromText}
              />
            </div>

            <div className="mt-3">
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

          <div className="grid grid-cols-3 gap-2.5">
            {(['Confirmed', 'Unclear', 'Missing'] as const).map((label) => {
              const borderTone =
                label === 'Confirmed'
                  ? 'border-(color:--accent-confirmed-border)'
                  : label === 'Unclear'
                    ? 'border-(color:--accent-unclear-border)'
                    : 'border-(color:--accent-missing-border)';
              const selected = filter === label;
              return (
                <button
                  key={label}
                  type="button"
                  onClick={() => onFilterChange(selected ? 'All' : label)}
                  className={`rounded-2xl border ${borderTone} bg-(--bg-surface) p-3 text-left transition-shadow hover:shadow-xs ${
                    selected ? 'ring-2 ring-(color:--accent-teal)' : ''
                  }`}
                >
                  <LabelChip label={label} />
                  <p className="mt-1.5 font-serif text-xl font-semibold">{counts[label]}</p>
                </button>
              );
            })}
          </div>

          <Tabs
            label="Review points by category"
            tabs={findingTabs}
            activeTabId={filter}
            onChange={(id) => onFilterChange(id as FilterOption)}
          />

          <div className="space-y-1 pt-1 text-xs text-(color:--ink-muted)">
            <p>{copy.honestyNote}</p>
            <p>{copy.privacyLine}</p>
          </div>
        </div>

        {/* Right pane: Phase 9 Draft UI */}
        <div className="lg:sticky lg:top-4 lg:self-start">{rightPane}</div>
      </div>
    </div>
  );
}
