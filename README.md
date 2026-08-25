# DiiD News Tracker

Hệ thống full-stack local-first thu thập, lưu trữ và phân tích hoạt động đọc báo trên Chrome. Bài làm tập trung Câu 1-5 của đề DiiD và tích hợp AI ở hai vai trò tách biệt: tóm tắt/phân loại bài báo bất đồng bộ và đề xuất cấu hình website mới có người dùng phê duyệt.

## Chức năng đã hoàn thành

- Chrome Extension Manifest V3 theo dõi VnExpress, Dân Trí và Tuổi Trẻ.
- Thu thập URL, domain, tiêu đề, nội dung chính, thời điểm bắt đầu/kết thúc và trạng thái attention.
- Bốn event `PAGE_ENTER`, `PAGE_ACTIVE`, `PAGE_INACTIVE`, `PAGE_LEAVE`.
- Active reading time dựa trên active tab, page visibility, window focus, interaction và idle timeout.
- Session độc lập theo tab/document; duplicate delivery không tính thời gian hai lần.
- IndexedDB persist-before-send, offline retry và khôi phục qua service-worker restart.
- NestJS API, PostgreSQL/Prisma, append-only event log và session projection.
- Reconciliation cho session thiếu `PAGE_LEAVE` khi Chrome đóng đột ngột.
- React dashboard realtime: responsive overview, analytics, installations, searchable/filterable cursor-paginated sessions/articles, detail panels và contextual event timeline.
- SSE/RxJS notification; REST/PostgreSQL vẫn là nguồn dữ liệu authoritative.
- AI article enrichment bất đồng bộ: summary 3-5 câu, category và confidence.
- Thêm website bằng hai con đường: Manual hoặc Analyze with AI; guided flow bắt buộc test, preview, deterministic article-likelihood evidence và `Save & Enable`.
- ZIP extension build artifact; không publish Chrome Web Store.

## Kiến trúc

```text
Chrome Extension (MV3)
  content scripts -> extraction + attention state machine
  service worker  -> IndexedDB queue -> HTTP batch delivery
                                  |
                                  v
NestJS Server -> validation -> transactional event log/session projection -> PostgreSQL
      |                                                        |
      |-> SSE/RxJS change notification                         |-> AI workers
      v                                                        |   OpenAI Responses API
React Dashboard <- REST refetch/TanStack Query <---------------+
```

Ranh giới chính: extension sở hữu extraction/browser signals/durable queue; server sở hữu persistence, projection, reconciliation và OpenAI; dashboard chỉ đọc REST và dùng SSE để refetch. Wire schemas nằm riêng trong từng module.

Tài liệu: [contract](docs/PROJECT_CONTRACT.md), [implementation plan](docs/IMPLEMENTATION_PLAN.md), [dashboard/realtime](docs/DASHBOARD_REALTIME.md), [article AI](docs/ARTICLE_AI_ENRICHMENT.md), [AI onboarding](docs/AI_WEBSITE_ONBOARDING.md), [hardening evidence](docs/HARDENING_EVIDENCE.md), [acceptance traceability](docs/ACCEPTANCE_TRACEABILITY.md), [demo script](docs/DEMO_SCRIPT.md).

Sơ đồ kỹ thuật có thể chỉnh sửa bằng draw.io: [system-architecture.drawio](docs/architecture/system-architecture.drawio).

## Mô tả giải pháp cho Câu 1-5

1. **Thu thập dữ liệu bài báo:** content script chọn adapter theo domain, trích xuất canonical URL, domain, title và nội dung chính về cùng một kết quả chuẩn hóa. Ba adapter built-in hỗ trợ VnExpress, Dân Trí và Tuổi Trẻ; registry cho phép thêm website mà không sửa tracking core.
2. **Theo dõi trạng thái đọc:** mỗi tab/document lifecycle có một `sessionId` riêng. State machine kết hợp active tab, page visibility, window focus, interaction, heartbeat và idle timeout để phát bốn event `PAGE_ENTER`, `PAGE_ACTIVE`, `PAGE_INACTIVE`, `PAGE_LEAVE`.
3. **Lưu trữ tin cậy:** extension persist event vào IndexedDB trước khi gửi batch. NestJS xác thực payload và ghi append-only event log cùng session projection trong transaction; `eventId` và `(sessionId, sequence)` bảo đảm idempotency/thứ tự.
4. **Tổng hợp và hiển thị:** PostgreSQL/REST là nguồn authoritative. React dashboard hiển thị overview, article, session, timeline, installation filter và active time; SSE chỉ thông báo thay đổi để TanStack Query refetch.
5. **Xử lý tình huống thực tế:** session/tab độc lập, duplicate không double-count, offline queue tự retry, session thiếu leave được timeout, selector/AI failure bị cô lập. Bằng chứng cho multi-tab, rapid switching, idle, abrupt close, duplicate, offline, selector failure và AI failure nằm trong [hardening evidence](docs/HARDENING_EVIDENCE.md).

Ảnh chụp kết quả được đặt tại [`images-results/`](images-results/README.md). Thư mục đã có checklist và quy ước tên; người nộp bổ sung ảnh chụp từ môi trường demo thực tế trước khi gửi bài.

## Yêu cầu môi trường

