# Website Management Workflow

Built-in support for VnExpress, Dân Trí, and Tuổi Trẻ is packaged with the extension and cannot be deleted. A user-defined website follows this manual M5 workflow:

1. Enter the exact HTTPS domain, one to three sample article URLs, Chrome match patterns, and safe title/content CSS selectors.
2. Select **Test configuration**. The extension requests optional host permission for that exact domain.
3. The extension opens each sample in an inactive tab, executes deterministic selector extraction locally, and returns a bounded preview, word count, and confidence.
4. Every sample must succeed and the minimum confidence must be at least `0.75`.
5. Inspect the preview and explicitly select **Save & Enable**.
6. The extension stores the configuration in `chrome.storage.local` and dynamically registers the packaged custom content script.

User-defined configurations can be edited, disabled, enabled, or deleted. Delete offers permission revocation and never deletes server reading history. Configuration accepts CSS selectors only and never executable JavaScript.

AI-assisted authoring is intentionally not part of this workflow yet; it belongs to M8 and must converge on the same test, preview, and explicit enablement gate.

M11 presents manual and AI authoring as a guided four-stage UI with inline examples, friendly errors, busy states and a permanently visible save gate. Successful extraction (`>= 0.75`) is necessary but not sufficient: every sample also needs deterministic article likelihood `>= 0.50`, based on safe signals such as Article/NewsArticle JSON-LD, OpenGraph article type, published date, author metadata, paragraph structure and substantial text.
