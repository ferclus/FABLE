import { useState } from "react";
import type { ClipboardEvent, FormEvent } from "react";
import { matchNavigationIntent } from "../ai/intentMatcher";
import { validateNavigationPlan } from "../ai/validatePlan";
import type { PageElement } from "../ai/types";
import { importPageContent, type ImportedPage } from "./importPage";


const DEMO_ELEMENTS: PageElement[] = [
  { id: "demo-orders", tagName: "a", role: "link", name: "My orders", href: "https://mono.example/account/orders" },
  { id: "demo-account", tagName: "a", role: "link", name: "My account", href: "https://mono.example/account" },
  { id: "demo-support", tagName: "a", role: "link", name: "Customer support", href: "https://mono.example/help" },
  { id: "demo-shipping", tagName: "a", role: "link", name: "Delivery and returns", href: "https://mono.example/delivery" },
  { id: "demo-cart", tagName: "a", role: "link", name: "Shopping bag", href: "https://mono.example/cart" },
  { id: "demo-search", tagName: "button", role: "button", name: "Search products", href: null }
];

const DEMO_PATHS: Record<string, string> = {
  "demo-orders": "MONO Market  ›  Mon compte  ›  Mes commandes",
  "demo-account": "MONO Market  ›  Mon compte",
  "demo-support": "MONO Market  ›  Aide  ›  Service client",
  "demo-shipping": "MONO Market  ›  Livraison et retours",
  "demo-cart": "MONO Market  ›  Panier"
};

const EXAMPLES = [
  "Où sont mes commandes ?",
  "Comment contacter le service client ?",
  "Où est mon panier ?"
];

