import { describe, expect, it } from 'vitest';
import { InMemoryEventTransport } from '../transport/in-memory-event-transport.js';
import { TrackingCore } from './tracking-core.js';

const page = (slug: string) => ({
  url: `https://example.com/${slug}`,
  canonicalUrl: `https://example.com/${slug}`,
  domain: 'example.com',
  title: slug,
});

function harness() {
  let id = 0;
  const transport = new InMemoryEventTransport();
  const core = new TrackingCore({
    installationId: '30000000-0000-4000-8000-000000000001',
    idleTimeoutMs: 30_000,
    createId: () => `00000000-0000-4000-8000-${String(++id).padStart(12, '0')}`,
    emit: (event) => transport.send(event),
  });
  return { core, transport };
}

describe('TrackingCore multi-document seam', () => {
  it('keeps two tabs on the same article as independent sessions', () => {
    const { core, transport } = harness();
    core.handle({
      type: 'DOCUMENT_OPENED',
      at: 0,
      tabId: 1,
      page: page('same'),
      visible: true,
      windowFocused: true,
    });
    core.handle({
      type: 'DOCUMENT_OPENED',
      at: 10,
      tabId: 2,
      page: page('same'),
      visible: true,
      windowFocused: true,
    });
    core.handle({ type: 'ACTIVE_TAB_CHANGED', at: 20, tabId: 2 });
    const enters = transport.events.filter((event) => event.eventType === 'PAGE_ENTER');
    expect(enters).toHaveLength(2);
    expect(enters[0]?.sessionId).not.toBe(enters[1]?.sessionId);
  });

  it('handles rapid tab switching without duplicate transitions', () => {
    const { core, transport } = harness();
    core.handle({
      type: 'DOCUMENT_OPENED',
      at: 0,
      tabId: 1,
      page: page('one'),
      visible: true,
      windowFocused: true,
    });
    core.handle({
      type: 'DOCUMENT_OPENED',
      at: 0,
      tabId: 2,
      page: page('two'),
      visible: true,
      windowFocused: true,
    });
    core.handle({ type: 'ACTIVE_TAB_CHANGED', at: 1, tabId: 1 });
    core.handle({ type: 'ACTIVE_TAB_CHANGED', at: 2, tabId: 2 });
    core.handle({ type: 'ACTIVE_TAB_CHANGED', at: 3, tabId: 2 });
    const tabOne = transport.events
      .filter((event) => event.browser.tabId === 1)
      .map((event) => event.eventType);
    const tabTwo = transport.events
      .filter((event) => event.browser.tabId === 2)
      .map((event) => event.eventType);
    expect(tabOne).toEqual(['PAGE_ENTER', 'PAGE_ACTIVE', 'PAGE_INACTIVE']);
    expect(tabTwo).toEqual(['PAGE_ENTER', 'PAGE_ACTIVE']);
  });

  it('navigation closes the old lifecycle before opening a new session', () => {
    const { core, transport } = harness();
    core.handle({
      type: 'DOCUMENT_OPENED',
      at: 0,
      tabId: 1,
      page: page('old'),
      visible: true,
      windowFocused: true,
    });
    core.handle({
      type: 'DOCUMENT_OPENED',
      at: 100,
      tabId: 1,
      page: page('new'),
      visible: true,
      windowFocused: true,
    });
    expect(transport.events.map((event) => event.eventType)).toEqual([
      'PAGE_ENTER',
      'PAGE_ACTIVE',
      'PAGE_LEAVE',
      'PAGE_ENTER',
      'PAGE_ACTIVE',
    ]);
    expect(transport.events[0]?.sessionId).not.toBe(transport.events[3]?.sessionId);
  });
});
