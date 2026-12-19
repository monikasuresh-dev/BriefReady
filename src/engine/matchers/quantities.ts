import quantitiesData from "../../rules/quantities.json";
import { tokenize } from "../normalize";
import { compilePattern, findAll } from "../rules";
import type { Finding, Span } from "../types";
import {
  asArray,
  asRecord,
  asString,
  makeFinding,
  overlapsAny,
  parseNumberWord,
  segmentContaining,
} from "./common";
import type { MatchContext, Matcher } from "./types";

const ROOT = asRecord(quantitiesData, "quantities.json");
const NUMBER_WORD = asString(ROOT.numberWord, "quantities.json numberWord");
const NUMBER = `(?:\\d+(?:,\\d{3})*|${NUMBER_WORD}|single)`;

interface Subject {
  id: string;
  topic: string;
  unit: string;
  reason: string;
  question: string;
  exact: RegExp;
  range: RegExp;
  approx: RegExp;
}

function loadSubjects(): Subject[] {
  return asArray(ROOT.subjects, "quantities.json subjects").map((raw) => {
    const item = asRecord(raw, "quantities.json subject");
    const id = asString(item.id, "subject.id");
    const noun = asString(item.nounPattern, `${id}.nounPattern`);
    return {
      id,
      topic: asString(item.topic, `${id}.topic`),
      unit: asString(item.unit, `${id}.unit`),
      reason: asString(item.reason, `${id}.reason`),
      question: asString(item.question, `${id}.question`),
      exact: compilePattern(`\\b${NUMBER}[\\s-]?(?:${noun})\\b`, `${id} exact`),
      range: compilePattern(
        `\\b${NUMBER}\\s*(?:to|-|or)\\s*${NUMBER}\\s*(?:${noun})\\b`,
        `${id} range`,
      ),
      approx: compilePattern(
        `\\b(?:about|around|approximately|approx\\.?|roughly|at least|at most|up to)\\s+${NUMBER}\\s*(?:${noun})\\b`,
        `${id} approx`,
      ),
    };
  });
}

const SUBJECTS = loadSubjects();
const RANGE = asRecord(ROOT.range, "quantities.json range");
const RANGE_REASON = asString(RANGE.reason, "range.reason");
const RANGE_QUESTION = asString(RANGE.question, "range.question");

const PAGE_LIST = asRecord(ROOT.pageList, "quantities.json pageList");
const PAGE_NAMES = asArray(PAGE_LIST.names, "pageList.names")
  .map((n) => asString(n, "pageName"))
  .join("|");
const PAGE_OPEN_TAIL = asString(PAGE_LIST.openEndTail, "pageList.openEndTail");
const PAGE_ITEM = `(?:${PAGE_NAMES})`;
const PAGE_SEP = `(?:\\s*,\\s*(?:and\\s+|&\\s+)?|\\s*\\/\\s*|\\s+(?:and|&)\\s+)`;
const PAGE_LIST_PATTERN = compilePattern(
  `\\b${PAGE_ITEM}(?:${PAGE_SEP}${PAGE_ITEM})+(?:${PAGE_OPEN_TAIL})?\\b`,
  "pageList",
);
const PAGE_OPEN_TAIL_RE = compilePattern(`${PAGE_OPEN_TAIL}$`, "pageOpenTail");
const PAGE_CONFIRMED_REASON = asString(
  PAGE_LIST.confirmedReason,
  "pageList.confirmedReason",
);
const PAGE_UNCLEAR_REASON = asString(
  PAGE_LIST.unclearReason,
  "pageList.unclearReason",
);
const PAGE_LIST_QUESTION = asString(PAGE_LIST.question, "pageList.question");

const BUDGET_RANGE = asRecord(ROOT.budgetRange, "quantities.json budgetRange");
const BUDGET_RANGE_PATTERN = compilePattern(
  asString(BUDGET_RANGE.pattern, "budgetRange.pattern"),
  "budgetRange",
);
const BUDGET_RANGE_REASON = asString(BUDGET_RANGE.reason, "budgetRange.reason");
const BUDGET_RANGE_QUESTION = asString(
  BUDGET_RANGE.question,
  "budgetRange.question",
);

const BUDGET = asRecord(ROOT.budget, "quantities.json budget");
const BUDGET_PATTERN = compilePattern(
  asString(BUDGET.currencyPattern, "budget.currencyPattern"),
  "budget",
);
const BUDGET_REASON = asString(BUDGET.reason, "budget.reason");
const BUDGET_UNCLEAR_ROLE_REASON = asString(
  BUDGET.unclearRoleReason,
  "budget.unclearRoleReason",
);
const BUDGET_QUESTION = asString(BUDGET.question, "budget.question");
const BUDGET_CUE_WORDS = asArray(BUDGET.cueWords, "budget.cueWords").map((w) =>
  asString(w, "budgetCueWord"),
);
const BUDGET_CUE_PATTERN = compilePattern(
  `\\b(?:${BUDGET_CUE_WORDS.map((w) => w.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&").replace(/\s+/g, "\\s+")).join("|")})\\b`,
  "budgetCueWords",
);

