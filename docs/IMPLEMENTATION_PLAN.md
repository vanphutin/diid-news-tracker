# DiiD News Tracker - Controlled Implementation Plan

## 1. Authority

This file controls implementation order and progress. `PROJECT_CONTRACT.md` controls product and architecture decisions. An agent must follow both; neither may be bypassed by inference, convenience, available time, or an unapproved technical preference.

## 2. Current execution state

```text
Approved budget: 62 hours
Current milestone: M12 - HTML Demo Presentation
Current status: COMPLETED
Next eligible milestone: none
```

M11 and M12 were accepted by the user on 2026-08-25. No further milestone is authorized.

## 3. Mandatory state machine

```text
PLANNED
   ↓ explicit user approval
IN_PROGRESS
   ↓ deliverables complete + exit gate passes
AWAITING_REVIEW
   ↓ explicit user acceptance
COMPLETED
   ↓ explicit user approval of next milestone
next milestone IN_PROGRESS
```

Blocked work remains `IN_PROGRESS` with a documented blocker unless the user changes scope. An agent must never mark a milestone complete solely because its timebox expired.

## 4. Global execution rules

1. Execute milestones in order M1 through M11.
2. At most one milestone is `IN_PROGRESS`.
3. Do not create code for a later milestone, including speculative abstractions.
4. Do not replace approved technologies or add infrastructure without explicit approval.
5. Run the nearest `AGENTS.md` verification commands for every changed module.
6. Preserve user changes and unrelated worktree state.
7. Every wire-format change updates all affected module-local schemas, documentation, and compatibility tests together.
8. Every milestone report includes changed files, commands run, test results, limitations, remaining work, and time used versus estimate.
9. A failing mandatory check blocks the exit gate; do not describe the milestone as complete.
10. Do not automatically enter the next milestone after an exit gate passes.

## 5. Milestone schedule (62 hours)

| ID  | Milestone                               | Timebox | Status    |
| --- | --------------------------------------- | ------: | --------- |
| M1  | Workspace Foundation                    |      4h | COMPLETED |
| M2  | Server Event Core                       |      8h | COMPLETED |
| M3  | Extension Tracking Core                 |      8h | COMPLETED |
| M4  | Three Built-in Website Adapters         |      6h | COMPLETED |
| M5  | Durable Delivery and Website Management |      5h | COMPLETED |
| M6  | Dashboard and Realtime                  |      6h | COMPLETED |
| M7  | Article AI Enrichment                   |      3h | COMPLETED |
| M8  | AI-assisted Website Onboarding          |      4h | COMPLETED |
| M9  | Hardening and End-to-end Verification   |      4h | COMPLETED |
| M10 | Packaging, Documentation, and Demo      |      2h | COMPLETED |
| M11 | UX and Data Presentation Upgrade        |      8h | COMPLETED |
| M12 | HTML Demo Presentation                  |      4h | COMPLETED |
|     | **Total**                               | **62h** |           |

## M1 - Workspace Foundation (4h)

### Scope

- Create pnpm workspace for `dnt.server`, `dnt.extension`, and `dnt.client`.
- Add root TypeScript, Prettier, ESLint, test, and build orchestration.
- Scaffold NestJS server, React/Vite client, and Manifest V3 extension shells.
- Add Docker Compose PostgreSQL and environment examples.
- Wire runnable module scripts required by nested `AGENTS.md` files.

### Non-goals

- No domain entities, event ingestion, tracking logic, dashboard features, or OpenAI calls.

### Exit gate

- Clean install succeeds.
- PostgreSQL container becomes healthy.
- All three modules run in development mode.
- Root and module format, lint, typecheck, test, and build commands pass.
- No secret is committed.

## M2 - Server Event Core (8h)

### Scope

- Prisma schema/migrations for installation, article, reading event, and reading session.
- Local server Zod/DTO event schemas.
- `POST /api/events`, `POST /api/events/batch`, session/article queries, health endpoint.
- Transactional append + session projection, idempotency, ordering, pagination, and filters.
- Swagger/OpenAPI and integration tests.

### Exit gate

- Required event chain produces the expected session projection.
- Duplicate event delivery is acknowledged without duplicate duration.
- Database uniqueness and transactional behavior are tested.
- Mandatory server checks pass.

## M3 - Extension Tracking Core (8h)

### Scope

- Installation/session/event identity and sequence management.
- Pure attention state machine.
- Active tab, visibility, window focus, interaction, idle, heartbeat, navigation, and leave signals.
- Local outbound event schemas and minimal diagnostic popup.
- In-memory test transport only; durable delivery belongs to M5.

### Exit gate

