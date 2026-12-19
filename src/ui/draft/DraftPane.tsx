import { Lock, ShieldCheck, Trash2 } from "lucide-react";
import type { AnalysisResult } from "../../engine";
import { copy } from "../copy";
import { Button, Card, Switch, Tabs } from "../primitives";
import { BriefTab } from "./BriefTab";
import { ChecklistTab } from "./ChecklistTab";
import type { CustomChecklistItem } from "./ChecklistTab";
import { ExportBar } from "./ExportBar";
import { QuestionsTab } from "./QuestionsTab";
import type { CustomQuestionView } from "./QuestionsTab";

export interface DraftPaneProps {
  customQuestions?: readonly CustomQuestionView[];
  result: AnalysisResult;
  edits: Readonly<Record<string, string>>;
  ticks: Readonly<Record<string, boolean>>;
  customChecklist: readonly CustomChecklistItem[];
  questionEdits: Readonly<Record<string, string>>;
  autosave: boolean;
  storageError: boolean;
  lockedVersionNumber?: number;
  onLockVersion1?: () => void;
  onOpenScopeGuard?: () => void;
  onEdit: (key: string, value: string) => void;
  onResetEdit: (key: string) => void;
  onToggleTick: (id: string) => void;
  onAddCustomChecklist: (text: string) => void;
  onRemoveCustomChecklist: (id: string) => void;
  onEditQuestion: (id: string, value: string) => void;
  onToggleAutosave: (enabled: boolean) => void;
  onClearAllData: () => void;
}

export function DraftPane({
  result,
  edits,
  ticks,
  customChecklist,
  questionEdits,
  autosave,
  storageError,
  lockedVersionNumber,
  onLockVersion1,
  onOpenScopeGuard,
  onEdit,
  onResetEdit,
  onToggleTick,
  onAddCustomChecklist,
  onRemoveCustomChecklist,
  onEditQuestion,
  onToggleAutosave,
  onClearAllData,
  customQuestions = [],
}: DraftPaneProps) {
  const exportResult: AnalysisResult =
    customChecklist.length === 0
      ? result
      : {
          ...result,
          checklist: [
            ...result.checklist,
            ...customChecklist.map((c) => ({
              id: c.id,
              text: c.text,
              sourceFindingId: "",
            })),
          ],
        };

  const tabs = [
    {
      id: "brief",
      label: copy.tabBrief,
      content: (
        <div className="lg:max-h-[58vh] lg:overflow-y-auto lg:pr-1">
          <BriefTab
            result={result}
            edits={edits}
            onEdit={onEdit}
            onReset={onResetEdit}
          />
        </div>
      ),
    },
    {
      id: "checklist",
      label: `${copy.tabChecklist} (${result.checklist.length + customChecklist.length})`,
      content: (
        <div className="lg:max-h-[58vh] lg:overflow-y-auto lg:pr-1">
          <ChecklistTab
            result={result}
            ticks={ticks}
            customItems={customChecklist}
            onToggle={onToggleTick}
            onAddCustomItem={onAddCustomChecklist}
            onRemoveCustomItem={onRemoveCustomChecklist}
          />
        </div>
      ),
    },
    {
      id: "questions",
      label: `${copy.tabQuestions} (${result.questions.length + customQuestions.length})`,
      content: (
        <div className="lg:max-h-[58vh] lg:overflow-y-auto lg:pr-1">
          <QuestionsTab
            customQuestions={customQuestions}
            result={result}
            questionEdits={questionEdits}
            onEditQuestion={onEditQuestion}
          />
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-3.5">
      {/* Top action bar: Lock Version & Save Draft right at the top (#7) */}
      <Card muted>
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            {lockedVersionNumber ? (
              <>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-(color:--accent-confirmed-border) bg-(--accent-confirmed-bg) px-3 py-1 text-xs font-semibold text-(color:--accent-confirmed-ink)">
                  <ShieldCheck aria-hidden="true" size={13} />
                  <span>Version {lockedVersionNumber} locked</span>
                </span>
                {onOpenScopeGuard ? (
                  <Button variant="outline" onClick={onOpenScopeGuard}>
                    Open Scope Guard
                  </Button>
                ) : null}
              </>
            ) : onLockVersion1 ? (
              <Button variant="primary" onClick={onLockVersion1}>
                <Lock aria-hidden="true" size={14} />
                <span>Lock as version 1</span>
              </Button>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-2">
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
        </div>
        {storageError ? (
          <p
            role="status"
            className="mt-2 text-xs text-(color:--accent-unclear-ink)"
          >
            {copy.storageUnavailable}
          </p>
        ) : null}
      </Card>

      <div className="rounded-xl border border-(color:--border-subtle) bg-(--bg-surface) px-3.5 py-2.5">
        <p className="text-xs font-medium text-(color:--ink-secondary)">
          {copy.draftNotice}
        </p>
      </div>

      <Tabs tabs={tabs} label="Draft sections" />

      <div className="rounded-xl border border-(color:--border-subtle) bg-(--bg-surface) px-3.5 py-2.5">
        <ExportBar
          extraQuestions={customQuestions
            .filter((q) => q.status !== "Answered")
            .map((q) => q.text)}
          result={exportResult}
          edits={edits}
          questionEdits={questionEdits}
        />
      </div>
    </div>
  );
}
