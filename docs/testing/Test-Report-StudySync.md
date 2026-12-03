**TRƯỜNG ĐẠI HỌC KHOA HỌC TỰ NHIÊN, ĐHQG-HCM**  
**KHOA CÔNG NGHỆ THÔNG TIN – BỘ MÔN CÔNG NGHỆ PHẦN MỀM**  
**MÔN HỌC: NHẬP MÔN CÔNG NGHỆ PHẦN MỀM**  

<p align="center">
  <img src="./images/logo-truong.png" alt="Logo Trường Đại học Khoa học Tự nhiên, ĐHQG-HCM" width="90">
</p>

---

# TÀI LIỆU KIỂM THỬ (M5)

**Đồ án:** StudySync – Ứng dụng hỗ trợ quản lý lịch học và tối ưu thời gian cho sinh viên  
**Nhóm thực hiện:** Nhóm 04  
**Mã số sinh viên:** 24120143 – 24120195 – 24120226 – 24120319 – 24120404  

---

## Mục lục

- [Giới thiệu tài liệu kiểm thử](#giới-thiệu-tài-liệu-kiểm-thử)
- [Kế hoạch kiểm thử (Test plan)](#kế-hoạch-kiểm-thử-test-plan)
- [1. Bảng đánh giá thành viên](#1-bảng-đánh-giá-thành-viên)
- [2. Test case](#2-test-case)
  - [2.1 Danh sách các test case](#21-danh-sách-các-test-case)
  - [2.2 Đặc tả các test case](#22-đặc-tả-các-test-case)
    - [2.2.1 Test case 1](#221-test-case-1)
    - [2.2.2 Test case 2](#222-test-case-2)
    - [2.2.3 Test case 3](#223-test-case-3)
    - [2.2.4 Test case 4](#224-test-case-4)
    - [2.2.5 Test case 5](#225-test-case-5)
    - [2.2.6 Test case 6](#226-test-case-6)
    - [2.2.7 Test case 7](#227-test-case-7)
    - [2.2.8 Test case 8](#228-test-case-8)
    - [2.2.9 Test case 9](#229-test-case-9)
    - [2.2.10 Test case 10](#2210-test-case-10)

---

## Giới thiệu tài liệu kiểm thử

Tài liệu kiểm thử (M5) trình bày kế hoạch kiểm thử rút gọn và các test case cốt lõi của hệ thống StudySync. Kế hoạch kiểm thử được trích từ hai tài liệu kỹ thuật của nhóm là chiến lược kiểm thử hệ thống ([`strategy.md`](./strategy.md)) và bộ kịch bản kiểm thử tích hợp API ([`integration-tests.md`](./integration-tests.md)). Danh sách đầy đủ 158 test case (`TC-01` đến `TC-158`) cùng kết quả chạy được quản lý ở tab Test case trên Google Sheets theo dõi của nhóm; tài liệu này chỉ chọn ra 28 test case cốt lõi (Mục 2.1) và đặc tả chi tiết 10 test case quan trọng nhất (Mục 2.2).

Quy ước trong tài liệu:

- Mã `TC-xx` là mã test case trên tab Test case của Google Sheets; mã `API-IT-xx` là mã kịch bản trong `backend/tests/integration/api.test.ts`; mã `IT-xx` là mã kịch bản tích hợp trong mục 7 của `strategy.md`.
- Mã use case `Uxxx` và mã user story `US-xx` lấy theo ma trận truy vết yêu cầu ([`traceability-matrix.md`](../traceability-matrix.md)).
- Thời gian ghi theo giờ Việt Nam (UTC+7); giá trị gửi qua API ghi theo ISO 8601 hậu tố `Z` (BR-07).

---

## Kế hoạch kiểm thử (Test plan)

### Mục tiêu

Kiểm thử nhằm xác minh hệ thống đáp ứng 33 trên 34 user story thuộc phạm vi phát hành v0.1 đến v0.3 của Báo cáo Yêu cầu (M2), tuân thủ 8 quy định nghiệp vụ BR-01 đến BR-08 và chạy trọn vẹn 2 tình huống demo: tìm giờ họp nhóm (Demo 1) và tái xếp lịch khi bỏ lỡ buổi học (Demo 2).

### Phạm vi

- **Trong phạm vi:** backend của 5 module TV1 đến TV5 (thư viện khoảng thời gian, middleware xác thực JWT, kiểm tra quyền nhóm, bộ kiểm tra dữ liệu đầu vào), các thành phần giao diện React có logic nghiệp vụ, toàn bộ nhóm endpoint REST API và 2 kịch bản End-to-End (E2E).
- **Ngoài phạm vi:** US-16 nhập thời khóa biểu từ ảnh chụp (mức Could, hoãn kiểm thử tự động; tab Test case vẫn giữ sẵn 3 ca thiết kế `TC-06`, `TC-28`, `TC-83`), kiểm thử tải và kiểm thử tương thích trình duyệt diện rộng (chỉ kiểm thử trực quan trên Google Chrome máy tính và Safari, Chrome trên điện thoại).

### Các tầng kiểm thử

Nhóm tổ chức kiểm thử theo 4 tầng, mỗi tầng ứng với một nhãn phân loại trong tab Test case (xem Bảng KH.1).

**Bảng KH.1: Các tầng kiểm thử, công cụ và phạm vi**

| **Tầng** | **Nhãn trên Sheets** | **Công cụ** | **Phạm vi** |
| :--- | :--- | :--- | :--- |
| Unit Test (backend) | `[Unit - Vitest]` | Vitest, `@vitest/coverage-v8` | Hàm thuần, Entity, Service, validator BR-07 và BR-08, bộ phân tích tệp `.ics`/`.csv` (BR-05, BR-06), middleware xác thực và phân quyền, engine xếp lịch TV3, logic tìm giờ chung TV4 |
| Frontend Test (thành phần giao diện) | `[UI - RTL]` | Vitest, React Testing Library, jsdom | `ImportFileForm`, `WeekCalendar`, `EventForm`, `TaskForm`, `ProposalConfirmModal`, `KanbanBoard`, `MeetingSlotPicker`; quy đổi giờ Việt Nam, chặn lỗi đầu vào tại biểu mẫu |
| Integration Test (API và CSDL) | `[API - Supertest]`, `[Scenario - API]` | Vitest, Supertest, PostgreSQL kiểm thử | Từ Route, Middleware, Controller, Service đến PostgreSQL thật; 10 kịch bản `API-IT-01` đến `API-IT-10` |
| End-to-End Test | `[Scenario]` | Playwright | `E2E-01` tìm giờ họp nhóm, `E2E-02` tái xếp lịch khi bỏ lỡ buổi học |

### Môi trường và dữ liệu kiểm thử

**Bảng KH.2: Môi trường kiểm thử**

| **Môi trường** | **Mục đích** | **Dữ liệu** |
| :--- | :--- | :--- |
| Cục bộ (máy cá nhân) | Chạy Unit, Frontend và Integration Test hằng ngày | Dữ liệu giả; Integration Test dùng CSDL PostgreSQL riêng qua biến `TEST_DATABASE_URL` (tên CSDL kết thúc `_test`, không bao giờ trỏ tới Supabase) |
| Tích hợp liên tục (GitHub Actions) | Chạy `lint`, `build`, `npm test` cho mỗi Pull Request vào `main`; job Integration Test riêng với PostgreSQL service đang ở mức đề xuất | Dữ liệu giả do test tự tạo |
| Môi trường chạy thật | Kiểm thử hệ thống và kiểm thử chấp nhận ở Tuần 9 | Dữ liệu giả quy mô thực tế (5 người dùng, 2 nhóm, lịch 1 tháng) |

Không dùng thời khóa biểu thật của bạn học. Ở tầng Unit, thời điểm hiện tại được truyền tường minh vào hàm (tham số `now`); ở tầng Integration chỉ giả đối tượng `Date` bằng `vi.useFakeTimers({ toFake: ['Date'] })`. Với các điều kiện so sánh bằng `now()` của PostgreSQL (ví dụ hạn 7 ngày của liên kết mời), kịch bản cập nhật trực tiếp cột thời gian trong CSDL kiểm thử. Bộ test tích hợp dùng tuần mẫu Thứ Hai 07/01/2030 đến Chủ Nhật 13/01/2030 để không lệch với đồng hồ của PostgreSQL.

### Tiêu chí hoàn thành kiểm thử (Definition of Done)

Hoạt động kiểm thử cho một bản phát hành được coi là hoàn thành khi đạt đủ các điều kiện sau:

1. 100% test case mức Blocker và High đạt Pass.
2. Không còn lỗi mức Blocker hoặc High đang mở.
3. Độ bao phủ dòng lệnh của unit test trên `backend/src/` đạt tối thiểu 70% (ngưỡng đề xuất, chờ nhóm chốt và cập nhật `vitest.config.mts`).
4. Mỗi quy định BR-01 đến BR-08 có ít nhất 1 test case Pass ở mỗi tầng có áp dụng.
5. 2 kịch bản E2E chạy trọn vẹn trên bản dựng cục bộ và trên môi trường chạy thật.
6. Kết quả chạy đã được đồng bộ vào tab Test case trên Google Sheets.

Lỗi phát hiện khi kiểm thử được tạo GitHub Issue nhãn `bug`, ghi rõ môi trường, các bước tái hiện, kết quả mong đợi, kết quả thực tế, mức độ lỗi (Blocker, High, Normal, Low), mã test case và mã quy định nghiệp vụ liên quan.

### Tình trạng thực hiện tại thời điểm dựng khung

- Tab Test case: 158 test case, tất cả đang ở trạng thái Chưa chạy (bản xuất Google Sheets ngày 03/12/2026).
- Integration Test: lần chạy ngày 30/11/2026 trên commit `7ba7d6e` đạt 19/20 ca Pass; ca còn lại thuộc `API-IT-08` trả `404` do chưa có `PATCH /api/users/me`. Endpoint này đã được bổ sung ở PR #229 (03/12/2026), cần chạy lại `API-IT-08` để cập nhật kết quả.
- Unit Test backend tại mốc nghiệm thu Release v0.1 (`9a39ae8`, 02/12/2026): 598/598 test Pass.

---

## 1. Bảng đánh giá thành viên

Mức độ đóng góp của các thành viên Nhóm 04 trong giai đoạn kiểm thử được tổng hợp tại Bảng 1.1.

**Bảng 1.1: Đánh giá mức độ đóng góp của các thành viên Nhóm 04**

| **MSSV** | **Họ Tên** | **% đóng góp (tối đa 100%)** | **Chữ ký** |
| --- | --- | --- | --- |
| 24120195 | Nguyễn Đình Trung Kiên | 100% | <img src="../m3/images/signatures/kien.jpg" alt="Chữ ký Nguyễn Đình Trung Kiên" width="130"> |
| 24120404 | Trịnh Nguyễn Huỳnh Nhi | 100% | <img src="../m3/images/signatures/nhi.png" alt="Chữ ký Trịnh Nguyễn Huỳnh Nhi" width="130"> |
| 24120226 | Lê Huỳnh Anh Thư | 100% | <img src="../m3/images/signatures/thu.jpg" alt="Chữ ký Lê Huỳnh Anh Thư" width="130"> |
| 24120143 | Đỗ Quỳnh Anh Thư | 100% | <img src="../m3/images/signatures/thu.png" alt="Chữ ký Đỗ Quỳnh Anh Thư" width="130"> |
| 24120319 | Đào Ngọc Hưng | 100% | <img src="../m3/images/signatures/hung.PNG" alt="Chữ ký Đào Ngọc Hưng" width="130"> |

<!--
Nguồn Mục 1:
- MSSV, họ tên, thứ tự dòng: Bảng 1.1 của docs/m3/M3-TaiLieuThietKe-StudySync.md.
- % đóng góp: tab Đóng góp của Google Sheets Tracking (bản xuất 03/12/2026): cả 5 người 0 lần vi phạm, 100%.
- Chữ ký: dùng lại ảnh ở docs/m3/images/signatures/ (thu.jpg = Lê Huỳnh Anh Thư, thu.png = Đỗ Quỳnh Anh Thư).
Cập nhật lại % đóng góp từ tab Đóng góp ngay trước khi nộp M5.
-->

---

## 2. Test case

### 2.1 Danh sách các test case

Bảng 2.1 liệt kê 28 test case cốt lõi gồm 21 kịch bản (19 test case nhãn `[Scenario]` trên Sheets và 2 kịch bản tích hợp bổ sung `API-IT-09`, `API-IT-10`) cùng 7 ca biên, giao diện và chống thao tác lặp cho BR-05 đến BR-08 và module TV4.

**Bảng 2.1: Danh sách 28 test case cốt lõi**

| **STT** | **Tên test case** | **Đối tượng test** | **Ý nghĩa** |
| :---: | :--- | :--- | :--- |
| 1 | `TC-57` Không xếp khung giờ học đề xuất, khung giờ bù và tái xếp đè lên sự kiện cố định | Engine xếp lịch TV3 (U021, U022, U023) | Bảo đảm BR-01 ở mức thuật toán cho cả 3 luồng xếp lịch |
| 2 | `TC-58` Hai khoảng nối tiếp `[07:30, 09:30)` và `[09:30, 11:00)` không tính là trùng | Thư viện khoảng thời gian, engine TV3 | Kiểm tra biên nửa mở của BR-01, tránh bỏ phí khoảng rảnh sát sự kiện |
| 3 | `TC-59` Lịch kín hoặc không đủ khoảng trống trước hạn chót | Engine xếp lịch TV3 | Engine không xếp ép đè lịch cố định khi không còn chỗ (BR-01) |
| 4 | `TC-85` Lịch trống và lịch trùng một phần | Engine xếp lịch TV3 | Engine chỉ xếp vào phần không giao với sự kiện cố định (BR-01) |
| 5 | `TC-60` Nhập tay 2 sự kiện cố định chồng nhau | `POST /api/events` (TV2) | Vẫn lưu kèm cảnh báo `FIXED_EVENT_OVERLAP` và gộp khoảng bận (BR-01) |
| 6 | `TC-61` Chặn lộ tên, loại, địa điểm, ghi chú sự kiện riêng tư khi tìm giờ họp | `POST /api/groups/{groupId}/meeting-slots/search` (TV4) | Bảo đảm BR-02 trên API tìm giờ họp chung |
| 7 | `TC-62` Chặn lộ chi tiết sự kiện riêng tư khi gửi và xem lời mời họp | API đề xuất và lời mời họp (TV4) | Bảo đảm BR-02 trên luồng lời mời |
| 8 | `TC-63` Bảo mật lịch cá nhân khi thành viên mới tham gia nhóm bằng liên kết mời | API liên kết mời và nhóm (TV1) | Thành viên mới không thấy được lịch riêng của người khác (BR-02) |
| 9 | `TC-64` Đề xuất xếp lịch, giờ bù, tái xếp ở trạng thái chờ | `POST /api/scheduler/auto-plan`, `missed-session` (TV3) | Lịch tuần không đổi khi sinh viên chưa xác nhận (BR-03) |
| 10 | `TC-65` Xác nhận 1 chạm chỉ lưu 1 lần, chặn đề xuất cũ | `POST /api/scheduler/confirm` (TV3) | Chống lưu trùng khi bấm nhiều lần và chặn áp dụng đề xuất đã cũ (BR-03) |
| 11 | `TC-66` Bắt buộc hạn chót cho việc cần làm và thẻ Kanban | `POST /api/tasks`, `POST /api/groups/{groupId}/cards` | Thiếu `dueAt` trả `400 VALIDATION_ERROR` (BR-04) |
| 12 | `TC-67` Lưu việc hoặc thẻ có hạn chót đã qua | `POST /api/tasks`, `POST /api/groups/{groupId}/cards` | Vẫn lưu `201` kèm cảnh báo `DEADLINE_PASSED` (BR-04) |
| 13 | `TC-68` Thời lượng mặc định 60 phút cho việc cần làm | `POST /api/tasks`, `POST /api/groups/{groupId}/cards` | Việc cần làm gán 60 phút, thẻ Kanban không có thời lượng (BR-04) |
| 14 | `TC-143` Kịch bản tích hợp IT-01: luồng xếp lịch học hoàn chỉnh | TV1, TV2, TV3 (`API-IT-01`) | Kiểm tra trọn luồng tạo sự kiện, việc, đề xuất, xác nhận, xem lịch tuần (BR-01, BR-03, BR-07) |
| 15 | `TC-144` Kịch bản tích hợp IT-02 (Demo 2): báo lỡ buổi học và chọn khung bù 1 chạm | TV2, TV3 (`API-IT-03`) | Bảo đảm tình huống demo 2 chạy đúng (BR-01, BR-03, BR-07) |
| 16 | `TC-145` Kịch bản tích hợp IT-03 (Demo 1): nhóm 5 người tìm giờ họp và phản hồi lời mời | TV1, TV2, TV4 (`API-IT-04`) | Bảo đảm tình huống demo 1 chạy đúng (BR-02, BR-07, BR-08) |
| 17 | `TC-146` Kịch bản tích hợp IT-04: Kanban và thống kê giờ học tuần | TV1, TV3, TV5 (`API-IT-06`, `API-IT-10`) | Phân quyền thẻ, lọc, sắp xếp và cộng đúng phút học (BR-02, BR-04, BR-07, BR-08) |
| 18 | `TC-158` Kịch bản tích hợp IT-05: nạp tệp lịch, biên 5 MB, dừng ngắt nguyên tử | TV2 (`API-IT-07`) | Kiểm tra liền mạch BR-05, BR-06 và cảnh báo trùng BR-01 khi nạp tệp |
| 19 | `TC-147` Kịch bản tích hợp IT-06: vòng đời tài khoản, liên kết mời và nhóm | TV1, TV4, TV5 (`API-IT-08`) | Chuyển Trưởng nhóm, rời nhóm và xóa nhóm không làm mất lịch cá nhân (BR-02, BR-08) |
| 20 | `API-IT-09` Xác thực JWT, cô lập dữ liệu cá nhân, BR-07 và BR-08 xuyên 5 module | Middleware `authenticate`, endpoint của TV1 đến TV5 | Thiếu, sai, hết hạn token đều trả `401`; người khác không đọc hay sửa được dữ liệu cá nhân (BR-02, BR-07, BR-08) |
| 21 | `API-IT-10` Xóa việc cần làm xuyên module | TV2, TV3, TV5 | Khung `studied` còn lại với `taskId = null`, khung chưa học bị gỡ, thống kê vẫn đủ phút (BR-04) |
| 22 | `TC-03` Chấp nhận tệp `.ics` đúng 5 MB (5.242.880 byte) | Endpoint nạp lịch TV2 | Biên trên của BR-05, chứng minh 1 MB = 1024 × 1024 byte |
| 23 | `TC-04` Giao diện chặn tệp 5.242.881 byte | `ImportFileForm` (TV2) | Chặn tệp vượt 5 MB ngay tại giao diện, báo lỗi tiếng Việt (BR-05) |
| 24 | `TC-129` Tệp `.ics` có 25 khối VEVENT lỗi | `POST /api/events/import/ics` (TV2) | Trả `422 FILE_INVALID` với đúng 20 lỗi trong `details` và `totalErrors = 25` (BR-06) |
| 25 | `TC-30` Nhập 06:30 Thứ Hai giờ Việt Nam và hiển thị lại | `EventForm`, `WeekCalendar` (TV2) | Gửi API `23:30Z` Chủ Nhật và hiển thị lại đúng 06:30 Thứ Hai (BR-07) |
| 26 | `TC-142` Tên đề xuất buổi họp 0, 1, 200, 201 code point | `POST /api/groups/{groupId}/meeting-proposals` (TV4) | Biên dưới và biên trên của BR-08 trên dữ liệu của TV4 |
| 27 | `TC-139` Việc cần làm cách hạn hơn 24 giờ sinh đủ 2 mốc nhắc | `POST /api/tasks`, `GET /api/users/me/reminders` (TV4) | Mốc nhắc 24 giờ và 1 giờ trước hạn tính đúng theo UTC (BR-04, BR-07) |
| 28 | `TC-148` Chống bấm đúp ở hộp thoại xác nhận đề xuất | `ProposalConfirmModal` (TV3) | Chỉ gửi đúng 1 yêu cầu `confirm` khi người dùng bấm liên tiếp (BR-03) |

### 2.2 Đặc tả các test case

Mục này đặc tả 10 test case quan trọng nhất: 6 kịch bản tích hợp liên module (IT-01 đến IT-06, trong đó có 2 tình huống demo) và 4 kịch bản trọng tâm cho BR-01 đến BR-04. Dòng Actual Output và Result được điền sau khi chạy chính thức ở Tuần 9; với các kịch bản đã có mã trong bộ Integration Test, dòng Actual Output ghi kèm kết quả lần chạy ngày 30/11/2026 để tham khảo.

#### 2.2.1 Test case 1

**Bảng 2.2: Đặc tả test case TC-143**

| **Test case** | **TC-143: Kịch bản tích hợp IT-01, luồng xếp lịch học hoàn chỉnh** |
| :--- | :--- |
| Related Use case | U011 Nhập sự kiện cố định (US-08); U012 Thêm việc cần làm (US-09); U021 Đề xuất và xác nhận khung giờ học (US-17, US-18); U013 Xem lịch tuần (US-10) |
| Context | Sinh viên đã đăng ký và đăng nhập, có JWT hợp lệ. Giờ hệ thống cố định lúc 06:00 Thứ Hai 07/01/2030 giờ Việt Nam (`2030-01-06T23:00:00.000Z`). Chạy trên CSDL PostgreSQL kiểm thử riêng (`TEST_DATABASE_URL`). |
| Input Data | Sự kiện "Lớp Toán": `2030-01-07T00:00:00.000Z` đến `2030-01-07T02:00:00.000Z` (07:00–09:00 Thứ Hai). Sự kiện "Lớp Lý": `2030-01-07T03:00:00.000Z` đến `2030-01-07T05:00:00.000Z` (10:00–12:00 Thứ Hai). Việc cần làm "Ôn thi CSDL": `dueAt = 2030-01-11T10:00:00.000Z` (17:00 Thứ Sáu), `durationMinutes = 120`, `priority = "high"`. Tham số lịch tuần `weekStart = 2030-01-07T00:00:00.000Z`. |
| Expected Output | Bước 4: HTTP 200, đề xuất `status = "pending"`, `taskResults[].result = "full"`, mọi khung giờ không giao với 2 sự kiện cố định và kết thúc trước hạn chót (BR-01); lịch tuần lúc này chưa có khung `scheduled` nào (BR-03). Bước 5: HTTP 200, `status = "accepted"`, mọi phần tử `savedSlots[]` có `status = "scheduled"`. Bước 6: HTTP 200, lịch tuần có đủ 2 sự kiện cố định, việc "Ôn thi CSDL" và các khung `scheduled` vừa lưu; mọi mốc thời gian có dạng UTC có mili giây `.000Z` (BR-07). |
| Test steps | 1. `POST /api/events` tạo "Lớp Toán". 2. `POST /api/events` tạo "Lớp Lý". 3. `POST /api/tasks` tạo "Ôn thi CSDL". 4. `POST /api/scheduler/auto-plan`, sau đó gọi `GET /api/schedule/week` để kiểm tra lịch chưa đổi. 5. `POST /api/scheduler/confirm` với `{ "proposalId": "<id bước 4>", "action": "accept" }`. 6. `GET /api/schedule/week?weekStart=2030-01-07T00:00:00.000Z`. |
| Actual Output | Chưa chạy chính thức. Tham khảo: `API-IT-01` Pass (1/1) ngày 30/11/2026, commit `7ba7d6e`. |
| Result | Passed / Failed |

#### 2.2.2 Test case 2

**Bảng 2.3: Đặc tả test case TC-144**

| **Test case** | **TC-144: Kịch bản tích hợp IT-02 (Demo 2), báo lỡ buổi học và chọn khung giờ bù 1 chạm** |
| :--- | :--- |
| Related Use case | U022 Báo lỡ buổi học và nhận khung giờ bù (US-19, US-20); U021 Xác nhận đề xuất (US-18) |
| Context | Sinh viên đã có lịch như Test case 1 và đã chấp nhận đề xuất, nên có ít nhất 1 khung học `scheduled`. Giờ hệ thống được đẩy tới 5 phút sau `startsAt` của khung đầu tiên (khung đã đến giờ bắt đầu). |
| Input Data | `slotId` của khung `scheduled` đầu tiên (khung bị lỡ). Hai sự kiện cố định "Lớp Toán", "Lớp Lý" và việc "Ôn thi CSDL" (`dueAt = 2030-01-11T10:00:00.000Z`, `durationMinutes = 120`) như Test case 1. |
| Expected Output | Bước 1: HTTP 200, khung cũ chuyển sang `missed`; `data.proposal.kind = "makeup"`, `status = "pending"`, có 1 hoặc 2 khung bù không giao sự kiện cố định (BR-01), bắt đầu sau thời điểm hiện tại, nằm trong 7 ngày tới và kết thúc trước hạn chót. Bước 2: HTTP 200, khung được chọn chuyển sang `scheduled`, khung bù còn lại bị xóa (BR-03). Bước 3: gọi lặp vẫn HTTP 200 và không sinh thêm khung mới. Bước 4: khung cũ giữ `missed`, khung bù hiển thị `scheduled`. |
| Test steps | 1. `POST /api/scheduler/missed-session` với `{ "slotId": "<khung bị lỡ>" }`. 2. `POST /api/scheduler/confirm` với `{ "proposalId": "<id đề xuất bù>", "action": "accept", "slotId": "<khung bù được chọn>" }`. 3. Gửi lại đúng yêu cầu ở bước 2 (mô phỏng chạm nhiều lần). 4. `GET /api/schedule/week?weekStart=2030-01-07T00:00:00.000Z`. Luồng lỗi: báo lỡ khung chưa đến giờ hoặc khung đã `studied` phải trả `400 VALIDATION_ERROR`; khi không còn chỗ bù trả HTTP 200 kèm cảnh báo `NO_MAKEUP_SLOT`, `data.proposal = null`. |
| Actual Output | Chưa chạy chính thức. Tham khảo: `API-IT-03` Pass (2/2) ngày 30/11/2026, commit `7ba7d6e`. |
| Result | Passed / Failed |

#### 2.2.3 Test case 3

**Bảng 2.4: Đặc tả test case TC-145**

| **Test case** | **TC-145: Kịch bản tích hợp IT-03 (Demo 1), nhóm 5 thành viên tìm giờ họp chung và phản hồi lời mời** |
| :--- | :--- |
| Related Use case | U014 Nạp lịch từ tệp `.ics` (US-11); U031 Tìm giờ họp chung (US-23); U032 Gửi lời mời họp (US-24); U033 Xác nhận hoặc từ chối lời mời (US-25, US-26); U034 Xem trạng thái phản hồi (US-27) |
| Context | Nhóm 5 người: Trưởng nhóm và 4 thành viên đã tham gia qua liên kết mời. Giờ hệ thống cố định lúc 00:00 Thứ Hai 07/01/2030 giờ Việt Nam (`2030-01-06T17:00:00.000Z`). |
| Input Data | Mỗi người nạp 1 tệp `.ics` có 1 khối VEVENT bận 2 giờ khác nhau trong khoảng 08:00–18:00 Thứ Hai, `SUMMARY` là "Khám bệnh riêng tư số 1" đến "số 5". Khoảng tìm giờ họp `from = 2030-01-06T17:00:00.000Z`, `to = 2030-01-13T17:00:00.000Z`, `durationMinutes = 60`. Đề xuất họp: `title = "Họp đồ án tuần 1"`, `location = "Phòng họp B2"`, khung giờ là phần tử đầu của `allFreeSlots`. Phản hồi: thành viên 1 và 2 `accepted`, thành viên 3 `declined`, thành viên 4 chưa phản hồi. |
| Expected Output | Bước 2: HTTP 200, mỗi phần tử `allFreeSlots` có `availableCount = 5`, `totalMembers = 5` và chỉ gồm các trường `startsAt`, `endsAt`, `availableCount`, `totalMembers`, `busyMembers`, `rank`, `score`; phản hồi không chứa tên sự kiện riêng tư và email (BR-02); thời gian dạng UTC có mili giây (BR-07). Bước 3: HTTP 201, `invitationsSent = 4`, `status = "open"`; mỗi thành viên thấy đúng 1 lời mời `pending`. Bước 4: HTTP 200, cập nhật `status` và `respondedAt`; được đổi phản hồi khi đề xuất còn `open`; giá trị phản hồi ngoài `accepted`/`declined` trả `400 VALIDATION_ERROR`. Bước 5: Trưởng nhóm thấy `viewScope = "all"`, `summary` có `confirmedCount = 3` (tính cả người tổ chức), `declinedCount = 1`, `pendingCount = 1`, `totalCount = 5`; thành viên thường thấy `viewScope = "self"` và chỉ dòng của mình. |
| Test steps | 1. Từng thành viên gọi `POST /api/events/import/ics` nạp tệp của mình. 2. Trưởng nhóm gọi `POST /api/groups/{groupId}/meeting-slots/search`. 3. Trưởng nhóm gọi `POST /api/groups/{groupId}/meeting-proposals`. 4. Từng thành viên gọi `GET /api/users/me/meeting-invitations` rồi `POST /api/groups/{groupId}/meeting-proposals/{proposalId}/invitations/{invitationId}/respond`. 5. Trưởng nhóm và một thành viên thường gọi `GET /api/groups/{groupId}/meeting-proposals/{proposalId}`. |
| Actual Output | Chưa chạy chính thức. Tham khảo: `API-IT-04` Pass (1/1) ngày 30/11/2026, commit `7ba7d6e`. |
| Result | Passed / Failed |

#### 2.2.4 Test case 4

**Bảng 2.5: Đặc tả test case TC-146**

| **Test case** | **TC-146: Kịch bản tích hợp IT-04, bảng Kanban và thống kê giờ học tuần** |
| :--- | :--- |
| Related Use case | U041 Tạo thẻ Kanban (US-29); U042 Chuyển cột thẻ (US-30); U043 Giao thẻ (US-31); U044 Lọc thẻ (US-32); U046 Sửa, xóa thẻ (US-34); U024 Đánh dấu đã học (US-22); U045 Thống kê giờ học tuần (US-33) |
| Context | Nhóm gồm Trưởng nhóm, thành viên A, thành viên B và 1 người ngoài nhóm. Giờ hệ thống cố định lúc 06:00 Thứ Hai 07/01/2030 giờ Việt Nam. |
| Input Data | Thẻ "Viết báo cáo" (Trưởng nhóm tạo, hạn 17:00 Thứ Sáu 11/01/2030), thẻ "Chuẩn bị slide" (B tạo, hạn 17:00 Thứ Tư 09/01/2030), thẻ "Soát lỗi chính tả" (Trưởng nhóm tạo, hạn 17:00 Thứ Sáu). Việc cá nhân của B "Ôn tập cá nhân của B", `durationMinutes = 60`. Khoảng thống kê `from = 2030-01-06T17:00:00.000Z`, `to = 2030-01-13T17:00:00.000Z`. Tên thẻ 200 và 201 ký tự để kiểm tra BR-08. |
| Expected Output | Giao thẻ: A hoặc B gọi trả `403 FORBIDDEN`, Trưởng nhóm gọi trả HTTP 200. Chuyển cột: chuyển được theo mọi hướng giữa `todo`, `in_progress`, `done`; giá trị khác trả `400`. Sửa, xóa: A (được giao nhưng không phải người tạo) nhận `403`; Trưởng nhóm sửa trả 200, xóa trả `204` không có nội dung. Danh sách thẻ sắp theo `dueAt`, `createdAt`, `id` tăng dần; lọc `assigneeId` và `unassigned` trả đúng tập thẻ. Tên 201 ký tự trả `400 VALIDATION_ERROR`, 200 ký tự trả 201 (BR-08). Người ngoài nhóm xem thẻ nhận `403`. Thống kê: `totalMinutes` của B bằng đúng số phút khung đã học, kể cả khi việc gốc bị xóa (khung `studied` còn lại với `taskId = null`); `totalMinutes` của A bằng 0; tuần nằm hoàn toàn ở tương lai trả `400`. |
| Test steps | 1. Tạo 3 thẻ bằng `POST /api/groups/{groupId}/cards`. 2. A, B rồi Trưởng nhóm lần lượt gọi `PATCH .../cards/{cardId}/assignee` giao thẻ "Viết báo cáo" cho A. 3. A gọi `PATCH .../cards/{cardId}/status` qua các cột. 4. A rồi Trưởng nhóm gọi `PATCH .../cards/{cardId}` và `DELETE .../cards/{cardId}`. 5. Gọi `GET .../cards`, `?assigneeId=<id A>`, `?assigneeId=unassigned`. 6. B xếp lịch, chấp nhận, đánh dấu `POST /api/scheduler/completed-session`, rồi xóa việc gốc bằng `DELETE /api/tasks/{taskId}`. 7. A và B gọi `GET /api/statistics/weekly`. |
| Actual Output | Chưa chạy chính thức. Tham khảo ngày 30/11/2026, commit `7ba7d6e`: `API-IT-06` Pass (1/1), `API-IT-10` Pass (1/1). |
| Result | Passed / Failed |

#### 2.2.5 Test case 5

**Bảng 2.6: Đặc tả test case TC-158**

| **Test case** | **TC-158: Kịch bản tích hợp IT-05, nạp tệp lịch, biên 5 MB, dừng ngắt nguyên tử và cảnh báo trùng lịch** |
| :--- | :--- |
| Related Use case | U014 Nạp lịch từ tệp `.ics` (US-11); U015 Nạp lịch từ tệp `.csv` (US-15) |
| Context | Sinh viên đã đăng nhập. Tệp mẫu lấy từ `samples/import/` hoặc sinh trong mã test (tệp 5 MB không lưu vào repo). |
| Input Data | (a) `hop-le.ics` có 2 VEVENT hợp lệ. (b) Tệp `.ics` đúng 5.242.880 byte. (c) Tệp `.ics` 5.242.881 byte. (d) `trung-lich.ics` có 2 VEVENT trùng giờ. (e) `thieu-dtstart.ics` có 2 VEVENT hợp lệ và 1 VEVENT thiếu `DTSTART`. (f) `samples/import/ics/err_F5_over_20_errors.ics` có 25 VEVENT lỗi. (g) `samples/import/csv/err_A3_missing_required_cols.csv` thiếu cột bắt buộc. |
| Expected Output | (a) HTTP 200, `totalEvents = 2`, không có `warnings`. (b) HTTP 200 (biên BR-05). (c) `413 FILE_TOO_LARGE` (BR-05). (d) HTTP 200 kèm `warnings[].code = "FIXED_EVENT_OVERLAP"` (BR-01). (e) `422 FILE_INVALID`, `details` có số dòng bắt đầu khối VEVENT lỗi, số sự kiện cố định trong CSDL không đổi (BR-06). (f) `422 FILE_INVALID`, `details` có đúng 20 phần tử, `totalErrors = 25`, CSDL không đổi (BR-06). (g) `422 FILE_INVALID`. |
| Test steps | Lần lượt gửi các tệp (a) đến (f) lên `POST /api/events/import/ics` và tệp (g) lên `POST /api/events/import/csv`; sau các tệp (e), (f) đếm lại số sự kiện cố định của người dùng trong CSDL. |
| Actual Output | Chưa chạy chính thức. Tham khảo: `API-IT-07` Pass (1/1) ngày 30/11/2026, commit `7ba7d6e`. |
| Result | Passed / Failed |

#### 2.2.6 Test case 6

**Bảng 2.7: Đặc tả test case TC-147**

| **Test case** | **TC-147: Kịch bản tích hợp IT-06, vòng đời tài khoản, liên kết mời, chuyển Trưởng nhóm và rời nhóm** |
| :--- | :--- |
| Related Use case | U001 Đăng ký (US-01); U002 Đăng nhập (US-02); U003 Tạo nhóm (US-03); U004 Tạo và tạo lại liên kết mời (US-04); U005 Tham gia nhóm (US-05); U006 Cập nhật hồ sơ (US-06); U007 Rời nhóm (US-07) |
| Context | CSDL kiểm thử sạch. Hạn 7 ngày của liên kết mời được kiểm tra bằng cách cập nhật trực tiếp `invitation_links.expires_at` trong CSDL kiểm thử (fake timer không đổi được `now()` của PostgreSQL). |
| Input Data | Người dùng A, B, C (email theo mẫu `it-...@it.studysync-test.example.com`). Mật khẩu sai quy tắc: `abc12`, `abcdefgh`, `12345678`, chuỗi 73 ký tự. Nhóm "Nhóm vòng đời". Thẻ "Thẻ của A", "Thẻ của B"; đề xuất họp "Họp vòng đời nhóm". Tên hiển thị mới `"  Nguyễn Văn An (K24)  "` và chuỗi 101 ký tự. |
| Expected Output | Đăng ký trùng email (khác hoa thường) trả `409 CONFLICT`; mật khẩu sai quy tắc trả `400`; đăng nhập sai mật khẩu trả `401`. Cập nhật hồ sơ: tên được cắt khoảng trắng hai đầu, 101 ký tự trả `400` (BR-08). Liên kết cũ sau khi tạo lại trả `404`; tham gia lần đầu `201` (`alreadyMember = false`), lần hai `200` (`alreadyMember = true`); liên kết hết hạn trả `404`. Chuyển Trưởng nhóm trả 200 (`myRole = "member"`), B có `canOrganizeMeetings = false`. Trưởng nhóm rời nhóm thiếu `successorId` trả `400`, có `successorId` trả 200 (`groupDeleted = false`), thẻ của A về chưa giao, `totalCount` của đề xuất họp giảm. Thành viên cuối rời nhóm trả 200 (`groupDeleted = true`), các bảng của nhóm bị xóa theo `ON DELETE CASCADE`, lịch cá nhân của A còn nguyên. |
| Test steps | 1. Đăng ký, đăng nhập, `GET /api/users/me`. 2. `PATCH /api/users/me`. 3. A tạo nhóm, `POST .../invite-link`, `POST .../invite-link/regenerate`. 4. Kiểm tra `GET /api/invitations/{token}` với token cũ và mới; B gọi `POST /api/invitations/{token}/join` hai lần. 5. Cho liên kết hết hạn và thử lại. 6. Giao thẻ, gửi đề xuất họp. 7. `PUT /api/groups/{groupId}/leader` sang B rồi chuyển lại A. 8. A gọi `POST /api/groups/{groupId}/leave` không có và có `successorId`. 9. B rời nhóm. |
| Actual Output | Chưa chạy chính thức. Tham khảo ngày 30/11/2026, commit `7ba7d6e`: `API-IT-08` đạt 2/3 ca, ca cập nhật hồ sơ trả `404` do chưa có `PATCH /api/users/me` (đã bổ sung ở PR #229, cần chạy lại). |
| Result | Passed / Failed |

#### 2.2.7 Test case 7

**Bảng 2.8: Đặc tả test case TC-57**

| **Test case** | **TC-57: Không xếp khung giờ học đề xuất, khung giờ bù và tái xếp đè lên sự kiện cố định (BR-01)** |
| :--- | :--- |
| Related Use case | U021 Đề xuất khung giờ học (US-17); U022 Khung giờ học bù (US-20); U023 Tái xếp lịch (US-21) |
| Context | Kiểm thử ở tầng Unit trên engine xếp lịch TV3, không cần CSDL. Thời điểm hiện tại và cửa sổ xếp lịch được truyền tường minh vào hàm. |
| Input Data | Danh sách sự kiện cố định gồm lớp học, lịch thi và ca làm thêm (dữ liệu giả), mỗi sự kiện là khoảng nửa mở `[startsAt, endsAt)` theo UTC. Danh sách việc cần làm có hạn chót trong cửa sổ xếp lịch. Khung học bị lỡ (cho luồng giờ bù) và sự kiện cố định mới (cho luồng tái xếp). |
| Expected Output | Mọi khung giờ do engine trả về ở cả 3 luồng đều không giao thực sự với bất kỳ sự kiện cố định nào. Khung nối tiếp sát sự kiện (kết thúc đúng lúc sự kiện bắt đầu hoặc ngược lại) được chấp nhận. Mức lỗi nếu không đạt: High. |
| Test steps | 1. Thiết lập danh sách sự kiện cố định. 2. Gọi hàm đề xuất khung giờ học (U021) và kiểm tra từng khung với từng sự kiện bằng `hasOverlap`. 3. Gọi hàm tìm khung giờ bù (U022) và kiểm tra tương tự. 4. Thêm sự kiện cố định mới, gọi hàm tái xếp lịch (U023) và kiểm tra tương tự. |
| Actual Output | Chưa chạy chính thức. |
| Result | Passed / Failed |

#### 2.2.8 Test case 8

**Bảng 2.9: Đặc tả test case TC-61**

| **Test case** | **TC-61: Chặn lộ tên, loại, địa điểm, ghi chú của sự kiện riêng tư trên API tìm giờ họp chung (BR-02)** |
| :--- | :--- |
| Related Use case | U031 Tìm giờ họp chung (US-23) |
| Context | Nhóm có Trưởng nhóm và thành viên A. A đã có sự kiện cố định riêng trong khoảng tìm kiếm. |
| Input Data | Sự kiện cố định của A: `title = "Làm thêm"`, `location = "Quận 1"`, `notes = "Ca tối"`. Khoảng tìm `[from, to)` chứa sự kiện này. |
| Expected Output | HTTP 200. Phản hồi chỉ chứa `allFreeSlots`, `partialSlots` với các trường `startsAt`, `endsAt`, `availableCount`, `totalMembers`, `busyMembers` (chỉ có `displayName`) theo `docs/api.md`; không chứa `title`, `kind`, `location`, `notes`, `source` của sự kiện cá nhân, không chứa email thành viên. Mức lỗi nếu không đạt: High. |
| Test steps | 1. A tạo sự kiện cố định như Input Data. 2. Trưởng nhóm gọi `POST /api/groups/{groupId}/meeting-slots/search`. 3. Chuyển toàn bộ phản hồi thành chuỗi và kiểm tra không xuất hiện "Làm thêm", "Quận 1", "Ca tối" và email của A. |
| Actual Output | Chưa chạy chính thức. Các khẳng định BR-02 tương tự nằm trong `API-IT-04` (Pass ngày 30/11/2026). |
| Result | Passed / Failed |

#### 2.2.9 Test case 9

**Bảng 2.10: Đặc tả test case TC-65**

| **Test case** | **TC-65: Xác nhận 1 chạm chỉ lưu đúng 1 lần và chặn đề xuất đã cũ (BR-03)** |
| :--- | :--- |
| Related Use case | U021 Xác nhận đề xuất xếp lịch (US-18); U022 Chọn khung giờ bù (US-20); U023 Tái xếp lịch (US-21) |
| Context | Sinh viên có một lượt đề xuất `pending` (xếp lịch, giờ bù hoặc tái xếp). |
| Input Data | `proposalId` của lượt đề xuất; `action = "accept"` (kèm `slotId` với lượt giờ bù). Các tình huống làm đề xuất cũ: gọi `auto-plan` lần hai, thêm sự kiện cố định mới đè lên khung đề xuất, để giờ hệ thống qua `startsAt` của khung đề xuất. |
| Expected Output | Bấm "Chấp nhận" hoặc chạm khung bù nhiều lần chỉ lưu đúng 1 lần, các lần sau vẫn HTTP 200 với cùng `savedSlots`. Khi đề xuất đã bị thay, lịch cố định thay đổi hoặc đề xuất đã qua giờ bắt đầu, `confirm` trả `409 CONFLICT` (tương ứng `proposal_closed`, `schedule_changed`, `proposal_expired`); giao diện hiển thị thông báo và tính lại đề xuất mới. Mức lỗi nếu không đạt: High. |
| Test steps | 1. Gọi `POST /api/scheduler/confirm` với cùng nội dung 2 lần liên tiếp, so sánh lịch tuần trước và sau lần thứ hai. 2. Tạo đề xuất mới, gọi `auto-plan` lần hai rồi `confirm` đề xuất cũ. 3. Tạo đề xuất, thêm sự kiện cố định đè lên khung đề xuất rồi `confirm`. 4. Tạo đề xuất, đẩy giờ hệ thống qua `startsAt` của khung rồi `confirm`. |
| Actual Output | Chưa chạy chính thức. |
| Result | Passed / Failed |

#### 2.2.10 Test case 10

**Bảng 2.11: Đặc tả test case TC-67**

| **Test case** | **TC-67: Lưu việc cần làm hoặc thẻ Kanban có hạn chót đã qua kèm cảnh báo DEADLINE_PASSED (BR-04)** |
| :--- | :--- |
| Related Use case | U012 Thêm việc cần làm (US-09); U041 Tạo thẻ Kanban (US-29); U035 Nhắc việc (US-28) |
| Context | Sinh viên đã đăng nhập và là thành viên một nhóm. Giờ hệ thống cố định lúc 06:00 Thứ Hai 07/01/2030 giờ Việt Nam. |
| Input Data | Việc cần làm và thẻ Kanban có `dueAt = 2030-01-06T10:00:00.000Z` (17:00 Chủ Nhật 06/01/2030, trước thời điểm hiện tại). |
| Expected Output | HTTP 201, dữ liệu vẫn được lưu, kèm `warnings: [{ "code": "DEADLINE_PASSED", ... }]` với `details[].field = "dueAt"` theo `docs/api.md`. Việc quá hạn không được đưa vào xếp lịch (`auto-plan` trả `taskResults[].result = "overdue"`) và không sinh mốc nhắc việc. Mức lỗi nếu không đạt: High. |
| Test steps | 1. `POST /api/tasks` với `dueAt` đã qua. 2. `POST /api/groups/{groupId}/cards` với `dueAt` đã qua. 3. `POST /api/scheduler/auto-plan` và kiểm tra kết quả của việc vừa tạo. 4. `GET /api/users/me/reminders` và kiểm tra không có mốc nhắc của việc này. |
| Actual Output | Chưa chạy chính thức. |
| Result | Passed / Failed |
