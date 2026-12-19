import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Download,
  HelpCircle,
  Lock,
  Moon,
  Sun,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import {
  clarificationFor,
  CUSTOM_QUESTION_PREFIX,
} from "../../engine/reply/validate";
import { decodeLink, encodeCode } from "../../link/codec";
import { serializeReplyFile } from "../../link/file";
import { linkIsIntact } from "../../link/hash";
import { DEFAULT_STYLE_CHOICE, STYLE_CATALOGUE } from "../../link/payload";
import type {
  LinkPayload,
  LinkQuestion,
  ReplyAnswer,
  ReplyPayload,
  StyleChoice,
} from "../../link/payload";
import { copy, topicLabel } from "../copy";
import { triggerDownload } from "../draft/ExportBar";
import {
  Button,
  Card,
  CopyButton,
  IconButton,
  TextArea,
  TextField,
} from "../primitives";
import { BrandIcon, useFocusHeading, useTone } from "../shell";
import { SamplePage } from "./SamplePage";
import { StyleChooser } from "./StyleChooser";

export interface ClientAppProps {
  payloadCode?: string;
  previewPayload?: LinkPayload;
  onExitPreview?: () => void;
  onReturnToImportReply?: () => void;
}

const TOPIC_HELPERS: Readonly<Record<string, string>> = {
  deadline:
    "Helps your developer plan the schedule and confirm what can be ready on time.",
  pages:
    "Tick every page you know you need. You can always refine names later.",
  features:
    "Tick the actions visitors or users should be able to take in version one.",
  style:
    "Pick the look and layout that feel closest to your brand. No design terms needed.",
  "content-owner":
    "Clarifies early who is writing the words and supplying photos or logos.",
  "done-approval": "Makes sure everyone knows who signs off before launch.",
  "platform-hosting":
    "Lets your developer know if you already own a domain or hosting account.",
  budget:
    "Even a rough range helps tailor a realistic proposal without guesswork.",
};

/** Topic names come from the link, so look them up as own keys only ("constructor" must not find Object's). */
function topicHelper(topic: string): string | undefined {
  return Object.hasOwn(TOPIC_HELPERS, topic) ? TOPIC_HELPERS[topic] : undefined;
}

