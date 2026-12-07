import type { NavigationPlan, PageElement } from "./types";

export function validateNavigationPlan(
  plan: NavigationPlan,
  observedElements: PageElement[]
): NavigationPlan {
  const availableIds = new Set(observedElements.map((element) => element.id));
  const safeSteps = plan.steps.filter((step) =>
    availableIds.has(step.targetId) &&
    typeof step.instruction === "string" &&
    typeof step.reason === "string"
  );

  return {
    goal: String(plan.goal || "").slice(0, 240),
    explanation: String(plan.explanation || "").slice(0, 500),
    steps: safeSteps.slice(0, 5)
  };
}