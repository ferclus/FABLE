# FABLE

**Your web, understood.**

FABLE is being developed in two complementary forms:

- **FABLE 1.0** is a Chrome Manifest V3 extension. It scans visible page controls on request and highlights destinations in the current tab.
- **FABLE 2.0** is a standalone web app. It can run without installing a browser extension. You import copied page links/content, describe your goal, and its local semantic model ranks relevant destinations.

## FABLE 2.0 web preview

1. Open the hosted FABLE web app, or run it locally with the commands below.
2. Choose **Try the MONO Market demo** to test the experience immediately.
3. For a real page, copy a section containing links and paste it into the import box. If the clipboard provides HTML, FABLE extracts link labels and destinations. You can also paste labelled URLs, one per line.
4. Describe what you are trying to find.
5. Open a suggested destination yourself.

The web app cannot directly inspect another browser tab. This is a browser security boundary, not a FABLE setting. The user must provide the page content. The web app never claims it has scanned a page that it has not received.

## Local development

Requires Node.js 22+ and npm.

```bash
npm install
npm test
npm run build
npm run dev
```

- Open the Vite URL to use FABLE 2.0.
- The extension files are built alongside the web app in `dist/`.
- `dist/index.html` is the web app entry point.
- `dist/sidepanel.html` is the extension side panel entry point.

## AI and privacy

- The multilingual semantic model runs in the browser through Transformers.js.
- No paid inference API, account, or API key is used.
- The first model use downloads model files from Hugging Face and requires an internet connection.
- Imported page text and requests are processed locally by the model. The model download itself contacts the model host.
- Imported HTML is parsed as inert content. It is never executed.
- HTTP(S) link query strings and fragments are stripped before matching.
- The web app does not upload imported content to a FABLE backend.

## What FABLE does not do

- It does not read other tabs directly from the web app.
- It does not automatically click links, submit forms, make purchases, send messages, or change account settings.
- It does not guarantee a correct match on every website.
- The semantic model is an embedding model, not a general-purpose generative chatbot.

## Cost and status

FABLE is designed around a €0 starting budget: no paid API, server, hosting subscription, or user account is required by the code. A static host may be used if available on a free tier, subject to that host's limits and terms. Chrome Web Store publication is not included.

FABLE 2.0 is a preview and still needs real-browser testing across browsers, clipboard formats, and varied websites.
