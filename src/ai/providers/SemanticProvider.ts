import { pipeline } from "@huggingface/transformers";
import type { AIProvider, NavigationPlan, PageElement } from "../types";
import { LocalProvider } from "./LocalProvider";

const MODEL_ID = "Xenova/paraphrase-multilingual-MiniLM-L12-v2";
const BATCH_SIZE = 12;

type EmbeddingOutput = { tolist(): number[][] };
type EmbeddingPipeline = (
  texts: string[],
  options: { pooling: "mean"; normalize: true }
) => Promise<EmbeddingOutput>;
let extractorPromise: Promise<EmbeddingPipeline> | null = null;

function getExtractor(): Promise<EmbeddingPipeline> {
  if (!extractorPromise) {
    const created = pipeline("feature-extraction", MODEL_ID, {
      dtype: "q8"
    }) as unknown as Promise<EmbeddingPipeline>;
    extractorPromise = created.catch((error) => {
      extractorPromise = null;
      throw error;
    });
  }
  return extractorPromise;
}

async function embed(texts: string[]): Promise<number[][]> {
  const extractor = await getExtractor();
  const output = await extractor(texts, {
    pooling: "mean",
    normalize: true
  });
  const vectors = output.tolist() as number[][];
  if (!Array.isArray(vectors) || vectors.length !== texts.length) {
    throw new Error("The local model returned an unexpected embedding shape.");
  }
  return vectors;
}

function similarity(a: number[], b: number[]): number {
  let score = 0;
  const length = Math.min(a.length, b.length);
  for (let i = 0; i < length; i += 1) score += a[i] * b[i];
  return score;
}

function describeElement(element: PageElement): string {
  return [
    `Navigation element: ${element.name}`,
    element.role ? `Role: ${element.role}` : "",
    `Type: ${element.tagName}`,
    element.href ? `Destination: ${element.href}` : ""
  ].filter(Boolean).join(". ");
}

/**
 * Runs a multilingual sentence-embedding model locally in the extension.
 * Page text and user requests are never sent to an inference API.
 */
export class SemanticProvider implements AIProvider {
  readonly name = "FABLE Semantic AI (local)";
  private readonly fallback = new LocalProvider();

  async createNavigationPlan(
    goal: string,
    elements: PageElement[]
  ): Promise<NavigationPlan> {
    if (!elements.length) {
      return {
        goal,
        explanation: "There are no page controls to compare.",
        steps: []
      };
    }

    try {
      const [queryVector] = await embed([`User goal: ${goal}`]);
      const ranked: Array<{ element: PageElement; score: number }> = [];

      for (let start = 0; start < elements.length; start += BATCH_SIZE) {
        const batch = elements.slice(start, start + BATCH_SIZE);
        const vectors = await embed(batch.map(describeElement));
        batch.forEach((element, index) => {
          ranked.push({ element, score: similarity(queryVector, vectors[index]) });
        });
      }

      ranked.sort((a, b) => b.score - a.score);
      const best = ranked[0];
      // Conservative floor: avoid presenting unrelated controls as confident matches.
      const selected = best && best.score >= 0.20
        ? ranked.filter((item) => item.score >= Math.max(0.20, best.score - 0.12)).slice(0, 3)
        : [];

      return {
        goal,
        explanation: selected.length
          ? `Matched page controls by multilingual semantic similarity (best score: ${best.score.toFixed(2)}). Inference ran locally; no page data was sent to an AI server.`
          : "The local model did not find a sufficiently relevant control. Try describing the destination differently.",
        steps: selected.map(({ element, score }) => ({
          targetId: element.id,
          instruction: `Check “${element.name}”.`,
          reason: `Semantically related to your request (similarity ${score.toFixed(2)}).`
        }))
      };
    } catch (error) {
      const fallbackPlan = await this.fallback.createNavigationPlan(goal, elements);
      const detail = error instanceof Error ? error.message : "unknown model error";
      return {
        ...fallbackPlan,
        explanation: `The local AI model could not start (${detail}). Keyword fallback was used instead. ${fallbackPlan.explanation}`
      };
    }
  }
}
