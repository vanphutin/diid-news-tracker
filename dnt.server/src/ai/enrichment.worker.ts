import { Inject, Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service.js';
import { AI_CONFIG, type AiConfig } from './ai.config.js';
import { AI_PROVIDER, type AiProvider } from './domain/ai-provider.js';

@Injectable()
export class EnrichmentWorker implements OnModuleInit, OnModuleDestroy {
  private timer?: ReturnType<typeof setInterval>;
  private running = false;
  constructor(
    private readonly prisma: PrismaService,
    @Inject(AI_PROVIDER) private readonly provider: AiProvider,
    @Inject(AI_CONFIG) private readonly config: AiConfig,
  ) {}

  onModuleInit(): void {
    void this.initialize();
  }

  private async initialize(): Promise<void> {
    if (!this.config.enabled) {
      await this.prisma.article.updateMany({
        where: { enrichmentStatus: { in: ['PENDING', 'PROCESSING'] } },
        data: { enrichmentStatus: 'DISABLED', enrichmentNextAttemptAt: null },
      });
      return;
    }
    await this.prisma.article.updateMany({
      where: { enrichmentStatus: 'PROCESSING' },
      data: { enrichmentStatus: 'PENDING', enrichmentNextAttemptAt: null },
    });
    this.timer = setInterval(() => void this.tick(), this.config.pollIntervalMs);
    this.timer.unref();
    await this.tick();
  }

  onModuleDestroy(): void {
    if (this.timer) clearInterval(this.timer);
  }

  private async tick(): Promise<void> {
    if (this.running) return;
    this.running = true;
    try {
      while (await this.processNext()) {
        // Drain the persisted queue one article at a time.
      }
    } finally {
      this.running = false;
    }
  }

  async processNext(): Promise<boolean> {
    if (!this.config.enabled) return false;
    const article = await this.prisma.article.findFirst({
      where: {
        enrichmentStatus: 'PENDING',
        content: { not: null },
        OR: [{ enrichmentNextAttemptAt: null }, { enrichmentNextAttemptAt: { lte: new Date() } }],
      },
      orderBy: { firstSeenAt: 'asc' },
    });
    if (!article?.content) return false;
    const claimed = await this.prisma.article.updateMany({
      where: { id: article.id, enrichmentStatus: 'PENDING' },
      data: { enrichmentStatus: 'PROCESSING', enrichmentError: null },
    });
    if (!claimed.count) return true;
    try {
      const result = await this.provider.enrich({
        title: article.title,
        content: article.content,
        categories: this.config.categories,
      });
      await this.prisma.article.update({
        where: { id: article.id },
        data: {
          enrichmentStatus: 'COMPLETED',
          enrichmentSummary: result.summary,
          enrichmentCategory: result.category,
          enrichmentConfidence: result.confidence,
          enrichmentAttempts: article.enrichmentAttempts + 1,
          enrichmentError: null,
          enrichmentNextAttemptAt: null,
          enrichedAt: new Date(),
        },
      });
    } catch (error) {
      const attempts = article.enrichmentAttempts + 1;
      await this.prisma.article.update({
        where: { id: article.id },
        data: {
          enrichmentStatus: attempts >= 2 ? 'FAILED' : 'PENDING',
          enrichmentAttempts: attempts,
          enrichmentError: this.safeError(error),
          enrichmentNextAttemptAt: attempts >= 2 ? null : new Date(Date.now() + 5_000),
        },
      });
    }
    return true;
  }

  private safeError(error: unknown): string {
    if (!(error instanceof Error)) return 'AI_PROVIDER_FAILED';
    if (error.message === 'INVALID_ENRICHMENT_OUTPUT') return error.message;
    return 'AI_PROVIDER_FAILED';
  }
}
