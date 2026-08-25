import { Body, Controller, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { EventsService } from './events.service.js';
import { IngestBatchDto, IngestEventDto } from './contracts/ingest-event.dto.js';

@ApiTags('events')
@Controller('events')
export class EventsController {
  constructor(private readonly service: EventsService) {}
  @Post() @ApiOperation({ summary: 'Ingest one reading event' }) ingest(
    @Body() dto: IngestEventDto,
  ) {
    return this.service.ingest(dto);
  }
  @Post('batch') @ApiOperation({ summary: 'Ingest up to 100 reading events' }) batch(
    @Body() dto: IngestBatchDto,
  ) {
    return this.service.ingestBatch(dto.events);
  }
}
