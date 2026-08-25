import { parseHTML } from 'linkedom';
import { describe, expect, it } from 'vitest';
import { builtInAdapterRegistry } from './adapter-registry.js';

const live = process.env.LIVE_ADAPTER_SMOKE === '1' ? describe : describe.skip;
live('manual live adapter smoke', () => {
  it.each([
    ['VnExpress', 'https://vnexpress.net/bon-ngay-mua-lu-hoanh-hanh-vung-bien-ai-5112758.html'],
    [
      'Dân Trí',
      'https://dantri.com.vn/giai-tri/de-xuat-khong-dung-quoc-ca-lam-nhac-chuong-nhac-nen-tai-co-so-kinh-doanh-20260824160443157.htm',
    ],
    [
      'Tuổi Trẻ',
      'https://tuoitre.vn/trung-quoc-so-tan-54000-nguoi-do-bao-narra-100260824153011388.htm',
    ],
  ])(
    '%s current article extracts above enablement threshold',
    async (_name, url) => {
      const response = await fetch(url, {
        headers: { 'user-agent': 'Mozilla/5.0 DiiDNewsTrackerSmoke/1.0' },
      });
      expect(response.ok).toBe(true);
      const { document } = parseHTML(await response.text());
      const result = builtInAdapterRegistry.extract(document, url);
      expect(result).toMatchObject({ status: 'SUCCESS' });
      expect(result?.confidence).toBeGreaterThanOrEqual(0.75);
      expect(result?.wordCount).toBeGreaterThan(20);
    },
    30_000,
  );
});
