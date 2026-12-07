import { useState } from "react";
import type { FormEvent } from "react";
import { getAIProvider } from "../ai";
import { validateNavigationPlan } from "../ai/validatePlan";

type PageElement = {
  id: string;
  tagName: string;
  role: string | null;
  name: string;
  href: string | null;
};

const EXAMPLE_REQUESTS = [
  "Where can I find my orders?",
  "I want to change my account details",
  "Help me find the customer support page"
];

export default function App() {
  const [request, setRequest] = useState("");
  const [matches, setMatches] = useState<PageElement[]>([]);
  const [message, setMessage] = useState("Tell FABLE what you're trying to find. It will look only at this page.");
  const [busy, setBusy] = useState(false);
  const [pageTitle, setPageTitle] = useState("");
  const [scannedCount, setScannedCount] = useState(0);
  const [providerName, setProviderName] = useState("Local AI");

  async function findOnPage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const goal = request.trim();
    if (!goal || busy) return;

    setBusy(true);
    setMatches([]);
    setMessage("Reading visible links and buttons…");
    setPageTitle("");
    setScannedCount(0);

    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (!tab.id || !tab.url || !/^https?:/.test(tab.url)) {
        setMessage("Open a regular website in this tab, then try again.");
        return;
      }

      await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        files: ["content.js"]
      });
      const result = await chrome.tabs.sendMessage(tab.id, { type: "FABLE_SCAN_PAGE" });
      const elements = (result?.elements || []) as PageElement[];
      setPageTitle(String(result?.title || new URL(tab.url).hostname));
      setScannedCount(elements.length);

      if (!elements.length) {
        setMessage("I couldn't find any visible, labelled links or buttons on this page.");
        return;
      }

      setMessage("Comparing the page with your request…");
      const provider = getAIProvider();
      setProviderName(provider.name);
      const plan = await provider.createNavigationPlan(goal, elements);
      const safePlan = validateNavigationPlan(plan, elements);
      const byId = new Map(elements.map((element) => [element.id, element]));
      const suggestions = safePlan.steps
        .map((step) => byId.get(step.targetId))
        .filter((element): element is PageElement => Boolean(element));

      setMatches(suggestions);
      setMessage(suggestions.length
        ? safePlan.explanation
        : safePlan.explanation || "No suitable destination found. Try another description.");
    } catch {
      setMessage("FABLE couldn't inspect this tab. Reload the website and try again. Some protected browser pages cannot be scanned.");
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
      setMessage(result?.ok
        ? "Found it. The matching element is highlighted on the page. You choose what happens next."
        : "That element has changed or disappeared. Scan the page again.");
    } catch {
      setMessage("Couldn't highlight that element. Reload the page and scan again.");
    }
  }

  async function clearHighlight() {
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (tab?.id) {
        await chrome.tabs.sendMessage(tab.id, { type: "FABLE_CLEAR_HIGHLIGHT" });
        setMessage("Highlight cleared.");
      }
    } catch {
      setMessage("The highlight could not be cleared on this page.");
    }
  }

  return (
    <main className="shell">
      <header className="topbar">
        <div className="brand-mark" aria-hidden="true">F</div>
        <div className="brand-copy">
          <h1>FABLE</h1>
          <p>Your web, understood.</p>
        </div>
        <span className="status"><i /> BETA</span>
      </header>

      <section className="welcome">
        <span className="eyebrow">YOUR WEB ASSISTANT</span>
        <h2>Let's find<br /><span>your way.</span></h2>
        <p>Describe what you're looking for. FABLE will inspect this page and guide you to the right place.</p>
      </section>

      <section className="examples" aria-label="Example requests">
        <div className="section-label">TRY ASKING</div>
        {EXAMPLE_REQUESTS.map((example) => (
          <button className="example" key={example} type="button" onClick={() => setRequest(example)}>
            <span>{example}</span><b aria-hidden="true">↗</b>
          </button>
        ))}
      </section>

      <form className="composer" onSubmit={findOnPage}>
        <label htmlFor="request">WHAT DO YOU NEED?</label>
        <textarea
          id="request"
          value={request}
          onChange={(event) => setRequest(event.target.value.slice(0, 300))}
          placeholder="e.g. I want to see my recent orders…"
          rows={3}
          maxLength={300}
          disabled={busy}
        />
        <div className="composer-footer">
          <span>{request.length}/300</span>
          <button className="submit" type="submit" disabled={!request.trim() || busy}>
            {busy ? "Working…" : "Find it"} <span aria-hidden="true">→</span>
          </button>
        </div>
        <p className="privacy"><span aria-hidden="true">✦</span> Scans only when you ask. No automatic clicks.</p>
      </form>

      <section className="results" aria-live="polite">
        <div className="results-heading">
          <span className="section-label">FABLE GUIDE</span>
          {scannedCount > 0 && <span className="scan-count">{scannedCount} elements checked</span>}
        </div>
        {pageTitle && <p className="page-context">ON {pageTitle}</p>}
        <p className="message">{message}</p>
        {matches.map((item, index) => (
          <button className="match" key={item.id} onClick={() => highlight(item.id)} type="button">
            <span className="match-index">0{index + 1}</span>
            <span className="match-copy"><strong>{item.name}</strong><small>{item.tagName}{item.href ? " · link" : " · button"}</small></span>
            <span className="match-arrow">Highlight ↗</span>
          </button>
        ))}
        {matches.length > 0 && <button className="clear-highlight" type="button" onClick={clearHighlight}>Clear page highlight</button>}
        <p className="provider-note">{providerName} · Runs locally in your browser</p>
      </section>

      <footer className="footer">
        <span>FABLE PREVIEW · v1.0</span>
        <span>You stay in control.</span>
      </footer>
    </main>
  );
}
