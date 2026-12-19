import {
  ArrowLeft,
  CheckSquare,
  Download,
  ExternalLink,
  Eye,
  Link2,
  Plus,
  Upload,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import type { AnalysisResult, Finding, Question } from "../../engine";
import { mergeReply } from "../../engine/reply/merge";
import { CUSTOM_QUESTION_PREFIX } from "../../engine/reply/validate";
import type { ReplyHistoryItem } from "../../engine/reply/merge";
import {
  buildClientUrl,
  decodeReply,
  MAX_FRAGMENT_LENGTH,
} from "../../link/codec";
import {
  parseLinkFile,
  parseReplyFile,
  serializeLinkFile,
} from "../../link/file";
import {
  hasWebCrypto,
  linkIsIntact,
  newBriefId,
  sha256Hex,
} from "../../link/hash";
import { checkReplyAgainstQuestions, replyFingerprint } from "../../link/replyCheck";
import { canonicalQuestionCore } from "../../link/payload";
import type {
  LinkPayload,
  LinkQuestion,
  QuestionType,
  ReplyPayload,
} from "../../link/payload";
import type { SavedReply } from "../../store";
import { ClientApp } from "../client/ClientApp";
import { topicLabel } from "../copy";
import { triggerDownload } from "../draft/ExportBar";
import {
  Button,
  Card,
  CopyButton,
  Disclosure,
  TextArea,
  TextField,
} from "../primitives";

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
  askedTopics?: readonly string[];
  customQuestions?: readonly { id: string; text: string }[];
  onAddCustomQuestion?: (question: { id: string; text: string }) => void;
  onBackToReview?: () => void;
  onIssueLink: (record: IssuedLinkRecord) => void;
  /** Called with the reply to keep (the brief is rebuilt from saved replies) and the topics it left unanswered. */
  onImportReply: (saved: SavedReply, unclearTopics: string[]) => void;
  /** Whether this browser is remembering the project. A reply can only be matched to a link it remembers. */
  autosave?: boolean;
  onEnableAutosave?: () => void;
}

/** Longest question the builder accepts, so a link stays short enough to send. */
const MAX_QUESTION_LENGTH = 300;

/** A reply or questions file is a few kilobytes; anything much bigger is not one. */
const MAX_UPLOAD_BYTES = 200_000;

const DEFAULT_OPTIONS_BY_TOPIC: Readonly<Record<string, string[]>> = {
  pages: [
    "Home",
    "About",
    "Services",
    "Menu or Pricing",
    "Gallery",
    "Blog",
    "FAQ",
    "Contact",
    "Other",
  ],
  features: [
    "Contact form",
    "Online shop",
    "Online payments",
    "Booking",
    "Login",
    "Blog",
    "Newsletter",
    "Search",
    "Other",
  ],
  "content-owner": [
    "I'll provide them",
    "I need help creating them",
    "We'll split the work",
  ],
  "done-approval": [
    "I'll approve it",
    "My team will approve it",
    "We haven't decided",
  ],
  "platform-hosting": [
    "I have both",
    "I only have a domain",
    "I need help setting up both",
  ],
};

function typeForTopic(topic: string): QuestionType {
  if (topic === "deadline") return "date";
  if (topic === "pages" || topic === "features") return "multi";
  if (
    topic === "content-owner" ||
    topic === "done-approval" ||
    topic === "platform-hosting"
  )
    return "single";
  if (topic === "style") return "style";
  return "text";
}

const QUESTION_TYPE_LABELS: Readonly<Record<QuestionType, string>> = {
  date: "Date picker",
  single: "Pick one option",
  multi: "Tick multiple options",
  text: "Short written answer",
  style: "Visual website look chooser",
};