const RECURRING_OR_UNIT_SUFFIX =
  /^\s*(?:\/\s*(?:mo|month|yr|year|wk|week|day|hr|hour|user|seat|item|unit|page|word|gb|tb)\b|per\s+(?:month|year|week|day|hour|user|seat|item|unit|order|click|view|visitor|ticket|person)\b|a\s+(?:month|year|week|day)\b|each\b|off\b|%)/iu;
const NON_BUDGET_PRICE_PREFIX =
  /(?:save|discount|coupon|promo|shipping\s+over|orders?\s+over|free\s+delivery\s+over|starts?\s+at|starting\s+(?:at|from)|from\s+only|only|just|was|on\s+sale\s+for|mrp|msrp|retail|ticket|tickets|subscription|membership|plan|tier|starter|pro|enterprise|basic|free|plus)\s*[:\-–—]?\s*$/iu;

function isNonBudgetPrice(folded: string, span: Span): boolean {
  const after = folded.slice(span.end, Math.min(folded.length, span.end + 28));
  if (RECURRING_OR_UNIT_SUFFIX.test(after)) return true;
  const before = folded.slice(Math.max(0, span.start - 32), span.start);
  return NON_BUDGET_PRICE_PREFIX.test(before);
}

// Only a few words either side are ever read, so never tokenise a whole (possibly huge) segment per match.
const CUE_WINDOW_CHARS = 240;
// A message that is "just an amount" is short; a long segment can never be one.
const AMOUNT_ONLY_MAX_SEGMENT_CHARS = 200;

function hasBudgetCueNear(
  folded: string,
  span: Span,
  segStart: number,
  segEnd: number,
): boolean {
  const insideSpan = folded.slice(span.start, span.end);
  BUDGET_CUE_PATTERN.lastIndex = 0;
  if (BUDGET_CUE_PATTERN.test(insideSpan)) return true;

  const beforeTokens = tokenize(folded.slice(Math.max(segStart, span.start - CUE_WINDOW_CHARS), span.start));
  const beforeWindow = beforeTokens
    .slice(-6)
    .map((t) => t.text)
    .join(" ");
  BUDGET_CUE_PATTERN.lastIndex = 0;
  if (BUDGET_CUE_PATTERN.test(beforeWindow)) return true;

  const afterTokens = tokenize(folded.slice(span.end, Math.min(segEnd, span.end + CUE_WINDOW_CHARS)));
  const afterWindow = afterTokens
    .slice(0, 4)
    .map((t) => t.text)
    .join(" ");
  BUDGET_CUE_PATTERN.lastIndex = 0;
  return BUDGET_CUE_PATTERN.test(afterWindow);
}

const VAGUE_BUDGET = asRecord(ROOT.vagueBudget, "quantities.json vagueBudget");
const VAGUE_BUDGET_TERMS = asArray(VAGUE_BUDGET.terms, "vagueBudget.terms").map(
  (t) => asString(t, "term"),
);
const VAGUE_BUDGET_PATTERN = compilePattern(
  `\\b(?:${VAGUE_BUDGET_TERMS.map((t) => t.replace(/\s+/g, "\\s+")).join("|")})\\b`,
  "vagueBudget",
);
const VAGUE_BUDGET_REASON = asString(VAGUE_BUDGET.reason, "vagueBudget.reason");
const VAGUE_BUDGET_QUESTION = asString(
  VAGUE_BUDGET.question,
  "vagueBudget.question",
);

// Shorthand amounts with no currency: "500k", "5 lakh", "1.5 crore".
const SHORT_AMOUNT = /\b\d[\d,]{0,14}(?:\.\d{1,9})?\s?(?:k|lakhs?|lacs?|crores?)\b/giu;
const COUNTED_NOUN =
  /^\s*\+?\s*(?:active\s+|monthly\s+|daily\s+)?(?:users?|followers?|visitors?|views?|visits?|subscribers?|downloads?|installs?|people|customers?|members?|records?|rows?|words?|orders?|products?|items?|skus?|hits?|requests?|impressions?|video|resolution|uhd|footage|display|screens?|quality)\b/iu;
