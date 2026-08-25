# DiiD News Tracker - Approved Project Contract

## 1. Purpose

This document records the decisions explicitly approved before implementation. It prevents implementation agents from silently changing scope or architecture. It is normative: code and plans must conform to it unless the user explicitly approves a change.

## 2. Outcome

Deliver an end-to-end local system that collects, stores, and presents Chrome news-reading activity for:

1. `vnexpress.net`
2. `dantri.com.vn`
3. `tuoitre.vn`

The full-stack assignment questions 1-5 are required. AI adds value through article summary/category enrichment and human-approved website-configuration proposals only.

Approved implementation budget: 58 hours. The original assignment scope was completed in 50 hours; the user explicitly approved an additional 8-hour M11 maintenance milestone for UX, data presentation, and deterministic article-likelihood validation. This budget change does not authorize unrelated product features.

## 3. Acceptance contract

The system is accepted when all of the following are true:

- Opening a supported article creates a distinct reading session.
- URL, domain, title, main content, start/end observations, active duration, and activity state are collected.
- All four required event types are produced and persisted.
- Tab switching, page visibility, window focus, user interaction, heartbeat, and idle timeout affect active duration correctly.
- Multiple tabs have independent sessions.
- Duplicate events do not create duplicate rows or double-count duration.
- Extension events survive server/network outages in IndexedDB and retry safely.
- Sessions without `PAGE_LEAVE` are timed out using the last reliable activity observation.
- Dashboard filters by `installation_id` and shows articles, sessions, active duration, event timeline, realtime updates, and basic analytics.
- New articles are summarized in 3-5 sentences and assigned a configured category with confidence when AI is enabled.
- A user can add a website manually or request AI-assisted analysis, test the proposal on 1-3 sample URLs, preview extraction, and explicitly save/enable it.
- AI failure never prevents event ingestion, storage, querying, or dashboard operation.
- The project runs locally with Docker Compose and documented commands.
- The extension can be loaded unpacked and built into a ZIP artifact without Web Store publication.
- Dashboard session/article views expose the collected context needed to explain duration and event transitions, with usable filtering and pagination.
- Extension popup links to the dashboard and website management; website onboarding presents a guided, accessible analyze/test/preview/save flow with actionable validation errors.
- Custom website enablement requires both successful extraction and deterministic article-likelihood evidence; AI confidence alone is insufficient.

## 4. Authoritative domain semantics

### Reading session

A reading session is one article-document lifecycle in one browser tab. Reload or navigation creates a new session. Two tabs showing the same canonical article are separate sessions.

### Active reading time

Active reading time is an estimate, not proof of human attention. It is the sum of intervals for which all required attention signals are true:

- the tab is active;
- the document is visible;
- the Chrome window is focused; and
- the configured idle timeout has not elapsed.

`ended_at - started_at` must not be used as reading time.

### Events

Events are append-only observations. The session table is a projection derived from them for efficient queries. At minimum, every event has:

- schema version;
- unique `event_id`;
- `event_type`;
- `session_id`;
- `installation_id`;
- per-session `sequence`;
- client `occurred_at`;
- page identity; and
- browser/attention state relevant to that event.

The server adds `received_at`. A duplicate `event_id` is acknowledged as already delivered.

## 5. Module ownership

| Module          | Owns                                                                                                      | Must not own                                        |
| --------------- | --------------------------------------------------------------------------------------------------------- | --------------------------------------------------- |
| `dnt.extension` | extraction, attention state, session/event creation, offline queue/delivery, local outbound-event schemas | database, OpenAI, authoritative projection          |
| `dnt.server`    | authoritative API/event validation, persistence, idempotency, projections, REST, SSE, AI worker           | browser attention detection, dashboard presentation |
| `dnt.client`    | local API/SSE response schemas, queries, filters, visualizations, SSE invalidation                        | database access, AI calls, session calculation      |

### Website extensibility

Website support is registry-driven rather than hard-coded into the tracking core:

