import { useMemo } from 'react';
import type { Finding, Label } from '../../engine';
import { VisuallyHidden } from '../primitives';

export interface HighlightedTextProps {
  text: string;
  findings: readonly Finding[];
  activeFindingId?: string | null;
  onSelectFinding: (findingId: string) => void;
}

interface Segment {
  start: number;
  end: number;
  label: Label | null;
  findingIds: string[];
}

export function buildHighlightSegments(text: string, findings: readonly Finding[]): Segment[] {
  const verified = findings.filter(
    (f) => f.source === 'original' && f.verified && f.start >= 0 && f.end > f.start && f.label !== 'Missing',
  );
  if (verified.length === 0) return [{ start: 0, end: text.length, label: null, findingIds: [] }];

  const boundaries = new Set<number>([0, text.length]);
  for (const f of verified) {
    if (f.start <= text.length && f.end <= text.length) {
      boundaries.add(f.start);
      boundaries.add(f.end);
    }
  }
  const points = [...boundaries].sort((a, b) => a - b);
  const segments: Segment[] = [];

  for (let i = 0; i < points.length - 1; i++) {
    const start = points[i];
    const end = points[i + 1];
    if (start === undefined || end === undefined || end <= start) continue;
    const covering = verified.filter((f) => f.start <= start && end <= f.end);
    if (covering.length === 0) {
      segments.push({ start, end, label: null, findingIds: [] });
      continue;
    }
    const worst: Label = covering.some((f) => f.label === 'Unclear') ? 'Unclear' : 'Confirmed';
    segments.push({
      start,
      end,
      label: worst,
      findingIds: covering.map((f) => f.id),
    });
  }
  return segments;
}

export function HighlightedText({
  text,
  findings,
  activeFindingId,
  onSelectFinding,
}: HighlightedTextProps) {
  const segments = useMemo(() => buildHighlightSegments(text, findings), [text, findings]);

  return (
    <div
      className="whitespace-pre-wrap break-words rounded-xl border border-(color:--border-subtle) bg-(--bg-surface-muted) p-4 text-sm leading-relaxed text-(color:--ink-primary)"
      data-testid="highlighted-text"
    >
      {segments.map((seg) => {
        const slice = text.slice(seg.start, seg.end);
        if (!seg.label) return <span key={`${seg.start}-${seg.end}`}>{slice}</span>;

        const isActive = activeFindingId !== null && activeFindingId !== undefined && seg.findingIds.includes(activeFindingId);
        const primaryId = seg.findingIds[0] ?? '';
        const markStyle =
          seg.label === 'Unclear'
            ? 'bg-(--accent-unclear-bg) text-(color:--accent-unclear-ink) underline decoration-dashed decoration-2 underline-offset-4'
            : 'bg-(--accent-confirmed-bg) text-(color:--accent-confirmed-ink) underline decoration-solid decoration-2 underline-offset-4';

        return (
          <mark
            key={`${seg.start}-${seg.end}`}
            data-finding-ids={seg.findingIds.join(',')}
            className={`${markStyle} rounded px-0.5 transition-shadow ${isActive ? 'ring-2 ring-(color:--accent-teal)' : ''}`}
          >
            <VisuallyHidden>{seg.label}: </VisuallyHidden>
            <button
              type="button"
              onClick={() => onSelectFinding(primaryId)}
              className="inline cursor-pointer bg-transparent p-0 font-inherit text-inherit"
            >
              {slice}
            </button>
          </mark>
        );
      })}
    </div>
  );
}
