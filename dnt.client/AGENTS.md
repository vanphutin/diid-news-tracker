# Agent instructions (scope: dnt.client)

## Scope

- Applies to: `dnt.client/` and subdirectories.
- Languages/tooling: TypeScript, React, Vite, TanStack Query, Tailwind/shadcn, Recharts, Zod, pnpm, Prettier, ESLint, Vitest.

## Architecture

- Style: feature-oriented modular layered frontend.
- Keep API clients and SSE connection logic outside presentational components.
- Use TanStack Query for server state and local component state only for presentation/interactions.
- Organize primary features as overview, sessions, articles, and timeline.
- Keep API-response, query, and SSE-notification schemas local to this module, close to API/SSE adapters.

## Boundaries

- PostgreSQL/REST responses are authoritative; do not derive canonical session duration from SSE messages in the client.
- SSE notifications invalidate/refetch relevant TanStack Query keys.
- Use native `EventSource` and show connection health; do not introduce WebSocket without approval.
- Never call OpenAI, access database drivers, or import server internals.
- Never expose or request `OPENAI_API_KEY`.
- Filter data by `installation_id`; do not add login/authentication UI.
- UI copy is English and uses an accessible light SaaS/analytics visual style.
- Provide loading, empty, error, disconnected, enrichment-pending, and enrichment-failed states.
- Do not silently fabricate analytics when data is missing.
- Do not create or import a shared contracts workspace package. Mirror documented server responses locally and cover compatibility with tests.

## Testing requirements

- Unit-test formatters and nontrivial data transformations.
- Component-test filters, query states, SSE invalidation, timeline ordering, and AI failure/pending states.
- Prefer accessible roles and labels so tests reflect user-visible behavior.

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
    "forbid_globs": ["**/.env", "**/.env.*"],
    "forbid_regex": [
      {
        "pattern": "OPENAI_API_KEY|sk-[A-Za-z0-9_-]{10,}",
        "message": "AI credentials are server-only and forbidden in client code."
      },
      {
        "pattern": "new WebSocket\\(",
        "message": "Approved dashboard realtime transport is SSE/EventSource."
      },
      {
        "pattern": "from ['\\\"]@prisma",
        "message": "The client must not depend on persistence implementation."
      }
    ]
  }
}
```
