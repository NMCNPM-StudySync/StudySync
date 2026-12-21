# StudySync v1.0 – Bản ổn định bàn giao (NHÁP)

Sprint [ĐIỀN] · Ngày phát hành: [ĐIỀN dd/mm/yyyy, sau khi tạo tag] · Người phát hành: Lê Huỳnh Anh Thư
Bản chạy thật: https://study-sync-phi-dusky.vercel.app (API: https://studysync-backend-prod.onrender.com/api) — đích bàn giao chờ Kiên chốt
Mã nguồn: tag `v1.0.0` (theo Kiên, [ĐIỀN: chưa tạo]) trỏ `63e5498` (SHA deploy). SHA nghiệm thu #286: `5973bf8`; [diff](https://github.com/NMCNPM-StudySync/StudySync/compare/5973bf8...63e5498) chỉ gồm tài liệu kiểm thử. So với bản đóng băng `v0.3.0`.

> Nháp theo [release-note-mau.md](../release-note-mau.md). Danh sách dưới đây phải được đối chiếu với lịch sử PR từ `v0.3.0` đến SHA phát hành (`git log v0.3.0..<SHA>`) trước khi chốt.

## Tính năng mới
- Không có tính năng mới so với `v0.3.0`: giai đoạn này chỉ sửa lỗi, bổ sung kiểm thử và đóng gói bàn giao.
- [TV chung] Đóng gói hướng dẫn sử dụng, bản chạy cục bộ và script seed dữ liệu demo (#303)

## Lỗi đã sửa
- [TV1] Kiểm tra họ tên theo Unicode code point ở trang đăng ký, khớp quy tắc của backend (#281, PR #302)
- [TV4] Dọn thông báo sự kiện cố định chưa đọc khi sự kiện đổi giờ hoặc bị xóa (PR #301); dọn thông báo nhắc việc cũ (#284, PR #298)
- [TV3] Hiện nhãn `Bỏ lỡ` và không cộng giờ buổi đã lỡ trên Lịch tuần (PR #300)
- [TV2] Đồng bộ đặc tả `VALUE=DATE` và chuẩn hóa thông báo lỗi mạng tiếng Việt (PR #299)
- [TV5] Hiển thị thông báo tiếng Việt khi mất mạng ở Kanban và Thống kê (PR #295)

## Thay đổi kỹ thuật
- Migration mới: Không có (không có thay đổi trong `backend/migrations` giữa `v0.3.0` và `5973bf8`)
- Đổi API: chỉ chỉnh nhẹ `docs/api.md` (2 dòng), không đổi endpoint
- Biến môi trường: thêm `DEMO_DATABASE_URL`, `DEMO_USER_PASSWORD` vào `backend/.env.example`, chỉ dùng cho bản chạy cục bộ và seed demo, KHÔNG cấu hình trên production
- Lưu ý: nếu SHA phát hành khác `5973bf8`, chạy lại các lệnh `git diff v0.3.0..<SHA>` để cập nhật mục này
- Bổ sung bộ kiểm thử E2E cho TV1–TV5 (#276, #291, #294, #296, #297, #305)

## Hạn chế còn tồn đọng
- #278 (mức Low): định dạng widget nhập ngày/giờ gốc của trình duyệt phụ thuộc locale hệ điều hành/trình duyệt

## Kiểm thử
- Test hồi quy: xem [regression-round-3.md](../testing/regression-round-3.md) – [ĐIỀN số test case]
- Lỗi Blocker và High còn mở: [ĐIỀN]

Biên bản triển khai: [production-handover.md](./production-handover.md)
