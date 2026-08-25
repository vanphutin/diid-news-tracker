import { Injectable } from '@nestjs/common';
import OpenAI from 'openai';
import {
  websiteExtractionProposalSchema,
  type WebsiteAnalysisRequest,
  type WebsiteExtractionProposal,
} from './contracts/website-analysis.schema.js';
import type { WebsiteAnalysisProvider } from './website-analysis.provider.js';

@Injectable()
export class OpenAiWebsiteAnalysisAdapter implements WebsiteAnalysisProvider {
  async analyzeWebsite(input: WebsiteAnalysisRequest): Promise<WebsiteExtractionProposal> {
    const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
    const response = await client.responses.create({
      model: process.env.OPENAI_MODEL ?? 'gpt-5-mini',
      store: false,
      instructions:
        'Propose safe CSS selectors from structural metadata only. Never output JavaScript, executable code, or selectors outside the supplied domain.',
      input: JSON.stringify({
        domain: input.domain,
        sampleUrls: input.sampleUrls,
        snapshots: input.snapshots,
      }),
      text: {
        format: {
          type: 'json_schema',
          name: 'website_extraction_proposal',
          strict: true,
          schema: {
            type: 'object',
            additionalProperties: false,
            properties: {
              domain: { type: 'string' },
              urlPatterns: { type: 'array', items: { type: 'string' }, minItems: 1, maxItems: 10 },
              selectors: {
                type: 'object',
                additionalProperties: false,
                properties: { title: { type: 'string' }, content: { type: 'string' } },
                required: ['title', 'content'],
              },
              strategy: { type: 'string', enum: ['CONFIGURED_SELECTORS'] },
              confidence: { type: 'number', minimum: 0, maximum: 1 },
              warnings: { type: 'array', items: { type: 'string' }, maxItems: 10 },
            },
            required: ['domain', 'urlPatterns', 'selectors', 'strategy', 'confidence', 'warnings'],
          },
        },
      },
    });
    const proposal = websiteExtractionProposalSchema.parse(JSON.parse(response.output_text));
    if (proposal.domain !== input.domain) throw new Error('PROPOSAL_DOMAIN_MISMATCH');
    for (const pattern of proposal.urlPatterns) {
      const normalized = new URL(pattern.replace(/\*/gu, 'sample'));
      if (normalized.protocol !== 'https:' || normalized.hostname !== input.domain)
        throw new Error('PROPOSAL_PATTERN_MISMATCH');
    }
    return proposal;
  }
}
