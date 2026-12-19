import type { AnalysisResult, Priority } from "../../engine";
import { copy } from "../copy";
import { Card, CopyButton, TextArea } from "../primitives";

export interface CustomQuestionView {
  id: string;
  text: string;
  status: "Not sent yet" | "Sent to client" | "Answered";
  answer?: string;
}

export interface QuestionsTabProps {
  customQuestions?: readonly CustomQuestionView[];
  result: AnalysisResult;
  questionEdits: Readonly<Record<string, string>>;
  onEditQuestion: (id: string, value: string) => void;
}

const PRIORITIES: readonly Priority[] = [
  "Blocking",
  "Important",
  "Nice to know",
];

export function QuestionsTab({
  result,
  questionEdits,
  onEditQuestion,
  customQuestions = [],
}: QuestionsTabProps) {
  const editedQuestions = result.questions.map((q) => ({
    ...q,
    text: questionEdits[q.id] ?? q.text,
  }));

  if (editedQuestions.length === 0 && customQuestions.length === 0) {
    return (
      <Card>
        <p className="text-sm text-(color:--ink-secondary)">
          No open questions left — every checklist decision has been confirmed
          or answered!
        </p>
      </Card>
    );
  }

  return (
    <div className="space-y-3.5">
      {PRIORITIES.map((priority) => {
        const group = editedQuestions.filter((q) => q.priority === priority);
        if (group.length === 0) return null;
        return (
          <Card key={priority}>
            <h3 className="font-mono text-[11px] tracking-[0.18em] text-(color:--ink-muted) uppercase">
              {priority} ({group.length})
            </h3>
            <p className="mt-1 text-xs text-(color:--ink-secondary)">
              {copy.priorityDescriptions[priority]}
            </p>

            <div className="mt-3 space-y-3">
              {group.map((q, idx) => (
                <div
                  key={q.id}
                  className="space-y-2 rounded-xl border border-(color:--border-subtle) p-3"
                >
                  <TextArea
                    compact
                    label={`Question ${idx + 1}`}
                    value={q.text}
                    rows={2}
                    onChange={(e) => onEditQuestion(q.id, e.target.value)}
                  />
                  <div className="flex justify-end">
                    <CopyButton text={q.text} label={copy.copyQuestion} />
                  </div>
                </div>
              ))}
            </div>
          </Card>
        );
      })}
      {customQuestions.length > 0 ? (
        <Card>
          <h3 className="font-mono text-[11px] tracking-[0.18em] text-(color:--ink-muted) uppercase">
            Your custom questions ({customQuestions.length})
          </h3>
          <ul className="mt-3 space-y-3">
            {customQuestions.map((q) => (
              <li
                key={q.id}
                className="space-y-1.5 rounded-xl border border-(color:--border-subtle) p-3"
              >
                <p className="text-sm font-medium">{q.text}</p>
                <p className="text-xs text-(color:--ink-secondary)">
                  {q.status}
                  {q.answer ? `: “${q.answer}”` : ""}
                </p>
                <div className="flex justify-end">
                  <CopyButton text={q.text} label={copy.copyQuestion} />
                </div>
              </li>
            ))}
          </ul>
        </Card>
      ) : null}
    </div>
  );
}
