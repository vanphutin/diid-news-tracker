import type { Article } from '../api/schemas.js';

export function EnrichmentState({ article }: { article: Article }): React.JSX.Element {
  switch (article.enrichmentStatus) {
    case 'COMPLETED':
      return (
        <div>
          <p>{article.enrichmentSummary}</p>
          <p className="mt-1 text-xs text-slate-500">
            {article.enrichmentCategory} · {Math.round((article.enrichmentConfidence ?? 0) * 100)}%
          </p>
        </div>
      );
    case 'PENDING':
    case 'PROCESSING':
      return <span className="text-amber-700">AI enrichment pending</span>;
    case 'FAILED':
      return <span className="text-rose-700">AI enrichment failed</span>;
    default:
      return <span className="text-slate-500">AI enrichment disabled</span>;
  }
}
