import type { ReadingEventInput } from '../contracts/reading-event.schema.js';

export type SessionProjection = {
  status: 'ACTIVE' | 'INACTIVE' | 'CLOSED' | 'TIMED_OUT';
  lastActivityAt: Date;
  endedAt: Date | null;
  activeStartedAt: Date | null;
  activeDurationMs: bigint;
  closeReason: string | null;
  lastSequence: number;
};
export function projectSession(
  current: SessionProjection,
  event: ReadingEventInput,
): SessionProjection {
  const at = new Date(event.occurredAt);
  if (event.sequence <= current.lastSequence) throw new Error('OUT_OF_ORDER_EVENT');
  let duration = current.activeDurationMs;
  let activeStarted = current.activeStartedAt;
  if ((event.eventType === 'PAGE_INACTIVE' || event.eventType === 'PAGE_LEAVE') && activeStarted) {
    duration += BigInt(Math.max(0, at.getTime() - activeStarted.getTime()));
    activeStarted = null;
  }
  if (event.eventType === 'PAGE_ACTIVE' && !activeStarted) activeStarted = at;
  const status =
    event.eventType === 'PAGE_ACTIVE'
      ? 'ACTIVE'
      : event.eventType === 'PAGE_LEAVE'
        ? 'CLOSED'
        : 'INACTIVE';
  return {
    status,
    lastActivityAt: at,
    endedAt: status === 'CLOSED' ? at : null,
    activeStartedAt: activeStarted,
    activeDurationMs: duration,
    closeReason: status === 'CLOSED' ? (event.reason ?? 'PAGE_LEAVE') : null,
    lastSequence: event.sequence,
  };
}