export function todayLocalIso(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function maxFutureLocalIso(
  now: Date = new Date(),
  yearsAhead = 10,
): string {
  const y = now.getFullYear() + yearsAhead;
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function isRealCalendarDate(year: number, month: number, day: number): boolean {
  if (month < 1 || month > 12 || day < 1) return false;
  const leap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
  const daysInMonth = [
    31,
    leap ? 29 : 28,
    31,
    30,
    31,
    30,
    31,
    31,
    30,
    31,
    30,
    31,
  ];
  return day <= (daysInMonth[month - 1] ?? 31);
}

export function validateClientAnswer(
  q: LinkQuestion,
  answer: ReplyAnswer | undefined,
  otherDetail: string | undefined,
  minDateIso: string = todayLocalIso(),
): { valid: boolean; error?: string } {
  if (q.t === "style") {
    return { valid: true };
  }
  if (answer === undefined || answer === null) {
    return {
      valid: false,
      error:
        "Please enter or select an answer to continue, or click 'Not sure yet' to skip this question.",
    };
  }
  if (q.t === "date") {
    const val = typeof answer === "string" ? answer.trim() : "";
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(val);
    if (!match) {
      return {
        valid: false,
        error:
          "Please pick a valid date (YYYY-MM-DD), or click 'Not sure yet' if the date is still open.",
      };
    }
    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    if (!isRealCalendarDate(year, month, day)) {
      return {
        valid: false,
        error:
          "That isn't a real calendar day. Please pick a valid date, or click 'Not sure yet'.",
      };
    }
    if (val < minDateIso) {
      return {
        valid: false,
        error: `That date (${val}) is in the past. Please choose ${minDateIso} or a future target date, or click 'Not sure yet'.`,
      };
    }
    const maxYear = Number(minDateIso.slice(0, 4)) + 10;
    if (year > maxYear) {
      return {
        valid: false,
        error: `That year (${year}) looks too far ahead. Please pick a date up to ${maxYear}, or click 'Not sure yet'.`,
      };
    }
    return { valid: true };
  }
  if (q.t === "text") {
    const val = typeof answer === "string" ? answer.trim() : "";
    if (val.length < 2 && !/\d/.test(val)) {
      return {
        valid: false,
        error:
          "Please type a short answer (at least 2 characters), or click 'Not sure yet' to skip.",
      };
    }
    const clarification = q.id.startsWith(CUSTOM_QUESTION_PREFIX)
      ? null
      : clarificationFor(q.topic, val);
    if (clarification) {
      return {
        valid: false,
        error: `${clarification} Or click 'Not sure yet' to skip.`,
      };
    }
    return { valid: true };
  }
  if (q.t === "single") {
    const val = typeof answer === "string" ? answer.trim() : "";
    if (!val || (q.o && !q.o.includes(val))) {
      return {
        valid: false,
        error:
          "Please choose one of the options below, or click 'Not sure yet' to skip.",
      };
    }
    return { valid: true };
  }
  if (q.t === "multi") {
    const arr = Array.isArray(answer) ? answer : [];
    if (arr.length === 0) {
      return {
        valid: false,
        error:
          "Please tick at least one option, or click 'Not sure yet' to skip.",
      };
    }
    if (
      arr.includes("Other") &&
      (!otherDetail || otherDetail.trim().length < 2)
    ) {
      return {
        valid: false,
        error:
          "Please describe what you need in 'Other details' (at least 2 characters), or untick 'Other'.",
      };
    }
    return { valid: true };
  }
  return { valid: true };
}

function formatStyleSummary(choice: StyleChoice): string {
  const palette =
    STYLE_CATALOGUE.palette.find((p) => p.id === choice.palette)?.label ??
    choice.palette;
  const hero =
    STYLE_CATALOGUE.hero.find((h) => h.id === choice.hero)?.label ??
    choice.hero;
  const layout =
    STYLE_CATALOGUE.layout.find((l) => l.id === choice.layout)?.label ??
    choice.layout;
  const nav =
    STYLE_CATALOGUE.nav.find((n) => n.id === choice.nav)?.label ?? choice.nav;
  const font =
    STYLE_CATALOGUE.font.find((f) => f.id === choice.font)?.label ??
    choice.font;
  return `${palette} palette · ${hero} banner · ${layout} · ${nav} · ${font}`;
}

export function ClientApp({
  payloadCode,
  previewPayload,
  onExitPreview,
  onReturnToImportReply,
}: ClientAppProps) {
  const { tone, toggle } = useTone();
  const { ref: headingRef, request: focusHeading } = useFocusHeading();

  // Decoded once per link, not on every keystroke (decoding expands a compressed code).
  const decoded = useMemo(
    () =>
      previewPayload
        ? ({ ok: true, payload: previewPayload } as const)
        : decodeLink(payloadCode ?? ""),
    [previewPayload, payloadCode],
  );
  // A link must still match the hash it carries before its questions are shown or answered.
  // The developer's own preview is built in this tab, so it needs no check.
  const [integrity, setIntegrity] = useState<"checking" | "ok" | "bad">(
    previewPayload ? "ok" : "checking",
  );
  useEffect(() => {
    if (previewPayload || !decoded.ok) return;
    let cancelled = false;
    void linkIsIntact(decoded.payload).then((intact) => {
      if (!cancelled) setIntegrity(intact ? "ok" : "bad");
    });
    return () => {
      cancelled = true;
    };
  }, [decoded, previewPayload]);

  const [step, setStep] = useState(0);
  const [navHistory, setNavHistory] = useState<number[]>([]);
  const [visitedSummary, setVisitedSummary] = useState(false);
  const [answers, setAnswers] = useState<Record<string, ReplyAnswer>>({});
  const [otherText, setOtherText] = useState<Record<string, string>>({});
  const [styleChoice, setStyleChoice] =
    useState<StyleChoice>(DEFAULT_STYLE_CHOICE);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [replyCode, setReplyCode] = useState<string | null>(null);
  const [replyPayload, setReplyPayload] = useState<ReplyPayload | null>(null);
  const [replyCodeCopyAttempted, setReplyCodeCopyAttempted] = useState(false);
  const [backCopyPrompt, setBackCopyPrompt] = useState(false);

  if (!decoded.ok || integrity !== "ok") {
    const message = !decoded.ok
      ? "This link isn't valid. Ask your developer for a new questionnaire link."
      : integrity === "checking"
        ? "Checking your link…"
        : "This link doesn't look right. It may have been cut short or changed on the way. Ask your developer to send it again.";
    return (
      <div className="min-h-screen bg-(--bg-page) px-4 py-12 text-(color:--ink-primary)">
        <div className="mx-auto max-w-[640px]">
          <Card>
            <div className="flex items-center gap-2.5">
              <BrandIcon />
              <h1 className="font-serif text-2xl font-semibold">BriefReady</h1>
            </div>
            <p
              role={integrity === "checking" && decoded.ok ? "status" : "alert"}
              className="mt-4 text-sm text-(color:--ink-secondary)"
            >
              {message}
            </p>
          </Card>
        </div>
      </div>
    );
  }

  const link = decoded.payload;
  const total = link.q.length;
  const isSummary = step >= total;
  const currentQ = !isSummary ? link.q[step] : undefined;
  const isStyleStep = !isSummary && currentQ?.t === "style";

  function goToStep(next: number, pushHistory = true) {
    setValidationError(null);
    setReplyCode(null);
    setReplyCodeCopyAttempted(false);
    setBackCopyPrompt(false);
    if (pushHistory && next !== step) {
      setNavHistory((prev) =>
        prev[prev.length - 1] === step ? prev : [...prev, step],
      );
    }
    if (next >= total) {
      setVisitedSummary(true);
    }
    setStep(next);
    focusHeading();
  }

  function handleBack() {
    if (navHistory.length > 0) {
      const prevStep = navHistory[navHistory.length - 1] ?? 0;
      setNavHistory((prev) => prev.slice(0, -1));
      goToStep(prevStep, false);
      return;
    }
    if (step > 0) {
      goToStep(step - 1, false);
      return;
    }
    if (visitedSummary) {
      goToStep(total, false);
      return;
    }
    if (onExitPreview) {
      handleExitPreview();
      return;
    }
    if (typeof window !== "undefined" && window.history.length > 1) {
      window.history.back();
    }
  }

  const canGoBack =
    navHistory.length > 0 ||
    step > 0 ||
    visitedSummary ||
    Boolean(onExitPreview);

  function handleNext() {
    if (!currentQ) return;
    if (currentQ.t === "style") {
      // Confirming the current style choice explicitly records a non-empty answer.
      setAnswers((prev) => ({
        ...prev,
        [currentQ.id]: formatStyleSummary(styleChoice),
      }));
      goToStep(step + 1);
      return;
    }

    const check = validateClientAnswer(
      currentQ,
      answers[currentQ.id],
      otherText[currentQ.id],
    );
    if (!check.valid) {
      setValidationError(
        check.error ?? "Please provide an answer or click Not sure yet.",
      );
      return;
    }

    // Trim text answer cleanly on save
    if (currentQ.t === "text" && typeof answers[currentQ.id] === "string") {
      const clean = (answers[currentQ.id] as string).trim();
      setAnswers((prev) => ({ ...prev, [currentQ.id]: clean }));
    }
    goToStep(step + 1);
  }

  function handleSkip() {
    if (!currentQ) return;
    setAnswers((prev) => ({ ...prev, [currentQ.id]: null }));
    goToStep(step + 1);
  }

  function buildFinalAnswers(): Record<string, ReplyAnswer> {
    const finalAnswers: Record<string, ReplyAnswer> = {};
    for (const q of link.q) {
      const a = answers[q.id];
      const customOther = otherText[q.id]?.trim();
      if (a === undefined || a === null) {
        finalAnswers[q.id] = null;
      } else if (typeof a === "string") {
        finalAnswers[q.id] = a.trim() || null;
      } else if (Array.isArray(a)) {
        const cleaned = a
          .map((item) => (item === "Other" && customOther ? customOther : item))
          .filter((item) => item.trim().length > 0);
        finalAnswers[q.id] = cleaned.length > 0 ? cleaned : null;
      }
    }
    return finalAnswers;
  }

  const finalAnswersPreview = buildFinalAnswers();
  const answeredCount = Object.values(finalAnswersPreview).filter(
    (v) => v !== null,
  ).length;

  function handleConfirmReply() {
    if (answeredCount === 0) return;
    // Step pills can leave a question without "Save & next", so re-check written answers here.
    for (const [idx, q] of link.q.entries()) {
      const answer = finalAnswersPreview[q.id];
      if (q.t !== "text" || answer === null || answer === undefined) continue;
      const check = validateClientAnswer(q, answer, undefined);
      if (!check.valid) {
        goToStep(idx);
        setValidationError(check.error ?? null);
        return;
      }
    }
    const styleQuestion = link.q.find((q) => q.t === "style");
    const includeStyle = Boolean(
      styleQuestion && finalAnswersPreview[styleQuestion.id] !== null,
    );
    const payload: ReplyPayload = {
      v: 1,
      id: link.id,
      h: link.h,
      a: finalAnswersPreview,
      ...(includeStyle ? { st: styleChoice } : {}),
      t: new Date().toISOString(),
    };
    setReplyPayload(payload);
    setReplyCode(encodeCode(payload));
    setReplyCodeCopyAttempted(false);
    setBackCopyPrompt(false);
  }

  function handleBackToImportReply() {
    if (!replyCodeCopyAttempted) {
      setBackCopyPrompt(true);
      return;
    }
    onReturnToImportReply?.();
  }

  function handleExitPreview() {
    if (replyCode && !replyCodeCopyAttempted) {
      setBackCopyPrompt(true);
      return;
    }
    onExitPreview?.();
  }

  const progressPct = Math.round(
    (Math.min(step, total) / Math.max(total, 1)) * 100,
  );

  return (
    <div className="min-h-screen bg-(--bg-page) text-(color:--ink-primary)">
      <header className="border-b border-(color:--border-subtle) bg-(--bg-surface) px-4 py-3">
        <div
          className={`mx-auto flex items-center justify-between gap-3 ${
            isStyleStep ? "max-w-6xl" : "max-w-3xl"
          }`}
        >
          <div className="flex items-center gap-2.5">
            <BrandIcon />
            <div>
              <span className="font-serif text-lg font-semibold">
                {copy.appName}
              </span>
              <span className="ml-2 hidden rounded-full border border-(color:--border-subtle) bg-(--bg-surface-muted) px-2.5 py-0.5 font-mono text-[10px] tracking-wider text-(color:--ink-muted) uppercase sm:inline-block">
                Quick project questions
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {onExitPreview ? (
              <Button variant="outline" onClick={handleExitPreview}>
                <ArrowLeft aria-hidden="true" size={14} />
                <span>Back to link builder</span>
              </Button>
            ) : null}
            <IconButton
              aria-label={copy.darkMode}
              aria-pressed={tone === "dark"}
              icon={
                tone === "dark" ? (
                  <Sun aria-hidden="true" size={18} />
                ) : (
                  <Moon aria-hidden="true" size={18} />
                )
              }
              onClick={toggle}
            />
          </div>
        </div>
      </header>

      <main
        className={`mx-auto px-4 py-5 sm:py-7 ${isStyleStep ? "max-w-6xl" : "max-w-3xl"}`}
      >
        {/* Friendly intro & progress bar */}
        <div className="mb-4 rounded-2xl border border-(color:--border-subtle) bg-(--bg-surface) p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-(color:--ink-secondary)">
            <span>
              {isSummary
                ? `Review your answers · ${answeredCount} of ${total} answered`
                : `Question ${step + 1} of ${total} · Click any step below to jump back or ahead`}
            </span>
            <span className="font-mono text-[11px] text-(color:--ink-muted)">
              {progressPct}%
            </span>
          </div>
          <div
            className="mt-2 h-2 w-full overflow-hidden rounded-full bg-(--bg-surface-muted)"
            aria-hidden="true"
          >
            <div
              className="h-full rounded-full bg-(--accent-teal) transition-all duration-300"
              style={{
                width: `${isSummary ? 100 : Math.max(progressPct, Math.round(100 / Math.max(total, 1)))}%`,
              }}
            />
          </div>
          {/* Step pills — always clickable so user is never trapped (#11) */}
          <div className="mt-3 flex flex-wrap gap-1.5">
            {link.q.map((q, idx) => {
              const isCurrent = !isSummary && idx === step;
              const val = answers[q.id];
              const isAnswered =
                val !== undefined &&
                val !== null &&
                (Array.isArray(val)
                  ? val.length > 0
                  : String(val).trim().length > 0);
              const isSkipped = val === null;
              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => goToStep(idx)}
                  className={`cursor-pointer rounded-lg px-2.5 py-1 font-mono text-[11px] transition-colors ${
                    isCurrent
                      ? "bg-(--bg-contrast) font-semibold text-(color:--ink-on-contrast)"
                      : isAnswered
                        ? "bg-(--accent-confirmed-bg) text-(color:--accent-confirmed-ink)"
                        : isSkipped
                          ? "bg-(--accent-unclear-bg) text-(color:--accent-unclear-ink)"
                          : "bg-(--bg-surface-muted) text-(color:--ink-muted) hover:text-(color:--ink-primary)"
                  }`}
                >
                  {idx + 1}. {topicLabel(q.topic)}
                </button>
              );
            })}
            {visitedSummary || answeredCount > 0 ? (
              <button
                type="button"
                onClick={() => goToStep(total)}
                className={`cursor-pointer rounded-lg px-2.5 py-1 font-mono text-[11px] transition-colors ${
                  isSummary
                    ? "bg-(--bg-contrast) font-semibold text-(color:--ink-on-contrast)"
                    : "bg-(--bg-surface-muted) text-(color:--ink-secondary) hover:text-(color:--ink-primary)"
                }`}
              >
                Summary
              </button>
            ) : null}
          </div>
        </div>

        {!isSummary && currentQ ? (
          <Card>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="rounded-full border border-(color:--border-subtle) bg-(--bg-surface-muted) px-2.5 py-0.5 font-mono text-[11px] text-(color:--ink-secondary) uppercase">
                {topicLabel(currentQ.topic)}
              </span>
              <span className="font-mono text-xs text-(color:--ink-muted)">
                Question {step + 1} of {total}
              </span>
            </div>

            <h1
              ref={headingRef}
              tabIndex={-1}
              className="mt-3 font-serif text-2xl leading-snug font-semibold focus:outline-none sm:text-[1.65rem]"
            >
              {currentQ.x}
            </h1>

            {topicHelper(currentQ.topic) ? (
              <p className="mt-1.5 text-sm text-(color:--ink-secondary)">
                {topicHelper(currentQ.topic)}
              </p>
            ) : null}

            <div className="mt-6">
              {currentQ.t === "date" ? (
                <TextField
                  label="Preferred date"
                  hint="Pick today or a future date. If you don't have a fixed date yet, click 'Not sure yet'."
                  type="date"
                  min={todayLocalIso()}
                  max={maxFutureLocalIso()}
                  error={validationError ?? undefined}
                  value={
                    typeof answers[currentQ.id] === "string"
                      ? (answers[currentQ.id] as string)
                      : ""
                  }
                  onChange={(e) => {
                    const nextVal = e.target.value;
                    setAnswers((prev) => ({ ...prev, [currentQ.id]: nextVal }));
                    if (!nextVal) {
                      setValidationError(null);
                    } else {
                      const check = validateClientAnswer(
                        currentQ,
                        nextVal,
                        undefined,
                      );
                      setValidationError(
                        check.valid ? null : (check.error ?? null),
                      );
                    }
                  }}
                />
              ) : null}

              {currentQ.t === "text" ? (
                <TextArea
                  label="Your answer"
                  hint="Write in your own words — even a short note or range is helpful."
                  placeholder="Type your answer here..."
                  maxLength={500}
                  error={validationError ?? undefined}
                  value={
                    typeof answers[currentQ.id] === "string"
                      ? (answers[currentQ.id] as string)
                      : ""
                  }
                  onChange={(e) => {
                    setValidationError(null);
                    setAnswers((prev) => ({
                      ...prev,
                      [currentQ.id]: e.target.value,
                    }));
                  }}
                />
              ) : null}

              {currentQ.t === "single" && currentQ.o ? (
                <fieldset className="space-y-2.5">
                  <legend className="mb-1 text-xs font-medium text-(color:--ink-muted)">
                    Choose one option
                  </legend>
                  {currentQ.o.map((opt) => {
                    const selected = answers[currentQ.id] === opt;
                    return (
                      <label
                        key={opt}
                        className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border px-4 py-2.5 transition-all ${
                          selected
                            ? "border-(color:--accent-teal) bg-(--accent-confirmed-bg) text-(color:--accent-confirmed-ink) ring-1 ring-(color:--accent-teal)"
                            : "border-(color:--border-subtle) bg-(--bg-surface-muted) hover:bg-(--bg-surface)"
                        }`}
                      >
                        <input
                          type="radio"
                          name={currentQ.id}
                          checked={selected}
                          onChange={() => {
                            setValidationError(null);
                            setAnswers((prev) => ({
                              ...prev,
                              [currentQ.id]: opt,
                            }));
                          }}
                          className="h-4 w-4 accent-(--accent-teal)"
                        />
                        <span className="flex-1 text-sm font-medium">
                          {opt}
                        </span>
                        {selected ? (
                          <CheckCircle2 aria-hidden="true" size={16} />
                        ) : null}
                      </label>
                    );
                  })}
                </fieldset>
              ) : null}

              {currentQ.t === "multi" && currentQ.o ? (
                <fieldset className="space-y-2.5">
                  <legend className="mb-1 text-xs font-medium text-(color:--ink-muted)">
                    Tick all that apply
                  </legend>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {currentQ.o.map((opt) => {
                      const selected = Array.isArray(answers[currentQ.id])
                        ? (answers[currentQ.id] as string[])
                        : [];
                      const checked = selected.includes(opt);
                      return (
                        <label
                          key={opt}
                          className={`flex min-h-12 cursor-pointer items-center gap-2.5 rounded-xl border px-3.5 py-2.5 transition-all ${
                            checked
                              ? "border-(color:--accent-teal) bg-(--accent-confirmed-bg) text-(color:--accent-confirmed-ink) ring-1 ring-(color:--accent-teal)"
                              : "border-(color:--border-subtle) bg-(--bg-surface-muted) hover:bg-(--bg-surface)"
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => {
                              setValidationError(null);
                              const next = checked
                                ? selected.filter((i) => i !== opt)
                                : [...selected, opt];
                              setAnswers((prev) => ({
                                ...prev,
                                [currentQ.id]: next,
                              }));
                            }}
                            className="h-4 w-4 accent-(--accent-teal)"
                          />
                          <span className="flex-1 text-sm font-medium">
                            {opt}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                  {Array.isArray(answers[currentQ.id]) &&
                  (answers[currentQ.id] as string[]).includes("Other") ? (
                    <div className="pt-2">
                      <TextField
                        label="Other details"
                        placeholder="Describe what else you need..."
                        value={otherText[currentQ.id] ?? ""}
                        onChange={(e) => {
                          setValidationError(null);
                          setOtherText((prev) => ({
                            ...prev,
                            [currentQ.id]: e.target.value,
                          }));
                        }}
                      />
                    </div>
                  ) : null}
                </fieldset>
              ) : null}

              {currentQ.t === "style" ? (
                <StyleChooser
                  value={styleChoice}
                  onChange={(next) => {
                    setValidationError(null);
                    setStyleChoice(next);
                    setAnswers((prev) => ({
                      ...prev,
                      [currentQ.id]: formatStyleSummary(next),
                    }));
                  }}
                />
              ) : null}
            </div>

            {validationError &&
            currentQ.t !== "date" &&
            currentQ.t !== "text" ? (
              <div
                role="alert"
                className="mt-4 flex items-start gap-2 rounded-xl border border-(color:--accent-missing-border) bg-(--accent-missing-bg) px-3.5 py-2.5 text-xs font-medium text-(color:--accent-missing-ink)"
              >
                <AlertCircle
                  aria-hidden="true"
                  size={15}
                  className="mt-0.5 shrink-0"
                />
                <span>{validationError}</span>
              </div>
            ) : null}

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-(color:--border-subtle) pt-4">
              <div className="flex flex-wrap gap-2">
                {canGoBack ? (
                  <Button variant="outline" onClick={handleBack}>
                    <ArrowLeft aria-hidden="true" size={14} />
                    <span>Back</span>
                  </Button>
                ) : null}
                <Button variant="ghost" onClick={handleSkip}>
                  <HelpCircle aria-hidden="true" size={14} />
                  <span>Not sure yet (skip)</span>
                </Button>
              </div>
              <Button variant="primary" onClick={handleNext}>
                <span>
                  {currentQ.t === "style"
                    ? "Use this look & continue"
                    : step + 1 === total
                      ? "Review my answers"
                      : "Save & next"}
                </span>
                <ArrowRight aria-hidden="true" size={14} />
              </Button>
            </div>
          </Card>
        ) : (
          <Card>
            <h1
              ref={headingRef}
              tabIndex={-1}
              className="font-serif text-2xl font-semibold focus:outline-none"
            >
              Your answers
            </h1>
            <p className="mt-1 text-sm text-(color:--ink-secondary)">
              Check everything below before generating your reply code. Anything
              skipped stays marked &ldquo;To be confirmed&rdquo;.
            </p>

            <dl className="mt-5 divide-y divide-(color:--border-subtle)">
              {link.q.map((q, idx) => {
                const ans = finalAnswersPreview[q.id];
                const isSkipped = ans === null || ans === undefined;
                const display = isSkipped
                  ? "To be confirmed (not sure yet)"
                  : q.t === "style"
                    ? formatStyleSummary(styleChoice)
                    : Array.isArray(ans)
                      ? ans.join(", ")
                      : ans;

                return (
                  <div key={q.id} className="py-3.5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium ${
                              isSkipped
                                ? "border-(color:--accent-unclear-border) bg-(--accent-unclear-bg) text-(color:--accent-unclear-ink)"
                                : "border-(color:--accent-confirmed-border) bg-(--accent-confirmed-bg) text-(color:--accent-confirmed-ink)"
                            }`}
                          >
                            {isSkipped ? "Skipped" : "Answered"}
                          </span>
                          <dt className="text-sm font-medium">{q.x}</dt>
                        </div>
                        <dd
                          className={`text-sm ${isSkipped ? "italic text-(color:--ink-muted)" : "text-(color:--ink-primary)"}`}
                        >
                          {display}
                        </dd>
                      </div>
                      <Button variant="outline" onClick={() => goToStep(idx)}>
                        Edit
                      </Button>
                    </div>
                    {q.t === "style" && !isSkipped ? (
                      <div className="mt-3 max-w-md">
                        <SamplePage choice={styleChoice} compact />
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </dl>

            {answeredCount === 0 ? (
              <div
                role="status"
                className="mt-5 rounded-xl border border-(color:--accent-unclear-border) bg-(--accent-unclear-bg) p-3.5 text-xs font-medium text-(color:--accent-unclear-ink)"
              >
                You skipped every question so far. Please click{" "}
                <strong>Edit</strong> on at least one question above to share an
                answer before generating a reply code.
              </div>
            ) : null}

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Button variant="outline" onClick={handleBack}>
                <ArrowLeft aria-hidden="true" size={14} />
                <span>Back</span>
              </Button>
              <Button
                variant="primary"
                disabled={answeredCount === 0}
                onClick={handleConfirmReply}
              >
                Confirm and get reply code
              </Button>
            </div>

            {replyCode && replyPayload ? (
              <div className="mt-6 space-y-3 rounded-2xl border border-(color:--accent-confirmed-border) bg-(--bg-surface-muted) p-4">
                <div className="flex items-center gap-2 text-sm font-semibold text-(color:--accent-confirmed-ink)">
                  <CheckCircle2 aria-hidden="true" size={16} />
                  <span>Your reply is ready to send back</span>
                </div>
                <TextArea
                  label="Reply code (copy and paste this to your developer)"
                  readOnly
                  value={replyCode}
                  rows={3}
                  onFocus={(e) => e.currentTarget.select()}
                />
                <div className="flex flex-wrap gap-2">
                  <CopyButton
                    text={replyCode}
                    label="Copy reply code"
                    onCopyAttempt={() => {
                      setReplyCodeCopyAttempted(true);
                      setBackCopyPrompt(false);
                    }}
                  />
                  <Button
                    variant="outline"
                    onClick={() =>
                      triggerDownload(
                        `briefready-${replyPayload.id}.briefready.json`,
                        serializeReplyFile(replyPayload),
                        "application/json",
                      )
                    }
                  >
                    <Download aria-hidden="true" size={14} />
                    <span>Download reply file</span>
                  </Button>
                </div>
                {onReturnToImportReply ? (
                  <div className="flex justify-center">
                    <Button variant="primary" onClick={handleBackToImportReply}>
                      <ArrowLeft aria-hidden="true" size={14} />
                      <span>Back to import reply</span>
                    </Button>
                  </div>
                ) : null}
                {backCopyPrompt ? (
                  <p
                    role="alert"
                    className="text-center text-sm font-medium text-(color:--accent-unclear-ink)"
                  >
                    Copy the reply code first to return to the client
                    clarification link and import it.
                  </p>
                ) : null}
                <p className="text-xs text-(color:--ink-secondary)">
                  Send this back to your developer using the same chat or email
                  you already use. Nothing has been sent yet.
                </p>
              </div>
            ) : null}
          </Card>
        )}

        <p className="mt-6 flex items-center gap-2 text-xs text-(color:--ink-muted)">
          <Lock aria-hidden="true" size={13} />
          <span>
            This page works in your browser. Your answers stay here until you
            send them. Nothing has been sent yet.
          </span>
        </p>
        <p className="mt-2 text-xs text-(color:--ink-muted)">
          These are project questions only. Never type a password, card number
          or bank detail here. Only answer a link from someone you know.
        </p>
      </main>
    </div>
  );
}
