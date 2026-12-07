import { describe, expect, it } from "vitest";
import { importPageContent } from "./importPage";

describe("importPageContent", () => {
  it("imports labelled HTTP links and strips query strings and fragments", () => {
    const page = importPageContent(
      "",
      "My orders | https://shop.example/orders?session=secret#history\nHelp | https://shop.example/help",
      "https://fable.example/"
    );
    expect(page?.elements).toHaveLength(2);
    expect(page?.elements[0].name).toBe("My orders");
    expect(page?.elements[0].href).toBe("https://shop.example/orders");
    expect(page?.elements[1].href).toBe("https://shop.example/help");
  });

  it("rejects unsafe and malformed destinations", () => {
    const page = importPageContent(
      "",
      "Bad | javascript:alert(1)\nGood | https://shop.example/safe",
      "https://fable.example/"
    );
    expect(page?.elements).toHaveLength(1);
    expect(page?.elements[0].href).toBe("https://shop.example/safe");
  });

  it("caps imported links at 150", () => {
    const lines = Array.from({ length: 170 }, (_, i) => `Link ${i} | https://shop.example/${i}`).join("\n");
    expect(importPageContent("", lines, "https://fable.example/")?.elements).toHaveLength(150);
  });
});