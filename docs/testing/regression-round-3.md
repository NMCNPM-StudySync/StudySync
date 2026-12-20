# Biên Bản Hồi Quy Lần 3, Nghiệm Thu Hai Tình Huống và Chốt Mã Phát Hành (Issue #286)

- **Mã công việc:** GitHub Issue `#286` *(Tuần 9–10 · M6 Cuối kỳ · Label `test`)*
- **Người thực hiện (QA):** Đỗ Quỳnh Anh Thư (`Thư Q.A.`)
- **Chủ trì nghiệm thu 2 tình huống (PO):** Nguyễn Đình Trung Kiên (`Kiên`)
- **Người review & chốt đóng băng (D14):** Lê Huỳnh Anh Thư (`Thư H.A.`, `@lehuynhanhhthu`)
- **Nhánh & SHA ứng viên (Release Candidate):** `main` @ `5973bf872c3c4d7ff8bda9569f795d05da36287b` (`5973bf8`, commit ngày `19/12/2026 19:53:20 +0700`)
- **Thời điểm chạy hồi quy lần 3:** `19/12/2026 23:36–23:50 (UTC+7, Asia/Ho_Chi_Minh)`
- **Đầu vào bắt buộc đã hợp nhất vào `main` trước SHA ứng viên:** `#281` (PR `#302`), `#282` (PR `#299`), `#283` (PR `#300`), `#284` (PR `#298`, `#301`), `#285` (PR `#295`), `#288` (PR `#303`), cùng `#258` (PR `#292`), `#276–#279` (PR `#297`, `#294`, `#296`, `#291`), `#304` (PR `#305`).

---

## 1. Tóm Tắt Điều Hành (Executive Summary)

| Hạng mục kiểm tra trên SHA `5973bf8` | Lệnh / Môi trường | Kết quả (Pass / Fail / Skip) | Trạng thái |
| :--- | :--- | :---: | :---: |
| **Backend CI (Lint + Build + Unit Test)** | `npm run lint`, `npm run build`, `npm test` (`Node v24.15.0`, `Vitest 5.0.5`) | `35/35` tệp · **814 / 0 / 0** | **Đạt** |
| **Backend Coverage (`src/utils/**/*.ts`)** | `npm run test:coverage` (`@vitest/coverage-v8`) | `interval.ts` `100%`, `validation.ts` `100%`; tổng `src/utils/` nhánh `79,61%` (< ngưỡng cấu hình `95%`) | **Ghi nhận** *(xem Mục 4.1)* |
| **Frontend CI (Lint + Build + Unit Test)** | `npm run lint`, `npm run build`, `npm test` (`Vite 8.3.7`, `Vitest 5.1.0`) | `33/33` tệp · **487 / 0 / 0** | **Đạt** |
| **E2E TypeScript Check** | `cd e2e && npm run typecheck` | `tsc --noEmit` (`exit 0`) | **Đạt** |
| **Backend Integration Test (PostgreSQL 16.16)** | `npm run test:integration -- --pool=threads` (`studysync_test`, 4 migration / 15 bảng) | `2/2` tệp · **58 / 0 / 0** | **Đạt** |
| **Playwright 2 spec Demo cốt lõi (liên tiếp)** | `playwright test tests/e2e-01-group-meeting.spec.ts tests/e2e-02-missed-session.spec.ts` | `2/2` spec · **2 / 0 / 0** (`30,4s`) | **Đạt** |
| **Playwright toàn bộ 7 spec (`19/12 23:41` & chạy lại `e2e-06` `20/12 00:35 UTC+7`)** | `cd e2e && npm test` (`Playwright 1.52.0`, Chrome) | Lượt 1: **18 / 1 / 0** (`2,3m`); chạy lại `e2e-06` sáng CN `00:35`: **3 / 2 / 0** | **Lỗi locator test `e2e-06` (không phải lỗi sản phẩm)** *(xem Mục 4.4)* |
| **Retest `TC-212` (lỗi duy nhất còn `Không đạt` trên Sheets)** | Chrome mobile `390×844` + bản build `5973bf8` + API/PG thật | **1 / 0 / 0** (hiển thị tiếng Việt, không lộ `Failed to fetch`, phục hồi `Thử lại` OK) | **Đạt** *(cần cập nhật Sheets)* |
| **Retest `#281` (PR `#302` RegisterPage Unicode)** | Chrome `1366×900` + bản build `5973bf8` + API/PG thật | **2 / 0 / 0** (`101` cp bị chặn, `100` cp kèm emoji + khoảng trắng được lưu) | **Đạt** |
| **Chạy sạch bản cục bộ theo `#288`** | `studysync_demo` mới tạo -> `migrate:up` -> `demo:seed` -> `demo:reset` -> `demo:verify` | **4 / 0 / 0** (khớp `100%` baseline) | **Đạt** |
| **Đối chiếu tab Test case (Google Sheets / `testcase.csv`)** | `228` ca (`TC-01` đến `TC-228`) | `224` Đạt sẵn + `1` retest Đạt (`TC-212`) = **225/225 trong phạm vi (`100%`)**, `3` Hoãn (`US-16`), `0` Không đạt | **Đạt sau cập nhật `TC-212`** |
| **Kiểm tra kỹ thuật Staging Live & Nghiệm thu PO (Kiên)** | Vercel FE (`index-DqK7zCv8.js` khớp byte-for-byte `5973bf8`) + Render BE `/health` `200 OK` + lượt UAT PO ngày `20/12/2026` | **Tình huống 1 Đạt · Tình huống 2 Đạt · `BR-01–08` Đạt (`15` ảnh Drive)**; FE khớp `5973bf8`, BE `database: connected` | **PO đã nghiệm thu Đạt — chỉ còn chờ Thư H.A. xác nhận SHA Render & chốt D14** |

---

## 2. Bảng Đối Chiếu 34 User Story (`US-01` – `US-34`)

Đối chiếu toàn bộ **34 User Story** với ma trận truy vết gốc ([`docs/traceability-matrix.md`](../traceability-matrix.md)), đặc tả yêu cầu M2 ([`requirement-analysis-report.md`](../analysis-report/Nhom04-24120143-24120195-24120226-24120319-24120404/requirement-analysis-report.md)) và toàn bộ **228 test case** trong tab *Test case* (`testcase.csv`).

- **Phạm vi cam kết:** **33/34 US** (`US-01`–`US-15`, `US-17`–`US-34`).
- **Hạng mục hoãn (QĐ-S4-05, Mục 3.7 tài liệu dự án):** **1/34 US** — `US-16` (Nhập thời khóa biểu từ ảnh chụp bằng OCR, ưu tiên *Could*), tương ứng 3 test case `TC-06`, `TC-28`, `TC-83` giữ trạng thái **Hoãn (US-16 Could)**.

