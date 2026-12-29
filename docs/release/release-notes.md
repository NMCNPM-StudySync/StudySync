# StudySync v1.1.0 – Google OAuth, Quên/Đặt lại mật khẩu, Lịch sử nhập & Báo bỏ lỡ trên Lịch

Giai đoạn Tuần 10 (sau `v1.0.0`) · Ngày phát hành & công bố: 29/12/2026 *(đã gắn tag `v1.1.0` tại `7e1a4e9` ngày 28/12/2026; Issue `#320` được `@HuynhNhi-311` [duyệt ngày `29/12/2026`](https://github.com/NMCNPM-StudySync/StudySync/issues/320#issuecomment-8176736642))* · Người phát hành: Lê Huỳnh Anh Thư (`@lehuynhanhhthu`)
- **Bản chạy thật (FE):** https://study-sync-phi-dusky.vercel.app
- **API Production (BE):** https://studysync-backend-prod.onrender.com/api (Health: https://studysync-backend-prod.onrender.com/health)
- **GitHub Release:** https://github.com/NMCNPM-StudySync/StudySync/releases/tag/v1.1.0 *(đã gắn tag `v1.1.0` tại `7e1a4e9`; đã công bố ngày `29/12/2026` sau khi `@HuynhNhi-311` duyệt `#320`)*
- **Tag & SHA deploy (`v1.1.0`):** `7e1a4e9` (`7e1a4e92ac186d1de7dc42cae015f42e6f3d6299`) — Render `studysync-backend-prod` (`dep-dcp71q4s728c73b9vc7g`) và Vercel `study-sync` (`dpl_ELDsgyXczdcYxNi5JB9MDRpDorY6`) đều chạy commit này
- **SHA nghiệm thu test chéo 5/5 (#319):** `2fa1418` (`2fa14186cbc9cd4cf93dbd5d68b6873167ec5760`) + cập nhật đồng bộ `docs/release/`, `logical-restore.mjs` và gửi mail qua HTTPS cổng `443` trong [PR #350](https://github.com/NMCNPM-StudySync/StudySync/pull/350)
- **So với bản đóng băng trước:** `v1.0.0` (`63e5498`, giữ nguyên tag cũ)

> Soạn theo [release-note-mau.md](../release-note-mau.md), đối chiếu các commit từ `v1.0.0` đến `7e1a4e9` (`#308`–`#320`).

## Tính năng mới
- [TV1] **Đăng nhập Google OAuth 2.0 & Thiết lập mật khẩu lần đầu:** Hỗ trợ ID Token Flow (`POST /api/auth/google`), tự liên kết tài khoản đã xác thực email, chặn `409 EMAIL_NOT_VERIFIED_LINK_REQUIRED` với email chưa xác thực, và cho phép tài khoản Google đặt mật khẩu lần đầu qua `POST /api/auth/set-password` tại `/profile` (`#311` PR #325, `#317` PR #330, `US-01`, `US-02`, `US-06`).
- [TV1] **Xác thực email & Quên/Đặt lại mật khẩu:** Bổ sung bảng `auth_tokens` (lưu token băm SHA-256 dùng 1 lần), `POST /api/auth/forgot-password` (phản hồi trung tính), `POST /api/auth/reset-password` (hạn 30 phút, thu hồi JWT cũ trả `401`), `POST /api/auth/verify-email` (hạn 24 giờ) và `POST /api/auth/resend-verification` (`#312` PR #327, `#317` PR #330).
- [TV1/DevOps] **Gửi email qua HTTPS API cổng 443 + SMTP fallback:** Hỗ trợ `GmailApiMailSender` (Gmail REST API) và `BrevoMailSender` (Brevo API v3) chạy trên Render Free (vốn chặn cổng SMTP `25`, `465`, `587`), vẫn giữ `SmtpMailSender` làm fallback (`#320` PR #350).
- [TV2] **Lịch sử tệp đã nạp & Hoàn tác đợt nhập:** Lưu lịch sử nhập `.ics`/`.csv` (`GET /api/events/imports`), hoàn tác theo đúng đợt nhập (`DELETE /api/events/imports/{importedFileId}`) và quản lý trên `/calendar/import` (`#313` PR #328, `#316` PR #329).
- [TV3] **Báo bỏ lỡ & Chọn khung giờ bù trên `/calendar`:** Cho phép thao tác báo bỏ lỡ và tìm/chọn khung giờ bù trực tiếp trong modal chi tiết buổi học trên Lịch tuần (`#315` PR #324).

## Lỗi đã sửa
- [TV2/TV3] Tách rõ màu nhãn cảnh báo trên Lịch tuần và sửa lỗi hiển thị preview trang Landing trên màn hình mobile (`#314` PR #323).
- [TV1] Khắc phục lỗi Render Free chặn outbound SMTP (`25`, `465`, `587`) bằng kênh HTTPS API (`443`) và cập nhật [deployment.md](../deployment.md) mục `9.2` (`#320` PR #350).
- [TV chung] Đồng bộ `docs/api.md`, `docs/data-dictionary.md`, `docs/deployment.md`, `docs/user-guide.md`, `docs/local-run-guide.md`, `docs/traceability-matrix.md` và `docs/release/ops/logical-restore.mjs` (`16` bảng gồm `auth_tokens`) (`#310` PR #326, `#318` PR #331, `#320` PR #350).

## Thay đổi kỹ thuật
- **Migration mới:** `1797906837646_add-auth-oauth-and-tokens.ts` (`5/5` migrations trên `studysync-prod` và Staging, đủ `16` bảng nghiệp vụ gồm `auth_tokens` và các cột `users`: `google_id`, `email_verified_at`, cho phép `password_hash NULL`) (`#309` PR #322).
- **Biến môi trường mới (Backend & Frontend):** `GOOGLE_AUTH_ENABLED`, `GOOGLE_CLIENT_ID`, `EMAIL_AUTH_ENABLED`, `EMAIL_TRANSPORT`, `FRONTEND_URL`, `GMAIL_API_CLIENT_ID`, `GMAIL_API_CLIENT_SECRET`, `GMAIL_API_REFRESH_TOKEN`, `BREVO_API_KEY`, `SMTP_*`, `EMAIL_FROM`, `AUTH_RATE_LIMIT_GOOGLE_*`, `AUTH_RATE_LIMIT_EMAIL_*`, `AUTH_RATE_LIMIT_TOKEN_*` và `VITE_GOOGLE_CLIENT_ID` (đã ẩn bí mật; chi tiết tại [deployment.md](../deployment.md) mục `4` và `9`).
- **CI/CD:** Kích hoạt CI cho `release/**` (`#308` PR #321); giữ deploy Frontend Production thủ công trên `study-sync` (Render `Auto-Deploy = Off`).

## Hạn chế còn tồn đọng
- **US-16 (Hoãn, mức Could):** Nhập thời khóa biểu từ ảnh chụp (OCR) tiếp tục hoãn ngoài phạm vi `v1.1.0`.
- **Bug mức `Low` (#332):** Nút tìm giờ bù trên giao diện `/calendar` vẫn hiển thị với việc đã hoàn thành có hạn ở tuần khác (API đã chặn `400` an toàn, không đổi dữ liệu; đã lên lịch xử lý ở `v1.2.0`).

## Kiểm thử
- **Test chéo 5/5 & hồi quy trên `2fa1418` (xem [tổng hợp cuối #319](https://github.com/NMCNPM-StudySync/StudySync/issues/319#issuecomment-8116666988)):**
  - Google Sheets (`TC-01..244`): **241/241** test case trong phạm vi Đạt (`100%`), `3` Hoãn (`US-16`), `0` Không đạt.
  - Tự động trên `2fa1418`: Backend unit **972/972**, Frontend unit **532/532**, Integration PostgreSQL **66/66**, Playwright Demo **2/2**, Playwright Full **19/19**; 5/5 thành viên xác nhận `Pass`.
- **CI trên SHA phát hành (`283cce6` → `7e1a4e9`):** Backend unit **982/982** (`38/38` tệp), Frontend unit **532/532**, `lint` & `build` xanh 100%.
- **Smoke Production (`7e1a4e9` trên `https://study-sync-phi-dusky.vercel.app`, xem [bằng chứng 28/12](https://github.com/NMCNPM-StudySync/StudySync/issues/320#issuecomment-8155299041) & [bổ sung 29/12](https://github.com/NMCNPM-StudySync/StudySync/issues/320#issuecomment-8176385212)):** `/health` (`200`, `database: connected`), đăng ký, nhận email thật vào Hộp thư đến Gmail qua Gmail REST API (`Xác thực email` & `Đặt lại mật khẩu`), đặt lại mật khẩu thu hồi JWT cũ, xác thực email, kiểm tra Render logs (`0` lỗi `[mail]`), đăng nhập Google (`POST /api/auth/google` `201`), nạp/hoàn tác `.ics` theo đợt (`GET/DELETE /api/events/imports`), báo bỏ lỡ & chọn giờ bù trên `/calendar` (`#315`, giữ `BR-01`/`BR-03`), 2 tình huống Demo (`5/5` họp nhóm `BR-02` `179` khung rảnh + tái xếp lịch bỏ lỡ `E2E-02`) và dọn sạch `16/16` bảng nghiệp vụ (`= 0` dòng, `pgmigrations = 5`) đều **Đạt**.
- **Lỗi Blocker và High còn mở tại thời điểm phát hành:** **0**.

---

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
