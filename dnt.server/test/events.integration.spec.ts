/* eslint-disable @typescript-eslint/no-unsafe-argument, @typescript-eslint/no-unsafe-member-access */
import { ValidationPipe, type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { PrismaService } from '../src/database/prisma.service.js';

const installationId = '30000000-0000-4000-8000-000000000001';
const sessionId = '20000000-0000-4000-8000-000000000001';

function event(sequence: number, eventType: string, second: number) {
  return {
    schemaVersion: 1,
    eventId: `10000000-0000-4000-8000-${String(sequence + 1).padStart(12, '0')}`,
    sessionId,
    installationId,
    sequence,
    eventType,
    occurredAt: `2026-01-01T00:00:${String(second).padStart(2, '0')}.000Z`,
    page: {
      url: 'https://example.com/news/a',
      canonicalUrl: 'https://example.com/news/a',
      domain: 'example.com',
      title: 'Article A',
    },
    browser: { tabId: 10, windowId: 1, pageVisible: true, windowFocused: true },
  };
}

describe('event API (PostgreSQL)', () => {
  let app: INestApplication;
  let prisma: PrismaService;

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = module.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
    );
    await app.init();
    prisma = app.get(PrismaService);
  });

  beforeEach(async () => {
    await prisma.readingEvent.deleteMany();
    await prisma.readingSession.deleteMany();
    await prisma.article.deleteMany();
    await prisma.installation.deleteMany();
  });

  afterAll(async () => app.close());

  it('projects a chain transactionally and acknowledges duplicate delivery', async () => {
    for (const item of [
      event(0, 'PAGE_ENTER', 0),
      event(1, 'PAGE_ACTIVE', 1),
      event(2, 'PAGE_INACTIVE', 11),
      event(3, 'PAGE_ACTIVE', 20),
      event(4, 'PAGE_LEAVE', 25),
    ]) {
      expect(
        (await request(app.getHttpServer()).post('/api/events').send(item).expect(201)).body
          .accepted,
      ).toEqual([item.eventId]);
    }

    const duplicate = await request(app.getHttpServer())
      .post('/api/events')
      .send(event(4, 'PAGE_LEAVE', 25))
      .expect(201);
    expect(duplicate.body).toMatchObject({
      accepted: [],
      duplicates: [event(4, 'PAGE_LEAVE', 25).eventId],
    });

    const detail = await request(app.getHttpServer()).get(`/api/sessions/${sessionId}`).expect(200);
    expect(detail.body).toMatchObject({
      status: 'CLOSED',
      activeDurationMs: 15000,
      lastSequence: 4,
    });
    expect(detail.body.events).toHaveLength(5);
    expect(await prisma.readingEvent.count()).toBe(5);
  });

  it('validates batch input and exposes paginated article/session queries', async () => {
    await request(app.getHttpServer())
      .post('/api/events/batch')
      .send({ events: [event(0, 'PAGE_ENTER', 0), event(1, 'PAGE_ACTIVE', 1)] })
      .expect(201);
    const sessions = await request(app.getHttpServer())
      .get(`/api/sessions?installationId=${installationId}&limit=1`)
      .expect(200);
    const articles = await request(app.getHttpServer())
      .get('/api/articles?domain=example.com')
      .expect(200);
    expect(sessions.body.items).toHaveLength(1);
    expect(articles.body.items).toHaveLength(1);
  });
});
