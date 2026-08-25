import { Module } from '@nestjs/common';
import { AI_CONFIG, readAiConfig } from './ai.config.js';
import { AI_PROVIDER } from './domain/ai-provider.js';
import { EnrichmentWorker } from './enrichment.worker.js';
import { OpenAiResponsesAdapter } from './openai-responses.adapter.js';

@Module({
  providers: [
    { provide: AI_CONFIG, useFactory: readAiConfig },
    OpenAiResponsesAdapter,
    { provide: AI_PROVIDER, useExisting: OpenAiResponsesAdapter },
    EnrichmentWorker,
  ],
})
export class AiModule {}
