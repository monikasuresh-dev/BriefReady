import { MessageSquareReply, RotateCcw } from 'lucide-react';
import type { AnalysisResult } from '../../engine';
import { copy } from '../copy';
import { Button, Card, TextArea } from '../primitives';

export interface BriefTabProps {
  result: AnalysisResult;
  edits: Readonly<Record<string, string>>;
  onEdit: (key: string, value: string) => void;
  onReset: (key: string) => void;
}

export function BriefTab({ result, edits, onEdit, onReset }: BriefTabProps) {
  const findingById = new Map(result.findings.map((f) => [f.id, f]));

  return (
    <div className="space-y-3">
      {result.brief.map((field) => {
        const isEdited = edits[field.key] !== undefined;
        const displayValue = edits[field.key] ?? field.value;
        const isBlankEdit = isEdited && displayValue.trim().length === 0;
        const sources = field.sourceFindingIds
          .map((id) => findingById.get(id))
          .filter((f): f is NonNullable<typeof f> => f !== undefined);
        const fromClientReply = sources.some((s) => s.source.startsWith('reply:'));
        const rows = displayValue.length > 96 ? 3 : displayValue.length > 44 ? 2 : 1;

        return (
          <Card key={field.key}>
            <TextArea
              compact
              rows={rows}
              label={field.label}
              value={displayValue}
              placeholder="To be confirmed"
              hint={isBlankEdit ? 'Empty edit will export as the generated fallback until filled in.' : undefined}
              onChange={(e) => onEdit(field.key, e.target.value)}
            />

            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
              {isEdited ? (
                <span className="inline-flex items-center rounded-full border border-(color:--accent-unclear-border) bg-(--accent-unclear-bg) px-2.5 py-0.5 text-xs font-medium text-(color:--accent-unclear-ink)">
                  {copy.statusEdited}
                </span>
              ) : fromClientReply ? (
                <span className="inline-flex items-center gap-1 rounded-full border border-(color:--accent-confirmed-border) bg-(--accent-confirmed-bg) px-2.5 py-0.5 text-xs font-medium text-(color:--accent-confirmed-ink)">
                  <MessageSquareReply aria-hidden="true" size={11} />
                  <span>Confirmed · client reply</span>
                </span>
              ) : field.status === 'confirmed' ? (
                <span className="inline-flex items-center rounded-full border border-(color:--accent-confirmed-border) bg-(--accent-confirmed-bg) px-2.5 py-0.5 text-xs font-medium text-(color:--accent-confirmed-ink)">
                  {copy.statusConfirmed}
                </span>
              ) : (
                <span className="text-xs italic text-(color:--ink-muted)">{copy.statusTbc}</span>
              )}

              {isEdited ? (
                <Button variant="ghost" onClick={() => onReset(field.key)}>
                  <RotateCcw aria-hidden="true" size={14} />
                  <span>{copy.resetToGenerated}</span>
                </Button>
              ) : null}
            </div>

            {sources.length > 0 ? (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {sources.map((src) => (
                  <span
                    key={src.id}
                    className="rounded-lg border border-(color:--border-subtle) bg-(--bg-surface-muted) px-2 py-0.5 font-mono text-[11px] text-(color:--ink-secondary)"
                  >
                    {src.source.startsWith('reply:') ? 'From client: ' : ''}“{src.quote}”
                  </span>
                ))}
              </div>
            ) : null}
          </Card>
        );
      })}
    </div>
  );
}
