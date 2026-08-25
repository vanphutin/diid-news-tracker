import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module.js';
import { RequestLoggingInterceptor } from './common/request-logging.interceptor.js';
import { SafeHttpExceptionFilter } from './common/safe-http-exception.filter.js';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, { bodyParser: false });
  const allowedOrigins = (
    process.env.CLIENT_ORIGINS ??
    process.env.CLIENT_ORIGIN ??
    'http://localhost:5173'
  )
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
  app.enableCors({ origin: allowedOrigins });
  app.useBodyParser('json', { limit: process.env.JSON_BODY_LIMIT ?? '600kb' });
  app.setGlobalPrefix('api');
  app.useGlobalInterceptors(new RequestLoggingInterceptor());
  app.useGlobalFilters(new SafeHttpExceptionFilter());
  app.useGlobalPipes(
    new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
  );
  const document = SwaggerModule.createDocument(
    app,
    new DocumentBuilder().setTitle('DiiD News Tracker API').setVersion('1').build(),
  );
  SwaggerModule.setup('api/docs', app, document);
  await app.listen(Number(process.env.SERVER_PORT ?? 3000));
}

void bootstrap();
