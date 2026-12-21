# Biên Bản Triển Khai Production, Kiểm Tra Khôi Phục và Bàn Giao Bản Ổn Định (Issue #287)

- **Người thực hiện:** Lê Huỳnh Anh Thư (Thư H.A. – triển khai & CSDL)
- **Người review hạ tầng:** Nhi · **Người nhận bàn giao (quyền dự phòng):** Hưng
- **Đầu vào:** [#286](https://github.com/NMCNPM-StudySync/StudySync/issues/286) (SHA ứng viên `5973bf8`, xem [regression-round-3.md](../testing/regression-round-3.md)); danh mục môi trường [#256](https://github.com/NMCNPM-StudySync/StudySync/issues/256); hướng dẫn [deployment.md](../deployment.md)
- **Hạn:** nộp 21/12/2026 17:00 · Done 21/12/2026 22:00 (UTC+7)

> **Quy ước điền:** mọi ô `[ĐIỀN]` phải lấy từ kết quả chạy thật kèm đường dẫn bằng chứng. Không dán bí mật (mật khẩu, JWT_SECRET, chuỗi kết nối đầy đủ) vào tài liệu này. Link staging hoặc riêng `/health` chưa đủ nghiệm thu.
> **Trạng thái biên bản:** ĐANG THỰC HIỆN (cập nhật 21/12/2026). Đã có: hạ tầng production, migration, deploy BE/FE, kiểm tra `/health` và CORS, một bản sao lưu logic lúc 15:52 (CSDL còn trống). Chưa có: **smoke test sáu phân hệ trên production** (lần chạy đầu không để lại dữ liệu trong CSDL production nên không được ghi nhận, xem mục 6), khôi phục cô lập có dữ liệu, thử quay lui, release, xác nhận của Nhi và Hưng.

## 1. Tóm tắt kết luận

| Mục | Giá trị |
| :--- | :--- |
| URL FE chính thức (HTTPS) | `https://study-sync-phi-dusky.vercel.app` |
| URL API mà FE thực gọi | `https://studysync-backend-prod.onrender.com/api` (đã đối chiếu trong bản build FE) |
| SHA / tag phát hành | [ĐIỀN] (ứng viên từ #286: `5973bf8`; `main` hiện ở `63e5498`, chỉ thêm tài liệu) |
| Bản đóng băng cũ | `v0.3.0` → `a7b3a2f` (15/12/2026) |
| Thời điểm cutover (UTC+7) | BE Live 15:46:39, FE Ready khoảng 15:42, ngày 21/12/2026 |
| Kết luận smoke production | CHƯA CÓ: cần chạy lại trên URL production (xem mục 6) |
| Kết luận restore | [ĐIỀN: Đạt / Không đạt] |
| Reviewer (Nhi) – ngày duyệt | [ĐIỀN] |

## 2. Danh mục môi trường production (theo #256)

> Trước ngày 21/12/2026 repo chỉ ghi nhận môi trường **staging** (`docs/deployment.md`). Ngày 21/12/2026 đã tạo mới bộ ba FE, BE, CSDL production riêng bằng hạ tầng miễn phí đã duyệt, không dùng chung dữ liệu hay biến cấu hình với staging.

| Thành phần | Nền tảng | Định danh (đã ẩn nhạy cảm) | Chủ sở hữu | Nơi quản lý cấu hình |
| :--- | :--- | :--- | :--- | :--- |
| Frontend | Vercel (Hobby), project `studysync-frontend-prod` (tách khỏi staging `studysync-frontend-zeta`) | `https://study-sync-phi-dusky.vercel.app` | Thư H.A. | Vercel Dashboard (Environment Variables: `VITE_API_URL`) |
| Backend | Render (Free), Singapore, service `studysync-backend-prod` (workspace của Thư H.A., tách khỏi staging) | `https://studysync-backend-prod.onrender.com` (service `srv-dcke…7mag`) | Thư H.A. | Render Dashboard → Environment |
| CSDL | Supabase (Free), Singapore (`ap-southeast-1`), project `studysync-prod` riêng, không dùng chung với staging | project-ref `iywu…obrr` (đã ẩn một phần); kết nối qua Transaction Pooler (6543) cho app và Session Pooler (5432) cho migration | Thư H.A. | Supabase Dashboard; chuỗi kết nối lưu ở biến môi trường Render, không đưa vào repo |

- Production tách khỏi dữ liệu staging: CSDL, JWT_SECRET, service Render và project Vercel đều là tài nguyên mới. Biến `DEMO_DATABASE_URL`, `DEMO_USER_PASSWORD` (dành cho seed/reset demo cục bộ) **không** cấu hình trên production.
- Data API (PostgREST) của Supabase đã **tắt** lúc ~15:14 (thông báo "Data API disabled"), vì backend kết nối thẳng PostgreSQL và các bảng chưa bật RLS.
- Trạng thái migration hiện tại: `1795016290231_create-remaining-tables` (mới nhất), đã ghi trong bảng `pgmigrations`.
- Xác minh quyền trước cutover: Thư H.A. là chủ tài khoản Supabase, Render, Vercel của production. Quyền dự phòng cho Hưng: [ĐIỀN: chưa mời / đã mời ngày ...].

## 3. Phiên bản đang phục vụ và sao lưu trước thay đổi

| Hạng mục | Kết quả |
| :--- | :--- |
| Phiên bản FE/BE đang phục vụ trước cutover | [ĐIỀN] |
| Phiên bản schema trước cutover | [ĐIỀN] |
| Thời điểm sao lưu (UTC+7) | 21/12/2026 15:52:02–15:52:05 (lần 1, CSDL trống, chỉ có `pgmigrations` 2 dòng). Cần sao lưu lại sau khi smoke test có dữ liệu thật |
| Nơi lưu bản sao lưu (hạn chế quyền) | Thư mục cục bộ ngoài repo trên máy Thư H.A. (`StudySync-backups/prod-20261221-1552`), kèm `manifest.json` (số bản ghi, SHA-256 từng bảng, danh sách migration). Hình thức: sao lưu logic NDJSON qua giao dịch chỉ đọc; gói Supabase Free không có backup tải về và máy chưa có `pg_dump` |
| Người có thể phục hồi | [ĐIỀN] |

## 4. Kiểm tra khôi phục vào CSDL cô lập

| Bước | Kết quả | Thời gian | Bằng chứng |
| :--- | :--- | :--- | :--- |
| Khôi phục vào CSDL cô lập | [ĐIỀN] | [ĐIỀN] | [ĐIỀN] |
| Phiên bản schema sau restore khớp bản gốc | [ĐIỀN] | | |
| Đối chiếu số bản ghi (các bảng chính) | [ĐIỀN] | | |
| Một lần đọc/ghi bằng app trên bản khôi phục | [ĐIỀN] | | |

## 5. Triển khai

Thứ tự: migration đã review → BE → FE.

| Bước | SHA/phiên bản | Thời điểm | Kết quả |
| :--- | :--- | :--- | :--- |
| Migration (`npm run migrate:up`, chiều thuận, chạy từ máy cá nhân qua `DIRECT_URL`) | `1794574466995_init-tv1-tables`, `1795016290231_create-remaining-tables` | ~15:11 | `Migrations complete!`; Table Editor thấy đủ bảng (`groups`, `kanban_cards`, `meeting_*`, `tasks`, `pgmigrations`, ...) |
| Deploy BE | `63e5498` | Lần 1: 15:24:04 (**lỗi**: `JWT_SECRET` ngắn hơn 32 ký tự, app dừng khi khởi động). Lần 2: 15:33 (Manual Deploy, Live). Lần 3: 15:45:56 (cập nhật `CORS_ORIGIN`, Live 15:46:39) | Live; `/health` 200 `database: connected` (15:47, 0,34 giây) |
| Deploy FE | `63e5498` (nhánh `main`, Root Directory `frontend`, preset Vite) | ~15:42 | "Deployed to Production" sau ~1 phút; bản build trỏ đúng `https://studysync-backend-prod.onrender.com/api` |

Đối chiếu sau triển khai:

- [x] SHA từng deploy (`63e5498`) hiển thị trên Render. SHA phát hành cuối cùng do #286 chốt: [ĐIỀN: xác nhận `5973bf8` hay `63e5498`; `63e5498` chỉ thêm tài liệu lên trên `5973bf8`]
- [x] CORS origin khớp đúng 1 origin FE chính thức: preflight từ `https://study-sync-phi-dusky.vercel.app` được phép; origin lạ không nhận header allow-origin (kiểm bằng `curl` 21/12/2026 ~15:47)
- [x] BE kết nối DB production (`/health` báo `database: connected`, 15:47)
- [x] HTTPS hợp lệ cho FE và API (cả hai URL dùng HTTPS)
- [x] Link con `/calendar` trả 200 khi mở trực tiếp (kiểm bằng `curl`); [ĐIỀN: refresh các link khác từ trình duyệt mới]
- [x] Production dùng cấu hình riêng (CSDL, `JWT_SECRET`, `CORS_ORIGIN`, `VITE_API_URL` đều của production)
- [ ] Log và thư mục bàn giao không chứa bí mật: [ĐIỀN: xác nhận sau khi rà soát]. Ghi chú: mật khẩu CSDL production đã xuất hiện trong một cuộc trao đổi nội bộ khi cấu hình; khuyến nghị đổi mật khẩu và `JWT_SECRET` sau buổi bảo vệ (xem mục 7)

## 6. Smoke test production

Thực hiện từ `https://study-sync-phi-dusky.vercel.app` bằng cửa sổ ẩn danh và nhóm giả riêng. Cửa sổ quan sát: [ĐIỀN giờ bắt đầu – kết thúc]. Người thực hiện: Thư H.A.

> **Ghi chú đối chiếu (21/12/2026 15:52):** lần smoke test đầu được báo là đạt, nhưng đối chiếu CSDL production ngay sau đó thấy **mọi bảng nghiệp vụ trống** (`users` = 0). Một lượt đăng ký thử qua API production sau đó ghi được vào đúng CSDL này (HTTP 201), nên backend không có lỗi ghi dữ liệu. Kết luận: lần chạy đầu không tác động vào production (nhiều khả năng đã chạy trên URL staging hoặc cửa sổ trình duyệt khác), vì vậy **không dùng làm bằng chứng nghiệm thu**. Cần chạy lại và đối chiếu dữ liệu trong CSDL. Có một tài khoản dò do kiểm tra này tạo (`kiemtra.ghi.db@example.com`), phải dọn khi kết thúc.

| # | Phân hệ | Kịch bản | Thời điểm | Kết quả | Bằng chứng |
| :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | Đăng nhập | Đăng ký/đăng nhập, tải lại vẫn giữ phiên | [ĐIỀN] | [ĐIỀN: chạy lại] | [ĐIỀN] |
| 2 | Lịch cá nhân | Tạo/sửa/xóa khung, tải lại đối chiếu | [ĐIỀN] | [ĐIỀN: chạy lại] | [ĐIỀN] |
| 3 | Đề xuất / xác nhận | Một lượt đề xuất và xác nhận | [ĐIỀN] | [ĐIỀN: chạy lại] | [ĐIỀN] |
| 4 | Họp / RSVP | Hai phiên, RSVP và đối chiếu giữa hai phía | [ĐIỀN] | [ĐIỀN: chạy lại] | [ĐIỀN] |
| 5 | Kanban | Tạo thẻ, chuyển cột, tải lại | [ĐIỀN] | [ĐIỀN: chạy lại] | [ĐIỀN] |
| 6 | Thống kê | Số giờ tuần khớp dữ liệu | [ĐIỀN] | [ĐIỀN: chạy lại] | [ĐIỀN] |

| Chỉ số quan sát | Kết quả |
| :--- | :--- |
| Cold start BE | [ĐIỀN: đo khi BE đã ngủ ≥15 phút; tài liệu staging ghi 30–50 giây] |
| Lỗi API / console | [ĐIỀN] |
| Log dịch vụ trong cửa sổ quan sát | [ĐIỀN] |
| Dọn dữ liệu kiểm thử đã tạo (liệt kê đúng những gì đã tạo) | [ĐIỀN: chưa dọn; xem danh sách tài khoản/nhóm `TEST-BANGIAO-2112`] |

## 7. Điều kiện dừng phát hành và quay lui

**Điều kiện dừng phát hành** (bất kỳ điều kiện nào xảy ra thì dừng bàn giao):

- Smoke ở mục 6 có bước không đạt ở phân hệ Must.
- `/health` không trả `database: connected` hoặc API trả 5xx lặp lại trong cửa sổ quan sát.
- SHA FE/BE đang chạy không khớp SHA phát hành.
- Restore ở mục 4 không đạt hoặc số bản ghi lệch.
- Phát hiện bí mật trong log hoặc thư mục bàn giao.

**Quay về bản tương thích:**

1. FE: redeploy bản trước đó ([ĐIỀN: bản/SHA] qua [ĐIỀN: cách làm trên nền tảng]).
2. BE: redeploy bản trước đó ([ĐIỀN]).
3. Migration (chỉ đi chiều thuận trên CSDL dùng chung, `migrate:down` bị chặn bởi `safe-migrate.mjs`):
   - Chưa có dữ liệu mới ghi vào cấu trúc mới: [ĐIỀN: cách xử lý].
   - Đã có dữ liệu mới: khôi phục từ bản sao lưu mục 3 hoặc viết migration sửa theo chiều thuận: [ĐIỀN].
4. Thử quy trình quay lui trên môi trường cô lập: kết quả [ĐIỀN], đường dẫn [ĐIỀN], người quyết định [ĐIỀN].

**Rủi ro đã biết:**

- Vercel (Git integration) tự deploy lại FE production mỗi khi `main` có thay đổi trong `frontend/`. Để bản bàn giao đứng yên tại SHA đã nghiệm thu, cần ngắt kết nối Git của project `studysync-frontend-prod` hoặc đặt Ignored Build Step: [ĐIỀN: đã xử lý / chưa].
- Render: [ĐIỀN: xác nhận Auto-Deploy đã đặt Off].
- Lần deploy BE đầu tiên lỗi do `JWT_SECRET` < 32 ký tự (ứng dụng chủ động từ chối khởi động, không có dữ liệu bị ảnh hưởng). Đã sửa bằng chuỗi 32 ký tự.
- Mật khẩu CSDL production và `JWT_SECRET` từng hiển thị ngoài kênh quản lý quyền khi cấu hình. Việc cần làm sau buổi bảo vệ: reset mật khẩu CSDL, cập nhật `DATABASE_URL` và `DIRECT_URL` trên Render, tạo `JWT_SECRET` mới (người dùng phải đăng nhập lại).

**Nếu smoke production lỗi:** dừng bàn giao → khôi phục dịch vụ nếu cần → sửa qua bug → nghiệm thu lại SHA → smoke lại. Issue #287 giữ mở.

## 8. Gói bàn giao (một điểm vào)

| Hạng mục | Liên kết |
| :--- | :--- |
| URL người dùng | [ĐIỀN] |
| Hướng dẫn sử dụng (#288) | [ĐIỀN] |
| Release ổn định (trỏ đúng SHA) | [ĐIỀN] |
| Ghi chú thay đổi từ v0.3 | [release-notes.md](./release-notes.md) |
| CI / E2E / UAT | [regression-round-3.md](../testing/regression-round-3.md) |
| Sơ đồ FE–API–DB | [deployment.md](../deployment.md), [architecture.md](../architecture.md) |
| Vận hành, theo dõi health/log | [ĐIỀN] |
| Backup / restore | Mục 3, 4 của biên bản này |
| Người liên hệ & quyền dự phòng | [ĐIỀN] |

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
