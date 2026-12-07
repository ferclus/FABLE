# FABLE

**Your web, understood.**

FABLE is a browser assistant that helps people complete tasks on websites. The user describes a goal in natural language; FABLE examines the current page, identifies relevant interface elements, and guides the user visually while the user remains in control.

## MVP

The first demonstration uses a fictional online shop at `/demo.html`.

Example request: "Where can I find my orders?"

The current prototype can inspect visible links and buttons on demand, use a replaceable provider interface, rank simple text matches locally, validate suggested targets, and highlight a selected result. The included local provider is deterministic keyword matching, **not a generative AI model**.

## Run locally

Requirements: Node.js and npm.

```bash
npm install
npm run dev
```

Open the local Vite URL and add `/demo.html` to test the fictional shop in a browser.

To build the extension:

```bash
npm run build
```

Then load the generated `dist` folder as an unpacked extension in a Chromium-based browser. Enable the extension's access to the page and reload the demo tab after installation.

## Initial technical direction

- Browser extension: Chrome Manifest V3
- Language: TypeScript
- UI: React
- Build tooling: Vite
- Page inspection: content script using the DOM
- AI integration: provider-independent adapter (planned)
- Initial providers to evaluate: Gemini API and OpenRouter, subject to current free-tier limits and terms

## Safety and privacy

The scanner is injected only after the user opens FABLE and requests a scan. It reads visible links and buttons only. It does not collect form values, passwords, payment details, authentication tokens, or full page contents.

The AI may eventually interpret requests and propose a structured navigation plan. A deterministic local layer must validate proposed targets against elements actually observed on the page.

The AI must not execute arbitrary JavaScript or click freely. Guidance is presented to the user, who remains in control.

## Non-negotiable budget constraint

**Initial budget: €0.**

Do not add paid APIs, subscriptions, hosting, domains, or services. Do not enable billing. Free tiers may have changing quotas and terms; the application must handle quota exhaustion gracefully and must never silently switch to a paid service.

Never put provider API keys in the public browser extension. Any future hosted integration requires a secure server-side design and a separate budget decision.

## Current status

- [x] Initial project scaffold
- [x] Fictional storefront page
- [x] Visible page element scanner
- [x] Local text matching and visual highlighting
- [x] Provider-independent AI interface and offline local provider
- [x] Validation that suggested targets exist on the scanned page
- [ ] Real hosted AI provider integration
- [ ] Automated build and browser testing
