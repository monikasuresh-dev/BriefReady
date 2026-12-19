import { parseNumberWord } from "../matchers/common";

export type ValueType =
  "number" | "date" | "boolean" | "enum" | "amount" | "duration";

export type NormalisedValue =
  | { type: "number"; value: number }
  | { type: "boolean"; value: boolean }
  | { type: "enum"; value: string }
  | { type: "duration"; seconds: number }
  | { type: "amount"; currency: string; amount: number }
  | {
      type: "date";
      kind: "absolute";
      day: number;
      month: number;
      year?: number;
    }
  | { type: "date"; kind: "relative"; phrase: string };

export type CompareOutcome =
  "same" | "different" | "relative-vs-absolute" | "incomparable";

const MONTHS: Readonly<Record<string, number>> = {
  january: 1,
  jan: 1,
  february: 2,
  feb: 2,
  march: 3,
  mar: 3,
  april: 4,
  apr: 4,
  may: 5,
  june: 6,
  jun: 6,
  july: 7,
  jul: 7,
  august: 8,
  aug: 8,
  september: 9,
  sep: 9,
  sept: 9,
  october: 10,
  oct: 10,
  november: 11,
  nov: 11,
  december: 12,
  dec: 12,
};

const RELATIVE_TIMEFRAME_RE =
  /\b(?:(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten|couple|few)\s*(?:days?|weeks?|months?|years?|seconds?|secs?|minutes?|mins?|hours?|hrs?)|(?:(?:next|this|by)\s+(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday|week|month|year)|end\s+of\s+(?:day|week|month|year)|today|tomorrow|tonight))\b/iu;

export function hasRelativeTimeframe(text: string): boolean {
  return RELATIVE_TIMEFRAME_RE.test(text);
}

export function parseNumber(raw: string): number | undefined {
  const cleaned = raw.trim().replace(/,/g, "");
  const leading = /^(\d+|[A-Za-z]+)/.exec(cleaned)?.[1];
  if (!leading) return undefined;
  if (leading.toLowerCase() === "single") return 1;
  return parseNumberWord(leading);
}

export function parseDateLike(
  raw: string,
): Extract<NormalisedValue, { type: "date" }> | undefined {
  const s = raw.trim();
  if (!s) return undefined;

  const iso = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(s);
  if (iso) {
    return {
      type: "date",
      kind: "absolute",
      year: Number(iso[1]),
      month: Number(iso[2]),
      day: Number(iso[3]),
    };
  }
  const slash = /^(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?$/.exec(s);
  if (slash) {
    const y = slash[3]
      ? slash[3].length === 2
        ? 2000 + Number(slash[3])
        : Number(slash[3])
      : undefined;
    return {
      type: "date",
      kind: "absolute",
      day: Number(slash[1]),
      month: Number(slash[2]),
      year: y,
    };
  }
  const dmy =
    /^(\d{1,2})(?:st|nd|rd|th)?\s+(?:of\s+)?([A-Za-z]+)(?:\s+(\d{4}))?$/i.exec(
      s,
    );
  if (dmy?.[2]) {
    const m = MONTHS[dmy[2].toLowerCase()];
    if (m)
      return {
        type: "date",
        kind: "absolute",
        day: Number(dmy[1]),
        month: m,
        year: dmy[3] ? Number(dmy[3]) : undefined,
      };
  }
  const mdy =
    /^([A-Za-z]+)\s+(\d{1,2})(?:st|nd|rd|th)?(?:,?\s+(\d{4}))?$/i.exec(s);
  if (mdy?.[1]) {
    const m = MONTHS[mdy[1].toLowerCase()];
    if (m)
      return {
        type: "date",
        kind: "absolute",
        day: Number(mdy[2]),
        month: m,
        year: mdy[3] ? Number(mdy[3]) : undefined,
      };
  }
  return { type: "date", kind: "relative", phrase: s.toLowerCase() };
}

export function parseDuration(
  raw: string,
): Extract<NormalisedValue, { type: "duration" }> | undefined {
  const m =
    /(\d+)\s*(?:-\s*)?(seconds?|secs?|s|minutes?|mins?|m|hours?|hrs?|h)\b/i.exec(
      raw,
    );
  if (!m?.[2]) return undefined;
  const n = Number(m[1]);
  const u = m[2].toLowerCase();
  const mult = u.startsWith("h") ? 3600 : u.startsWith("m") ? 60 : 1;
  return { type: "duration", seconds: n * mult };
}

export function parseAmount(
  raw: string,
): Extract<NormalisedValue, { type: "amount" }> | undefined {
  const s = raw.trim();
  const numMatch =
    /(\d+(?:,\d{3})*(?:\.\d+)?)\s*(k|\blakhs?\b|\blacs?\b|\bcrores?\b)?/i.exec(
      s,
    );
  if (!numMatch?.[1]) return undefined;
  let amount = Number(numMatch[1].replace(/,/g, ""));
  const suffix = numMatch[2]?.toLowerCase();
  if (suffix === "k") amount *= 1_000;
  else if (suffix?.startsWith("lakh") || suffix?.startsWith("lac"))
    amount *= 100_000;
  else if (suffix?.startsWith("crore")) amount *= 10_000_000;
  const lower = s.toLowerCase();
  let currency = "UNKNOWN";
  if (s.includes("$") || lower.includes("usd") || lower.includes("dollar"))
    currency = "USD";
  else if (
    s.includes("₹") ||
    lower.includes("inr") ||
    lower.includes("rs") ||
    lower.includes("rupee") ||
    suffix?.startsWith("lakh") ||
    suffix?.startsWith("lac") ||
    suffix?.startsWith("crore")
  ) {
    currency = "INR";
  } else if (s.includes("€") || lower.includes("eur")) currency = "EUR";
  else if (s.includes("£") || lower.includes("gbp")) currency = "GBP";
  return { type: "amount", currency, amount };
}

export function compareValues(
  a: NormalisedValue,
  b: NormalisedValue,
): CompareOutcome {
  if (a.type !== b.type) return "incomparable";
  switch (a.type) {
    case "number":
      return a.value === (b as typeof a).value ? "same" : "different";
    case "boolean":
      return a.value === (b as typeof a).value ? "same" : "different";
    case "enum":
      return a.value === (b as typeof a).value ? "same" : "different";
    case "duration":
      return a.seconds === (b as typeof a).seconds ? "same" : "different";
    case "amount": {
      const other = b as typeof a;
      // A bare "500k" names no currency, so compare the figure alone.
      const unstated = a.currency === "UNKNOWN" || other.currency === "UNKNOWN";
      if (!unstated && a.currency !== other.currency) return "incomparable";
      return a.amount === other.amount ? "same" : "different";
    }
    case "date": {
      const other = b as typeof a;
      if (a.kind === "relative" && other.kind === "relative")
        return "incomparable";
      if (a.kind !== other.kind) return "relative-vs-absolute";
      if (a.kind === "absolute" && other.kind === "absolute") {
        const sameDayMonth = a.day === other.day && a.month === other.month;
        const yearMatches =
          a.year === undefined ||
          other.year === undefined ||
          a.year === other.year;
        return sameDayMonth && yearMatches ? "same" : "different";
      }
      return "incomparable";
    }
    default: {
      const _exhaustive: never = a;
      return _exhaustive;
    }
  }
}
