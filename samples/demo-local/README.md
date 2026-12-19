# Bộ tệp nhập mẫu theo ngày tương đối cho bản chạy cục bộ

Thư mục này lưu các tệp `.ics` và `.csv` do lệnh `npm run demo:seed` (hoặc `npm run demo:reset`) trong `backend/` tự động sinh theo tuần mục tiêu (`W1` - tuần kế tiếp theo múi giờ `Asia/Ho_Chi_Minh`, UTC+7).

## Danh sách tệp được sinh tự động

| Tệp | Mục đích sử dụng |
| :--- | :--- |
| `02_member_a_baoan_live.ics` | Tệp `.ics` chuẩn RFC 5545 (CRLF, `TZID=Asia/Ho_Chi_Minh`, 6 sự kiện) để Thành viên A (`Trần Bảo An`) nạp trực tiếp trong Tình huống 1. |
| `02_member_a_baoan_live.csv` | Tệp `.csv` UTF-8 BOM (10 cột chuẩn) tương đương 6 sự kiện của Thành viên A. |
| `02_member_a_baoan_backup.ics` | Tệp `.ics` dự phòng của Thành viên A với UID độc lập. |
| `edge_busy_full_no_makeup.ics` | Ca biên bận kín `07:00-22:00` trong 4 ngày tiếp theo để kiểm tra cảnh báo không còn khung giờ bù. |

Các tệp `.ics` và `.csv` sinh động trong thư mục này đã được đưa vào `.gitignore` để không làm thay đổi trạng thái Git mỗi lần chạy lại seed ở ngày khác nhau. Bộ tệp đối chiếu gốc của giai đoạn M4 vẫn được lưu cố định tại [`samples/demo-m4/`](../demo-m4/README.md).

Xem hướng dẫn đầy đủ tại [Hướng dẫn vận hành cục bộ và dữ liệu dự phòng](../../docs/local-run-guide.md).
