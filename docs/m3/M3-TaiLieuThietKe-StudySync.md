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

### 5.1 Nguyên tắc thiết kế và hệ thống giao diện

<!--
Phụ trách: Issue #177 — Hưng (@Neqqipy) | Reviewer: Kiên (@tkien-ngdinh)
Dải đánh số quy ước:
- Bảng: Bảng 5.1 – Bảng 5.x (Design Tokens, bảng màu, hệ thống chữ, khoảng cách)
Nội dung yêu cầu:
- Tinh gọn từ Mục 6.1 của docs/m3/0-M3-StudySync.md, đúng thuật ngữ Template 15.
-->

### 5.2 Kiến trúc điều hướng và ánh xạ màn hình với Use Case

<!--
Phụ trách: Issue #177 — Hưng (@Neqqipy) | Reviewer: Kiên (@tkien-ngdinh)
Dải đánh số quy ước:
- Bảng: Tiếp nối dải Bảng 5.x (bảng ánh xạ màn hình chính ↔ Use Case / User Story)
Nội dung yêu cầu:
- Tổng hợp kiến trúc điều hướng 6 màn hình chính của StudySync và bảng ánh xạ Use Case.
-->

### 5.3 Thiết kế các màn hình chính

<!--
Phụ trách: Issue #177 — Hưng (@Neqqipy) | Reviewer: Kiên (@tkien-ngdinh)
Dải đánh số quy ước:
- Hình: Hình 5.1 – Hình 5.12 (tương ứng 12 ảnh ./images/hinh-6.1.png đến ./images/hinh-6.12.png)
Nội dung yêu cầu:
- Kế thừa 12 ảnh minh họa từ Mục 6.2 của docs/m3/0-M3-StudySync.md; kiểm tra mô tả luồng UI TV2 khớp 100% luồng nạp lịch 1 bước importIcs sau PR #184.
-->

### 5.4 Trạng thái đặc biệt

<!--
Phụ trách: Issue #177 — Hưng (@Neqqipy) | Reviewer: Kiên (@tkien-ngdinh)
Dải đánh số quy ước:
- Bảng: Tiếp nối dải Bảng 5.x (nếu trình bày dạng bảng trạng thái Empty, Loading, Error, Edge)
Nội dung yêu cầu:
- Tinh gọn từ Mục 6.3 của docs/m3/0-M3-StudySync.md.
-->

---

## Phụ lục kỹ thuật

### Phụ lục A. Tóm tắt đặc tả API

<!--
Phụ trách: Issue #177 — Hưng (@Neqqipy) | Reviewer: Kiên (@tkien-ngdinh)
Dải đánh số quy ước:
- Bảng: Bảng PL.1 – Bảng PL.x (tóm tắt endpoint API theo 5 module và mã lỗi dùng chung, khớp luồng nạp lịch 1 bước)
-->

### Phụ lục B. Sơ đồ tuần tự và sơ đồ lớp tiêu biểu

<!--
Phụ trách: Issue #177 — Hưng (@Neqqipy) | Reviewer: Kiên (@tkien-ngdinh)
Dải đánh số quy ước:
- Hình: Hình PL.1 – Hình PL.x (sơ đồ tuần tự và sơ đồ lớp đại diện dẫn chiếu từ Mục 4 của docs/m3/0-M3-StudySync.md)
-->

### Phụ lục C. Ma trận truy vết yêu cầu

<!--
Phụ trách: Issue #177 — Hưng (@Neqqipy) | Reviewer: Kiên (@tkien-ngdinh)
Dải đánh số quy ước:
- Bảng: Tiếp nối dải Bảng PL.x (ma trận truy vết 34 User Story rút gọn từ Mục 9 của docs/m3/0-M3-StudySync.md)
-->

### Phụ lục D. Tóm tắt chiến lược kiểm thử hệ thống

<!--
Phụ trách: Issue #177 — Hưng (@Neqqipy) | Reviewer: Kiên (@tkien-ngdinh)
Dải đánh số quy ước:
- Bảng: Tiếp nối dải Bảng PL.x (tóm tắt phân tầng kiểm thử, ma trận BR/biên và ca kiểm thử từ Mục 10 của docs/m3/0-M3-StudySync.md)
-->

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
