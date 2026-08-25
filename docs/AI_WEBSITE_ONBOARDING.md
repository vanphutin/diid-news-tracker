# AI-assisted website onboarding

The extension offers exactly two authoring paths: manual configuration and **Analyze with AI**. Both paths converge on the existing `Test configuration` → extraction preview → explicit `Save & Enable` gate. An AI response is only a proposal and cannot request Chrome permission, mutate `chrome.storage.local`, register a content script, or enable a website.

## Privacy and flow

1. The user supplies one required and up to two optional HTTPS sample article URLs.
2. The user explicitly consents before AI analysis.
3. The extension requests optional host permission itself and performs deterministic local structural collection.
4. The snapshot contains at most 200 elements per page and only tag, bounded id/classes, role, and text length. Form controls and descendants are excluded. Full HTML, text content, form values, cookies, local/session storage, browsing history, and unrelated origins are never included.
5. The server calls the OpenAI Responses API with strict structured output and allows at most two attempts.
6. PostgreSQL stores proposal, model, prompt version, confidence, status, attempts, error, and sample URL metadata. It never stores the snapshot.
7. The extension validates and displays the proposal. The user reviews selectors, runs the same local multi-sample test used by manual onboarding, previews results, and explicitly chooses `Save & Enable`.

Set `AI_ENABLED=true`, `OPENAI_API_KEY`, and optionally `OPENAI_MODEL` on the server to enable analysis. Failure is reported as `ANALYSIS_FAILED`; the manual path and all tracking/ingestion remain available.
