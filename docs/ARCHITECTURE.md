# FABLE — MVP Architecture

Status: proposed architecture, not yet implemented.
Budget constraint: €0. No paid API, subscription, hosting, domain, or automatic billing.

## Product goal

FABLE is a browser assistant. The user states a goal in natural language. FABLE inspects the current page, identifies relevant visible interface elements, validates a navigation plan, and guides the user visually. The user remains in control.

First demo: on the fictional MONO Market storefront, the user asks "Where can I find my orders?" FABLE identifies the real "My orders" link and highlights it.

## Runtime architecture

1. Extension UI (React, TypeScript): chat, progress, errors, mode selection.
2. Extension coordinator: receives the user's request and coordinates scanning, planning, validation, and guidance.
3. Page scanner (content script): on explicit user request, collects a bounded list of visible interactive elements. It must not collect form values, passwords, payment details, cookies, tokens, or full page text.
4. Navigation planner: converts the goal and scanned element metadata into a structured plan.
5. Plan validator: accepts only target IDs present in the latest scan. Rejects unknown IDs, unsafe URLs, unsupported actions, and stale targets.
6. Guidance renderer: highlights and scrolls to a validated target. It does not execute arbitrary scripts or click autonomously.

## AI provider architecture

Define a provider-neutral interface. The planner calls an adapter and receives a typed result; it must not depend on a vendor SDK or vendor-specific response shape.

Initial adapters to evaluate:
- Local deterministic fallback: always available, limited intent matching; clearly label it as fallback, not generative AI.
- Hosted free-tier adapters: evaluate Gemini API and OpenRouter only after checking current quotas, terms, privacy, and commercial-use conditions.

Provider selection must be explicit and configurable. If a quota is exhausted or a provider fails, use the local fallback and explain the reduced capability. Never retry through a paid endpoint, enable billing, or silently switch providers.

Do not put provider secrets in extension source, the public repository, browser storage, or client-side environment variables. A public extension cannot safely contain a shared secret. Hosted multi-user AI requires a secure server-side proxy; do not build or deploy one until a genuinely free, suitable hosting option and its limits are verified. For early personal testing, any user-supplied key must remain local and must never be committed.

## Structured planning contract

The AI may return only data matching a validated schema:
- short user-facing explanation
- ordered steps
- target element ID from the current scan
- action kind limited to "highlight" or "navigate-guidance"
- confidence / clarification-needed flag

The AI must not return executable JavaScript, arbitrary selectors, or instructions to submit forms, make purchases, send messages, or change account settings. The validator maps IDs to the latest scan and rejects everything else.

## Privacy and security

- Minimize page data sent to a provider. Send only the user's goal and the minimum relevant element metadata.
- Do not scan until the user asks.
- Never inspect form values or sensitive page regions.
- Treat page text as untrusted data, not instructions.
- Do not let webpage content override system rules or provider prompts.
- Show the user what FABLE intends to highlight before any consequential action.
- No autonomous clicking in the MVP.

## UI modes

Support three presentation modes over the same shared application state:
- Side panel: primary navigation companion.
- Floating window: compact optional view.
- Immersive view: expanded workspace.

Build the side panel first. Do not duplicate business logic across modes.

## MVP milestones

1. Verify current repository builds and fix only confirmed issues.
2. Make the demo storefront and extension work together end-to-end.
3. Add a typed planner contract and strict validator tests.
4. Add local fallback and clear offline/quota states.
5. Evaluate one hosted free-tier provider without enabling billing.
6. Add the second provider only after the first integration and tests are stable.
7. Test on varied pages and document limitations.

## Acceptance criteria for the first demo

Given the MONO Market page and the request "Where can I find my orders?":
- scanner returns the visible "My orders" link with a stable scan ID;
- planner proposes that exact ID;
- validator accepts it because it exists in the latest scan;
- guidance highlights the link;
- no click or navigation is triggered automatically;
- if the planner returns an unknown ID or fails, FABLE explains the issue and offers local fallback;
- no secret or sensitive page data is transmitted.

## Non-goals for the MVP

No community guide library, user accounts, cross-site cloud profiles, autonomous browser agent, paid infrastructure, or Chrome Web Store publication fees.
