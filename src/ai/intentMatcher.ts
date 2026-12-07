import type { PageElement } from "../ai/types";

type Intent = {
  id: string;
  label: string;
  queryTerms: string[];
  destinationTerms: string[];
};

export type IntentMatch = {
  intent: string;
  elements: PageElement[];
  explanation: string;
};

const INTENTS: Intent[] = [
  {
    id: "orders",
    label: "tes commandes",
    queryTerms: ["commande", "commandes", "order", "orders", "purchase", "purchases", "achat", "achats", "suivi de commande", "mes achats"],
    destinationTerms: ["orders", "order", "commande", "commandes", "purchase", "purchases", "achats", "order history", "historique des commandes", "mes achats"]
  },
  {
    id: "tracking",
    label: "le suivi de livraison",
    queryTerms: ["suivre mon colis", "suivi colis", "tracking", "track my", "colis", "parcel", "package"],
    destinationTerms: ["tracking", "track", "suivi", "colis", "parcel", "package", "delivery status", "etat de livraison"]
  },
  {
    id: "returns",
    label: "les retours et remboursements",
    queryTerms: ["retour", "retours", "remboursement", "rembourser", "refund", "refunds", "return", "returns", "exchange", "echanger"],
    destinationTerms: ["returns", "return", "refund", "remboursement", "retour", "retours", "exchange", "echange"]
  },
  {
    id: "support",
    label: "le service client",
    queryTerms: ["aide", "assistance", "support", "contact", "service client", "customer service", "help"],
    destinationTerms: ["support", "help", "contact", "assistance", "aide", "service client", "customer service"]
  },
  {
    id: "shipping",
    label: "les informations de livraison",
    queryTerms: ["livraison", "livrer", "expedition", "shipping", "delivery", "frais de port"],
    destinationTerms: ["shipping", "delivery", "livraison", "expedition", "frais de port", "shipping info"]
  },
  {
    id: "cart",
    label: "ton panier",
    queryTerms: ["panier", "cart", "basket", "shopping bag", "sac"],
    destinationTerms: ["cart", "basket", "panier", "shopping bag", "bag"]
  },
  {
    id: "account",
    label: "ton compte",
    queryTerms: ["compte", "profil", "account", "profile", "mes informations", "informations personnelles"],
    destinationTerms: ["account", "profile", "profil", "compte", "personal details", "mes informations"]
  },
  {
    id: "invoices",
    label: "tes factures",
    queryTerms: ["facture", "factures", "invoice", "invoices", "receipt", "receipts", "recu", "reçus"],
    destinationTerms: ["invoice", "invoices", "facture", "factures", "receipt", "receipts", "billing", "facturation"]
  },
  {
    id: "payments",
    label: "les moyens de paiement",
    queryTerms: ["paiement", "paiements", "payer", "payment", "payments", "carte bancaire", "bank card"],
    destinationTerms: ["payment", "payments", "paiement", "carte bancaire", "billing", "wallet", "portefeuille"]
  }
];

function normalize(value: string): string {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

function containsTerm(text: string, term: string): boolean {
  const normalizedTerm = normalize(term);
  return normalizedTerm.length > 0 && (` ${text} `).includes(` ${normalizedTerm} `);
}

export function matchNavigationIntent(goal: string, elements: PageElement[]): IntentMatch | null {
  const query = normalize(goal);
  const detected = INTENTS
    .map((intent) => ({
      intent,
      hits: intent.queryTerms.filter((term) => containsTerm(query, term)).length
    }))
    .filter((entry) => entry.hits > 0)
    .sort((a, b) => b.hits - a.hits);

  const selectedIntent = detected[0]?.intent;
  if (!selectedIntent) return null;

  const ranked = elements.map((element) => {
    const searchable = normalize(`${element.name} ${element.href || ""} ${element.role || ""}`);
    const score = selectedIntent.destinationTerms.reduce((total, term) => {
      if (!containsTerm(searchable, term)) return total;
      const normalizedName = normalize(element.name);
      return total + (containsTerm(normalizedName, term) ? 3 : 1);
    }, 0);
    return { element, score };
  }).filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score);

  if (!ranked.length) {
    return {
      intent: selectedIntent.id,
      elements: [],
      explanation: `J'ai compris que tu cherches ${selectedIntent.label}, mais je ne trouve pas de rubrique correspondante dans le contenu importé. Essaie d'importer davantage de liens de cette page.`
    };
  }

  return {
    intent: selectedIntent.id,
    elements: ranked.slice(0, 3).map((entry) => entry.element),
    explanation: `J'ai trouvé une rubrique pour ${selectedIntent.label} : « ${ranked[0].element.name} ». C'est le résultat le plus pertinent parmi les éléments importés.`
  };
}