function toBuilderItems(
  questions: readonly Question[],
  findings: readonly Finding[],
): (LinkQuestion & { selected: boolean; priority: string })[] {
  const missingFindingIds = new Set(
    findings
      .filter((finding) => finding.label === "Missing")
      .map((finding) => finding.id),
  );
  return questions.map((q, i) => ({
    id: `q${i + 1}`,
    t: typeForTopic(q.topic),
    topic: q.topic,
    x: q.text,
    ...(DEFAULT_OPTIONS_BY_TOPIC[q.topic]
      ? { o: DEFAULT_OPTIONS_BY_TOPIC[q.topic] }
      : {}),
    selected:
      missingFindingIds.has(q.findingId) ||
      q.priority === "Blocking" ||
      q.topic === "style" ||
      // Re-tick a question whose earlier reply did not answer it.
      findings.some(
        (f) => f.id === q.findingId && f.source.startsWith("reply:"),
      ) ||
      questions.length <= 4,
    priority: q.priority,
  }));
}

function customItem(
  id: string,
  text: string,
): LinkQuestion & { selected: boolean; priority: string } {
  return {
    id,
    t: "text",
    topic: "scope",
    x: text,
    selected: true,
    priority: "Custom",
  };
}

export function ClientLinkPane({
  result,
  issuedLinks,
  importedHashes,
  askedTopics = [],
  customQuestions = [],
  onAddCustomQuestion,
  onBackToReview,
  onIssueLink,
  onImportReply,
  autosave = true,
  onEnableAutosave,
}: ClientLinkPaneProps) {
  const unaskedQuestions = useMemo(() => {
    const askedSet = new Set(askedTopics);
    return result.questions.filter((q) => !askedSet.has(q.topic));
  }, [result.questions, askedTopics]);

  const [items, setItems] = useState(() => [
    ...toBuilderItems(unaskedQuestions, result.findings),
    // Custom questions added earlier but not sent yet.
    ...customQuestions
      .filter(
        (c) =>
          !issuedLinks.some((link) =>
            link.questions.some((q) => q.id === c.id),
          ),
      )
      .map((c) => customItem(c.id, c.text)),
  ]);
  const [customText, setCustomText] = useState("");
  const [customError, setCustomError] = useState("");
  const [builderError, setBuilderError] = useState("");
  const [issuedPayload, setIssuedPayload] = useState<LinkPayload | null>(null);
  const [generatedUrl, setGeneratedUrl] = useState("");
  const [previewOpen, setPreviewOpen] = useState(false);
  const replyInputRef = useRef<HTMLTextAreaElement>(null);
  const focusReplyInputOnReturn = useRef(false);
  const creatingLinkRef = useRef(false);

  const [replyInput, setReplyInput] = useState("");
  const [importStatus, setImportStatus] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);
  const [history, setHistory] = useState<ReplyHistoryItem[]>([]);

  useEffect(() => {
    setItems((prev) => {
      const customOnes = prev.filter((item) => item.priority === "Custom");
      return [
        ...toBuilderItems(unaskedQuestions, result.findings),
        ...customOnes,
      ];
    });
  }, [unaskedQuestions, result.findings]);

  useEffect(() => {
    if (!previewOpen && focusReplyInputOnReturn.current) {
      focusReplyInputOnReturn.current = false;
      replyInputRef.current?.focus();
    }
  }, [previewOpen]);

  const webCryptoOk = hasWebCrypto();
  const selectedItems = items.filter((i) => i.selected);
  const hasEmptySelected = selectedItems.some((i) => i.x.trim().length < 3);

  function returnToImportReply() {
    focusReplyInputOnReturn.current = true;
    setPreviewOpen(false);
  }

  async function handleCreateLink() {
    if (!webCryptoOk || creatingLinkRef.current) return;
    if (selectedItems.length === 0) {
      setBuilderError(
        "Tick at least one question to include in the client link.",
      );
      return;
    }
    if (hasEmptySelected) {
      setBuilderError(
        "Every ticked question needs clear wording (at least 3 characters).",
      );
      return;
    }
    setBuilderError("");
    const selected = selectedItems.map(({ id, t, topic, x, o }) => ({
      id,
      t,
      topic,
      x: x.trim(),
      ...(o ? { o } : {}),
    }));

    // Pressing the button twice must not make two links.
    creatingLinkRef.current = true;
    let id: string;
    let h: string;
    try {
      id = newBriefId();
      h = await sha256Hex(
        canonicalQuestionCore({ v: 1, id, sv: 1, q: selected }),
      );
    } finally {
      creatingLinkRef.current = false;
    }
    const payload: LinkPayload = {
      v: 1,
      id,
      sv: 1,
      q: selected,
      part: [1, 1],
      h,
    };
    const url = buildClientUrl(
      `${window.location.origin}${window.location.pathname}`,
      payload,
    );
    const urlFragmentLength = url.length - url.indexOf("#c=") - 3;
    if (urlFragmentLength > MAX_FRAGMENT_LENGTH) {
      setBuilderError(
        `These questions make a link of ${urlFragmentLength.toLocaleString()} characters, and the limit is ${MAX_FRAGMENT_LENGTH.toLocaleString()}. Untick some questions or shorten them, and send the rest in a second link.`,
      );
      return;
    }

    setIssuedPayload(payload);
    setGeneratedUrl(url);
    // Remove newly sent non-custom questions from the active builder so subsequent rounds only show remaining open questions (#5)
    setItems((prev) => prev.filter((item) => !item.selected));
    onIssueLink({
      id,
      hash: h,
      questions: selected,
      createdAt: new Date().toISOString(),
    });
  }

  function handleAddCustom() {
    const trimmed = customText.trim();
    if (trimmed.length < 3) {
      setCustomError("Type a question (at least 3 characters) before adding.");
      return;
    }
    setCustomError("");
    const id = `${CUSTOM_QUESTION_PREFIX}${newBriefId()}`;
    setItems((prev) => [...prev, customItem(id, trimmed)]);
    onAddCustomQuestion?.({ id, text: trimmed });
    setCustomText("");
  }

  function processDecodedReply(reply: ReplyPayload) {
    const issued = issuedLinks.find((l) => l.id === reply.id);
    if (!issued) {
      setImportStatus({
        ok: false,
        message:
          "This reply answers a link this project doesn't have. It may belong to a different brief, or the link was made before this page was refreshed or reopened. If you downloaded the questions file, use “Restore a sent link” below, then import the reply again.",
      });
      return;
    }
    if (issued.hash !== reply.h) {
      setImportStatus({
        ok: false,
        message:
          "The questions changed after this link was made, so this reply cannot be matched. Send a new link.",
      });
      return;
    }
    // The same reply twice is skipped. A corrected reply to the same link is a different reply, so it is allowed.
    const fingerprint = replyFingerprint(reply);
    if (importedHashes.includes(fingerprint)) {
      setImportStatus({
        ok: false,
        message: "This exact reply was already imported.",
      });
      return;
    }

    // A reply is only a pasted code. Drop anything that does not fit the question it claims to answer.
    const checked = checkReplyAgainstQuestions(reply, issued.questions);
    const merged = mergeReply(
      result,
      checked.reply,
      { original: result.input },
      issued.questions,
    );
    if (merged.updatedCount === 0 && merged.unclearTopics.length === 0) {
      setImportStatus({
        ok: false,
        message:
          checked.dropped.length > 0
            ? "None of the answers in this reply fit the questions that were sent, so nothing was imported."
            : "This reply has no answers we could match.",
      });
      return;
    }

    setHistory(merged.history);
    onImportReply(
      { fingerprint, reply: checked.reply, questions: issued.questions },
      merged.unclearTopics,
    );
    const unclear = merged.unclearTopics.length;
    const skipped = checked.dropped.length;
    setImportStatus({
      ok: true,
      message: `Client reply imported (${merged.updatedCount} items updated).${
        unclear > 0
          ? ` ${unclear} answer${unclear === 1 ? " needs" : "s need"} clarification.`
          : ""
      }${
        skipped > 0
          ? ` ${skipped} answer${skipped === 1 ? " didn't" : "s didn't"} fit its question and ${skipped === 1 ? "was" : "were"} left out.`
          : ""
      }`,
    });
  }

  function handleImportCode() {
    const trimmed = replyInput.trim();
    if (!trimmed) {
      setImportStatus({
        ok: false,
        message: "Paste a BR1 reply code first, or upload a reply file.",
      });
      return;
    }
    const decoded = decodeReply(trimmed);
    if (!decoded.ok) {
      setImportStatus({
        ok: false,
        message:
          "This code looks damaged or incomplete. Ask your client to copy it again.",
      });
      return;
    }
    processDecodedReply(decoded.payload);
  }

  async function readSmallFile(file: File): Promise<string | null> {
    if (file.size > MAX_UPLOAD_BYTES) {
      setImportStatus({
        ok: false,
        message: "That file is too large to be a BriefReady file.",
      });
      return null;
    }
    try {
      return await file.text();
    } catch {
      setImportStatus({
        ok: false,
        message: "That file could not be read. Try choosing it again.",
      });
      return null;
    }
  }

  async function handleRestoreFile(file: File | undefined) {
    if (!file) return;
    const text = await readSmallFile(file);
    if (text === null) return;
    const decoded = parseLinkFile(text);
    if (!decoded.ok || !(await linkIsIntact(decoded.payload))) {
      setImportStatus({
        ok: false,
        message:
          "That isn't a questions file made by BriefReady, or it has been changed.",
      });
      return;
    }
    const link = decoded.payload;
    if (issuedLinks.some((l) => l.id === link.id)) {
      setImportStatus({
        ok: true,
        message: "This link is already in the project. You can import its reply.",
      });
      return;
    }
    onIssueLink({
      id: link.id,
      hash: link.h,
      questions: link.q,
      createdAt: new Date().toISOString(),
    });
    setImportStatus({
      ok: true,
      message: `Link restored (${link.q.length} questions). Now import its reply.`,
    });
  }

  async function handleFileUpload(file: File | undefined) {
    if (!file) return;
    const text = await readSmallFile(file);
    if (text === null) return;
    const decoded = parseReplyFile(text);
    if (!decoded.ok) {
      setImportStatus({
        ok: false,
        message:
          "This code looks damaged or incomplete. Ask your client to copy it again.",
      });
      return;
    }
    processDecodedReply(decoded.payload);
  }

  if (previewOpen && issuedPayload) {
    return (
      <ClientApp
        previewPayload={issuedPayload}
        onExitPreview={returnToImportReply}
        onReturnToImportReply={returnToImportReply}
      />
    );
  }

  const fragmentLength = generatedUrl.includes("#c=")
    ? generatedUrl.slice(generatedUrl.indexOf("#c=") + 3).length
    : 0;

  return (
    <div className="mt-4 space-y-4">
      {onBackToReview && items.length > 0 ? (
        <div>
          <Button variant="ghost" onClick={onBackToReview}>
            <ArrowLeft aria-hidden="true" size={14} />
            <span>Back to review</span>
          </Button>
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[1.35fr_1fr]">
        <Card>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h1 className="font-serif text-2xl font-semibold">
                Client clarification link
              </h1>
              <p className="mt-1 text-sm text-(color:--ink-secondary)">
                Choose which open questions to send. Your client gets a simple,
                step-by-step page with a live visual website preview — no login
                or technical terms needed.
              </p>
            </div>
            {items.length > 0 ? (
              <Button
                variant="ghost"
                onClick={() => {
                  const allSelected = items.every((i) => i.selected);
                  setItems((prev) =>
                    prev.map((i) => ({ ...i, selected: !allSelected })),
                  );
                }}
              >
                <CheckSquare aria-hidden="true" size={14} />
                <span>
                  {items.every((i) => i.selected) ? "Untick all" : "Tick all"}
                </span>
              </Button>
            ) : null}
          </div>

          <p className="mt-3 rounded-xl border border-(color:--border-subtle) bg-(--bg-surface-muted) p-3 text-xs text-(color:--ink-secondary)">
            Anyone who has this link can read what is in it. It contains only
            questions and no personal details. Replies are not signed, so treat
            a reply as a message from the client, not as proof of identity.
          </p>

          {!webCryptoOk ? (
            <p
              role="alert"
              className="mt-3 text-sm font-medium text-(color:--accent-missing-ink)"
            >
              This feature needs a secure (https) page.
            </p>
          ) : null}

          {items.length === 0 ? (
            <>
              <div className="mt-4 rounded-xl border border-(color:--accent-confirmed-border) bg-(--accent-confirmed-bg)/50 p-3.5 text-sm text-(color:--ink-primary)">
                {issuedPayload
                  ? "Your link is ready below. Send it to your client, then import their reply on the right. If anything else came up, add a custom question."
                  : "All required questions from this brief have already been asked or confirmed. If anything else came up, add a custom question below."}
              </div>
              {onBackToReview ? (
                <div className="mt-4 flex justify-center">
                  <Button variant="primary" onClick={onBackToReview}>
                    <ArrowLeft aria-hidden="true" size={14} />
                    <span>Back to review</span>
                  </Button>
                </div>
              ) : null}
            </>
          ) : (
            <ul className="mt-4 space-y-2.5 lg:max-h-[48vh] lg:overflow-y-auto lg:pr-1">
              {items.map((item, idx) => {
                const emptyErr =
                  item.selected && item.x.trim().length < 3
                    ? "Question text cannot be empty."
                    : undefined;
                return (
                  <li
                    key={item.id}
                    className={`rounded-xl border p-3.5 transition-colors ${
                      item.selected
                        ? "border-(color:--border-strong) bg-(--bg-surface)"
                        : "border-(color:--border-subtle) bg-(--bg-surface-muted) opacity-75"
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <input
                        type="checkbox"
                        aria-label={`Include question ${idx + 1}`}
                        checked={item.selected}
                        onChange={() => {
                          setBuilderError("");
                          setItems((prev) =>
                            prev.map((row, i) =>
                              i === idx
                                ? { ...row, selected: !row.selected }
                                : row,
                            ),
                          );
                        }}
                        className="mt-1 h-4 w-4 accent-(--accent-teal)"
                      />
                      <div className="flex-1 space-y-1.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-mono text-[11px] text-(color:--ink-secondary) uppercase">
                            {topicLabel(item.topic)} ·{" "}
                            {QUESTION_TYPE_LABELS[item.t]}
                          </span>
                          <span className="font-mono text-[10px] text-(color:--ink-muted) uppercase">
                            {item.priority}
                          </span>
                        </div>
                        <TextField
                          label={`Question ${idx + 1}`}
                          value={item.x}
                          maxLength={MAX_QUESTION_LENGTH}
                          error={emptyErr}
                          onChange={(e) => {
                            setBuilderError("");
                            setItems((prev) =>
                              prev.map((row, i) =>
                                i === idx ? { ...row, x: e.target.value } : row,
                              ),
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
                maxLength={MAX_QUESTION_LENGTH}
                error={customError || undefined}
                onChange={(e) => {
                  setCustomText(e.target.value);
                  if (customError) setCustomError("");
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
            <p
              role="alert"
              className="mt-3 text-xs font-medium text-(color:--accent-missing-ink)"
            >
              {builderError}
            </p>
          ) : null}

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
            <span className="font-mono text-xs text-(color:--ink-muted)">
              {selectedItems.length} of {items.length} selected
            </span>
            <Button
              variant="primary"
              disabled={
                !webCryptoOk || selectedItems.length === 0 || hasEmptySelected
              }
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
                  Link length {fragmentLength.toLocaleString()} of{" "}
                  {MAX_FRAGMENT_LENGTH.toLocaleString()}
                </span>
                <span>{issuedPayload.q.length} questions packed</span>
              </div>
              {!autosave && onEnableAutosave ? (
                <div
                  role="status"
                  className="rounded-xl border border-(color:--accent-unclear-border) bg-(--accent-unclear-bg) p-3 text-xs text-(color:--accent-unclear-ink)"
                >
                  <p>
                    <strong>Keep this project saved.</strong> BriefReady can
                    only match your client&apos;s reply to a link it
                    remembers. Right now it forgets everything when you
                    refresh or close this tab.
                  </p>
                  <div className="mt-2">
                    <Button variant="outline" onClick={onEnableAutosave}>
                      Save this project in this browser
                    </Button>
                  </div>
                </div>
              ) : null}
              <div className="flex flex-wrap gap-2">
                <CopyButton text={generatedUrl} label="Copy link" />
                <Button variant="primary" onClick={() => setPreviewOpen(true)}>
                  <Eye aria-hidden="true" size={14} />
                  <span>Preview &amp; test as client</span>
                </Button>
                <Button
                  variant="outline"
                  onClick={() =>
                    window.open(generatedUrl, "_blank", "noopener,noreferrer")
                  }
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
                      "application/json",
                    )
                  }
                >
                  <Download aria-hidden="true" size={14} />
                  <span>Download backup file</span>
                </Button>
              </div>
              <p className="text-xs text-(color:--ink-muted)">
                The backup file lets you restore this link later if BriefReady
                forgets it. It is not what you send to your client.
              </p>
            </div>
          ) : null}
        </Card>

        <div className="space-y-4">
          <Card>
            <h2 className="font-serif text-xl font-semibold">
              Import client reply
            </h2>
            <p className="mt-1 text-xs text-(color:--ink-secondary)">
              When your client sends back their <code>BR1.</code> reply code or
              file, paste or upload it here to turn answered items into
              Confirmed brief fields.
            </p>
            <div className="mt-4 space-y-3">
              <TextArea
                label="Paste BR1 reply code"
                placeholder="BR1...."
                textareaRef={replyInputRef}
                value={replyInput}
                rows={4}
                onChange={(e) => {
                  setReplyInput(e.target.value);
                  if (importStatus) setImportStatus(null);
                }}
              />
              <div className="flex flex-wrap items-center gap-2.5">
                <Button
                  variant="primary"
                  disabled={!replyInput.trim()}
                  onClick={handleImportCode}
                >
                  Import reply
                </Button>
                <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-(color:--border-strong) bg-(--bg-surface) px-3.5 text-sm font-medium hover:bg-(--bg-surface-muted)">
                  <Upload aria-hidden="true" size={14} />
                  <span>Upload reply file</span>
                  <input
                    type="file"
                    accept=".json,.briefready.json"
                    className="sr-only"
                    onChange={(e) => {
                      void handleFileUpload(e.target.files?.[0]);
                      // Choosing the same file again must still count as a change.
                      e.target.value = "";
                    }}
                  />
                </label>
                <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-(color:--border-subtle) bg-(--bg-surface) px-3.5 text-sm font-medium text-(color:--ink-secondary) hover:bg-(--bg-surface-muted)">
                  <Upload aria-hidden="true" size={14} />
                  <span>Restore a sent link</span>
                  <input
                    type="file"
                    accept=".json,.briefready.json"
                    className="sr-only"
                    onChange={(e) => {
                      void handleRestoreFile(e.target.files?.[0]);
                      e.target.value = "";
                    }}
                  />
                </label>
              </div>
              {importStatus ? (
                <p
                  role="status"
                  className={`rounded-xl border p-3 text-xs font-medium ${
                    importStatus.ok
                      ? "border-(color:--accent-confirmed-border) bg-(--accent-confirmed-bg) text-(color:--accent-confirmed-ink)"
                      : "border-(color:--accent-missing-border) bg-(--accent-missing-bg) text-(color:--accent-missing-ink)"
                  }`}
                >
                  {importStatus.message}
                </p>
              ) : null}
              {history.length > 0 ? (
                <Disclosure
                  summary={`What changed (${history.length})`}
                  defaultOpen
                >
                  <ul className="space-y-2 text-xs">
                    {history.map((h, i) => (
                      <li key={`${h.topic}-${i}`}>
                        <strong>{topicLabel(h.topic)}:</strong> “
                        {h.replyQuote}” (was {h.replacedFinding.label})
                      </li>
                    ))}
                  </ul>
                </Disclosure>
              ) : null}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
