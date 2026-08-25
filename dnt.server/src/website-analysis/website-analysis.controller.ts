import { Body, Controller, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { WebsiteAnalysisService } from './website-analysis.service.js';

@ApiTags('website-analysis')
@Controller('website-analysis')
export class WebsiteAnalysisController {
  constructor(private readonly service: WebsiteAnalysisService) {}

  @Post()
  @ApiOperation({ summary: 'Create a human-reviewed website extraction proposal' })
  analyze(@Body() body: unknown) {
    return this.service.analyze(body);
  }
}
