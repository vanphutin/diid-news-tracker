# Repository agent contract

## Authority and scope

- This file applies to the entire repository. Nested `AGENTS.md` files add module-specific rules.
- `docs/PROJECT_CONTRACT.md` is the source of truth for approved product scope, architecture, data ownership, and acceptance criteria.
- `docs/IMPLEMENTATION_PLAN.md` is the source of truth for milestone order, timeboxes, current execution state, entry criteria, and exit gates.
- Explicit user instructions take precedence. Otherwise, agents must not reinterpret, broaden, or replace approved decisions.
- A change to an approved decision requires an explicit user approval and an update to `docs/PROJECT_CONTRACT.md` in the same change.

## Execution-control protocol

- Before making implementation changes, read `docs/PROJECT_CONTRACT.md`, `docs/IMPLEMENTATION_PLAN.md`, and the nearest nested `AGENTS.md` completely.
- Work only on the milestone explicitly marked `IN_PROGRESS` in `docs/IMPLEMENTATION_PLAN.md` and explicitly authorized by the user.
- If no milestone is `IN_PROGRESS`, do not start implementation. Report that approval is required.
- Do not start, pre-build, scaffold, refactor for, or opportunistically implement a later milestone.
- At most one milestone may be `IN_PROGRESS`.
- Timeboxes are planning constraints, not permission to omit exit-gate requirements or fabricate completion.
- A milestone is complete only after every required deliverable and exit-gate check passes. Partial completion must be reported as partial.
- After completing a milestone, stop and report evidence. Do not advance to the next milestone until the user explicitly approves it.
- Update milestone status in `docs/IMPLEMENTATION_PLAN.md` in the same change that starts or completes a milestone.
- If implementation reveals a conflict, ambiguity, or necessary scope change, stop and use the decision-change protocol. Do not silently choose a new architecture.
- Record material deviations and user-approved changes in the plan's decision log.

## Approved product

- Build questions 1-5 of the DiiD full-stack assignment.
- Add AI only in two approved, failure-isolated roles: asynchronous article summary/category enrichment and human-approved website-configuration proposals. AI must not extract every runtime page or execute generated code.
- Run locally with Docker Compose. Do not add cloud deployment unless explicitly requested.
- Support Chrome load-unpacked development and a ZIP build artifact. Do not publish to Chrome Web Store.
- Dashboard UI is English, light SaaS/analytics style. README and explanatory documentation are Vietnamese.
- Identify browser installations with `installation_id`; do not add authentication.

## Approved stack

- pnpm workspaces and TypeScript.
- Chrome Extension Manifest V3.
- NestJS server, PostgreSQL, and Prisma.
- React + Vite dashboard, TanStack Query, Tailwind/shadcn, and Recharts.
- Module-local Zod schemas and TypeScript DTOs. Do not create a shared contracts package.
- SSE for server-to-dashboard realtime notifications.
- IndexedDB for the extension's durable offline event queue.
- OpenAI Responses API behind a server-side provider interface.
- A PostgreSQL-backed lightweight enrichment worker; no Redis or BullMQ.

## Architecture invariants

- Use modular layered architecture: interface/controller -> application -> domain/core -> infrastructure adapters.
- Domain/core must not import NestJS, Prisma, React, Chrome APIs, or OpenAI SDK types.
- Wire-format definitions live inside each consuming codebase (`dnt.extension`, `dnt.server`, and `dnt.client`).
- Extension and client must not import server internals. Keep their boundary schemas local and synchronized through documented API/event specifications and cross-module tests.
- Only the server owns persistence, session projection, AI credentials, and OpenAI calls.
- PostgreSQL and REST query responses are authoritative. SSE is a change notification, not a durable data source.
- Store an append-only event log and a query-oriented session projection. Do not replace this with aggregate-only storage or full event sourcing.
- AI enrichment must be asynchronous and failure-isolated. Event ingestion must work when AI is disabled or unavailable.
- Secrets belong only in server environment variables. Never expose `OPENAI_API_KEY` to the client, extension, logs, fixtures, or commits.

## Reading-event invariants

- Required event types are `PAGE_ENTER`, `PAGE_ACTIVE`, `PAGE_INACTIVE`, and `PAGE_LEAVE`.
- `event_id` is globally unique and is the idempotency key.
- `(session_id, sequence)` is unique and preserves per-session ordering.
- Each tab/document reading lifecycle has its own `session_id`; two tabs on the same URL are separate sessions.
- Reading time is the sum of active segments, never simply `leaveAt - enterAt`.
- Active attention requires an active tab, visible document, focused window, and no idle timeout.
- Browser timestamps are untrusted observations; the server must also persist `received_at`.
- Duplicate delivery is a successful delivery outcome and must never double-count duration.
- Missing `PAGE_LEAVE` is reconciled using the last activity/heartbeat and a timeout status.
- Article content is normally sent on `PAGE_ENTER`, not repeated on every heartbeat.

## Realtime invariants

- Use SSE at `GET /api/realtime/events`, filtered by `installation_id` where applicable.
- Use an in-process RxJS event publisher for the approved single-server local scope.
- The client uses `EventSource`; notifications invalidate/refetch TanStack Query data.
- Do not replace SSE with WebSocket or add Redis, Kafka, NATS, or PostgreSQL LISTEN/NOTIFY without explicit approval.
- SSE payloads must not become the sole source of dashboard state.

## Scope guardrails

- Do not add authentication, microservices, cloud deployment, Chrome Web Store publishing, Redis, or BullMQ.
- Do not implement assignment questions 8-9.
- Do not build a general-purpose scraper; use three domain adapters plus a bounded generic fallback.
- Do not add dependencies, infrastructure, abstractions, or design patterns without a current requirement.
- Preserve the approved 50-hour delivery budget: prioritize an end-to-end vertical slice, demonstrable failure handling, and only explicitly approved AI-assisted capabilities.

## Required engineering behavior

- A wire-format change must update the local runtime schemas/types in every affected module, the API/event documentation, and cross-module compatibility tests in the same change set.
- Validate all external inputs at boundaries; never trust extension payloads.
- Make ingestion retry-safe and transactional where event insertion and session projection must agree.
- Keep article enrichment out of the ingestion transaction.
- Add tests for changed state transitions, duration rules, idempotency, extraction, or API behavior.
- Document material limitations honestly; do not claim perfect measurement of human attention.
- Before finishing a change, follow the nearest nested `AGENTS.md` and run its verifiable commands.

## Decision-change protocol

When a requested implementation conflicts with this contract:

1. Stop before implementing the conflicting part.
2. Name the exact invariant and affected modules.
3. Explain the trade-off and propose the smallest compliant option.
4. Change the decision only after explicit user approval.
5. Update this file and `docs/PROJECT_CONTRACT.md` before or with the implementation.
