import { describe, expect, it, vi } from 'vitest';
import { SessionReconciliationService } from '../src/sessions/session-reconciliation.service.js';

describe('stale session reconciliation seam', () => {
  it('times out an active session at its last reliable activity without adding wall-clock time', async () => {
    const updateMany = vi.fn<(input: unknown) => Promise<{ count: number }>>().mockResolvedValue({
      count: 1,
    });
    const prisma = {
      readingSession: {
        findMany: vi.fn().mockResolvedValue([
          {
            id: 'session-1',
            activeStartedAt: new Date('2026-08-24T10:00:00.000Z'),
            lastActivityAt: new Date('2026-08-24T10:00:30.000Z'),
            activeDurationMs: 5_000n,
          },
        ]),
        updateMany,
      },
    };
    const service = new SessionReconciliationService(prisma as never);
    await expect(service.reconcileStale(new Date('2026-08-24T10:01:00.000Z'))).resolves.toBe(1);
    expect(updateMany.mock.calls[0]?.[0]).toMatchObject({
      data: {
        status: 'TIMED_OUT',
        endedAt: new Date('2026-08-24T10:00:30.000Z'),
        activeStartedAt: null,
        activeDurationMs: 35_000n,
        closeReason: 'STALE_SESSION_TIMEOUT',
      },
    });
  });

  it('does not modify closed or recently active sessions', async () => {
    const prisma = {
      readingSession: { findMany: vi.fn().mockResolvedValue([]), updateMany: vi.fn() },
    };
    const service = new SessionReconciliationService(prisma as never);
    await expect(service.reconcileStale(new Date())).resolves.toBe(0);
    expect(prisma.readingSession.updateMany).not.toHaveBeenCalled();
  });
});