| Mã US | Phạm vi & Mức ưu tiên | Module / UC | Tiêu chí chấp nhận cốt lõi (M2) | Test Case liên quan (Sheets `TC-01..228`) | Kết quả trên `5973bf8` | Bug / PR đã xử lý | Bằng chứng chính |
| :---: | :---: | :---: | :--- | :--- | :---: | :--- | :--- |
| **US-01** | Cam kết (Must) | TV1 · U001 | Đăng ký bằng họ tên (1–100 code point NFC sau trim, BR-08), email duy nhất, mật khẩu `>=8` ký tự (chữ + số) lưu dạng băm; đăng nhập ngay hoặc quay lại lời mời nhóm. | `TC-38`, `TC-39`, `TC-41`, `TC-147`, `TC-226` | **Đạt** | `#281` / PR `#302` (`5973bf8`: đồng bộ kiểm tra code point Unicode ở `RegisterPage`) | `auth.test.ts`, `API-IT-08`, `RegisterPage.test.tsx`, `E2E-07.1`, `pictures/issue-281-register-*.png` |
| **US-02** | Cam kết (Must) | TV1 · U002 | Đăng nhập phiên JWT 7 ngày, báo lỗi chung khi sai thông tin; đăng xuất xóa phiên và chuyển `/login`; hết hạn / 401 yêu cầu đăng nhập lại; bảo vệ rate-limit auth. | `TC-100`, `TC-104`, `TC-147`, `TC-226`, `TC-228` | **Đạt** | `#189` / PR `#190`; `#273` / PR `#275` (`9de01ef`: cấu hình `AUTH_RATE_LIMIT_*`) | `auth.test.ts`, `security.test.ts`, `API-IT-08/09`, `E2E-07.1`, `E2E-07.3` |
| **US-03** | Cam kết (Must) | TV1 · U003 | Tạo nhóm tên 1–100 code point (BR-08), người tạo tự động là Trưởng nhóm, lưu đúng NFC sau trim, cắt hiển thị `...` khi dài. | `TC-38`–`40`, `TC-47`–`56`, `TC-69`, `TC-74`, `TC-84`, `TC-147`, `TC-227` | **Đạt** | Không có lỗi mở | `groups.test.ts`, `API-IT-08`, `GroupsPage.test.tsx`, `Br08FormsAndTruncation.test.tsx`, `E2E-07.2` |
| **US-04** | Cam kết (Must) | TV1 · U004 | Chỉ Trưởng nhóm tạo / lấy / tạo lại liên kết mời (hiệu lực 7 ngày, mỗi nhóm 1 liên kết hiệu lực, tạo lại vô hiệu link cũ ngay); thành viên thường bị chặn `403`. | `TC-100`, `TC-147`, `TC-227` | **Đạt** | `#194` / PR `#196` | `groups-detail-invite.test.ts`, `groups-invitations.test.ts`, `API-IT-08`, `E2E-07.2` |
| **US-05** | Cam kết (Must) | TV1 · U005 | Tham gia nhóm qua liên kết mời còn hạn; chặn link hết hạn/thu hồi (`404`); tham gia lặp không nhân đôi (`alreadyMember`); không lộ lịch cá nhân thành viên mới (BR-02). | `TC-63`, `TC-147`, `TC-227` | **Đạt** | `#194` / PR `#196` | `groups-invitations.test.ts`, `InvitePage.test.tsx`, `API-IT-08` (`TC-63`), `E2E-07.2` |
| **US-06** | Cam kết (Should) | TV1 · U006 | Cập nhật tên hiển thị (1–100 code point NFC sau trim, BR-08) và hồ sơ mở rộng; phản ánh ngay ở thanh điều hướng và danh sách thành viên nhóm. | `TC-38`, `TC-39`, `TC-41`, `TC-47`–`56`, `TC-70`, `TC-84`, `TC-147`, `TC-155`, `TC-226` | **Đạt** | `#221` / PR `#229` (`PATCH /api/users/me`); `#202` | `auth.test.ts`, `ProfilePage.test.tsx`, `API-IT-08`, `E2E-07.1` |
| **US-07** | Cam kết (Should) | TV1 · U007 | Thành viên rời nhóm cập nhật danh sách/tổng lời mời và bỏ giao thẻ Kanban; Trưởng nhóm rời khi còn người phải chọn người kế nhiệm; người cuối rời xóa nhóm `CASCADE`, giữ lịch cá nhân. | `TC-147`, `TC-196`, `TC-227` | **Đạt** | `#194` / PR `#196` | `groups-invitations.test.ts`, `API-IT-08`, `E2E-04.3`, `E2E-07.2` |
| **US-08** | Cam kết (Must) | TV2 · U011 | Nhập thủ công sự kiện cố định (tên 1–200 cp BR-08, `endsAt > startsAt`, UTC+7 -> UTC BR-07); sự kiện nối tiếp không cảnh báo, chồng giờ vẫn lưu kèm `FIXED_EVENT_OVERLAP` (BR-01). | `TC-30`, `TC-33`–`35`, `TC-42`–`44`, `TC-47`–`56`, `TC-60`, `TC-71`, `TC-79`, `TC-84`, `TC-92`, `TC-97`, `TC-103`, `TC-143`, `TC-217` | **Đạt** | `#189` / PR `#190`; `#282` / PR `#299` | `tv2-events.test.ts`, `CalendarPage.test.tsx`, `API-IT-01/09`, `E2E-05.1` |
| **US-09** | Cam kết (Must) | TV2 · U012 | Tạo việc cần làm bắt buộc tên (BR-08) và hạn chót `dueAt` (BR-04); không nhập thời lượng mặc định `60` phút; hạn đã qua vẫn lưu kèm `DEADLINE_PASSED` (BR-04, BR-07). | `TC-33`–`35`, `TC-42`, `TC-43`, `TC-45`, `TC-47`–`56`, `TC-66`–`68`, `TC-72`, `TC-75`, `TC-78`, `TC-79`, `TC-84`, `TC-103`, `TC-120`, `TC-121`, `TC-143`, `TC-149`, `TC-150`, `TC-217` | **Đạt** | `#189` / PR `#190`; `#282` / PR `#299` | `tv2-tasks.test.ts`, `CalendarPage.test.tsx`, `API-IT-01/02/09`, `E2E-05.1` |
| **US-10** | Cam kết (Must) | TV2 · U013 | Xem lịch tuần 7 ngày theo giờ VN (BR-07, biên `23:59 CN` / `00:00 T2`), phân biệt 4 nhóm mục (sự kiện cố định, việc cần làm, khung giờ học, họp nhóm đã xác nhận), đổi tuần và xem chi tiết. | `TC-30`, `TC-31`, `TC-97`, `TC-102`, `TC-143`, `TC-155`, `TC-217`, `TC-220` | **Đạt** | `#283` / PR `#300` (`3bc1b7c`: nhãn `Bỏ lỡ` & không cộng giờ buổi đã lỡ trên Lịch tuần) | `calendar-layout.test.ts`, `CalendarPage.test.tsx`, `API-IT-01/04`, `E2E-05.1`, `E2E-05.4` |
| **US-11** | Cam kết (Must) | TV2 · U014 | Nạp tệp `.ics` (RFC 5545, `RRULE`, `EXDATE`, `DURATION`, `VALUE=DATE`, `TZID`/floating VN); biên `5 MB` (`413`, BR-05); từ chối nguyên tử tệp lỗi + cắt tối đa `20` lỗi (`422`, BR-06); trùng lịch cảnh báo `FIXED_EVENT_OVERLAP` (BR-01). | `TC-01`–`05`, `TC-07`–`11`, `TC-13`–`24`, `TC-29`, `TC-36`, `TC-37`, `TC-80`, `TC-82`, `TC-124`–`129`, `TC-132`, `TC-135`, `TC-152`–`154`, `TC-157`–`159`, `TC-218`–`220` | **Đạt** | PR `#231` (mã `422 FILE_INVALID` sai đuôi); `#282` / PR `#299` (đồng bộ `VALUE=DATE` & lỗi mạng TV2) | `tv2-parsers.test.ts`, `tv2-api-integration.test.ts`, `ImportCalendarPage.test.tsx`, `API-IT-07`, `tv4-core.test.ts`, `E2E-01`, `E2E-05.2–05.4` |
| **US-12** | Cam kết (Must) | TV2 · U011/U012 | Xóa sự kiện cố định (đơn lẻ hoặc chuỗi lặp) và xóa việc cần làm; xóa việc gỡ khung chưa học, giữ khung `studied` (`taskId = null`) cho thống kê, hủy reminder & dọn thông báo chưa đọc. | `TC-103`, `TC-138`, `TC-141`, `TC-217` | **Đạt** | `#284` / PR `#298` & `#301` (dọn thông báo chưa đọc khi xóa việc / xóa sự kiện) | `tv2-events.test.ts`, `tv2-tasks.test.ts`, `API-IT-10`, `tv4-core.test.ts`, `E2E-05.1` |
| **US-13** | Cam kết (Should) | TV2 · U011/U012 | Sửa sự kiện cố định và việc cần làm, kiểm lại BR-01/04/07/08; đổi hạn chót cập nhật lại nhắc việc và dọn thông báo cũ; đổi giờ sự kiện dọn thông báo sự kiện cũ. | `TC-44`, `TC-45`, `TC-66`, `TC-68`, `TC-103`, `TC-118`–`120`, `TC-141`, `TC-217` | **Đạt** | `#284` / PR `#298` & `#301` | `tv2-events.test.ts`, `tv2-tasks.test.ts`, `CalendarPage.test.tsx`, `tv4-core.test.ts`, `E2E-05.1` |
| **US-14** | Cam kết (Should) | TV2 · U012 | Đánh dấu / bỏ đánh dấu hoàn thành việc cần làm; việc hoàn thành không còn xếp lịch và hủy/dọn thông báo nhắc việc chưa đọc. | `TC-141`, `TC-217` | **Đạt** | `#284` / PR `#298` | `tv2-tasks.test.ts`, `CalendarPage.test.tsx`, `tv4-core.test.ts`, `E2E-05.1` |
| **US-15** | Cam kết (Should) | TV2 · U015 | Nạp tệp `.csv` UTF-8 (hỗ trợ UTF-8 BOM, 7 cột bắt buộc + 3 cột tùy chọn), bung lịch theo tuần; biên `5 MB` (`413` BR-05) và từ chối nguyên tử + tối đa `20` lỗi (`422` BR-06). | `TC-02`–`05`, `TC-07`–`09`, `TC-12`–`17`, `TC-25`–`27`, `TC-29`, `TC-76`, `TC-77`, `TC-80`–`82`, `TC-129`–`131`, `TC-152`, `TC-153`, `TC-156`–`158`, `TC-218`, `TC-219` | **Đạt** | PR `#231`; `#282` / PR `#299` | `csv-parser.test.ts`, `tv2-api-integration.test.ts`, `API-IT-07`, `tv4-core.test.ts`, `E2E-05.2`, `E2E-05.3` |
| **US-16** | **Hoãn (Could — OCR)** | TV2 · Chưa có | Nhập thời khóa biểu từ ảnh chụp bằng OCR *(ngoài phạm vi v0.1–v1.0 theo Mục 3.7 & QĐ-S4-05 Buổi 7)*. | `TC-06`, `TC-28`, `TC-83` | **Hoãn (3/3 TC)** | Không áp dụng (ngoài phạm vi) | Quyết định `QĐ-S4-05` (`Issue #259`), `docs/user-guide.md` Mục 1 |
| **US-17** | Cam kết (Must) | TV3 · U021 | Đề xuất khung giờ học tự động trong `07:00–22:00` VN (7 ngày tới), ưu tiên độ ưu tiên -> hạn chót -> độ khó, kiểm tra gộp hạn chót, tối đa `2h/khung`, cách `30p`, `<=4h/ngày`, không đè lịch cố định (BR-01); báo rõ lý do khi không đủ chỗ. | `TC-37`, `TC-57`–`59`, `TC-85`–`94`, `TC-96`, `TC-115`, `TC-133`, `TC-134`, `TC-143`, `TC-170`–`184`, `TC-221` | **Đạt** | `#251` (tối ưu kiểm tra gộp & khóa đồng thời `lockPlanning`) | `scheduler-engine.test.ts`, `scheduler-service.test.ts`, `API-IT-01/02`, `SchedulerPage.test.tsx`, `E2E-06.1` |
| **US-18** | Cam kết (Must) | TV3 · U021 | Đề xuất ở trạng thái chờ chưa đổi lịch tuần (BR-03); chấp nhận lưu đúng 1 lần (chống bấm đúp/idempotent); từ chối giữ nguyên lịch; chặn đề xuất cũ (`409 CONFLICT` `schedule_changed`/`proposal_expired`). | `TC-64`, `TC-65`, `TC-109`–`114`, `TC-117`, `TC-143`, `TC-148`, `TC-222` | **Đạt** | PR `#235`; `#251` | `scheduler-routes.test.ts`, `API-IT-01/02`, `tv4-core.test.ts` (`TC-64/65`), `E2E-06.2` |
| **US-19** | Cam kết (Must) | TV3 · U022 | Báo lỡ buổi học `Đã xếp` đã đến giờ bắt đầu; chuyển ngay sang nhãn `Bỏ lỡ` (hiển thị trên Lịch tuần, không cộng vào `Giờ tự học đã xếp` và thống kê); chặn buổi chưa tới giờ / đã học. | `TC-144`, `TC-160`, `TC-223` | **Đạt** | `#283` / PR `#300` (`3bc1b7c`); `#304` / PR `#305` | `scheduler-service.test.ts`, `CalendarPage.test.tsx`, `API-IT-03`, `E2E-02` (`TC-160`), `E2E-06.3` *(lưu ý locator `23:25–00:24`)* |
| **US-20** | Cam kết (Must) | TV3 · U022 | Đề xuất tối đa 2 khung giờ bù ở 2 ngày khác nhau không đè sự kiện cố định (BR-01); chọn 1 chạm (khung 1 chọn sẵn) chỉ lưu đúng 1 khung sau xác nhận (BR-03); lịch kín báo `NO_MAKEUP_SLOT`. | `TC-57`–`59`, `TC-64`, `TC-65`, `TC-85`–`90`, `TC-111`–`113`, `TC-117`, `TC-144`, `TC-148`, `TC-160`, `TC-185`–`189`, `TC-223`, `TC-224` | **Đạt** | `#273` / PR `#275`; `#283` / PR `#300` | `scheduler-engine.test.ts`, `ReplanFlow.test.tsx`, `API-IT-03`, `E2E-02` (`TC-160`), `E2E-06.3b` |
| **US-21** | Cam kết (Must) | TV3 · U023 | Phát hiện việc phát sinh (sự kiện cố định mới giao khung `Đã xếp` chưa bắt đầu) và đề xuất tái xếp không đè lịch cố định (BR-01); giữ nguyên khung nối tiếp, `Đã học`, `Bỏ lỡ`; chỉ áp dụng sau xác nhận (BR-03). | `TC-57`, `TC-59`, `TC-64`, `TC-65`, `TC-85`, `TC-86`, `TC-95`, `TC-97`, `TC-111`, `TC-112`, `TC-115`, `TC-183`, `TC-190`–`193`, `TC-225` | **Đạt** | PR `#235`; PR `#249` (`TC-191`) | `scheduler-engine.test.ts`, `ReplanFlow.test.tsx`, `API-IT-02` (`TC-95/191`), `E2E-06.4` |
| **US-22** | Cam kết (Should) | TV3 · U024 | Đánh dấu buổi học đã đến giờ bắt đầu là `Đã học`; thời lượng cộng đúng 1 lần vào Thống kê tuần (idempotent), không còn nút `Bỏ lỡ`; chặn buổi chưa tới giờ hoặc đã `Bỏ lỡ`. | `TC-116`, `TC-146`, `TC-204`, `TC-225` | **Đạt** | `#255` / PR `#274` (`227c446`: thêm nút `Đánh dấu đã học` trên Lịch tuần) | `CalendarPage.test.tsx`, `API-IT-06/10`, `E2E-03`, `E2E-06.4`, Staging `#280` (`TC-204`) |
| **US-23** | Cam kết (Must) | TV4 · U031/U036 | Người tổ chức họp (Trưởng nhóm hoặc thành viên được ủy quyền) tìm khung giờ rảnh chung (ưu tiên `5/5`, hoặc tối đa `10` khung `partialSlots`) dựa trên `fixed_events`, bước `30p` trong `07:00–22:00` VN; tuyệt đối bảo mật BR-02 ở tầng API và DOM; chặn `403` người không có quyền. | `TC-37`, `TC-58`, `TC-61`, `TC-87`–`89`, `TC-98`–`101`, `TC-105`–`107`, `TC-133`, `TC-134`, `TC-145`, `TC-159`, `TC-161`–`168`, `TC-194`, `TC-196` | **Đạt** | `#185` / PR `#186`; `#252` / PR `#269` | `meeting.test.ts`, `meeting-services.test.ts`, `MeetingsPage.test.tsx`, `API-IT-04/05`, `E2E-01` (`TC-159`), `E2E-04.1`, `E2E-04.3` |
| **US-24** | Cam kết (Must) | TV4 · U032/U036 | Chọn khung giờ và gửi lời mời họp tới các thành viên còn lại (người gửi mặc định `Đã xác nhận`); tên đề xuất 1–200 cp (BR-08); gửi lời mời mới thay thế lời mời cũ chưa chốt (`superseded`); bảo vệ BR-02. | `TC-50`, `TC-62`, `TC-107`, `TC-142`, `TC-145`, `TC-159`, `TC-195`, `TC-196` | **Đạt** | `#252` / PR `#269` | `meeting-services.test.ts`, `meeting.api.test.ts`, `API-IT-04/05`, `E2E-01`, `E2E-04.2` |
| **US-25** | Cam kết (Must) | TV4 · U033 | Thành viên được mời xem lời mời và bấm `Chấp nhận`; buổi họp tự động hiển thị trên Lịch tuần (`/calendar`) sau tải lại; phản hồi lặp idempotent; chặn lời mời đã thay thế / quá giờ (`409`). | `TC-62`, `TC-145`, `TC-159`, `TC-195`, `TC-196` | **Đạt** | `#252` / PR `#269` (đồng bộ buổi họp lên `/calendar`) | `meeting.api.test.ts`, `API-IT-04/05`, `E2E-01`, `E2E-04.2` |
| **US-26** | Cam kết (Should) | TV4 · U033 | Thành viên được mời bấm `Từ chối` (có thể đổi phản hồi trước `startsAt`); buổi họp không xuất hiện trên Lịch tuần của người từ chối; người tổ chức thấy trạng thái `Chưa đủ người` và nút `Chọn giờ khác`. | `TC-145`, `TC-195`, `TC-196` | **Đạt** | `#284` / PR `#298` | `meeting-services.test.ts`, `API-IT-04/05`, `E2E-04.2` |
| **US-27** | Cam kết (Should) | TV4 · U034 | Trưởng nhóm / người gửi xem đầy đủ trạng thái từng thành viên (`viewScope = all`) và tỷ lệ `x/y` (loại bỏ người đã rời nhóm); thành viên thường chỉ thấy phản hồi của chính mình (`viewScope = self`). | `TC-62`, `TC-108`, `TC-145`, `TC-195`, `TC-196` | **Đạt** | Đã bổ sung đủ `GET .../meeting-proposals` & `GET .../meeting-proposals/:id` *(đồng bộ từ M3)* | `meeting.api.test.ts`, `API-IT-04`, `E2E-04.2`, `E2E-04.3` |
| **US-28** | Cam kết (Should) | TV4 · U035 | Nhắc việc cá nhân chưa hoàn thành ở mốc `24h` và `1h` trước hạn chót (UTC -> hiển thị VN), khóa chống gửi trùng `FOR UPDATE SKIP LOCKED`; không gửi cho việc đã xong / quá hạn; dọn thông báo chưa đọc khi hoàn thành/đổi hạn/xóa; riêng tư BR-02. | `TC-67`, `TC-139`–`141`, `TC-169`, `TC-197` | **Đạt** | `#279` / PR `#291` (`useNotifications` StrictMode); `#284` / PR `#298` & `#301` (`BUG-284-01`, `BUG-284-02`) | `notifications.api.test.ts`, `NotificationBell.test.tsx`, `tv4-core.test.ts` (`TC-169`, `BUG-284-01/02`), `E2E-04.4` |
| **US-29** | Cam kết (Must) | TV5 · U041 | Thành viên tạo thẻ Kanban tên 1–200 cp (BR-08), bắt buộc hạn chót `dueAt` (BR-04, không gán thời lượng 60p), nằm cột `Cần làm`, sắp theo `dueAt` tăng dần; ngoài nhóm bị `403`. | `TC-42`, `TC-43`, `TC-46`–`56`, `TC-66`–`68`, `TC-73`, `TC-79`, `TC-84`, `TC-105`, `TC-121`–`123`, `TC-146`, `TC-150`, `TC-151`, `TC-198`, `TC-199`, `TC-208` | **Đạt** | `#285` / PR `#295` (lỗi mạng TV5 tiếng Việt) | `kanban.entity.test.ts`, `kanban.service.test.ts`, `kanban.api.test.ts`, `KanbanPage.test.tsx`, `API-IT-06`, Staging `#280` (`TC-198/199/208`) |
| **US-30** | Cam kết (Must) | TV5 · U042 | Mọi thành viên chuyển thẻ 2 chiều giữa 3 cột cố định (`Cần làm`, `Đang làm`, `Đã xong`), hỗ trợ kéo thả desktop và chạm chọn cột trên mobile; đồng bộ giữa các phiên sau reload. | `TC-146`, `TC-200`, `TC-209` | **Đạt** | `#253` / PR `#271` | `kanban.api.test.ts`, `KanbanPage.test.tsx`, `API-IT-06`, Staging `#280` (`TC-200`, `TC-209`) |
| **US-31** | Cam kết (Should) | TV5 · U043 | Chỉ Trưởng nhóm giao / giao lại / bỏ giao thẻ; thành viên thường bị ẩn điều khiển và chặn `403 FORBIDDEN` ở API; người được giao rời nhóm thì thẻ về chưa giao. | `TC-146`, `TC-147`, `TC-201` | **Đạt** | Không có lỗi mở | `kanban.api.test.ts`, `KanbanPage.test.tsx`, `API-IT-06/08`, Staging `#280` (`TC-201`) |
| **US-32** | Cam kết (Should) | TV5 · U044 | Lọc thẻ theo người được giao hoặc `Chưa giao`, hỗ trợ bỏ lọc và thông báo ngữ cảnh rỗng; đổi nhóm không lẫn thẻ giữa các nhóm. | `TC-146`, `TC-202`, `TC-208` | **Đạt** | Không có lỗi mở | `kanban.api.test.ts`, `KanbanPage.test.tsx`, `API-IT-06`, Staging `#280` (`TC-202`) |
| **US-33** | Cam kết (Should) | TV5 · U045 | Thống kê tổng giờ học tuần cá nhân theo giờ VN (chỉ cộng khung `Đã học`, không cộng `Đã xếp`/`Bỏ lỡ`/`Cần xếp lại`), xử lý đúng biên `00:00 T2` (`17:00Z CN`) & `06:30 T2` (`23:30Z CN`), chặn tuần tương lai, hiển thị trạng thái rỗng/tải/lỗi tiếng Việt. | `TC-32`, `TC-136`–`138`, `TC-146`, `TC-204`–`207`, `TC-211`, `TC-212`, `TC-214` | **Đạt** *(sau retest `TC-212` trên `5973bf8`)* | `#285` / PR `#295` (`239bd42`: sửa `TC-212` thông báo mất mạng tiếng Việt trên `StatsPage`) | `stats.service.test.ts`, `stats.api.test.ts`, `StatsPage.test.tsx`, `API-IT-06/10`, `E2E-03`, Staging `#280`, Retest `TC-212` (`pictures/tc-212-*.png`) |
| **US-34** | Cam kết (Should) | TV5 · U046 | Chỉ người tạo thẻ và Trưởng nhóm sửa (tên, hạn chót) hoặc xóa thẻ (`204`); thành viên khác bị `403`; thao tác trên thẻ đã xóa trả `404 NOT_FOUND`. | `TC-46`, `TC-66`, `TC-119`, `TC-122`, `TC-146`, `TC-203`, `TC-208` | **Đạt** | Không có lỗi mở | `kanban.service.test.ts`, `kanban.api.test.ts`, `KanbanPage.test.tsx`, `API-IT-06`, Staging `#280` (`TC-203`) |

