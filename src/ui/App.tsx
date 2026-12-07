import { useState } from "react";
import type { FormEvent } from "react";

type PageElement = {
  id: string;
  tagName: string;
  role: string | null;
  name: string;
  href: string | null;
};

export default function App() {
  const [request, setRequest] = useState("");
  const [matches, setMatches] = useState<PageElement[]>([]);
  const [message, setMessage] = useState("Describe what you want to find on this page.");
  const [busy, setBusy] = useState(false);

  async function findOnPage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!request.trim() || busy) return;
    setBusy(true);
    setMatches([]);
    setMessage("Looking at the current page…");

    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (!tab.id || !tab.url || !/^https?:/.test(tab.url)) {
        setMessage("Open a regular website first, then try again.");
        return;
      }

      const result = await chrome.tabs.sendMessage(tab.id, { type: "FABLE_SCAN_PAGE" });
      const elements = (result?.elements || []) as PageElement[];
      if (!elements.length) {
        setMessage("I couldn't find any visible links or buttons on this page.");
        return;
      }

      const terms = request.toLowerCase().match(/[a-zà-ÿ]+/g) || [];
      const scored = elements.map((element) => {
        const label = element.name.toLowerCase();
        const href = (element.href || "").toLowerCase();
        const score = terms.reduce((total, term) => {
          if (term.length < 3) return total;
          return total + (label.includes(term) ? 3 : 0) + (href.includes(term) ? 1 : 0);
        }, 0);
        return { element, score };
      }).filter((item) => item.score > 0)
        .sort((a, b) => b.score - a.score)
        .slice(0, 5)
        .map((item) => item.element);

      setMatches(scored);
      setMessage(scored.length
        ? "I found a few possible places. Choose one to highlight it."
        : "I scanned the page but couldn't identify a clear match. Try different words.");
    } catch {
      setMessage("FABLE couldn't reach this page. Reload the page after enabling the extension, then try again.");
    } finally {
      setBusy(false);
    }
  }

  async function highlight(id: string) {
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (!tab.id) return;
      const result = await chrome.tabs.sendMessage(tab.id, {
        type: "FABLE_HIGHLIGHT_TARGET",
        id
      });
      setMessage(result?.ok ? "Target highlighted on the page. You're in control of the next step." : "That element is no longer available. Scan the page again.");
    } catch {
      setMessage("Couldn't highlight that element. Try reloading the page.");
    }
  }

  return (
    <main className="shell">
      <header className="topbar">
        <div className="brand-mark">F</div>
        <div>
          <h1>FABLE</h1>
          <p>Your web, understood.</p>
        </div>
        <span className="status">PREVIEW</span>
      </header>

      <section className="welcome">
        <span className="eyebrow">YOUR WEB ASSISTANT</span>
        <h2>What would you like to do?</h2>
        <p>Tell FABLE what you're looking for. We'll inspect this page and help you find it.</p>
      </section>

      <form className="composer" onSubmit={findOnPage}>
        <label htmlFor="request">YOUR REQUEST</label>
        <textarea
          id="request"
          value={request}
          onChange={(event) => setRequest(event.target.value)}
          placeholder="I want to find my orders…"
          rows={3}
        />
        <button className="submit" type="submit" disabled={!request.trim() || busy}>
          {busy ? "Scanning…" : "Find on this page"} <span>→</span>
        </button>
        <p className="note">FABLE only inspects visible links and buttons in this preview.</p>
      </form>

      <section className="results" aria-live="polite">
        <span className="eyebrow">FABLE GUIDE</span>
        <p className="message">{message}</p>
        {matches.map((item) => (
          <button className="match" key={item.id} onClick={() => highlight(item.id)}>
            <span><strong>{item.name}</strong><small>{item.tagName}{item.href ? " · link" : ""}</small></span>
            <span className="match-arrow">Highlight ↗</span>
          </button>
        ))}
      </section>
    </main>
  );
}