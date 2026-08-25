import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service.js';

@Injectable()
export class SessionReconciliationService implements OnModuleInit, OnModuleDestroy {
  private timer?: ReturnType<typeof setInterval>;
  constructor(private readonly prisma: PrismaService) {}

  onModuleInit(): void {
    const intervalMs = Math.max(
      Number(process.env.SESSION_RECONCILE_INTERVAL_MS ?? 60_000) || 60_000,
      10_000,
    );
    this.timer = setInterval(() => void this.run(), intervalMs);
    this.timer.unref();
    void this.run();
  }

  onModuleDestroy(): void {
    if (this.timer) clearInterval(this.timer);
  }

  private async run(): Promise<void> {
    const timeoutMs = Math.max(
      Number(process.env.STALE_SESSION_TIMEOUT_MS ?? 90_000) || 90_000,
      30_000,
    );
    await this.reconcileStale(new Date(Date.now() - timeoutMs));
  }

  async reconcileStale(cutoff: Date): Promise<number> {
    const sessions = await this.prisma.readingSession.findMany({
      where: { status: { in: ['ACTIVE', 'INACTIVE'] }, lastActivityAt: { lt: cutoff } },
      select: {
        id: true,
        status: true,
        activeStartedAt: true,
        lastActivityAt: true,
        activeDurationMs: true,
      },
      take: 100,
    });
    let reconciled = 0;
    for (const session of sessions) {
      const activeSegment = session.activeStartedAt
        ? BigInt(Math.max(0, session.lastActivityAt.getTime() - session.activeStartedAt.getTime()))
        : 0n;
      const result = await this.prisma.readingSession.updateMany({
        where: {
          id: session.id,
          status: session.status,
          lastActivityAt: session.lastActivityAt,
        },
        data: {
          status: 'TIMED_OUT',
          endedAt: session.lastActivityAt,
          activeStartedAt: null,
          activeDurationMs: session.activeDurationMs + activeSegment,
          closeReason: 'STALE_SESSION_TIMEOUT',
        },
      });
      reconciled += result.count;
    }
    return reconciled;
  }
}
