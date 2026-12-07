# FABLE local semantic AI

## Model

FABLE uses `Xenova/paraphrase-multilingual-MiniLM-L12-v2` through
`@huggingface/transformers`. The model produces multilingual sentence
embeddings. FABLE compares the user's goal with visible page controls using
cosine similarity.

This is a real pretrained neural model, not a generative chatbot. It improves
semantic matching (for example, relating "what I bought recently" to "My
orders"), but it does not yet perform open-ended reasoning or execute actions.

## Cost and privacy

- No inference API, API key, account, subscription, or paid server is used.
- Model files are downloaded from the Hugging Face Hub on first use and cached
  by the browser. Internet access is needed for that first download.
- Inference runs locally in the browser. The user's request and scanned page
  controls are not sent to an inference provider.
- The model uses the Apache-2.0 licensed multilingual MiniLM model family.
- The quantized model is roughly 118 MB; tokenizer and configuration files add
  extra download size. Actual download size can vary.

## Runtime behavior

- The model loads lazily on the first search.
- Page controls are embedded in small batches to limit memory use.
- If model loading or inference fails, FABLE falls back to the existing
  keyword-based LocalProvider and clearly reports that fallback.
- The existing plan validator still checks every target ID against the
  controls actually observed on the current page.

## Current limitations

Embeddings rank likely controls. They do not prove that a result is correct.
The similarity threshold is an initial heuristic and must be calibrated using
a multilingual evaluation set. Performance depends on browser, CPU/GPU, RAM,
and the size of the page.
