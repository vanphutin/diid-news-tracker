import { readFileSync } from 'node:fs';
import { parseHTML } from 'linkedom';
import { describe, expect, it } from 'vitest';
import { VnExpressAdapter } from './vnexpress-adapter.js';

describe('VnExpress adapter seam', () => {
  it('extracts a normalized article from a sanitized fixture', () => {
    const html = readFileSync(new URL('./fixtures/vnexpress.html', import.meta.url), 'utf8');
    const { document } = parseHTML(html);
    const result = new VnExpressAdapter().extract(
      document,
      'https://vnexpress.net/bai-mau-123.html',
    );
    expect(result).toMatchObject({
      status: 'SUCCESS',
      title: 'VnExpress fixture title',
      canonicalUrl: 'https://vnexpress.net/bai-mau-123.html',
      extractor: { name: 'vnexpress', version: '1.0.0', strategy: 'site-selectors' },
      confidence: 0.95,
    });
    expect(result.content).toContain('Đoạn nội dung thứ hai');
    expect(result.content).not.toContain('Tin liên quan');
    expect(result.wordCount).toBeGreaterThan(20);
  });
});
