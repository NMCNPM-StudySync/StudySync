**TRƯỜNG ĐẠI HỌC KHOA HỌC TỰ NHIÊN, ĐHQG-HCM**  
**KHOA CÔNG NGHỆ THÔNG TIN – BỘ MÔN CÔNG NGHỆ PHẦN MỀM**  
**MÔN HỌC: NHẬP MÔN CÔNG NGHỆ PHẦN MỀM**  

---

# TÀI LIỆU THIẾT KẾ (M3)

**Đồ án:** StudySync – Ứng dụng hỗ trợ quản lý lịch học và tối ưu thời gian cho sinh viên  
**Nhóm thực hiện:** Nhóm 04  
**Mã số sinh viên:** 24120143 – 24120195 – 24120226 – 24120319 – 24120404  

---

## Mục lục

- [Giới thiệu tài liệu thiết kế](#giới-thiệu-tài-liệu-thiết-kế)
- [1. Bảng đánh giá thành viên](#1-bảng-đánh-giá-thành-viên)
- [2. Mô hình quan niệm](#2-mô-hình-quan-niệm)
- [3. Thiết kế kiến trúc](#3-thiết-kế-kiến-trúc)
  - [3.1 Cây phân rã hệ thống](#31-cây-phân-rã-hệ-thống)
  - [3.2 Các điểm đặc biệt trong kiến trúc](#32-các-điểm-đặc-biệt-trong-kiến-trúc)
- [4. Thiết kế dữ liệu](#4-thiết-kế-dữ-liệu)
  - [4.1 Sơ đồ dữ liệu](#41-sơ-đồ-dữ-liệu)
  - [4.2 Đặc tả dữ liệu](#42-đặc-tả-dữ-liệu)
- [5. Thiết kế giao diện người dùng](#5-thiết-kế-giao-diện-người-dùng)
  - [5.1 Nguyên tắc thiết kế và hệ thống giao diện](#51-nguyên-tắc-thiết-kế-và-hệ-thống-giao-diện)
  - [5.2 Kiến trúc điều hướng và ánh xạ màn hình với Use Case](#52-kiến-trúc-điều-hướng-và-ánh-xạ-màn-hình-với-use-case)
  - [5.3 Thiết kế các màn hình chính](#53-thiết-kế-các-màn-hình-chính)
  - [5.4 Trạng thái đặc biệt](#54-trạng-thái-đặc-biệt)
- [Phụ lục kỹ thuật](#phụ-lục-kỹ-thuật)
  - [Phụ lục A. Tóm tắt đặc tả API](#phụ-lục-a-tóm-tắt-đặc-tả-api)
  - [Phụ lục B. Sơ đồ tuần tự và sơ đồ lớp tiêu biểu](#phụ-lục-b-sơ-đồ-tuần-tự-và-sơ-đồ-lớp-tiêu-biểu)
  - [Phụ lục C. Ma trận truy vết yêu cầu](#phụ-lục-c-ma-trận-truy-vết-yêu-cầu)
  - [Phụ lục D. Tóm tắt chiến lược kiểm thử hệ thống](#phụ-lục-d-tóm-tắt-chiến-lược-kiểm-thử-hệ-thống)
- [Tài liệu tham khảo](#tài-liệu-tham-khảo)
- [Ghi chú sử dụng AI](#ghi-chú-sử-dụng-ai)

---

## Giới thiệu tài liệu thiết kế

Tài liệu thiết kế (M3) trình bày thiết kế chi tiết cho hệ thống phần mềm StudySync nhằm phục vụ việc đọc hiểu, thẩm định kiến trúc và triển khai mã nguồn. Nội dung tài liệu được tổ chức theo cấu trúc chuẩn gồm: mô hình quan niệm, thiết kế kiến trúc, thiết kế dữ liệu, thiết kế giao diện người dùng, kèm theo phụ lục kỹ thuật đối chiếu API, sơ đồ tương tác, ma trận truy vết và chiến lược kiểm thử.

---

## 1. Bảng đánh giá thành viên

Mức độ đóng góp của các thành viên Nhóm 04 trong giai đoạn thiết kế được tổng hợp tại Bảng 1.1.

**Bảng 1.1: Đánh giá mức độ đóng góp của các thành viên Nhóm 04**

| **MSSV** | **Họ Tên** | **% đóng góp (tối đa 100%)** | **Chữ ký** |
| --- | --- | --- | --- |
| 24120195 | Nguyễn Đình Trung Kiên | 100% | <img src="./images/signatures/kien.jpg" alt="Chữ ký Nguyễn Đình Trung Kiên" width="130"> |
| 24120404 | Trịnh Nguyễn Huỳnh Nhi | 100% | <img src="./images/signatures/nhi.png" alt="Chữ ký Trịnh Nguyễn Huỳnh Nhi" width="130"> |
| 24120226 | Lê Huỳnh Anh Thư | 100% | <img src="./images/signatures/thu.jpg" alt="Chữ ký Lê Huỳnh Anh Thư" width="130"> |
| 24120143 | Đỗ Quỳnh Anh Thư | 100% | <img src="./images/signatures/thu.png" alt="Chữ ký Đỗ Quỳnh Anh Thư" width="130"> |
| 24120319 | Đào Ngọc Hưng | 100% | <img src="./images/signatures/hung.PNG" alt="Chữ ký Đào Ngọc Hưng" width="130"> |

---

## 2. Mô hình quan niệm

<!--
Phụ trách: Issue #174 — Thư Q.A. (@matchalatte71) | Reviewer: Nhi (@HuynhNhi-311)
Dải đánh số quy ước:
- Hình: Hình 2.1 – Hình 2.x (mặc định Hình 2.1: Sơ đồ mô hình quan niệm EER của hệ thống StudySync, lưu tại ./images/hinh-2.1-mo-hinh-quan-niem.png; chú thích đặt dưới hình, căn giữa: *Hình 2.1: ...*)
- Bảng: Bảng 2.1 – Bảng 2.x (nếu có bảng tóm tắt thực thể/quan hệ; chú thích đặt trên bảng, tiêu đề cột in đậm: **Bảng 2.1: ...**)
Nội dung yêu cầu:
- Trình bày sơ đồ EER mức quan niệm cho 14 thực thể của StudySync (lọc bỏ chi tiết vật lý SQL như uuid, varchar, btrim, trigger, tên ràng buộc vật lý).
- Diễn giải ngữ nghĩa nghiệp vụ của từng thực thể, thuộc tính cốt lõi và bản số quan hệ (1-N, N-N), đối chiếu nhất quán với docs/m3/0-M3-StudySync.md (Mục 2.2, 4.7) và Báo cáo M2.
-->

---

## 3. Thiết kế kiến trúc

### 3.1 Cây phân rã hệ thống

<!--
Phụ trách: Issue #175 — Nhi (@HuynhNhi-311) | Reviewer: Thư H.A. (@lehuynhanhhthu)
Dải đánh số quy ước:
- Hình: Hình 3.1 (Cây phân rã hệ thống StudySync theo chiều dọc: Frontend React SPA 5 phân hệ, Backend Express 4 tầng + Engine xếp lịch / IntervalLibrary / Reminder + Cơ sở dữ liệu PostgreSQL)
- Chú thích đặt dưới hình, căn giữa: *Hình 3.1: Cây phân rã hệ thống StudySync*
-->

### 3.2 Các điểm đặc biệt trong kiến trúc

<!--
Phụ trách: Issue #175 — Nhi (@HuynhNhi-311) | Reviewer: Thư H.A. (@lehuynhanhhthu)
Dải đánh số quy ước:
- Hình: Hình 3.2 – Hình 3.x (kiến trúc 3 tầng, kiến trúc phân tầng backend 4 tầng, luồng xử lý chính...)
- Bảng: Bảng 3.1 – Bảng 3.x (công nghệ sử dụng, mẫu thiết kế Design Patterns, cấu hình triển khai)
Nội dung yêu cầu:
- Chắt lọc từ docs/m3/0-M3-StudySync.md (Mục 1, 4.6, 4.7, 5, 7, 8) và docs/architecture.md: kiến trúc 3 tầng, Clean Architecture 4 tầng, thư viện khoảng thời gian dùng chung, áp dụng Design Patterns, cơ chế bảo mật/BR-02 và phương án triển khai.
-->

---

## 4. Thiết kế dữ liệu

### 4.1 Sơ đồ dữ liệu

<!--
Phụ trách: Issue #176 — Thư H.A. (@lehuynhanhhthu) | Reviewer: Nhi (@HuynhNhi-311)
Dải đánh số quy ước:
- Hình: Hình 4.1 – Hình 4.x (Hình 4.1: Sơ đồ dữ liệu ERD vật lý 14 bảng của StudySync)
Nội dung yêu cầu:
- Trình bày sơ đồ dữ liệu mức vật lý gồm 14 bảng và giải thích các quan hệ, ràng buộc liên module (kể cả khóa ngoại vòng của TV3), khớp 100% lược đồ PostgreSQL trong backend/migrations/.
-->

### 4.2 Đặc tả dữ liệu

<!--
Phụ trách: Issue #176 — Thư H.A. (@lehuynhanhhthu) | Reviewer: Nhi (@HuynhNhi-311)
Dải đánh số quy ước:
- Bảng: Bảng 4.1 – Bảng 4.x (quy ước đặt tên, kiểu dữ liệu và bảng đặc tả đầy đủ 14 bảng / 116 cột)
Nội dung yêu cầu:
- Chuẩn hóa từ Mục 2 của docs/m3/0-M3-StudySync.md và docs/data-dictionary.md: tên cột, kiểu dữ liệu, ràng buộc nullable, khóa PK/FK/UK/CHECK/Index, giá trị mặc định, diễn giải thuộc tính, quy tắc xóa và cơ chế migration bằng node-pg-migrate.
-->

---

## 5. Thiết kế giao diện người dùng

Giao diện StudySync phục vụ sinh viên đại học, ưu tiên thao tác nhanh và đọc lịch rõ ràng. Mọi màn hình dùng chung một hệ thống thiết kế (Design System) lấy từ nguyên mẫu Figma của nhóm và được cài đặt thành cấu hình Tailwind CSS trong mã nguồn frontend. Mục này trình bày hệ thống giao diện (mục 5.1), kiến trúc điều hướng (mục 5.2), các màn hình chính (mục 5.3) và các trạng thái đặc biệt (mục 5.4).

### 5.1 Nguyên tắc thiết kế và hệ thống giao diện

Hệ thống màu được định nghĩa thành các biến ngữ nghĩa (Design Token) trong nhóm `brand` của tệp `frontend/tailwind.config.js`. Mỗi biến gắn với một vai trò hiển thị cố định để các phân hệ dùng thống nhất (xem Bảng 5.1).

**Bảng 5.1: Bảng màu ngữ nghĩa của StudySync**

| **Biến màu** | **Mã màu** | **Vai trò hiển thị** |
| :--- | :--- | :--- |
| `brand.primary` | `#0754D8` | Hành động chính, nút bấm, biểu tượng đang chọn |
| `brand.hover` | `#083C98` | Trạng thái di chuột của nút bấm và liên kết chính |
| `brand.navy` | `#10264C` | Chữ đậm, tiêu đề chính |
| `brand.slate` | `#294873` | Tiêu đề thứ cấp, viền nhấn, khối sự kiện cố định trên lịch |
| `brand.muted` | `#47658F` | Chữ nội dung phụ, biểu tượng không được chọn |
| `brand.surface` | `#DCE8FA` | Nền viên lọc đang chọn, nền khối phụ |
| `brand.surfaceCard` | `#FFFFFF` | Nền thẻ và hộp thoại |
| `brand.bg` | `#EAF1FC` | Nền tổng thể của trang |
| `brand.borderDefault` | `#C4D5EF` | Viền mặc định của thẻ và bảng |
| `brand.disabled` | `#DCE9FC` | Nền thành phần bị vô hiệu hóa |
| `brand.textInverse` | `#F8FBFF` | Chữ sáng trên nền tối |
| `brand.mint` / `brand.mintText` | `#D4EFE7` / `#0D4433` | Hoàn thành, thành công, khung giờ học đã xếp |
| `brand.alert` / `brand.alertText` | `#FBE0E7` / `#7A1538` | Quá hạn, lỗi |
| `brand.warning` / `brand.warningText` | `#FDEBD0` / `#6B3200` | Cảnh báo trùng lịch sự kiện cố định (BR-01) |

Kiểu chữ, hình khối và bố cục được quy định tại Bảng 5.2.

**Bảng 5.2: Quy chuẩn kiểu chữ, hình khối và bố cục**

| **Thành phần** | **Quy chuẩn** |
| :--- | :--- |
| Phông tiêu đề | Zalando Sans Expanded (tiêu đề trang, tiêu đề phân hệ) |
| Phông nội dung | Josefin Sans (nội dung, biểu mẫu nhập liệu, bảng) |
| Bo góc | 8 px cho thẻ và nút bấm, 12 px cho hộp thoại |
| Đổ bóng | `shadow-prototype` gồm hai lớp `0 16px 36px -6px rgba(16, 38, 76, 0.12)` và `0 4px 14px -2px rgba(16, 38, 76, 0.06)` |
| Khung trang | Rộng 100%, tối đa 1280 px, căn giữa |
| Thích ứng màn hình | Từ 768 px (breakpoint `md`) trở lên, thanh điều hướng hiển thị trên một hàng ngang và bám cố định ở đầu trang khi cuộn (`md:sticky md:top-0`); dưới 768 px (di động), thanh điều hướng đặt theo luồng trang bình thường (`relative`, không bám đầu khi cuộn) và chuyển thành thẻ nhiều tầng có cụm điều hướng 3 cột x 2 hàng. Tiêu chí thiết kế là bố cục không phát sinh thanh cuộn ngang trên dải độ rộng từ 320 px đến 1280 px |

Các thao tác thường dùng của sinh viên (đổi cột thẻ Kanban, xác nhận đề xuất khung giờ học, báo lỡ buổi học) được thiết kế để hoàn tất trong 1 đến 2 lần chạm hoặc nhấp chuột. Thời gian luôn hiển thị theo giờ Việt Nam (UTC+7) dù hệ thống lưu theo UTC (BR-07).

### 5.2 Kiến trúc điều hướng và ánh xạ màn hình với Use Case

StudySync không có màn hình tổng quan (Dashboard) riêng. Sau khi đăng nhập, sinh viên được chuyển tới màn hình Lịch tuần (`/calendar`), nơi tập hợp sự kiện cố định, việc cần làm và khung giờ học. Thanh điều hướng đầu trang có 6 mục ứng với 5 module: Lịch, Nhóm, Xếp lịch, Giờ chung, Kanban và Thống kê. Ngoài 6 mục này, ứng dụng có các tuyến phụ: nạp lịch (`/calendar/import`), hồ sơ cá nhân (`/profile`), tham gia nhóm qua liên kết mời (`/invite/:token`), đăng nhập (`/login`), đăng ký (`/register`) và quên mật khẩu (`/forgot-password`). Mọi tuyến trong ứng dụng, trừ bốn tuyến công khai sau cùng, đều yêu cầu đăng nhập.

Bảng 5.3 ánh xạ từng màn hình chính với tuyến điều hướng, module và Use Case trong Báo cáo Yêu cầu (M2).

**Bảng 5.3: Ánh xạ màn hình chính với tuyến điều hướng và Use Case**

| **Màn hình** | **Tuyến** | **Module** | **Use Case** | **Hình minh họa** |
| :--- | :--- | :--- | :--- | :--- |
| Lịch tuần và nạp thời khóa biểu | `/calendar`, `/calendar/import` | TV2 | U011, U012, U013, U014 | Hình 5.1, Hình 5.2 |
| Quản lý nhóm và hồ sơ cá nhân | `/groups`, `/invite/:token`, `/profile` | TV1 | U003, U004, U005, U006, U007 | Hình 5.3, Hình 5.4 |
| Đề xuất khung giờ học | `/scheduler` | TV3 | U021, U023 | Hình 5.5 |
| Buổi học bị lỡ và khung giờ bù | `/scheduler` | TV3 | U022, U024 | Hình 5.6 |
| Giờ rảnh chung của nhóm | `/meetings` | TV4 | U031, U032, U036 | Hình 5.7 |
| Theo dõi phản hồi họp và nhắc việc | `/meetings` | TV4 | U033, U034, U035 | Hình 5.8 |
| Bảng Kanban của nhóm | `/kanban` | TV5 | U041, U042, U043, U044, U046 | Hình 5.9, Hình 5.10 |
| Thống kê giờ học tuần | `/stats` | TV5 | U045 | Hình 5.11 |

*Ghi chú:* Màn hình `/calendar/import` hiện tiếp nhận tệp iCalendar (`.ics`, `U014`); luồng nạp tệp bảng tính (`.csv`, `U015`) được đặc tả ở tầng API và ma trận truy vết (xem Phụ lục A và Phụ lục C).

### 5.3 Thiết kế các màn hình chính

#### 5.3.1 Lịch cá nhân và nạp thời khóa biểu (TV2)

Màn hình Lịch tuần (Hình 5.1) hiển thị lưới 7 ngày từ Thứ Hai đến Chủ Nhật theo giờ Việt Nam, trục thời gian từ 07:00 đến 22:00. Sự kiện cố định hiển thị bằng khối màu `brand.slate`, khung giờ học đã xếp hiển thị bằng khối màu `brand.mint`. Đầu trang có nút chuyển tuần, nút Hôm nay, nút Nhập lịch và các nút thêm sự kiện cố định, thêm việc cần làm.

Luồng tương tác chính:

1. Khi sinh viên mở tab Lịch, giao diện gọi `GET /api/schedule/week?weekStart=...` để lấy sự kiện cố định, việc cần làm trong tuần và khung giờ học đã xếp.
2. Để nạp thời khóa biểu, sinh viên bấm Nhập lịch để chuyển sang trang `/calendar/import` (Hình 5.2), chọn hoặc kéo thả tệp `.ics`. Giao diện kiểm tra sơ bộ phần mở rộng `.ics` và dung lượng tối đa 5 MB ngay trên trình duyệt để chặn sớm tệp không hợp lệ trước khi gửi (BR-05). Khi tệp đạt kiểm tra sơ bộ, sinh viên bấm "Tải lên và nạp thời khóa biểu" để gửi một yêu cầu tới `POST /api/events/import/ics`; backend tách tệp, kiểm tra dung lượng phần tệp, phân tích nội dung, kiểm tra trùng lịch rồi ghi toàn bộ sự kiện vào CSDL trong cùng một giao dịch mà không qua bước xem trước.
3. Khi nạp thành công (`200 OK`), kết quả (tổng số sự kiện đã nạp) và cảnh báo trùng lịch (nếu có) hiển thị ngay tại trang Nhập lịch, sau đó sinh viên bấm "Xem trên lịch tuần" để quay về `/calendar`. Cảnh báo trùng lịch (`FIXED_EVENT_OVERLAP`, BR-01) bao gồm cả sự kiện trùng với sự kiện cố định sẵn có trên lịch cá nhân lẫn các sự kiện trùng thời gian với nhau trong cùng tệp vừa nạp.
4. Ở tầng API, phản hồi lỗi được tách biệt với bước chặn sơ bộ trên giao diện: trả `400 VALIDATION_ERROR` khi thiếu tệp hoặc sai phần mở rộng, trả `413 FILE_TOO_LARGE` khi phần tệp đã tách vượt 5 MB (5.242.880 byte), và trả `422 FILE_INVALID` (từ chối toàn bộ tệp, không lưu dòng nào) kèm tối đa 20 dòng lỗi đầu tiên (số dòng và lý do) khi cấu trúc hoặc nội dung tệp không hợp lệ (BR-06).
5. Để tạo việc cần làm, sinh viên mở hộp thoại thêm việc và nhập tên việc, hạn chót, độ ưu tiên, độ khó và thời lượng dự kiến; khi lưu, giao diện gọi `POST /api/tasks`. Thời lượng để trống được hiểu là 1 giờ (BR-04).

<p align="center"><img src="./images/hinh-6.1.png" alt="Màn hình Lịch tuần" width="100%"></p>
<p align="center"><em>Hình 5.1: Màn hình Lịch tuần và quản lý sự kiện cá nhân (U013)</em></p>

<p align="center"><img src="./images/hinh-6.2.png" alt="Màn hình nạp thời khóa biểu từ tệp .ics" width="100%"></p>
<p align="center"><em>Hình 5.2: Màn hình nạp thời khóa biểu từ tệp iCalendar .ics (U014)</em></p>

#### 5.3.2 Quản lý nhóm và hồ sơ cá nhân (TV1)

Màn hình Nhóm (Hình 5.3) gồm khối thông tin nhóm, danh sách thành viên (tên hiển thị, vai trò, ngày tham gia, quyền tổ chức họp) và cụm nút quản trị: tạo liên kết mời (chỉ Trưởng nhóm thấy), sao chép liên kết, rời nhóm và tạo nhóm mới. Danh sách thành viên không hiển thị địa chỉ email.

Luồng tương tác chính:

1. Giao diện gọi `GET /api/groups` để lấy danh sách nhóm và `GET /api/groups/{groupId}` để lấy chi tiết một nhóm.
2. Trưởng nhóm tạo liên kết mời qua `POST /api/groups/{groupId}/invite-link`, hoặc tạo lại liên kết mới qua `POST /api/groups/{groupId}/invite-link/regenerate`; liên kết có hiệu lực 7 ngày.
3. Người được mời mở tuyến `/invite/:token` (Hình 5.4). Giao diện gọi `GET /api/invitations/{token}` để hiển thị tên nhóm; khi sinh viên đồng ý, giao diện gọi `POST /api/invitations/{token}/join`.
4. Trưởng nhóm muốn rời nhóm phải chọn người kế nhiệm trong hộp thoại rời nhóm; giao diện gọi `POST /api/groups/{groupId}/leave` kèm `successorId`. Nếu chỉ chuyển quyền mà không rời nhóm, giao diện gọi `PUT /api/groups/{groupId}/leader`.

<p align="center"><img src="./images/hinh-6.3.png" alt="Màn hình quản lý nhóm" width="100%"></p>
<p align="center"><em>Hình 5.3: Màn hình quản lý nhóm và danh sách thành viên (U003)</em></p>

<p align="center"><img src="./images/hinh-6.4.png" alt="Màn hình tham gia nhóm qua liên kết mời" width="100%"></p>
<p align="center"><em>Hình 5.4: Màn hình tham gia nhóm qua liên kết mời (U005)</em></p>

#### 5.3.3 Đề xuất khung giờ học và buổi học bị lỡ (TV3)

Màn hình Xếp lịch (Hình 5.5) liệt kê các việc cần làm chưa xếp kèm độ ưu tiên và hạn chót, cùng lưới tuần hiển thị các khung giờ học đề xuất; hai nút chính là Xác nhận áp dụng lịch và Hủy đề xuất. Màn hình buổi học bị lỡ (Hình 5.6) hiển thị buổi vừa báo lỡ và tối đa 2 khung giờ bù để sinh viên chọn.

Luồng tương tác chính:

1. Sinh viên bấm Đề xuất xếp lịch, giao diện gọi `POST /api/scheduler/auto-plan`. Kết quả là một lượt đề xuất ở trạng thái chờ; lịch tuần chưa thay đổi.
2. Sinh viên chấp nhận bằng `POST /api/scheduler/confirm` với `action = "accept"`, khi đó các khung mới chính thức xuất hiện trên lịch; hoặc từ chối với `action = "reject"`, lịch tuần giữ nguyên (BR-03).
3. Khi một khung giờ học đã đến giờ bắt đầu mà sinh viên không học được, sinh viên chọn Báo lỡ buổi học; giao diện gọi `POST /api/scheduler/missed-session`. Hệ thống tìm tối đa 2 khung giờ bù trong 7 ngày tới, trước hạn chót và không trùng sự kiện cố định. Sinh viên chọn một khung và xác nhận qua `POST /api/scheduler/confirm`. Nếu không còn khung bù, hệ thống trả cảnh báo `NO_MAKEUP_SLOT` và khung vẫn ghi nhận trạng thái bỏ lỡ.
4. Sau khi học xong, sinh viên chọn Đánh dấu đã học; giao diện gọi `POST /api/scheduler/completed-session`. Khung chuyển sang trạng thái đã học và được tính vào thống kê tuần (TV5).

<p align="center"><img src="./images/hinh-6.5.png" alt="Màn hình đề xuất khung giờ học" width="100%"></p>
<p align="center"><em>Hình 5.5: Màn hình đề xuất khung giờ học tự động (U021)</em></p>

<p align="center"><img src="./images/hinh-6.6.png" alt="Màn hình buổi học bị lỡ và khung giờ bù" width="100%"></p>
<p align="center"><em>Hình 5.6: Màn hình xử lý buổi học bị lỡ và chọn khung giờ học bù (U022)</em></p>

#### 5.3.4 Giờ rảnh chung và họp nhóm (TV4)

Màn hình Giờ chung (Hình 5.7) cho phép người tổ chức họp chọn tuần và thời lượng buổi họp (bước 30 phút, tối đa 900 phút). Kết quả chia thành danh sách khung cả nhóm cùng rảnh (`allFreeSlots`) và danh sách khung có nhiều người rảnh nhất (`partialSlots`). Giao diện chỉ hiển thị trạng thái Rảnh hoặc Bận, không hiển thị tên, địa điểm hay ghi chú của sự kiện cá nhân (BR-02). Màn hình theo dõi phản hồi (Hình 5.8) hiển thị thông tin buổi họp và số thành viên Đã xác nhận, Chờ phản hồi, Đã từ chối.

Luồng tương tác chính:

1. Người tổ chức họp (Trưởng nhóm hoặc thành viên được ủy quyền) gọi `POST /api/groups/{groupId}/meeting-slots/search` với `from`, `to`, `durationMinutes`.
2. Chọn một khung và nhập tiêu đề, địa điểm hoặc đường dẫn họp, ghi chú; giao diện gọi `POST /api/groups/{groupId}/meeting-proposals` để gửi lời mời tới cả nhóm.
3. Thành viên xem lời mời qua `GET /api/users/me/meeting-invitations` và phản hồi Đồng ý hoặc Từ chối qua `POST /api/groups/{groupId}/meeting-proposals/{proposalId}/invitations/{invitationId}/respond`.
4. Người tổ chức theo dõi phản hồi qua `GET /api/groups/{groupId}/meeting-proposals/{proposalId}`; nếu có người từ chối, giao diện cho phép quay lại chọn giờ khác.
5. Trưởng nhóm bật hoặc tắt quyền tổ chức họp của thành viên qua `PATCH /api/groups/{groupId}/members/{userId}/meeting-permission`.
6. Nhắc việc chạy tự động ở phía máy chủ, không cần thao tác trên giao diện: tác vụ nền tạo thông báo cho việc cần làm chưa hoàn thành tại hai mốc 24 giờ và 1 giờ trước hạn chót; sinh viên xem danh sách qua `GET /api/users/me/reminders`.

<p align="center"><img src="./images/hinh-6.7.png" alt="Màn hình tìm giờ rảnh chung" width="100%"></p>
<p align="center"><em>Hình 5.7: Màn hình tìm giờ rảnh chung của nhóm (U031)</em></p>

<p align="center"><img src="./images/hinh-6.8.png" alt="Màn hình theo dõi phản hồi lời mời họp" width="100%"></p>
<p align="center"><em>Hình 5.8: Màn hình theo dõi trạng thái phản hồi lời mời họp (U034)</em></p>

#### 5.3.5 Bảng Kanban của nhóm (TV5)

Bảng Kanban (Hình 5.9) có 3 cột cố định: Cần làm (`todo`), Đang làm (`in_progress`) và Đã xong (`done`); người dùng không đổi tên hay thêm cột. Mỗi thẻ Kanban hiển thị tên thẻ, hạn chót (đổi sang màu cảnh báo khi quá hạn) và người được giao. Thẻ Kanban không có thời lượng dự kiến, mô tả hay môn học. Hộp thoại chi tiết thẻ (Hình 5.10) cho phép sửa tên (1 đến 200 ký tự, BR-08), sửa hạn chót, đổi cột và xóa thẻ.

Luồng tương tác chính:

1. Giao diện gọi `GET /api/groups/{groupId}/cards` và chia thẻ vào 3 cột theo `status`, sắp theo hạn chót tăng dần.
2. Thành viên tạo thẻ qua `POST /api/groups/{groupId}/cards`; tên rỗng hoặc quá 200 ký tự bị báo lỗi ngay dưới ô nhập. Thẻ mới nằm ở cột Cần làm.
3. Thành viên kéo thả thẻ hoặc chọn cột trong hộp thoại chi tiết; giao diện gọi `PATCH /api/groups/{groupId}/cards/{cardId}/status`.
4. Chỉ Trưởng nhóm thấy tùy chọn giao thẻ hoặc Bỏ giao; giao diện gọi `PATCH /api/groups/{groupId}/cards/{cardId}/assignee`.
5. Người tạo thẻ hoặc Trưởng nhóm sửa thẻ qua `PATCH /api/groups/{groupId}/cards/{cardId}` hoặc xóa thẻ qua `DELETE /api/groups/{groupId}/cards/{cardId}` sau hộp thoại xác nhận.
6. Các viên lọc trên thanh công cụ lọc thẻ theo người được giao (`assigneeId`) hoặc thẻ chưa giao (`unassigned`).

<p align="center"><img src="./images/hinh-6.9.png" alt="Bảng Kanban ba cột" width="100%"></p>
<p align="center"><em>Hình 5.9: Bảng Kanban ba cột của nhóm (U041 đến U044)</em></p>

<p align="center"><img src="./images/hinh-6.10.png" alt="Hộp thoại chi tiết thẻ Kanban" width="100%"></p>
<p align="center"><em>Hình 5.10: Hộp thoại chi tiết thẻ Kanban và chuyển trạng thái (U042, U046)</em></p>

#### 5.3.6 Thống kê giờ học tuần (TV5)

Màn hình Thống kê (Hình 5.11) gồm bộ chọn tuần, thẻ tổng số phút đã học trong tuần (`totalMinutes`) và biểu đồ cột 7 ngày từ Thứ Hai đến Chủ Nhật. Số liệu chỉ lấy từ các khung giờ học ở trạng thái đã học và không chia theo môn học. Khi mở màn hình hoặc chuyển tuần, giao diện gọi `GET /api/statistics/weekly?from=...&to=...` với mốc 00:00 Thứ Hai giờ Việt Nam đổi sang UTC.

<p align="center"><img src="./images/hinh-6.11.png" alt="Màn hình thống kê giờ học tuần" width="100%"></p>
<p align="center"><em>Hình 5.11: Màn hình thống kê tổng số giờ học tuần theo ngày (U045)</em></p>

### 5.4 Trạng thái đặc biệt

Mỗi màn hình có thiết kế riêng cho các tình huống chưa có dữ liệu, đang tải, có cảnh báo hoặc lỗi, và trường hợp biên, để sinh viên không gặp trang trắng (xem Bảng 5.4).

**Bảng 5.4: Thiết kế các trạng thái đặc biệt**

| **Nhóm trạng thái** | **Tình huống** | **Cách hiển thị** |
| :--- | :--- | :--- |
| Chưa có dữ liệu | Lịch tuần trống | Thông báo "Bạn chưa có sự kiện nào trong tuần này" kèm nút "Nhập thời khóa biểu ngay" và "Thêm việc cần làm" |
| Chưa có dữ liệu | Nhóm chưa có thành viên | Thông báo nhóm mới tạo kèm nút "Sao chép liên kết mời thành viên" |
| Chưa có dữ liệu | Bảng Kanban trống | Cột Cần làm hiển thị ô nét đứt "Nhấp để tạo thẻ công việc đầu tiên cho nhóm" |
| Chưa có dữ liệu | Thống kê tuần trống | Thông báo "Chưa có dữ liệu học tập cho tuần này. Hãy đánh dấu hoàn thành các buổi học trên Lịch để ghi nhận thống kê" |
| Đang tải | Tải trang lần đầu | Khung xương (Skeleton Screen) màu xám nhạt cho lưới lịch, danh sách thành viên và thẻ Kanban |
| Đang tải | Bấm Đề xuất xếp lịch hoặc Tìm giờ rảnh chung | Nút tạm vô hiệu hóa và hiển thị biểu tượng quay tròn để chặn gửi trùng yêu cầu |
| Cảnh báo | Sự kiện cố định trùng thời gian với sự kiện cố định khác | Vẫn cho lưu; khung cảnh báo nền `brand.warning`, chữ `brand.warningText`: "Phát hiện thời gian trùng với sự kiện cố định [Tên sự kiện]. Bạn vẫn có thể lưu nhưng cần lưu ý sắp xếp lại" (BR-01). Việc cần làm không có giờ bắt đầu và kết thúc nên không phát sinh cảnh báo này |
| Lỗi | Xác nhận đề xuất khi lịch đã thay đổi hoặc khung đề xuất đã qua giờ (409, `schedule_changed` hoặc `proposal_expired`) | Hộp thoại lỗi kèm nút "Tải lại lịch mới nhất" để tính lại đề xuất |
| Lỗi | Mất kết nối hoặc lỗi máy chủ (500) | Thông báo nổi nền `brand.alert`: "Không thể kết nối đến máy chủ. Vui lòng kiểm tra lại kết nối mạng và thử lại" |
| Biên | Không còn đủ thời gian trống để xếp việc cần làm (Hình 5.12) | Liệt kê từng việc không xếp được kèm lý do, ví dụ "Thiếu 45 phút thời gian trống trước hạn chót 20:00 Thứ Sáu", và hai gợi ý "Điều chỉnh giảm thời lượng việc cần làm", "Dời hạn chót công việc" |
| Biên | Không có khung giờ cả nhóm cùng rảnh | Hiển thị các khung có nhiều thành viên rảnh nhất (ví dụ 4/5) kèm tên thành viên bận để Trưởng nhóm trao đổi |

<p align="center"><img src="./images/hinh-6.12.png" alt="Trạng thái không tìm được khung giờ học phù hợp" width="100%"></p>
<p align="center"><em>Hình 5.12: Trạng thái không tìm được khung giờ học phù hợp</em></p>

---

## Phụ lục kỹ thuật

Phụ lục tóm tắt các thiết kế kỹ thuật bổ trợ cho Mục 1 đến Mục 5: đặc tả API (Phụ lục A), sơ đồ lớp và sơ đồ tuần tự tiêu biểu (Phụ lục B), ma trận truy vết yêu cầu (Phụ lục C) và chiến lược kiểm thử (Phụ lục D).

### Phụ lục A. Tóm tắt đặc tả API

API của StudySync theo kiểu REST, dùng chung các quy ước tại Bảng PL.1.

**Bảng PL.1: Quy ước chung của API**

| **Mục** | **Quy ước** |
| :--- | :--- |
| Định dạng | REST, JSON, UTF-8; riêng hai endpoint nạp lịch (`/api/events/import/ics` và `/api/events/import/csv`) nhận `multipart/form-data` hoặc tệp nhị phân với giới hạn body thô 10 MB ở router để chừa phần bao và giới hạn phần tệp đã tách tối đa 5 MB (5.242.880 byte, BR-05) |
| Tiền tố đường dẫn | `/api` |
| Xác thực | Bearer token (JWT) trong header `Authorization` |
| Thời gian | ISO 8601 UTC hậu tố `Z`, phản hồi luôn có mili giây; không nhận offset như `+07:00` (BR-07) |
| Tên trường JSON | camelCase; backend đổi qua lại với tên cột snake_case của CSDL |
| Quyền riêng tư | API dành cho nhóm chỉ trả trạng thái bận hoặc rảnh (BR-02) |
| Khoảng thời gian | Đối tượng `{ "startsAt", "endsAt" }` hiểu theo nửa mở `[startsAt, endsAt)`; khoảng tìm kiếm dùng `from` và `to` |
| Định danh | Chuỗi UUID |
| Dạng phản hồi | Thành công bọc trong `data`; thành công kèm cảnh báo có thêm `warnings` ngang hàng với `data`; lỗi dùng `error` gồm `code`, `message`, `details`; HTTP 204 không có nội dung |

**Bảng PL.2: Mã lỗi HTTP dùng chung**

| **Mã HTTP** | **`error.code`** | **Khi nào** |
| :--- | :--- | :--- |
| 400 | `VALIDATION_ERROR` | Dữ liệu sai định dạng hoặc thiếu trường bắt buộc |
| 401 | `UNAUTHORIZED` | Chưa đăng nhập hoặc token hết hạn |
| 403 | `FORBIDDEN` | Không có quyền (ví dụ không thuộc nhóm) |
| 404 | `NOT_FOUND` | Không tìm thấy tài nguyên |
| 409 | `CONFLICT` | Khung giờ hệ thống xếp trùng lịch cố định (BR-01) hoặc dữ liệu bị trùng |
| 413 | `FILE_TOO_LARGE` | Tệp nạp vượt 5 MB (BR-05) |
| 422 | `FILE_INVALID` | Tệp sai định dạng hoặc có dòng không hợp lệ, kèm tối đa 20 dòng lỗi (BR-06) |
| 500 | `INTERNAL_ERROR` | Lỗi máy chủ |

**Bảng PL.3: Mã cảnh báo dùng chung**

| **Mã cảnh báo** | **Căn cứ** | **Khi nào trả về** |
| :--- | :--- | :--- |
| `FIXED_EVENT_OVERLAP` | BR-01 | Sự kiện cố định vừa tạo hoặc nạp bị chồng thời gian với sự kiện cố định sẵn có hoặc với sự kiện khác trong cùng tệp nạp; vẫn lưu thành công |
| `DEADLINE_PASSED` | BR-04 | Việc cần làm hoặc thẻ Kanban được lưu với hạn chót đã qua |
| `MEMBER_NO_FIXED_EVENTS` | U031 | Tìm giờ họp khi có thành viên chưa nhập sự kiện cố định nào trong khoảng tìm kiếm |
| `NO_TASKS_TO_SCHEDULE` | U021 | Gọi xếp lịch khi không có việc cần làm chưa hoàn thành; không tạo đề xuất |
| `NO_MAKEUP_SLOT` | BR-01, U022 | Báo lỡ nhưng không còn khung giờ bù trong 7 ngày, trước hạn chót; khung vẫn ghi nhận bỏ lỡ |

Đặc tả thiết kế M3 định nghĩa 46 endpoint chia theo 5 module (Bảng PL.4 đến Bảng PL.8), đồng bộ với ma trận truy vết 34 User Story ở Phụ lục C. Tại thời điểm khóa báo cáo M3 trên nhánh `main`, 44 endpoint đã được đăng ký trên router backend và 2 endpoint (`PATCH /api/users/me` ở Bảng PL.4, `POST /api/scheduler/replan` ở Bảng PL.6) đang ở mức thiết kế, chưa triển khai trên `main`. Cột Story dẫn chiếu User Story trong Báo cáo Yêu cầu (M2).

**Bảng PL.4: Endpoint module TV1 - Tài khoản và nhóm**

| **Phương thức và đường dẫn** | **Mô tả** | **Story** | **Quyền** |
| :--- | :--- | :--- | :--- |
| `POST /api/auth/register` | Đăng ký | US-01 | Công khai |
| `POST /api/auth/login` | Đăng nhập | US-02 | Công khai |
| `GET /api/users/me` | Lấy thông tin cá nhân | US-02, US-06 | Đã đăng nhập |
| `PATCH /api/users/me` | Cập nhật tên hiển thị *(thiết kế, chưa triển khai trên `main`)* | US-06 | Đã đăng nhập |
| `POST /api/groups` | Tạo nhóm | US-03 | Đã đăng nhập |
| `GET /api/groups` | Danh sách nhóm của tôi | US-03, US-07 | Đã đăng nhập |
| `GET /api/groups/{groupId}` | Chi tiết nhóm và danh sách thành viên | US-04, US-07 | Thành viên nhóm |
| `POST /api/groups/{groupId}/invite-link` | Lấy liên kết mời | US-04 | Trưởng nhóm |
| `POST /api/groups/{groupId}/invite-link/regenerate` | Tạo lại liên kết mời | US-04 | Trưởng nhóm |
| `GET /api/invitations/{token}` | Xem tên nhóm của liên kết mời | US-05 | Công khai |
| `POST /api/invitations/{token}/join` | Tham gia nhóm bằng liên kết mời | US-05 | Đã đăng nhập |
| `PUT /api/groups/{groupId}/leader` | Chuyển quyền Trưởng nhóm | US-07 | Trưởng nhóm |
| `POST /api/groups/{groupId}/leave` | Rời nhóm | US-07 | Thành viên nhóm |

**Bảng PL.5: Endpoint module TV2 - Lịch cá nhân và nạp lịch**

| **Phương thức và đường dẫn** | **Mô tả** | **Story** | **Quyền** |
| :--- | :--- | :--- | :--- |
| `GET /api/events` | Danh sách sự kiện cố định theo khoảng thời gian | US-10, US-13 | Chủ tài khoản |
| `POST /api/events` | Tạo sự kiện cố định thủ công | US-08 | Chủ tài khoản |
| `GET /api/events/{eventId}` | Chi tiết một sự kiện cố định | US-08 | Chủ tài khoản |
| `PATCH /api/events/{eventId}` | Cập nhật sự kiện cố định | US-13 | Chủ tài khoản |
| `DELETE /api/events/{eventId}` | Xóa sự kiện cố định | US-12 | Chủ tài khoản |
| `POST /api/events/import/ics` | Nạp lịch từ tệp iCalendar (.ics) | US-11 | Chủ tài khoản |
| `POST /api/events/import/csv` | Nạp lịch từ tệp bảng tính (.csv) | US-15 | Chủ tài khoản |
| `GET /api/tasks` | Danh sách việc cần làm | US-09, US-13 | Chủ tài khoản |
| `POST /api/tasks` | Tạo việc cần làm | US-09 | Chủ tài khoản |
| `GET /api/tasks/{taskId}` | Chi tiết một việc cần làm | US-09 | Chủ tài khoản |
| `PATCH /api/tasks/{taskId}` | Cập nhật hoặc đánh dấu hoàn thành việc cần làm | US-13, US-14 | Chủ tài khoản |
| `DELETE /api/tasks/{taskId}` | Xóa việc cần làm | US-12 | Chủ tài khoản |
| `GET /api/schedule/week` | Xem lịch tuần tổng hợp | US-10 | Chủ tài khoản |

Hai endpoint nạp lịch xử lý tệp trong một bước: router tiếp nhận body thô tối đa 10 MB để chừa phần bao `multipart/form-data`, tách tệp và trả `400 VALIDATION_ERROR` nếu thiếu tệp hoặc sai phần mở rộng; tầng service kiểm tra kích thước phần tệp đã tách theo ngưỡng 5.242.880 byte (`413 FILE_TOO_LARGE` nếu vượt), phân tích nội dung tệp (`422 FILE_INVALID` nếu có lỗi, từ chối toàn bộ) và quét trùng lịch (với sự kiện sẵn có trong CSDL lẫn giữa các sự kiện trong cùng tệp) trước khi mở một giao dịch duy nhất để ghi `imported_files` và lưu hàng loạt vào `fixed_events`, rồi trả `200 OK` kèm `warnings` nếu có trùng lịch.

**Bảng PL.6: Endpoint module TV3 - Xếp lịch tự động**

| **Phương thức và đường dẫn** | **Mô tả** | **Story** | **Quyền** |
| :--- | :--- | :--- | :--- |
| `POST /api/scheduler/auto-plan` | Tính đề xuất khung giờ học | US-17 | Chủ tài khoản |
| `POST /api/scheduler/confirm` | Chấp nhận hoặc từ chối lượt đề xuất, chọn khung giờ bù | US-18, US-20, US-21 | Chủ tài khoản |
| `POST /api/scheduler/missed-session` | Báo lỡ khung giờ học, nhận khung giờ bù | US-19, US-20 | Chủ tài khoản |
| `POST /api/scheduler/replan` | Đề xuất tái xếp lịch khi có việc phát sinh *(thiết kế, chưa triển khai trên `main`)* | US-21 | Chủ tài khoản |
| `POST /api/scheduler/completed-session` | Đánh dấu khung đã học xong | US-22 | Chủ tài khoản |

**Bảng PL.7: Endpoint module TV4 - Giờ chung và nhắc việc**

| **Phương thức và đường dẫn** | **Mô tả** | **Story** | **Quyền** |
| :--- | :--- | :--- | :--- |
| `POST /api/groups/{groupId}/meeting-slots/search` | Tìm khung giờ họp nhiều thành viên cùng rảnh nhất | US-23 | Người tổ chức họp |
| `POST /api/groups/{groupId}/meeting-proposals` | Chọn khung giờ và gửi lời mời họp | US-24 | Người tổ chức họp |
| `GET /api/groups/{groupId}/meeting-proposals` | Danh sách đề xuất buổi họp kèm trạng thái chung | US-27 | Thành viên nhóm (phạm vi theo vai trò) |
| `GET /api/groups/{groupId}/meeting-proposals/{proposalId}` | Chi tiết đề xuất họp và phản hồi từng thành viên | US-27 | Thành viên nhóm (phạm vi theo vai trò) |
| `POST /api/groups/{groupId}/meeting-proposals/{proposalId}/invitations/{invitationId}/respond` | Xác nhận hoặc từ chối lời mời họp | US-25, US-26 | Thành viên nhận lời mời |
| `GET /api/users/me/meeting-invitations` | Danh sách lời mời họp của cá nhân | US-25, US-26 | Chủ tài khoản |
| `PATCH /api/groups/{groupId}/members/{userId}/meeting-permission` | Bật hoặc tắt quyền tổ chức họp của thành viên | US-23, US-24 | Trưởng nhóm |
| `GET /api/users/me/reminders` | Danh sách nhắc việc sắp đến hạn và đã gửi | US-28 | Chủ tài khoản |

**Bảng PL.8: Endpoint module TV5 - Kanban và thống kê**

| **Phương thức và đường dẫn** | **Mô tả** | **Story** | **Quyền** |
| :--- | :--- | :--- | :--- |
| `GET /api/groups/{groupId}/cards` | Danh sách và lọc thẻ Kanban | US-29, US-32 | Thành viên nhóm |
| `POST /api/groups/{groupId}/cards` | Tạo thẻ Kanban | US-29 | Thành viên nhóm |
| `PATCH /api/groups/{groupId}/cards/{cardId}` | Sửa tên và hạn chót thẻ Kanban | US-34 | Người tạo thẻ hoặc Trưởng nhóm |
| `DELETE /api/groups/{groupId}/cards/{cardId}` | Xóa thẻ Kanban | US-34 | Người tạo thẻ hoặc Trưởng nhóm |
| `PATCH /api/groups/{groupId}/cards/{cardId}/status` | Chuyển cột trạng thái thẻ Kanban | US-30 | Thành viên nhóm |
| `PATCH /api/groups/{groupId}/cards/{cardId}/assignee` | Giao hoặc bỏ giao thẻ Kanban | US-31 | Trưởng nhóm |
| `GET /api/statistics/weekly` | Thống kê giờ học theo tuần | US-33 | Chủ tài khoản |

### Phụ lục B. Sơ đồ tuần tự và sơ đồ lớp tiêu biểu

Hình PL.1 là sơ đồ lớp tổng thể của 14 lớp thực thể nghiệp vụ, chỉ ghi tên lớp và quan hệ. Quan hệ nhiều-nhiều giữa `User` và `Group` đi qua lớp `GroupMember`; giữa `MeetingProposal` và `User` đi qua `MeetingInvitation`. Các quan hệ hợp thành ứng với khóa ngoại xóa dây chuyền (CASCADE) trong CSDL.

```mermaid
%%{init: {'theme': 'neutral'}}%%
classDiagram
direction TB
User "1" --> "0..*" GroupMember : tham gia
Group "1" *-- "1..*" GroupMember : gồm
Group "1" *-- "0..1" InvitationLink : có
User "1" --> "0..*" FixedEvent : sở hữu
User "1" --> "0..*" RecurringRule : sở hữu
User "1" --> "0..*" ImportedFile : nạp
User "1" --> "0..*" Task : sở hữu
RecurringRule "0..1" o-- "0..*" FixedEvent : sinh ra
ImportedFile "0..1" o-- "0..*" FixedEvent : nạp ra
User "1" --> "0..*" ScheduleProposal : nhận
User "1" --> "0..*" StudySlot : sở hữu
Task "0..1" o-- "0..*" StudySlot : chia thành
ScheduleProposal "0..1" o-- "0..*" StudySlot : đề xuất
StudySlot "0..1" *-- "0..*" ScheduleProposal : cần bù
StudySlot "0..1" --> "0..*" StudySlot : thay thế
Group "1" *-- "0..*" MeetingProposal : tổ chức
User "1" --> "0..*" MeetingProposal : tổ chức
MeetingProposal "1" *-- "0..*" MeetingInvitation : gửi
User "1" --> "0..*" MeetingInvitation : nhận
Task "1" *-- "0..*" Reminder : được nhắc
User "1" --> "0..*" Reminder : nhận
Group "1" *-- "0..*" KanbanCard : sở hữu
User "1" --> "0..*" KanbanCard : tạo
User "0..1" --> "0..*" KanbanCard : được giao
```

<p align="center"><em>Hình PL.1: Sơ đồ lớp tổng thể các thực thể nghiệp vụ của 5 module</em></p>

Bốn sơ đồ tuần tự rút gọn từ Hình PL.2 đến Hình PL.5 tóm tắt các bước chính và nhánh nghiệp vụ trọng yếu của 4 luồng cốt lõi: nạp thời khóa biểu (TV2), đề xuất và chấp nhận khung giờ học (TV3), tìm giờ rảnh chung (TV4) và cập nhật thẻ Kanban (TV5). Các sơ đồ đầy đủ kèm mọi nhánh phụ trợ và sơ đồ lớp chi tiết từng module được lưu tại mục 4 của báo cáo nguồn [docs/m3/0-M3-StudySync.md](./0-M3-StudySync.md).

```mermaid
%%{init: {'theme': 'neutral'}}%%
sequenceDiagram
autonumber
actor ND as Sinh viên
participant FE as Frontend
participant API as API
participant SVC as Service
participant DB as CSDL
ND->>FE: Chọn tệp .ics trên trang Nhập lịch
Note over FE: Chặn sớm sai phần mở rộng .ics hoặc vượt 5 MB (BR-05)
ND->>FE: Bấm "Tải lên và nạp thời khóa biểu"
FE->>API: POST /api/events/import/ics (multipart/form-data, body thô tối đa 10 MB)
API->>API: Xác thực JWT và tách phần tệp từ request
alt Chưa đăng nhập hoặc token hết hạn
API-->>FE: 401 UNAUTHORIZED
else Thiếu tệp hoặc sai phần mở rộng .ics
API-->>FE: 400 VALIDATION_ERROR
else Tách tệp hợp lệ
API->>SVC: importIcs(userId, fileBuffer, fileName)
alt fileBuffer.byteLength vượt 5.242.880 byte (BR-05)
SVC-->>API: 413 FILE_TOO_LARGE
API-->>FE: 413 FILE_TOO_LARGE
else Kích thước phần tệp hợp lệ
SVC->>SVC: Tạo Source Map, khử nếp gấp dòng và phân tích RFC 5545
alt Tệp rỗng, sai cấu trúc, lỗi thời gian, múi giờ hoặc tên vượt 200 ký tự (BR-06, BR-08)
SVC-->>API: 422 FILE_INVALID (tối đa 20 lỗi đầu kèm totalErrors)
API-->>FE: 422 FILE_INVALID
FE-->>ND: Từ chối toàn bộ tệp và hiển thị danh sách lỗi tại trang Nhập lịch
else Nội dung tệp hợp lệ
SVC->>DB: Truy vấn fixed_events trong khoảng bao phủ để quét trùng lịch
DB-->>SVC: Danh sách sự kiện sẵn có
SVC->>SVC: Kiểm tra trùng với lịch sẵn có và trùng nội bộ trong cùng tệp (BR-01)
Note over SVC,DB: Mở Database Transaction cho hai thao tác ghi
SVC->>DB: INSERT imported_files và BATCH INSERT fixed_events
DB-->>SVC: Commit giao dịch thành công
SVC-->>API: 200 OK { data, warnings? } (kèm FIXED_EVENT_OVERLAP nếu có trùng)
API-->>FE: 200 OK { data, warnings? }
FE-->>ND: Hiển thị kết quả và cảnh báo tại trang Nhập lịch
ND->>FE: Bấm "Xem trên lịch tuần" để quay về /calendar
end
end
end
```

<p align="center"><em>Hình PL.2: Sơ đồ tuần tự rút gọn nạp thời khóa biểu từ tệp iCalendar .ics (U014; chi tiết xem Hình 4.3a trong docs/m3/0-M3-StudySync.md)</em></p>

```mermaid
%%{init: {'theme': 'neutral'}}%%
sequenceDiagram
autonumber
actor ND as Sinh viên
participant FE as Frontend
participant API as API
participant SVC as Service và Engine
participant DB as CSDL
Note over ND,DB: Giai đoạn 1 - Đề xuất khung giờ học (U021)
ND->>FE: Bấm "Đề xuất xếp lịch"
FE->>API: POST /api/scheduler/auto-plan
API->>API: Xác thực JWT (401 nếu không hợp lệ)
API->>SVC: Yêu cầu xếp lịch (userId, thời điểm hiện tại)
SVC->>DB: Đọc tasks chưa hoàn thành, fixed_events và study_slots trong 7 ngày tới (BR-02)
DB-->>SVC: Danh sách việc và khoảng bận (UTC)
alt Không có việc cần làm chưa hoàn thành
SVC-->>API: Trả proposal null kèm cảnh báo NO_TASKS_TO_SCHEDULE
API-->>FE: 200 OK { data, warnings }
else Có việc cần xếp
SVC->>SVC: Sắp việc theo ưu tiên, hạn chót, độ khó và tìm khoảng trống 07:00-22:00 giờ VN (BR-01, BR-07)
Note over SVC,DB: Trong một giao dịch: lưu đề xuất ở trạng thái chờ, lịch tuần chưa đổi (BR-03)
SVC->>DB: Đánh dấu lượt pending cũ là outdated rồi ghi schedule_proposals (pending) và study_slots (proposed)
DB-->>SVC: Lượt đề xuất mới
SVC-->>API: Trả lượt đề xuất mới
API-->>FE: 200 OK { data.proposal }
FE-->>ND: Hiển thị các khung giờ đề xuất kèm nút Chấp nhận và Từ chối
end
Note over ND,DB: Giai đoạn 2 - Xác nhận áp dụng đề xuất (BR-03)
alt Sinh viên bấm Từ chối
ND->>FE: Bấm Từ chối
FE->>API: POST /api/scheduler/confirm (proposalId, action: reject)
API->>SVC: Từ chối đề xuất (cập nhật rejected và xóa khung proposed)
SVC-->>API: Xác nhận trạng thái rejected
API-->>FE: 200 OK (lịch tuần giữ nguyên)
else Sinh viên bấm Chấp nhận
ND->>FE: Bấm Chấp nhận
FE->>API: POST /api/scheduler/confirm (proposalId, action: accept)
API->>SVC: Khóa lượt đề xuất (SELECT ... FOR UPDATE) và kiểm tra lại với lịch mới nhất
alt Lượt không tồn tại hoặc thuộc tài khoản khác
SVC-->>API: Lỗi không tìm thấy (NOT_FOUND)
API-->>FE: 404 NOT_FOUND
else Lượt đã accepted trước đó
SVC-->>API: Trả kết quả đã lưu lần đầu (lũy đẳng)
API-->>FE: 200 OK { data }
else Lượt đã đóng, quá giờ hoặc lịch đã thay đổi (BR-01)
SVC-->>API: Lỗi xung đột (proposal_closed / proposal_expired / schedule_changed)
API-->>FE: 409 CONFLICT
else Mọi khung còn hợp lệ
SVC->>DB: Trong một giao dịch: đổi proposed sang scheduled, xóa khung cũ cần xếp lại, đặt lượt thành accepted
DB-->>SVC: Commit thành công
SVC-->>API: Trả danh sách khung đã lưu
API-->>FE: 200 OK { data }
FE-->>ND: Cập nhật lịch tuần với các khung Đã xếp
end
end
```

<p align="center"><em>Hình PL.3: Sơ đồ tuần tự rút gọn đề xuất và chấp nhận khung giờ học (U021; chi tiết xem Hình 4.4 trong docs/m3/0-M3-StudySync.md)</em></p>

```mermaid
%%{init: {'theme': 'neutral'}}%%
sequenceDiagram
autonumber
actor NTH as Người tổ chức họp
participant FE as Frontend
participant API as API
participant SVC as Service
participant DB as CSDL
NTH->>FE: Chọn khoảng ngày, thời lượng (30-900 phút) và bấm tìm giờ họp
FE->>API: POST /api/groups/{groupId}/meeting-slots/search
API->>API: Xác thực JWT (401) và kiểm tra ISO 8601 hậu tố Z, thời lượng (400, BR-07)
API->>SVC: Yêu cầu tìm giờ họp chung
SVC->>DB: Kiểm tra nhóm, vai trò và quyền tổ chức họp của userId (U036)
DB-->>SVC: Thông tin nhóm, danh sách thành viên và quyền
alt Không tìm thấy nhóm
SVC-->>API: Lỗi không tìm thấy nhóm (NOT_FOUND)
API-->>FE: 404 NOT_FOUND
else Không thuộc nhóm hoặc không có quyền tổ chức họp
SVC-->>API: Lỗi không đủ quyền (FORBIDDEN)
API-->>FE: 403 FORBIDDEN
else Nhóm có ít hơn 2 thành viên
SVC-->>API: Lỗi dữ liệu nghiệp vụ (VALIDATION_ERROR)
API-->>FE: 400 VALIDATION_ERROR
else Đủ điều kiện tìm giờ họp
Note over SVC,DB: BR-02 - Chỉ đọc user_id, starts_at, ends_at của fixed_events, không đọc tên hay chi tiết sự kiện
SVC->>DB: Truy vấn khoảng bận (UTC) của các thành viên trong khoảng tìm kiếm
DB-->>SVC: Danh sách khoảng bận (UTC)
SVC->>SVC: Dựng khung 07:00-22:00 giờ VN, tính giao khoảng rảnh (allFreeSlots) qua thư viện khoảng thời gian
opt Không có khung cả nhóm cùng rảnh
SVC->>SVC: Tính tối đa 10 partialSlots nhiều thành viên rảnh nhất kèm busyMembers[].displayName
end
SVC->>SVC: Chấm điểm giờ hành chính, khoảng đệm và xếp hạng (xem mục 5.2.5 trong docs/m3/0-M3-StudySync.md)
SVC-->>API: Trả danh sách khung giờ gợi ý kèm warnings nếu có
API-->>FE: 200 OK { data, warnings? } (kèm MEMBER_NO_FIXED_EVENTS nếu có thành viên chưa có sự kiện)
FE-->>NTH: Hiển thị khung giờ gợi ý theo giờ Việt Nam
end
```

<p align="center"><em>Hình PL.4: Sơ đồ tuần tự rút gọn tìm giờ rảnh chung của nhóm (U031; chi tiết xem Hình 4.6 trong docs/m3/0-M3-StudySync.md)</em></p>

```mermaid
%%{init: {'theme': 'neutral'}}%%
sequenceDiagram
autonumber
actor TVN as Thành viên nhóm
actor TN as Trưởng nhóm
participant FE as Frontend
participant API as API
participant SVC as Service
participant DB as CSDL
rect rgb(245, 248, 255)
Note over TVN,DB: Thao tác 1 - Chuyển cột trạng thái thẻ (U042)
TVN->>FE: Kéo thả hoặc chọn cột đích (todo, in_progress, done)
FE->>API: PATCH /api/groups/{groupId}/cards/{cardId}/status
API->>API: Xác thực JWT (401 nếu không hợp lệ)
API->>SVC: Chuyển trạng thái thẻ (userId, groupId, cardId, status)
SVC->>DB: Kiểm tra quyền thành viên nhóm và thẻ tồn tại
DB-->>SVC: Thông tin thành viên và thẻ
alt Không thuộc nhóm hoặc thẻ không tồn tại
SVC-->>API: Lỗi FORBIDDEN hoặc NOT_FOUND
API-->>FE: 403 FORBIDDEN hoặc 404 NOT_FOUND
else Hợp lệ (3 cột cố định, chuyển mọi hướng)
SVC->>DB: UPDATE kanban_cards SET status = newStatus, updated_at = now()
DB-->>SVC: Thẻ sau cập nhật
SVC-->>API: Trả thẻ sau cập nhật
API-->>FE: 200 OK { data }
FE-->>TVN: Hiển thị tại cột đích, sắp theo dueAt tăng dần
end
end
rect rgb(255, 250, 245)
Note over TN,DB: Thao tác 2 - Giao hoặc bỏ giao thẻ (U043)
TN->>FE: Chọn thành viên được giao hoặc Bỏ giao
FE->>API: PATCH /api/groups/{groupId}/cards/{cardId}/assignee
API->>API: Xác thực JWT (401 nếu không hợp lệ)
API->>SVC: Giao hoặc bỏ giao thẻ (userId, groupId, cardId, assignedToUserId)
SVC->>DB: Kiểm tra vai trò Trưởng nhóm và tư cách thành viên người nhận (nếu khác null)
DB-->>SVC: Vai trò người gọi và danh sách thành viên
alt Người gọi không phải Trưởng nhóm
SVC-->>API: Lỗi quyền Trưởng nhóm (FORBIDDEN)
API-->>FE: 403 FORBIDDEN
else Người nhận không thuộc nhóm
SVC-->>API: Lỗi không tìm thấy thành viên (NOT_FOUND)
API-->>FE: 404 NOT_FOUND
else Hợp lệ
SVC->>DB: UPDATE kanban_cards SET assigned_to_user_id = assignedToUserId, updated_at = now()
DB-->>SVC: Thẻ sau cập nhật
SVC-->>API: Trả thẻ đã cập nhật người nhận
API-->>FE: 200 OK { data }
FE-->>TN: Cập nhật người được giao trên thẻ
end
end
```

<p align="center"><em>Hình PL.5: Sơ đồ tuần tự rút gọn chuyển cột trạng thái (U042) và giao hoặc bỏ giao thẻ Kanban (U043; chi tiết xem Hình 4.8b trong docs/m3/0-M3-StudySync.md)</em></p>

### Phụ lục C. Ma trận truy vết yêu cầu

Bảng PL.9 truy vết đủ 34 User Story từ Báo cáo Yêu cầu (M2) tới Use Case, bảng dữ liệu (mục 4) và endpoint xử lý (Phụ lục A).

**Bảng PL.9: Truy vết từ User Story đến thiết kế**

| **Mã Story** | **Tóm tắt yêu cầu** | **Module** | **Use Case** | **Bảng dữ liệu liên quan** | **Endpoint xử lý** |
| :--- | :--- | :--- | :--- | :--- | :--- |
| US-01 | Đăng ký tài khoản sinh viên mới bằng họ tên, email và mật khẩu | TV1 | U001 | users | POST /api/auth/register |
| US-02 | Đăng nhập hệ thống (phiên 7 ngày) và đăng xuất an toàn | TV1 | U002 | users | POST /api/auth/login<br>GET /api/users/me (đăng xuất phía client) |
| US-03 | Tạo nhóm đồ án mới (tên tối đa 100 ký tự BR-08), tự động là Trưởng nhóm | TV1 | U003 | groups, group_members | POST /api/groups<br>GET /api/groups |
| US-04 | Tạo và tạo lại liên kết mời tham gia nhóm (hiệu lực 7 ngày) | TV1 | U004 | groups, group_members, invitation_links | GET /api/groups/{groupId}<br>POST /api/groups/{groupId}/invite-link<br>POST /api/groups/{groupId}/invite-link/regenerate |
| US-05 | Tham gia nhóm thông qua mã liên kết mời | TV1 | U005 | groups, group_members, invitation_links | GET /api/invitations/{token}<br>POST /api/invitations/{token}/join |
| US-06 | Cập nhật hồ sơ cá nhân (tên hiển thị, 1-100 ký tự BR-08) | TV1 | U006 | users | GET /api/users/me<br>PATCH /api/users/me *(thiết kế, chưa triển khai trên `main`)* |
| US-07 | Rời nhóm đồ án (yêu cầu chuyển quyền nếu là Trưởng nhóm) | TV1 | U007 | groups, group_members (liên quan meeting_invitations, kanban_cards) | POST /api/groups/{groupId}/leave<br>PUT /api/groups/{groupId}/leader |
| US-08 | Nhập thủ công sự kiện cố định (thời khóa biểu, lịch thi, ca làm thêm) | TV2 | U011 | fixed_events | POST /api/events<br>GET /api/events/{eventId} |
| US-09 | Thêm việc cần làm kèm hạn chót, độ khó, thời lượng ước tính | TV2 | U012 | tasks | POST /api/tasks<br>GET /api/tasks<br>GET /api/tasks/{taskId} |
| US-10 | Xem lịch tuần tổng hợp (sự kiện cố định, việc cần làm, khung giờ học) | TV2 | U013 | fixed_events, tasks, study_slots | GET /api/schedule/week<br>GET /api/events |
| US-11 | Nạp lịch từ tệp iCalendar (.ics) tự động | TV2 | U014 | fixed_events, imported_files, recurring_rules | POST /api/events/import/ics |
| US-12 | Xóa sự kiện cố định hoặc việc cần làm (CASCADE reminders, SET NULL study_slots) | TV2 | U011, U012 | fixed_events, tasks, study_slots, reminders, recurring_rules | DELETE /api/events/{eventId}<br>DELETE /api/tasks/{taskId} |
| US-13 | Sửa thông tin sự kiện cố định hoặc việc cần làm | TV2 | U011, U012 | fixed_events, tasks, study_slots | PATCH /api/events/{eventId}<br>PATCH /api/tasks/{taskId} |
| US-14 | Đánh dấu việc cần làm là đã hoàn thành | TV2 | U012 | tasks, study_slots | PATCH /api/tasks/{taskId} |
| US-15 | Nạp lịch từ tệp bảng tính (.csv) | TV2 | U015 | fixed_events, imported_files, recurring_rules | POST /api/events/import/csv |
| US-16 | Nhập thời khóa biểu từ ảnh chụp (Tính năng mở rộng, ưu tiên Could) | TV2 | Chưa có (Could) | Chưa thiết kế (mức Could, ngoài phạm vi v0.1) | Chưa thiết kế (mức Could, ngoài phạm vi v0.1) |
| US-17 | Đề xuất khung giờ học tự động dựa trên việc cần làm, độ khó và khoảng rảnh | TV3 | U021 | tasks, fixed_events, schedule_proposals, study_slots | POST /api/scheduler/auto-plan |
| US-18 | Chấp nhận hoặc từ chối đề xuất khung giờ học (BR-03) | TV3 | U021 | schedule_proposals, study_slots | POST /api/scheduler/confirm |
| US-19 | Báo lỡ buổi học đã xếp trên lịch | TV3 | U022 | study_slots, schedule_proposals, fixed_events | POST /api/scheduler/missed-session |
| US-20 | Nhận các khung giờ học bù không đè lịch cố định cho buổi đã lỡ | TV3 | U022 | study_slots, fixed_events, schedule_proposals | POST /api/scheduler/missed-session<br>POST /api/scheduler/confirm |
| US-21 | Tái xếp khung giờ học khi có sự kiện/việc phát sinh | TV3 | U023 | tasks, fixed_events, schedule_proposals, study_slots | POST /api/scheduler/replan *(thiết kế, chưa triển khai trên `main`)*<br>POST /api/scheduler/confirm |
| US-22 | Đánh dấu một buổi học đã xếp là đã học xong | TV3 | U024 | study_slots | POST /api/scheduler/completed-session |
| US-23 | Tìm các khung giờ họp nhiều thành viên cùng rảnh nhất (BR-02) | TV4 | U031, U036 | groups, group_members, fixed_events, users | POST /api/groups/{groupId}/meeting-slots/search<br>PATCH /api/groups/{groupId}/members/{userId}/meeting-permission |
| US-24 | Chọn khung giờ và gửi lời mời họp đến toàn nhóm | TV4 | U032, U036 | meeting_proposals, meeting_invitations, group_members | POST /api/groups/{groupId}/meeting-proposals<br>PATCH /api/groups/{groupId}/members/{userId}/meeting-permission |
| US-25 | Xem danh sách và xác nhận tham dự lời mời họp | TV4 | U033 | meeting_proposals, meeting_invitations, group_members | POST /api/groups/{groupId}/meeting-proposals/{proposalId}/invitations/{invitationId}/respond<br>GET /api/users/me/meeting-invitations |
| US-26 | Từ chối lời mời họp nhóm | TV4 | U033 | meeting_proposals, meeting_invitations, group_members | POST /api/groups/{groupId}/meeting-proposals/{proposalId}/invitations/{invitationId}/respond<br>GET /api/users/me/meeting-invitations |
| US-27 | Xem trạng thái xác nhận / từ chối của các thành viên trong cuộc họp | TV4 | U034 | meeting_proposals, meeting_invitations, group_members, users | GET /api/groups/{groupId}/meeting-proposals<br>GET /api/groups/{groupId}/meeting-proposals/{proposalId} |
| US-28 | Nhận thông báo nhắc việc cần làm chưa hoàn thành sắp đến hạn | TV4 | U035 | reminders, tasks | GET /api/users/me/reminders |
| US-29 | Tạo thẻ Kanban trong nhóm (tên BR-08, hạn chót BR-04, không duration) | TV5 | U041 | kanban_cards, group_members | POST /api/groups/{groupId}/cards<br>GET /api/groups/{groupId}/cards |
| US-30 | Chuyển thẻ Kanban giữa 3 cột trạng thái cố định (todo, in_progress, done) | TV5 | U042 | kanban_cards, group_members | PATCH /api/groups/{groupId}/cards/{cardId}/status |
| US-31 | Phân công (giao hoặc hủy giao) thẻ Kanban cho thành viên nhóm | TV5 | U043 | kanban_cards, group_members, users | PATCH /api/groups/{groupId}/cards/{cardId}/assignee |
| US-32 | Lọc thẻ Kanban theo người được giao (assigneeId hoặc unassigned) | TV5 | U044 | kanban_cards, group_members | GET /api/groups/{groupId}/cards |
| US-33 | Xem biểu đồ thống kê tổng số giờ đã học theo tuần | TV5 | U045 | study_slots (status = 'studied', TV3) | GET /api/statistics/weekly |
| US-34 | Sửa thông tin (tên, hạn chót) hoặc xóa thẻ Kanban | TV5 | U046 | kanban_cards, group_members | PATCH /api/groups/{groupId}/cards/{cardId}<br>DELETE /api/groups/{groupId}/cards/{cardId} |

### Phụ lục D. Tóm tắt chiến lược kiểm thử hệ thống

Kiểm thử nhằm xác minh 33 trên 34 User Story thuộc phạm vi phát hành (trừ US-16 mức Could, nhập thời khóa biểu từ ảnh chụp), 8 quy định nghiệp vụ BR-01 đến BR-08 và 2 kịch bản demo. Ngoài phạm vi gồm kiểm thử tự động cho US-16, kiểm thử tải và kiểm thử tương thích đa trình duyệt diện rộng. Mọi ca kiểm thử chỉ dùng dữ liệu giả. Theo nguyên tắc kiểm thử của nhóm, thời điểm hiện tại được truyền tường minh vào hàm thuần ở tầng Unit và cần được cố định bằng giả lập đối tượng `Date` ở tầng Integration và Frontend (tầng Unit đã áp dụng thống nhất; một số ca Integration và Frontend trên `main` vẫn đang chuẩn hóa để loại bỏ hoàn toàn phụ thuộc ngày chạy thực tế).

**Bảng PL.10: Các cấp độ kiểm thử và công cụ**

| **Cấp độ** | **Công cụ** | **Phạm vi** | **Môi trường** |
| :--- | :--- | :--- | :--- |
| Unit (backend) | Vitest, `@vitest/coverage-v8` | Thư viện khoảng thời gian, bộ kiểm tra dữ liệu (BR-07, BR-08), bộ phân tích tệp `.ics`/`.csv` (BR-05, BR-06), middleware xác thực, kiểm tra quyền nhóm, Entity, bộ xếp lịch TV3 và bộ tìm giờ chung TV4 | Chạy cục bộ không cần CSDL và tự động trên GitHub Actions |
| Frontend (thành phần giao diện) | Vitest, React Testing Library, jsdom | Thành phần React có trạng thái và logic nghiệp vụ, quy đổi giờ Việt Nam, xử lý lỗi API | Chạy cục bộ và tự động trên GitHub Actions |
| Integration (API và CSDL) | Vitest, Supertest, PostgreSQL kiểm thử | Từ Route, Middleware, Controller, Service tới PostgreSQL thật; 10 kịch bản `API-IT-01` đến `API-IT-10` | CSDL kiểm thử riêng qua `TEST_DATABASE_URL`, lệnh `npm run test:integration` |
| End-to-End (E2E) | Playwright | 2 kịch bản demo: `E2E-01` tìm giờ họp nhóm, `E2E-02` tái xếp lịch khi bỏ lỡ buổi học | Bản dựng cục bộ giống môi trường chạy thật, nghiệm thu trên môi trường chạy thật |

Quy trình tích hợp liên tục (Continuous Integration, CI) trên GitHub Actions chạy khi có Pull Request hoặc push vào nhánh `main`, thực hiện lần lượt `npm ci`, `npm run lint`, `npm run build`, `npm test` cho cả backend và frontend; Pull Request không đạt bước nào sẽ bị chặn merge.

Bộ ca kiểm thử gồm 193 ca (`TC-01` đến `TC-193`): 158 ca nền ánh xạ với 64 nhóm ca `TS-01` đến `TS-64` và 6 kịch bản liên module, cùng 35 ca mở rộng cho 2 kịch bản E2E và các ca biên của TV3, TV4. Bảng PL.11 tóm tắt cách kiểm thử từng quy định nghiệp vụ.

**Bảng PL.11: Ma trận kiểm thử quy định nghiệp vụ**

| **Mã BR** | **Mức** | **Module** | **Nhóm ca** | **Kịch bản trọng tâm** |
| :--- | :--- | :--- | :--- | :--- |
| BR-01 | Blocker | TV2, TV3 | `TS-01` đến `TS-09g` | Khoảng giao nhau là trùng, khoảng nối tiếp không trùng; bộ xếp lịch không đè lịch cố định; nhập tay hoặc nạp tệp có sự kiện chồng nhau vẫn lưu kèm `FIXED_EVENT_OVERLAP` |
| BR-02 | Blocker | TV1, TV4, TV5 | `TS-10` đến `TS-14e` | 401 khi thiếu hoặc sai JWT; 403 với người ngoài nhóm hoặc chưa được ủy quyền; API tìm giờ họp không trả tên, loại, địa điểm, ghi chú của sự kiện |
| BR-03 | High | TV3 | `TS-15` đến `TS-19d` | Đề xuất chưa xác nhận không hiện trên lịch tuần; từ chối giữ nguyên lịch; xác nhận lặp không lưu trùng; 409 khi lịch đổi, đề xuất quá giờ hoặc đã đóng |
| BR-04 | High | TV2, TV4, TV5 | `TS-20` đến `TS-25e` | Thiếu hạn chót bị từ chối (400); hạn chót đã qua vẫn lưu kèm `DEADLINE_PASSED`; thời lượng việc cần làm mặc định 60 phút; thẻ Kanban không nhận thời lượng |
| BR-05 | High | TV2 | `TS-26a` đến `TS-31` | Chấp nhận tệp đúng 5.242.880 byte; từ chối tệp 5.242.881 byte với 413 và không ghi bản ghi nào; giao diện chặn sớm tệp quá 5 MB |
| BR-06 | High | TV2 | `TS-32` đến `TS-41c` | Tệp rỗng, sai mã hóa, thiếu trường bắt buộc, thời gian kết thúc không sau thời gian bắt đầu hoặc tên quá 200 ký tự bị từ chối toàn bộ (422); trả tối đa 20 lỗi đầu kèm `totalErrors` và đúng số dòng gốc |
| BR-07 | High | TV2, TV3, TV4, TV5 | `TS-42` đến `TS-51c` | Chỉ nhận ISO 8601 hậu tố `Z`, từ chối offset; lưu UTC không phụ thuộc múi giờ máy chủ; 06:30 giờ Việt Nam lưu thành 23:30Z hôm trước; thống kê tuần và mốc nhắc việc tính đúng ranh giới ngày |
| BR-08 | High | TV1, TV2, TV4, TV5 | `TS-52` đến `TS-64` | Chuẩn hóa NFC, cắt khoảng trắng hai đầu rồi đếm ký tự; kiểm tra biên 1, 100, 101 ký tự (tên nhóm, tên hiển thị) và 1, 200, 201 ký tự (việc cần làm, sự kiện cố định, đề xuất họp, thẻ Kanban); ràng buộc tương ứng ở CSDL |

Sáu kịch bản tích hợp liên module tại Bảng PL.12 kiểm tra tính nhất quán giữa các module dùng chung dữ liệu.

**Bảng PL.12: Kịch bản kiểm thử tích hợp liên module**

| **Mã** | **Module** | **Luồng được xác minh** |
| :--- | :--- | :--- |
| IT-01 | TV1, TV2, TV3 | Tạo sự kiện cố định và việc cần làm, gọi xếp lịch, xác nhận đề xuất và kiểm tra lịch tuần |
| IT-02 | TV2, TV3 | Báo lỡ khung giờ học, nhận tối đa 2 khung bù không trùng lịch cố định và chọn 1 khung (kịch bản demo 2) |
| IT-03 | TV1, TV2, TV4 | Nhóm 5 thành viên nạp `.ics`, Trưởng nhóm tìm giờ họp bảo đảm BR-02, gửi lời mời và theo dõi phản hồi (kịch bản demo 1) |
| IT-04 | TV1, TV2, TV3, TV5 | Tạo, giao, chuyển cột, lọc, sửa, xóa thẻ Kanban; đánh dấu khung đã học, xóa việc gốc và đối chiếu thống kê tuần |
| IT-05 | TV2 | Toàn chu trình nạp tệp: biên 5 MB, vượt 5 MB (413), cảnh báo trùng lịch, từ chối toàn bộ (422) và giới hạn 20 dòng lỗi |
| IT-06 | TV1, TV4, TV5 | Vòng đời tài khoản và nhóm: đăng ký, liên kết mời, tham gia, chuyển quyền, rời nhóm gỡ giao thẻ và xóa nhóm |

Lỗi phát hiện được ghi nhận thành Issue nhãn `bug` theo 4 mức: Blocker (vi phạm BR-01, BR-02 hoặc hỏng kịch bản demo, sửa trong ngày), High (vi phạm BR-03 đến BR-08, sửa trong Sprint hiện tại), Normal và Low. Một đợt phát hành đạt khi 100% ca mức Blocker và High đạt, không còn lỗi Blocker hoặc High đang mở, độ bao phủ unit test của backend đạt tối thiểu 70% số dòng, cả 8 quy định nghiệp vụ có ca đạt và 2 kịch bản E2E chạy thành công.

---

## Tài liệu tham khảo

<!--
Định dạng theo Template 15:
<STT>. <Tên tác giả>. (<Năm>). *<Tên tài liệu>*. Truy cập <ngày>, từ <Đường dẫn>
-->

---

## Ghi chú sử dụng AI

<!--
Định dạng theo Template 15 (nếu có):
<Công cụ>, truy cập <ngày>, prompt: "<prompt>", dùng hỗ trợ viết mục <số mục> trong báo cáo, AI đưa ra các gợi ý, sinh viên chọn lọc và đưa vào báo cáo.
-->
