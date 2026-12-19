import datesData from '../../rules/dates.json';
import { tokenize } from '../normalize';
import { compilePattern, findAll } from '../rules';
import type { Finding, Span } from '../types';
import { asArray, asRecord, asString, makeFinding, overlapsAny, segmentContaining } from './common';
import type { MatchContext, Matcher } from './types';

const ROOT = asRecord(datesData, 'dates.json');
const MONTHS = asString(ROOT.months, 'dates.json months');
const MIN_YEAR = Number(ROOT.minPlausibleYear ?? 2026);
const MAX_YEAR = Number(ROOT.maxPlausibleYear ?? 2036);

const MONTH_INDEX: Readonly<Record<string, number>> = {
  january: 1, jan: 1, february: 2, feb: 2, march: 3, mar: 3, april: 4, apr: 4,
  may: 5, june: 6, jun: 6, july: 7, jul: 7, august: 8, aug: 8,
  september: 9, sep: 9, sept: 9, october: 10, oct: 10, november: 11, nov: 11, december: 12, dec: 12,
};

function withMonths(pattern: string): string {
  return pattern.replace(/MONTHS/g, MONTHS);
}

function joinedPattern(key: string, transform: (pattern: string) => string = (p) => p): RegExp {
  const patterns = asArray(ROOT[key], `dates.json ${key}`).map((p) => transform(asString(p, `${key} entry`)));
  return compilePattern(`(?<![\\p{L}\\p{N}])(?:${patterns.map((p) => `(?:${p})`).join('|')})(?![\\p{L}\\p{N}])`, key);
}

const RELATIVE_EARLY_MONTH = compilePattern(
  `(?<![\\p{L}\\p{N}])(?:(?:early|mid|late)[\\s-]+(?:${MONTHS})(?:\\s+\\d{4})?|(?:end|start|beginning)\\s+of\\s+(?:${MONTHS})(?:\\s+\\d{4})?)(?![\\p{L}\\p{N}])`,
  'relativeMonthQualifier',
);
const ABSOLUTE = joinedPattern('absolutePatterns', withMonths);
const DURATION_RANGE = joinedPattern('durationRangePatterns');
const DURATION = joinedPattern('durationPatterns');
const RELATIVE = joinedPattern('relativePatterns', withMonths);

const CUE_WORDS = asArray(ROOT.cueWords, 'dates.json cueWords').map((w) => asString(w, 'cueWord'));
const CUE_PATTERN = compilePattern(
  `\\b(?:${CUE_WORDS.map((w) => w.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&').replace(/\s+/g, '\\s+')).join('|')})\\b`,
  'cueWords',
);

const REASONS = asRecord(ROOT.reasons, 'dates.json reasons');
const REASON_RELATIVE = asString(REASONS.relative, 'reasons.relative');
const REASON_DURATION_RANGE = asString(REASONS.durationRange, 'reasons.durationRange');
const REASON_NO_ROLE = asString(REASONS.noRole, 'reasons.noRole');
const REASON_DEADLINE = asString(REASONS.deadline, 'reasons.deadline');
const REASON_INVALID_CALENDAR = asString(REASONS.invalidCalendar, 'reasons.invalidCalendar');
const REASON_IMPLAUSIBLE_YEAR = asString(REASONS.implausibleYear, 'reasons.implausibleYear');
const QUESTION = asString(ROOT.question, 'dates.json question');

const CUE_BEFORE_TOKENS = 6;
const CUE_AFTER_TOKENS = 4;
// Only a few words either side are ever read, so never tokenise a whole (possibly huge) segment per match.
const CUE_WINDOW_CHARS = 240;

