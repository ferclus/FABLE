import { describe, expect, it } from "vitest";
import { validateNavigationPlan } from "./validatePlan";
import type { NavigationPlan, PageElement } from "./types";

const observed: PageElement[] = [
  { id: "page-1", tagName: "a", name: "My orders", href: "/orders" },
  { id: "page-2", tagName: "button", name: "Help", href: null }
];

function plan(steps: NavigationPlan["steps"]): NavigationPlan {
  return { goal: "find orders", explanation: "Possible matches", steps };
}

describe("validateNavigationPlan", () => {
  it("keeps only targets present in the latest scan", () => {
    const result = validateNavigationPlan(plan([
      { targetId: "page-1", instruction: "Open orders", reason: "Label match" },
      { targetId: "not-on-page", instruction: "Unknown", reason: "Not scanned" }
    ]), observed);

    expect(result.steps.map((step) => step.targetId)).toEqual(["page-1"]);
  });

  it("removes duplicate targets", () => {
    const result = validateNavigationPlan(plan([
      { targetId: "page-1", instruction: "First", reason: "First" },
      { targetId: "page-1", instruction: "Duplicate", reason: "Duplicate" }
    ]), observed);

    expect(result.steps).toHaveLength(1);
  });

  it("caps results and truncates untrusted text", () => {
    const longText = "x".repeat(500);
    const result = validateNavigationPlan({
      goal: longText,
      explanation: longText,
      steps: Array.from({ length: 7 }, (_, index) => ({
        targetId: index % 2 === 0 ? "page-1" : "page-2",
        instruction: longText,
        reason: longText
      }))
    }, observed);

    expect(result.goal).toHaveLength(240);
    expect(result.explanation).toHaveLength(500);
    expect(result.steps).toHaveLength(2);
    expect(result.steps[0].instruction).toHaveLength(180);
    expect(result.steps[0].reason).toHaveLength(240);
  });

  it("handles a missing or malformed step list safely", () => {
    const malformed = { goal: "test", explanation: "test", steps: null } as unknown as NavigationPlan;
    expect(validateNavigationPlan(malformed, observed).steps).toEqual([]);
  });
});
