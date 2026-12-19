import { AlertTriangle, Crosshair, MessageSquareReply } from 'lucide-react';
import type { Finding } from '../../engine';
import { copy, TOPIC_LABELS } from '../copy';
import { Button, Card, LabelChip } from '../primitives';

export interface FindingCardProps {
  finding: Finding;
  focused?: boolean;
  onShowInText?: (finding: Finding) => void;
}

export function FindingCard({ finding, focused, onShowInText }: FindingCardProps) {
  const topicTitle = TOPIC_LABELS[finding.topic] ?? finding.topic;
  const isFromReply = finding.source.startsWith('reply:');
  const isConflict = finding.ruleId.startsWith('conflict:');
  const hasQuote = finding.label !== 'Missing' && (finding.start >= 0 || isFromReply) && finding.quote.length > 0;
  const relatedQuotes = finding.related.map((ev) => ev.quote).filter((q) => q.length > 0);

  return (
    <div
      id={`finding-${finding.id}`}
      tabIndex={-1}
      className={focused ? 'rounded-2xl ring-2 ring-(color:--accent-teal)' : undefined}
    >
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <LabelChip label={finding.label} />
            <span className="text-sm font-semibold">{topicTitle}</span>
            {isConflict ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-(color:--accent-missing-border) bg-(--accent-missing-bg) px-2 py-0.5 text-[11px] font-semibold text-(color:--accent-missing-ink)">
                <AlertTriangle aria-hidden="true" size={11} />
                <span>Contradiction</span>
              </span>
            ) : null}
            {isFromReply ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-(color:--accent-confirmed-border) bg-(--accent-confirmed-bg) px-2 py-0.5 text-[11px] font-medium text-(color:--accent-confirmed-ink)">
                <MessageSquareReply aria-hidden="true" size={11} />
                <span>From your client</span>
              </span>
            ) : null}
          </div>
          <span className="rounded-md bg-(--bg-surface-muted) px-2 py-0.5 font-mono text-[10px] tracking-wide text-(color:--ink-muted) uppercase">
            {finding.priority}
          </span>
        </div>

        {hasQuote ? (
          <blockquote className="mt-2.5 rounded-r-lg border-l-3 border-(color:--accent-teal) bg-(--bg-surface-muted)/60 py-1.5 pr-3 pl-3 text-sm italic text-(color:--ink-primary)">
            “{finding.quote}”
          </blockquote>
        ) : (
          <p className="mt-2.5 text-xs italic text-(color:--ink-muted)">{copy.notStated}</p>
        )}

        {relatedQuotes.length > 0 ? (
          <p className="mt-2 rounded-lg border border-(color:--accent-missing-border)/60 bg-(--accent-missing-bg)/50 px-2.5 py-1.5 text-xs text-(color:--accent-missing-ink)">
            <span className="font-semibold">Conflicts with: </span>
            {relatedQuotes.map((q) => `“${q}”`).join(', ')}
          </p>
        ) : null}

        <p className="mt-2 text-sm text-(color:--ink-secondary)">{finding.reason}</p>

        {finding.question && finding.label !== 'Confirmed' ? (
          <p className="mt-2.5 rounded-xl border border-(color:--border-subtle) bg-(--bg-surface-muted) px-3 py-2 text-xs text-(color:--ink-secondary)">
            <span className="font-semibold text-(color:--ink-primary)">Ask client: </span>
            {finding.question}
          </p>
        ) : null}

        {hasQuote && !isFromReply ? (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-[11px] text-(color:--ink-muted)">
              @{finding.start}–{finding.end}
            </span>
            {onShowInText ? (
              <Button variant="ghost" onClick={() => onShowInText(finding)}>
                <Crosshair aria-hidden="true" size={14} />
                <span>{copy.showInText}</span>
              </Button>
            ) : null}
          </div>
        ) : null}
      </Card>
    </div>
  );
}
