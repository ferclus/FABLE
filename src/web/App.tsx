import { useMemo, useState } from "react";
import type { ClipboardEvent, FormEvent } from "react";
import { SemanticProvider } from "../ai/providers/SemanticProvider";
import { validateNavigationPlan } from "../ai/validatePlan";
import type { PageElement } from "../ai/types";

import { importPageContent, type ImportedPage } from "./importPage";

const provider = new SemanticProvider();
const DEMO_ELEMENTS: PageElement[] = [
  { id: "demo-orders", tagName: "a", role: "link", name: "My orders", href: "https://mono.example/account/orders" },
  { id: "demo-account", tagName: "a", role: "link", name: "My account", href: "https://mono.example/account" },
  { id: "demo-support", tagName: "a", role: "link", name: "Customer support", href: "https://mono.example/help" },
  { id: "demo-shipping", tagName: "a", role: "link", name: "Delivery and returns", href: "https://mono.example/delivery" },
  { id: "demo-cart", tagName: "a", role: "link", name: "Shopping bag", href: "https://mono.example/cart" },
  { id: "demo-search", tagName: "button", role: "button", name: "Search products", href: null }
];

export default function App() {
  const [page, setPage] = useState<ImportedPage | null>(null);
  const [pasteText, setPasteText] = useState("");
  const [goal, setGoal] = useState("");
  const [message, setMessage] = useState("Import the page content or try the interactive demo to get started.");
  const [busy, setBusy] = useState(false);
  const [matches, setMatches] = useState<PageElement[]>([]);
  const [modelStatus, setModelStatus] = useState("Free preview · No paid API");

  const usableCount = useMemo(() => page?.elements.length ?? 0, [page]);

  function loadDemo() {
    setPage({ title: "MONO Market · Demo", elements: DEMO_ELEMENTS, source: "Built-in demo" });
    setMatches([]);
    setMessage("Demo loaded. Ask FABLE to find something, such as your recent orders or customer support.");
    setPasteText("");
  }

  function handlePaste(event: ClipboardEvent<HTMLTextAreaElement>) {
    const imported = importPageContent(event.clipboardData.getData("text/html"), event.clipboardData.getData("text/plain"), window.location.href);
    if (imported) {
      setPage(imported);
      setMatches([]);
      setMessage(`Imported ${imported.elements.length} labelled items from ${imported.source}. Now tell FABLE what you want to find.`);
      setPasteText(event.clipboardData.getData("text/plain").slice(0, 12000));
    }
  }

  function importManual(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const imported = importPageContent("", pasteText, window.location.href);
    if (!imported) {
      setMessage("I couldn't find any URLs. Paste links with their labels, one per line, or copy a section of a page that includes links.");
      return;
    }
    setPage(imported);
    setMatches([]);
    setMessage(`Imported ${imported.elements.length} links. Describe what you are looking for.`);
  }

  async function findDestination(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!page || !goal.trim() || busy) return;
    setBusy(true);
    setMatches([]);
    setMessage("Comparing your request with the imported page items. The first run may download the local language model…");
    try {
      const plan = await provider.createNavigationPlan(goal.trim(), page.elements);
      const safePlan = validateNavigationPlan(plan, page.elements);
      const byId = new Map(page.elements.map((item) => [item.id, item]));
      const found = safePlan.steps.map((step) => byId.get(step.targetId)).filter((item): item is PageElement => Boolean(item));
      setMatches(found);
      setMessage(found.length ? safePlan.explanation : safePlan.explanation || "No strong match found. Try another description.");
      setModelStatus(safePlan.explanation.includes("Keyword fallback was used") ? "Local keyword fallback used" : "Local semantic model used");
    } catch {
      setMessage("The local AI could not run in this browser. Check WebAssembly support and your connection for the first model download.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="web-shell">
      <header className="web-topbar">
        <a className="web-brand" href="#" aria-label="FABLE home"><span>F</span> FABLE</a>
        <span className="web-version">WEB PREVIEW · 2.0</span>
      </header>

      <section className="web-hero">
        <div className="web-eyebrow">YOUR WEB, UNDERSTOOD</div>
        <h1>Find your way<br /><span>through any site.</span></h1>
        <p>Tell FABLE what you need. Import the page's visible links, and its local AI will help you find the right destination.</p>
        <div className="web-pills"><span>✦ Local AI</span><span>◈ No account</span><span>↗ You stay in control</span></div>
      </section>

      <section className="web-workspace">
        <div className="web-panel import-panel">
          <div className="panel-heading"><span className="panel-number">01</span><div><h2>Bring in a page</h2><p>FABLE can only analyse content you provide.</p></div></div>
          <button className="demo-button" type="button" onClick={loadDemo}>Try the MONO Market demo <span>↗</span></button>
          <form onSubmit={importManual}>
            <label htmlFor="page-content">PASTE PAGE LINKS OR COPIED CONTENT</label>
            <textarea id="page-content" value={pasteText} onChange={(event) => setPasteText(event.target.value.slice(0, 12000))} onPaste={handlePaste} placeholder={"Copy links or a section of a webpage, then paste here.\nExample:\nMy orders | https://example.com/orders\nHelp centre | https://example.com/help"} rows={7} />
            <button className="secondary-button" type="submit" disabled={!pasteText.trim()}>Import content <span>→</span></button>
          </form>
          <div className="privacy-hint"><span>✦</span> Imported content stays in this browser tab. Nothing is uploaded to FABLE servers.</div>
        </div>

        <div className="web-panel guide-panel">
          <div className="panel-heading"><span className="panel-number">02</span><div><h2>Tell FABLE what you need</h2><p>Use your own words. No exact menu names needed.</p></div></div>
          <div className={page ? "page-loaded" : "page-empty"}>
            <span className="page-dot" />
            {page ? <><strong>{page.title}</strong><small>{usableCount} items · {page.source}</small></> : <><strong>No page imported yet</strong><small>Load the demo or paste page content.</small></>}
          </div>
          <form onSubmit={findDestination}>
            <label htmlFor="web-goal">YOUR REQUEST</label>
            <textarea id="web-goal" value={goal} onChange={(event) => setGoal(event.target.value.slice(0, 300))} placeholder="e.g. I want to check where my last order is…" rows={3} disabled={!page || busy} />
            <button className="primary-button" type="submit" disabled={!page || !goal.trim() || busy}>{busy ? "Thinking…" : "Find my destination"} <span>→</span></button>
          </form>
          <div className="web-results" aria-live="polite">
            <div className="result-label">FABLE GUIDE</div>
            <p>{message}</p>
            {matches.map((item, index) => <div className="web-match" key={item.id}>
              <span className="match-count">0{index + 1}</span>
              <div className="match-details"><strong>{item.name}</strong><small>{item.tagName}{item.href ? " · destination found" : " · page control"}</small></div>
              {item.href ? <a href={item.href} target="_blank" rel="noreferrer">Open ↗</a> : <span className="manual-tag">On page</span>}
            </div>)}
          </div>
        </div>
      </section>

      <section className="how-section">
        <div><span className="web-eyebrow">A DIFFERENT KIND OF WEB ASSISTANT</span><h2>Simple by design.<br />Private by default.</h2></div>
        <div className="how-grid">
          <article><span>01</span><h3>You choose the page</h3><p>FABLE never watches your tabs. You decide what content to import.</p></article>
          <article><span>02</span><h3>AI runs locally</h3><p>A multilingual model compares your request with the page items in your browser.</p></article>
          <article><span>03</span><h3>You make the move</h3><p>FABLE suggests destinations. It never clicks, submits or buys anything for you.</p></article>
        </div>
      </section>

      <footer className="web-footer"><span>FABLE © 2026</span><span>{modelStatus}</span><span>Version 2.0</span></footer>
    </main>
  );
}