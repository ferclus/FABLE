export type PageElement = {
  id: string;
  tagName: string;
  role?: string | null;
  name: string;
  href?: string | null;
};

export type NavigationStep = {
  targetId: string;
  instruction: string;
  reason: string;
};

export type NavigationPlan = {
  goal: string;
  steps: NavigationStep[];
  explanation: string;
};

export interface AIProvider {
  readonly name: string;
  createNavigationPlan(
    goal: string,
    elements: PageElement[]
  ): Promise<NavigationPlan>;
}

export type AIProviderStatus =
  | { available: true; provider: string }
  | { available: false; provider: string; reason: string };