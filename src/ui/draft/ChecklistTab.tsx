import { Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import type { AnalysisResult } from '../../engine';
import { copy } from '../copy';
import { Button, Card, TextField } from '../primitives';

export interface CustomChecklistItem {
  id: string;
  text: string;
}

export interface ChecklistTabProps {
  result: AnalysisResult;
  ticks: Readonly<Record<string, boolean>>;
  onToggle: (id: string) => void;
}

export function ChecklistTab({ result, ticks, onToggle }: ChecklistTabProps) {
  const [customItems, setCustomItems] = useState<CustomChecklistItem[]>([]);
  const [draftText, setDraftText] = useState('');
  const [error, setError] = useState<string | undefined>(undefined);

  const total = result.checklist.length + customItems.length;
  const tickedCount =
    result.checklist.filter((item) => Boolean(ticks[item.id])).length +
    customItems.filter((item) => Boolean(ticks[item.id])).length;
  const findingById = new Map(result.findings.map((f) => [f.id, f]));

  function handleAddCustom() {
    const trimmed = draftText.trim();
    if (trimmed.length < 3) {
      setError('Enter at least 3 characters for a custom checklist item.');
      return;
    }
    setError(undefined);
    setCustomItems((prev) => [...prev, { id: `custom-${prev.length + 1}-${trimmed.slice(0, 12)}`, text: trimmed }]);
    setDraftText('');
  }

  return (
    <Card>
      <p className="mb-3 font-mono text-xs text-(color:--ink-muted)">
        {copy.checklistProgress(tickedCount, total)}
      </p>

      {total === 0 ? (
        <p className="text-sm italic text-(color:--ink-muted)">{copy.statusTbc}</p>
      ) : (
        <ul className="space-y-2.5">
          {result.checklist.map((item) => {
            const src = findingById.get(item.sourceFindingId);
            const checked = Boolean(ticks[item.id]);
            return (
              <li key={item.id}>
                <label className="flex min-h-11 cursor-pointer items-start gap-3 rounded-xl border border-(color:--border-subtle) bg-(--bg-surface-muted) p-3">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => onToggle(item.id)}
                    className="mt-1 h-4 w-4 accent-(--accent-teal)"
                  />
                  <span className="flex-1 text-sm">
                    <span className={checked ? 'line-through text-(color:--ink-muted)' : ''}>{item.text}</span>
                    {src && src.quote ? (
                      <span className="mt-1 block font-mono text-[11px] text-(color:--ink-muted)">
                        From: “{src.quote}”
                      </span>
                    ) : null}
                  </span>
                </label>
              </li>
            );
          })}

          {customItems.map((item) => {
            const checked = Boolean(ticks[item.id]);
            return (
              <li key={item.id}>
                <div className="flex min-h-11 items-start gap-3 rounded-xl border border-(color:--border-subtle) bg-(--bg-surface) p-3">
                  <input
                    id={`checklist-${item.id}`}
                    type="checkbox"
                    checked={checked}
                    onChange={() => onToggle(item.id)}
                    className="mt-1 h-4 w-4 accent-(--accent-teal)"
                  />
                  <label htmlFor={`checklist-${item.id}`} className="flex-1 cursor-pointer text-sm">
                    <span className={checked ? 'line-through text-(color:--ink-muted)' : ''}>{item.text}</span>
                    <span className="mt-1 block">
                      <span className="inline-block rounded-full bg-(--bg-surface-muted) px-2 py-0.5 font-mono text-[10px] text-(color:--ink-muted)">
                        Added by you
                      </span>
                    </span>
                  </label>
                  <button
                    type="button"
                    aria-label={`Remove ${item.text}`}
                    onClick={() => setCustomItems((prev) => prev.filter((c) => c.id !== item.id))}
                    className="inline-flex size-8 items-center justify-center rounded-lg text-(color:--ink-muted) hover:bg-(--bg-surface-muted) hover:text-(color:--ink-primary)"
                  >
                    <Trash2 aria-hidden="true" size={14} />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <div className="mt-4 flex flex-wrap items-end gap-2 border-t border-(color:--border-subtle) pt-4">
        <div className="min-w-[200px] flex-1">
          <TextField
            label="Add a custom deliverable"
            placeholder="e.g. Favicon and social preview image"
            value={draftText}
            error={error}
            onChange={(e) => {
              setDraftText(e.target.value);
              if (error) setError(undefined);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleAddCustom();
              }
            }}
          />
        </div>
        <Button variant="outline" onClick={handleAddCustom}>
          <Plus aria-hidden="true" size={14} />
          <span>Add</span>
        </Button>
      </div>
    </Card>
  );
}
