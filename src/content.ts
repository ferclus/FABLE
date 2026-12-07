(() => {
  const pageWindow = window as Window & { __fableScannerInstalled?: boolean };
  if (pageWindow.__fableScannerInstalled) return;
  pageWindow.__fableScannerInstalled = true;

  type ScannedElement = {
    id: string;
    tagName: string;
    role: string | null;
    name: string;
    href: string | null;
  };

  const ID_ATTR = "data-fable-id";
  const STYLE_ID = "fable-highlight-style";

  function getName(element: HTMLElement): string {
    const aria = element.getAttribute("aria-label");
    const title = element.getAttribute("title");
    const text = (element.innerText || element.textContent || "").trim();
    return (aria || title || text).replace(/\s+/g, " ").slice(0, 120);
  }

  function safeDestination(element: HTMLElement): string | null {
    if (!(element instanceof HTMLAnchorElement)) return null;
    try {
      const url = new URL(element.href);
      if (url.protocol !== "http:" && url.protocol !== "https:") return null;
      // Query strings and fragments can contain private tokens or identifiers.
      return `${url.origin}${url.pathname}`.slice(0, 240);
    } catch {
      return null;
    }
  }

  function scanPage(): ScannedElement[] {
    const candidates = Array.from(
      document.querySelectorAll<HTMLElement>(
        'a[href], button, [role="button"], [role="link"], [role="menuitem"], input[type="button"], input[type="submit"]'
      )
    );

    const scanId = Date.now().toString(36);
    return candidates
      .filter((element) => {
        const rect = element.getBoundingClientRect();
        const style = window.getComputedStyle(element);
        return rect.width > 0 && rect.height > 0 &&
          style.visibility !== "hidden" && style.display !== "none" &&
          style.opacity !== "0" && !element.hasAttribute("disabled") &&
          !element.closest('[aria-hidden="true"], [inert]');
      })
      .slice(0, 150)
      .map((element, index) => {
        const id = `fable-${scanId}-${index + 1}`;
        element.setAttribute(ID_ATTR, id);
        return {
          id,
          tagName: element.tagName.toLowerCase(),
          role: element.getAttribute("role"),
          name: getName(element),
          href: safeDestination(element)
        };
      })
      .filter((item) => item.name.length > 0);
  }

  function highlightTarget(id: string): boolean {
    const element = Array.from(document.querySelectorAll<HTMLElement>(`[${ID_ATTR}]`))
      .find((candidate) => candidate.getAttribute(ID_ATTR) === id);
    if (!element) return false;

    if (!document.getElementById(STYLE_ID)) {
      const style = document.createElement("style");
      style.id = STYLE_ID;
      style.textContent = `
        [${ID_ATTR}].fable-highlight {
          outline: 3px solid #a855f7 !important;
          outline-offset: 5px !important;
          border-radius: 5px !important;
          box-shadow: 0 0 0 8px rgba(168,85,247,.16) !important;
          position: relative;
          z-index: 2147483645 !important;
          scroll-margin: 100px;
        }
      `;
      document.documentElement.appendChild(style);
    }

    document.querySelectorAll(".fable-highlight").forEach((node) => {
      node.classList.remove("fable-highlight");
    });
    element.classList.add("fable-highlight");
    element.scrollIntoView({ behavior: "smooth", block: "center", inline: "nearest" });
    return true;
  }

  function clearHighlight(): void {
    document.querySelectorAll(".fable-highlight").forEach((node) => {
      node.classList.remove("fable-highlight");
    });
  }

  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (message?.type === "FABLE_SCAN_PAGE") {
      sendResponse({ ok: true, elements: scanPage(), title: document.title });
      return false;
    }

    if (message?.type === "FABLE_HIGHLIGHT_TARGET") {
      sendResponse({ ok: highlightTarget(String(message.id || "")) });
      return false;
    }

    if (message?.type === "FABLE_CLEAR_HIGHLIGHT") {
      clearHighlight();
      sendResponse({ ok: true });
      return false;
    }

    return false;
  });
})();
