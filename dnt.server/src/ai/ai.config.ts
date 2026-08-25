export type AiConfig = {
  enabled: boolean;
  categories: string[];
  pollIntervalMs: number;
};

export const AI_CONFIG = Symbol('AI_CONFIG');

export function readAiConfig(): AiConfig {
  const categories = (
    process.env.AI_CATEGORIES ??
    'Technology,Economy,Politics,Sports,Education,Health,Entertainment,Others'
  )
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
  return {
    enabled: process.env.AI_ENRICHMENT_ENABLED === 'true' && Boolean(process.env.OPENAI_API_KEY),
    categories: categories.length ? categories : ['Other'],
    pollIntervalMs: Math.max(Number(process.env.AI_POLL_INTERVAL_MS ?? 5000) || 5000, 1000),
  };
}
