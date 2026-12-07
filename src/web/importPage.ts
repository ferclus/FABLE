import type { PageElement } from "../ai/types";

export type ImportedPage = {
  title: string;
  elements: PageElement[];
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

/** Parses copied HTML or labelled URLs as inert text. Never executes imported markup. */
export function importPageContent(html: string, plain: string, baseUrl: string): ImportedPage | null {
  const elements: PageElement[] = [];

  if (html) {
    const doc = new DOMParser().parseFromString(html, "text/html");
    doc.querySelectorAll("a[href],button,[role='button'],[role='link']").forEach((node, index) => {
      if (elements.length >= 150) return;
      const element = node as HTMLElement;
      const name = (element.getAttribute("aria-label") || element.getAttribute("title") || element.textContent || "")
        .replace(/\s+/g, " ").trim().slice(0, 120);
      if (!name) return;
      const href = element.tagName.toLowerCase() === "a"
        ? safeHttpUrl(element.getAttribute("href") || "", baseUrl)
        : null;
      elements.push({ id: `paste-${index}`, tagName: element.tagName.toLowerCase(), role: element.getAttribute("role"), name, href });
    });
    if (elements.length) return { title: doc.title || "Pasted website content", elements, source: "Clipboard HTML" };
  }

  for (const [index, line] of plain.split(/\r?\n/).map((value) => value.trim()).filter(Boolean).entries()) {
    if (elements.length >= 150) break;
    const match = line.match(/(https?:\/\/[^\s<>]+)/i);
    if (!match) continue;
    const href = safeHttpUrl(match[1].replace(/[),.;]+$/, ""), baseUrl);
    if (!href) continue;
    const name = line.replace(match[1], "").replace(/[|•–-]/g, " ").trim() || new URL(href).hostname;
    elements.push({ id: `paste-${index}`, tagName: "a", role: "link", name: name.slice(0, 120), href });
  }
  return elements.length ? { title: "Pasted links", elements, source: "Pasted URLs" } : null;
}