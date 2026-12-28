# Kiểm thử tích hợp API (Integration Test) - StudySync

> **Tài liệu:** Bộ kịch bản kiểm thử tích hợp API cho 5 module và hướng dẫn cách ly môi trường test
>
> **Công cụ:** Vitest + Supertest · **Vị trí mã:** `backend/tests/integration/`
>
> **Căn cứ:** `docs/api.md`, `docs/testing/strategy.md` (mục 3.3, 4, 7), `docs/data-dictionary.md`, `docs/architecture.md` (mục 4.6.4)
>
> **Người review:** Thư Q.A. (hồi quy lần 2, PR `#274`) · **Trạng thái:** Chờ review

## Mục lục

1. [Mục tiêu và phạm vi](#1-mục-tiêu-và-phạm-vi)
2. [Danh sách 13 kịch bản](#2-danh-sách-13-kịch-bản)
3. [Cách ly môi trường test (bắt buộc đọc)](#3-cách-ly-môi-trường-test-bắt-buộc-đọc)
4. [Thiết lập môi trường](#4-thiết-lập-môi-trường)
5. [Cấu trúc thư mục và quy ước viết test](#5-cấu-trúc-thư-mục-và-quy-ước-viết-test)
6. [Chạy test](#6-chạy-test)
7. [Đề xuất cấu hình CI](#7-đề-xuất-cấu-hình-ci)
8. [Kết quả chạy kiểm thử](#8-kết-quả-chạy-kiểm-thử)
9. [Điểm cần thống nhất và tháo gỡ khi tích hợp đủ 5 module](#9-điểm-cần-thống-nhất-và-tháo-gỡ-khi-tích-hợp-đủ-5-module)
10. [Xử lý sự cố](#10-xử-lý-sự-cố)

## 1. Mục tiêu và phạm vi

Kiểm tra tự động luồng nghiệp vụ xuyên suốt giữa 5 module trên backend, gọi HTTP thật vào Express app qua Supertest (route, middleware JWT, controller, service, repository, PostgreSQL):

```text
Đăng ký (TV1) -> Sự kiện cố định + Việc cần làm (TV2) -> Xếp lịch học (TV3)
              -> Tạo nhóm + Tìm giờ họp chung (TV4) -> Thẻ Kanban + Thống kê tuần (TV5)
```

Bộ test **không** thay thế unit test (`backend/tests/*.test.ts`) và E2E (Playwright). Các tệp mẫu nạp lịch lấy từ `samples/import/`.

## 2. Danh sách 13 kịch bản

Mọi kịch bản nằm trong một tệp `backend/tests/integration/api.test.ts` (mỗi kịch bản là một khối `describe`). Cột "Nguồn" nối với `docs/testing/strategy.md` mục 7 và các test case trong `testcase.xlsx`.

| Mã | Module | Nội dung kiểm tra chính | Quy định | Nguồn |
| --- | --- | --- | --- | --- |
| API-IT-01 | TV1, TV2, TV3 | Tạo 2 sự kiện + việc 120 phút -> `auto-plan` (pending, không giao sự kiện cố định, lịch tuần chưa đổi) -> `confirm accept` -> `GET /api/schedule/week` đủ sự kiện và khung `scheduled`, thời gian UTC có mili giây | BR-01, BR-03, BR-07 | IT-01, TC-143 |
| API-IT-02 | TV2, TV3 | Luồng lỗi xếp lịch: không có việc (`NO_TASKS_TO_SCHEDULE`), việc quá hạn (`DEADLINE_PASSED`, `overdue`), lịch kín (`not_enough_time`), `confirm` sai `proposalId`/`action` (404/400), `reject` không đổi lịch, lượt cũ bị thay (409 `CONFLICT`); `replan` đề xuất dời khung bị sự kiện mới giao, lịch tuần chỉ đổi sau `confirm` (`TC-95`); khung `missed` bị sự kiện mới giao không bị `replan` dời (`TC-191`); 5 lần `auto-plan` đồng thời của cùng sinh viên và `confirm` chạy cùng `auto-plan` mới (Issue `#251`) | BR-01, BR-03, BR-04 | IT-01 (luồng lỗi), TC-95, TC-191, #251 |
| API-IT-03 | TV2, TV3 | Báo lỡ `missed-session` -> 1-2 khung bù (không đè lịch cố định, trong 7 ngày, trước hạn chót) -> `confirm` 1 chạm, chạm lặp idempotent; báo lỡ khung chưa đến giờ / đã học (400); `NO_MAKEUP_SLOT`; tuần dày 28 sự kiện cố định, 12 việc: `auto-plan`, `replan`, báo lỡ, chọn khung bù không vi phạm BR-01, BR-03 và mỗi yêu cầu TV3 dưới 500 ms | BR-01, BR-03 | IT-02, TC-144, #251 |
| API-IT-04 | TV1, TV2, TV4 | Nhóm 5 người nạp `.ics`, tìm giờ họp chung (không lộ tên sự kiện/email), gửi lời mời (`invitationsSent = 4`), phản hồi/đổi phản hồi, xem `summary` và `viewScope` (`all`/`self`) | BR-02, BR-07 | IT-03, TC-145 |
| API-IT-05 | TV1, TV4 | Phân quyền tổ chức họp (cấp quyền động), tìm giờ khi nhóm 1 người/khoảng quá khứ (400), lời mời bị `superseded` (409), phản hồi lời mời người khác (403), phản hồi sau `startsAt` (409) | BR-02 | IT-03 (luồng lỗi) |
| API-IT-06 | TV1, TV3, TV5 | Tạo/giao/chuyển cột/sửa/xóa thẻ Kanban đúng quyền, sắp xếp `dueAt, createdAt, id`, lọc `assigneeId`/`unassigned`, BR-08; thống kê tuần của B cộng đúng phút, của A bằng 0; tuần tương lai (400) | BR-02, BR-04, BR-08 | IT-04, TC-146 |
| API-IT-07 | TV2 | Nạp `.ics`/`.csv`: đúng 5 MiB (200), thừa 1 byte (413 `FILE_TOO_LARGE`), trùng lịch (`FIXED_EVENT_OVERLAP`), thiếu `DTSTART` (422, báo số dòng, không lưu gì), >= 25 lỗi (20 `details`, `totalErrors >= 25`), `.csv` thiếu cột | BR-01, BR-05, BR-06 | IT-05, TC-158 |
| API-IT-08 | TV1, TV2, TV3, TV4, TV5 | Đăng ký/đăng nhập, cập nhật hồ sơ (`PATCH /api/users/me`), kiểm tra email/mật khẩu; biên độ dài `TC-41`, khoảng trắng/NBSP `TC-69`/`TC-70`, ràng buộc CSDL `TC-50`/`TC-84`; bảo mật `TC-63`; liên kết mời (regenerate, hết hạn bằng `UPDATE`), join lặp (`alreadyMember`), danh sách nhóm, chuyển Trưởng nhóm, rời nhóm (thẻ về chưa giao, `totalCount` giảm), thành viên cuối rời -> xóa CASCADE, lịch cá nhân giữ nguyên | BR-02, BR-08 | IT-06, TC-147, TC-41, TC-50, TC-63, TC-69, TC-70, TC-84 |
| API-IT-09 | TV1-TV5 | JWT: thiếu/sai chữ ký/hết hạn 7 ngày (401) trên endpoint của mọi module; xác minh middleware `authenticate` thật trên 4 endpoint TV2/TV3 (`GET /api/events`, `GET /api/tasks`, `GET /api/schedule/week`, `POST /api/scheduler/auto-plan`: JWT hợp lệ trả `200`, thiếu/sai chữ ký trả `401` – Issue `#189`); người khác không đọc/sửa/xóa dữ liệu cá nhân (404/403); BR-07 (nhận UTC có/không mili giây, từ chối `+07:00`/thiếu `Z`); BR-08 (NFC, cắt khoảng trắng, 200 ký tự) | BR-02, BR-07, BR-08 | Bổ sung mới, #189 |
| API-IT-10 | TV2, TV3, TV5 | Xóa việc cần làm: khung `studied` còn lại với `taskId = null`, khung `scheduled` chưa học bị gỡ, `completed-session` idempotent, thống kê vẫn cộng đủ phút | BR-04 | Bổ sung mới (IT-04 bước 4) |
| API-IT-11 | TV1 | Lược đồ Auth mở rộng (`v1.1.0`): `users.password_hash` cho phép `NULL`, `uq_users_google_id` duy nhất, `auth_tokens` xóa `CASCADE` theo `users` và ràng buộc `ck_auth_tokens_type` | BR-07 | #309 |
| API-IT-12 | TV1 | Đăng nhập Google OAuth và đặt mật khẩu (`v1.1.0`): cờ `GOOGLE_AUTH_ENABLED=false` trả `503 FEATURE_DISABLED`; tạo tài khoản mới (`201`), đăng nhập lại (`200`), liên kết email đã xác thực, chặn email chưa xác thực (`409 EMAIL_NOT_VERIFIED_LINK_REQUIRED`), đặt mật khẩu (`POST /api/auth/set-password`) và chống tạo trùng khi nhiều yêu cầu Google đồng thời | BR-02, BR-08 | #311 |
| API-IT-13 | TV1 | Xác thực email và quên/đặt lại mật khẩu (`v1.1.0`): `EMAIL_AUTH_ENABLED=false` trả `503` cho `forgot-password` trong khi đăng ký vẫn `201`; `verify-email` ghi `email_verified_at`/`used_at` và chặn dùng lại; `forgot-password` phản hồi trung tính, `reset-password` thu hồi JWT cũ, chặn liên kết hết hạn/đã dùng và bảo đảm 5 yêu cầu đồng thời trên cùng liên kết chỉ có đúng 1 yêu cầu thành công | BR-07 | #312 |

## 3. Cách ly môi trường test (bắt buộc đọc)

CSDL Supabase là tài nguyên **dùng chung của cả nhóm**. Integration test ghi dữ liệu thật nên phải tuyệt đối không chạy trên đó.

### 3.1 Nguyên tắc

- Test chỉ chạy trên **PostgreSQL cục bộ** (máy cá nhân) hoặc **service container của CI**. Không có chế độ "chạy thử trên Supabase".
- Bộ test chỉ đọc biến **`TEST_DATABASE_URL`**. Không bao giờ dùng `DATABASE_URL` hay `DIRECT_URL` để chạy test.
- Không dùng dữ liệu thật của bạn học (strategy mục 4): mọi dữ liệu do test tự tạo.

### 3.2 Năm lớp bảo vệ

| Lớp | Cơ chế | Tệp |
| --- | --- | --- |
| 1 | `TEST_DATABASE_URL` bắt buộc; thiếu thì dừng, không fallback sang `DATABASE_URL` | `helpers/safety.ts` |
| 2 | Host chỉ được là `localhost`, `127.0.0.1`, `::1`; chứa "supabase" là từ chối; tên CSDL phải kết thúc `_test`; không được trùng host/cổng/tên CSDL với `DATABASE_URL` hoặc `DIRECT_URL` | `helpers/safety.ts` |
| 3 | Guard chạy ngay khi nạp `vitest.integration.config.mts`, trước mọi test; cấu hình ép `DATABASE_URL`/`DIRECT_URL` của app trỏ vào CSDL test và ép `PGSSLMODE=disable` cho Postgres cục bộ | `vitest.integration.config.mts` |
| 4 | Trước khi chạy: kết nối thật (`ssl: false`) và kiểm tra `current_database()` kết thúc `_test`, đủ toàn bộ 16 bảng đã migrate (gồm `notifications` và `auth_tokens`) | `global-setup.ts` |
| 5 | Dọn dữ liệu **chỉ theo phạm vi tài khoản test** (`email ILIKE 'it-%@it.studysync-test.example.com'`), trong một transaction (xóa `study_slots` trạng thái `proposed` trước `schedule_proposals` để tôn trọng `ck_study_slots_proposal_required`); **không dùng `TRUNCATE`/`DROP`** | `helpers/db.ts` |

`npm test` (unit test, chạy trên CI hiện tại) **không** chạy integration test: `vitest.config.mts` đã loại `tests/integration/**`. Muốn chạy phải gọi rõ `npm run test:integration`.

### 3.3 Vì sao dọn dữ liệu bằng xóa theo tài khoản test thay vì "transaction rollback"

Checklist của issue nêu "dọn dữ liệu qua transaction rollback". Kiến trúc hiện tại không cho dùng rollback bao trọn một test:

- Theo `docs/architecture.md` mục 4.6.4, tầng Service tự mở transaction qua `withTransaction` và **COMMIT** trên connection riêng lấy từ pool. Supertest gọi app qua HTTP nên không thể bọc các giao dịch này trong một transaction bên ngoài để `ROLLBACK` cuối test.
- Muốn rollback thật phải đưa một `PoolClient` đã `BEGIN` vào app (dependency injection) và để `withTransaction` dùng `SAVEPOINT`. Cách này phải sửa `config/db.ts` và mọi service, rủi ro cao và có thể che lỗi transaction thật (khóa dòng, race) mà integration test cần bắt.

Cách đã chọn: **CSDL test riêng + dữ liệu có tiền tố riêng + xóa theo phạm vi tài khoản test** trong một transaction (xóa nhóm trước để `ON DELETE CASCADE` dọn các bảng nhóm, xóa `study_slots` `proposed` trước `schedule_proposals` để không vi phạm `ck_study_slots_proposal_required`, rồi xóa dữ liệu cá nhân, cuối cùng xóa user). Transaction (`BEGIN`/`COMMIT`/`ROLLBACK`) vẫn được dùng để việc dọn dẹp là nguyên tử. Đây là điểm lệch so với checklist, đã ghi để Hưng chốt khi review.

### 3.4 Quy tắc cho người viết test

- Mọi tài khoản tạo qua `registerActor()` (email có tiền tố chuẩn). Không tự tạo email khác mẫu, nếu không `cleanupTestData()` sẽ không dọn được.
- Không viết `DELETE`/`TRUNCATE` thủ công ngoài `helpers/db.ts`.
- Không đọc `.env` của Supabase trong test. Không commit `.env` có mật khẩu (đã nằm trong `.gitignore`).

## 4. Thiết lập môi trường

Yêu cầu: Node.js >= 22.12 (`.nvmrc`), Docker hoặc PostgreSQL 15/16 cài trên máy.

1. Dựng PostgreSQL cho test (ví dụ bằng Docker):

   ```bash
   docker run --name studysync-pg-test -d -p 5432:5432 \
     -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=studysync_test postgres:16
   ```

   Nếu cổng 5432 đang bận, đổi `-p 5433:5432` và sửa cổng trong `TEST_DATABASE_URL`.

2. Khai báo biến trong `backend/.env` (đã có mẫu trong `.env.example`):

   ```bash
   TEST_DATABASE_URL=postgresql://postgres:postgres@localhost:5432/studysync_test
   ```

3. Chạy migration **trên CSDL test** (ghi đè cả `DIRECT_URL` lẫn `PGSSLMODE=disable` vì `.env.example` đặt `PGSSLMODE=require` cho Supabase; `.env` không ghi đè biến môi trường đã truyền trực tiếp):

   **Linux / macOS / Git Bash:**

   ```bash
   cd backend
   npm ci
   PGSSLMODE=disable DIRECT_URL="postgresql://postgres:postgres@localhost:5432/studysync_test" npm run migrate:up
   ```

   **Windows PowerShell:**

   ```powershell
   cd backend
   npm ci
   $env:PGSSLMODE="disable"
   $env:DIRECT_URL="postgresql://postgres:postgres@localhost:5432/studysync_test"
   npm run migrate:up
   Remove-Item Env:DIRECT_URL
   ```

   Lưu ý: `scripts/safe-migrate.mjs` chặn `down`/`redo` trên CSDL đám mây nhưng **không** chặn `up` (và không in `Host:` khi chạy `up`), nên luôn kiểm tra kỹ `DIRECT_URL` đang trỏ tới `localhost` trước khi chạy lệnh.

4. Đặt `JWT_SECRET` nếu muốn dùng khóa riêng; nếu không cấu hình test tự cấp một khóa dành riêng cho test.

## 5. Cấu trúc thư mục và quy ước viết test

```text
backend/
├── vitest.integration.config.mts      # cấu hình riêng, guard, ép CSDL test, tắt PGSSLMODE, chạy tuần tự
└── tests/integration/
    ├── api.test.ts                    # 13 kịch bản API-IT-01..13
    ├── global-setup.ts                # kiểm tra 16 bảng CSDL, dọn trước/sau toàn bộ lần chạy
    └── helpers/
        ├── safety.ts                  # lớp bảo vệ TEST_DATABASE_URL
        ├── db.ts                      # pool test (ssl: false), cleanupTestData, SQL kiểm tra/ép hết hạn
        ├── http.ts                    # getApp() lắp đủ 5 module giống src/server.ts qua authenticate thật, as(actor), expectStatus, expectError
        ├── fixtures.ts                # registerActor, createGroupWithMembers, planAndAccept, buildIcs...
        └── time.ts                    # freezeAt, overlaps, expectAllTimesIsoUtcMs, mốc thời gian mẫu
```

- **Cách lắp ứng dụng kiểm thử (`helpers/http.ts`):** Sau PR `#190` (đóng `#189`), `getApp()` đã bỏ `createBearerHydrator` và `authMiddleware`, lắp trực tiếp qua `createApp()` (bên trong mount `createApiRouter()`) giống `backend/src/server.ts` và đi qua middleware `authenticate` thật cho toàn bộ 5 module (không còn gán `req.userId` giả).

**Kiểm soát thời gian** (đúng `strategy.md` mục 4):

- Chỉ giả `Date`: `vi.useFakeTimers({ toFake: ['Date'] })` + `vi.setSystemTime(...)` (hàm `freezeAt`). Không giả `setTimeout`/`setInterval` để khỏi treo pool `pg`, `bcryptjs` và timeout của Supertest. `afterEach` luôn trả về timer thật.
- `now()` của PostgreSQL **không** đổi theo fake timer. Vì vậy:
  - Điều kiện hết hạn liên kết mời (7 ngày) được ép bằng `UPDATE invitation_links SET expires_at = now() - interval '1 second'` (`expireInvitationLink`).
  - Tuần mẫu đặt ở tương lai (**Thứ Hai 07/01/2030 đến Chủ Nhật 13/01/2030**, mốc đầu tuần `2030-01-06T23:00:00.000Z` = 06:00 giờ VN) để không bị lệch với `now()` thật của PostgreSQL trong các câu lệnh SQL như `starts_at > now()` (khi xóa việc ở `API-IT-10`) hoặc `mp.created_at >= gm.joined_at` (khi xem lời mời họp ở `API-IT-04`/`05`).
- Muốn có khung học "đã đến giờ bắt đầu": xếp lịch rồi `freezeAt(startsAt + 5 phút)`, không cần ghi thẳng vào CSDL.

**Dữ liệu mẫu (seed):** mỗi kịch bản tự tạo người dùng, nhóm, sự kiện, việc bằng chính API (đi qua đúng nghiệp vụ và validation), nên không có tệp seed SQL dùng chung. Tệp nạp lịch lấy từ `samples/import/` hoặc sinh trong code (kể cả tệp đúng 5 MiB, không commit tệp lớn).

## 6. Chạy test

```bash
cd backend

# Unit test (không cần CSDL) - chạy mặc định trên CI, KHÔNG gồm integration
npm test

# Integration test (cần PostgreSQL test, đã migrate)
npm run test:integration

# Chạy riêng một kịch bản (ví dụ các kịch bản đã đủ endpoint backend)
npm run test:integration -- -t "API-IT-07|API-IT-09"
```

Thứ tự chạy: `vitest.integration.config.mts` (guard) -> `global-setup.ts` (kiểm tra 16 bảng + dọn) -> `api.test.ts` -> dọn lần cuối. Mỗi kịch bản dùng người dùng mới nên các kịch bản độc lập về dữ liệu.

## 7. Đề xuất cấu hình CI

Đề xuất của `strategy.md` mục 5: thêm job riêng cho integration test trong `.github/workflows/ci.yml`, dùng PostgreSQL service của GitHub Actions:

```yaml
  integration-test:
    name: Integration Test (backend)
    runs-on: ubuntu-latest
    defaults:
      run:
        working-directory: backend
    services:
      postgres:
        image: postgres:16
        env:
          POSTGRES_PASSWORD: postgres
          POSTGRES_DB: studysync_test
        ports: ['5432:5432']
        options: >-
          --health-cmd "pg_isready -U postgres"
          --health-interval 5s --health-timeout 5s --health-retries 10
    env:
      TEST_DATABASE_URL: postgresql://postgres:postgres@localhost:5432/studysync_test
      PGSSLMODE: disable
      JWT_SECRET: ci-integration-secret-0123456789-0123456789
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version-file: .nvmrc
          cache: npm
          cache-dependency-path: backend/package-lock.json
      - run: npm ci
      - run: npm run migrate:up
        env:
          DIRECT_URL: postgresql://postgres:postgres@localhost:5432/studysync_test
      - run: npm run test:integration
```

Không đưa chuỗi kết nối Supabase vào job này.

## 8. Kết quả chạy kiểm thử

> **Hồi quy lần 3 chốt mã phát hành (Issue `#286`), ngày 19/12/2026 (`23:36–23:50 UTC+7`), `main` tại `5973bf8` (đã gồm `#281`, `#282`, `#283`, `#284`, `#285`, `#288`), PostgreSQL `16.16` cục bộ `studysync_test` đã migrate đủ 4 migration / 15 bảng (chi tiết xem [`docs/testing/regression-round-3.md`](./regression-round-3.md)):**
> - **Backend:** `npm run lint` và `npm run build` đạt; `npm test` **35/35 tệp, 814/814 test Pass** (`4,24s`).
> - **Frontend:** `npm run lint` và `npm run build` đạt (`index-DqK7zCv8.js` & `index-DJicPs3I.css` khớp byte-for-byte với Vercel Staging); `npm test` **33/33 tệp, 487/487 test Pass** (`13,08s`).
> - **Integration Test (`npm run test:integration -- --pool=threads`):** **2/2 tệp, 58/58 Pass (100%)** (`7,13s`), gồm `api.test.ts` `39/39` và `tv4-core.test.ts` `19/19` (đã gồm `BUG-284-01` & `BUG-284-02`).
> - **End-to-End Playwright (`e2e/`):** 2 spec Demo cốt lõi chạy liên tiếp (`e2e-01` + `e2e-02`) đạt **2/2 Pass (`30,4s`)**; chạy trọn bộ 7 spec lúc `19/12 23:41 UTC+7` đạt **18/19 Pass** (`E2E-06.3:433` strict mode trên khung `23:16–00:16` vắt nửa đêm); chạy lại `e2e-06` sáng Chủ Nhật `20/12 00:35 UTC+7` đạt **3/5 Pass** (`E2E-06.3:414` strict mode trên buổi cũ `23:05–00:05` vắt nửa đêm; `E2E-06.4:521` nhận `2` phần tử do vào CN–T3 buổi học `T2 21/12` và hạn chót việc `T6 25/12` rơi cùng Tuần 52 mà locator chưa lọc riêng chip `Giờ học` — cả hai đều là lỗi locator test, không phải lỗi sản phẩm).
> - **Retest & kiểm chạy sạch `#288`:** Retest `TC-212` (PR `#295`) và `#281` (PR `#302`) đều **Đạt** trên Chrome + bản build `5973bf8`; kiểm chạy sạch `studysync_demo` (`migrate:up` -> `demo:seed` -> `demo:reset` -> `demo:verify`) đạt `100%` baseline.

> **Hồi quy lần 2 trước khi đóng băng tính năng v0.3 (Issue `#255`), ngày 14/12/2026, `main` tại `9de01ef` (đã gồm `#250` đến `#254` và bản sửa `#273`), PostgreSQL 18 cục bộ `studysync_test` đã migrate đủ 4 migration:**
> - **Backend:** `npm run lint` và `npm run build` đạt; `npm test` **34/34 tệp, 793/793 test Pass** (lượt ngày 13/12/2026 là 775; tăng 18 ca do PR `#275` thêm kiểm thử biến `AUTH_RATE_LIMIT_*` vào `tests/env.test.ts`).
> - **Frontend:** `npm run lint` và `npm run build` đạt; `npm test` **32/32 tệp, 466/466 test Pass**.
> - **Integration Test (`npm run test:integration`):** **2/2 tệp, 50/50 Pass (100%)**, gồm `api.test.ts` 39/39 và `tv4-core.test.ts` 11/11.
> - **End-to-End Playwright (`e2e/`, chạy cả bộ):** **2/2 kịch bản Pass** (`E2E-01`/`TC-159`, `E2E-02`/`TC-160`).
> - **Lỗi phát hiện và đã sửa (Issue `#273`, mức High):** lượt chạy đầu ngày 13/12/2026 trên `main` tại `1ea2840` chỉ đạt 14/50 ca Integration Test, và `E2E-02` không đạt khi chạy cả bộ, do giới hạn tần suất đăng nhập, đăng ký theo IP thêm ở PR `#270` trả `429 RATE_LIMITED`. PR `#275` đã sửa, các kết quả nêu trên là lượt chạy lại sau khi sửa; xem mục 9, điểm 7.
> - **Hồi quy Staging (14/12/2026, Chrome điều khiển bằng Playwright trên frontend Vercel và backend Render, 5 tài khoản thử):** các luồng chính của TV1 đến TV5 và 2 tình huống demo đều đạt.
>   - TV1: đăng nhập, sửa hồ sơ, vào nhóm bằng liên kết mời (đủ 5 thành viên). TV2: nạp 5/5 tệp `.ics`; hai sự kiện nối tiếp không cảnh báo, hai sự kiện chồng nhau vẫn lưu kèm `FIXED_EVENT_OVERLAP`.
>   - TV3: đề xuất không đè sự kiện cố định (BR-01), lịch tuần chỉ đổi sau khi xác nhận (BR-03). TV5: tạo, giao và chuyển cột thẻ Kanban; thành viên thường giao thẻ nhận `403`.
>   - Demo 1 (TV4): tìm được khung giờ cả 5 thành viên cùng rảnh, không lộ tên sự kiện riêng (BR-02), gửi và xác nhận lời mời. Demo 2: báo lỡ, nhận 2 khung giờ bù không đè sự kiện cố định, xác nhận xong lịch mới áp dụng.
> - **Lỗi phát hiện trên Staging và đã sửa trong PR `#274` (US-22, mức High):** giao diện không có nút "Đánh dấu đã học", nên trang Thống kê luôn là 0 phút dù backend đã có `POST /api/scheduler/completed-session`. Nay bấm vào khung giờ học trên Lịch tuần để mở chi tiết và đánh dấu. Sau khi sửa, chạy lại cục bộ trên nhánh `test/regression-v0.3`: frontend **32/32 tệp, 475/475 test Pass** (thêm 9 ca), Playwright **3/3 kịch bản Pass** (thêm `E2E-03`). Mã backend không đổi. Chạy lặp cả bộ frontend 20 lần: 19 lần đạt 475/475, 1 lần trượt ca `TC-KB-01` trong `KanbanPage.test.tsx` (ca có sẵn của TV5, PR này không sửa). Cần kiểm tra lại nút này trên Staging sau khi merge.
> - **Đối chiếu tab Test case trên Google Sheets (14/12/2026):** 193 ca, gồm 190 Đạt, 3 Hoãn (`TC-06`, `TC-28`, `TC-83` thuộc US-16), 0 Không đạt.
> - Phần kết quả ngày 09/12/2026 bên dưới được giữ để đối chiếu.

> **Kết quả chạy ngày 09/12/2026 (PostgreSQL 18 cục bộ `studysync_test`, nhánh `feat/tv3-engine-optimization-tests` của Issue `#251` sau khi rebase lên `main` tại `b638f50`, Vitest v5.0.5):**
> - **Chạy toàn bộ Integration Test (`npm run test:integration`):** **2/2 tệp — 47/47 Pass (100%)**, **0 Failed / 0 Blocked**, dữ liệu do bộ test tạo được dọn sạch sau khi chạy (`afterAll` + `globalSetup`):
>   - `tests/integration/api.test.ts`: **36/36 Pass (100%)** — trọn bộ 10 kịch bản `API-IT-01` đến `API-IT-10`, gồm 3 ca mới của Issue `#251` (Demo 2 tuần dày trong `API-IT-03`, 2 ca yêu cầu đồng thời trong `API-IT-02`), cập nhật TV1 (`#211`), TV3 (`#212`, PR `#249` bổ sung `TC-191` trong `API-IT-02`) và TV4 (`API-IT-04` đồng bộ lịch tuần).
>   - `tests/integration/tv4-core.test.ts`: **11/11 Pass (100%)** — kiểm chứng trực tiếp trên PostgreSQL cho `TC-13` (từ chối nguyên tử 99+1 trên `.ics` và `.csv`), `TC-81` (`.csv` 5.242.881 byte -> `413`), `TC-64` (BR-03 đề xuất/giờ bù/tái xếp trạng thái chờ không đổi lịch tuần), `TC-65` (BR-03 xác nhận lặp/song song chỉ lưu 1 lần, chặn 409 `schedule_changed` & `proposal_expired`), và `TC-169` (khóa đồng thời `ReminderJob` / `FOR UPDATE OF r SKIP LOCKED` qua 2 và 4 lượt song song; kiểm chứng đột biến bỏ `SKIP LOCKED` khiến test fail `expected 36 to be 12`).
> - **Cập nhật TV3 (Issue `#251`):** Engine tính phép kiểm tra gộp theo hạn chót theo cách cập nhật dần (xem `docs/scheduler-algorithm.md` mục 5.1.10), `StudySlotRepository` thêm khung bằng một câu `INSERT` nhiều dòng và `confirm` ghi trạng thái các khung bằng một câu `UPDATE`. Ca mới của `API-IT-03` dựng tuần dày (28 sự kiện cố định, 12 việc cần làm khác độ ưu tiên) rồi chạy `auto-plan`, `confirm`, `replan` sau lịch thi đột xuất, `missed-session` và chạm chọn khung bù: không khung nào đè sự kiện cố định (BR-01), lịch tuần chỉ đổi sau `confirm` (BR-03), mỗi yêu cầu TV3 dưới 500 ms (đo bằng `performance.now()`, ba lần chạy cho 10 ms đến 37 ms mỗi yêu cầu trên PostgreSQL cục bộ; chưa đo qua mạng tới Supabase). Hai ca mới của `API-IT-02` gửi yêu cầu đồng thời của cùng một sinh viên. Trước khi sửa, cả hai ca đều không đạt: 5 lần `auto-plan` cùng lúc có lần trả 500 (vi phạm `uq_schedule_proposals_user_id_pending`), còn `confirm` chạy cùng `auto-plan` thì lượt mới đề xuất đúng khung vừa xếp. Sau khi thêm khóa xếp lịch theo sinh viên (`ScheduleProposalRepository.lockPlanning`, xem `docs/data-dictionary.md`, bảng "Giao dịch TV3 nhiều bảng"), hai ca đạt ở mọi lần chạy sau khi sửa (6 lần chạy riêng hai ca, 5 lần chạy toàn bộ bộ test).
> - **Cập nhật TV3 (Issue `#212`, PR `#249`, chạy trên PostgreSQL 18 tại `20e5f17` và chạy lại sau merge `927e33a`):** chạy lại `API-IT-01` (`TC-143`) và `API-IT-03` (`TC-144`), trong đó `API-IT-03` kiểm chặt đúng 2 khung bù ở hai ngày khác nhau và khung bù còn lại bị xóa sau khi chọn (BR-03); bổ sung ca `TC-191` vào `API-IT-02` để kiểm bộ lọc trạng thái của `listBusyByUser` trên PostgreSQL thật (khung `missed` không bị `replan` dời).
> - **Cập nhật TV1 (Issue `#211`, commit `437836a`):** `PATCH /api/users/me` đã tích hợp từ PR `#229` nên `API-IT-08` (`TC-147`) chuyển sang **Pass (100%)**; đồng thời đã bổ sung và xác minh trên PostgreSQL thật các ca `TC-41` (biên 1/100/101 code point `register` & `PATCH /api/users/me`), `TC-50` & `TC-84` (`CHECK` rỗng/chưa trim và `varchar(100/200)` trên cả 6 bảng), `TC-63` (bảo mật lịch cá nhân khi thành viên mới tham gia nhóm qua liên kết mời, BR-02) và `TC-69`/`TC-70` (chặn tên rỗng/khoảng trắng kể cả `\u00A0`).
> - **Các điểm chặn trước đây đã được tháo gỡ hoàn toàn:**
>   1. **Lỗi thiếu middleware `authenticate` trên TV2 & TV3 (`#189`):** Đã sửa tại PR `#190`; `helpers/http.ts` đã gỡ `createBearerHydrator` và `authMiddleware`, `getApp()` lắp giống `src/server.ts` và đi qua xác thực JWT thật.
>   2. **TV3 `POST /api/scheduler/confirm` & `replan`:** Đã tích hợp vào `main` (PR `#235`).
>   3. **TV1 nhóm, liên kết mời & `PATCH /api/users/me`:** Đã tích hợp đầy đủ (PR `#196` và PR `#229`), mở khóa trọn vẹn `API-IT-04`, `API-IT-05`, `API-IT-06` và toàn bộ `API-IT-08`.
> - **Kiểm tra nền đi kèm (ngày 08/12/2026 sau đồng bộ `main` tại `927e33a`):**
>   - Backend unit & route test (`npm test`): **31/31 tệp — 724/724 test Pass** (`2.63s`). Ngày 09/12/2026 trên nhánh của Issue `#251` (rebase lên `b638f50`): **33/33 tệp — 737/737 test Pass**, gồm `TC-37` (đổi `TZ` máy chủ), `TC-175`, `TC-176`.
>   - Frontend UI test (`npm test`): **30/30 tệp — 433/433 test Pass** (`10.79s`, gồm bộ TV5 PR `#248`, TV3 PR `#249` và `MeetingsPage.test.tsx` 16/16 Pass với `TC-106`).
>   - End-to-End Playwright (`e2e/`, Google Chrome + bản dựng production-like): **2/2 kịch bản Pass** (`E2E-01`/`TC-159` `12.8s`, `E2E-02`/`TC-160` `2.0s`).

| Mã | Phụ thuộc module | Kết quả | Ngày chạy | Commit | Người chạy | Ghi chú / Điểm chặn |
| --- | --- | --- | --- | --- | --- | --- |
| API-IT-01 | TV1, TV2, TV3 | **Pass (1/1)** | 14/12/2026 | `9de01ef` (hồi quy lần 2) | Nhi | `TC-143`: đạt trọn luồng `events` + `tasks` -> `auto-plan` -> `confirm` -> `schedule/week` |
| API-IT-02 | TV1, TV2, TV3 | **Pass (9/9)** | 14/12/2026 | `9de01ef` (hồi quy lần 2) | Nhi | Đạt đủ 5 nhánh biên và lỗi xếp lịch (`confirm` 400/404/`reject`, 409 `CONFLICT`), thêm `TC-95` (`replan` dời khung bị sự kiện mới giao, lịch tuần chỉ đổi sau `confirm`) và `TC-191` (khung `missed` không bị `replan` dời); 2 ca yêu cầu đồng thời (Issue `#251`): không còn lỗi 500, chỉ một lượt `pending`, khung đề xuất mới không đè khung vừa xếp |
| API-IT-03 | TV1, TV2, TV3 | **Pass (3/3)** | 14/12/2026 | `9de01ef` (hồi quy lần 2) | Nhi | `TC-144`: đạt trọn Demo 2 (`missed-session` -> đúng 2 khung bù ở hai ngày khác nhau -> `confirm` 1 chạm, khung bù còn lại bị xóa, chạm lặp idempotent) và `NO_MAKEUP_SLOT`; Demo 2 trên tuần dày (Issue `#251`): BR-01, BR-03, mỗi yêu cầu TV3 dưới 500 ms |
| API-IT-04 | TV1, TV2, TV4 | **Pass (2/2)** | 14/12/2026 | `9de01ef` (hồi quy lần 2) | Nhi | Đạt trọn Demo 1 nhóm 5 thành viên nạp `.ics`, tìm giờ họp bảo vệ BR-02, gửi & phản hồi lời mời và đồng bộ lịch tuần |
| API-IT-05 | TV1, TV4 | **Pass (1/1)** | 14/12/2026 | `9de01ef` (hồi quy lần 2) | Nhi | Đạt phân quyền tổ chức họp và toàn bộ nhánh lỗi 400/403/409 |
| API-IT-06 | TV1, TV3, TV5 | **Pass (1/1)** | 14/12/2026 | `9de01ef` (hồi quy lần 2) | Nhi | Đạt trọn luồng Kanban 3 cột, phân quyền giao/sửa/xóa thẻ và thống kê giờ học tuần |
| API-IT-07 | TV1, TV2 | **Pass (2/2)** | 14/12/2026 | `9de01ef` (hồi quy lần 2) | Nhi | Đạt đủ BR-05 (đúng 5 MiB / +1 byte 413), BR-06 (422 nguyên tử, 20 lỗi, sai đuôi `.pdf`), BR-01 trùng lịch, `.csv` |
| API-IT-08 | TV1, TV2, TV3, TV4, TV5 | **Pass (9/9)** | 14/12/2026 | `9de01ef` (hồi quy lần 2) | Nhi | Đạt trọn vẹn đăng ký/đăng nhập, `PATCH /api/users/me`, `TC-41`, `TC-50`/`TC-84` (CHECK & varchar 6 bảng), `TC-63` (BR-02 thành viên mới), `TC-69`/`TC-70`, vòng đời nhóm và xóa CASCADE (`TC-147`) |
| API-IT-09 | TV1-TV5 | **Pass (10/10)** | 14/12/2026 | `9de01ef` (hồi quy lần 2) | Nhi | Đạt đủ JWT 401/hạn 7 ngày xuyên 5 module, `authenticate` thật trên TV2/TV3 (`#189`), cô lập BR-02, BR-07 và BR-08 (`TC-53` NFD->NFC 5 bảng) |
| API-IT-10 | TV1, TV2, TV3, TV5 | **Pass (1/1)** | 14/12/2026 | `9de01ef` (hồi quy lần 2) | Nhi | Đạt xóa việc cần làm giữ khung `studied` (`taskId = null`), gỡ khung chưa học, thống kê cộng đủ phút |
| TV4-CORE | TV2, TV3, TV4 | **Pass (11/11)** | 14/12/2026 | `9de01ef` (hồi quy lần 2) | Nhi | `tv4-core.test.ts`: `TC-13` (99+1 `.ics`/`.csv`), `TC-81` (`.csv` 5 MB+1 -> 413), `TC-64`, `TC-65` (BR-03), `TC-169` (`ReminderJob` `SKIP LOCKED`) |

## 9. Điểm cần thống nhất và tháo gỡ khi tích hợp đủ 5 module

Các điểm đã đối chiếu trực tiếp giữa `docs/api.md`, `backend/src/` (TV1–TV5) và bộ test:

1. **[Đã sửa – PR #190, đóng #189] Gắn middleware `authenticate` trong `backend/src/routes/api.ts`:** Trước đây `createApiRouter()` chỉ gắn `authenticate` cho TV1, TV4 và TV5, bỏ sót TV2 (`/api/events`, `/api/tasks`, `/api/schedule`) và TV3 (`/api/scheduler`). Sau PR `#190`, `const authenticate` được khởi tạo chung và gắn cho toàn bộ các route bảo vệ của TV1–TV5; `tests/integration/helpers/http.ts` đã bỏ `createBearerHydrator` và `authMiddleware`, lắp `getApp()` giống `src/server.ts` và kiểm chứng trực tiếp bằng ca test mới trong `API-IT-09` (JWT hợp lệ trả `200`, thiếu hoặc sai chữ ký trả `401`).
2. **Tiến độ hoàn thiện các endpoint TV1 và TV3:**
   - **Đã hoàn thành trên `main`:**
     - TV1 (7 endpoint nhóm và liên kết mời, hoàn tất tại PR `#196` đóng `#194`): `GET /api/groups/{groupId}`, `POST /api/groups/{groupId}/invite-link`, `POST .../invite-link/regenerate`, `GET /api/invitations/{token}`, `POST /api/invitations/{token}/join`, `PUT /api/groups/{groupId}/leader`, `POST /api/groups/{groupId}/leave`.
     - TV1 hồ sơ cá nhân (PR `#229`): `PATCH /api/users/me` (US-06, cập nhật tên hiển thị — mở khóa trọn vẹn `API-IT-08`).
     - TV3: `POST /api/scheduler/confirm` (hỗ trợ đủ `409 CONFLICT` cho `proposal_closed`, `schedule_changed`, `proposal_expired` và idempotent khi accept lặp) và `POST /api/scheduler/replan` (US-21, PR `#235`, mở khóa `TC-95` trong `API-IT-02`).
3. **Quy ước biên tuần giữa TV2 (`weekStart`) và TV5 (`from`/`to`):** `GET /api/schedule/week` (TV2) ví dụ `weekStart` là Thứ Hai 00:00 **UTC** (`2030-01-07T00:00:00.000Z`); `GET /api/statistics/weekly` (TV5) yêu cầu Thứ Hai 00:00 **giờ Việt Nam** (Chủ Nhật 17:00Z). Cần chốt thống nhất vì khung sáng sớm Thứ Hai (06:30 VN = 23:30Z Chủ Nhật) nằm khác biên.
4. **Dùng `now()` của PostgreSQL trong `TaskService.deleteTask` / `updateTask` (`tasks.service.ts`):** Hiện TV2 dùng `starts_at > now()` của PostgreSQL thay vì tham số thời gian từ Node.js (như TV3/TV4). Bộ test đã dùng tuần mẫu năm 2030 để tránh lệch với đồng hồ DB, nhưng về lâu dài TV2 nên truyền `new Date()` qua tham số SQL để dễ kiểm thử với fake timer.
5. **Kịch bản `NO_MAKEUP_SLOT` (`API-IT-03`):** Giả định bộ xếp lịch đặt khung 120 phút vào đúng khoảng trống 09:00–11:00 giờ VN (khoảng duy nhất đủ dài); nếu thuật toán thêm khoảng đệm với sự kiện cố định, cần điều chỉnh khoảng chặn.
6. **Các giả định trước đây đã được xác nhận khớp 100% với mã nguồn:** `GET /api/groups/{groupId}/cards` trả `data.cards` (`kanban.controller.ts`), `confirm` lượt cũ trả `409 CONFLICT` (`docs/api.md` TV3), `MembershipService` trả `404` khi nhóm không tồn tại và `403 FORBIDDEN` khi ngoài nhóm (`membership.service.ts`), và `taskResults[].result` dùng `full` / `overdue` / `not_enough_time` (`scheduler.service.ts`).
7. **[Đã sửa – PR `#275`, đóng `#273`] Giới hạn tần suất đăng nhập và đăng ký (PR `#270`):** Trước đây `createApp` đặt cứng giới hạn `POST /api/auth/register` 5 lần/giờ và `POST /api/auth/login` 10 lần/15 phút cho mỗi IP, nên Integration Test và `E2E-02` nhận `429`. Hiện giới hạn đọc từ các biến môi trường `AUTH_RATE_LIMIT_*` (xem `backend/README.md`); `vitest.integration.config.mts` và `e2e/playwright.config.ts` đặt mức 1000 cho bộ test. Mức mặc định không đổi, nên cần tăng `AUTH_RATE_LIMIT_REGISTER_MAX` và `AUTH_RATE_LIMIT_LOGIN_MAX` trên Staging khi demo cả nhóm dùng chung một mạng.

## 10. Xử lý sự cố

| Triệu chứng | Nguyên nhân thường gặp | Cách xử lý |
| --- | --- | --- |
| `Thiếu TEST_DATABASE_URL` | Chưa khai báo biến | Thêm vào `backend/.env` hoặc biến môi trường |
| `TEST_DATABASE_URL trỏ tới host ...` | Dùng nhầm chuỗi Supabase | Dùng PostgreSQL cục bộ (mục 4); **không** nới guard |
| `The server does not support SSL connections` | `backend/.env` có `PGSSLMODE=require` (cho Supabase) khi chạy `migrate:up` cục bộ | Truyền `PGSSLMODE=disable` cùng lệnh `migrate:up` (mục 4 bước 3) |
| `CSDL test thiếu bảng` | Chưa migrate CSDL test | Chạy bước 3 mục 4 |
| Lỗi kết nối / timeout | PostgreSQL chưa chạy, sai cổng | `docker ps`, kiểm tra cổng trong URL |
| Email `it-...` còn trong CSDL sau khi test treo | Tiến trình bị kill giữa chừng | Chạy lại `npm run test:integration` (dọn ở `global-setup`) |
| Test Supertest treo | Lỡ giả `setTimeout` hoặc lỡ chạy `reminderJob.start()` | Chỉ dùng `freezeAt` (chỉ giả `Date`); không gọi `reminderJob.start()` trong `helpers/http.ts` |
