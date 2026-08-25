import { Module } from '@nestjs/common';
import { OpenAiWebsiteAnalysisAdapter } from './openai-website-analysis.adapter.js';
import { WebsiteAnalysisController } from './website-analysis.controller.js';
import { WEBSITE_ANALYSIS_PROVIDER } from './website-analysis.provider.js';
import { WebsiteAnalysisService } from './website-analysis.service.js';

@Module({
  controllers: [WebsiteAnalysisController],
  providers: [
    OpenAiWebsiteAnalysisAdapter,
    { provide: WEBSITE_ANALYSIS_PROVIDER, useExisting: OpenAiWebsiteAnalysisAdapter },
    WebsiteAnalysisService,
  ],
})
export class WebsiteAnalysisModule {}
