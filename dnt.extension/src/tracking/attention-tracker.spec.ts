import { describe, expect, it } from 'vitest';
import { AttentionTracker, type TrackerSignal } from './attention-tracker.js';
import { InMemoryEventTransport } from '../transport/in-memory-event-transport.js';

const page = {
  url: 'https://example.com/news/a',
  canonicalUrl: 'https://example.com/news/a',
  domain: 'example.com',
  title: 'Article A',
};

function createHarness(idleTimeoutMs = 30_000) {
  let id = 0;
  const transport = new InMemoryEventTransport();
  const tracker = new AttentionTracker({
    installationId: '30000000-0000-4000-8000-000000000001',
    idleTimeoutMs,
    createId: () => `00000000-0000-4000-8000-${String(++id).padStart(12, '0')}`,
    emit: (event) => transport.send(event),
  });
  const send = (signal: TrackerSignal) => tracker.handle(signal);
  return { tracker, transport, send };
}

describe('AttentionTracker public signal seam', () => {
  it('opens a document and emits enter then active once', () => {
    const { transport, send } = createHarness();
    send({
      type: 'DOCUMENT_OPENED',
      at: 0,
      tabId: 1,
      windowId: 1,
      page,
      visible: true,
      tabActive: true,
      windowFocused: true,
    });
    expect(transport.events.map((event) => [event.eventType, event.sequence])).toEqual([
      ['PAGE_ENTER', 0],
      ['PAGE_ACTIVE', 1],
    ]);
  });

  it('emits each inactive/resume transition once despite duplicate signals', () => {
    const { transport, send } = createHarness();
    send({
      type: 'DOCUMENT_OPENED',
      at: 0,
      tabId: 1,
      page,
      visible: true,
      tabActive: true,
      windowFocused: true,
    });
    send({ type: 'VISIBILITY_CHANGED', at: 1_000, visible: false });
    send({ type: 'VISIBILITY_CHANGED', at: 1_100, visible: false });
    send({ type: 'TAB_ACTIVE_CHANGED', at: 1_200, active: false });
    send({ type: 'VISIBILITY_CHANGED', at: 2_000, visible: true });
    send({ type: 'TAB_ACTIVE_CHANGED', at: 2_100, active: true });
    expect(transport.events.map((event) => event.eventType)).toEqual([
      'PAGE_ENTER',
      'PAGE_ACTIVE',
      'PAGE_INACTIVE',
      'PAGE_ACTIVE',
    ]);
  });

  it('becomes inactive on idle heartbeat and resumes on interaction', () => {
    const { transport, send } = createHarness(5_000);
    send({
      type: 'DOCUMENT_OPENED',
      at: 0,
      tabId: 1,
      page,
      visible: true,
      tabActive: true,
      windowFocused: true,
    });
    send({ type: 'HEARTBEAT', at: 5_001 });
    send({ type: 'INTERACTION', at: 6_000, interactionType: 'scroll' });
    expect(transport.events.map((event) => event.eventType)).toEqual([
      'PAGE_ENTER',
      'PAGE_ACTIVE',
      'PAGE_INACTIVE',
      'PAGE_ACTIVE',
    ]);
  });

  it('closes once and ignores later signals', () => {
    const { transport, send } = createHarness();
    send({
      type: 'DOCUMENT_OPENED',
      at: 0,
      tabId: 1,
      page,
      visible: true,
      tabActive: true,
      windowFocused: true,
    });
    send({ type: 'DOCUMENT_LEFT', at: 4_000, reason: 'navigation' });
    send({ type: 'DOCUMENT_LEFT', at: 4_100, reason: 'unload' });
    send({ type: 'INTERACTION', at: 5_000, interactionType: 'click' });
    expect(transport.events.map((event) => event.eventType)).toEqual([
      'PAGE_ENTER',
      'PAGE_ACTIVE',
      'PAGE_LEAVE',
    ]);
  });

  it('does not invent a leave when it is missing, but records idle inactivity', () => {
    const { transport, send } = createHarness(1_000);
    send({
      type: 'DOCUMENT_OPENED',
      at: 0,
      tabId: 1,
      page,
      visible: true,
      tabActive: true,
      windowFocused: true,
    });
    send({ type: 'HEARTBEAT', at: 1_001 });
    expect(transport.events.map((event) => event.eventType)).toEqual([
      'PAGE_ENTER',
      'PAGE_ACTIVE',
      'PAGE_INACTIVE',
    ]);
  });

  it('tracks window focus loss and recovery', () => {
    const { transport, send } = createHarness();
    send({
      type: 'DOCUMENT_OPENED',
      at: 0,
      tabId: 1,
      page,
      visible: true,
      tabActive: true,
      windowFocused: true,
    });
    send({ type: 'WINDOW_FOCUS_CHANGED', at: 100, focused: false });
    send({ type: 'WINDOW_FOCUS_CHANGED', at: 200, focused: true });
    expect(transport.events.map((event) => event.eventType)).toEqual([
      'PAGE_ENTER',
      'PAGE_ACTIVE',
      'PAGE_INACTIVE',
      'PAGE_ACTIVE',
    ]);
  });
});
