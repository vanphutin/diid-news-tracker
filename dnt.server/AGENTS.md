# Agent instructions (scope: dnt.server)

## Scope

- Applies to: `dnt.server/` and subdirectories.
- Languages/tooling: TypeScript, NestJS, Prisma, PostgreSQL, Zod, OpenAI SDK, RxJS, pnpm, Prettier, ESLint, Jest/Vitest.

## Architecture

- Style: modular layered architecture.
- Organize by feature (`events`, `sessions`, `articles`, `analytics`, `realtime`, `ai`, `health`).
- Within a feature, keep controllers/transports thin, application services explicit, domain logic framework-independent, and Prisma/OpenAI/SSE code in adapters.
- Repository interfaces belong with the application/domain side; Prisma implementations belong in infrastructure.
- Keep authoritative inbound request and outbound response schemas/DTOs inside this module, close to their transport boundary.

## Boundaries

- Controllers validate/map input and delegate; they do not contain duration, idempotency, or projection algorithms.
- Domain/core must not import NestJS, Prisma, OpenAI SDK, HTTP, or SSE types.
- Only this module may access PostgreSQL and `OPENAI_API_KEY`.
- Event insertion and session projection updates that must agree belong in one database transaction.
- Enrichment never runs inside the ingestion transaction or blocks an ingestion response.
- `event_id` and `(session_id, sequence)` uniqueness must be database-enforced as well as handled in application logic.
- Never log API keys or full article content.
- SSE publishes change notifications; REST/PostgreSQL remains authoritative.
- Do not add WebSocket, Redis, BullMQ, authentication, microservices, or cloud-specific infrastructure without explicit approval.
- Do not create or import a shared contracts workspace package. Coordinate wire changes with the extension/client local schemas, documentation, and compatibility tests.
- AI-assisted website analysis accepts only bounded sanitized structural data and returns a structured, non-executable proposal.
- Persist analysis metadata/proposal, not the sanitized snapshot. Enforce at most two bounded retries and never let analysis failure affect ingestion.
- Validate proposed domains, URL patterns, selectors, confidence, and forbidden targets. The server cannot grant permission or enable an extension website.

## Testing requirements

- Unit-test duration projection, transitions, deduplication, timeout reconciliation, and AI-output validation.
- Integration-test single/batch ingestion, duplicate delivery, querying, and AI failure isolation.
- A bug in projection/idempotency requires a regression test.

## Commands

- Format: `pnpm format`
- Lint: `pnpm lint`
- Typecheck: `pnpm typecheck`
- Test: `pnpm test`

## Verifiable config

```codex-guidelines
{
  "version": 1,
  "format": {
    "autofix": true,
    "commands": ["pnpm format"],
    "windows": [],
    "posix": []
  },
  "lint": {
    "commands": ["pnpm lint", "pnpm typecheck"],
    "windows": [],
    "posix": []
  },
  "test": {
    "commands": ["pnpm test"],
    "optional": false,
    "windows": [],
    "posix": []
  },
  "rules": {
    "forbid_globs": [],
    "forbid_regex": [
      {
        "pattern": "OPENAI_API_KEY\\s*=\\s*['\\\"][^'\\\"]+",
        "message": "Never hard-code OpenAI credentials."
      },
      {
        "pattern": "@(WebSocketGateway|SubscribeMessage)",
        "message": "Realtime transport is approved as SSE, not WebSocket."
      }
    ]
  }
}
```
