# Reading Event Wire Specification

This document coordinates the module-local event schemas in `dnt.extension` and `dnt.server`. It is documentation, not a shared code package.

## Version 1

Every event contains `schemaVersion: 1`, UUID values for `eventId`, `sessionId`, and `installationId`, a non-negative per-session `sequence`, an ISO-8601 `occurredAt`, page identity, and browser attention observations.

Allowed event types are `PAGE_ENTER`, `PAGE_ACTIVE`, `PAGE_INACTIVE`, and `PAGE_LEAVE`.

- `PAGE_ENTER` starts one tab/document lifecycle at sequence `0`.
- `PAGE_ACTIVE` observes the transition into estimated active attention.
- `PAGE_INACTIVE` observes the transition out of estimated active attention.
- `PAGE_LEAVE` closes the lifecycle. Missing leave is not fabricated by the extension and is reconciled by the server timeout policy.

Active attention requires the tab to be active, the document to be visible, the Chrome window to be focused, and the idle timeout not to have elapsed. Repeated browser signals that do not change this derived state emit no additional transition event.

Article content is optional and is normally included only on `PAGE_ENTER`. M3 emits page identity only; extraction content is added by the website-adapter milestone.

Extension delivery persists every event to IndexedDB before attempting `POST /api/events/batch`. `accepted`, `duplicates`, and explicit `rejected` acknowledgements remove corresponding queue entries. Network and unacknowledged failures retain events for bounded exponential backoff with jitter; a periodic Chrome alarm resumes flushing after service-worker suspension.
