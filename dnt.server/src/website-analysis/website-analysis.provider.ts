import type {
  WebsiteAnalysisRequest,
  WebsiteExtractionProposal,
} from './contracts/website-analysis.schema.js';

export interface WebsiteAnalysisProvider {
  analyzeWebsite(input: WebsiteAnalysisRequest): Promise<WebsiteExtractionProposal>;
}

export const WEBSITE_ANALYSIS_PROVIDER = Symbol('WEBSITE_ANALYSIS_PROVIDER');
