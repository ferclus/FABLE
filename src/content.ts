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
    return (aria || title || text).replace(/\\s+/g, " ").slice(0, 120);
  }

  function scanPage(): ScannedElement[] {
    const candidates = Array.from(
      document.querySelectorAll<HTMLElement>(
        'a[href], button, [role="button"], input[type="button"], input[type="submit"]'
      )
    );

    return candidates
      .filter((element) => {
        const rect = element.getBoundingClientRect();
        const style = window.getComputedStyle(element);
        return rect.width > 0 && rect.height > 0 &&
          style.visibility !== "hidden" && style.display !== "none";
      })
      .slice(0, 150)
      .map((element, index) => {
        const id = element.getAttribute(ID_ATTR) || `fable-${index + 1}`;
        element.setAttribute(ID_ATTR, id);
        return {
          id,
          tagName: element.tagName.toLowerCase(),
          role: element.getAttribute("role"),
          name: getName(element),
          href: element instanceof HTMLAnchorElement ? element.href : null
        };
      })
      .filter((item) => item.name.length > 0);
  }

  function highlightTarget(id: string): boolean {
    const element = document.querySelector<HTMLElement>(
      `[${ID_ATTR}="${CSS.escape(id)}"]`
    );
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
      document.querySelectorAll(".fable-highlight").forEach((node) => {
        node.classList.remove("fable-highlight");
      });
      sendResponse({ ok: true });
      return false;
    }

    return false;
  });
})();