# FABLE local semantic AI

## Model role

FABLE uses `Xenova/paraphrase-multilingual-MiniLM-L12-v2` through `@huggingface/transformers`. The model creates multilingual sentence embeddings. FABLE compares the user's goal with descriptions of visible page controls using cosine similarity.

This is a pretrained semantic embedding model, **not** a generative chatbot or general reasoning model. It ranks likely destinations. A similarity score is not proof that a result is correct.

## Cost and privacy

- No inference API, API key, account, subscription, or paid server is used.
- Model files are downloaded from Hugging Face on first use and cached by the browser where supported.
- Internet access is required for the initial download.
- Inference runs locally in the extension. The user's request and scanned page controls are not sent to an inference provider.
- The scanner strips URL query strings and fragments before destinations are passed to the model.
- The model's source and license must be checked at the model repository before any commercial distribution.

## Runtime

- The model loads lazily when the user makes the first search.
- Controls are embedded in batches of 12.
- If model loading or inference fails, FABLE falls back to keyword matching and reports that fallback.
- The navigation plan validator checks target IDs against the latest page scan.
- Manifest V3 extension pages declare `wasm-unsafe-eval`, required by Chrome when an extension uses WebAssembly.

## Limitations and required validation

- This is semantic retrieval, not open-ended reasoning.
- The similarity threshold is an initial heuristic and needs a multilingual evaluation set.
- Model size, download duration, speed, and memory use vary by device and browser.
- A successful CI build does not prove that the model downloads and runs correctly in Chrome. Manual runtime verification is required before calling the extension fully released.
