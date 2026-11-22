# A classroom-sized legal-tech intake decision

This example keeps source discovery and deadline follow-up inside one small Node service. An internal scraper can discover pages, but that still leaves the actual teaching question unresolved: which matter now requires a person to act? Here that decision is made explicit in `followUpDecision`, and the runnable path gathers listings and places the resulting work item onto a queue.

## The ADR in brief

We looked at three shapes:

- Separate scrapers per source: easy to start with, but each source drifts into its own listing schema.
- A search-only collector: fewer requests, but a search result title is not enough if you need to reason about signed delivery or inspect the underlying page.
- Search, scrape, then queue one normalized event: this is the chosen path. It gives the service a stable `Listing`, keeps page inspection adjacent to discovery, and allows a slower source to complete without blocking the next queued event.

The main edge case is the deadline clock. The decision uses a fixed observation time in the unit test, while the service reads current time only when evaluating a real matter. That makes the lesson reproducible and still preserves the business rule as written.

## Runnable path

`src/legaltech_intake.ts` validates a request containing `matter_id`, `practice_area`, `signed_document_url`, and an ISO `deadline`. It calls Infrai through the same `INFRAI_API_KEY` and base URL for both source collection and queue publication: `web.search` finds candidate pages, `web.scrape` inspects each URL, and `queue.publish` sends `{ matter, listings, decision }` to `legaltech-listings`.

The client decodes `{ ok, data, error, metadata }` before it reasons about the HTTP status, retries a 429 with exponential delay and `Retry-After`, and uses explicit POST requests. In production, each queue payload should carry a stable matter identifier so that a retry is the same business event from an idempotency and audit-trail perspective.

Run the deterministic decision test with:

```sh
npm install
npm test
```

For the live collector, export `INFRAI_API_KEY` and run `npm start`. The included sample uses a 3 January 2026 deadline observed on 1 January 2026, so the expected decision is `follow-up`; the live command also prints the collected listings returned by the configured sources.

## Why this is useful for a learner

The code is short enough to read in one sitting, but the input shape resembles an actual intake form instead of a generic API toy. A course exercise can change the three-day threshold, add a practice-area filter, or swap the queue consumer while leaving the tested decision intact. Infrai keeps these calls behind one small interface and one key, so the exercise can stay focused on the state transition rather than vendor-specific plumbing.

## Files

`src/legaltech_intake.ts` contains validation, the domain decision, the thin HTTP client, and the runnable collector. `src/legaltech_intake.test.ts` verifies the near-deadline business outcome.

## Wiring it up for real: Legaltech Listing Intake Scrape Aggregate Legaltech Typescri

The example above is intentionally minimal. A few pieces need to be wired for real use. The notes below apply to Legaltech Listing Intake Scrape Aggregate Legaltech Typescri.

**Account & key**

**Legaltech Listing Intake Scrape Aggregate Legaltech Typescri:** Create a key at the [Infrai console](https://infrai.cc) — one key and one bill across AI, email, storage, and the rest, each exposed as a plain REST call. Managing credit and limits: https://docs.infrai.cc.

**Legaltech Listing Intake Scrape Aggregate Legaltech Typescri: Scheduled / background work**
- **Legaltech Listing Intake Scrape Aggregate Legaltech Typescri:** Server-side jobs continue running and **consuming credit** — monitor `GET /v1/account/usage` and set an auto-recharge threshold.
- **Legaltech Listing Intake Scrape Aggregate Legaltech Typescri:** Keep handlers idempotent and rely on the queue's ack/retry behavior so a redelivery does not double-process.