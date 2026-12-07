import type { PageElement } from "../ai/types";

export type ImportedPage = {
  title: string;
  elements: PageElement[];
  content: PageElement[];
  source: string;
};

function safeHttpUrl(value: string, baseUrl: string): string | null {
  try {
    const url = new URL(value, baseUrl);
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    url.username = "";
    url.password = "";
    url.search = "";
    url.hash = "";
    return url.href.slice(0, 300);
  } catch {
    return null;
  }
}

function cleanText(value: string): string {
  return value.replace(/\s+/g, " ").replace(/https?:\/\/\S+/gi, "").trim().slice(0, 360);
}

function makeContentBlocks(values: string[]): PageElement[] {
  const seen = new Set<string>();
  const blocks: PageElement[] = [];
  for (const raw of values) {
    const name = cleanText(raw);
    const key = name.toLocaleLowerCase();
    if (name.length < 3 || seen.has(key) || /^cookie|^accept all|^privacy policy/i.test(name)) continue;
    seen.add(key);
    blocks.push({
      id: `content-${blocks.length}`,
      tagName: "text",
      role: "content",
      name,
      href: null
    });
    if (blocks.length >= 500) break;
  }
  return blocks;
}

/** Parses copied page content as inert text. Never executes imported markup or fetches a URL. */
export function importPageContent(html: string, plain: string, baseUrl: string): ImportedPage | null {
  const elements: PageElement[] = [];
  let content: PageElement[] = [];
  let title = "Contenu importé";

  if (html) {
    const doc = new DOMParser().parseFromString(html, "text/html");
    title = doc.title || title;
    doc.querySelectorAll("script,style,noscript,svg,iframe,form").forEach((node) => node.remove());
    doc.querySelectorAll("a[href],button,[role='button'],[role='link']").forEach((node, index) => {
      if (elements.length >= 150) return;
      const element = node as HTMLElement;
      const name = cleanText(element.getAttribute("aria-label") || element.getAttribute("title") || element.textContent || "");
      if (!name) return;
      const href = element.tagName.toLowerCase() === "a"
        ? safeHttpUrl(element.getAttribute("href") || "", baseUrl)
        : null;
      elements.push({ id: `paste-link-${index}`, tagName: element.tagName.toLowerCase(), role: element.getAttribute("role") || "link", name, href });
    });

    const textBlocks: string[] = [];
    doc.querySelectorAll("h1,h2,h3,h4,h5,h6,p,li,tr,[role='heading'],[role='listitem'],[role='row'],article,blockquote").forEach((node) => {
      const text = cleanText(node.textContent || "");
      if (text) textBlocks.push(text);
    });
    // Modern sites often render playlist rows with nested divs instead of semantic list items.
    doc.querySelectorAll("div").forEach((node) => {
      const hasNestedBlock = Boolean(node.querySelector("div,p,li,article,section"));
      const text = cleanText(node.textContent || "");
      if (!hasNestedBlock && text.length >= 3 && text.length <= 240) textBlocks.push(text);
    });
    if (!textBlocks.length) {
      const bodyText = (doc.body.textContent || "").split(/[\n\r]+/).map(cleanText).filter(Boolean);
      textBlocks.push(...bodyText);
    }
    content = makeContentBlocks(textBlocks);
  }

  if (!content.length && plain) {
    const lines = plain.split(/\r?\n/).map((value) => value.trim()).filter(Boolean);
    const textLines: string[] = [];
    for (const [index, line] of lines.entries()) {
      const match = line.match(/(https?:\/\/[^\s<>]+)/i);
      if (match) {
        const href = safeHttpUrl(match[1].replace(/[),.;]+$/, ""), baseUrl);
        if (href && elements.length < 150) {
          const label = cleanText(line.replace(match[1], "").replace(/[|•–-]/g, " ")) || new URL(href).hostname;
          elements.push({ id: `paste-link-${index}`, tagName: "a", role: "link", name: label, href });
        }
      } else {
        textLines.push(line);
      }
    }
    content = makeContentBlocks(textLines);
    if (!elements.length && !content.length) return null;
    return { title: elements.length ? "Liens collés" : "Texte collé", elements, content, source: "Presse-papiers" };
  }

  if (!elements.length && !content.length) return null;
  return { title, elements, content, source: "Contenu de page copié" };
}
