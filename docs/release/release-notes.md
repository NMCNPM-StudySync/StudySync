# StudySync v1.0.0 – Bản ổn định bàn giao

Giai đoạn M6 Cuối kỳ (Tuần 9, sau Sprint 4 / v0.3.0) · Ngày phát hành dự kiến: 22/12/2026 *(công bố chính thức sau khi reviewer duyệt biên bản #287)* · Người phát hành: Lê Huỳnh Anh Thư (`@lehuynhanhhthu`)
- **Bản chạy thật (FE):** https://study-sync-phi-dusky.vercel.app
- **API Production (BE):** https://studysync-backend-prod.onrender.com/api (Health: https://studysync-backend-prod.onrender.com/health)
- **GitHub Release:** https://github.com/NMCNPM-StudySync/StudySync/releases/tag/v1.0.0 *(đã gắn tag `v1.0.0` và chuẩn bị bản nháp Release; công bố sau khi Nhi xác nhận biên bản)*
- **Tag & SHA deploy (`v1.0.0`):** `63e5498` (`63e5498f96e56ae3e4c97c8152e55769a82a329d`) — cả Vercel Production và Render Live đều chạy commit này
- **SHA nghiệm thu & đóng băng mã nguồn (#286):** `5973bf8` (`5973bf872c3c4d7ff8bda9569f795d05da36287b`) — [diff `5973bf8...63e5498`](https://github.com/NMCNPM-StudySync/StudySync/compare/5973bf8...63e5498) chỉ gồm 2 tệp tài liệu kiểm thử (`docs/testing/integration-tests.md`, `docs/testing/regression-round-3.md`); mã FE/BE, cấu hình và migration giữ nguyên bản đã nghiệm thu
- **So với bản đóng băng trước:** `v0.3.0` (`a7b3a2f`, giữ nguyên tag cũ)

> Soạn theo [release-note-mau.md](../release-note-mau.md), đã đối chiếu đầy đủ 14 commit trong `git log v0.3.0..63e5498`.

## Tính năng mới
- Không bổ sung tính năng sản phẩm mới so với `v0.3.0` (tuân thủ mốc Feature Freeze D14; giai đoạn này tập trung sửa lỗi, hoàn thiện kiểm thử và đóng gói bàn giao).
- [TV chung] Đóng gói hướng dẫn sử dụng (`docs/user-guide.md`), bản chạy cục bộ (`docs/local-run-guide.md`) và script `demo:seed` / `demo:reset` / `demo:verify` an toàn (#288, PR #303).

## Lỗi đã sửa
- [TV1] Đồng bộ kiểm tra họ tên theo Unicode code point (NFC sau trim) ở trang đăng ký khớp quy tắc backend (#281, PR #302).
- [TV2] Đồng bộ đặc tả `VALUE=DATE` trong `docs/api.md` và chuẩn hóa thông báo lỗi mạng tiếng Việt (#282, PR #299).
- [TV3] Hiện nhãn `Bỏ lỡ` ở cả hai chế độ Lịch tuần và không cộng buổi đã lỡ vào `Giờ tự học đã xếp` (#283, PR #300).
- [TV4] Dọn thông báo nhắc việc chưa đọc khi việc hoàn thành/đổi hạn/xóa và khi sự kiện cố định đổi giờ/tắt lặp/xóa (#284, PR #298, PR #301).
- [TV5] Hiển thị thông báo tiếng Việt khi mất mạng ở Kanban và Thống kê (`TC-212`, NFR `A1`) (#285, PR #295).

## Thay đổi kỹ thuật
- **Migration mới:** Không có (vẫn giữ đủ 4 tệp migration / 15 bảng trong `backend/migrations` từ trước `v0.3.0`).
- **Đổi API:** Không đổi endpoint hay payload; chỉ cập nhật `docs/api.md` (ghi chú `VALUE=DATE`).
- **Biến môi trường:** Bổ sung `DEMO_DATABASE_URL`, `DEMO_USER_PASSWORD` trong `backend/.env.example` chỉ phục vụ chạy cục bộ và seed demo (`#288`), **không** cấu hình trên production.
- **Kiểm thử & dữ liệu:** Bổ sung bộ dữ liệu giả M4 (`samples/demo-m4/`, `#258` / PR `#292`), bộ kiểm thử E2E cho TV1–TV5 (`#276` PR `#297`, `#277` PR `#294`, `#278` PR `#296`, `#279` PR `#291`, `#304` PR `#305`) và biên bản hồi quy lần 3 (`#286` PR `#306`).

## Hạn chế còn tồn đọng
- **US-16 (Hoãn, mức Could):** Nhập thời khóa biểu từ ảnh chụp (OCR) giữ trạng thái hoãn ngoài phạm vi `v1.0.0` (`TC-06`, `TC-28`, `TC-83`).
- **Ghi nhận nhỏ mức Low (từ `#278` / `#286`):** Định dạng hiển thị của widget nhập ngày/giờ gốc trình duyệt phụ thuộc locale hệ điều hành/trình duyệt.
- **Giới hạn kiểm thử đã biết (`e2e-06`):** `E2E-06.3` và `E2E-06.4` trong `e2e/tests/e2e-06-scheduling-replan.spec.ts` có locator nhạy theo khung giờ vắt nửa đêm (`23:25–01:29`) hoặc đầu tuần (không phải lỗi sản phẩm, chi tiết tại Mục 4.4 của [regression-round-3.md](../testing/regression-round-3.md)).
- **Giới hạn gói miễn phí vận hành:** Vercel Hobby và Render Free không thêm được thành viên phụ, nên Thư H.A. giữ quyền thao tác Vercel/Render và kiểm tra deploy/log cùng Hưng qua chia sẻ màn hình; bản cục bộ `#288` dùng làm phương án demo dự phòng.

## Kiểm thử
- **Test hồi quy lần 3 & nghiệm thu PO (`5973bf8`, xem [regression-round-3.md](../testing/regression-round-3.md)):**
  - Google Sheets (`TC-01..228`): **225/225** test case trong phạm vi Đạt (`100%`), `3` Hoãn (`US-16`), `0` Không đạt.
  - Tự động trên `5973bf8`: Backend unit **814/814**, Frontend unit **487/487**, Integration PostgreSQL **58/58**, Playwright Demo **2/2**, Playwright toàn bộ **18/19** (1 ca chạm locator giờ chạy), retest `TC-212` và `#281` Đạt, PO nghiệm thu 2 tình huống trên Staging Đạt (`15` ảnh).
- **Triển khai, smoke & khôi phục trên Production (`63e5498`, xem [production-handover.md](./production-handover.md)):**
  - Smoke API production: **25/25** bước Đạt (`21/12/2026 15:59`); smoke giao diện trình duyệt: Đạt cho 6 phân hệ chính (`21/12/2026 22:02–22:25`, còn thiếu bằng chứng giao diện sửa/xóa lịch cá nhân đã phủ ở smoke API).
  - Kiểm tra khôi phục vào CSDL cô lập (`16:02`) và quay lui cô lập (`16:16`): Đạt (`15/15` bảng khớp manifest).
- **Lỗi Blocker và High còn mở tại thời điểm phát hành:** **0** (`0` issue nhãn `bug` đang mở trên GitHub; các issue mở `#308–#320` thuộc kế hoạch mở rộng `v1.1.0` trên nhánh `release/v1.1`).

Biên bản triển khai & bàn giao chi tiết: [production-handover.md](./production-handover.md)
