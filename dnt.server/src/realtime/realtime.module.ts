import { Global, Module } from '@nestjs/common';
import { RealtimeController } from './realtime.controller.js';
import { RealtimePublisher } from './realtime.publisher.js';
@Global()
@Module({
  controllers: [RealtimeController],
  providers: [RealtimePublisher],
  exports: [RealtimePublisher],
})
export class RealtimeModule {}