> **Kết luận Mục 2:** **33/33 User Story thuộc phạm vi cam kết đều Đạt**, `1/34` (`US-16`, mức Could — OCR) được đánh dấu **Hoãn** thống nhất với M2, M5 và `QĐ-S4-05`. Tổng số ca trong bảng Sheets sau khi cập nhật kết quả retest `TC-212`: **225/225 ca trong phạm vi Đạt (`100%`)**, `3` ca Hoãn (`TC-06`, `TC-28`, `TC-83`), `0` ca Không đạt.

---

## 3. Kiểm Chứng Yêu Cầu Phi Chức Năng (NFR Nhóm A – E theo M2)

Đối chiếu từng yêu cầu phi chức năng đã duyệt ở Mục 3.2.2 của [Báo cáo Phân tích Yêu cầu M2](../analysis-report/Nhom04-24120143-24120195-24120226-24120319-24120404/requirement-analysis-report.md#322-đặc-tả-yêu-cầu-phi-chức-năng) theo đúng ngưỡng và môi trường kiểm tra đã nêu.

| Mã NFR | Nhóm & Yêu cầu M2 | Ngưỡng / Cách kiểm tra đã duyệt ở M2 | Môi trường kiểm chứng | Kết quả thực tế trên SHA `5973bf8` | Trạng thái |
| :---: | :--- | :--- | :--- | :--- | :---: |
| **A1** | **Khả năng sử dụng — Giao diện tiếng Việt** | Toàn bộ nhãn, nút bấm, thông báo, thông báo lỗi và nhắc việc trên mọi màn hình đều bằng tiếng Việt (không lộ lỗi tiếng Anh như `Failed to fetch`). | RTL (`487` test), Playwright E2E, Chrome `390×844` (`TC-212`), Staging `#280` | Toàn bộ màn hình & thông báo lỗi bằng tiếng Việt. `TC-212` đã sửa ở PR `#295` và PR `#299` (`toUserErrorMessage`): khi mất mạng trên `/stats` hiển thị *"Không thể tải thống kê. Vui lòng kiểm tra kết nối mạng và thử lại."*, `0` chuỗi `Failed to fetch`. *(Ghi nhận nhỏ mức Low ở `#278`: định dạng widget input ngày/giờ gốc trình duyệt phụ thuộc locale OS/trình duyệt.)* | **Đạt** |
| **A2** | **Khả năng sử dụng — Giao diện responsive** | Dùng được trên trình duyệt máy tính và điện thoại, co giãn linh hoạt, không tràn ngang, thao tác chính khả dụng. | Staging & Chrome ở 4 viewport `320px`, `390px`, `768px`, `1440px` (`TC-208`, `TC-209`, `TC-210`, `TC-213`), PR `#271` | `32/32` tổ hợp màn × viewport tải đầy đủ không tràn ngang `document/body`; mobile `390×700` chạm chuyển cột Kanban hoạt động (`TC-209`), modal cuộn tốt ở `320×380` (`TC-208`), `/stats` offline kiểm ở `390×844` hiển thị gọn. | **Đạt** |
| **A3** | **Khả năng sử dụng — Thao tác nhanh (1–2 chạm)** | Tìm giờ họp nhóm (từ khi đã chọn tuần) và xác nhận khung giờ bù làm được trong `1–2` chạm. | `E2E-01`, `E2E-02`, `samples/demo-m4/README.md` Mục 4.3, `docs/user-guide.md` | Tìm giờ họp: **1 chạm** bấm `Tìm giờ họp`. Chọn khung giờ bù: `Khung giờ bù 1` chọn sẵn (`aria-checked="true"`) -> **1 chạm** `Chấp nhận thay đổi`; chọn `Khung giờ bù 2` tốn **2 chạm** (chọn radio -> `Chấp nhận thay đổi`). | **Đạt** |
| **A4** | **Khả năng sử dụng — Ba trạng thái hiển thị** | Mọi màn hình có dữ liệu có đủ 3 trạng thái riêng: rỗng (empty), đang tải (loading/skeleton), lỗi (error + thử lại); không trang trắng. | RTL (`CalendarPage`, `StatsPage`, `KanbanPage`, `GroupsPage`, `MeetingsPage`, `SchedulerPage`), `TC-211`, Retest `TC-212` | Đủ 3 trạng thái trên tất cả 5 module (skeleton `role="status"`, thông báo rỗng ngữ cảnh, banner `role="alert"` tiếng Việt kèm nút `Thử lại`). | **Đạt** |
| **A5** | **Khả năng sử dụng — Giao diện thống nhất** | 5 module dùng chung bảng màu, cỡ chữ, kiểu nút theo UI Kit (`#253`). | `frontend/tests/components/ui.test.tsx` (`20/20`), `TC-213` đối chiếu `StudySync.fig`, PR `#271` | Dùng chung `AppLayout`, bảng màu `brand-*` Tailwind, font `Zalando Sans Expanded` + `Josefin Sans`, bộ nút & modal dùng chung trên toàn bộ 8 màn chính. | **Đạt** |
| **B1** | **Bảo mật — Lưu mật khẩu đã băm** | Mật khẩu lưu dạng băm trong CSDL, không lưu thô và không trả về API. | `auth.test.ts`, `API-IT-08`, `backend/migrations/1794574466995_init-tv1-tables.ts` | Dùng `bcryptjs` (cost `10`), lưu cột `users.password_hash`, API không bao giờ trả trường `password` hay `passwordHash`. | **Đạt** |
| **B2** | **Bảo mật — Riêng tư lịch cá nhân (BR-02)** | API và UI nhóm chỉ trả khoảng bận/rảnh và `displayName`, không lộ `title`/`location`/`notes`/`kind`/`email` kể cả với Trưởng nhóm; chặn ở tầng API. | `meeting.test.ts`, `MeetingsPage.test.tsx` (`TC-106`), `API-IT-04/08` (`TC-63`), `E2E-01`, `E2E-04.3` (canary), `samples/demo-m4` | `0` rò rỉ chuỗi canary và `0` rò rỉ email trên cả JSON API lẫn DOM ở tất cả các ca kiểm thử TV1/TV4/TV5. | **Đạt** |
| **B3** | **Bảo mật — Giữ kín thông tin bí mật** | Repo không chứa mật khẩu, khóa API, chuỗi kết nối CSDL thật; đọc từ biến môi trường (Vercel/Render/Supabase); bật security headers & rate-limit. | Quét tĩnh toàn repo (`static_audit.mjs`), `.gitignore`, `security.test.ts` (`6/6`), `env.test.ts` (`32/32`), kiểm trực tiếp Render `/health` | `0` bí mật/private key/URL có mật khẩu trong mã nguồn theo dõi bởi Git; `.env` bị ignore; production ép `JWT_SECRET >= 32` ký tự và cấm `CORS_ORIGIN=*`. Render Live trả đủ 6 security headers (`CSP`, `X-Frame-Options: DENY`, `HSTS`, `nosniff`, `Referrer-Policy`, `Permissions-Policy`), ẩn `X-Powered-By`. | **Đạt** |
| **B4** | **Bảo mật — Phân quyền truy cập** | Chỉ truy cập dữ liệu cá nhân của mình và nhóm đang tham gia; trái phép trả `401`/`403` ở API và ẩn điều khiển trên UI. | `API-IT-05/06/08/09` (`#189`), `E2E-04.1/04.3`, `E2E-07.2` (3 phiên), Staging `TC-201` | Mọi route bảo vệ TV1–TV5 đi qua middleware `authenticate` thật (`401` khi thiếu/sai/hết hạn JWT); người ngoài nhóm và thành viên không đủ quyền bị chặn `403 FORBIDDEN` ở API và ẩn nút trên UI. | **Đạt** |
| **C1** | **Thời gian — Một múi giờ duy nhất (UTC+7)** | Mọi biểu mẫu nhập và hiển thị theo giờ Việt Nam (`Asia/Ho_Chi_Minh`), không có múi giờ riêng từng người dùng. | `vietnam-time.test.ts`, `CalendarPage.test.tsx` (`TC-30`, `TC-31`), `E2E-05.4` (`TC-220`), Staging `TC-214` | Nhập `06:30 T2` -> gửi `23:30Z CN` -> hiển thị đúng `06:30 T2`; ranh giới `23:59 CN` (`16:59Z`) và `00:00 T2` (`17:00Z`) đặt đúng cột tuần trên cả `/calendar` và `/stats`. | **Đạt** |
| **C2** | **Thời gian — Lưu UTC & trao đổi ISO 8601 hậu tố `Z`** | Lưu `timestamptz` UTC, API nhận/trả ISO `...Z` (trả luôn `.000Z`), từ chối `+07:00`/thiếu `Z`; kết quả không đổi khi đổi `TZ` máy chủ. | `server-timezone.test.ts` (`TC-37`: `TZ=UTC` vs `TZ=America/New_York`), `API-IT-01/09` (`TC-33/34/35`), `validation.test.ts` | CSDL lưu `timestamptz` UTC; mọi response API chuẩn `.000Z`; chuỗi `+07:00` hoặc thiếu `Z` bị trả `400 VALIDATION_ERROR`; đổi `TZ` máy chủ cho kết quả trùng khớp `100%`. | **Đạt** |
| **D1** | **Giao tiếp — API kiểu REST, JSON UTF-8** | Frontend chỉ giao tiếp qua REST API JSON của Backend. | `backend/src/routes/api.ts`, `docs/api.md`, `apiClient.test.ts` (`24/24`), `API-IT-01..10` | `56/56` endpoint đang chạy khớp 100% hợp đồng REST JSON trong `docs/api.md`, dùng `data`/`warnings`/`error`, HTTP `200`/`201`/`204` đúng quy ước. | **Đạt** |
| **D2** | **Giao tiếp — Mã lỗi thống nhất** | Mọi API dùng chung cấu trúc `{ error: { code, message, details? } }` và bộ mã (`400`, `401`, `403`, `404`, `409`, `413`, `422`, `429`, `500`); FE xử lý đồng nhất. | `error-handler.test.ts` (`13/13`), `tv2-api-integration.test.ts` (`41/41`), `API-IT-02/05/07/09`, `api-error-message.ts` | Mọi module dùng chung `AppError` + `errorHandler`; trả đúng `413 FILE_TOO_LARGE`, `422 FILE_INVALID` (tối đa `20` lỗi), `403 FORBIDDEN`, `429 RATE_LIMITED`. | **Đạt** |
| **E1** | **Kiểm thử & bảo trì — Unit test & trường hợp biên** | 5 module có unit test; TV3 & TV4 có bộ test biên (lịch trống, lịch kín, chạm mép giờ biên BR-01, không có giờ chung). | `backend/tests/` (`35` tệp, `814` test), `frontend/tests/` (`33` tệp, `487` test) | `interval.test.ts` (`85`), `scheduler-engine.test.ts` (`66`, gồm 100 lượt ngẫu nhiên bất biến BR-01), `meeting.test.ts` (`42`), `validation.test.ts` (`41`); `interval.ts` và `validation.ts` đạt `100%` độ phủ nhánh & dòng. | **Đạt** |
| **E2** | **Kiểm thử & bảo trì — Thay đổi CSDL qua migration** | Mọi thay đổi lược đồ có migration lưu trong repo, có khóa an toàn chặn rollback CSDL đám mây. | `backend/migrations/` (`4` tệp), `backend/scripts/safe-migrate.mjs`, kiểm chạy sạch `studysync_demo` (`#288`) | Đủ `4` tệp migration tạo trọn `15` bảng + `CHECK` + trigger; chạy sạch từ CSDL trống `studysync_demo` không lỗi; `safe-migrate.mjs` chặn `down`/`redo` trên host ngoài `localhost`. | **Đạt** |

---

## 4. Nhật Ký Thực Thi Tự Động, Chạy Lại Ca Lỗi và Ca Thủ Công Trên SHA `5973bf8`

### 4.1. Phiên bản môi trường kiểm thử cục bộ

- **Hệ điều hành:** Windows (PowerShell), múi giờ `Asia/Ho_Chi_Minh` (`UTC+7`)
- **Node.js / npm:** `v24.15.0` / `11.12.1` *(tương thích `.nvmrc = 24`, `engines >= 22.12`)*
- **PostgreSQL cục bộ:** `PostgreSQL 16.16, compiled by Visual C++ build 1944, 64-bit`
  - CSDL integration/E2E: `postgresql://***@localhost:5432/studysync_test` (`15` bảng ứng dụng + `pgmigrations`, đã chạy đủ `4` migration)
  - CSDL demo sạch (`#288`): `postgresql://***@localhost:5432/studysync_demo` (tạo mới, chạy sạch `4` migration)
- **Công cụ kiểm thử:** `Vitest 5.0.5` (backend), `Vitest 5.1.0` & `Vite 8.3.7` (frontend), `@playwright/test 1.52.0`, Google Chrome cục bộ.

### 4.2. Backend CI & Coverage (`SHA 5973bf8`)

- **Lệnh chạy:**
  ```powershell
  cd backend
  npm run lint
  npm run build
  npm test
  npm run test:coverage
  ```
- **Kết quả rút gọn (đã che thông tin riêng):**
  - `npm run lint`: `eslint . && prettier --check src tests migrations scripts` -> **Pass (`exit 0`)**, `All matched files use Prettier code style!`
  - `npm run build`: `tsc` -> **Pass (`exit 0`)**
  - `npm test`: **35/35 files passed · 814 passed / 0 failed / 0 skipped** (`4,24s`)
  - `npm run test:coverage` (chỉ đo `src/utils/**/*.ts` theo `vitest.config.mts`):
    - `interval.ts`: `100%` Stmts / `100%` Branch / `100%` Funcs / `100%` Lines
    - `validation.ts`: `100%` Stmts / `100%` Branch / `100%` Funcs / `100%` Lines
    - `csv-parser.ts`: `89,76%` Stmts / `84,45%` Branch / `100%` Funcs / `89,32%` Lines
    - `auth-helper.ts`: `80%` Stmts / `66,66%` Branch / `100%` Funcs / `80%` Lines
    - `file-upload.ts`: `70,93%` Stmts / `55,20%` Branch / `100%` Funcs / `70,93%` Lines
    - Tổng `src/utils/**/*.ts`: `89,01%` Stmts / `79,61%` Branch / `100%` Funcs / `88,57%` Lines *(lưu ý kỹ thuật: ngưỡng branch `95%` toàn cục trong `vitest.config.mts` ban đầu đặt cho `interval.ts` + `validation.ts`; sau khi TV2 thêm `csv-parser.ts`, `file-upload.ts` và TV1 thêm `auth-helper.ts` vào `src/utils/`, tổng nhánh là `79,61%` nên lệnh `test:coverage` báo vượt ngưỡng dù `814/814` test đều Pass; CI trên GitHub Actions chạy `npm test`)*.

### 4.3. Frontend CI (`SHA 5973bf8`)

- **Lệnh chạy:**
  ```powershell
  cd frontend
  npm run lint
  npm run build
  npm test
  ```
- **Kết quả rút gọn:**
  - `npm run lint`: **Pass (`exit 0`)**, `All matched files use Prettier code style!`
  - `npm run build`: `tsc -b && vite build` -> **Pass (`exit 0`, `3,13s`)**
    - Build cục bộ mặc định: `dist/assets/index-DJicPs3I.css` (`56,87 kB`), `dist/assets/index-l6kBthsb.js` (`686,68 kB`)
    - Build đối chiếu Staging (`VITE_API_URL=https://studysync-backend-staging.onrender.com/api`, `VITE_USE_MOCK=false`): `dist/assets/index-DJicPs3I.css` (`56,87 kB`), `dist/assets/index-DqK7zCv8.js` (`686,70 kB`) — **trùng khớp 100% tên tệp và mã băm bundle đang phục vụ trên Vercel Staging**.
  - `npm test`: **33/33 files passed · 487 passed / 0 failed / 0 skipped** (`13,08s`), bao gồm `RegisterPage.test.tsx` (`2/2`, `#281`), `StatsPage.test.tsx` (`15/15`, `TC-212`), `CalendarPage.test.tsx` (`38/38`, `#283` & `US-22`).

### 4.4. Integration Test (PostgreSQL 16.16) & Playwright E2E (`SHA 5973bf8`)

1. **Backend Integration Test (`studysync_test`, 4 migration / 15 bảng):**
   - **Lệnh chạy:**
     ```powershell
     npm --prefix backend run test:integration -- --pool=threads --reporter=verbose
     ```
     *(Ghi chú môi trường Windows + Node `v24.15.0` + Vitest `5.0.5`: pool mặc định `forks` gặp lỗi thoát worker `exit code 3221226505` sau khi chạy; dùng `--pool=threads` thực thi trọn vẹn, dọn dữ liệu sạch qua `global-setup` & `afterAll`.)*
   - **Kết quả:** **2/2 files passed · 58 passed / 0 failed / 0 skipped** (`7,13s`)
     - `tests/integration/api.test.ts`: **39/39 Pass** (`API-IT-01` đến `API-IT-10`)
     - `tests/integration/tv4-core.test.ts`: **19/19 Pass** (`TC-13`, `TC-81`, `TC-64`, `TC-65`, `TC-169`, `BUG-284-01`, `BUG-284-02`)

2. **Hai spec Playwright Demo cốt lõi chạy liên tiếp trong cùng lượt (`E2E-01` + `E2E-02`):**
   - **Lệnh chạy:**
     ```powershell
     npm --prefix e2e test -- tests/e2e-01-group-meeting.spec.ts tests/e2e-02-missed-session.spec.ts
     ```
   - **Kết quả:** **2 passed / 0 failed / 0 skipped (`30,4s`)**
     - `E2E-01 (TC-159)`: **Pass (`14,0s`)** — 5 thành viên nạp `.ics` -> Trưởng nhóm tìm giờ họp `5/5` (BR-02) -> gửi lời mời -> thành viên xác nhận & đồng bộ `/calendar`.
     - `E2E-02 (TC-160)`: **Pass (`2,0s`)** — báo lỡ buổi ôn thi đã đến giờ -> `1–2` khung bù không đè lịch cố định (BR-01) -> xác nhận 1 chạm cập nhật Lịch tuần (BR-03).

3. **Chạy trọn bộ 7 spec Playwright liên tiếp (19 ca — lượt chạy lúc `23:41 UTC+7`, `19/12/2026`):**
   - **Lệnh chạy:** `npm --prefix e2e test` (kèm `cd e2e && npm run typecheck` Pass)
   - **Kết quả thật (giữ nguyên trạng thái không tô hồng):** **18 passed / 1 failed / 0 skipped (`2,3m`)**
     - `e2e-01-group-meeting.spec.ts`: **1/1 Pass** (`11,0s`)
     - `e2e-02-missed-session.spec.ts`: **1/1 Pass** (`4,1s`)
     - `e2e-03-mark-studied.spec.ts`: **1/1 Pass** (`3,9s`)
     - `e2e-04-meetings-notifications.spec.ts` (`#279`, `TC-194..197`): **4/4 Pass** (`8,0s`, `24,8s`, `3,8s`, `13,6s`)
     - `e2e-05-personal-calendar-import.spec.ts` (`#277`, `TC-217..220`): **4/4 Pass** (`4,3s`, `6,5s`, `6,6s`, `2,7s`)
     - `e2e-06-scheduling-replan.spec.ts` (`#278`, `TC-221..225`): **4/5 Pass** (`E2E-06.1` `2,1s`, `E2E-06.2` `4,0s`, `E2E-06.3b` `3,4s`, `E2E-06.4` Pass; **`E2E-06.3` Fail tại dòng 433**)
     - `e2e-07-auth-session-groups.spec.ts` (`#276`, `TC-226..228`): **3/3 Pass** (`4,9s`, `9,2s`, `743ms`)
   - **Phân tích nguyên nhân lỗi locator ở `e2e-06-scheduling-replan.spec.ts` (đều là lỗi kịch bản test, KHÔNG phải lỗi sản phẩm):**
     1. **`E2E-06.3` (dòng `433` ở lượt `19/12 23:41 UTC+7` và dòng `414` ở lượt chạy lại `20/12 00:35 UTC+7`):**
        - Khi chạy trong khung `23:25–00:24 UTC+7`, `makeStarted(chosen, 25)` đặt buổi bù `60` phút (`23:16–00:16`) vắt qua nửa đêm; khi chạy trong khung `00:31–01:29 UTC+7`, `makeStarted(slot)` (mặc định `now - 90p` = `23:05–00:05`) đặt buổi cũ vắt qua nửa đêm.
        - `WeekGridView` hiển thị đúng `2` mảnh liên tiếp (`↓` cuối ngày trước và `↑` đầu ngày sau) cùng thuộc tính `title` và nhãn `Bỏ lỡ`, khiến locator thiếu `.first()` ở dòng `414` và dòng `433` báo `strict mode violation: resolved to 2 elements`.
     2. **`E2E-06.4` (dòng `521` — Pass ở lượt Thứ Bảy `19/12 23:41`, Fail ở lượt chạy lại Chủ Nhật `20/12 00:35` với `3/5 Pass` trong `43,6s`):**
        - Kịch bản tạo việc `"Viết báo cáo"` có `dueAt = today + 5 ngày` và xếp buổi học `old` ở `today + 1 ngày`.
        - Vào **Thứ Bảy** (`19/12`), `old` rơi ở Tuần 51 (`CN 20/12`) còn `dueAt` rơi ở Tuần 52 (`T5 24/12`) nên Tuần 51 chỉ có `1` khối mang tên `"Viết báo cáo"`.
        - Vào **Chủ Nhật, Thứ Hai hoặc Thứ Ba** (vd. `CN 20/12`), cả `old` (`T2 21/12 07:00–08:30`, `1 khung giờ đã lên lịch`, nhãn `Cần xếp lại`) lẫn thẻ hạn chót việc cần làm (`T6 25/12 17:00`) đều rơi **cùng Tuần 52** và cùng có `title="Viết báo cáo (HH:MM-HH:MM)"`. Do locator `calendarTab.getByTitle(/^Viết báo cáo \(\d{2}:\d{2}\D+\d{2}:\d{2}\)$/)` chưa lọc riêng chip `Giờ học`, `toHaveCount(1)` nhận `2` phần tử dù hành vi `BR-03` trên giao diện & API hoàn toàn đúng (chỉ có đúng `1` khung giờ học chưa bị dời).
     - **Đề xuất chốt với QA/Reviewer (`#286`):** (A) Giữ nguyên SHA `5973bf8` làm mã phát hành sản phẩm (vì `0` lỗi sản phẩm, 2 spec Demo `E2E-01` & `E2E-02` Pass `2/2`, toàn bộ `E2E-06.4` đã Pass khi tách tuần ở lượt `19/12 23:41`) và ghi nhận giới hạn locator `e2e-06` theo ngày/giờ chạy; hoặc (B) mở PR riêng chỉ sửa locator trong `e2e/tests/e2e-06-scheduling-replan.spec.ts` (thêm `.first()` ở dòng `414`/`433` và bấm lọc `Giờ học` trước dòng `520`) để bộ `e2e-06` Pass `5/5` ở mọi ngày và khung giờ (kể cả Chủ Nhật `20/12` – Thứ Hai `21/12`).

### 4.5. Chạy lại ca thất bại (`TC-212`), luồng lân cận (`#281`) và tổng hợp ca thủ công `#276–#280`

1. **Retest `TC-212` (lỗi duy nhất còn trạng thái `Không đạt` trong `testcase.csv`, đã sửa bởi `#285` / PR `#295`):**
   - **Môi trường:** Chrome mobile `390×844` + bản build production `5973bf8` + Express API + PostgreSQL `16.16` `studysync_test` (không mock).
   - **Kết quả:** **Đạt (`1/1`)**. Khi chuyển trình duyệt sang `Offline` và bấm `Xem tuần trước` trên `/stats`, ứng dụng hiển thị hộp cảnh báo `role="alert"` tiếng Việt: *"Không thể tải thống kê. Vui lòng kiểm tra kết nối mạng và thử lại."* kèm nút `Thử lại`, `0` chuỗi tiếng Anh `Failed to fetch`. Khi bật mạng lại và bấm `Thử lại`, trang tải lại bình thường và ẩn banner lỗi.
   - **Bằng chứng cục bộ (không commit lên repo):** `pictures/tc-212-offline-5973bf8.png`, `pictures/tc-212-recovered-5973bf8.png`.
2. **Retest `#281` (PR `#302` — đồng bộ kiểm tra họ tên theo code point Unicode ở `RegisterPage`):**
   - **Môi trường:** Chrome `1366×900` + bản build production `5973bf8` + API + PostgreSQL `16.16`.
   - **Kết quả:** **Đạt (`2/2`)**. Chuỗi `101` code point (`'A'.repeat(100) + '😀'`) hiện bộ đếm `101/100` và bị chặn với lỗi *"Họ và tên tối đa 100 ký tự"*; chuỗi `100` code point có khoảng trắng hai đầu (`' ' + 'A'.repeat(99) + '😀' + ' '`, độ dài UTF-16 là `103`) được chấp nhận và đăng ký thành công vào `/calendar`.
   - **Bằng chứng cục bộ (không commit lên repo):** `pictures/issue-281-register-101cp-blocked-5973bf8.png`, `pictures/issue-281-register-100cp-5973bf8.png`.
3. **Tổng hợp các ca thủ công / E2E trong `#276`, `#277`, `#278`, `#279`, `#280`:**
   - **`#276` (TV1 — `TC-226..228`):** Đã chạy lại tự động trọn vẹn `3/3` ca trên `5973bf8` (`E2E-07.1..07.3`), kèm retest `#281` (PR `#302`).
   - **`#277` (TV2 — `TC-217..220`):** Đã chạy lại tự động trọn vẹn `4/4` ca trên `5973bf8` (`E2E-05.1..05.4`), đã gộp `#282` (PR `#299`).
   - **`#278` (TV3 — `TC-221..225`):** Đã chạy lại trên `5973bf8` (`E2E-06.1`, `06.2`, `06.3b`, `06.4` Pass; `06.3` chạm locator `23:25–00:24` đã nêu ở Mục 4.4); luồng sửa `#283` (nhãn `Bỏ lỡ` và `Giờ tự học đã xếp` không cộng buổi lỡ) đã xác minh qua cả `CalendarPage.test.tsx` (`38/38`) và `E2E-06.3` bước 410–429.
   - **`#279` (TV4 — `TC-194..197`):** Đã chạy lại tự động trọn vẹn `4/4` ca trên `5973bf8` (`E2E-04.1..04.4`) + `19/19` ca `tv4-core.test.ts` (đã gồm `BUG-284-01` & `BUG-284-02`, và đã xác minh trên Staging thật ngày `18/12/2026`).
   - **`#280` (TV5 — `TC-198..216`):** `18/19` ca đã Đạt trực tiếp trên Staging (có review độc lập của Hưng cho `TC-198`, `TC-200` và Kiên chạy lại `TC-214`); ca duy nhất từng `Không đạt` là `TC-212` đã được sửa tại `#285` (PR `#295`) và retest Đạt trên `5973bf8`.

### 4.6. Log thực thi rút gọn (đã che thông tin riêng)

```text
[SHA] 5973bf872c3c4d7ff8bda9569f795d05da36287b (main, 2026-12-19 19:53:20 +0700)
[ENV] Node v24.15.0 | npm 11.12.1 | PostgreSQL 16.16 (64-bit) | Asia/Ho_Chi_Minh (UTC+7)
[DB ] TEST_DATABASE_URL=postgresql://***@localhost:5432/studysync_test (4 migrations, 15 app tables)
[DB ] DEMO_DATABASE_URL=postgresql://***@localhost:5432/studysync_demo (4 migrations, 15 app tables)

# 1. Backend CI
> cd backend && npm run lint && npm run build && npm test
eslint . && prettier --check src tests migrations scripts -> All matched files use Prettier code style!
tsc -> exit 0
Test Files  35 passed (35) | Tests  814 passed (814) | Duration  4.24s

# 2. Frontend CI
> cd frontend && npm run lint && npm run build && npm test
eslint . && prettier --check ... -> All matched files use Prettier code style!
tsc -b && vite build -> dist/assets/index-DJicPs3I.css (56.87 kB), dist/assets/index-l6kBthsb.js (686.68 kB)
(Build với VITE_API_URL=https://studysync-backend-staging.onrender.com/api -> index-DqK7zCv8.js 686.70 kB, khớp 100% Vercel Staging)
Test Files  33 passed (33) | Tests  487 passed (487) | Duration  13.08s

# 3. Backend Integration (PostgreSQL 16.16)
> npm --prefix backend run test:integration -- --pool=threads --reporter=verbose
Test Files  2 passed (2) | Tests  58 passed (58) | Duration  7.13s
  - tests/integration/api.test.ts: 39/39 passed (API-IT-01..10)
  - tests/integration/tv4-core.test.ts: 19/19 passed (TC-13, TC-81, TC-64, TC-65, TC-169, BUG-284-01, BUG-284-02)

# 4. Playwright 2 Demo specs liên tiếp
> npm --prefix e2e test -- tests/e2e-01-group-meeting.spec.ts tests/e2e-02-missed-session.spec.ts
  ok 1 tests/e2e-01-group-meeting.spec.ts (14.0s)
  ok 2 tests/e2e-02-missed-session.spec.ts (2.0s)
  2 passed (30.4s)

# 5. Playwright toàn bộ 7 spec (Lượt 1: 19/12 23:41 UTC+7) & chạy lại e2e-06 (Lượt 2: 20/12 00:35 UTC+7)
> npm --prefix e2e test
  18 passed (E2E-01, E2E-02, E2E-03, E2E-04 x4, E2E-05 x4, E2E-06.1/2/3b/4, E2E-07 x3)
  1 failed: tests/e2e-06-scheduling-replan.spec.ts:433 (strict mode: 2 phần tử ↓/↑ cho khung 23:16-00:16 vắt nửa đêm)
> npm --prefix e2e test -- tests/e2e-06-scheduling-replan.spec.ts   # Chạy lại sáng Chủ Nhật 20/12 00:35 UTC+7
  3 passed (E2E-06.1, E2E-06.2, E2E-06.3b) | 2 failed (43.6s):
    - E2E-06.3:414 (strict mode: 2 phần tử ↓/↑ cho buổi cũ 23:05-00:05 vắt nửa đêm)
    - E2E-06.4:521 (toHaveCount(1) nhận 2 vì CN->T3 buổi học T2 21/12 và hạn chót T6 25/12 nằm cùng Tuần 52, chưa lọc chip Giờ học)

# 6. Retest TC-212 & #281 (Chrome + bản build 5973bf8 + API/PG thật)
[#281-101cp] field error: Họ và tên tối đa 100 ký tự
[#281-100cp] PASS — registered and redirected to /calendar
[TC-212 offline] alert: Không thể tải thống kê. Vui lòng kiểm tra kết nối mạng và thử lại. | leaksEnglish: false
[TC-212 online recovery] alertVisibleAfter: false

# 7. Kiểm chạy sạch #288 trên studysync_demo
migrate:up -> 4 migrations applied (Migrations complete!)
demo:seed  -> 213 ms | Trạng thái đối chiếu: ĐẠT (khớp 100% bảng trạng thái ban đầu)
demo:reset -> 223 ms | Trạng thái đối chiếu: ĐẠT (khớp 100% bảng trạng thái ban đầu)
demo:verify -> 105 ms | Trạng thái đối chiếu: ĐẠT (khớp 100% bảng trạng thái ban đầu)
```

---

## 5. Nghiệm Thu Hai Tình Huống Trên Staging (PO Kiên — Mục 3.3 & Dữ Liệu `#258`)

### 5.1. Xác minh kỹ thuật môi trường Staging trước nghiệm thu (`19/12/2026 23:45–23:47 UTC+7`)

| Thành phần Staging | URL | Kết quả kiểm tra trực tiếp (`19/12/2026`) | Trạng thái |
| :--- | :--- | :--- | :---: |
| **Frontend (Vercel)** | `https://studysync-frontend-zeta.vercel.app` | HTTP `200 OK`; phục vụ `assets/index-DqK7zCv8.js` & `assets/index-DJicPs3I.css` — **khớp 100% mã băm build từ commit `5973bf8`** | **Xác minh đúng `5973bf8`** |
| **Backend (Render)** | `https://studysync-backend-staging.onrender.com/health` | Lần gọi đầu lúc ngủ: `429 hibernate-rate-limited` (Render Free cold-start); lần gọi sau làm ấm: **`HTTP 200 OK`**, `{"status":"ok","database":"connected","time":"2026-12-19T16:46:29.509Z"}`, đủ 6 security headers và `access-control-allow-origin: https://studysync-frontend-zeta.vercel.app` | **Live OK — chờ Thư H.A./Hưng chụp xác nhận SHA deploy trên Render Dashboard** |

> **Lưu ý về Backend SHA trên Render:** Từ `79fd737` (PR `#301`, bản sửa backend cuối cùng) đến `5973bf8`, mã runtime trong `backend/src/` và `backend/migrations/` **không thay đổi** (`02badd8` thêm script demo cục bộ `backend/scripts/demo-seed*`, `b0f72aa` sửa `e2e/`, `5973bf8` sửa `frontend/`). Tuy vậy, theo yêu cầu kiểm soát SHA ứng viên, Thư H.A. hoặc Hưng cần xác nhận commit Live trên Render Dashboard khớp `5973bf8` (hoặc redeploy nếu Render bỏ qua commit không chạm `backend/`).

### 5.2. Kết quả nghiệm thu 2 tình huống trên Staging bởi PO (Kiên, `20/12/2026 UTC+7`)

- **Nền tảng dữ liệu `#258` (PR `#292`, merge tại `dab29de`, Hưng chạy `15–17/12/2026` trên Staging `v0.3`, Nhi duyệt):** 5 tài khoản giả, 2 nhóm mẫu và 10 tệp `.ics`/`.csv` chuẩn `CRLF` & `UTF-8 BOM` làm nguồn tham chiếu.
- **Lượt nghiệm thu chính thức của PO (Kiên) ngày `20/12/2026 (UTC+7)` trên Staging bản ứng viên `5973bf8`:**
  - **Đầu vào thực tế:** Dùng **bộ dữ liệu giả thay thế** trong nhóm `Nhóm UAT #286 – Dữ liệu giả thay thế`, gồm `5` tài khoản giả mới và bộ tệp `.ics` của `#258`. Riêng luồng An có thêm `1` ca làm giả `08:00–09:00` ngày `20/12/2026` và `1` việc ôn thi `60` phút, hạn `17:00` ngày `24/12/2026`.
  - **Môi trường đối chiếu:** Hai tệp build frontend trên Vercel (`index-DqK7zCv8.js` & `index-DJicPs3I.css`) trùng khớp bản QA đã đối chiếu cho `5973bf8`; backend trả `200`, DB `connected` *(SHA backend đang chạy trên Render còn chờ Thư H.A. xác nhận)*.

#### Tình huống 1 — Nhóm 5 bạn chốt giờ họp đồ án trong tuần (Mục 3.3, `#258`) — **ĐẠT**

| Hạng mục nghiệm thu Tình huống 1 | Kỳ vọng & BR / Nhãn giao diện đối chiếu | Kết quả thực tế của Kiên trên Staging (`20/12/2026`) | Trạng thái |
| :--- | :--- | :--- | :---: |
| 1. Danh sách 5 thành viên (`/groups`) | Đủ `5` thành viên (`1` Trưởng nhóm, `4` Thành viên); không lộ email/lịch cá nhân (`BR-02`). | Nhóm `Nhóm UAT #286 – Dữ liệu giả thay thế` hiển thị đủ `5` thành viên, không lộ email hay tên sự kiện riêng. ([Ảnh](https://drive.google.com/file/d/17v-Q3YfZUuNa7zgCXYsO3o39EgLYdQmC/view?usp=drivesdk)) | **Đạt** |
| 2. Thành viên A nạp lịch `.ics` (`/calendar/import` -> `/calendar`) | Nạp thành công `6` sự kiện đúng múi giờ VN (`BR-07`). | An nạp thành công đủ `6` sự kiện từ bộ `.ics` của `#258`. ([Ảnh](https://drive.google.com/file/d/13T74-KcAwQvokfFFYPs5yHhY1TzsomSy/view?usp=drivesdk)) | **Đạt** |
| 3. Tìm giờ họp chung `5/5` (`/groups/:id/meetings`) | Trả ngay khung `5/5 thành viên rảnh`, `0` chuỗi riêng tư trên DOM & API (`BR-02`, `A3`). | Quân tìm được khung **`09:00–10:00` ngày `23/12/2026`** có **`5/5`** người rảnh; không thấy email hay tên sự kiện riêng trên giao diện nhóm và phản hồi API đã kiểm tra. ([Ảnh](https://drive.google.com/file/d/10rhy1CLPegxOiXH_1ucAI3pG9xITxpfG/view?usp=drivesdk)) | **Đạt** |
| 4. Gửi lời mời & thành viên xác nhận | Gửi `4` lời mời (`1/5 đã xác nhận`); Thành viên A bấm `Chấp nhận` -> buổi họp hiện đúng giờ trên `/calendar` của An (`BR-07`). | Đã gửi `4` lời mời ([Ảnh](https://drive.google.com/file/d/1PnxPxSBClQDhVpkIn7SywsEA9q2EVQ5o/view?usp=drivesdk)); sau khi An chấp nhận, cuộc họp `09:00–10:00 23/12` xuất hiện đúng giờ trên lịch tuần của An ([Ảnh](https://drive.google.com/file/d/1xE1ShKXuEddl80zB9BaSXY5319HAklpI/view?usp=drivesdk)). | **Đạt** |
| 5. Đối chiếu phản hồi ở Trưởng nhóm | Phản hồi cập nhật `2/5` (`Đã xác nhận: 2`, `Chờ phản hồi: 3`), không lộ email/lịch riêng (`BR-02`). | Màn hình của Quân chuyển từ **`1/5`** lên **`2/5 đã xác nhận`**, còn **`3` người chờ phản hồi**, không lộ thông tin riêng tư. ([Ảnh](https://drive.google.com/file/d/1pQXcSE1OQ4QRUbZ5IoSNiQPvdybD16sW/view?usp=drivesdk)) | **Đạt** |

#### Tình huống 2 — Bạn An lỡ buổi ôn thi và xác nhận khung giờ bù 1 chạm (Mục 3.3, `#258`) — **ĐẠT**

| Hạng mục nghiệm thu Tình huống 2 | Kỳ vọng & BR / Nhãn giao diện đối chiếu | Kết quả thực tế của Kiên trên Staging (`20/12/2026`) | Trạng thái |
| :--- | :--- | :--- | :---: |
| 1. Lịch tuần trước khi báo lỡ (`/calendar`) | Hiển thị đủ lịch cố định (gồm ca làm giả `08:00–09:00 20/12`) và buổi ôn thi `07:00–08:00 20/12` ở trạng thái `Đã xếp`. | Buổi ôn thi `60` phút (`07:00–08:00 20/12`, hạn `17:00 24/12`) đã xếp đúng trên lịch tuần. ([Ảnh](https://drive.google.com/file/d/1K7Zuh2GRrW2NyErClIJK0BFhwc0foTIV/view?usp=drivesdk)) | **Đạt** |
| 2. Báo lỡ & xem trước 2 khung bù (`/scheduler`) | Báo lỡ buổi đã đến giờ; đề xuất `2` khung bù tránh lịch cố định (`BR-01`); lịch tuần chưa đổi trước khi xác nhận (`BR-03`). | Lúc **`07:09`**, An báo lỡ buổi **`07:00–08:00` ngày `20/12`**. Hệ thống đề xuất **`09:00–10:00` ngày `20/12`** và **`07:00–08:00` ngày `21/12`**, cả hai đều tránh ca làm `08:00–09:00 20/12` và toàn bộ lịch cố định; lịch tuần chưa có khung bù ở bước xem trước. ([Ảnh](https://drive.google.com/file/d/15saF8PKn7HtNcpgIF9fiGtO7d4Vxf0vx/view?usp=drivesdk)) | **Đạt** |
| 3. Xác nhận 1 chạm (`A3`) & lịch sau xác nhận | `1` chạm bấm `Chấp nhận thay đổi` lưu đúng khung đầu; buổi cũ hiện **`Bỏ lỡ`** trên cả 2 chế độ lịch và không cộng vào `Giờ tự học đã xếp` / `/stats` (`#283`). | Một lần bấm **`Chấp nhận thay đổi`** lưu đúng khung đầu tiên (`09:00–10:00 20/12`). Buổi cũ hiện **`Bỏ lỡ`** ở cả hai chế độ lịch ([Theo giờ](https://drive.google.com/file/d/1mPeQagVES7f3UXc85xO8m51eTE97kCDD/view?usp=drivesdk) · [Theo buổi](https://drive.google.com/file/d/1n8QL-f2U4-MS5MdkmckQNVQ8VdO7j9O3/view?usp=drivesdk)). Lịch tính **`1 giờ tự học đã xếp`**. Thống kê ngày `20/12` ghi **`60 phút dự kiến, 0 phút thực tế`** ([Ảnh](https://drive.google.com/file/d/14B9vTcmiym7NlmD__o3r7dVUA7CEDqFR/view?usp=drivesdk)). | **Đạt** |

#### Đối chiếu `BR-01` – `BR-08`, nhãn giao diện và bộ 15 ảnh bằng chứng PO (`20/12/2026`)

| Mã BR | Tóm tắt quy định | Phủ kiểm thử kỹ thuật trên `5973bf8` | Trạng thái kỹ thuật | Nghiệm thu PO trên Staging (`20/12/2026`) |
| :---: | :--- | :--- | :---: | :--- |
| **BR-01** | Không xếp đè lịch cố định; nối tiếp hợp lệ; trùng sự kiện cố định cảnh báo `FIXED_EVENT_OVERLAP` | Unit (`scheduler-engine`, `interval`), RTL, `API-IT-01/02/03/07`, `E2E-02`, `E2E-05.1/05.2`, `E2E-06.1/06.3/06.4` | **Đạt** | **Đạt** (2 khung bù tránh ca làm `08:00–09:00 20/12` và lịch cố định) |
| **BR-02** | Bảo mật lịch cá nhân trong nhóm (chỉ bận/rảnh + `displayName`), chặn ở API & DOM | Unit (`meeting`), RTL (`TC-106`), `API-IT-04/05/08` (`TC-63`), `E2E-01`, `E2E-04.3` (canary), `E2E-07.2` | **Đạt** | **Đạt** (không lộ email/tên sự kiện riêng trên UI nhóm & API) |
| **BR-03** | Đề xuất xếp lịch / giờ bù / tái xếp chỉ áp dụng sau xác nhận; chống lưu trùng / đề xuất cũ | Unit, RTL (`ReplanFlow`), `API-IT-01/02/03`, `tv4-core` (`TC-64/65`), `E2E-02`, `E2E-06.2/06.3/06.4` | **Đạt** | **Đạt** (lịch tuần chưa có khung bù ở bước xem trước; chỉ lưu sau bấm `Chấp nhận thay đổi`) |
| **BR-04** | Bắt buộc hạn chót cho việc cần làm & thẻ Kanban; việc mặc định `60p`, thẻ Kanban không có thời lượng; quá hạn báo `DEADLINE_PASSED` | Unit (`tv2-tasks`, `kanban.entity`), RTL, `API-IT-02/06`, `E2E-05.1`, Staging `TC-199` | **Đạt** | **Đạt** (chặn việc thiếu hạn chót và mặc định `60` phút) |
| **BR-05** | Giới hạn tệp nạp `5 MB` (`5.242.880` byte); vượt 1 byte chặn UI và trả `413 FILE_TOO_LARGE` | Unit (`tv2-parsers`, `csv-parser`), RTL (`ImportCalendarPage`), `API-IT-07`, `tv4-core` (`TC-81`), `E2E-05.3` | **Đạt** | **Đạt** (trả `413 FILE_TOO_LARGE`, [Ảnh](https://drive.google.com/file/d/1j2kUVUcc8ZwY-SyxDN84AIwXf0k3VzdD/view?usp=drivesdk)) |
| **BR-06** | Từ chối nguyên tử tệp lỗi (`0` bản ghi lưu), trả `422 FILE_INVALID` kèm tối đa `20` lỗi đầu | Unit, `tv2-api-integration`, `API-IT-07`, `tv4-core` (`TC-13`), `E2E-05.3`, Staging `#258` (`E4`) | **Đạt** | **Đạt** (trả `422 FILE_INVALID` và giữ nguyên `4` sự kiện đã có, [Ảnh](https://drive.google.com/file/d/1h-6hWn0XkMw6tbQLxz7vofYricpbaRnr/view?usp=drivesdk)) |
| **BR-07** | Nhập/hiển thị UTC+7 (`Asia/Ho_Chi_Minh`), lưu UTC `timestamptz`, API ISO `...Z` (`.000Z`), không đổi theo `TZ` server | `server-timezone.test.ts` (`TC-37`), `vietnam-time.test.ts`, `CalendarPage` (`TC-30/31`), `API-IT-01/09`, `E2E-05.4`, Staging `TC-214` | **Đạt** | **Đạt** (mọi mốc giờ 2 tình huống hiển thị đúng UTC+7) |
| **BR-08** | Chuẩn hóa NFC, trim, đếm Unicode code point: `1–100` (tên nhóm, tên hiển thị), `1–200` (sự kiện, việc, họp, thẻ Kanban), `CHECK` CSDL 6 bảng, cắt hiển thị `...` | `validation.test.ts`, `RegisterPage.test.tsx` (`#281`), `Br08FormsAndTruncation.test.tsx`, `API-IT-08/09` (`TC-41/50/53`), `E2E-05.1`, `E2E-07.2`, Staging `TC-56/198`, Retest `#281` | **Đạt** | **Đạt** (chặn tên nhóm `101` cp & tên việc `201` cp Unicode tại trường nhập: [Ảnh nhóm](https://drive.google.com/file/d/1KwZNxMhLpREEbsJtmHtG2OUsCmMpi3nY/view?usp=drivesdk) · [Ảnh việc](https://drive.google.com/file/d/1aQnIQJ-0926p0M1vYIETYGa9sr2MrrKg/view?usp=drivesdk)) |

- **Thư mục chứa trọn bộ 15 ảnh bằng chứng PO trên Google Drive:** [Báo cáo kiểm thử → images](https://drive.google.com/drive/folders/1lcMfqhan6X28qwW0HYTCK5N8A7BTfeER)
- **Nhãn giao diện đã đối chiếu khớp mã nguồn `5973bf8` và `docs/user-guide.md`:** `Lịch`, `Nhóm`, `Xếp lịch`, `Giờ chung`, `Kanban`, `Thống kê`, `Nhập lịch`, `Tải lên và nạp thời khóa biểu`, `Tìm giờ họp`, `Gửi lời mời họp`, `Xác nhận gửi lời mời`, `Lời mời chờ phản hồi`, `Xem phản hồi`, `Báo việc phát sinh`, `Bỏ lỡ buổi học`, `Ghi nhận bỏ lỡ và xem khung bù`, `Xem trước thay đổi`, `Hủy bỏ`, `Chấp nhận thay đổi`, `Bỏ lỡ`, `Đánh dấu đã học`, `Tạo thẻ`, `Người thực hiện`, `Thử lại`.

---

## 6. Kiểm Toán Tài Liệu, API, `.env.example`, Migration, Dữ Liệu và Chạy Sạch (`#288`)

### 6.1. So sánh mã ứng viên `5973bf8` với tài liệu & cấu hình

| Hạng mục kiểm toán | Kết quả đối chiếu trên `5973bf8` | Nhận xét / Sai lệch nhỏ cần lưu ý (không chặn phát hành) |
| :--- | :---: | :--- |
| **Đặc tả API (`docs/api.md`) vs `backend/src/modules/**/*.routes.ts`** | **Khớp `56/56` endpoint đang chạy** (TV1: `19`, TV2: `13`, TV3: `5`, TV4: `11`, TV5: `7`, Health: `1`) | `3` endpoint TV1 (`/auth/refresh`, `/auth/logout`, `/auth/forgot-password`) được ghi rõ `Chưa hỗ trợ (v0.3)` trong `docs/api.md`, khớp thực tế. `docs/traceability-matrix.md` (tài liệu M3 lịch sử) vẫn ghi `US-27` "Chưa có endpoint" trong khi đã cài đặt đủ. |
| **Biến môi trường (`backend/.env.example` & `frontend/.env.example`)** | **Khớp `100%`** (`18` biến backend trong `.env.example` bao phủ toàn bộ `16` biến đọc trong `src/`+`scripts/` cộng `PGSSLMODE`, `TEST_DATABASE_URL`; `2` biến frontend `VITE_API_URL`, `VITE_USE_MOCK` khớp `100%`) | `docs/deployment.md` Bảng 4.1 liệt kê các biến lõi trên Render, còn `AUTH_RATE_LIMIT_*` và `REMINDER_POLL_SECONDS` nằm ở Mục 8.1 / `backend/README.md` — nên bổ sung chú thích chéo nếu cập nhật docs sau. |
| **Lược đồ & Migration (`backend/migrations/`)** | **Đủ `4` tệp migration / `15` bảng ứng dụng** (`init-tv1-tables`, `create-remaining-tables`, `create-notifications-table`, `add-user-profile-and-token-version`) | `backend/README.md` Mục 3.3 còn liệt kê bảng cũ `2` tệp (`14` bảng), và `docs/testing/integration-tests.md` dòng `140`, `176` còn chữ "14 bảng" trong khi dòng `69` và `docs/local-run-guide.md` đã ghi đúng `4` tệp / `15` bảng. |
| **Bộ dữ liệu mẫu (`samples/`)** | Đủ `samples/import/` (`20` CSV + `28` ICS), `samples/demo-m4/` (`README`, `scenario1`, `scenario2`, `10` ảnh dự phòng), `samples/demo-local/` (`README` + script sinh `4` tệp động theo ngày) | Khớp hoàn toàn với `docs/user-guide.md`, `docs/local-run-guide.md` và `E2E-05`. |
| **Hướng dẫn người dùng & vận hành (`README.md`, `docs/user-guide.md`, `docs/local-run-guide.md`)** | Đầy đủ, nhất quán với đường dẫn và nhãn giao diện `5973bf8` | `README.md` dòng `54` ghi `.github/ISSUE_TEMPLATE/` có "3 mẫu Issue" trong khi thực tế có `5` mẫu (`bug`, `chore`, `docs`, `feature`, `test`). |

### 6.2. Kiểm chạy sạch bản cục bộ theo `#288` trên SHA `5973bf8`

Thực hiện ngày `19/12/2026 23:44 UTC+7` trên CSDL PostgreSQL `16.16` mới tạo hoàn toàn `studysync_demo` (`PGSSLMODE=disable`, `DEMO_DATABASE_URL=postgresql://***@localhost:5432/studysync_demo`):

| Bước theo `docs/local-run-guide.md` | Lệnh thực thi | Thời gian | Kết quả |
| :--- | :--- | :---: | :--- |
| Tạo CSDL mới `studysync_demo` | `CREATE DATABASE studysync_demo ENCODING 'UTF8'` | `< 1s` | **Đạt** |
| Chạy migration lên `studysync_demo` | `npm run migrate:up` (`4` tệp migration) | `~2s` | **Đạt** (`15` bảng tạo sạch, `Migrations complete!`) |
| Nạp dữ liệu demo lần 1 | `npm run demo:seed` | `213 ms` (`803 ms` tổng) | **Đạt (`100%` baseline)**: `5` users, `2` groups / `10` members, `22` fixed_events, `5` tasks, `4` study_slots (`1` scheduled sẵn sàng báo lỡ `18/12 20:15–21:00`, `3` studied), `6` kanban_cards, `2` reminders/notifications, `0` đề xuất chờ; xuất đủ `4` tệp vào `samples/demo-local/` |
| Khôi phục dữ liệu demo lần 2 (lũy đẳng) | `npm run demo:reset` | `223 ms` (`525 ms` tổng) | **Đạt (`100%` baseline)**, không trùng bản ghi |
| Kiểm tra chỉ đọc | `npm run demo:verify` | `105 ms` (`386 ms` tổng) | **Đạt (`100%` baseline)**, mô phỏng 2 khung bù: `20/12 07:00–07:45` và `21/12 11:30–12:15` (UTC+7) |

### 6.3. Toàn bộ thay đổi trên `main` từ sau tag `v0.3.0` (`13` commit)

| STT | Commit | Ngày | PR / Issue | Tóm tắt thay đổi |
| :---: | :---: | :---: | :---: | :--- |
| 1 | `1ae1b44` | 16/12/2026 | PR `#294` / `#277` | Bổ sung E2E lịch cá nhân & nhập tệp `.ics`/`.csv` (`E2E-05`, `TC-217..220`) |
| 2 | `239bd42` | 17/12/2026 | PR `#295` / `#285` | Chuẩn hóa lỗi mạng tiếng Việt (`toUserErrorMessage`) cho `StatsPage` (`TC-212`, NFR `A1`) và `KanbanPage`, sửa race tải nhóm khi bấm `Thử lại` |
| 3 | `d6658cd` | 17/12/2026 | PR `#296` / `#278` | Thêm 5 ca E2E xếp lịch, giờ bù, tái xếp và đối chiếu thống kê (`E2E-06`, `TC-221..225`) |
| 4 | `d5a348a` | 17/12/2026 | PR `#291` / `#279` | Bổ sung 4 ca E2E đa phiên giờ họp & nhắc việc (`E2E-04`, `TC-194..197`), mở rộng `E2E-01`, sửa đồng bộ `useNotifications` trong StrictMode |
| 5 | `01a0ca4` | 17/12/2026 | PR `#299` / `#282` | Đồng bộ đặc tả `VALUE=DATE` trong `docs/api.md`, chuẩn hóa lỗi mạng TV2, mở rộng `E2E-05` kiểm NFD->NFC và `.csv` `5 MB + 1 byte` |
| 6 | `60eb61c` | 18/12/2026 | PR `#298` / `#284` | Dọn thông báo nhắc việc chưa đọc khi hoàn thành/đổi hạn/xóa (`BUG-284-01`), chống race lúc quét và mở rộng integration/E2E TV4 |
| 7 | `3bc1b7c` | 17/12/2026 | PR `#300` / `#283` | Hiển thị nhãn `Bỏ lỡ` ở cả hai chế độ Lịch tuần và không cộng buổi đã lỡ vào `Giờ tự học đã xếp` |
| 8 | `58d018f` | 18/12/2026 | PR `#297` / `#276` | Bổ sung E2E tài khoản, phiên, nhóm 3 phiên và rate-limit auth (`E2E-07`, `TC-226..228`) |
| 9 | `dab29de` | 18/12/2026 | PR `#292` / `#258` | Đóng gói bộ dữ liệu giả M4 (`samples/demo-m4/`), `10` ảnh dự phòng và biên bản chạy thử Staging |
| 10 | `79fd737` | 18/12/2026 | PR `#301` / `#284` | Dọn thông báo sự kiện cố định chưa đọc khi đổi giờ/tắt lặp/xóa (`BUG-284-02`) và thêm test integration/unit |
| 11 | `02badd8` | 19/12/2026 | PR `#303` / `#288` | Đóng gói `docs/user-guide.md`, `docs/local-run-guide.md` và script `demo:seed` / `demo:reset` / `demo:verify` (`19` unit test) |
| 12 | `b0f72aa` | 19/12/2026 | PR `#305` / `#304` | Sửa locator nhãn `Bỏ lỡ` trong `E2E-06.3` khi chạy tối muộn |
| 13 | `5973bf8` | 19/12/2026 | PR `#302` / `#281` | Đồng bộ kiểm tra họ tên theo Unicode code point ở `RegisterPage` (bỏ `maxLength` UTF-16) và thêm `RegisterPage.test.tsx` |

---

## 7. Danh Mục Phát Hành (Release Checklist) & Quyết Định Đóng Băng Mã Nguồn (D14)

### 7.1. Danh mục thành phần bàn giao cho `#287` (Triển khai) và `#289` (Báo cáo / Slide cuối kỳ)

| Hạng mục | Giá trị / Tham chiếu chính thức |
| :--- | :--- |
| **SHA ứng viên duy nhất (FE & BE)** | `5973bf872c3c4d7ff8bda9569f795d05da36287b` (`5973bf8`, nhánh `main`) |
| **Tag phát hành dự kiến** | `v0.4.0` *(hoặc `v1.0.0` — chờ Thư H.A. và Kiên chốt tên tag khi tạo Release cho `#287`)* |
| **Bản dựng Frontend (Vercel)** | `https://studysync-frontend-zeta.vercel.app` · Bundle `assets/index-DqK7zCv8.js` (`686,70 kB`) & `assets/index-DJicPs3I.css` (`56,87 kB`) — khớp `5973bf8` |
| **Bản dựng Backend (Render)** | `https://studysync-backend-staging.onrender.com` · `/health` `HTTP 200 OK`, `database: connected` *(chờ xác nhận SHA Render Dashboard)* |
| **Migration CSDL** | `4` tệp migration, `15` bảng ứng dụng (`users`, `groups`, `group_members`, `invitation_links`, `recurring_rules`, `imported_files`, `fixed_events`, `tasks`, `schedule_proposals`, `study_slots`, `meeting_proposals`, `meeting_invitations`, `reminders`, `kanban_cards`, `notifications`) — không có migration mới sau `v0.3.0` |
| **Tổng hợp kết quả kiểm thử** | Backend Unit `814/814`, Frontend UI `487/487`, Integration PG `58/58`, Playwright Demo cốt lõi `2/2`, Playwright toàn bộ `18/19` *(lượt 1 Thứ Bảy `23:41`; chạy lại `e2e-06` sáng CN `00:35`: `3/5` — cả `E2E-06.3` và `E2E-06.4` đều do locator test theo ngày/giờ chạy, không phải lỗi sản phẩm)*, Retest `TC-212` Đạt, Retest `#281` Đạt, Google Sheets `225/225` trong phạm vi Đạt sau cập nhật `TC-212`, `0` lỗi Blocker/High/Normal/Low đang mở |
| **Issue đã sửa từ sau `v0.3.0`** | `#281` (PR `#302`), `#282` (PR `#299`), `#283` (PR `#300`), `#284` (PR `#298`, `#301`), `#285` (PR `#295`), `#304` (PR `#305`) |
| **Hướng dẫn người dùng** | [`docs/user-guide.md`](../user-guide.md) |
| **Hướng dẫn vận hành & bản chạy cục bộ** | [`docs/local-run-guide.md`](../local-run-guide.md) · [`docs/deployment.md`](../deployment.md) |
| **Bộ dữ liệu mẫu & dự phòng** | [`samples/demo-m4/README.md`](../../samples/demo-m4/README.md) · [`samples/demo-local/README.md`](../../samples/demo-local/README.md) · [`samples/import/`](../../samples/import/) |
| **Mục hoãn (Out of Scope)** | **`US-16` — Nhập thời khóa biểu từ ảnh chụp (OCR)** *(mức Could, hoãn theo Mục 3.7 và `QĐ-S4-05`; `TC-06`, `TC-28`, `TC-83` giữ trạng thái `Hoãn`; đã ghi rõ trong `docs/user-guide.md` Mục 1)* |

### 7.2. Quy tắc đóng băng mã nguồn theo Quyết định D14

1. Sau khi **QA (Thư Q.A.)**, **PO (Kiên)** và **Reviewer / DevOps (Thư H.A.)** ký xác nhận bên dưới, nhánh `main` tại SHA ứng viên được **đóng băng code theo D14**.
2. Nếu sau mốc đóng băng có bất kỳ thay đổi nào về **mã nguồn ứng dụng**, **cấu hình ảnh hưởng hành vi** hoặc **migration CSDL**, bắt buộc:
   - Tạo **SHA ứng viên mới** qua Pull Request được duyệt;
   - Chạy lại các kiểm tra CI/Integration liên quan **cùng trọn bộ E2E** trên SHA mới;
   - Lấy lại xác nhận của QA, PO và Reviewer trước khi triển khai (`#287`).

### 7.3. Khung ký xác nhận chốt phát hành (Issue #286)

| Vai trò | Thành viên | Hạng mục xác nhận | Trạng thái & Ngày duyệt |
| :--- | :--- | :--- | :--- |
| **QA / Tester** | Đỗ Quỳnh Anh Thư (`Thư Q.A.`) | Kết quả kỹ thuật 33/33 US, NFR A–E, CI/Integration/E2E, retest `TC-212` & `#281`, kiểm toán `#288` trên SHA `5973bf8` | Hoàn tất kỹ thuật `19–20/12/2026` *(chờ chốt Phương án A/B cho locator `e2e-06`)* |
| **Product Owner** | Nguyễn Đình Trung Kiên (`Kiên`) | Nghiệm thu trọn vẹn 2 tình huống trên Staging `5973bf8` với 5 tài khoản giả & dữ liệu `#258`, kiểm `BR-01–08` và nhãn giao diện | **Đã nghiệm thu Đạt ngày `20/12/2026`** *(Tình huống 1 Đạt, Tình huống 2 Đạt, `BR-01–08` Đạt, `15` ảnh bằng chứng trên Drive; chờ Thư H.A. xác nhận SHA Backend Render)* |
| **Reviewer / DevOps** | Lê Huỳnh Anh Thư (`Thư H.A.`, `@lehuynhanhhthu`) | Review báo cáo & bằng chứng, xác nhận SHA Render Backend khớp `5973bf8`, phê duyệt PR và chốt đóng băng code D14 | `[Chờ Thư H.A. duyệt trước 21/12/2026 12:00]` |
