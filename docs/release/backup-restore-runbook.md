# Quy trình sao lưu và khôi phục CSDL (bàn giao #287)

Gói Supabase Free không có bản sao lưu tải về và máy chưa có `pg_dump`, nên dùng sao lưu logic bằng Node (`pg`), chỉ đọc, trong một giao dịch `REPEATABLE READ READ ONLY`. Mọi lệnh chạy từ thư mục `backend/` (đã `npm ci`).

> Bản sao lưu chứa dữ liệu người dùng và mật khẩu đã băm. Chỉ lưu ở nơi hạn chế quyền, không đưa vào repo, không gửi qua chat.

## 1. Sao lưu

Dùng chuỗi kết nối Session Pooler (cổng 5432, `DIRECT_URL`), lấy từ kênh quản lý quyền của Supabase. Không dán vào tài liệu.

```bash
cd backend
DIRECT_URL='<chuỗi Session Pooler>' OUT_DIR='../StudySync-backups/prod-YYYYMMDD-HHMM' node ../docs/release/ops/logical-backup.mjs
```

Kết quả: mỗi bảng một tệp `.ndjson` và `manifest.json` (số bản ghi, SHA-256 từng bảng, danh sách migration, giờ bắt đầu/kết thúc). Ghi giờ và đường dẫn vào mục 3 của biên bản.

## 2. Khôi phục vào CSDL cô lập (không bao giờ vào CSDL dùng chung)

```bash
# PostgreSQL cục bộ, DB mới
cd backend
DIRECT_URL='postgresql://postgres:<mật khẩu>@localhost:5432/studysync_restore' npm run migrate:up
BACKUP_DIR='../StudySync-backups/prod-YYYYMMDD-HHMM' TARGET_URL='postgresql://postgres:<mật khẩu>@localhost:5432/studysync_restore' node ../docs/release/ops/logical-restore.mjs
```

Script từ chối nếu đích không phải `localhost`. Đầu ra là JSON `{"ok":true,"lastMigration":"...","counts":{"<bảng>":[số trong manifest, số sau khôi phục]}}`. Đạt khi `ok = true` và `lastMigration` bằng migration cuối trong `manifest.json`.

Sau đó chạy BE cục bộ trỏ vào DB khôi phục (`DATABASE_URL` cục bộ, `NODE_ENV=development`) và làm một lượt đọc (đăng nhập tài khoản đã khôi phục) và một lượt ghi (tạo bản ghi mới).

## 3. Quay lui

- Trên `localhost`: `npm run migrate:down` lùi từng migration (`safe-migrate.mjs` chặn `down`/`redo` trên host không phải localhost).
- Trên CSDL dùng chung: không lùi migration. Khôi phục từ bản sao lưu vào CSDL mới (mục 2), rồi trỏ `DATABASE_URL` của BE sang CSDL đó, hoặc viết migration sửa theo chiều thuận.
- BE/FE: Render → Deploys → Rollback; Vercel → Deployments → Promote/Instant Rollback.

## 4. Làm mới bản sao lưu trước buổi bảo vệ

Trước buổi bảo vệ (hoặc ngay sau khi thay đổi dữ liệu demo trên production), chạy lại bước 1 vào một thư mục mới:

```bash
cd backend
DIRECT_URL='<chuỗi Session Pooler>' OUT_DIR='../StudySync-backups/prod-pre-defense-YYYYMMDD-HHMM' node ../docs/release/ops/logical-backup.mjs
```

Đối chiếu `lastMigration` và số bản ghi trong `manifest.json`, sau đó cập nhật bản sao lưu mới lên thư mục Google Drive chia sẻ cho Hưng (không đưa vào repo).

## 5. Ai làm được

Người có chuỗi kết nối Session Pooler (`DIRECT_URL`) và Node 24: **hiện tại là Thư H.A.** (đã chạy thực tế). Hưng (`@Neqqipy`) đã có quyền Developer vào Supabase `studysync-prod` và quyền vào thư mục Drive sao lưu, nhưng quyền Developer trên Supabase không xem được mật khẩu DB — chỉ tự chạy được sao lưu/khôi phục sau khi nhận mật khẩu DB mới qua kênh riêng (hiện tại chưa cấp, sẽ gửi riêng sau). Đã thử thực tế ngày 21/12/2026: sao lưu 15:59 → khôi phục 16:02 đạt; quay lui cô lập 16:16 đạt; bản bàn giao sạch sau dọn dữ liệu tạo lúc 22:31 và tải lên Drive lúc 22:59 (đã chuyển sang chế độ hạn chế ngày 22/12; xem biên bản mục 3, 4, 7).
