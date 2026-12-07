# FABLE v1.0 preview

**Your web, understood.**

FABLE is a Chrome Manifest V3 side-panel extension that helps users find visible links and buttons on the current website. Describe what you want in natural language; FABLE scans the page only after you ask, ranks likely destinations, and highlights the one you choose. It never clicks for you.

## What's included

- A React side-panel interface with example prompts and clear scan feedback.
- On-demand scanning of up to 150 visible, labelled links and buttons.
- A multilingual local semantic model using sentence embeddings.
- A keyword-only fallback if the model cannot load.
- Target validation against the latest page scan.
- Highlight and clear-highlight controls.
- URL query strings and fragments are removed before page metadata is passed to the local model.

**AI scope:** the included model is a semantic matching model, not a generative chatbot. It ranks likely controls; it does not reason like a general-purpose assistant or guarantee the best result.

## Try the demo

1. Download or clone this repository.
2. Install Node.js 22 or newer and npm.
3. Run `npm install`.
4. Run `npm run build`.
5. In Chrome, open `chrome://extensions`, enable Developer mode, and choose **Load unpacked**.
6. Select the generated `dist` folder.
7. Open the included `demo.html` file from the repository in a browser tab, reload it after installing FABLE, then open FABLE from the toolbar.
8. Try: **Where can I find my orders?** Select the suggested result to highlight it.

The first semantic search downloads the model from Hugging Face. This is a one-time initial download that may take a little while; internet access is required. Later runs use the browser cache when available.

## Privacy and safety

- FABLE scans only after the user submits a request.
- It reads visible labels and link destinations, not form values or page contents.
- Query strings and URL fragments are stripped from destinations.
- Inference is performed locally in the extension. No AI inference API or user API key is used.
- Model downloads contact Hugging Face. The model files are not bundled in the repository.
- FABLE only highlights targets. It does not click, submit forms, purchase, send messages, or change account settings.

## Build and verification

```bash
npm install
npm run build
```

GitHub Actions runs the navigation-plan validation tests, TypeScript type-check, and production build for pull requests and pushes to `main`.

A successful build confirms that the extension bundles and type-checks. It does **not** replace a real Chrome runtime test. The first release candidate still needs manual testing in Chrome, especially the first model download and inference.

## Cost

The project is designed for a €0 starting budget: no paid API, server, hosting, or subscription. The user supplies their own computer and internet connection. Chrome Web Store publication is not included; use local unpacked installation for testing.

## Current limitations

- Semantic similarity is not full natural-language reasoning.
- Search quality and thresholds need testing on varied websites and languages.
- Some pages cannot be scanned, including Chrome internal pages, the Chrome Web Store, and sites that block script injection.
- Dynamic pages may change after a scan; rescan if a target is no longer available.
- Shadow DOM and complex embedded frames are not fully supported.
- This is a preview release, not a guarantee of compatibility with every website.
