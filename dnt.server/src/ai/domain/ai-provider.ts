export type EnrichmentInput = { title: string; content: string; categories: string[] };
export type EnrichmentResult = { summary: string; category: string; confidence: number };

export interface AiProvider {
  enrich(input: EnrichmentInput): Promise<EnrichmentResult>;
}

export const AI_PROVIDER = Symbol('AI_PROVIDER');
