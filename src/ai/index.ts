import type { AIProvider } from "./types";
import { LocalProvider } from "./providers/LocalProvider";

let activeProvider: AIProvider = new LocalProvider();

export function getAIProvider(): AIProvider {
  return activeProvider;
}

/** Provider switching is explicit; there is no automatic paid fallback. */
export function setAIProvider(provider: AIProvider): void {
  activeProvider = provider;
}