function isValidDayMonth(day: number, month: number, year?: number): boolean {
  if (month < 1 || month > 12 || day < 1) return false;
  const leap = year === undefined ? true : (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
  const maxDays = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  return day <= (maxDays[month - 1] ?? 31);
}

function checkCalendarAndYear(raw: string): 'ok' | 'invalid-calendar' | 'implausible-year' {
  const s = raw.trim();
  const iso = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(s);
  if (iso) {
    const y = Number(iso[1]);
    const m = Number(iso[2]);
    const d = Number(iso[3]);
    if (!isValidDayMonth(d, m, y)) return 'invalid-calendar';
    if (y < MIN_YEAR || y > MAX_YEAR) return 'implausible-year';
    return 'ok';
  }
  const slash = /^(\d{1,2})\/(\d{1,2})\/(\d{2,4})$/.exec(s);
  if (slash) {
    const d = Number(slash[1]);
    const m = Number(slash[2]);
    const rawY = Number(slash[3]);
    const y = (slash[3]?.length ?? 4) === 2 ? 2000 + rawY : rawY;
    if (!isValidDayMonth(d, m, y)) return 'invalid-calendar';
    if (y < MIN_YEAR || y > MAX_YEAR) return 'implausible-year';
    return 'ok';
  }
  const dmy = /^(\d{1,2})(?:st|nd|rd|th)?\s+(?:of\s+)?([A-Za-z]+)(?:,?\s+(\d{4}))?$/i.exec(s);
  if (dmy?.[2]) {
    const d = Number(dmy[1]);
    const m = MONTH_INDEX[dmy[2].toLowerCase()] ?? 0;
    const y = dmy[3] ? Number(dmy[3]) : undefined;
    if (!isValidDayMonth(d, m, y)) return 'invalid-calendar';
    if (y !== undefined && (y < MIN_YEAR || y > MAX_YEAR)) return 'implausible-year';
    return 'ok';
  }
  const mdy = /^([A-Za-z]+)\.?\s+(\d{1,2})(?:st|nd|rd|th)?(?:,?\s+(\d{4}))?$/i.exec(s);
  if (mdy?.[1]) {
    const m = MONTH_INDEX[mdy[1].toLowerCase()] ?? 0;
    const d = Number(mdy[2]);
    const y = mdy[3] ? Number(mdy[3]) : undefined;
    if (!isValidDayMonth(d, m, y)) return 'invalid-calendar';
    if (y !== undefined && (y < MIN_YEAR || y > MAX_YEAR)) return 'implausible-year';
    return 'ok';
  }
  return 'ok';
}

function hasCueNear(folded: string, span: Span, segStart: number, segEnd: number): boolean {
  const windowStart = Math.max(segStart, span.start - CUE_WINDOW_CHARS);
  const beforeTokens = tokenize(folded.slice(windowStart, span.start));
  const fromOffset =
    beforeTokens.length > CUE_BEFORE_TOKENS
      ? windowStart + (beforeTokens[beforeTokens.length - CUE_BEFORE_TOKENS]?.start ?? 0)
      : windowStart;
  CUE_PATTERN.lastIndex = 0;
  if (CUE_PATTERN.test(folded.slice(fromOffset, span.start))) return true;

  const windowEnd = Math.min(segEnd, span.end + CUE_WINDOW_CHARS);
  const afterTokens = tokenize(folded.slice(span.end, windowEnd));
  const toOffset =
    afterTokens.length > CUE_AFTER_TOKENS
      ? span.end + (afterTokens[CUE_AFTER_TOKENS - 1]?.end ?? 0)
      : windowEnd;
  CUE_PATTERN.lastIndex = 0;
  return CUE_PATTERN.test(folded.slice(span.end, toOffset));
}

// Ignore chat-log timestamps such as "[13/12/2026, 10:42 AM] Client:" or "13/12/2026, 10:42 - Name:".
function isChatTimestamp(folded: string, span: Span): boolean {
  const before = folded.slice(Math.max(0, span.start - 2), span.start);
  const after = folded.slice(span.end, Math.min(folded.length, span.end + 18));
  const looksBracketOrLineStart = span.start === 0 || before.endsWith('[') || before.endsWith('\n');
  return looksBracketOrLineStart && /^,\s*\d{1,2}:\d{2}(?:\s*(?:am|pm))?(?:\]|\s*-)/i.test(after);
}

