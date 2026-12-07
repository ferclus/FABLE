import type { AIProvider } from "./types";
import { SemanticProvider } from "./providers/SemanticProvider";

let activeProvider: AIProvider = new SemanticProvider();

export function getAIProvider(): AIProvider {
  return activeProvider;
}

/** Provider switching is explicit; there is no automatic paid fallback. */
export function setAIProvider(provider: AIProvider): void {
  activeProvider = provider;
}