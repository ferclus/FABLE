# FABLE 2.0 web architecture

## Goal

Provide a usable FABLE experience without requiring a browser extension. The web app is a separate entry point at `index.html`; FABLE 1.0's extension entry point remains `sidepanel.html`.

## Browser security boundary

A normal website cannot inspect arbitrary pages in other tabs. Same-origin policy prevents FABLE 2.0 from reading a retailer's DOM just because the user has that retailer open in another tab. The web app therefore supports:
- copied HTML from a selected page region, when the browser clipboard exposes it;
- labelled URLs pasted as text;
- an included MONO Market demo dataset.

FABLE clearly tells the user which content was imported. It does not silently pretend to inspect the active tab.

## Data flow

1. The user imports copied content or loads the demo.
2. `importPageContent` parses the clipboard HTML as inert DOM, or extracts HTTP(S) URLs from text.
3. Unsafe schemes are rejected. URL credentials, query strings, and fragments are removed.
4. A local multilingual sentence-embedding model ranks imported labels against the user's goal.
5. `validateNavigationPlan` rejects unknown or duplicate target IDs.
6. The user chooses whether to open a suggested HTTP(S) destination.

## Privacy and safety boundaries

- No backend or inference API is called.
- The model files are downloaded from Hugging Face on first use.
- Imported content stays in the current browser session.
- Imported HTML is never executed.
- No automatic clicks, purchases, form submissions, messages, or account changes.
- The parser caps imports at 150 elements and labels at 120 characters.

## Build

Vite builds the web app, extension side panel, extension background worker, content script, and demo page into one `dist/` directory. Relative asset paths allow the static web app to be hosted from a subpath, subject to the static host's configuration.
