import {
  BadRequestException,
  Inject,
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';
import { PrismaService } from '../database/prisma.service.js';
import {
  websiteAnalysisRequestSchema,
  websiteExtractionProposalSchema,
  type WebsiteAnalysisRequest,
} from './contracts/website-analysis.schema.js';
import {
  WEBSITE_ANALYSIS_PROVIDER,
  type WebsiteAnalysisProvider,
} from './website-analysis.provider.js';

@Injectable()
export class WebsiteAnalysisService {
  constructor(
    private readonly prisma: PrismaService,
    @Inject(WEBSITE_ANALYSIS_PROVIDER) private readonly provider: WebsiteAnalysisProvider,
  ) {}

  async analyze(raw: unknown) {
    const parsed = websiteAnalysisRequestSchema.safeParse(raw);
    if (!parsed.success) throw new BadRequestException('INVALID_WEBSITE_ANALYSIS_REQUEST');
    const request = parsed.data;
    if (process.env.AI_ENABLED === 'false') {
      const record = await this.prisma.websiteAnalysis.create({
        data: {
          domain: request.domain,
          sampleUrls: request.sampleUrls,
          status: 'FAILED',
          promptVersion: 'website-analysis-v1',
          attempts: 0,
          error: 'AI_DISABLED',
          completedAt: new Date(),
        },
      });
      throw new ServiceUnavailableException({
        status: 'ANALYSIS_FAILED',
        analysisId: record.id,
        message: 'AI_DISABLED',
      });
    }
    let lastError: unknown;
    for (let attempt = 1; attempt <= 2; attempt += 1) {
      try {
        const proposal = websiteExtractionProposalSchema.parse(
          await this.provider.analyzeWebsite(request),
        );
        this.validateProposal(request, proposal);
        const record = await this.prisma.websiteAnalysis.create({
          data: {
            domain: request.domain,
            sampleUrls: request.sampleUrls,
            status: 'COMPLETED',
            proposal,
            model: process.env.OPENAI_MODEL ?? 'gpt-5-mini',
            promptVersion: 'website-analysis-v1',
            confidence: proposal.confidence,
            attempts: attempt,
            completedAt: new Date(),
          },
        });
        return { analysisId: record.id, status: 'COMPLETED' as const, proposal };
      } catch (error) {
        lastError = error;
      }
    }
    const record = await this.prisma.websiteAnalysis.create({
      data: {
        domain: request.domain,
        sampleUrls: request.sampleUrls,
        status: 'FAILED',
        model: process.env.OPENAI_MODEL ?? 'gpt-5-mini',
        promptVersion: 'website-analysis-v1',
        attempts: 2,
        error: 'AI_PROVIDER_FAILED',
        completedAt: new Date(),
      },
    });
    void lastError;
    throw new ServiceUnavailableException({
      status: 'ANALYSIS_FAILED',
      analysisId: record.id,
      message: 'WEBSITE_ANALYSIS_FAILED',
    });
  }

  private validateProposal(
    request: WebsiteAnalysisRequest,
    proposal: ReturnType<typeof websiteExtractionProposalSchema.parse>,
  ): void {
    if (proposal.domain !== request.domain) throw new Error('PROPOSAL_DOMAIN_MISMATCH');
    for (const pattern of proposal.urlPatterns) {
      const url = new URL(pattern.replace(/\*/gu, 'sample'));
      if (url.protocol !== 'https:' || url.hostname !== request.domain)
        throw new Error('PROPOSAL_PATTERN_MISMATCH');
    }
  }
}
