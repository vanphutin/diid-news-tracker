import { parseHTML } from 'linkedom';
import { describe, expect, it } from 'vitest';
import { builtInAdapterRegistry } from './adapter-registry.js';

describe('built-in adapter registry seam', () => {
  it.each([
    ['https://vnexpress.net/a.html', 'vnexpress'],
    ['https://dantri.com.vn/a.htm', 'dantri'],
    ['https://tuoitre.vn/a.htm', 'tuoitre'],
  ])('resolves %s without domain branches in tracking core', (url, name) => {
    expect(builtInAdapterRegistry.resolve(url)?.extractorName).toBe(name);
  });

  it('rejects lookalike and unrelated domains', () => {
    expect(builtInAdapterRegistry.resolve('https://vnexpress.net.evil.example/a')).toBeUndefined();
    expect(builtInAdapterRegistry.resolve('https://example.com/a')).toBeUndefined();
  });

  it('uses JSON-LD before site selectors when structured article data is valid', () => {
    const { document } = parseHTML(
      `<html><head><script type="application/ld+json">{"@type":"NewsArticle","headline":"Structured title","articleBody":"Structured article body containing enough meaningful words for a valid extraction result from semantic data.","mainEntityOfPage":"https://vnexpress.net/structured.html"}</script></head><body><h1 class="title-detail">Selector title</h1><article class="fck_detail"><p>Selector body that should not win when JSON-LD is complete enough for extraction.</p></article></body></html>`,
    );
    const result = builtInAdapterRegistry.extract(
      document,
      'https://vnexpress.net/structured.html',
    );
    expect(result).toMatchObject({
      status: 'SUCCESS',
      title: 'Structured title',
      extractor: { strategy: 'json-ld' },
    });
  });
});
