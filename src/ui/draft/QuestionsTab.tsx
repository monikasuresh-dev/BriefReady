import { useState } from 'react';
import { questionsToText } from '../../engine';
import type { AnalysisResult, Priority } from '../../engine';
import { copy } from '../copy';
import { Card, CopyButton, TextArea } from '../primitives';

export interface QuestionsTabProps {
  result: AnalysisResult;
}

const PRIORITIES: readonly Priority[] = ['Blocking', 'Important', 'Nice to know'];

export function QuestionsTab({ result }: QuestionsTabProps) {
  const [questionEdits, setQuestionEdits] = useState<Record<string, string>>({});

  const editedQuestions = result.questions.map((q) => ({
    ...q,
    text: questionEdits[q.id] ?? q.text,
  }));

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-end">
        <CopyButton text={questionsToText(editedQuestions)} label={copy.copyAllQuestions} />
      </div>

      {PRIORITIES.map((priority) => {
        const group = editedQuestions.filter((q) => q.priority === priority);
        if (group.length === 0) return null;
        return (
          <Card key={priority}>
            <h3 className="font-mono text-[11px] tracking-[0.18em] text-(color:--ink-muted) uppercase">
              {priority} ({group.length})
            </h3>
            <p className="mt-1 text-xs text-(color:--ink-secondary)">{copy.priorityDescriptions[priority]}</p>

            <div className="mt-3 space-y-3">
              {group.map((q, idx) => (
                <div key={q.id} className="space-y-2 rounded-xl border border-(color:--border-subtle) p-3">
                  <TextArea
                    label={`Question ${idx + 1}`}
                    value={q.text}
                    rows={2}
                    onChange={(e) =>
                      setQuestionEdits((prev) => ({ ...prev, [q.id]: e.target.value }))
                    }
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
    </div>
  );
}
