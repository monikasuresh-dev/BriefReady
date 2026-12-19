import { Download } from "lucide-react";
import { questionsToText, toMarkdown, toPlainText } from "../../engine";
import type { AnalysisResult } from "../../engine";
import { copy } from "../copy";
import { Button, CopyButton } from "../primitives";

export interface ExportBarProps {
  result: AnalysisResult;
  edits: Readonly<Record<string, string>>;
  questionEdits?: Readonly<Record<string, string>>;
  extraQuestions?: readonly string[];
}

export function triggerDownload(
  filename: string,
  content: string,
  mimeType: string,
) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  // Some browsers start reading the file after click() returns, so let go of it a little later.
  window.setTimeout(() => URL.revokeObjectURL(url), 1_000);
}

export function ExportBar({
  result,
  edits,
  questionEdits = {},
  extraQuestions = [],
}: ExportBarProps) {
  const extras = { questionEdits, extraQuestions };
  const plain = toPlainText(result, edits, extras);
  const md = toMarkdown(result, edits, extras);
  const editedQuestions = result.questions.map((q) => ({
    ...q,
    text: questionEdits[q.id] ?? q.text,
  }));
  const allQuestionsText = [
    questionsToText(editedQuestions),
    ...extraQuestions.map(
      (text, i) => `${editedQuestions.length + i + 1}. ${text}`,
    ),
  ].join("\n");

  return (
    <div className="no-print flex flex-wrap items-center gap-2">
      <CopyButton text={plain} label={copy.copyBrief} />
      <CopyButton text={allQuestionsText} label={copy.copyAllQuestions} />
      <Button
        variant="outline"
        onClick={() =>
          triggerDownload(
            "briefready-brief.md",
            md,
            "text/markdown;charset=utf-8",
          )
        }
      >
        <Download aria-hidden="true" size={14} />
        <span>{copy.downloadMd}</span>
      </Button>
    </div>
  );
}