const AMOUNT_ONLY_FILLER =
  /\b(?:make|it|its|is|now|to|the|a|of|at|be|can|we|will|should|let|lets|please|ok|okay|actually|instead|increase|increased|raise|raised|reduce|reduced|change|changed|update|updated|new|go|with|for|that|this)\b|[^\p{L}\p{N}]+/giu;

const SUPERSEDED_PREFIX = /(?:instead\s+of|rather\s+than)\s*$/iu;

function isSuperseded(folded: string, start: number): boolean {
  const windowStart = Math.max(0, start - 24);
  return SUPERSEDED_PREFIX.test(folded.slice(windowStart, start));
}

function leadingNumberWord(folded: string, start: number): string {
  const match = /^\s*([\d,]+|[A-Za-z]+)/.exec(folded.slice(start));
  return match?.[1] ?? "";
}

function formatValue(
  folded: string,
  start: number,
  unit: string,
): string | undefined {
  const word = leadingNumberWord(folded, start);
  const n = parseNumberWord(word.toLowerCase() === "single" ? "one" : word);
  if (n === undefined) return undefined;
  return `${n} ${unit}${n === 1 ? "" : "s"}`;
}

export const quantities: Matcher = ({
  text,
  folded,
  segments,
  prior,
}: MatchContext): Finding[] => {
  const findings: Finding[] = [];
  const reserved: Span[] = prior.filter(
    (f) => f.polarity === "exclude" && f.start >= 0,
  );
  const claimed: Span[] = [...reserved];

  for (const subject of SUBJECTS) {
    for (const span of findAll(subject.range, folded)) {
      if (overlapsAny(span.start, span.end, claimed)) continue;
      claimed.push(span);
      findings.push(
        makeFinding({
          ruleId: `quantity:${subject.id}:range`,
          label: "Unclear",
          category: "constraint",
          topic: subject.topic,
          priority: "Important",
          reason: RANGE_REASON,
          question: RANGE_QUESTION,
          start: span.start,
          end: span.end,
          quote: text.slice(span.start, span.end),
        }),
      );
    }
    for (const span of findAll(subject.approx, folded)) {
      if (overlapsAny(span.start, span.end, claimed)) continue;
      claimed.push(span);
      findings.push(
        makeFinding({
          ruleId: `quantity:${subject.id}:approx`,
          label: "Unclear",
          category: "constraint",
          topic: subject.topic,
          priority: "Important",
          reason: RANGE_REASON,
          question: RANGE_QUESTION,
          start: span.start,
          end: span.end,
          quote: text.slice(span.start, span.end),
        }),
      );
    }
    for (const span of findAll(subject.exact, folded)) {
      if (
        overlapsAny(span.start, span.end, claimed) ||
        isSuperseded(folded, span.start)
      )
        continue;
      claimed.push(span);
      findings.push(
        makeFinding({
          ruleId: `quantity:${subject.id}:exact`,
          label: "Confirmed",
          category: "constraint",
          topic: subject.topic,
          priority: "Important",
          reason: subject.reason,
          question: subject.question,
          value: formatValue(folded, span.start, subject.unit),
          start: span.start,
          end: span.end,
          quote: text.slice(span.start, span.end),
        }),
      );
    }
  }

  // Named page lists (e.g. "Home, About, Services and Contact") when no numeric page count already settled pages
  const hasNumericPages = findings.some((f) => f.topic === "pages");
  if (!hasNumericPages) {
    for (const span of findAll(PAGE_LIST_PATTERN, folded)) {
      if (overlapsAny(span.start, span.end, claimed)) continue;
      claimed.push(span);
      const quote = text.slice(span.start, span.end);
      PAGE_OPEN_TAIL_RE.lastIndex = 0;
      const isOpenEnded = PAGE_OPEN_TAIL_RE.test(
        folded.slice(span.start, span.end),
      );
      findings.push(
        makeFinding({
          ruleId: isOpenEnded
            ? "quantity:pages:open-list"
            : "quantity:pages:named-list",
          label: isOpenEnded ? "Unclear" : "Confirmed",
          category: "constraint",
          topic: "pages",
          priority: "Blocking",
          reason: isOpenEnded ? PAGE_UNCLEAR_REASON : PAGE_CONFIRMED_REASON,
          question: PAGE_LIST_QUESTION,
          value: isOpenEnded ? undefined : quote,
          start: span.start,
          end: span.end,
          quote,
        }),
      );
    }
  }

  // Budget ranges & rough estimates ("$1,000 - $2,000", "around $1,500") -> Unclear (before exact budget)
  const rangeCandidates: { span: Span; cued: boolean }[] = [];
  for (const span of findAll(BUDGET_RANGE_PATTERN, folded)) {
    if (overlapsAny(span.start, span.end, claimed)) continue;
    if (isNonBudgetPrice(folded, span)) {
      claimed.push(span);
      continue;
    }
    const seg = segmentContaining(span, segments);
    const cued = hasBudgetCueNear(
      folded,
      span,
      seg ? seg.start : 0,
      seg ? seg.end : folded.length,
    );
    rangeCandidates.push({ span, cued });
    claimed.push(span);
  }

  const exactCandidates: { span: Span; cued: boolean }[] = [];
  for (const span of findAll(BUDGET_PATTERN, folded)) {
    if (
      overlapsAny(span.start, span.end, claimed) ||
      isSuperseded(folded, span.start)
    )
      continue;
    if (isNonBudgetPrice(folded, span)) {
      claimed.push(span);
      continue;
    }
    const seg = segmentContaining(span, segments);
    const cued = hasBudgetCueNear(
      folded,
      span,
      seg ? seg.start : 0,
      seg ? seg.end : folded.length,
    );
    exactCandidates.push({ span, cued });
    claimed.push(span);
  }

  SHORT_AMOUNT.lastIndex = 0;
  for (const span of findAll(SHORT_AMOUNT, folded)) {
    if (
      overlapsAny(span.start, span.end, claimed) ||
      isSuperseded(folded, span.start)
    )
      continue;
    if (
      isNonBudgetPrice(folded, span) ||
      COUNTED_NOUN.test(folded.slice(span.end, span.end + 30))
    )
      continue;
    const seg = segmentContaining(span, segments);
    const segStart = seg ? seg.start : 0;
    const segEnd = seg ? seg.end : folded.length;
    const cued = hasBudgetCueNear(folded, span, segStart, segEnd);
    const amountOnly =
      segEnd - segStart <= AMOUNT_ONLY_MAX_SEGMENT_CHARS &&
      `${folded.slice(segStart, span.start)} ${folded.slice(span.end, segEnd)}`.replace(AMOUNT_ONLY_FILLER, "") === "";
    // "2k", "4k" and "8k" are usually video resolutions unless money is mentioned.
    if (
      !cued &&
      (!amountOnly || /^[248]\s?k$/iu.test(folded.slice(span.start, span.end)))
    )
      continue;
    exactCandidates.push({ span, cued });
    claimed.push(span);
  }

  // On webpages with multiple unrelated prices/amounts, only emit amounts explicitly tied to a budget cue.
  // If the entire message has just 1 uncued amount and no cued budgets, flag that single amount as Unclear.
  const totalBudgetCandidates = rangeCandidates.length + exactCandidates.length;
  const hasAnyCuedBudget =
    rangeCandidates.some((c) => c.cued) || exactCandidates.some((c) => c.cued);

  for (const { span, cued } of rangeCandidates) {
    if (!cued && (hasAnyCuedBudget || totalBudgetCandidates > 1)) continue;
    const quote = text.slice(span.start, span.end);
    findings.push(
      makeFinding({
        ruleId: "quantity:budget:range",
        label: "Unclear",
        category: "constraint",
        topic: "budget",
        priority: "Important",
        reason: BUDGET_RANGE_REASON,
        question: BUDGET_RANGE_QUESTION,
        start: span.start,
        end: span.end,
        quote,
      }),
    );
  }

  for (const { span, cued } of exactCandidates) {
    if (!cued && (hasAnyCuedBudget || totalBudgetCandidates > 1)) continue;
    const quote = text.slice(span.start, span.end);
    findings.push(
      makeFinding({
        ruleId: cued ? "quantity:budget:exact" : "quantity:budget:unclear-role",
        label: cued ? "Confirmed" : "Unclear",
        category: "constraint",
        topic: "budget",
        priority: "Important",
        reason: cued ? BUDGET_REASON : BUDGET_UNCLEAR_ROLE_REASON,
        question: BUDGET_QUESTION,
        value: cued ? quote : undefined,
        start: span.start,
        end: span.end,
        quote,
      }),
    );
  }

  const hasNumericBudget = findings.some((f) => f.topic === "budget");
  if (!hasNumericBudget) {
    for (const span of findAll(VAGUE_BUDGET_PATTERN, folded)) {
      if (overlapsAny(span.start, span.end, claimed)) continue;
      claimed.push(span);
      findings.push(
        makeFinding({
          ruleId: "quantity:budget:vague",
          label: "Unclear",
          category: "constraint",
          topic: "budget",
          priority: "Important",
          reason: VAGUE_BUDGET_REASON,
          question: VAGUE_BUDGET_QUESTION,
          start: span.start,
          end: span.end,
          quote: text.slice(span.start, span.end),
        }),
      );
    }
  }

  return findings;
};
