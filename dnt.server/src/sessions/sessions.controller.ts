import { Controller, Get, NotFoundException, Param, ParseUUIDPipe, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { PrismaService } from '../database/prisma.service.js';

@ApiTags('sessions')
@Controller('sessions')
export class SessionsController {
  constructor(private readonly prisma: PrismaService) {}
  @Get()
  @ApiOperation({ summary: 'List reading sessions using cursor pagination' })
  async list(
    @Query('installationId') installationId?: string,
    @Query('status') status?: 'ACTIVE' | 'INACTIVE' | 'CLOSED' | 'TIMED_OUT',
    @Query('cursor') cursor?: string,
    @Query('limit') limitRaw?: string,
    @Query('q') query?: string,
    @Query('from') from?: string,
    @Query('to') to?: string,
  ) {
    const limit = Math.min(Math.max(Number(limitRaw ?? 20) || 20, 1), 100);
    const rows = await this.prisma.readingSession.findMany({
      where: {
        installationId,
        status,
        ...(query
          ? {
              article: {
                OR: [
                  { title: { contains: query, mode: 'insensitive' as const } },
                  { domain: { contains: query, mode: 'insensitive' as const } },
                ],
              },
            }
          : {}),
        ...(from || to
          ? {
              startedAt: {
                ...(from ? { gte: new Date(from) } : {}),
                ...(to ? { lte: new Date(to) } : {}),
              },
            }
          : {}),
      },
      include: { article: true },
      orderBy: [{ startedAt: 'desc' }, { id: 'desc' }],
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
      take: limit + 1,
    });
    const hasMore = rows.length > limit;
    const items = hasMore ? rows.slice(0, limit) : rows;
    return {
      items: items.map((row) => this.serialize(row)),
      nextCursor: hasMore ? items.at(-1)?.id : null,
    };
  }
  @Get(':id') async one(@Param('id', ParseUUIDPipe) id: string) {
    const row = await this.prisma.readingSession.findUnique({
      where: { id },
      include: { article: true, events: { orderBy: { sequence: 'asc' } } },
    });
    if (!row) throw new NotFoundException('Session not found');
    return this.serialize(row);
  }
  private serialize<T extends { activeDurationMs: bigint; events?: { id: bigint }[] }>(row: T) {
    return {
      ...row,
      activeDurationMs: Number(row.activeDurationMs),
      ...(row.events
        ? { events: row.events.map((event) => ({ ...event, id: event.id.toString() })) }
        : {}),
    };
  }
}
