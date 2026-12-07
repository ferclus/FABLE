export type PageElement = {
  id: string;
  tagName: string;
  role?: string;
  accessibleName?: string;
  text?: string;
  href?: string;
};

export type NavigationStep = {
  targetId: string;
  instruction: string;
  reason: string;
};

export type NavigationPlan = {
  goal: string;
  steps: NavigationStep[];
};

export interface AIProvider {
  readonly name: string;
  createNavigationPlan(
    goal: string,
    elements: PageElement[]
  ): Promise<NavigationPlan>;
}