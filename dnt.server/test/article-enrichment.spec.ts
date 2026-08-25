import { describe, expect, it, vi } from 'vitest';
import { parseEnrichmentOutput } from '../src/ai/domain/enrichment-output.js';
import { EnrichmentWorker } from '../src/ai/enrichment.worker.js';

describe('article enrichment', () => {
  it('accepts a structured 3-5 sentence summary with configured category and confidence', () => {
    const result = parseEnrichmentOutput(
      JSON.stringify({
        summary: 'Sentence one. Sentence two. Sentence three.',
        category: 'Technology',
        confidence: 0.91,
      }),
      ['Technology', 'Business'],
    );
    expect(result).toEqual({
      summary: 'Sentence one. Sentence two. Sentence three.',
      category: 'Technology',
      confidence: 0.91,
    });
  });

  it('rejects malformed output without persisting a successful enrichment', () => {
    expect(() =>
      parseEnrichmentOutput(
        JSON.stringify({ summary: 'Only one sentence.', category: 'Other', confidence: 2 }),
        ['Technology'],
      ),
    ).toThrow('INVALID_ENRICHMENT_OUTPUT');
  });

  it('marks a provider failure for retry without throwing into ingestion', async () => {
    const update = vi.fn<(input: unknown) => Promise<unknown>>().mockResolvedValue({});
    const prisma = {
      article: {
        findFirst: vi.fn().mockResolvedValue({
          id: 'article-1',
          title: 'Title',
          content: 'Article content',
          enrichmentAttempts: 0,
        }),
        updateMany: vi.fn().mockResolvedValue({ count: 1 }),
        update,
      },
    };
    const provider = { enrich: vi.fn().mockRejectedValue(new Error('invalid key')) };
    const worker = new EnrichmentWorker(prisma as never, provider, {
      enabled: true,
      categories: ['Technology'],
      pollIntervalMs: 10_000,
    });

    await expect(worker.processNext()).resolves.toBe(true);
    expect(update.mock.calls[0]?.[0]).toMatchObject({
      data: { enrichmentStatus: 'PENDING', enrichmentAttempts: 1 },
    });
  });

  it('does no work when AI is disabled', async () => {
    const prisma = { article: { findFirst: vi.fn() } };
    const worker = new EnrichmentWorker(
      prisma as never,
      { enrich: vi.fn() },
      {
        enabled: false,
        categories: ['Technology'],
        pollIntervalMs: 10_000,
      },
    );
    await expect(worker.processNext()).resolves.toBe(false);
    expect(prisma.article.findFirst).not.toHaveBeenCalled();
  });

  it('persists successful provider output', async () => {
    const update = vi.fn<(input: unknown) => Promise<unknown>>().mockResolvedValue({});
    const prisma = {
      article: {
        findFirst: vi.fn().mockResolvedValue({
          id: 'article-1',
          title: 'Title',
          content: 'Article content',
          enrichmentAttempts: 0,
        }),
        updateMany: vi.fn().mockResolvedValue({ count: 1 }),
        update,
      },
    };
    const worker = new EnrichmentWorker(
      prisma as never,
      {
        enrich: vi.fn().mockResolvedValue({
          summary: 'One. Two. Three.',
          category: 'Technology',
          confidence: 0.9,
        }),
      },
      { enabled: true, categories: ['Technology'], pollIntervalMs: 10_000 },
    );
    await worker.processNext();
    expect(update.mock.calls[0]?.[0]).toMatchObject({
      data: {
        enrichmentStatus: 'COMPLETED',
        enrichmentSummary: 'One. Two. Three.',
        enrichmentCategory: 'Technology',
        enrichmentConfidence: 0.9,
        enrichmentAttempts: 1,
      },
    });
  });

  it('stops retrying after the second provider failure', async () => {
    const update = vi.fn<(input: unknown) => Promise<unknown>>().mockResolvedValue({});
    const prisma = {
      article: {
        findFirst: vi.fn().mockResolvedValue({
          id: 'article-1',
          title: 'Title',
          content: 'Article content',
          enrichmentAttempts: 1,
        }),
        updateMany: vi.fn().mockResolvedValue({ count: 1 }),
        update,
      },
    };
    const worker = new EnrichmentWorker(
      prisma as never,
      { enrich: vi.fn().mockRejectedValue(new Error('timeout')) },
      { enabled: true, categories: ['Technology'], pollIntervalMs: 10_000 },
    );
    await worker.processNext();
    expect(update.mock.calls[0]?.[0]).toMatchObject({
      data: { enrichmentStatus: 'FAILED', enrichmentAttempts: 2 },
    });
  });
});
