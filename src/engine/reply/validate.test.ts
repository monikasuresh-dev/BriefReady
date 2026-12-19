import { describe, expect, it } from "vitest";
import { analyze } from "../analyze";
import { lockVersion } from "../scope/lock";
import { compareToVersion } from "../scope/diff";
import { mergeReply } from "./merge";
import { clarificationFor } from "./validate";

describe("reply clarification", () => {
  it("rejects unrelated words and accepts real answers", () => {
    for (const bad of [
      "purple banana elephant",
      "asdfgh",
      "not sure",
      "random words here",
    ]) {
      expect(clarificationFor("budget", bad), bad).not.toBeNull();
    }
    for (const good of [
      "₹50,000",
      "500k",
      "5 lakh",
      "around 40000",
      "It is flexible",
    ]) {
      expect(clarificationFor("budget", good), good).toBeNull();
    }
  });

  it("keeps an unclear reply open but accepts any custom answer", () => {
    const result = analyze(
      "I need a website for my bakery with a contact form.",
    );
    const merged = mergeReply(
      result,
      {
        id: "b1",
        h: "h",
        a: { q1: "purple banana", "custom-1": "purple banana" },
      },
      { original: result.input },
      [
        { id: "q1", topic: "budget", t: "text" },
        { id: "custom-1", topic: "scope", t: "text", x: "Favourite colour?" },
      ],
    );
    const bySource = (id: string) =>
      merged.result.findings.find((f) => f.source === `reply:b1:${id}`);
    expect(bySource("q1")?.label).toBe("Unclear");
    expect(bySource("custom-1")?.label).toBe("Confirmed");
    expect(merged.unclearTopics).toEqual(["budget"]);
  });
});

describe("scope guard budget shorthand", () => {
  const base = lockVersion(
    analyze("I need a website for my bakery with a contact form."),
    {},
    {
      id: "v1",
      lockedAt: "2026-01-01T00:00:00Z",
    },
  );

  it.each(["500k", "make it 500k", "increase the budget to 500k"])(
    'raises "%s"',
    (text) => {
      expect(
        compareToVersion(base, text, 1).items.some(
          (i) => i.subject === "budget",
        ),
      ).toBe(true);
    },
  );

  it.each(["We expect 500k users", "The video must be 4k"])(
    'ignores "%s"',
    (text) => {
      expect(
        compareToVersion(base, text, 1).items.some(
          (i) => i.subject === "budget",
        ),
      ).toBe(false);
    },
  );
});
