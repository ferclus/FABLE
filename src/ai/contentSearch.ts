import type { PageElement } from "./types";

const STOP_WORDS = new Set([
  "ou","où","est","sont","le","la","les","un","une","des","du","de","dans","sur","pour","avec","moi","je","tu","mon","ma","mes","ton","ta","tes","the","a","an","is","are","where","what","how","find","show","me","my","please","can","you","do","i","want","chercher","trouver","trouve","voir","afficher","mot","motif"
]);

function normalize(value: string): string {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

function tokens(value: string): string[] {
  return normalize(value).split(/\s+/).filter((word) => word.length > 1 && !STOP_WORDS.has(word));
}

/** Finds literal evidence in imported page text, without relying on a fixed list of intents. */
export function findPageContent(goal: string, content: PageElement[]): PageElement[] {
  if (!content.length) return [];
  const query = normalize(goal);
  const terms = tokens(goal);
  if (!terms.length) return [];
  const ranked = content.map((block) => {
    const text = normalize(block.name);
    const matched = terms.filter((term) => text.includes(term));
    const phraseBonus = query.length > 2 && text.includes(query) ? 5 : 0;
    return { block, score: matched.length * 3 + phraseBonus };
  }).filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score);
  if (!ranked.length) return [];
  const maxScore = ranked[0].score;
  return ranked.filter((entry) => entry.score >= Math.max(3, maxScore - 2))
    .slice(0, 8)
    .map(({ block }) => block);
}
