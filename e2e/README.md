# Kiểm thử End-to-End (Playwright) — StudySync

Thư mục này chứa 2 kịch bản End-to-End Demo theo `docs/testing/strategy.md` (Bảng 3.4 & Mục 11):

- **`E2E-01` (`TC-159`)** — `tests/e2e-01-group-meeting.spec.ts`: 5 thành viên nạp tệp `.ics`, Trưởng nhóm tìm giờ họp chung bảo vệ `BR-02`, gửi lời mời, thành viên xác nhận 1 chạm và Trưởng nhóm thấy số phản hồi cập nhật tức thì.
- **`E2E-02` (`TC-160`)** — `tests/e2e-02-missed-session.spec.ts`: Sinh viên báo lỡ buổi ôn thi đã đến giờ, nhận 1–2 khung giờ bù không đè lịch cố định (`BR-01`), lịch tuần chỉ đổi sau khi chạm chọn xác nhận (`BR-03`).

## Yêu cầu môi trường

1. PostgreSQL cục bộ đang chạy và đã cấu hình `TEST_DATABASE_URL` trong `backend/.env` (trỏ tới `localhost`/`127.0.0.1`, tên CSDL kết thúc `_test`, đã chạy đủ migration). **Tuyệt đối không trỏ tới Supabase.**
2. Đã cài phụ thuộc cho `backend/`, `frontend/` và `e2e/`:

```bash
cd e2e
npm install
```

Nếu máy đã cài Google Chrome hoặc Microsoft Edge, `playwright.config.ts` tự dùng trình duyệt cục bộ; nếu chạy trong môi trường không có trình duyệt sẵn, cài Chromium của Playwright bằng:

```bash
npx playwright install chromium
```

## Chạy kiểm thử

```bash
cd e2e
npm test
```

Playwright sẽ tự build bản production-like của `backend` (cổng `3100`, gắn `TEST_DATABASE_URL`) và `frontend` (`vite preview`, cổng `4173`), chạy 2 kịch bản E2E tuần tự và dọn sạch toàn bộ dữ liệu giả (`e2e-%@e2e.studysync-test.example.com`) trước và sau khi chạy.
