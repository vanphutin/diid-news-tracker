import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AppController } from './app.controller.js';
import { ArticlesModule } from './articles/articles.module.js';
import { DatabaseModule } from './database/database.module.js';
import { EventsModule } from './events/events.module.js';
import { HealthModule } from './health/health.module.js';
import { SessionsModule } from './sessions/sessions.module.js';
import { RealtimeModule } from './realtime/realtime.module.js';
import { AnalyticsModule } from './analytics/analytics.module.js';
import { InstallationsModule } from './installations/installations.module.js';
import { AiModule } from './ai/ai.module.js';
import { WebsiteAnalysisModule } from './website-analysis/website-analysis.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, envFilePath: ['../.env', '.env'] }),
    DatabaseModule,
    AiModule,
    WebsiteAnalysisModule,
    RealtimeModule,
    EventsModule,
    SessionsModule,
    ArticlesModule,
    AnalyticsModule,
    InstallationsModule,
    HealthModule,
  ],
  controllers: [AppController],
})
export class AppModule {}
