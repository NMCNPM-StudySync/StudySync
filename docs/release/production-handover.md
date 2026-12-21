# Biên Bản Triển Khai Production, Kiểm Tra Khôi Phục và Bàn Giao Bản Ổn Định (Issue #287)

- **Người thực hiện:** Lê Huỳnh Anh Thư (Thư H.A. – triển khai & CSDL)
- **Người review hạ tầng:** Nhi · **Người nhận bàn giao (quyền dự phòng):** Hưng
- **Đầu vào:** [#286](https://github.com/NMCNPM-StudySync/StudySync/issues/286) (SHA ứng viên `5973bf8`, xem [regression-round-3.md](../testing/regression-round-3.md)); danh mục môi trường [#256](https://github.com/NMCNPM-StudySync/StudySync/issues/256); hướng dẫn [deployment.md](../deployment.md)
- **Hạn:** nộp 21/12/2026 17:00 · Done 21/12/2026 22:00 (UTC+7)

> **Quy ước điền:** mọi ô `[ĐIỀN]` phải lấy từ kết quả chạy thật kèm đường dẫn bằng chứng. Không dán bí mật (mật khẩu, JWT_SECRET, chuỗi kết nối đầy đủ) vào tài liệu này. Link staging hoặc riêng `/health` chưa đủ nghiệm thu.
> **Trạng thái biên bản:** KHUNG – chưa có kết quả triển khai.

## 1. Tóm tắt kết luận

| Mục | Giá trị |
| :--- | :--- |
| URL FE chính thức (HTTPS) | [ĐIỀN] |
| URL API mà FE thực gọi | [ĐIỀN] |
| SHA / tag phát hành | [ĐIỀN] (ứng viên từ #286: `5973bf8`; `main` hiện ở `63e5498`, chỉ thêm tài liệu) |
| Bản đóng băng cũ | `v0.3.0` → `a7b3a2f` (15/12/2026) |
| Thời điểm cutover (UTC+7) | [ĐIỀN] |
| Kết luận smoke production | [ĐIỀN: Đạt / Không đạt] |
| Kết luận restore | [ĐIỀN: Đạt / Không đạt] |
| Reviewer (Nhi) – ngày duyệt | [ĐIỀN] |

## 2. Danh mục môi trường production (theo #256)

> Theo `docs/deployment.md`, repo hiện chỉ ghi nhận môi trường **staging**. Chưa thấy tài liệu nào xác nhận production riêng, nên cần tạo hoặc xác nhận hạ tầng production tách biệt (FE, BE, CSDL) bằng hạ tầng nhóm đã duyệt trước khi cutover.

| Thành phần | Nền tảng | Định danh (đã ẩn nhạy cảm) | Chủ sở hữu | Nơi quản lý cấu hình |
| :--- | :--- | :--- | :--- | :--- |
| Frontend | Vercel (Hobby) – hiện chỉ thấy staging `https://studysync-frontend-zeta.vercel.app` | [ĐIỀN project production] | Thư H.A. | Vercel Dashboard |
| Backend | Render (Free) – hiện chỉ thấy staging `https://studysync-backend-staging.onrender.com` | [ĐIỀN service production] | Thư H.A. | Render Dashboard |
| CSDL | Supabase (Free), Singapore – staging đang dùng chung cả nhóm | `[project-ref]` ẩn; [ĐIỀN project production tách riêng] | Thư H.A. | Supabase Dashboard |

- Production tách khỏi dữ liệu staging và tách khỏi lệnh reset test: [ĐIỀN: xác nhận + cách tách].
- Trạng thái migration hiện tại: [ĐIỀN: phiên bản mới nhất đã áp dụng].
- Xác minh quyền trước cutover (Thư H.A., Hưng): [ĐIỀN].

## 3. Phiên bản đang phục vụ và sao lưu trước thay đổi

| Hạng mục | Kết quả |
| :--- | :--- |
| Phiên bản FE/BE đang phục vụ trước cutover | [ĐIỀN] |
| Phiên bản schema trước cutover | [ĐIỀN] |
| Thời điểm sao lưu (UTC+7) | [ĐIỀN] |
| Nơi lưu bản sao lưu (hạn chế quyền) | [ĐIỀN: vị trí, không ghi đường dẫn nhạy cảm] |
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
| Migration (`npm run migrate:up`, chiều thuận) | [ĐIỀN] | [ĐIỀN] | [ĐIỀN] |
| Deploy BE | [ĐIỀN] | [ĐIỀN] | [ĐIỀN] |
| Deploy FE | [ĐIỀN] | [ĐIỀN] | [ĐIỀN] |

Đối chiếu sau triển khai:

- [ ] SHA từng deploy khớp SHA phát hành
- [ ] CORS origin khớp đúng 1 origin FE chính thức
- [ ] BE kết nối DB production (`/health` báo `database: connected`)
- [ ] HTTPS hợp lệ cho FE và API
- [ ] Mở trực tiếp các link con (vd `/calendar`, `/kanban`) rồi refresh từ trình duyệt mới, không 404
- [ ] Production dùng cấu hình riêng (không dùng chung biến với staging)
- [ ] Log và thư mục bàn giao không chứa bí mật

## 6. Smoke test production

Thực hiện từ URL bàn giao bằng nhóm giả riêng. Cửa sổ quan sát: [ĐIỀN giờ bắt đầu – kết thúc].

| # | Phân hệ | Kịch bản | Thời điểm | Kết quả | Bằng chứng |
| :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | Đăng nhập | Đăng ký/đăng nhập, tải lại vẫn giữ phiên | [ĐIỀN] | [ĐIỀN] | |
| 2 | Lịch cá nhân | Tạo/sửa/xóa khung, tải lại đối chiếu | [ĐIỀN] | [ĐIỀN] | |
| 3 | Đề xuất / xác nhận | Một lượt đề xuất và xác nhận | [ĐIỀN] | [ĐIỀN] | |
| 4 | Họp / RSVP | Hai phiên, RSVP và đối chiếu giữa hai phía | [ĐIỀN] | [ĐIỀN] | |
| 5 | Kanban | Tạo thẻ, chuyển cột, tải lại | [ĐIỀN] | [ĐIỀN] | |
| 6 | Thống kê | Số giờ tuần khớp dữ liệu | [ĐIỀN] | [ĐIỀN] | |

| Chỉ số quan sát | Kết quả |
| :--- | :--- |
| Cold start BE | [ĐIỀN] |
| Lỗi API / console | [ĐIỀN] |
| Log dịch vụ trong cửa sổ quan sát | [ĐIỀN] |
| Dọn dữ liệu kiểm thử đã tạo (liệt kê đúng những gì đã tạo) | [ĐIỀN] |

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
