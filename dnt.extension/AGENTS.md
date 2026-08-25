# Agent instructions (scope: dnt.extension)

## Scope

- Applies to: `dnt.extension/` and subdirectories.
- Languages/tooling: TypeScript, React, Vite, Chrome Manifest V3, IndexedDB, Zod, pnpm, Prettier, ESLint, Vitest.

## Architecture

- Style: modular layered architecture adapted to a browser extension.
- Content scripts own article detection/extraction and page attention signals.
- The attention state machine is pure TypeScript and independent of Chrome APIs.
- The background service worker owns durable queuing and delivery, not the canonical reading-session projection.
- Domain adapters implement VnExpress, Dân Trí, and Tuổi Trẻ extraction; a bounded generic adapter is fallback only.
- Keep outbound event schemas and server-response schemas local to this module, close to queue/delivery boundaries.
- Resolve supported sites through a registry containing built-in and user-defined configurations; do not branch on domains inside tracking core.
- Request optional host permission and dynamically register/unregister content scripts when a user enables/disables a custom website.
- Extraction order is JSON-LD/semantic data, configured selectors, custom adapter when required, then bounded generic fallback.

## Boundaries

- Never include OpenAI credentials or call OpenAI directly.
- Never access PostgreSQL or server implementation modules.
- Do not store the delivery queue only in memory or service-worker globals; Manifest V3 workers can be suspended.
- Persist before send, acknowledge `accepted` and `duplicates`, and retry unacknowledged events with bounded exponential backoff and jitter.
- Generate a separate session per tab/document lifecycle.
- Emit state-transition events once; do not emit duplicates because multiple browser signals report the same transition.
- Compute attention from active tab, visibility, window focus, recent interaction, heartbeat, and configurable idle timeout.
- Do not claim that the heuristic proves human attention.
- Only track configured allowed domains. Do not collect unrelated browsing data.
- Do not create or import a shared contracts workspace package. Mirror the documented server wire format locally and cover compatibility with tests.
- Never allow executable code in website configuration. Validate domain/origin, URL pattern, selectors, permission state, extracted length, and confidence.
- Low-confidence extraction must be observable and must not silently enqueue untrusted content for AI enrichment.
- Add-website authoring has two paths only: manual configuration or AI-assisted proposal. Both require permission, local validation, test, preview, and explicit `Save & Enable`.
- Require one sample article URL and allow up to two additional samples. Never enable a proposal that fails any sample test or scores below `0.75`.
- Never auto-apply an AI proposal or silently transmit page data. Obtain explicit consent and send only a bounded sanitized snapshot to the server.
- On runtime extraction failure, keep URL/title tracking with `EXTRACTION_FAILED`, skip enrichment, and surface edit/re-analysis; do not call AI per page view.
- Built-in website definitions cannot be deleted. Deleting a user-defined site preserves server history and offers to revoke its host permission.

## Testing requirements

- Unit-test every attention-state transition and duplicate-signal scenario.
- Test multi-tab, rapid switching, idle/resume, missing leave, offline queue, retry, and deduplication behavior.
- Store sanitized HTML fixtures for each supported extractor; do not fetch live websites in deterministic unit tests.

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
        "message": "AI credentials are server-only and forbidden in extension code."
      },
      {
        "pattern": "from ['\\\"]@prisma",
        "message": "The extension must not depend on persistence implementation."
      }
    ]
  }
}
```
