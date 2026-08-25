import { builtInAdapterRegistry } from '../extraction/adapter-registry.js';
import { startContentSignalBridge } from './content-signal-bridge.js';

const extraction = builtInAdapterRegistry.extract(document, location.href);
if (extraction) {
  const page = {
    url: extraction.url,
    canonicalUrl: extraction.canonicalUrl,
    domain: extraction.domain,
    title: extraction.title,
  };
  const article =
    extraction.status === 'SUCCESS'
      ? { content: extraction.content, wordCount: extraction.wordCount }
      : undefined;
  startContentSignalBridge(
    page,
    article,
    extraction.status === 'EXTRACTION_FAILED' ? 'EXTRACTION_FAILED' : undefined,
  );
}
