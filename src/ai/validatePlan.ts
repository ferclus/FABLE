import type { NavigationPlan, PageElement } from "./types";

export function validateNavigationPlan(
  plan: NavigationPlan,
  observedElements: PageElement[]
): NavigationPlan {
  const availableIds = new Set(
    observedElements
      .filter((element) => element && typeof element.id === "string")
      .map((element) => element.id)
  );
  const seen = new Set<string>();
  const candidateSteps = Array.isArray(plan?.steps) ? plan.steps : [];
  const safeSteps = candidateSteps.filter((step) => {
    if (!step || typeof step.targetId !== "string" ||
      typeof step.instruction !== "string" || typeof step.reason !== "string") {
      return false;
    }
    if (!availableIds.has(step.targetId) || seen.has(step.targetId)) return false;
    seen.add(step.targetId);
    return true;
  }).slice(0, 5).map((step) => ({
    targetId: step.targetId,
    instruction: step.instruction.slice(0, 180),
    reason: step.reason.slice(0, 240)
  }));

  return {
    goal: String(plan?.goal || "").slice(0, 240),
    explanation: String(plan?.explanation || "").slice(0, 500),
    steps: safeSteps
  };
}
