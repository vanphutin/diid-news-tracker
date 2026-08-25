import { Controller, Query, Sse, type MessageEvent } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { interval, map, merge, type Observable } from 'rxjs';
import { RealtimeQueryDto } from './contracts/realtime-query.dto.js';
import { RealtimePublisher } from './realtime.publisher.js';

@ApiTags('realtime')
@Controller('realtime')
export class RealtimeController {
  constructor(private readonly publisher: RealtimePublisher) {}
  @Sse('events')
  @ApiOperation({ summary: 'Stream change notifications and heartbeats' })
  events(@Query() query: RealtimeQueryDto): Observable<MessageEvent> {
    const changes = this.publisher
      .eventsFor(query.installationId)
      .pipe(map((data) => ({ type: 'session-changed', data })));
    const heartbeat = interval(15_000).pipe(
      map(() => ({
        type: 'heartbeat',
        data: { type: 'HEARTBEAT', occurredAt: new Date().toISOString() },
      })),
    );
    return merge(changes, heartbeat);
  }
}
