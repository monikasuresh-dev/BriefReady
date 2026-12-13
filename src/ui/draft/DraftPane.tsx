import { Trash2 } from 'lucide-react';
import type { AnalysisResult } from '../../engine';
import { copy } from '../copy';
import { Button, Card, Switch, Tabs } from '../primitives';
import { BriefTab } from './BriefTab';
import { ChecklistTab } from './ChecklistTab';
import { ExportBar } from './ExportBar';
import { QuestionsTab } from './QuestionsTab';

export interface DraftPaneProps {
  result: AnalysisResult;
  edits: Readonly<Record<string, string>>;
  ticks: Readonly<Record<string, boolean>>;
  autosave: boolean;
  storageError: boolean;
  lockedVersionNumber?: number;
  onLockVersion1?: () => void;
  onEdit: (key: string, value: string) => void;
  onResetEdit: (key: string) => void;
  onToggleTick: (id: string) => void;
  onToggleAutosave: (enabled: boolean) => void;
  onClearAllData: () => void;
}

export function DraftPane({
  result,
  edits,
  ticks,
  autosave,
  storageError,
  lockedVersionNumber,
  onLockVersion1,
  onEdit,
  onResetEdit,
  onToggleTick,
  onToggleAutosave,
  onClearAllData,
}: DraftPaneProps) {
  const tabs = [
    {
      id: 'brief',
      label: copy.tabBrief,
      content: (
        <div className="space-y-4">
          <BriefTab result={result} edits={edits} onEdit={onEdit} onReset={onResetEdit} />
          {onLockVersion1 ? (
            <div className="flex items-center justify-between gap-3 rounded-xl border border-(color:--border-subtle) bg-(--bg-surface) p-3">
              {lockedVersionNumber ? (
                <span className="text-xs font-medium text-(color:--accent-confirmed-ink)">
                  Version {lockedVersionNumber} locked
                </span>
              ) : (
                <Button variant="outline" onClick={onLockVersion1}>
                  Lock as version 1
                </Button>
              )}
            </div>
          ) : null}
        </div>
      ),
    },
    {
      id: 'checklist',
      label: `${copy.tabChecklist} (${result.checklist.length})`,
      content: <ChecklistTab result={result} ticks={ticks} onToggle={onToggleTick} />,
    },
    {
      id: 'questions',
      label: `${copy.tabQuestions} (${result.questions.length})`,
      content: <QuestionsTab result={result} />,
    },
  ];

  return (
    <div className="space-y-4">
      <p className="rounded-xl border border-(color:--border-subtle) bg-(--bg-surface) px-4 py-2.5 text-sm font-medium text-(color:--ink-primary)">
        {copy.draftNotice}
      </p>

      <ExportBar result={result} edits={edits} />

      <Tabs tabs={tabs} label="Draft sections" />

      <Card muted>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Switch
            checked={autosave}
            onChange={onToggleAutosave}
            label={copy.autosaveLabel}
            hint={copy.autosaveHint}
          />
          {autosave ? (
            <Button variant="ghost" onClick={onClearAllData}>
              <Trash2 aria-hidden="true" size={14} />
              <span>{copy.clearAllData}</span>
            </Button>
          ) : null}
        </div>
        {storageError ? (
          <p role="status" className="mt-2 text-xs text-(color:--accent-unclear-ink)">
            {copy.storageUnavailable}
          </p>
        ) : null}
      </Card>
    </div>
  );
}