- Transition tests cover enter, active, inactive, resume, leave, rapid switching, and duplicate signals.
- Reading attention logic does not depend on a site adapter.
- No OpenAI/database/server-internal imports exist.
- Mandatory extension checks pass.

## M4 - Three Built-in Website Adapters (6h)

### Scope

- Registry and normalized extraction result.
- Extraction strategies and adapters for VnExpress, Dân Trí, and Tuổi Trẻ.
- Sanitized deterministic HTML fixtures and extraction-confidence tests.
- End-to-end connection from extraction to event creation.

### Exit gate

- All three required websites pass fixture tests and manual smoke tests.
- Title, canonical URL, main content, word count, strategy/version, and confidence are produced.
- Tracking core contains no domain-specific branches.

## M5 - Durable Delivery and Website Management (5h)

### Scope

- IndexedDB persist-before-send queue, batch acknowledgement, retry/backoff/jitter.
- Options page and built-in/user-defined website registry.
- Manual website configuration, optional host permission, dynamic content-script registration.
- Test/preview/save/enable, edit/disable/delete, permission revocation flow.

### Exit gate

- Offline events survive service-worker suspension/restart and later flush without duplication.
- Manual website onboarding enforces permission, validation, test, preview, and confidence threshold.
- Built-in websites cannot be deleted; deleting custom config preserves server history.

## M6 - Dashboard and Realtime (6h)

### Scope

- English light SaaS React dashboard.
- Overview, installations, sessions, articles, analytics, detail/timeline views.
- SSE endpoint with RxJS and heartbeat; native EventSource client.
- TanStack Query invalidation/refetch and connection states.

### Exit gate

- New/updated sessions appear without page reload.
- REST/PostgreSQL remains authoritative after disconnect/reconnect.
- Loading, empty, error, disconnected, pending, and failed states are tested.

## M7 - Article AI Enrichment (3h)

### Scope

- Server-only `AiProvider` and OpenAI Responses API adapter.
- Asynchronous PostgreSQL-backed enrichment worker.
- Structured 3-5 sentence summary, category, confidence, retry/status, UI display.

### Exit gate

- Successful enrichment is persisted and shown.
- Invalid key, timeout, disabled AI, and malformed output do not affect ingestion.
- Secrets never reach client/extension/logs.

## M8 - AI-assisted Website Onboarding (4h)

### Scope

- One required and up to two optional sample URLs.
- Deterministic-first analysis and explicit AI consent.
- Bounded sanitized snapshot and website-analysis API.
- Structured non-executable proposal, validation, test, preview, and explicit save/enable.
- Proposal metadata persistence and snapshot disposal.

### Exit gate

- Manual and AI paths converge at the same test/preview gate.
- AI cannot grant permission, run code, mutate config, or enable a website.
- Snapshot privacy exclusions, two-retry limit, confidence thresholds, and failure states are tested.
- Runtime page extraction remains local and deterministic.

## M9 - Hardening and End-to-end Verification (4h)

### Scope

- Multi-tab, rapid switching, idle, abrupt Chrome close, duplicate events, offline delivery, selector failure, AI failure.
- Stale-session reconciliation, CORS, payload limits, structured logging, security/privacy audit.
- Cross-module compatibility and end-to-end smoke tests.

### Exit gate

- All seven real-world scenarios in the assignment have passing evidence or an explicitly documented limitation.
- Full format, lint, typecheck, unit, integration, build, and smoke-test suite passes.

## M10 - Packaging, Documentation, and Demo (2h)

### Scope

- Build extension ZIP artifact; no Web Store publication.
- Vietnamese README with setup, architecture, event model, decisions, completed/unfinished features, limitations, and test evidence.
- Demo seed/fallback and a 5-8 minute video script.

### Exit gate

- Clean-machine-style setup follows README successfully.
- Load-unpacked and ZIP builds work.
- No secrets or private browsing data exist in artifacts.
- Final acceptance contract is traced to evidence.

## M11 - UX and Data Presentation Upgrade (8h)

### Scope

- Responsive dashboard with usable session/article details, search/status/date filters, cursor pagination, human-readable charts, and contextual event timeline.
- Extension popup actions and accurate diagnostics.
- Guided website onboarding with manual/AI steps, inline validation, loading states, actionable errors, visible disabled save gate, and safe edit/delete confirmation.
- Deterministic article-likelihood validation in addition to extraction confidence.
- Regression tests, browser smoke, documentation, artifact rebuild, and Gitflow delivery.

### Exit gate

