import { readFileSync } from 'node:fs';
import { parseHTML } from 'linkedom';
import { describe, expect, it } from 'vitest';
import { AttentionTracker } from '../tracking/attention-tracker.js';
import { InMemoryEventTransport } from '../transport/in-memory-event-transport.js';
import { builtInAdapterRegistry } from './adapter-registry.js';
import { toDocumentOpenedSignal } from './extraction-to-tracking.js';

describe('extraction to event seam', () => {
  it('puts extracted content on PAGE_ENTER only', () => {
    const { document } = parseHTML(
      readFileSync(new URL('./fixtures/vnexpress.html', import.meta.url), 'utf8'),
    );
    const extraction = builtInAdapterRegistry.extract(
      document,
      'https://vnexpress.net/bai-mau-123.html',
    );
    expect(extraction).toBeDefined();
    const transport = new InMemoryEventTransport();
    let id = 0;
    const tracker = new AttentionTracker({
      installationId: '30000000-0000-4000-8000-000000000001',
      idleTimeoutMs: 30_000,
      createId: () => `00000000-0000-4000-8000-${String(++id).padStart(12, '0')}`,
      emit: (event) => transport.send(event),
    });
    tracker.handle(
      toDocumentOpenedSignal(extraction!, {
        at: 0,
        tabId: 1,
        visible: true,
        tabActive: true,
        windowFocused: true,
      }),
    );
    expect(transport.events[0]?.article?.content).toContain('Đoạn nội dung thứ nhất');
    expect(transport.events[1]?.article).toBeUndefined();
  });

  it('keeps URL/title history but omits article content when selectors no longer match', () => {
    const { document } = parseHTML(
      '<html><head><title>Changed layout</title></head><body><div>Short shell</div></body></html>',
    );
    const extraction = builtInAdapterRegistry.extract(
      document,
      'https://vnexpress.net/changed-layout.html',
    );
    expect(extraction).toMatchObject({ status: 'EXTRACTION_FAILED' });
    const signal = toDocumentOpenedSignal(extraction!, {
      at: 0,
      tabId: 1,
      visible: true,
      tabActive: true,
      windowFocused: true,
    });
    expect(signal).toMatchObject({ reason: 'EXTRACTION_FAILED' });
    expect(signal.article).toBeUndefined();
  });
});
