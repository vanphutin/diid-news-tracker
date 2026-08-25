import { selectorExtraction, type WebsiteAdapter } from './article-extraction.js';

export class TuoiTreAdapter implements WebsiteAdapter {
  readonly extractorName = 'tuoitre';
  supports(url: URL): boolean {
    return url.hostname === 'tuoitre.vn' || url.hostname.endsWith('.tuoitre.vn');
  }
  extract(document: Document, url: string) {
    return selectorExtraction(document, url, {
      name: 'tuoitre',
      domains: ['tuoitre.vn'],
      title: ['h1.detail-title', 'h1'],
      content: ['.detail-content', '.detail-cmain'],
      remove: ['.box-related', '.related-news', 'script', 'style'],
    });
  }
}
