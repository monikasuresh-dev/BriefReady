import { CheckSquare, Download, ExternalLink, Eye, Link2, Plus, Upload } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { AnalysisResult, Question } from '../../engine';
import { mergeReply } from '../../engine/reply/merge';
import type { ReplyHistoryItem } from '../../engine/reply/merge';
import { buildClientUrl, decodeReply, MAX_FRAGMENT_LENGTH } from '../../link/codec';
import { parseReplyFile, serializeLinkFile } from '../../link/file';
import { hasWebCrypto, newBriefId, sha256Hex } from '../../link/hash';
import { canonicalQuestionCore } from '../../link/payload';
import type { LinkPayload, LinkQuestion, QuestionType, ReplyPayload } from '../../link/payload';
import { ClientApp } from '../client/ClientApp';
import { TOPIC_LABELS } from '../copy';
import { triggerDownload } from '../draft/ExportBar';
import { Button, Card, CopyButton, Disclosure, TextArea, TextField } from '../primitives';

export interface IssuedLinkRecord {
  id: string;
  hash: string;
  questions: LinkQuestion[];
  createdAt: string;
}

export interface ClientLinkPaneProps {
  result: AnalysisResult;
  issuedLinks: IssuedLinkRecord[];
  importedHashes: string[];
  onIssueLink: (record: IssuedLinkRecord) => void;
  onImportReply: (
    nextResult: AnalysisResult,
    replyHash: string,
    history: ReplyHistoryItem[],
    updatedCount: number,
  ) => void;
}

const DEFAULT_OPTIONS_BY_TOPIC: Readonly<Record<string, string[]>> = {
  pages: ['Home', 'About', 'Services', 'Menu or Pricing', 'Gallery', 'Blog', 'FAQ', 'Contact', 'Other'],
  features: ['Contact form', 'Online shop', 'Online payments', 'Booking', 'Login', 'Blog', 'Newsletter', 'Search', 'Other'],
  'content-owner': ["I'll provide them", 'I need help creating them', "We'll split the work"],
  'done-approval': ["I'll approve it", 'My team will approve it', "We haven't decided"],
  'platform-hosting': ['I have both', 'I only have a domain', 'I need help setting up both'],
};

function typeForTopic(topic: string): QuestionType {
  if (topic === 'deadline') return 'date';
  if (topic === 'pages' || topic === 'features') return 'multi';
  if (topic === 'content-owner' || topic === 'done-approval' || topic === 'platform-hosting') return 'single';
  if (topic === 'style') return 'style';
  return 'text';
}

function toBuilderItems(questions: readonly Question[]): (LinkQuestion & { selected: boolean; priority: string })[] {
  return questions.map((q, i) => ({
    id: `q${i + 1}`,
    t: typeForTopic(q.topic),
    topic: q.topic,
    x: q.text,
    ...(DEFAULT_OPTIONS_BY_TOPIC[q.topic] ? { o: DEFAULT_OPTIONS_BY_TOPIC[q.topic] } : {}),
    selected: q.priority === 'Blocking' || q.topic === 'style',
    priority: q.priority,
  }));
}

