# Dashboard and Realtime

The English light SaaS dashboard reads authoritative state through REST endpoints for installations, sessions, articles, analytics, and session timelines. Every request can be scoped by `installationId` where applicable.

`GET /api/realtime/events` is a Server-Sent Events stream backed by an in-process RxJS publisher. It emits `session-changed` notifications after successful non-duplicate ingestion and a heartbeat every 15 seconds. An optional `installationId` query parameter filters notifications.

The browser uses native `EventSource`. A notification never mutates canonical dashboard entities or calculates reading duration. It invalidates the relevant TanStack Query keys, which refetch REST/PostgreSQL state. EventSource reconnect behavior therefore cannot corrupt or replace authoritative state.

The dashboard exposes connecting, connected, and disconnected realtime states, and loading, empty, and error REST states. Article-enrichment pending and failed states belong to M7 because enrichment fields do not exist yet.

M11 adds responsive navigation/cards, human-readable chart axes, title/domain search, session status/date filters, cursor next/previous controls, article details with content/enrichment/session aggregates, and a timeline that exposes browser/server timestamps, attention state, reason, interaction, and active segment duration.
