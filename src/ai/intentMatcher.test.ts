import { describe, expect, it } from "vitest";
import { matchNavigationIntent } from "./intentMatcher";
import type { PageElement } from "./types";

const page: PageElement[] = [
  { id: "orders", tagName: "a", role: "link", name: "My orders", href: "/account/orders" },
  { id: "account", tagName: "a", role: "link", name: "My account", href: "/account" },
  { id: "help", tagName: "a", role: "link", name: "Customer support", href: "/help" },
  { id: "delivery", tagName: "a", role: "link", name: "Delivery and returns", href: "/delivery" },
  { id: "cart", tagName: "a", role: "link", name: "Shopping bag", href: "/cart" }
];

describe("matchNavigationIntent", () => {
  it("finds orders when the user asks in French", () => {
    const result = matchNavigationIntent("Où sont mes dernières commandes ?", page);
    expect(result?.intent).toBe("orders");
    expect(result?.elements[0].id).toBe("orders");
    expect(result?.explanation).toContain("My orders");
  });

  it("finds support from a French request", () => {
    const result = matchNavigationIntent("Comment contacter le service client ?", page);
    expect(result?.intent).toBe("support");
    expect(result?.elements[0].id).toBe("help");
  });

  it("does not invent a destination when the imported page has no matching section", () => {
    const result = matchNavigationIntent("Je cherche mes factures", page);
    expect(result?.intent).toBe("invoices");
    expect(result?.elements).toHaveLength(0);
    expect(result?.explanation).toContain("je ne trouve pas");
  });

  it("returns null for an unclassified general request", () => {
    expect(matchNavigationIntent("Je veux changer la couleur du site", page)).toBeNull();
  });
});