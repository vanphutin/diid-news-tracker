import { Module } from '@nestjs/common';
import { SessionsController } from './sessions.controller.js';
import { SessionReconciliationService } from './session-reconciliation.service.js';
@Module({ controllers: [SessionsController], providers: [SessionReconciliationService] })
export class SessionsModule {}