- Collected fields needed to explain sessions, articles, duration, enrichment, and event transitions are visible or explicitly unavailable.
- Pagination/filter controls work without breaking installation filtering or SSE refetch.
- Website onboarding clearly communicates required input, AI proposal confidence, extraction confidence, and why enablement is blocked.
- Non-article fixtures cannot be enabled solely because a selector returns more than 80 characters.
- Popup offers dashboard/options navigation and reports queue/connection diagnostics accurately.
- Full mandatory quality gate and browser smoke pass.

## M12 - HTML Demo Presentation (4h)

### Scope

- Create a standalone Vietnamese HTML/CSS/JS slide deck aligned with assignment questions 1-5 and the delivered AI value-add.
- Explain the solution, architecture, event/session model, active-duration calculation, realtime flow, resilience scenarios, completed scope, and honest limitations.
- Provide keyboard/click navigation, progress, slide overview, fullscreen support, speaker cues, and responsive 16:9 presentation rendering.
- End with a concise live-demo runbook covering Chrome/Edge installation, tracking, analytics, timeline, AI enrichment, and manual/AI website onboarding.

### Exit gate

- Slide claims trace to repository documentation or implemented behavior and do not claim questions 8-9.
- Deck runs without external dependencies and works at desktop presentation and mobile viewport sizes.
- Keyboard navigation, overview navigation, fullscreen action, progress indicator, and print layout are verified.
- Final slides provide an executable demo sequence and fallback guidance for local-service failure.

## 6. Decision log

| Date       | Decision                                                                                              | Approval      |
| ---------- | ----------------------------------------------------------------------------------------------------- | ------------- |
| 2026-08-24 | Full-stack questions 1-5; AI as value-add                                                             | User approved |
| 2026-08-24 | NestJS + React/Vite + PostgreSQL/Prisma + Manifest V3                                                 | User approved |
| 2026-08-24 | SSE/RxJS realtime; no WebSocket/Redis                                                                 | User approved |
| 2026-08-24 | Module-local schemas; no shared contracts package                                                     | User approved |
| 2026-08-24 | Budget increased to 50 hours                                                                          | User approved |
| 2026-08-24 | Manual and AI-assisted website onboarding with human approval                                         | User approved |
| 2026-08-25 | Add M11 UX/data presentation/article-likelihood maintenance scope and increase total plan to 58 hours | User approved |
| 2026-08-25 | Accept M11 and add a 4-hour M12 standalone HTML demo-presentation deliverable                         | User approved |

## 7. Progress log

| Milestone | Started    | Review requested | Accepted   | Evidence                                                                                                              |
| --------- | ---------- | ---------------- | ---------- | --------------------------------------------------------------------------------------------------------------------- |
| M1        | 2026-08-24 | 2026-08-24       | 2026-08-24 | Frozen install; format, lint, typecheck, 3 tests, 3 builds; dev shells; PostgreSQL healthy                            |
| M2        | 2026-08-24 | 2026-08-24       | 2026-08-24 | Migration applied; format/lint/typecheck/build; 5 tests; HTTP health and OpenAPI smoke                                |
| M3        | 2026-08-24 | 2026-08-24       | 2026-08-24 | 11 extension tests; root 17 tests; format/lint/typecheck and all three builds pass                                    |
| M4        | 2026-08-24 | 2026-08-24       | 2026-08-24 | 3 fixtures and live smokes pass; 20 extension/26 root tests; all module checks/builds pass                            |
| M5        | 2026-08-24 | 2026-08-24       | 2026-08-24 | IndexedDB restart/retry and website gates pass; 25 extension/31 root tests; all builds pass                           |
| M6        | 2026-08-24 | 2026-08-24       | 2026-08-24 | SSE no-reload browser smoke; 37 tests pass, 3 live tests skipped; all checks/builds pass                              |
| M7        | 2026-08-24 | 2026-08-24       | 2026-08-24 | Migration + REST smoke; 48 tests pass, 3 live skipped; all checks and builds pass                                     |
| M8        | 2026-08-24 | 2026-08-24       | 2026-08-24 | Migration/API failure smoke; privacy/retry/gates tested; 53 tests pass, all builds pass                               |
| M9        | 2026-08-24 | 2026-08-24       | 2026-08-24 | Seven scenarios + browser/API/DB smoke; 56 tests pass, 3 live skipped; all builds pass                                |
| M10       | 2026-08-24 | 2026-08-24       | 2026-08-24 | Frozen install, migrations, 56 tests and builds pass; ZIP/privacy audit, demo seed, README, traceability complete     |
| M11       | 2026-08-25 | 2026-08-25       | 2026-08-25 | 57 tests and all checks/builds pass; desktop/mobile browser smoke, article-likelihood regression and UX docs complete |
| M12       | 2026-08-25 | 2026-08-25       | 2026-08-25 | 16-slide standalone deck; desktop/mobile overflow, navigation, overview, notes and console smoke pass                 |
