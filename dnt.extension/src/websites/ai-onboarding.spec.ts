import { describe, expect, it } from 'vitest';
import { sanitizeStructuralSnapshot, websiteAnalysisResponseSchema } from './ai-onboarding.js';

describe('AI onboarding boundary', () => {
  it('keeps only bounded structural metadata and excludes sensitive fields', () => {
    const snapshot = sanitizeStructuralSnapshot('https://example.com/story', [
      {
        tag: 'input',
        id: 'email',
        classes: ['field'],
        role: 'textbox',
        textLength: 0,
        value: 'person@example.com',
        html: '<input value="person@example.com">',
      },
    ]);
    expect(snapshot.elements).toEqual([
      { tag: 'input', id: 'email', classes: ['field'], role: 'textbox', textLength: 0 },
    ]);
    expect(JSON.stringify(snapshot)).not.toContain('person@example.com');
  });

  it('rejects executable or low-confidence proposals before local testing', () => {
    expect(() =>
      websiteAnalysisResponseSchema.parse({
        analysisId: 'analysis-1',
        status: 'COMPLETED',
        proposal: {
          domain: 'example.com',
          urlPatterns: ['https://example.com/*'],
          selectors: { title: 'h1', content: 'javascript:alert(1)' },
          strategy: 'CONFIGURED_SELECTORS',
          confidence: 0.9,
          warnings: [],
        },
      }),
    ).toThrow();
  });
});
