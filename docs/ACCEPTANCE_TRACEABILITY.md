# Acceptance traceability

| Acceptance requirement                                               | Implementation/evidence                                                     | Status                         |
| -------------------------------------------------------------------- | --------------------------------------------------------------------------- | ------------------------------ |
| Supported article opens a distinct session                           | Extension tracking core, three adapters, event API integration              | Complete                       |
| URL/domain/title/content/start/end/activity collected                | Local schemas, extraction fixtures, reading-event persistence               | Complete                       |
| Four required event types                                            | Attention/tracking transition tests and PostgreSQL event timeline           | Complete                       |
| Active duration uses attention signals                               | Active tab, visibility, focus, interaction, heartbeat and idle tests        | Complete                       |
| Multiple tabs remain independent                                     | Multi-tab same-URL test uses different session IDs                          | Complete                       |
| Duplicate delivery is idempotent                                     | DB uniqueness, duplicate API acknowledgement and durable-delivery test      | Complete                       |
| Offline events survive worker restart                                | IndexedDB persist-before-send and restarted-store test                      | Complete                       |
| Missing leave is reconciled                                          | Stale session service and DB smoke: `TIMED_OUT` at `lastActivityAt`         | Complete                       |
| Dashboard filters installation and shows analytics/timeline/realtime | Browser E2E with connected SSE and REST-backed views                        | Complete                       |
| AI summary/category/confidence                                       | PostgreSQL worker, strict output validation, persisted status and UI states | Complete when AI is configured |
| Manual and AI website onboarding                                     | Shared permission/test/preview/explicit enable gate and privacy tests       | Complete                       |
| AI failures do not affect ingestion                                  | Disabled/key/timeout/malformed-output tests and API smoke                   | Complete                       |
| Local Docker Compose setup                                           | PostgreSQL health, three applied migrations and README steps                | Complete                       |
| Load-unpacked and ZIP artifact                                       | `dnt.extension/dist` build and verified ZIP with root manifest              | Complete                       |

## Final verification commands

```powershell
pnpm install --frozen-lockfile
pnpm docker:up
pnpm --filter @dnt/server prisma:deploy
pnpm check
pnpm package:extension
```

See `HARDENING_EVIDENCE.md` for the seven real-world scenarios from question 5 and documented limitations.

## M11 UX and validation evidence

- Dashboard exposes searchable/filterable cursor pages, article/session details and contextual event timelines; browser smoke covers desktop data views and a 390px viewport without horizontal document overflow.
- Extension popup reports backend/queue/last-event diagnostics and links to dashboard/options.
- Website onboarding distinguishes AI proposal, extraction confidence and deterministic article likelihood; a regression test rejects long non-article content without article evidence.
