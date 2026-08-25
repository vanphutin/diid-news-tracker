# DiiD News Tracker - HTML demo presentation

Slide độc lập bằng HTML/CSS/JS, dùng để thuyết trình và quay video nộp bài. Nội dung bám các câu 1-5 của đề, phần AI đã triển khai và kết thúc bằng live-demo runbook.

## Mở slide

Mở trực tiếp `index.html` trong Chrome/Edge, hoặc chạy local server ở repository root:

```powershell
pnpm exec vite presentation --host 127.0.0.1
```

## Điều khiển

- `←` / `→`, `PageUp` / `PageDown`, `Space`: chuyển slide.
- `Home` / `End`: về slide đầu/cuối.
- `F`: fullscreen.
- `O`: slide overview.
- `N`: speaker notes (lời thoại gợi ý).
- Vuốt ngang trên màn hình cảm ứng để chuyển slide.

## Quay video

1. Mở sẵn Dashboard, Chrome/Edge có extension và Options page ở các tab riêng.
2. Trình bày slide 1-12 trong khoảng 4-5 phút.
3. Tại slide `LIVE DEMO`, chuyển sang sản phẩm thật.
4. Dùng hai slide runbook cuối để kiểm soát thứ tự demo.
5. Không để `.env`, API key, cookie hoặc lịch sử duyệt riêng tư xuất hiện trong video.

Slide có print stylesheet. Có thể dùng `Ctrl+P` và chọn Landscape/Background graphics để lưu bản PDF tham khảo.
