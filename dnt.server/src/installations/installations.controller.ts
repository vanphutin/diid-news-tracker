import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { InstallationsService } from './installations.service.js';
@ApiTags('installations')
@Controller('installations')
export class InstallationsController {
  constructor(private readonly service: InstallationsService) {}
  @Get() @ApiOperation({ summary: 'List browser installations' }) list() {
    return this.service.list();
  }
}
