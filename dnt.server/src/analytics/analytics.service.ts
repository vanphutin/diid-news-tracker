import { Injectable } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service.js';
@Injectable()
export class AnalyticsService {
  constructor(private readonly prisma: PrismaService) {}
  async overview(installationId?: string) {
    const sessions = await this.prisma.readingSession.findMany({
      where: { installationId },
      select: {
        articleId: true,
        activeDurationMs: true,
        status: true,
        startedAt: true,
        article: { select: { domain: true } },
      },
    });
    const domains = new Map<string, number>();
    for (const session of sessions)
      domains.set(
        session.article.domain,
        (domains.get(session.article.domain) ?? 0) + Number(session.activeDurationMs),
      );
    return {
      totalSessions: sessions.length,
      totalArticles: new Set(sessions.map((item) => item.articleId)).size,
      activeSessions: sessions.filter((item) => item.status === 'ACTIVE').length,
      totalActiveDurationMs: sessions.reduce((sum, item) => sum + Number(item.activeDurationMs), 0),
      domains: [...domains]
        .map(([domain, activeDurationMs]) => ({ domain, activeDurationMs }))
        .sort((a, b) => b.activeDurationMs - a.activeDurationMs),
    };
  }
}
