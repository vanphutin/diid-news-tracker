import { Controller, Get, NotFoundException, Param, ParseUUIDPipe, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { PrismaService } from '../database/prisma.service.js';
@ApiTags('articles')
@Controller('articles')
export class ArticlesController {
  constructor(private readonly prisma: PrismaService) {}
  @Get()
  @ApiOperation({ summary: 'List articles using cursor pagination' })
  async list(
    @Query('domain') domain?: string,
    @Query('installationId') installationId?: string,
    @Query('cursor') cursor?: string,
    @Query('limit') limitRaw?: string,
    @Query('q') query?: string,
  ) {
    const limit = Math.min(Math.max(Number(limitRaw ?? 20) || 20, 1), 100);
    const rows = await this.prisma.article.findMany({
      where: {
        domain,
        ...(query
          ? {
              OR: [
                { title: { contains: query, mode: 'insensitive' as const } },
                { domain: { contains: query, mode: 'insensitive' as const } },
              ],
            }
          : {}),
        ...(installationId ? { sessions: { some: { installationId } } } : {}),
      },
      orderBy: [{ firstSeenAt: 'desc' }, { id: 'desc' }],
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
      take: limit + 1,
    });
    const hasMore = rows.length > limit;
    const items = hasMore ? rows.slice(0, limit) : rows;
    return { items, nextCursor: hasMore ? items.at(-1)?.id : null };
  }
  @Get(':id') async one(@Param('id', ParseUUIDPipe) id: string) {
    const row = await this.prisma.article.findUnique({
      where: { id },
      include: {
        sessions: {
          select: {
            id: true,
            status: true,
            startedAt: true,
            endedAt: true,
            activeDurationMs: true,
            installationId: true,
          },
          orderBy: { startedAt: 'desc' },
          take: 20,
        },
      },
    });
    if (!row) throw new NotFoundException('Article not found');
    return {
      ...row,
      sessions: row.sessions.map((session) => ({
        ...session,
        activeDurationMs: Number(session.activeDurationMs),
      })),
      sessionCount: await this.prisma.readingSession.count({ where: { articleId: id } }),
      totalActiveDurationMs: Number(
        (
          await this.prisma.readingSession.aggregate({
            where: { articleId: id },
            _sum: { activeDurationMs: true },
          })
        )._sum.activeDurationMs ?? 0n,
      ),
    };
  }
}
