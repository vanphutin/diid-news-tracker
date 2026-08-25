# Kịch bản video demo 5-8 phút

## 0:00-0:40 - Mở đầu

- Giới thiệu mục tiêu: extension thu thập activity đọc báo, server lưu event/session, dashboard realtime và AI value-add.
- Nêu phạm vi: Câu 1-5 full-stack, ba website bắt buộc, không làm Câu 8-9.

## 0:40-1:30 - Kiến trúc

- Mở sơ đồ draw.io và chỉ ba module: Manifest V3 extension, NestJS/PostgreSQL server, React dashboard.
- Giải thích IndexedDB offline queue, append-only events + session projection, REST authoritative và SSE notification.
- Nhấn mạnh OpenAI key chỉ ở server; AI chạy bất đồng bộ.

## 1:30-2:45 - Tracking thực tế

- Mở một bài VnExpress/Dân Trí/Tuổi Trẻ và dashboard cạnh nhau.
- Chỉ session mới, URL/title/domain, trạng thái realtime và timeline `PAGE_ENTER`/`PAGE_ACTIVE`.
- Chuyển tab hoặc ẩn trang để xuất hiện `PAGE_INACTIVE`, quay lại để có `PAGE_ACTIVE`.
- Giải thích reading time là tổng active segments, không phải thời gian tab mở.

## 2:45-3:30 - Dashboard

- Chuyển qua Overview, Sessions, Articles và Timeline.
- Dùng installation filter.
- Chỉ biểu đồ active time và session duration từ PostgreSQL.

## 3:30-4:15 - Offline và idempotency

- Tắt server ngắn, mở bài hoặc tương tác, chỉ queue diagnostics trong extension.
- Bật server lại và cho thấy queue flush.
- Giải thích duplicate `event_id` được acknowledge, database không double-count.
- Nếu không muốn thao tác mạng trong video, dùng kết quả test `durable-delivery.spec.ts` làm fallback.

## 4:15-5:10 - AI enrichment

- Với AI bật, mở Articles và chỉ trạng thái pending rồi summary/category/confidence.
- Nêu structured JSON Schema, hai bounded attempts và ingestion không chờ AI.
- Fallback không tốn API: chỉ các UI states `disabled/pending/failed` và test evidence.

## 5:10-6:15 - Thêm website

- Mở Options Page, chỉ đúng hai lựa chọn Manual và Analyze with AI.
- Điền 1 sample URL, giải thích tối đa 3 URL.
- Với AI path, chỉ consent và dữ liệu structural snapshot được gửi.
- Nhấn mạnh AI chỉ điền proposal; vẫn phải Test, xem Preview và bấm Save & Enable.

## 6:15-7:10 - Bảy tình huống Câu 5

- Lướt bảng trong `docs/HARDENING_EVIDENCE.md`.
- Nhấn vào các điểm: multi-tab, rapid switch, idle, abrupt close reconciliation, duplicate, offline, selector failure.

## 7:10-7:40 - Kiểm định và kết luận

- Chạy hoặc hiển thị kết quả `pnpm check`: 56 test bắt buộc và ba build thành công.
- Chỉ ZIP artifact, `manifest.json` ở root và kết quả secret scan.
- Nêu hạn chế trung thực: attention heuristic, live HTML biến động, local single-server, không Web Store publication.

## Demo seed fallback

Nếu không muốn dùng lịch sử duyệt thật:

```powershell
pnpm demo:seed
```

Sau đó refresh dashboard và chọn installation ID vừa được in ra terminal.