- Node.js 22+, pnpm 10.15.0 qua Corepack.
- Docker Desktop/Docker Compose.
- Chrome/Chromium hỗ trợ Manifest V3.
- OpenAI API key chỉ khi chạy AI thật.

## Cài đặt sạch

```powershell
corepack enable
corepack prepare pnpm@10.15.0 --activate
pnpm install --frozen-lockfile
Copy-Item .env.example .env
pnpm docker:up
pnpm --filter @dnt/server prisma:deploy
pnpm build
```

macOS/Linux dùng `cp .env.example .env`. Chạy `docker compose ps` và xác nhận PostgreSQL `healthy`.

## Chạy hệ thống

Mở hai terminal:

```powershell
pnpm --filter @dnt/server dev
pnpm --filter @dnt/client dev
```

- Dashboard: `http://localhost:5173`
- API: `http://localhost:3000/api`
- Swagger: `http://localhost:3000/api/docs`
- Health: `http://localhost:3000/api/health`

## Load extension unpacked

1. Chạy `pnpm --filter @dnt/extension build`.
2. Mở `chrome://extensions`, bật **Developer mode**.
3. Chọn **Load unpacked** và thư mục `dnt.extension/dist`.
4. Mở bài báo VnExpress, Dân Trí hoặc Tuổi Trẻ, sau đó xem dashboard.

## Cấu hình AI

Không commit `.env`. Key chỉ được đọc bởi `dnt.server`.

```env
AI_ENRICHMENT_ENABLED=true
AI_ENABLED=true
OPENAI_API_KEY=your-server-side-key
OPENAI_MODEL=gpt-5-mini
```

## Thêm website mới

Options Page có đúng hai đường: **Manual configuration** hoặc **Analyze with AI**. Cả hai phải có optional host permission, test 1-3 sample URLs, extraction confidence tối thiểu `0.75`, article likelihood tối thiểu `0.50`, xem preview và bấm `Save & Enable`. Article likelihood dùng metadata/structure deterministic; AI confidence một mình không thể enable website. AI không thể cấp permission, chạy code sinh ra, lưu hoặc tự enable website.

## Dữ liệu demo không riêng tư

Khởi động server rồi chạy:

```powershell
pnpm demo:seed
```

Lệnh tạo một installation/session giả với chuỗi event đầy đủ, không dùng lịch sử duyệt thật.

## Slide quay video demo

Bộ slide HTML/CSS/JS độc lập nằm tại `presentation/index.html`. Slide bám các câu 1-5, kiến trúc, AI value-add, quyết định kỹ thuật, kiểm định, hạn chế và kết thúc bằng live-demo runbook.

```powershell
pnpm exec vite presentation --host 127.0.0.1
```

Điều khiển bằng phím mũi tên; nhấn `F` để fullscreen, `O` để mở slide overview và `N` để xem speaker notes. Xem hướng dẫn chi tiết tại `presentation/README.md`.

## Test và kiểm định

```powershell
pnpm check
```

Lệnh chạy format check, ESLint, typecheck, 57 test bắt buộc và ba production builds. Ba live-adapter test là opt-in:

```powershell
$env:RUN_LIVE_ADAPTER_TESTS='true'
pnpm --filter @dnt/extension test -- live-adapters.smoke.spec.ts
```

## Tạo ZIP extension

```powershell
pnpm package:extension
```

Artifact: `artifacts/diid-news-tracker-extension.zip`. ZIP có `manifest.json` ở root và chỉ chứa production extension. Đây không phải gói publish Chrome Web Store.

## Event model và thời gian đọc

Event có `schemaVersion`, unique `eventId`, `sessionId`, `installationId`, `sequence`, `eventType`, `occurredAt`, page identity và attention state; server thêm `receivedAt`. Article content chủ yếu chỉ gửi ở `PAGE_ENTER`. Server lưu event append-only và cập nhật projection trong cùng transaction. Reading time là tổng active segments, không phải `endedAt - startedAt`.

## Quyết định kỹ thuật chính

- Manifest V3 + IndexedDB vì service worker có thể bị suspend.
- PostgreSQL uniqueness cho idempotency authoritative.
- SSE thay WebSocket vì chỉ cần notification một chiều.
- RxJS in-process cho phạm vi local single-server; không thêm Redis.
- PostgreSQL-backed AI worker để ingestion không chờ OpenAI.
- Registry + safe selectors để thêm website không sửa tracking core.
- Strict structured output và validation hai phía cho AI proposal.

## Hạn chế và phần không làm

- Reading time là attention heuristic, không chứng minh người dùng đã đọc/hiểu.
- Public HTML có thể thay đổi; deterministic fixtures là bằng chứng chính, live tests là opt-in.
- Realtime dành cho một server instance local.
- Dashboard bundle cảnh báo khoảng 654 KB do Recharts nhưng build thành công.
- Không authentication, cloud deploy hoặc Chrome Web Store publication.
- Không làm Câu 8 phân tích sở thích và Câu 9 dự đoán thời gian đọc.
- AI thật cần key/quota; AI lỗi không ảnh hưởng tracking/ingestion.

## Dừng hệ thống

`pnpm docker:down` giữ Docker volume. Chỉ dùng `docker compose down -v` khi chủ động muốn xóa toàn bộ database local.
