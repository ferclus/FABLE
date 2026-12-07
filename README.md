# FABLE

**Your web, understood.**

FABLE is a browser assistant that helps people complete tasks on websites. The user describes a goal in natural language; FABLE examines the current page, identifies relevant interface elements, and guides the user visually while the user remains in control.

## MVP

The first demonstration uses a fictional online shop.

Example request: "Where can I find my orders?"

FABLE should:
1. Understand the user's intent.
2. Inspect the current page and collect relevant, non-sensitive interface information.
3. Identify the real page element that can lead to the orders area.
4. Verify that the proposed target exists before presenting guidance.
5. Highlight the target and explain the next step.
6. Check whether the user reached the intended destination.

The MVP must not invent page elements or claim that an action succeeded without verifying the page state.

## User experience

The product should support three presentation modes:
- **Side panel:** persistent assistant beside the website; recommended default.
- **Floating window:** compact assistant overlay.
- **Immersive view:** larger, independent workspace.

The first implementation should prioritize the side panel while keeping the other modes possible without redesigning the core.

## Initial technical direction

- Browser extension: Chrome Manifest V3
- Language: TypeScript
- UI: React
- Build tooling: Vite
- Page inspection: content script using the DOM
- AI integration: provider-independent adapter
- Initial providers to evaluate: Gemini API and OpenRouter, subject to current free-tier limits and terms
- Extension storage: Chrome Storage for non-sensitive preferences

## AI and action boundaries

The AI may interpret requests and propose a structured navigation plan. A deterministic local layer must validate proposed targets against elements actually observed on the page.

The AI must not receive passwords, payment details, authentication tokens, or unnecessary personal data. Do not send full page contents by default. Minimize and filter page context before any external AI request.

The AI must not execute arbitrary JavaScript or click freely. Guidance is presented to the user, who remains in control.

## Non-negotiable budget constraint

**Initial budget: €0.**

Do not add paid APIs, subscriptions, hosting, domains, or services. Do not enable billing. Free tiers may have changing quotas and terms; the application must handle quota exhaustion gracefully and must never silently switch to a paid service.

Never put provider API keys in the public browser extension. Any future hosted integration requires a secure server-side design and a separate budget decision.

## Development principles

- Build in small, testable increments.
- Keep the AI provider replaceable.
- Keep page analysis and target validation independent from the AI provider.
- Prefer explicit user consent and visible guidance over automatic actions.
- Do not add analytics or collect browsing history in the MVP.
- Document assumptions and limitations honestly.

## Current status

Initial project brief. Implementation has not started yet.
