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
  ) {
    const limit = Math.min(Math.max(Number(limitRaw ?? 20) || 20, 1), 100);
    const rows = await this.prisma.article.findMany({
      where: { domain, ...(installationId ? { sessions: { some: { installationId } } } : {}) },
      orderBy: [{ firstSeenAt: 'desc' }, { id: 'desc' }],
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
      take: limit + 1,
    });
    const hasMore = rows.length > limit;
    const items = hasMore ? rows.slice(0, limit) : rows;
    return { items, nextCursor: hasMore ? items.at(-1)?.id : null };
  }
  @Get(':id') async one(@Param('id', ParseUUIDPipe) id: string) {
    const row = await this.prisma.article.findUnique({ where: { id } });
    if (!row) throw new NotFoundException('Article not found');
    return row;
  }
}
