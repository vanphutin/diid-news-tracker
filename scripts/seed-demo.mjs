import { randomUUID } from 'node:crypto';

const apiBase = process.env.API_BASE_URL ?? 'http://localhost:3000/api';
const installationId = randomUUID();
const sessionId = randomUUID();
const started = new Date();
const at = (seconds) => new Date(started.getTime() + seconds * 1000).toISOString();
const base = {
  schemaVersion: 1,
  sessionId,
  installationId,
  page: {
    url: 'https://vnexpress.net/du-lieu-demo-diid.html',
    canonicalUrl: 'https://vnexpress.net/du-lieu-demo-diid.html',
    domain: 'vnexpress.net',
    title: 'Bài báo demo DiiD News Tracker',
  },
  browser: { tabId: 99, windowId: 1, pageVisible: true, windowFocused: true },
};
const events = [
  {
    ...base,
    eventId: randomUUID(),
    sequence: 0,
    eventType: 'PAGE_ENTER',
    occurredAt: at(0),
    article: {
      content:
        'Đây là nội dung demo phục vụ buổi trình bày DiiD News Tracker. Dữ liệu này không đến từ lịch sử duyệt web cá nhân. Hệ thống dùng event để tính thời gian đọc chủ động, lưu phiên đọc và cập nhật dashboard theo thời gian thực.',
      wordCount: 44,
    },
  },
  { ...base, eventId: randomUUID(), sequence: 1, eventType: 'PAGE_ACTIVE', occurredAt: at(1) },
  {
    ...base,
    eventId: randomUUID(),
    sequence: 2,
    eventType: 'PAGE_INACTIVE',
    occurredAt: at(16),
  },
  {
    ...base,
    eventId: randomUUID(),
    sequence: 3,
    eventType: 'PAGE_LEAVE',
    occurredAt: at(20),
    reason: 'DEMO_COMPLETE',
  },
];

const response = await fetch(`${apiBase}/events/batch`, {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ events }),
});
if (!response.ok) throw new Error(`Demo seed failed with HTTP ${response.status}`);
const result = await response.json();
console.log(
  JSON.stringify(
    {
      installationId,
      sessionId,
      accepted: result.accepted?.length ?? 0,
      dashboard: 'http://localhost:5173',
    },
    null,
    2,
  ),
);