export default function App() {
  const [page, setPage] = useState<ImportedPage | null>(null);
  const [pasteText, setPasteText] = useState("");
  const [pasteHtml, setPasteHtml] = useState("");
  const [goal, setGoal] = useState("");
  const [message, setMessage] = useState("Charge la démo pour essayer FABLE, ou importe les liens d'un site.");
  const [busy, setBusy] = useState(false);
  const [matches, setMatches] = useState<PageElement[]>([]);
  const [demoPath, setDemoPath] = useState<string | null>(null);
  const [modelStatus, setModelStatus] = useState("IA locale · aucune API payante");

  function loadDemo() {
    setDemoPath(null);
    setPage({ title: "MONO Market · Boutique de démonstration", elements: DEMO_ELEMENTS, source: "Démo interactive" });
    setMatches([]);
    setGoal("Où sont mes commandes ?");
    setMessage("Démo chargée ! FABLE a préparé une question : clique sur « Trouver la réponse » pour voir où se trouvent tes commandes.");
    setModelStatus("Démo locale · prête");
    setPasteText("");
    setPasteHtml("");
  }

  function handlePaste(event: ClipboardEvent<HTMLTextAreaElement>) {
    const html = event.clipboardData.getData("text/html");
    setPasteHtml(html);
    const plain = event.clipboardData.getData("text/plain");
    setPasteText(plain.slice(0, 12000));
    if (html) {
      const imported = importPageContent(html, plain, window.location.href);
      if (imported) {
        setPage(imported);
        setMatches([]);
        setMessage(`${imported.elements.length} liens détectés dans le contenu copié. Tu peux maintenant poser ta question.`);
      }
    }
  }

  function importManual(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const imported = importPageContent(pasteHtml, pasteText, window.location.href);
    if (!imported) {
      setMessage("Je n'ai pas trouvé de liens exploitables. Copie les liens de la page, ou colle des adresses sous la forme « Mes commandes | https://site.fr/commandes ».");
      return;
    }
    setPage(imported);
    setMatches([]);
    setMessage(`C'est importé : ${imported.elements.length} éléments trouvés. Dis-moi ce que tu cherches.`);
  }

  async function findDestination(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!page || !goal.trim() || busy) return;
    setBusy(true);
    setMatches([]);
    setMessage("Je cherche la rubrique qui correspond à ta demande…");
    try {
      const intentResult = matchNavigationIntent(goal.trim(), page.elements);
      if (intentResult) {
        setMatches(intentResult.elements);
        setMessage(intentResult.explanation);
        setModelStatus("Compréhension des demandes · locale");
        return;
      }

      const { SemanticProvider } = await import("../ai/providers/SemanticProvider");
      const provider = new SemanticProvider();
      const plan = await provider.createNavigationPlan(goal.trim(), page.elements);
      const safePlan = validateNavigationPlan(plan, page.elements);
      const byId = new Map(page.elements.map((item) => [item.id, item]));
      const found = safePlan.steps.map((step) => byId.get(step.targetId)).filter((item): item is PageElement => Boolean(item));
      setMatches(found);
      setMessage(found.length
        ? `J'ai repéré ${found.length === 1 ? "une rubrique" : "des rubriques"} qui pourraient correspondre : ${found.map((item) => item.name).join(", ")}. ${safePlan.explanation}`
        : "Je n'ai pas trouvé de destination suffisamment pertinente dans les éléments importés. Essaie de copier davantage de liens ou de reformuler ta demande.");
      setModelStatus(safePlan.explanation.includes("Keyword fallback was used")
        ? "Mode de secours · mots-clés"
        : "Modèle sémantique multilingue · local");
    } catch {
      setMessage("L'IA locale n'a pas pu démarrer. Vérifie la connexion pour le premier téléchargement du modèle, puis réessaie.");
      setModelStatus("IA locale indisponible");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="fable-app">
      <header className="topbar">
        <a className="brand" href="#" aria-label="FABLE accueil">
          <span className="brand-mark">F</span>
          <span className="brand-name">FABLE</span>
        </a>
        <div className="topbar-right"><span className="status-dot" /> VERSION WEB 2.0 <span className="topbar-divider" /> GRATUIT</div>
      </header>

      <section className="hero">
        <div className="hero-copy">
          <div className="eyebrow"><span className="eyebrow-line" /> TON ASSISTANT DE NAVIGATION</div>
          <h1>Le web, sans<br /><span>chercher partout.</span></h1>
          <p>Dis ce que tu veux faire. FABLE repère la bonne rubrique et t'explique où aller.</p>
        </div>
        <div className="hero-orbit" aria-hidden="true">
          <div className="orbit orbit-one" /><div className="orbit orbit-two" />
          <div className="orbit-core"><span>F</span><i>✦</i></div>
          <div className="orbit-tag orbit-tag-top">LOCAL AI</div>
          <div className="orbit-tag orbit-tag-bottom">YOU'RE IN CONTROL</div>
        </div>
      </section>

      <section className="workspace">
        <div className="workspace-heading">
          <div><span className="section-kicker">ESPACE DE TRAVAIL</span><h2>On cherche quoi ?</h2></div>
          <span className="privacy-chip"><span className="status-dot" /> PRIVÉ PAR DÉFAUT</span>
        </div>

        <div className="workspace-grid">
          <section className="panel source-panel">
            <div className="panel-head"><span className="step-index">01</span><div><h3>Choisis une page</h3><p>Commence avec la démo ou importe un site.</p></div></div>
            <button className="demo-card" type="button" onClick={loadDemo}>
              <span className="demo-icon">✦</span>
              <span className="demo-copy"><strong>Essayer la démo</strong><small>Une boutique fictive, prête à explorer</small></span>
              <span className="demo-arrow">↗</span>
            </button>
            <div className="or-divider"><span>OU IMPORTE TON CONTENU</span></div>
            <form onSubmit={importManual}>
              <label htmlFor="page-content">LIENS OU CONTENU COPIÉ</label>
              <textarea id="page-content" value={pasteText} onChange={(event) => { setPasteText(event.target.value.slice(0, 12000)); setPasteHtml(""); }} onPaste={handlePaste} placeholder={"Copie les liens d'une page et colle-les ici.\nExemple :\nMes commandes | https://site.fr/commandes\nAide | https://site.fr/aide"} rows={5} />
              <button className="import-button" type="submit" disabled={!pasteText.trim() && !pasteHtml}>Importer la page <span>→</span></button>
            </form>
            <div className={page ? "page-state is-loaded" : "page-state"}>
              <span className="state-indicator" />
              <span><strong>{page ? page.title : "Aucune page chargée"}</strong><small>{page ? `${page.elements.length} éléments · ${page.source}` : "Ta page reste sous ton contrôle."}</small></span>
            </div>
          </section>

          <section className="panel ask-panel">
            <div className="panel-head"><span className="step-index">02</span><div><h3>Pose ta question</h3><p>Écris naturellement, en français ou en anglais.</p></div></div>
            <form onSubmit={findDestination}>
              <label htmlFor="web-goal">CE QUE TU VEUX FAIRE</label>
              <textarea id="web-goal" className="question-input" value={goal} onChange={(event) => setGoal(event.target.value.slice(0, 300))} placeholder="Ex. : Où sont mes dernières commandes ?" rows={4} disabled={!page || busy} />
              <div className="example-prompts">
                <span>ESSAIE :</span>
                {EXAMPLES.map((example) => <button key={example} type="button" disabled={!page || busy} onClick={() => setGoal(example)}>{example}</button>)}
              </div>
              <button className="find-button" type="submit" disabled={!page || !goal.trim() || busy}>
                {busy ? "Je cherche…" : "Trouver la réponse"} <span>✦</span>
              </button>
            </form>

            <div className="answer-area" aria-live="polite">
              <div className="answer-topline"><span className="answer-spark">✦</span><span>RÉPONSE DE FABLE</span><span className="answer-rule" /></div>
              <p className="answer-text">{message}</p>
              {matches.length > 0 && <div className="answer-results">
                {matches.map((item, index) => <article className="answer-result" key={item.id}>
                  <span className="result-number">0{index + 1}</span>
                  <span className="result-copy"><strong>{item.name}</strong><small>{item.href ? "Lien correspondant à ta demande" : "Élément repéré sur la page"}</small></span>
                  {page?.source === "Démo interactive" && DEMO_PATHS[item.id]
                    ? <button className="route-button" type="button" onClick={() => setDemoPath(item.id)}>Voir le parcours <span>→</span></button>
                    : item.href ? <a href={item.href} target="_blank" rel="noreferrer">Ouvrir <span>↗</span></a> : <span className="manual-action">À repérer</span>}
                </article>)}
              </div>}
              {demoPath && page?.source === "Démo interactive" && <div className="demo-route" role="status">
                <span>PARCOURS DANS LA DÉMO</span>
                <strong>{DEMO_PATHS[demoPath]}</strong>
                <button type="button" onClick={() => setDemoPath(null)}>Fermer</button>
              </div>}
            </div>
          </section>
        </div>
      </section>

      <footer className="footer">
        <a className="footer-brand" href="#">FABLE<span>®</span></a>
        <span>{modelStatus}</span>
        <span>TES ACTIONS RESTENT LES TIENNES</span>
      </footer>
    </main>
  );
}
