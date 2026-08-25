import { describe, expect, it, vi } from 'vitest';
import { WebsiteAnalysisService } from '../src/website-analysis/website-analysis.service.js';
import { websiteAnalysisRequestSchema } from '../src/website-analysis/contracts/website-analysis.schema.js';

const request = {
  consent: true,
  domain: 'example.com',
  sampleUrls: ['https://example.com/news/story'],
  snapshots: [
    {
      url: 'https://example.com/news/story',
      elements: [
        { tag: 'h1', id: 'headline', classes: ['title'], role: 'heading', textLength: 20 },
      ],
    },
  ],
};

describe('website analysis seam', () => {
  it('rejects privacy-sensitive and oversized snapshot fields at the API boundary', () => {
    expect(() =>
      websiteAnalysisRequestSchema.parse({
        ...request,
        snapshots: [{ ...request.snapshots[0], html: '<form>secret</form>' }],
      }),
    ).toThrow();
  });

  it('persists validated proposal metadata but never the sanitized snapshot', async () => {
    const create = vi
      .fn<(input: unknown) => Promise<{ id: string }>>()
      .mockResolvedValue({ id: 'a1' });
    const provider = {
      analyzeWebsite: vi.fn().mockResolvedValue({
        domain: 'example.com',
        urlPatterns: ['https://example.com/news/*'],
        selectors: { title: 'h1.title', content: 'article' },
        strategy: 'CONFIGURED_SELECTORS',
        confidence: 0.9,
        warnings: [],
      }),
    };
    const service = new WebsiteAnalysisService({ websiteAnalysis: { create } } as never, provider);
    const result = await service.analyze(request);
    expect(result.proposal.confidence).toBe(0.9);
    expect(JSON.stringify(create.mock.calls)).not.toContain('elements');
  });

  it('allows at most two provider attempts and returns a failure state', async () => {
    const create = vi
      .fn<(input: unknown) => Promise<{ id: string }>>()
      .mockResolvedValue({ id: 'a1' });
    const provider = { analyzeWebsite: vi.fn().mockRejectedValue(new Error('provider failed')) };
    const service = new WebsiteAnalysisService({ websiteAnalysis: { create } } as never, provider);
    await expect(service.analyze(request)).rejects.toThrow('WEBSITE_ANALYSIS_FAILED');
    expect(provider.analyzeWebsite).toHaveBeenCalledTimes(2);
    expect(JSON.stringify(create.mock.calls)).not.toContain('elements');
  });
});