- Built-in configurations/adapters cover VnExpress, Dân Trí, and Tuổi Trẻ.
- User-defined website configurations are stored in `chrome.storage.local` and may provide URL patterns and safe CSS selectors.
- New origins require explicit Chrome optional host permission and dynamic content-script registration.
- Extraction uses a bounded pipeline: JSON-LD/semantic data, configured selectors, a custom domain adapter when required, then a generic fallback.
- Every strategy returns the same module-local `ArticleExtractionResult` shape with extractor name/version/strategy and confidence.
- Configuration must never accept executable JavaScript. Validate domains, URL patterns, selectors, permissions, result length, and confidence.
- Extraction failure or low confidence must be observable and must not silently send low-quality content to AI enrichment.
- Adding a configurable website must not require changes to attention tracking, event creation, delivery, server projection, or dashboard code.
- Built-in websites cannot be deleted but may be disabled. User-defined websites may be edited, disabled, or deleted.
- Deleting a website configuration does not delete reading history; the extension offers to revoke its optional host permission.
- A website requires one sample article URL and accepts up to two additional sample URLs for generalization tests.
- Configuration states are `DRAFT`, `PERMISSION_REQUIRED`, `ANALYZING_LOCAL`, `AI_CONSENT_REQUIRED`, `ANALYZING_AI`, `READY_FOR_TEST`, `TEST_FAILED`, `ENABLED`, and `ANALYSIS_FAILED`.
- Enablement requires a successful local extraction test, a preview, and explicit `Save & Enable` confirmation.
- Initial confidence policy: `>= 0.75` passes, `0.50-0.74` warns and cannot yet be enabled, and `< 0.50` fails.
- When extraction later fails, retain URL/title session history with `EXTRACTION_FAILED`, skip AI enrichment, and offer edit/re-analysis. Never invoke AI extraction on every page view.

## 6. Approved APIs

Required:

- `POST /api/events`
- `GET /api/sessions`
- `GET /api/articles`

Approved additions:

- `POST /api/events/batch`
- `GET /api/sessions/:id`
- `GET /api/articles/:id`
- `GET /api/analytics/overview`
- `GET /api/installations`
- `GET /api/realtime/events`
- `GET /api/health`
- `POST /api/articles/:id/enrichment/retry`

API additions are allowed only when required by an accepted use case. Existing schemas must not be changed solely for implementation convenience.

## 7. AI contract

- Use the OpenAI Responses API from the server only.
- Access it through an `AiProvider` abstraction.
- Read `OPENAI_API_KEY` and `OPENAI_MODEL` only from server environment configuration.
- Support `AI_ENABLED=false`.
- Request and validate structured output containing a 3-5 sentence summary, one category, and confidence.
- Allowed categories: Technology, Economy, Politics, Sports, Education, Health, Entertainment, Others.
- Do not enable web search for enrichment; the article title/content is the evidence boundary.
- Persist provider, model, prompt version, status, attempts, and last error.
- Use bounded retries. Do not retry indefinitely.

### AI-assisted website onboarding

- The add-website UI offers exactly two authoring paths: manual configuration and `Analyze with AI`.
- Run deterministic local analysis first. Offer AI when local confidence is insufficient or the user explicitly requests it.
- Before transmission, show what sanitized page data will be sent and require explicit consent.
- Send only bounded sanitized metadata, JSON-LD, headings, candidate containers, CSS paths, text samples, paragraph counts, and link-density signals.
- Never send cookies, browser history, extension storage, local/session storage, credentials, form values, scripts, iframes, hidden inputs, or unrelated page data.
- AI produces a structured `WebsiteExtractionProposal`: domain, URL patterns, allowed selectors, strategy, confidence, and warnings.
- AI must never produce executable JavaScript, automatically enable a site, grant permissions, or mutate an active configuration.
- Validate the proposal on the server and again in the extension; then test it against the supplied sample URL(s).
- The user must inspect the preview and explicitly select `Save & Enable`.
- Allow at most two bounded AI retries per analysis.
- Persist proposal, model, prompt/config version, confidence, status, and error. Discard the sanitized snapshot after processing.
- `chrome.storage.local` is authoritative for enabled website configuration; the server analysis record is diagnostic metadata only.
- Low-confidence or failed extraction is never sent for article summary/category enrichment.
- A deterministic article-likelihood gate evaluates safe structural signals such as article metadata and extracted content shape. Non-news/article-like pages remain disabled even when a broad selector returns text.

## 8. Realtime contract

- Transport: SSE.
- Server publisher for local single-instance scope: RxJS in-process stream.
- Browser consumer: native `EventSource`.
- Client behavior: invalidate/refetch authoritative TanStack Query data.
- Send a periodic heartbeat so the client can display connection health.
- Reconnect and missed notifications must not corrupt dashboard state.

## 9. Explicit non-goals

- User authentication or authorization.
- Cloud deployment.
- Chrome Web Store publication.
- Redis, BullMQ, Kafka, NATS, or microservices.
- Assignment question 8 interest profiling.
- Assignment question 9 reading-time prediction.
- Perfect human-attention detection.
- A universal article-extraction platform.

## 10. Change control

An agent may refine implementation details inside these boundaries. It may not change an approved stack, ownership rule, invariant, required feature, or non-goal without explicit user approval. Every approved change must update this document and the affected `AGENTS.md` files in the same change set.
