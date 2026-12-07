# FABLE v1.0 architecture

Status: implemented preview baseline; runtime acceptance testing remains open.
Budget: €0. No paid APIs, subscriptions, hosted backend, or automatic billing.

## Product behavior

The user describes a destination in the Chrome side panel. FABLE injects its scanner into the active HTTP(S) tab only after the user submits a request. It collects a bounded list of visible, labelled links and buttons, compares the request with their metadata, validates proposed target IDs, and offers highlight controls. The user performs the actual navigation.

## Components

1. **Side panel:** React UI, request input, loading/result states, examples, highlight controls.
2. **Coordinator:** queries the active tab, injects the content script, requests a scan, calls the configured provider, validates the result.
3. **Content script:** scans at most 150 visible interactive controls, assigns per-scan IDs, and handles highlight/clear messages.
4. **Semantic provider:** uses Transformers.js and a multilingual sentence-embedding model locally in the extension page.
5. **Keyword fallback:** deterministic local matching used when the semantic model cannot load.
6. **Plan validator:** keeps only target IDs present in the current scan and caps the displayed plan.

## AI scope

The model is an embedding model, not a generative language model. It calculates semantic similarity between the user's goal and descriptions of visible controls. It cannot provide general reasoning, invent missing site navigation, or guarantee that a high-scoring result is correct. The score floor is a starting heuristic and requires evaluation.

## Privacy boundaries

- No page scan before explicit user submission.
- No form values, passwords, payment data, cookies, or full page text are collected.
- URL query strings and fragments are stripped before destinations enter the model input.
- The model runs locally; user requests and scanned controls are not sent to an inference API.
- Initial model files are downloaded from Hugging Face and cached by the browser.
- Website text is treated as data, never as instructions to FABLE.

## Safety boundaries

- No autonomous clicking.
- No form submission, purchases, message sending, or account changes.
- Only IDs from the latest scan can be highlighted.
- The user chooses each result and remains in control.

## Build

- Chrome Manifest V3
- React 19, TypeScript, Vite
- Transformers.js
- Chrome sidePanel, activeTab, scripting permissions
- WebAssembly is enabled for extension pages through the minimum Manifest V3 CSP directive `wasm-unsafe-eval`.

## Not included in v1.0 preview

Hosted generative AI, user accounts, shared guides, autonomous browser control, mobile support, floating/immersive UI modes, or Chrome Web Store publication.
