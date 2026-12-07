export {};

const FABLE_ATTRIBUTE = "data-fable-highlight";

chrome.runtime.onMessage.addListener((message) => {
  if (message?.type === "FABLE_CLEAR_HIGHLIGHT") {
    document.querySelectorAll(`[${FABLE_ATTRIBUTE}]`).forEach((element) => {
      element.removeAttribute(FABLE_ATTRIBUTE);
    });
  }
});

// Page inspection and highlighting will be implemented in a later MVP step.
// Do not collect form values, passwords, payment details, or page text wholesale.