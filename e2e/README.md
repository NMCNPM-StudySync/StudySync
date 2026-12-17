# Kiểm thử End-to-End (Playwright) — StudySync

Thư mục này chứa 2 kịch bản End-to-End Demo và 3 bộ kịch bản hồi quy / kiểm thử hệ thống theo `docs/testing/strategy.md` (Bảng 3.4 & Mục 11), Issue `#277` và Issue `#279`:

- **`E2E-01` (`TC-159`)** — `tests/e2e-01-group-meeting.spec.ts`: 5 thành viên nạp tệp `.ics`, Trưởng nhóm tìm giờ họp chung bảo vệ `BR-02`, gửi lời mời, thành viên xác nhận 1 chạm, đối chiếu buổi họp hiển thị trên `/calendar` sau khi tải lại và Trưởng nhóm thấy số phản hồi cập nhật tức thì.
- **`E2E-02` (`TC-160`)** — `tests/e2e-02-missed-session.spec.ts`: Sinh viên báo lỡ buổi ôn thi đã đến giờ, nhận 1–2 khung giờ bù không đè lịch cố định (`BR-01`), lịch tuần chỉ đổi sau khi chạm chọn xác nhận (`BR-03`).
- **`E2E-03` (US-22)** — `tests/e2e-03-mark-studied.spec.ts`: Sinh viên đánh dấu đã học một khung giờ học trên Lịch tuần, trang Thống kê cộng đúng thời lượng một lần.
- **`E2E-04` (Issue `#279`, US-23–28)** — `tests/e2e-04-meetings-notifications.spec.ts`: 4 kịch bản đa phiên trình duyệt độc lập cho nhóm 5 tài khoản giả với lịch biết trước: (1) quyền tổ chức họp (Trưởng nhóm / thành viên được ủy quyền / thành viên thường), khung 5/5, 2 thời lượng, tuần không có giờ chung đủ dài và biên hết phương án; (2) gửi lời mời, nhận/từ chối/để chờ, đối chiếu Trưởng nhóm và `/calendar` sau tải lại, thao tác lặp và lời mời bị thay thế (`409`); (3) bảo mật `BR-02` bằng chuỗi canary và hành vi tài khoản đã rời nhóm; (4) nhắc việc `US-28` theo cửa sổ 1 giờ / 24 giờ, việc đã xong, việc xa hạn, ghi giờ chạy/múi giờ và trạng thái sau khi mở lại.
- **`E2E-05` (`TC-217`–`TC-220`, Issue `#277`)** — `tests/e2e-05-personal-calendar-import.spec.ts`: Kiểm thử E2E lịch cá nhân (`US-08`–`US-15`): CRUD sự kiện cố định & việc cần làm (`BR-01`, `BR-04`, `BR-08`) và phân biệt 4 loại mục trên Lịch tuần; nhập `.ics` (`RRULE`, `EXDATE`, `DURATION`, `VALUE=DATE`) và `.csv` hợp lệ + nhập lại bản trùng; biên dung lượng `5 MB` (`413 BR-05`), từ chối nguyên tệp lỗi và cắt `20` lỗi (`422 BR-06`); ranh giới `00:00` giờ Việt Nam qua tuần mới (`BR-07`).
- **`E2E-06` (Issue #278, US-17 đến US-22)** — `tests/e2e-06-scheduling-replan.spec.ts`: Đề xuất nằm trọn khoảng rảnh và lịch kín (`BR-01`), từ chối rồi nhận đề xuất khác, báo lỡ và chọn đúng một giờ bù, không còn giờ bù, tái xếp khi có lịch phát sinh (`BR-03`), đánh dấu đã học và đối chiếu thống kê.
- **`E2E-07` (Issue `#276`, US-01–07, BR-02, BR-08)** — `tests/e2e-07-auth-session-groups.spec.ts`: Vòng đời tài khoản & phiên (đăng ký, trùng email, đăng nhập đúng/sai, sửa tên + tải lại, phiên còn hạn/hết hạn, đăng xuất), vòng đời nhóm với 3 phiên độc lập (Trưởng nhóm, Thành viên, Người ngoài), biên tên 100 ký tự Unicode sau trim, tạo lại link mời, chuyển quyền Trưởng nhóm, người cuối rời nhóm (dọn dữ liệu nhóm, giữ lịch cá nhân) và kiểm tra lớp bảo vệ tần suất auth (`#273`).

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

Playwright sẽ tự build bản production-like của `backend` (cổng `3100`, gắn `TEST_DATABASE_URL`, `REMINDER_POLL_SECONDS=2`) và `frontend` (`NODE_ENV=production`, `vite preview`, cổng `4173`), chạy 11 ca E2E tuần tự và dọn sạch toàn bộ dữ liệu giả (`e2e-%@e2e.studysync-test.example.com`) trước và sau khi chạy.
