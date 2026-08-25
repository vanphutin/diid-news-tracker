import { describe, expect, it } from 'vitest';
import { projectSession, type SessionProjection } from '../src/events/domain/session-projector.js';
import type { ReadingEventInput } from '../src/events/contracts/reading-event.schema.js';

const initial: SessionProjection = {
  status: 'INACTIVE',
  lastActivityAt: new Date('2026-01-01T00:00:00.000Z'),
  endedAt: null,
  activeStartedAt: null,
  activeDurationMs: 0n,
  closeReason: null,
  lastSequence: 0,
};

function event(
  sequence: number,
  eventType: ReadingEventInput['eventType'],
  occurredAt: string,
): ReadingEventInput {
  return {
    schemaVersion: 1,
    eventId: '10000000-0000-4000-8000-000000000001',
    sessionId: '20000000-0000-4000-8000-000000000001',
    installationId: '30000000-0000-4000-8000-000000000001',
    sequence,
    eventType,
    occurredAt,
    page: {
      url: 'https://example.com/a',
      canonicalUrl: 'https://example.com/a',
      domain: 'example.com',
      title: 'A',
    },
    browser: { tabId: 1, pageVisible: true, windowFocused: true },
  };
}

describe('projectSession', () => {
  it('accumulates only the active interval and closes it on leave', () => {
    const active = projectSession(initial, event(1, 'PAGE_ACTIVE', '2026-01-01T00:00:01.000Z'));
    const inactive = projectSession(active, event(2, 'PAGE_INACTIVE', '2026-01-01T00:00:11.000Z'));
    const resumed = projectSession(inactive, event(3, 'PAGE_ACTIVE', '2026-01-01T00:00:20.000Z'));
    const closed = projectSession(resumed, event(4, 'PAGE_LEAVE', '2026-01-01T00:00:25.000Z'));
    expect(closed).toMatchObject({ status: 'CLOSED', activeDurationMs: 15_000n, lastSequence: 4 });
  });

  it('rejects duplicate or older sequences', () => {
    expect(() =>
      projectSession(initial, event(0, 'PAGE_ACTIVE', '2026-01-01T00:00:01.000Z')),
    ).toThrow('OUT_OF_ORDER_EVENT');
  });
});
