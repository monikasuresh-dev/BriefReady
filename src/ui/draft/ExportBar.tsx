import { Download, Printer } from 'lucide-react';
import { toMarkdown, toPlainText } from '../../engine';
import type { AnalysisResult } from '../../engine';
import { copy } from '../copy';
import { Button, CopyButton } from '../primitives';

export interface ExportBarProps {
  result: AnalysisResult;
  edits: Readonly<Record<string, string>>;
}

export function triggerDownload(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

export function ExportBar({ result, edits }: ExportBarProps) {
  const plain = toPlainText(result, edits);
  const md = toMarkdown(result, edits);

  return (
    <div className="no-print mb-4 flex flex-wrap items-center gap-2">
      <CopyButton text={plain} label={copy.copyBrief} />
      <CopyButton text={md} label={copy.copyMarkdown} />
      <Button
        variant="outline"
        onClick={() => triggerDownload('briefready-brief.txt', plain, 'text/plain;charset=utf-8')}
      >
        <Download aria-hidden="true" size={14} />
        <span>{copy.downloadTxt}</span>
      </Button>
      <Button
        variant="outline"
        onClick={() => triggerDownload('briefready-brief.md', md, 'text/markdown;charset=utf-8')}
      >
        <Download aria-hidden="true" size={14} />
        <span>{copy.downloadMd}</span>
      </Button>
      <Button variant="outline" onClick={() => window.print()}>
        <Printer aria-hidden="true" size={14} />
        <span>{copy.print}</span>
      </Button>
    </div>
  );
}
