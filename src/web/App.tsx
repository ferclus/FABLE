import { useState } from "react";
import type { ClipboardEvent, FormEvent } from "react";
import { matchNavigationIntent } from "../ai/intentMatcher";
import { findPageContent } from "../ai/contentSearch";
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
  const [recentSearches, setRecentSearches] = useState<string[]>([]);

  function loadDemo() {
    setDemoPath(null);
    setPage({ title: "MONO Market · Boutique de démonstration", elements: DEMO_ELEMENTS, content: [], source: "Démo interactive" });
    setMatches([]);
    setGoal("Où sont mes commandes ?");
    setMessage("La boutique de démonstration est prête. Lance la recherche pour trouver tes commandes.");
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
        setMessage(`Import terminé : ${imported.elements.length} liens et ${imported.content.length} extraits de texte. Tu peux maintenant poser ta question.`);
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
    setMessage(`Import terminé : ${imported.elements.length} liens et ${imported.content.length} extraits de texte. Dis-moi ce que tu cherches.`);
  }

  async function findDestination(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!page || !goal.trim() || busy) return;
    const query = goal.trim();
    setRecentSearches((previous) => [query, ...previous.filter((item) => item !== query)].slice(0, 4));
    setBusy(true);
    setMatches([]);
    setDemoPath(null);
    setMessage("Je cherche la rubrique qui correspond à ta demande…");
    try {
      const contentMatches = findPageContent(query, page.content);
      if (contentMatches.length) {
        setMatches(contentMatches);
        setMessage("J'ai trouvé des extraits correspondants dans le contenu importé. Voici les passages pertinents.");
        setModelStatus("Recherche libre dans le contenu · locale");
        return;
      }

      const intentResult = matchNavigationIntent(query, page.elements);
      if (intentResult) {
        setMatches(intentResult.elements);
        setMessage(intentResult.explanation);
        setModelStatus("Repérage de rubriques · local");
        return;
      }

      const onlyBareUrls = page.content.length === 0 && page.elements.length > 0 &&
        page.elements.every((item) => {
          if (!item.href) return false;
          try { return item.name.toLocaleLowerCase() === new URL(item.href).hostname.toLocaleLowerCase(); }
          catch { return false; }
        });
      if (onlyBareUrls || (page.content.length === 0 && page.elements.length === 0)) {
        setMatches([]);
        setMessage("Je n'ai que l'adresse du site, pas son contenu. Copie le texte visible de la page (ou la liste des morceaux) puis colle-le ici. FABLE ne va pas inventer une réponse à partir d'une simple URL.");
        setModelStatus("Contenu de page nécessaire");
        return;
      }

      const { SemanticProvider } = await import("../ai/providers/SemanticProvider");
      const provider = new SemanticProvider();
      const searchableElements = [...page.content, ...page.elements];
      const plan = await provider.createNavigationPlan(query, searchableElements);
      const safePlan = validateNavigationPlan(plan, searchableElements);
      const byId = new Map(searchableElements.map((item) => [item.id, item]));
      const found = safePlan.steps.map((step) => byId.get(step.targetId)).filter((item): item is PageElement => Boolean(item));
      setMatches(found);
      setMessage(found.length
        ? "J'ai repéré des éléments potentiellement pertinents dans le contenu importé. Vérifie les extraits avant de t'y fier."
        : "Je n'ai pas trouvé d'information suffisamment pertinente dans ce qui a été importé. Essaie de copier davantage de contenu de la page.");
      setModelStatus(safePlan.explanation.includes("Keyword fallback was used")
        ? "Mode de secours · mots-clés"
        : "Recherche sémantique locale");
    } catch {
      setMessage("L'IA locale n'a pas pu démarrer. Vérifie la connexion pour le premier téléchargement du modèle, puis réessaie.");
      setModelStatus("IA locale indisponible");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a className="wordmark" href="#accueil" aria-label="FABLE accueil">FABLE<span>.</span></a>
        <div className="side-label">ESPACE</div>
        <nav className="side-nav" aria-label="Navigation principale">
          <a className="nav-link active" href="#accueil">Accueil</a>
          <a className="nav-link" href="#recherche">Recherche</a>
          <a className="nav-link" href="#fonctionnalites">Fonctionnalités</a>
          <a className="nav-link" href="#a-propos">À propos</a>
        </nav>
        <div className="sidebar-bottom">
          <span className="sidebar-version">FABLE 2.0</span>
          <span className="sidebar-caption">Assistant de navigation</span>
          <span className="sidebar-status"><i /> Version web</span>
        </div>
      </aside>

      <main className="main-content" id="accueil">
        <header className="topbar">
          <span className="breadcrumb">FABLE <span>/</span> Accueil</span>
          <div className="topbar-meta"><span className="live-dot" /> EN VERSION BÊTA <span className="topbar-separator" /> GRATUIT</div>
        </header>

        <div className="content-grid">
          <div className="primary-column">
            <section className="welcome">
              <div className="welcome-kicker">UNE NAVIGATION PLUS SIMPLE</div>
              <h1>Trouvez ce que vous cherchez<span>.</span></h1>
              <p>Décrivez ce que vous voulez faire. FABLE repère la bonne rubrique et vous indique où aller.</p>
            </section>

            <section className="search-panel" id="recherche">
              <div className="panel-overline">VOTRE DEMANDE</div>
              <form onSubmit={findDestination}>
                <label className="visually-hidden" htmlFor="web-goal">Que cherchez-vous ?</label>
                <textarea id="web-goal" className="question-input" value={goal} onChange={(event) => setGoal(event.target.value.slice(0, 300))} placeholder="Ex. : Où trouver mes dernières commandes ?" rows={2} disabled={!page || busy} />
                <div className="search-bottom">
                  <span className="input-hint">{page ? `Page prête · ${page.elements.length} liens · ${page.content.length} extraits` : "Chargez une page ou lancez la démo pour commencer."}</span>
                  <button className="find-button" type="submit" disabled={!page || !goal.trim() || busy}>{busy ? "Recherche…" : "Trouver la réponse"} <span>→</span></button>
                </div>
              </form>
              <div className="example-prompts">
                <span>EXEMPLES</span>
                {EXAMPLES.map((example) => <button key={example} type="button" disabled={!page || busy} onClick={() => setGoal(example)}>{example}</button>)}
              </div>
            </section>

            <section className="answer-panel" aria-live="polite">
              <div className="answer-heading"><span>RÉSULTAT</span><span className="answer-line" /></div>
              <p className="answer-text">{message}</p>
              {matches.length > 0 && <div className="answer-results">
                {matches.map((item, index) => <article className="answer-result" key={item.id}>
                  <span className="result-number">0{index + 1}</span>
                  <span className="result-copy"><strong>{item.name}</strong><small>{item.tagName === "text" ? "Extrait du contenu importé" : item.href ? "Lien correspondant à votre demande" : "Élément repéré sur la page"}</small></span>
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
            </section>

            <section className="features" id="fonctionnalites">
              <div className="section-heading"><span>CE QUE FABLE FAIT</span><span className="answer-line" /></div>
              <div className="feature-grid">
                <article className="feature-card"><span className="feature-index">01</span><h3>Comprend la demande</h3><p>Formulez votre recherche avec vos propres mots.</p></article>
                <article className="feature-card"><span className="feature-index">02</span><h3>Repère la rubrique</h3><p>Les résultats viennent des éléments réellement importés.</p></article>
                <article className="feature-card"><span className="feature-index">03</span><h3>Vous gardez la main</h3><p>FABLE guide. Vous décidez quoi ouvrir et quoi faire.</p></article>
              </div>
            </section>
          </div>

          <aside className="right-column">
            <section className="demo-panel">
              <div className="demo-panel-kicker">POUR COMMENCER</div>
              <h2>Découvrez FABLE</h2>
              <p>Essayez sur une boutique fictive et voyez comment FABLE retrouve une rubrique.</p>
              <button className="demo-button" type="button" onClick={loadDemo}>Lancer la démo <span>→</span></button>
              <div className="demo-note">Aucune inscription nécessaire</div>
            </section>

            <section className="import-panel">
              <div className="side-panel-heading"><h2>Importer une page</h2><span>01</span></div>
              <p>Collez les liens ou le contenu copié depuis un site.</p>
              <form onSubmit={importManual}>
                <label className="visually-hidden" htmlFor="page-content">Liens ou contenu de page</label>
                <textarea id="page-content" value={pasteText} onChange={(event) => { setPasteText(event.target.value.slice(0, 12000)); setPasteHtml(""); }} onPaste={handlePaste} placeholder={"Mes commandes | https://site.fr/commandes\nAide | https://site.fr/aide"} rows={4} />
                <button className="import-button" type="submit" disabled={!pasteText.trim() && !pasteHtml}>Importer le contenu <span>→</span></button>
              </form>
              <div className={page ? "page-state is-loaded" : "page-state"}>
                <span className="state-indicator" />
                <span><strong>{page ? page.title : "Aucune page chargée"}</strong><small>{page ? `${page.elements.length} éléments · ${page.source}` : "Prêt quand vous l'êtes"}</small></span>
              </div>
            </section>

            <section className="recent-panel">
              <div className="side-panel-heading"><h2>Recherches récentes</h2><span>{String(recentSearches.length).padStart(2, "0")}</span></div>
              {recentSearches.length ? <ul>{recentSearches.map((item) => <li key={item}><button type="button" onClick={() => setGoal(item)}>{item}</button></li>)}</ul> : <p className="empty-recent">Vos recherches apparaîtront ici au fur et à mesure.</p>}
            </section>

            <section className="about-panel" id="a-propos">
              <span>CONFIDENTIALITÉ</span>
              <p>Analyse lancée à votre demande. Aucune action n'est effectuée à votre place.</p>
            </section>
          </aside>
        </div>

        <footer className="footer">
          <a className="footer-wordmark" href="#accueil">FABLE<span>.</span></a>
          <span>{modelStatus}</span>
          <span>VOS ACTIONS RESTENT LES VÔTRES</span>
        </footer>
      </main>
    </div>
  );
}
