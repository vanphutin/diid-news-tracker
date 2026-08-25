// @vitest-environment happy-dom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import type { Article } from '../api/schemas.js';
import { EnrichmentState } from './enrichment-state.js';

afterEach(cleanup);

const article = (status: Article['enrichmentStatus']): Article => ({
  id: 'article-1',
  canonicalUrl: 'https://example.com/article',
  domain: 'example.com',
  title: 'Article',
  firstSeenAt: '2026-08-24T00:00:00.000Z',
  lastSeenAt: '2026-08-24T00:00:00.000Z',
  enrichmentStatus: status,
  enrichmentSummary: status === 'COMPLETED' ? 'One. Two. Three.' : null,
  enrichmentCategory: status === 'COMPLETED' ? 'Technology' : null,
  enrichmentConfidence: status === 'COMPLETED' ? 0.9 : null,
});

describe('EnrichmentState', () => {
  it.each([
    ['PENDING', 'AI enrichment pending'],
    ['PROCESSING', 'AI enrichment pending'],
    ['FAILED', 'AI enrichment failed'],
    ['DISABLED', 'AI enrichment disabled'],
  ] as const)('shows %s state', (status, expected) => {
    render(<EnrichmentState article={article(status)} />);
    expect(screen.getByText(expected)).toBeTruthy();
  });

  it('shows the persisted summary, category, and confidence', () => {
    render(<EnrichmentState article={article('COMPLETED')} />);
    expect(screen.getByText('One. Two. Three.')).toBeTruthy();
    expect(screen.getByText('Technology · 90%')).toBeTruthy();
  });
});
