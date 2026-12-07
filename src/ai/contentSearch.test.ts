import { describe, expect, it } from "vitest";
import { findPageContent } from "./contentSearch";
import type { PageElement } from "./types";

const content: PageElement[] = [
  { id: "track-1", tagName: "text", role: "content", name: "Ninho - La vie qu'on mène", href: null },
  { id: "track-2", tagName: "text", role: "content", name: "Booba - 92i Veyron (Rap français)", href: null },
  { id: "track-3", tagName: "text", role: "content", name: "Angèle - Bruxelles je t'aime", href: null }
];

describe("findPageContent", () => {
  it("finds arbitrary literal words in copied page content", () => {
    expect(findPageContent("Où est le mot rap ?", content).map((item) => item.id)).toEqual(["track-2"]);
  });
  it("finds a title without a predefined intent", () => {
    expect(findPageContent("Bruxelles je t'aime", content).map((item) => item.id)).toContain("track-3");
  });
  it("returns no evidence when the page text does not contain the requested term", () => {
    expect(findPageContent("jazz", content)).toEqual([]);
  });
  it("does not claim to search content when no content was imported", () => {
    expect(findPageContent("rap", [])).toEqual([]);
  });
});
