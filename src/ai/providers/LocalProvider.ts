import type { AIProvider, NavigationPlan, PageElement } from "../types";

/**
 * Offline fallback for development.
 * This is keyword matching, not a generative AI model.
 */
export class LocalProvider implements AIProvider {
  readonly name = "Local demo (no AI)";

  async createNavigationPlan(
    goal: string,
    elements: PageElement[]
  ): Promise<NavigationPlan> {
    const terms = goal.toLocaleLowerCase().match(/[a-zà-ÿ0-9]+/g) || [];
    const ranked = elements
      .map((element) => {
        const label = element.name.toLocaleLowerCase();
        const href = (element.href || "").toLocaleLowerCase();
        const score = terms.reduce((total, term) => {
          if (term.length < 3) return total;
          return total + (label.includes(term) ? 3 : 0) +
            (href.includes(term) ? 1 : 0);
        }, 0);
        return { element, score };
      })
      .filter(({ score }) => score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 3);

    return {
      goal,
      explanation: ranked.length
        ? "Suggestions found using local keyword matching. No external AI service was contacted."
        : "No clear match was found using local keyword matching.",
      steps: ranked.map(({ element }) => ({
        targetId: element.id,
        instruction: `Select “${element.name}”.`,
        reason: "Its visible label or link matches part of your request."
      }))
    };
  }
}