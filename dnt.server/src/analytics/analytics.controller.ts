import { Controller, Get, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { AnalyticsService } from './analytics.service.js';
@ApiTags('analytics')
@Controller('analytics')
export class AnalyticsController {
  constructor(private readonly service: AnalyticsService) {}
  @Get('overview') @ApiOperation({ summary: 'Get reading overview analytics' }) overview(
    @Query('installationId') installationId?: string,
  ) {
    return this.service.overview(installationId);
  }
}
