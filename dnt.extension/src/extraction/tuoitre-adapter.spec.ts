import { readFileSync } from 'node:fs';
import { parseHTML } from 'linkedom';
import { describe, expect, it } from 'vitest';
import { TuoiTreAdapter } from './tuoitre-adapter.js';

describe('Tuổi Trẻ adapter seam', () => {
  it('extracts a normalized article from a sanitized fixture', () => {
    const { document } = parseHTML(
      readFileSync(new URL('./fixtures/tuoitre.html', import.meta.url), 'utf8'),
    );
    const result = new TuoiTreAdapter().extract(
      document,
      'https://tuoitre.vn/bai-mau-20260824.htm',
    );
    expect(result).toMatchObject({
      status: 'SUCCESS',
      title: 'Tuổi Trẻ fixture title',
      extractor: { name: 'tuoitre', strategy: 'site-selectors' },
      confidence: 0.95,
    });
    expect(result.content).toContain('Đoạn văn thứ hai');
    expect(result.content).not.toContain('tin liên quan');
  });
});
