import { readFileSync } from 'node:fs';
import { parseHTML } from 'linkedom';
import { describe, expect, it } from 'vitest';
import { DanTriAdapter } from './dantri-adapter.js';

describe('Dân Trí adapter seam', () => {
  it('extracts a normalized article from a sanitized fixture', () => {
    const { document } = parseHTML(
      readFileSync(new URL('./fixtures/dantri.html', import.meta.url), 'utf8'),
    );
    const result = new DanTriAdapter().extract(
      document,
      'https://dantri.com.vn/cong-nghe/bai-mau-20260824.htm',
    );
    expect(result).toMatchObject({
      status: 'SUCCESS',
      title: 'Dân trí fixture title',
      extractor: { name: 'dantri', strategy: 'site-selectors' },
      confidence: 0.95,
    });
    expect(result.content).toContain('Nội dung tiếp theo');
    expect(result.content).not.toContain('quảng bá');
  });
});
