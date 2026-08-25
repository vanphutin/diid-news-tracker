import { Injectable } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service.js';
@Injectable()
export class InstallationsService {
  constructor(private readonly prisma: PrismaService) {}
  async list() {
    const rows = await this.prisma.installation.findMany({
      include: { sessions: { select: { activeDurationMs: true } } },
      orderBy: { lastSeenAt: 'desc' },
    });
    return rows.map(({ sessions, ...row }) => ({
      ...row,
      sessionCount: sessions.length,
      activeDurationMs: sessions.reduce((sum, item) => sum + Number(item.activeDurationMs), 0),
    }));
  }
}
