# M9 - Hardening and end-to-end evidence

## Seven real-world scenarios from question 5

|   # | Scenario                                    | Handling                                                                                                                                                                                              | Evidence                                                                                                                         |
| --: | ------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
|   1 | Multiple tabs open concurrently             | `TrackingCore` owns an independent session per tab/document lifecycle.                                                                                                                                | `tracking-core.spec.ts`: two tabs on the same URL produce different session IDs.                                                 |
|   2 | Continuous tab switching                    | Attention transitions are state-based and duplicate signals do not emit duplicate events.                                                                                                             | `tracking-core.spec.ts` rapid switching and `attention-tracker.spec.ts` duplicate inactive/resume signals.                       |
|   3 | Tab stays open without interaction          | Heartbeat crosses the idle threshold and emits `PAGE_INACTIVE`; a later interaction resumes with `PAGE_ACTIVE`.                                                                                       | `attention-tracker.spec.ts`: idle heartbeat and interaction recovery.                                                            |
|   4 | Chrome closes abruptly without `PAGE_LEAVE` | PostgreSQL reconciliation times out stale `ACTIVE`/`INACTIVE` sessions. It closes at `lastActivityAt` and never counts the unknown wall-clock interval.                                               | `session-reconciliation.spec.ts` plus PostgreSQL smoke: `TIMED_OUT`, `STALE_SESSION_TIMEOUT`, and `ended_at = last_activity_at`. |
|   5 | Extension delivers one event repeatedly     | `event_id` and `(session_id, sequence)` are database unique; duplicate delivery is acknowledged and does not change duration.                                                                         | `events.integration.spec.ts` and `durable-delivery.spec.ts`.                                                                     |
|   6 | Internet connection is lost                 | IndexedDB persists before send. Bounded exponential retry survives a service-worker restart and accepted/duplicate acknowledgements remove the queued item.                                           | `durable-delivery.spec.ts`: offline first worker, persisted retry metadata, successful second worker.                            |
|   7 | Website HTML structure changes              | Failed/low-confidence extraction keeps URL/title history, adds `EXTRACTION_FAILED`, omits article content, and therefore skips AI enrichment. The user can edit/re-analyze the website configuration. | `extraction-to-tracking.spec.ts`: changed layout produces no `article` payload.                                                  |

## HTTP, security, and privacy checks

- JSON parser accepts the approved event envelope up to 600 KB. A 150 KB request reaches validation (`400`), while a 650 KB request is rejected by the parser (`413`).
- CORS emits `Access-Control-Allow-Origin` for the configured dashboard origin. An unlisted origin receives no allow-origin header.
- Structured request logs contain only event name, method, matched route, status, and duration. Request bodies, article content, snapshots, credentials, and API keys are excluded.
- Event, website-analysis, AI output, and dashboard REST boundaries use local DTO/Zod validation. No shared contracts package or server-internal imports were introduced.
- OpenAI credentials remain server-only. Repository rules reject credential-like literals in client/extension code.
- Website snapshots exclude form controls, scripts, iframes, full HTML, form values, cookies, browser/storage data, and unrelated origins; snapshots are not persisted.
- The approved AI category allowlist is `Technology`, `Economy`, `Politics`, `Sports`, `Education`, `Health`, `Entertainment`, and `Others`.

## End-to-end smoke

- Docker PostgreSQL is healthy and all three migrations are applied.
- Server health, REST queries, SSE connection, installation filter, overview analytics, articles, AI states, and timeline render in the local dashboard.
- The browser showed realtime status `connected`; PostgreSQL/REST remained authoritative.
- The extension production build contains the three built-in adapters and the manual/AI onboarding options page.

## Honest limitations

- Chrome abrupt-close behavior is verified through the server's persisted stale-session seam and database smoke, not by force-killing the user's real Chrome profile.
- Deterministic adapter fixtures run on every test. The three public-site live smoke tests are opt-in because publisher HTML and network availability are unstable.
- The local single-server design uses in-process RxJS SSE notifications. Multi-instance delivery is intentionally outside the approved scope.
- Active reading time remains an attention heuristic, not proof that a person read or understood the content.
