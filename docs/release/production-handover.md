# Biên Bản Triển Khai Production, Kiểm Tra Khôi Phục và Bàn Giao Bản Ổn Định (Issue #287)

- **Người thực hiện:** Lê Huỳnh Anh Thư (Thư H.A. – triển khai & CSDL)
- **Người review hạ tầng:** Nhi · **Người nhận bàn giao (quyền dự phòng):** Hưng
- **Đầu vào:** [#286](https://github.com/NMCNPM-StudySync/StudySync/issues/286) (SHA ứng viên `5973bf8`, xem [regression-round-3.md](../testing/regression-round-3.md)); danh mục môi trường [#256](https://github.com/NMCNPM-StudySync/StudySync/issues/256); hướng dẫn [deployment.md](../deployment.md)
- **Hạn:** nộp 21/12/2026 17:00 · Done 21/12/2026 22:00 (UTC+7)

> **Quy ước điền:** mọi ô `[ĐIỀN]` phải lấy từ kết quả chạy thật kèm đường dẫn bằng chứng. Không dán bí mật (mật khẩu, JWT_SECRET, chuỗi kết nối đầy đủ) vào tài liệu này. Link staging hoặc riêng `/health` chưa đủ nghiệm thu.
> **Trạng thái biên bản:** cập nhật 21/12/2026 sau review của Nhi. Đã có bằng chứng: hạ tầng production, 4/4 migration, deploy BE/FE, `/health`, CORS; smoke **bằng script gọi API** đạt 25/25 (15:59, sau khi bổ sung 2 migration thiếu); sao lưu logic 3 lần; khôi phục cô lập đạt (16:02); quay lui thử trên môi trường cô lập đạt (16:16); dữ liệu test đã dọn. Chưa có: smoke bằng giao diện trình duyệt, xác nhận Render Auto-Deploy Off, quyền và xác nhận của Hưng, tag/release, kết luận của Nhi. Đích bàn giao đang chờ Kiên chốt giữa cụm production này và staging (xem comment của Nhi và Kiên trên PR).

## 1. Tóm tắt kết luận

| Mục | Giá trị |
| :--- | :--- |
| URL FE chính thức (HTTPS) | `https://study-sync-phi-dusky.vercel.app` |
| URL API mà FE thực gọi | `https://studysync-backend-prod.onrender.com/api` (đã đối chiếu trong bản build FE) |
| SHA nghiệm thu #286 | `5973bf8` (`5973bf872c3c4d7ff8bda9569f795d05da36287b`) |
| SHA đang deploy (theo Kiên) | `63e5498` (`63e5498f96e56ae3e4c97c8152e55769a82a329d`); diff `5973bf8...63e5498` chỉ gồm 2 tệp tài liệu kiểm thử |
| Tag phát hành | `v1.0.0` trên `63e5498` (theo Kiên): [ĐIỀN: chưa tạo] |
| Bản đóng băng cũ | `v0.3.0` → `a7b3a2f` (15/12/2026) |
| Thời điểm cutover (UTC+7) | BE Live 15:46:39, FE Ready khoảng 15:42, ngày 21/12/2026 |
| Kết luận smoke production | Đạt 25/25 bước qua API production lúc 15:59 (sau khi bổ sung migration); chưa có smoke qua giao diện trình duyệt |
| Kết luận restore | Đạt (16:02, mục 3) |
| Reviewer (Nhi) – ngày duyệt | [ĐIỀN] |

## 2. Danh mục môi trường production (theo #256)

> Trước ngày 21/12/2026 repo chỉ ghi nhận môi trường **staging** (`docs/deployment.md`). Ngày 21/12/2026 đã tạo mới bộ ba FE, BE, CSDL production riêng bằng hạ tầng miễn phí đã duyệt, không dùng chung dữ liệu hay biến cấu hình với staging.

| Thành phần | Nền tảng | Định danh (đã ẩn nhạy cảm) | Chủ sở hữu | Nơi quản lý cấu hình |
| :--- | :--- | :--- | :--- | :--- |
| Frontend | Vercel (Hobby), project `study-sync` (tách khỏi staging `studysync-frontend-zeta`) | `https://study-sync-phi-dusky.vercel.app` | Thư H.A. | Vercel Dashboard (Environment Variables: `VITE_API_URL`) |
| Backend | Render (Free), Singapore, service `studysync-backend-prod` (workspace của Thư H.A., tách khỏi staging) | `https://studysync-backend-prod.onrender.com` (service `srv-dcke…7mag`) | Thư H.A. | Render Dashboard → Environment |
| CSDL | Supabase (Free), Singapore (`ap-southeast-1`), project `studysync-prod` riêng, không dùng chung với staging | project-ref `iywu…obrr` (đã ẩn một phần); kết nối qua Transaction Pooler (6543) cho app và Session Pooler (5432) cho migration | Thư H.A. | Supabase Dashboard; chuỗi kết nối lưu ở biến môi trường Render, không đưa vào repo |

- Production tách khỏi dữ liệu staging: CSDL, JWT_SECRET, service Render và project Vercel đều là tài nguyên mới. Biến `DEMO_DATABASE_URL`, `DEMO_USER_PASSWORD` (dành cho seed/reset demo cục bộ) **không** cấu hình trên production.
- Data API (PostgREST) của Supabase đã **tắt** lúc ~15:14 (thông báo "Data API disabled"), vì backend kết nối thẳng PostgreSQL và các bảng chưa bật RLS.
- Trạng thái migration hiện tại: `1796657286295_add-user-profile-and-token-version` (mới nhất, đủ 4/4 migration của commit `63e5498`), ghi trong bảng `pgmigrations`. Lưu ý: ban đầu production chỉ chạy 2 migration (thiếu `notifications` và cột hồ sơ/`token_version`), được phát hiện qua smoke test (xem mục 4 và 6).
- Xác minh quyền trước cutover: Thư H.A. là chủ tài khoản Supabase, Render, Vercel của production. Quyền dự phòng cho Hưng: [ĐIỀN: chưa mời / đã mời ngày ...].

## 3. Phiên bản đang phục vụ và sao lưu trước thay đổi

| Hạng mục | Kết quả |
| :--- | :--- |
| Phiên bản FE/BE đang phục vụ trước cutover | [ĐIỀN] |
| Phiên bản schema trước cutover | [ĐIỀN] |
| Thời điểm sao lưu (UTC+7) | 21/12/2026 15:52:02–15:52:05 (lần 1, CSDL trống, chỉ có `pgmigrations` 2 dòng). Sau đó: 15:59:17–15:59:19 (lần 2, có dữ liệu smoke: 3 users, 2 groups, 1 task...; 4 migration) và 16:08:28–16:08:29 (lần 3, bản bàn giao sau dọn dẹp, DB trống + `pgmigrations` 4 dòng) |
| Ghi chú dashboard Supabase (22:45, 21/12/2026) | Trang tổng quan `studysync-prod` hiển thị Status Healthy, Singapore, Nano, 7/60 kết nối. Hai ô "Last backup: No backups" và "Last migration: No migrations" đúng với thiết kế: gói Free không có sao lưu tự động (vì vậy dùng sao lưu logic ở đây), và dự án dùng `node-pg-migrate` với bảng `pgmigrations` (4 dòng) thay cho bảng theo dõi migration của Supabase CLI |
| Lệnh sao lưu / khôi phục | [backup-restore-runbook.md](./backup-restore-runbook.md) (script ở `docs/release/ops/`) |
| Nơi lưu bản sao lưu (hạn chế quyền) | Thư mục cục bộ ngoài repo trên máy Thư H.A. (`StudySync-backups/prod-20261221-1552`, `prod-20261221-1559`, `prod-final-20261221-1608`, `prod-final-20261221-1531`). Bản dành cho Hưng (sau khi dọn dữ liệu thử, các bảng rỗng, 4 migration) có `manifest.json` và `pgmigrations.ndjson` trên Google Drive, thư mục chia sẻ riêng cho Hưng, không công khai: https://drive.google.com/drive/folders/1x9XhMjbEF6mJEc3HpIUbfQx9US3qi1jL (tải lên 21/12/2026 22:59). Mỗi bản có `manifest.json` (số bản ghi, SHA-256 từng bảng, danh sách migration). Hình thức: sao lưu logic NDJSON qua giao dịch chỉ đọc; gói Supabase Free không có backup tải về và máy chưa có `pg_dump` |
| Người có thể phục hồi | [ĐIỀN] |

## 4. Kiểm tra khôi phục vào CSDL cô lập

| Bước | Kết quả | Thời gian | Bằng chứng |
| :--- | :--- | :--- | :--- |
| Khôi phục vào CSDL cô lập | Đạt | 16:02:19–16:02:23 | PostgreSQL cục bộ cô lập (cổng 54329, DB mới `studysync_restore2`): chạy migration của repo rồi nạp NDJSON bản 15:59 |
| Phiên bản schema sau restore khớp bản gốc | Đạt: `1796657286295_add-user-profile-and-token-version` | | |
| Đối chiếu số bản ghi (các bảng chính) | Đạt: 15/15 bảng khớp manifest (users 3, groups 2, group_members 4, tasks 1, kanban_cards 2, meeting_proposals 2, ...) | | |
| Một lần đọc/ghi bằng app trên bản khôi phục | Đạt: backend `63e5498` chạy cục bộ trên bản khôi phục, đăng nhập tài khoản khôi phục (đọc, mật khẩu băm khớp) và bộ smoke 25/25 (ghi) | 16:08:06–16:08:07 | Log cục bộ có cảnh báo mã hóa WIN1252 của PostgreSQL nhúng (chỉ ở môi trường thử, không phải production) |

## 5. Triển khai

Thứ tự: migration đã review → BE → FE.

| Bước | SHA/phiên bản | Thời điểm | Kết quả |
| :--- | :--- | :--- | :--- |
| Migration (`npm run migrate:up`, chiều thuận, chạy từ máy cá nhân qua `DIRECT_URL`) | Đợt 1: `1794574466995_init-tv1-tables`, `1795016290231_create-remaining-tables`; đợt 2 (bổ sung): `1796486731791_create-notifications-table`, `1796657286295_add-user-profile-and-token-version` | ~15:11; đợt 2: 15:58:47–15:58:53 | `Migrations complete!`; Table Editor thấy đủ bảng (`groups`, `kanban_cards`, `meeting_*`, `tasks`, `pgmigrations`, ...) |
| Deploy BE | `63e5498` | Lần 1: 15:24:04 (**lỗi**: `JWT_SECRET` ngắn hơn 32 ký tự, app dừng khi khởi động). Lần 2: 15:33 (Manual Deploy, Live). Lần 3: 15:45:56 (cập nhật `CORS_ORIGIN`, Live 15:46:39) | Live; `/health` 200 `database: connected` (15:47, 0,34 giây) |
| Deploy FE | `63e5498` (nhánh `main`, Root Directory `frontend`, preset Vite) | ~15:42 | "Deployed to Production" sau ~1 phút; bản build trỏ đúng `https://studysync-backend-prod.onrender.com/api` |

Đối chiếu sau triển khai:

- [x] SHA từng deploy (`63e5498`) hiển thị trên Render. SHA nghiệm thu `5973bf8`, SHA deploy `63e5498` (Kiên chốt trên PR; diff chỉ gồm `docs/testing/integration-tests.md` và `docs/testing/regression-round-3.md`). Render: dashboard 22:35 ngày 21/12/2026 hiển thị `63e5498` ở trạng thái Live (ảnh chụp màn hình). Vercel: dashboard 22:40 ngày 21/12/2026, project `study-sync` → Deployments: một deploy **Production** duy nhất, commit `63e5498`, nhánh `main`, trạng thái Ready, tạo khoảng 15:40 (ảnh chụp màn hình); các deploy còn lại đều là Preview của nhánh `docs/287-bien-ban-production`, không phải production. FE và BE cùng chạy `63e5498`
- [x] CORS origin khớp đúng 1 origin FE chính thức: preflight từ `https://study-sync-phi-dusky.vercel.app` được phép; origin lạ không nhận header allow-origin (kiểm bằng `curl` 21/12/2026 ~15:47)
- [x] BE kết nối DB production (`/health` báo `database: connected`, 15:47)
- [x] HTTPS hợp lệ cho FE và API (cả hai URL dùng HTTPS)
- [x] Link con `/calendar` trả 200 khi mở trực tiếp (kiểm bằng `curl`); [ĐIỀN: refresh các link khác từ trình duyệt mới]
- [x] Production dùng cấu hình riêng (CSDL, `JWT_SECRET`, `CORS_ORIGIN`, `VITE_API_URL` đều của production)
- [ ] Log và thư mục bàn giao không chứa bí mật: [ĐIỀN: xác nhận sau khi rà soát]. Ghi chú: mật khẩu CSDL production đã xuất hiện trong một cuộc trao đổi nội bộ khi cấu hình; đã đổi mật khẩu và `JWT_SECRET` ngày 21/12/2026 (xem mục 7)

## 6. Smoke test production

Lượt smoke đã có: chạy bằng **script gọi API production** (không phải cửa sổ trình duyệt), 15:58:59–15:59:06, nhóm giả riêng. Lượt smoke bằng giao diện trình duyệt thực hiện 21/12/2026 22:02–22:19 (tài khoản `smoke.ui.2112a@` và `smoke.ui.2112b@`, nhóm `TEST-UI-2112`), kết quả theo bảng dưới; các bước chưa có bằng chứng được ghi rõ. Người thực hiện: Thư H.A.

> **Ghi chú đối chiếu (21/12/2026 15:52):** lần smoke test đầu được báo là đạt, nhưng đối chiếu CSDL production ngay sau đó thấy **mọi bảng nghiệp vụ trống** (`users` = 0). Một lượt đăng ký thử qua API production sau đó ghi được vào đúng CSDL này (HTTP 201), nên backend không có lỗi ghi dữ liệu. Kết luận: lần chạy đầu không tác động vào production (nhiều khả năng đã chạy trên URL staging hoặc cửa sổ trình duyệt khác), vì vậy **không dùng làm bằng chứng nghiệm thu**. Đã chạy lại bằng script gọi API production (không qua trình duyệt) và đối chiếu dữ liệu trong CSDL (bản sao lưu 15:59).
>
> **Lỗi phát hiện khi smoke (15:55):** `POST /api/tasks` trả HTTP 500 do production thiếu 2 migration so với `63e5498`. Đã chạy `migrate:up` (chiều thuận) bổ sung lúc 15:58:47–15:58:53; chạy lại smoke lúc 15:58:59–15:59:06 đạt **25/25** bước (đăng nhập A/B và giữ phiên, 401 khi thiếu token, khung lịch, nhóm + liên kết mời, việc + auto-plan + xác nhận, tìm giờ họp + RSVP hai phiên, Kanban đồng bộ hai phiên, thống kê). Độ trễ: đăng ký/đăng nhập 0,66–0,85 s, các API còn lại ~0,1–0,35 s. Lưu ý: smoke bằng API thay cho thao tác giao diện; người dùng cần tự bấm lại các luồng chính trên trình duyệt nếu Nhi yêu cầu. Có một tài khoản dò do kiểm tra này tạo (`kiemtra.ghi.db@example.com`), phải dọn khi kết thúc.

| # | Phân hệ | Kịch bản | Thời điểm | Kết quả | Bằng chứng |
| :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | Đăng nhập | Đăng ký/đăng nhập, tải lại vẫn giữ phiên | 22:04 | Đạt (giao diện): đăng ký xong, tải lại trang vẫn đăng nhập, vào được `/calendar`; API 25/25 lúc 15:59 | Ảnh 22:04 |
| 2 | Lịch cá nhân | Tạo/sửa/xóa khung, tải lại đối chiếu | 22:06 | Đạt (giao diện): tạo việc "Học HDH" (hạn 17:00 22/12), hiện trên lịch tuần sau khi tải lại. Chưa thử sửa/xóa trên giao diện | Ảnh 22:06 |
| 3 | Đề xuất / xác nhận | Một lượt đề xuất và xác nhận | 22:11–22:13 | Đạt (giao diện): đề xuất Thứ Ba 07:00–09:00 (120 phút), xác nhận → "Đã xếp 1", khung xuất hiện trên Lịch ngày 22/12 07:00–09:00 | Ảnh 22:11, 22:12, 22:13 |
| 4 | Họp / RSVP | Hai phiên, RSVP và đối chiếu giữa hai phía | 22:23–22:25 | Đạt (giao diện, hai trình duyệt): A (Test T, trưởng nhóm) gửi lời mời "Họp chốt đồ án" 08:00–09:00 24/12; B (test 2) thấy lời mời "Chờ phản hồi", bấm Xác nhận tham gia lúc 22:25; màn hình chi tiết buổi họp báo "Đủ người, 2/2 đã xác nhận", B ghi nhận 22:25 21/12/2026. Ảnh chi tiết cuối được cắt, không thấy rõ là phiên của A hay B | Ảnh 22:23, 22:25 (4 ảnh) |
| 5 | Kanban | Tạo thẻ, chuyển cột, tải lại | 22:19–22:21 | Đạt (giao diện): thẻ "Hop chốt đề tài" ở cột Đang làm; sau khi tải lại (F5, 22:21) thẻ vẫn ở cột Đang làm | Ảnh 22:19, 22:21 |
| 6 | Thống kê | Số giờ tuần khớp dữ liệu | 22:19 | Đạt (giao diện): thực tế 0 giờ (chưa có buổi học hoàn thành), cột "Dự kiến" 120 phút ở T3 22/12 khớp khung vừa xếp | Ảnh 22:19 |

| Chỉ số quan sát | Kết quả |
| :--- | :--- |
| Cold start BE | Đo 21/12/2026 16:27:24 sau ≥15 phút không có request (request cuối 16:08): `/health` trả 200 sau **13,9 giây**; lần gọi kế tiếp 0,85 giây. Tài liệu staging ghi 30–50 giây |
| Lỗi API / console | Lỗi 500 `POST /api/tasks` ở lần chạy 15:55 (thiếu migration, đã xử lý); lần chạy 15:59 không lỗi. Console trình duyệt (22:02–22:25): không có lỗi ứng dụng; bảng Issues có 3–7 mục mức thông tin. Một dòng lỗi đỏ `Uncaught SyntaxError: Unexpected identifier 'issues'` lúc 22:21 do người thực hiện gõ nhầm chữ vào ô lệnh Console, không phải lỗi của ứng dụng |
| Log dịch vụ trong cửa sổ quan sát | [ĐIỀN] |
| Dọn dữ liệu kiểm thử đã tạo (liệt kê đúng những gì đã tạo) | Lượt giao diện 22:02–22:19 tạo thêm 2 tài khoản (`smoke.ui.2112a/b@example.com`) và nhóm `TEST-UI-2112` cùng việc, thẻ, đề xuất: Đã dọn lúc khoảng 22:31 (21/12/2026) bằng script có chốt an toàn (dừng nếu có tài khoản ngoài danh sách; tài khoản `thu.thu@example.com` là tài khoản thử "test 2" do Thư H.A. xác nhận), xóa toàn bộ dữ liệu nghiệp vụ, giữ `pgmigrations`; sau dọn 0 dòng nghiệp vụ, `pgmigrations` 4 dòng; sao lưu bản bàn giao mới `StudySync-backups/prod-final-20261221-1531` (tên thư mục theo giờ UTC, tương ứng 22:31 UTC+7). Lượt API: đã dọn 16:08: 3 tài khoản (`kiemtra.ghi.db@`, `testa.bangiao@`, `testb.bangiao@` `example.com`), 2 nhóm (gồm `TEST-BANGIAO-2112`) và toàn bộ dữ liệu liên quan; DB trước khi dọn chỉ chứa dữ liệu test (đã xác nhận danh sách email). Sau dọn: 0 dòng nghiệp vụ, `pgmigrations` 4 dòng |

## 7. Điều kiện dừng phát hành và quay lui

**Điều kiện dừng phát hành** (bất kỳ điều kiện nào xảy ra thì dừng bàn giao):

- Smoke ở mục 6 có bước không đạt ở phân hệ Must.
- `/health` không trả `database: connected` hoặc API trả 5xx lặp lại trong cửa sổ quan sát.
- SHA FE/BE đang chạy không khớp SHA phát hành.
- Restore ở mục 4 không đạt hoặc số bản ghi lệch.
- Phát hiện bí mật trong log hoặc thư mục bàn giao.

**Quay về bản tương thích:**

1. FE: trên Vercel, project `study-sync` → Deployments → chọn bản Production trước đó → Promote/Instant Rollback. Hiện production mới có một bản FE (SHA `63e5498`), nên chưa có bản cũ hơn để quay về; nếu cần, redeploy lại đúng SHA đã nghiệm thu. Chưa thử trên nền tảng thật (tránh làm hỏng production).
2. BE: trên Render, service `studysync-backend-prod` → Events/Deploys → bản Live trước đó → Rollback (hoặc Manual Deploy đúng SHA đã nghiệm thu). Chưa thử trên nền tảng thật vì lý do trên.
3. Migration (chỉ đi chiều thuận trên CSDL dùng chung, `migrate:down` bị chặn bởi `safe-migrate.mjs`):
   - Chưa có dữ liệu mới ghi vào cấu trúc mới: chỉ dùng được khi thật sự cần, và phải làm từ máy có quyền, sau khi sao lưu: `migrate:down` bị chặn trên host cloud, nên cách an toàn là khôi phục từ bản sao lưu (dòng dưới). `migrate:down` chỉ dùng để thử trên PostgreSQL localhost.
   - Đã có dữ liệu mới: khôi phục từ bản sao lưu mục 3 vào CSDL mới (chạy migration của repo đến đúng phiên bản cũ, nạp NDJSON, trỏ `DATABASE_URL` của BE sang CSDL đó) hoặc viết migration sửa theo chiều thuận. Dữ liệu ghi sau thời điểm sao lưu sẽ mất; phải chốt với Nhi/Kiên trước.
4. Thử quy trình quay lui trên môi trường cô lập (PostgreSQL cục bộ cổng 54329, DB `rb_test`/`rb_restore`, 21/12/2026 16:12–16:16): **Đạt**.
   - Dựng trạng thái trước cutover (3 migration, 1 user), sao lưu logic, cutover `migrate:up` (4 migration), ghi dữ liệu mới (user có `token_version`/`phone`, 1 notification).
   - Chặn: `migrate:down` với host không phải localhost bị `safe-migrate.mjs` từ chối (kiểm bằng host giả, không kết nối).
   - Quay lui cách 1 (`migrate:down` trên localhost, 16:16:10): schema về `1796486731791`, cột `token_version`/`phone` biến mất, 2 user vẫn còn.
   - Quay lui cách 2 (khôi phục từ bản sao lưu trước cutover vào DB mới, 16:16:12–16:16:22): schema `1796486731791`, số bản ghi khớp manifest (users 1/1), `ok = true`.
   - Đường dẫn bằng chứng: kết quả lệnh chạy trong phiên làm việc, bản sao lưu thử `StudySync-backups` không áp dụng (dữ liệu thử xóa sau khi chạy). Người quyết định quay lui trên production: Thư H.A. cùng Kiên/Nhi.

**Rủi ro đã biết:**

- Vercel (Git integration) tự deploy lại FE production mỗi khi `main` có thay đổi trong `frontend/`. Để bản bàn giao đứng yên tại SHA đã nghiệm thu, cần ngắt kết nối Git của project `study-sync` hoặc đặt Ignored Build Step: [ĐIỀN: đã xử lý / chưa].
- Vercel: lúc 16:25 (21/12/2026) Thư H.A. đã ngắt kết nối GitHub ở cấp team, nhưng đối chiếu của Nhi cho thấy project vẫn còn gắn repo (bot Vercel cập nhật preview lúc 16:31). Lúc 22:37–22:38, Thư H.A. vào project `study-sync` → Settings → Git, bấm Remove Connection; trang sau đó hiển thị chưa kết nối repo nào (ảnh chụp màn hình). Từ thời điểm này push lên `main` không tự deploy FE production; bản FE đang chạy không bị gỡ. Muốn deploy lại phải làm thủ công trên Vercel.
- Render: đã xác nhận trên dashboard lúc 22:35 (21/12/2026): service `studysync-backend-prod` → Settings → Deploy → **Auto-Deploy = Off**. Cùng trang cho thấy repo `NMCNPM-StudySync/StudySync`, nhánh `main`, commit `63e5498`, trạng thái Live (ảnh chụp màn hình).
- Lần deploy BE đầu tiên lỗi do `JWT_SECRET` < 32 ký tự (ứng dụng chủ động từ chối khởi động, không có dữ liệu bị ảnh hưởng). Đã sửa bằng chuỗi 32 ký tự.
- Mật khẩu CSDL production và `JWT_SECRET` từng hiển thị ngoài kênh quản lý quyền khi cấu hình. **Đã xử lý ngày 21/12/2026 (khoảng 21:50–21:58):** Thư H.A. đặt lại mật khẩu CSDL trên Supabase, cập nhật `DATABASE_URL` và `JWT_SECRET` mới trên Render. `/health` lúc 21:58 trả 200 `status: ok`, `database: connected`. Mật khẩu mới không ghi vào tài liệu hay repo. Đăng nhập lại qua giao diện: [ĐIỀN: kết quả smoke giao diện].

**Nếu smoke production lỗi:** dừng bàn giao → khôi phục dịch vụ nếu cần → sửa qua bug → nghiệm thu lại SHA → smoke lại. Issue #287 giữ mở.

## 8. Gói bàn giao (một điểm vào)

| Hạng mục | Liên kết |
| :--- | :--- |
| URL người dùng | FE `https://study-sync-phi-dusky.vercel.app`; API `https://studysync-backend-prod.onrender.com/api` |
| Hướng dẫn sử dụng (#288) | [user-guide.md](../user-guide.md), [local-run-guide.md](../local-run-guide.md) (PR #303 đã merge) |
| Release ổn định (trỏ đúng SHA) | [ĐIỀN] |
| Ghi chú thay đổi từ v0.3 | [release-notes.md](./release-notes.md) |
| CI / E2E / UAT | [regression-round-3.md](../testing/regression-round-3.md) |
| Sơ đồ FE–API–DB | [deployment.md](../deployment.md), [architecture.md](../architecture.md) |
| Vận hành, theo dõi health/log | Health: `https://studysync-backend-prod.onrender.com/health` (kỳ vọng 200, `database: connected`). Log BE: Render → service `studysync-backend-prod` → Logs; log FE: Vercel → project `study-sync` → Deployments/Logs; CSDL: Supabase `studysync-prod` |
| Backup / restore | Mục 3, 4 của biên bản này |
| Người liên hệ & quyền dự phòng | Thư H.A. (chủ production, DevOps). Quyền dự phòng cho Hưng: Supabase đã mời Hưng vào tổ chức chứa `studysync-prod` bằng email cá nhân của Hưng (không ghi vào tài liệu) lúc 22:48 ngày 21/12/2026, vai trò Developer, trạng thái Invited chờ Hưng chấp nhận (ảnh chụp màn hình); Vercel: không mời được (22:54–22:55, 21/12/2026): tài khoản Hobby bắt buộc bắt đầu Pro Trial kèm nhập thẻ để mời thành viên; nhóm không nhập thẻ, nên Hưng xem deploy/log Vercel qua chia sẻ màn hình hoặc cần phương án khác do Kiên chốt (ảnh chụp màn hình). Render: gói Free cũng không mời được thành viên (hiện "Upgrade to add team members", cần gói Pro; nhóm không nâng cấp, 21/12/2026 22:56), nên Hưng xem Render qua chia sẻ màn hình hoặc phương án khác do Kiên chốt (ảnh chụp màn hình). |

- Bản đóng băng v0.3 giữ ở tag `v0.3.0`, không di chuyển.
- Bí mật chỉ cấp qua kênh quản lý quyền của dịch vụ, không đưa vào repo.

**Hưng xác nhận nhận bàn giao** (mở từ tài khoản của mình):

- [ ] Đọc được tài liệu bàn giao
- [ ] Tìm được deploy và log của FE/BE
- [ ] Biết vị trí bản sao lưu và cách làm mới backup trước buổi bảo vệ
- Ngày xác nhận: [ĐIỀN]

## 9. Xác nhận của reviewer

| Người | Kết luận | Link bằng chứng | Ngày duyệt |
| :--- | :--- | :--- | :--- |
| Nhi | [ĐIỀN] | [ĐIỀN] | [ĐIỀN] |
| Hưng (nhận bàn giao) | [ĐIỀN] | [ĐIỀN] | [ĐIỀN] |
