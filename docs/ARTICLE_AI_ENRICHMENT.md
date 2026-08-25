# Article AI enrichment

Article enrichment is an asynchronous, server-only value-add. Event ingestion persists an article and marks eligible content `PENDING`; it never waits for OpenAI. A lightweight worker claims persisted rows, calls the OpenAI Responses API through `AiProvider`, validates strict structured output, and persists a 3-5 sentence summary, configured category, and confidence.

## Configuration

- `AI_ENRICHMENT_ENABLED=true` enables new enrichment jobs when a server-side key is present.
- `OPENAI_API_KEY` is read only by `dnt.server` and must never be committed or sent to the client/extension.
- `OPENAI_MODEL` defaults to `gpt-5-mini`.
- `AI_CATEGORIES` is a comma-separated allowlist.
- `AI_POLL_INTERVAL_MS` defaults to 5000.

Invalid keys, timeouts, malformed output, and provider errors are stored as a generic failure without logging article content or credentials. One bounded retry is allowed (two total attempts). PostgreSQL remains authoritative; the dashboard only renders persisted `DISABLED`, `PENDING`, `PROCESSING`, `COMPLETED`, or `FAILED` status.