export const dates: Matcher = ({ text, folded, segments, prior }: MatchContext): Finding[] => {
  const findings: Finding[] = [];
  const reserved: Span[] = prior.filter((f) => f.polarity === 'exclude' && f.start >= 0);
  const claimed: Span[] = [...reserved];

  // 1. Qualified month phrases ("early January", "end of March") must be claimed as Unclear before absolute month patterns
  for (const span of findAll(RELATIVE_EARLY_MONTH, folded)) {
    claimed.push(span);
    const quote = text.slice(span.start, span.end);
    findings.push(
      makeFinding({
        ruleId: 'date:relative',
        label: 'Unclear',
        category: 'date',
        topic: 'deadline',
        priority: 'Blocking',
        reason: REASON_RELATIVE,
        question: QUESTION,
        start: span.start,
        end: span.end,
        quote,
      }),
    );
  }

  // 2. Absolute dates (checked for calendar validity, plausible year, and deadline role cues)
  for (const span of findAll(ABSOLUTE, folded)) {
    if (overlapsAny(span.start, span.end, claimed)) continue;
    if (isChatTimestamp(folded, span)) {
      claimed.push(span);
      continue;
    }
    claimed.push(span);
    const quote = text.slice(span.start, span.end);
    const validity = checkCalendarAndYear(quote);
    if (validity !== 'ok') {
      findings.push(
        makeFinding({
          ruleId: `date:absolute:${validity}`,
          label: 'Unclear',
          category: 'date',
          topic: 'deadline',
          priority: 'Blocking',
          reason: validity === 'invalid-calendar' ? REASON_INVALID_CALENDAR : REASON_IMPLAUSIBLE_YEAR,
          question: QUESTION,
          start: span.start,
          end: span.end,
          quote,
        }),
      );
      continue;
    }

    const seg = segmentContaining(span, segments);
    const cue = hasCueNear(folded, span, seg ? seg.start : 0, seg ? seg.end : folded.length);
    findings.push(
      makeFinding({
        ruleId: cue ? 'date:absolute:deadline' : 'date:absolute:unclear-role',
        label: cue ? 'Confirmed' : 'Unclear',
        category: 'date',
        topic: 'deadline',
        priority: 'Blocking',
        reason: cue ? REASON_DEADLINE : REASON_NO_ROLE,
        question: QUESTION,
        value: cue ? quote : undefined,
        start: span.start,
        end: span.end,
        quote,
      }),
    );
  }

  // 3. Duration ranges ("2 to 3 weeks", "4-6 weeks") -> Unclear (must run before exact durations!)
  for (const span of findAll(DURATION_RANGE, folded)) {
    if (overlapsAny(span.start, span.end, claimed)) continue;
    claimed.push(span);
    const quote = text.slice(span.start, span.end);
    findings.push(
      makeFinding({
        ruleId: 'date:duration:range',
        label: 'Unclear',
        category: 'date',
        topic: 'deadline',
        priority: 'Blocking',
        reason: REASON_DURATION_RANGE,
        question: QUESTION,
        start: span.start,
        end: span.end,
        quote,
      }),
    );
  }

  // 4. Exact durations ("within 2 weeks", "in 10 days")
  for (const span of findAll(DURATION, folded)) {
    if (overlapsAny(span.start, span.end, claimed)) continue;
    claimed.push(span);
    const quote = text.slice(span.start, span.end);
    findings.push(
      makeFinding({
        ruleId: 'date:duration',
        label: 'Confirmed',
        category: 'date',
        topic: 'deadline',
        priority: 'Blocking',
        reason: REASON_DEADLINE,
        question: QUESTION,
        value: quote,
        start: span.start,
        end: span.end,
        quote,
      }),
    );
  }

  // 5. Relative & broad timeframes ("next week", "Q2 2027", "this summer")
  for (const span of findAll(RELATIVE, folded)) {
    if (overlapsAny(span.start, span.end, claimed)) continue;
    claimed.push(span);
    const quote = text.slice(span.start, span.end);
    findings.push(
      makeFinding({
        ruleId: 'date:relative',
        label: 'Unclear',
        category: 'date',
        topic: 'deadline',
        priority: 'Blocking',
        reason: REASON_RELATIVE,
        question: QUESTION,
        start: span.start,
        end: span.end,
        quote,
      }),
    );
  }

  return findings;
};
