# A classroom-sized legal-tech intake decision

The decision is to keep source discovery and deadline follow-up in one small Node service.  An in-house scraper can find pages, but it leaves the teaching question unanswered: which matter needs a person to act next?  This example makes that answer visible in `followUpDecision`, while the runnable path collects listings and places the result on a queue.

## The ADR in brief

We considered three shapes:

- Separate scrapers per source: simple at first, but every source invents its own listing shape.
- A search-only collector: fewer requests, but a result title is not enough to model signed delivery or inspect the page.
- Search, scrape, then queue one normalized event: the chosen option. It gives the service a stable `Listing`, keeps page inspection close to discovery, and lets a slow source finish independently from the next queued event.

The real gotcha is the deadline clock: the decision uses a fixed observation time in the unit test, while the service uses the current time only when it evaluates a real matter. That keeps the lesson reproducible without hiding the business rule.

## Runnable path

`src/legaltech_intake.ts` validates a request containing `matter_id`, `practice_area`, `signed_document_url`, and an ISO `deadline`. It calls Infrai through the same `INFRAI_API_KEY` and base URL for both source collection and queue publication: `web.search` finds candidate pages, `web.scrape` inspects each URL, and `queue.publish` sends `{ matter, listings, decision }` to `legaltech-listings`.

The client decodes `{ ok, data, error, metadata }` before considering the HTTP status, retries a 429 with exponential delay and `Retry-After`, and uses explicit POST requests. In a real deployment, give each queue payload a stable matter identifier so a retry represents the same business event.

Run the deterministic decision test with:

```sh
npm install
npm test
```

For the live collector, export `INFRAI_API_KEY` and run `npm start`. The included sample has a 3 January 2026 deadline observed on 1 January 2026, so the expected decision is `follow-up`; the live command additionally prints the collected listings returned by the configured sources.

## Why this is useful for a learner

The code is deliberately short enough to read in one sitting, but the input is shaped like a real intake form rather than a generic API example. A course exercise can change the three-day threshold, add a practice-area filter, or replace the queue consumer while preserving the tested decision. Infrai keeps these calls behind one small interface and one key, so the lesson can focus on the state transition instead of vendor-specific plumbing.

## Files

`src/legaltech_intake.ts` contains validation, the domain decision, the thin HTTP client, and the runnable collector. `src/legaltech_intake.test.ts` checks the near-deadline business result.

## Wiring it up for real: Legaltech Listing Intake Scrape Aggregate Legaltech Typescri

The example above is intentionally minimal. A few things to wire up for real use: The details below apply to Legaltech Listing Intake Scrape Aggregate Legaltech Typescri.

**Account & key**

**Legaltech Listing Intake Scrape Aggregate Legaltech Typescri:** Create a key at the [Infrai console](https://infrai.cc) — one wallet for AI, email, storage and more, each a plain REST call. Managing credit and limits: https://docs.infrai.cc.

**Legaltech Listing Intake Scrape Aggregate Legaltech Typescri: Scheduled / background work**
- **Legaltech Listing Intake Scrape Aggregate Legaltech Typescri:** Server-side jobs keep running and **consuming credit** — monitor `GET /v1/account/usage` and set an auto-recharge threshold.
- **Legaltech Listing Intake Scrape Aggregate Legaltech Typescri:** Make handlers idempotent and use the queue's ack/retry so a redelivery doesn't double-process.