export function ClientLinkPane({
  result,
  issuedLinks,
  importedHashes,
  onIssueLink,
  onImportReply,
}: ClientLinkPaneProps) {
  const [items, setItems] = useState(() => toBuilderItems(result.questions));
  const [customText, setCustomText] = useState('');
  const [customError, setCustomError] = useState('');
  const [builderError, setBuilderError] = useState('');
  const [issuedPayload, setIssuedPayload] = useState<LinkPayload | null>(null);
  const [generatedUrl, setGeneratedUrl] = useState('');
  const [previewOpen, setPreviewOpen] = useState(false);

  const [replyInput, setReplyInput] = useState('');
  const [importStatus, setImportStatus] = useState<{ ok: boolean; message: string } | null>(null);
  const [history, setHistory] = useState<ReplyHistoryItem[]>([]);

  useEffect(() => {
    setItems(toBuilderItems(result.questions));
    setIssuedPayload(null);
    setGeneratedUrl('');
  }, [result.questions]);

  const webCryptoOk = hasWebCrypto();
  const selectedItems = items.filter((i) => i.selected);
  const hasEmptySelected = selectedItems.some((i) => i.x.trim().length < 3);

  async function handleCreateLink() {
    if (!webCryptoOk) return;
    if (selectedItems.length === 0) {
      setBuilderError('Tick at least one question to include in the client link.');
      return;
    }
    if (hasEmptySelected) {
      setBuilderError('Every ticked question needs clear wording (at least 3 characters).');
      return;
    }
    setBuilderError('');
    const selected = selectedItems.map(({ id, t, topic, x, o }) => ({
      id,
      t,
      topic,
      x: x.trim(),
      ...(o ? { o } : {}),
    }));

    const id = newBriefId();
    const h = await sha256Hex(canonicalQuestionCore({ v: 1, id, sv: 1, q: selected }));
    const payload: LinkPayload = { v: 1, id, sv: 1, q: selected, part: [1, 1], h };
    const url = buildClientUrl(`${window.location.origin}${window.location.pathname}`, payload);

    setIssuedPayload(payload);
    setGeneratedUrl(url);
    onIssueLink({ id, hash: h, questions: selected, createdAt: new Date().toISOString() });
  }

  function handleAddCustom() {
    const trimmed = customText.trim();
    if (trimmed.length < 3) {
      setCustomError('Type a question (at least 3 characters) before adding.');
      return;
    }
    setCustomError('');
    setItems((prev) => [
      ...prev,
      {
        id: `q${prev.length + 1}`,
        t: 'text',
        topic: 'scope',
        x: trimmed,
        selected: true,
        priority: 'Custom',
      },
    ]);
    setCustomText('');
  }

  function processDecodedReply(reply: ReplyPayload) {
    const issued = issuedLinks.find((l) => l.id === reply.id);
    if (!issued) {
      setImportStatus({ ok: false, message: 'This reply belongs to a different brief, so it was not imported.' });
      return;
    }
    if (issued.hash !== reply.h) {
      setImportStatus({
        ok: false,
        message: 'The questions changed after this link was made, so this reply cannot be matched. Send a new link.',
      });
      return;
    }
    if (importedHashes.includes(reply.h)) {
      setImportStatus({ ok: false, message: 'This reply was already imported.' });
      return;
    }

    const merged = mergeReply(result, reply, { original: result.input }, issued.questions);
    if (merged.updatedCount === 0) {
      setImportStatus({ ok: false, message: 'This reply has no answers we could match.' });
      return;
    }

    setHistory(merged.history);
    onImportReply(merged.result, reply.h, merged.history, merged.updatedCount);
    setImportStatus({ ok: true, message: `Client reply imported (${merged.updatedCount} items updated).` });
  }

  function handleImportCode() {
    const trimmed = replyInput.trim();
    if (!trimmed) {
      setImportStatus({ ok: false, message: 'Paste a BR1 reply code first, or upload a reply file.' });
      return;
    }
    const decoded = decodeReply(trimmed);
    if (!decoded.ok) {
      setImportStatus({ ok: false, message: 'This code looks damaged or incomplete. Ask your client to copy it again.' });
      return;
    }
    processDecodedReply(decoded.payload);
  }

  async function handleFileUpload(file: File | undefined) {
    if (!file) return;
    const text = await file.text();
    const decoded = parseReplyFile(text);
    if (!decoded.ok) {
      setImportStatus({ ok: false, message: 'This code looks damaged or incomplete. Ask your client to copy it again.' });
      return;
    }
    processDecodedReply(decoded.payload);
  }

  if (previewOpen && issuedPayload) {
    return <ClientApp previewPayload={issuedPayload} onExitPreview={() => setPreviewOpen(false)} />;
  }

  const fragmentLength = generatedUrl.includes('#c=') ? generatedUrl.slice(generatedUrl.indexOf('#c=') + 3).length : 0;

  return (
    <div className="mt-6 grid gap-6 lg:grid-cols-[1.35fr_1fr]">
      <Card>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="font-serif text-2xl font-semibold">Client clarification link</h1>
            <p className="mt-1 text-sm text-(color:--ink-secondary)">
              Choose which open questions to send. Your client gets a calm, step-by-step page with a visual style chooser — no login needed.
            </p>
          </div>
          {items.length > 0 ? (
            <Button
              variant="ghost"
              onClick={() => {
                const allSelected = items.every((i) => i.selected);
                setItems((prev) => prev.map((i) => ({ ...i, selected: !allSelected })));
              }}
            >
              <CheckSquare aria-hidden="true" size={14} />
              <span>{items.every((i) => i.selected) ? 'Untick all' : 'Tick all'}</span>
            </Button>
          ) : null}
        </div>

        <p className="mt-3 rounded-xl border border-(color:--border-subtle) bg-(--bg-surface-muted) p-3 text-xs text-(color:--ink-secondary)">
          Anyone who has this link can read what is in it. It contains only questions and no personal details. Replies are not signed, so treat a reply as a message from the client, not as proof of identity.
        </p>

        {!webCryptoOk ? (
          <p role="alert" className="mt-3 text-sm font-medium text-(color:--accent-missing-ink)">
            This feature needs a secure (https) page.
          </p>
        ) : null}

        {items.length === 0 ? (
          <p className="mt-4 text-sm italic text-(color:--ink-muted)">
            All checklist decisions are already confirmed! You can still add a custom question below.
          </p>
        ) : (
          <ul className="mt-4 space-y-2.5">
            {items.map((item, idx) => {
              const emptyErr = item.selected && item.x.trim().length < 3 ? 'Question text cannot be empty.' : undefined;
              return (
                <li
                  key={item.id}
                  className={`rounded-xl border p-3.5 transition-colors ${
                    item.selected
                      ? 'border-(color:--border-strong) bg-(--bg-surface)'
                      : 'border-(color:--border-subtle) bg-(--bg-surface-muted) opacity-75'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <input
                      type="checkbox"
                      aria-label={`Include question ${idx + 1}`}
                      checked={item.selected}
                      onChange={() => {
                        setBuilderError('');
                        setItems((prev) =>
                          prev.map((row, i) => (i === idx ? { ...row, selected: !row.selected } : row)),
                        );
                      }}
                      className="mt-1 h-4 w-4 accent-(--accent-teal)"
                    />
                    <div className="flex-1 space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-mono text-[11px] text-(color:--ink-secondary) uppercase">
                          {TOPIC_LABELS[item.topic] ?? item.topic} · {item.t === 'style' ? 'Visual style chooser' : `${item.t} input`}
                        </span>
                        <span className="font-mono text-[10px] text-(color:--ink-muted) uppercase">{item.priority}</span>
                      </div>
                      <TextField
                        label={`Question ${idx + 1}`}
                        value={item.x}
                        error={emptyErr}
                        onChange={(e) => {
                          setBuilderError('');
                          setItems((prev) =>
                            prev.map((row, i) => (i === idx ? { ...row, x: e.target.value } : row)),
                          );
                        }}
                      />
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        <div className="mt-4 flex flex-wrap items-start gap-2 border-t border-(color:--border-subtle) pt-4">
          <div className="min-w-[220px] flex-1">
            <TextField
              label="Add a custom question"
              placeholder="e.g. Do you have brand guidelines we should follow?"
              value={customText}
              error={customError || undefined}
              onChange={(e) => {
                setCustomText(e.target.value);
                if (customError) setCustomError('');
              }}
            />
          </div>
          <div className="pt-6">
            <Button variant="outline" onClick={handleAddCustom}>
              <Plus aria-hidden="true" size={14} />
              <span>Add question</span>
            </Button>
          </div>
        </div>

        {builderError ? (
          <p role="alert" className="mt-3 text-xs font-medium text-(color:--accent-missing-ink)">
            {builderError}
          </p>
        ) : null}

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <span className="font-mono text-xs text-(color:--ink-muted)">
            {selectedItems.length} of {items.length} selected
          </span>
          <Button
            variant="primary"
            disabled={!webCryptoOk || selectedItems.length === 0 || hasEmptySelected}
            onClick={() => void handleCreateLink()}
          >
            <Link2 aria-hidden="true" size={14} />
            <span>Create client link</span>
          </Button>
        </div>

        {generatedUrl && issuedPayload ? (
          <div className="mt-5 space-y-3 rounded-2xl border border-(color:--accent-confirmed-border) bg-(--bg-surface-muted) p-4">
            <TextField
              label="Shareable client link (data stays in the # fragment, never sent to a server)"
              readOnly
              value={generatedUrl}
              onFocus={(e) => e.currentTarget.select()}
            />
            <div className="flex items-center justify-between text-xs text-(color:--ink-muted)">
              <span className="font-mono">
                Link length {fragmentLength.toLocaleString()} of {MAX_FRAGMENT_LENGTH.toLocaleString()}
              </span>
              <span>{issuedPayload.q.length} questions packed</span>
            </div>
            <div className="flex flex-wrap gap-2">
              <CopyButton text={generatedUrl} label="Copy link" />
              <Button variant="primary" onClick={() => setPreviewOpen(true)}>
                <Eye aria-hidden="true" size={14} />
                <span>Preview &amp; test as client</span>
              </Button>
              <Button
                variant="outline"
                onClick={() => window.open(generatedUrl, '_blank', 'noopener,noreferrer')}
              >
                <ExternalLink aria-hidden="true" size={14} />
                <span>Open in new tab</span>
              </Button>
              <Button
                variant="outline"
                onClick={() =>
                  triggerDownload(
                    `briefready-${issuedPayload.id}.briefready.json`,
                    serializeLinkFile(issuedPayload),
                    'application/json',
                  )
                }
              >
                <Download aria-hidden="true" size={14} />
                <span>Download file instead</span>
              </Button>
            </div>
          </div>
        ) : null}
      </Card>

      <div className="space-y-4">
        <Card>
          <h2 className="font-serif text-xl font-semibold">Import client reply</h2>
          <p className="mt-1 text-xs text-(color:--ink-secondary)">
            When your client sends back their <code>BR1.</code> reply code or file, paste or upload it here to turn answered items into Confirmed brief fields.
          </p>
          <div className="mt-4 space-y-3">
            <TextArea
              label="Paste BR1 reply code"
              placeholder="BR1...."
              value={replyInput}
              rows={4}
              onChange={(e) => {
                setReplyInput(e.target.value);
                if (importStatus) setImportStatus(null);
              }}
            />
            <div className="flex flex-wrap items-center gap-2.5">
              <Button variant="primary" disabled={!replyInput.trim()} onClick={handleImportCode}>
                Import reply
              </Button>
              <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-(color:--border-strong) bg-(--bg-surface) px-3.5 text-sm font-medium hover:bg-(--bg-surface-muted)">
                <Upload aria-hidden="true" size={14} />
                <span>Upload reply file</span>
                <input
                  type="file"
                  accept=".json,.briefready.json"
                  className="sr-only"
                  onChange={(e) => void handleFileUpload(e.target.files?.[0])}
                />
              </label>
            </div>
            {importStatus ? (
              <p
                role="status"
                className={`rounded-xl border p-3 text-xs font-medium ${
                  importStatus.ok
                    ? 'border-(color:--accent-confirmed-border) bg-(--accent-confirmed-bg) text-(color:--accent-confirmed-ink)'
                    : 'border-(color:--accent-missing-border) bg-(--accent-missing-bg) text-(color:--accent-missing-ink)'
                }`}
              >
                {importStatus.message}
              </p>
            ) : null}
            {history.length > 0 ? (
              <Disclosure summary={`What changed (${history.length})`} defaultOpen>
                <ul className="space-y-2 text-xs">
                  {history.map((h, i) => (
                    <li key={`${h.topic}-${i}`}>
                      <strong>{TOPIC_LABELS[h.topic] ?? h.topic}:</strong> “{h.replyQuote}” (was {h.replacedFinding.label})
                    </li>
                  ))}
                </ul>
              </Disclosure>
            ) : null}
          </div>
        </Card>
      </div>
    </div>
  );
}
