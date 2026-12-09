**TRƯỜNG ĐẠI HỌC KHOA HỌC TỰ NHIÊN, ĐHQG-HCM**  
**KHOA CÔNG NGHỆ THÔNG TIN – BỘ MÔN CÔNG NGHỆ PHẦN MỀM**  
**MÔN HỌC: NHẬP MÔN CÔNG NGHỆ PHẦN MỀM**  

<p align="center">
  <img src="./images/logo-truong.jpg" alt="Logo Trường Đại học Khoa học Tự nhiên, ĐHQG-HCM" width="90">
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
- [Tài liệu tham khảo](#tài-liệu-tham-khảo)
- [Ghi chú sử dụng AI](#ghi-chú-sử-dụng-ai)

---

## Giới thiệu tài liệu kiểm thử

Tài liệu kiểm thử (M5) trình bày kế hoạch kiểm thử rút gọn và các test case cốt lõi của hệ thống StudySync. Kế hoạch kiểm thử được trích từ hai tài liệu kỹ thuật của nhóm là chiến lược kiểm thử hệ thống ([`strategy.md`](./strategy.md)) và bộ kịch bản kiểm thử tích hợp API ([`integration-tests.md`](./integration-tests.md)). Danh sách đầy đủ 193 test case (`TC-01` đến `TC-193`) cùng kết quả chạy được quản lý ở tab Test case trên Google Sheets theo dõi của nhóm; tài liệu này chỉ chọn ra 29 test case cốt lõi (Mục 2.1) và đặc tả chi tiết 10 test case quan trọng nhất (Mục 2.2).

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
| End-to-End Test | `[Scenario - Playwright]` | Playwright | `E2E-01` tìm giờ họp nhóm, `E2E-02` tái xếp lịch khi bỏ lỡ buổi học |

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

### Tình trạng thực hiện (chốt số liệu ngày 09/12/2026)

- **Tab Test case (Google Sheets):** 193 test case (`TC-01` đến `TC-193`), gồm **189 Đạt (97,9% tổng số ca; 99,5% trên 190 ca trong phạm vi thực thi)**, **0 Không đạt**, **3 Hoãn (US-16 Could)** (`TC-06`, `TC-28`, `TC-83` – *Hoãn theo phạm vi US-16 (Could)*) và **1 Chưa chạy** (`TC-56` TV5, mức `Low`, đã đạt 100% kiểm thử tự động RTL, chỉ chờ soát mắt dấu `"..."` trên trình duyệt). Toàn bộ **21/21 ca mức Blocker (100%)** và **150/150 ca mức High (100%)** đều đã đạt; TV1 (`13/13`), TV2 trong phạm vi (`86/86`), TV3 (`56/56`) và TV4 (`24/24`) đều đạt **100%**; 29 ca cốt lõi Mục 2.1 đạt **28/29** (`TC-56` đã đạt toàn bộ RTL).
- **Unit Test backend (`npm test`):** **31/31 tệp — 724/724 test Pass** (gồm bộ TV4 101/101 test Pass, ca kiểm tra khóa đồng thời `ReminderJob` / `FOR UPDATE OF r SKIP LOCKED`, bộ TV1 từ `#211` và bộ TV3 từ `#212`).
- **Frontend UI Test (`npm test`):** **30/30 tệp — 433/433 test Pass** (gồm bộ TV5 PR `#248`, bộ TV3 PR `#249` và `MeetingsPage.test.tsx` 16/16 test Pass với ca kiểm tra bảo mật giao diện `TC-106` BR-02).
- **Integration Test backend (`npm run test:integration`, PostgreSQL 16 `studysync_test`):** **2/2 tệp — 44/44 test Pass (100%)**, gồm `api.test.ts` (33/33 Pass, trọn bộ `API-IT-01` đến `API-IT-10` gồm cả 8/8 ca `API-IT-08` TV1 từ `#211`, 7/7 ca `API-IT-02` với `TC-95` và `TC-191` từ `#212`) và `tv4-core.test.ts` (11/11 Pass cho `TC-13`, `TC-64`, `TC-65`, `TC-81`, `TC-169`).
- **End-to-End Test (`e2e/`, Playwright trên Google Chrome + bản dựng production-like cục bộ):** **2/2 kịch bản Pass (100%)** (`E2E-01` / `TC-159` đạt trong 12,8 giây; `E2E-02` / `TC-160` đạt trong 2,0 giây), kế thừa kết quả biên bản nghiệm thu Release v0.1 (`#149`).
- **Số lỗi đang mở theo mức độ:** `0 Blocker`, `0 High`, `0 Normal`, `0 Low` (các lỗi phát hiện trước đó gồm `#185` / PR `#186`, `#189` / PR `#190`, PR `#229` và PR `#231` đều đã được sửa và kiểm thử hồi quy đạt).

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

Bảng 2.1 liệt kê 29 test case cốt lõi gồm 21 kịch bản nhãn `[Scenario]` trên Sheets (19 kịch bản `[Scenario - Unit]`, `[Scenario - API]` và 2 kịch bản End-to-End `[Scenario - Playwright]`) cùng 8 ca biên, giao diện và xử lý đồng thời cho BR-05 đến BR-08 và module TV4.

**Bảng 2.1a: Thống kê tổng hợp 193 test case trên tab Test case (chốt ngày 09/12/2026)**

| **Module** | **Tổng số ca** | **Đạt** | **Không đạt** | **Hoãn (US-16 Could)** | **Chưa chạy** | **Tỉ lệ Đạt** |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| TV1 (Xác thực, Nhóm, Hồ sơ) | 13 | 13 | 0 | 0 | 0 | 100,0% |
| TV2 (Lịch cố định, Việc cần làm, Nạp tệp) | 89 | 86 | 0 | 3 | 0 | 96,6% |
| TV3 (Xếp lịch tự động, Bù & Tái xếp lịch) | 56 | 56 | 0 | 0 | 0 | 100,0% |
| TV4 (Họp nhóm, Lời mời, Nhắc việc, E2E-01) | 24 | 24 | 0 | 0 | 0 | 100,0% |
| TV5 (Kanban 3 cột, Thống kê tuần) | 11 | 10 | 0 | 0 | 1 | 90,9% |
| **Tổng cộng** | **193** | **189** | **0** | **3** | **1** | **97,9%** |

*Ghi chú phạm vi:* 3 ca `TC-06`, `TC-28`, `TC-83` (đều mức `Normal`) được đánh dấu **Hoãn (US-16 Could)** (*Hoãn theo phạm vi US-16 (Could)*); tính trên 190 ca trong phạm vi thực thi, tỉ lệ đạt là **189/190 (99,5%)**. Duy nhất 1 ca ở trạng thái Chưa chạy là `TC-56` (TV5, mức `Low`, đã đạt 100% kiểm thử tự động RTL, chỉ chờ soát hiển thị dấu `"..."` bằng mắt trên trình duyệt). Toàn bộ **21/21 ca Blocker** và **150/150 ca High** đều đạt **100%**.

**Bảng 2.1b: Thống kê lỗi phát hiện và trạng thái xử lý theo mức độ**

| **Mức độ lỗi** | **Đã phát hiện** | **Đã sửa & đóng** | **Đang mở** | **Tham chiếu Issue / PR** |
| :--- | :---: | :---: | :---: | :--- |
| Blocker | 2 | 2 | 0 | `#185` (PR `#186`, hồi quy cuối tuần `TC-106`), `#189` (PR `#190`, thiếu middleware `authenticate` trên TV2/TV3) |
| High | 2 | 2 | 0 | PR `#229` (bổ sung `PATCH /api/users/me` mở khóa `API-IT-08`), PR `#231` (sửa mã lỗi sai đuôi tệp sang `422 FILE_INVALID` cho `TC-09`) |
| Normal | 0 | 0 | 0 | — |
| Low | 0 | 0 | 0 | — |
| **Tổng cộng** | **4** | **4** | **0** | **Không còn lỗi Blocker/High đang mở** |

**Bảng 2.1: Danh sách 29 test case cốt lõi**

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
| 20 | `TC-159` Kịch bản End-to-End E2E-01 (Demo 1): tìm giờ họp nhóm | Giao diện và backend TV1, TV2, TV4 (Playwright) | 5 thành viên nạp thời khóa biểu, Trưởng nhóm tìm giờ họp, gửi lời mời và thành viên xác nhận trên trình duyệt; không lộ tên sự kiện riêng tư (BR-02) |
| 21 | `TC-160` Kịch bản End-to-End E2E-02 (Demo 2): tái xếp lịch khi bỏ lỡ buổi học | Giao diện và backend TV2, TV3 (Playwright) | Báo lỡ buổi học, nhận khung giờ bù không đè lịch cố định và chọn bằng một chạm trên trình duyệt (BR-01, BR-03) |
| 22 | `TC-03` Chấp nhận tệp `.ics` đúng 5 MB (5.242.880 byte) | Endpoint nạp lịch TV2 | Biên trên của BR-05, chứng minh 1 MB = 1024 × 1024 byte |
| 23 | `TC-04` Giao diện chặn tệp 5.242.881 byte | `ImportFileForm` (TV2) | Chặn tệp vượt 5 MB ngay tại giao diện, báo lỗi tiếng Việt (BR-05) |
| 24 | `TC-129` Tệp `.ics` có 25 khối VEVENT lỗi | `POST /api/events/import/ics` (TV2) | Trả `422 FILE_INVALID` với đúng 20 lỗi trong `details` và `totalErrors = 25` (BR-06) |
| 25 | `TC-30` Nhập 06:30 Thứ Hai giờ Việt Nam và hiển thị lại | `EventForm`, `WeekCalendar` (TV2) | Gửi API `23:30Z` Chủ Nhật và hiển thị lại đúng 06:30 Thứ Hai (BR-07) |
| 26 | `TC-142` Tên đề xuất buổi họp 0, 1, 200, 201 code point | `POST /api/groups/{groupId}/meeting-proposals` (TV4) | Biên dưới và biên trên của BR-08 trên dữ liệu của TV4 |
| 27 | `TC-56` Hiển thị tên dài tối đa, cắt bớt kèm dấu "..." nhưng không cắt dữ liệu gốc | Giao diện thẻ nhóm, hồ sơ, sự kiện, việc cần làm, thẻ Kanban (TV1, TV2, TV5) | Tên dài đúng 100 và 200 ký tự hiển thị gọn trong khung mà dữ liệu gốc vẫn đủ (BR-08) |
| 28 | `TC-139` Việc cần làm cách hạn hơn 24 giờ sinh đủ 2 mốc nhắc | `POST /api/tasks`, `GET /api/users/me/reminders` (TV4) | Mốc nhắc 24 giờ và 1 giờ trước hạn tính đúng theo UTC (BR-04, BR-07) |
| 29 | `TC-169` Hai lượt quét nhắc việc (`ReminderJob`) chạy đồng thời | `ReminderJob`, bảng `reminders` (TV4) | Mỗi mốc nhắc chỉ được gửi đúng 1 lần nhờ khóa dòng `FOR UPDATE SKIP LOCKED` |

### 2.2 Đặc tả các test case

Mục này đặc tả 10 test case quan trọng nhất, mỗi module 2 test case theo phân công: TV1 (`TC-147`, `TC-63`), TV2 (`TC-158`, `TC-30`), TV3 (`TC-143`, `TC-144`), TV4 (`TC-159`, `TC-160`), TV5 (`TC-146`, `TC-56`). Các test case trải trên các tầng Integration (API), Frontend (UI) và End-to-End, gồm cả 2 tình huống demo. Dòng Actual Output và Result do thành viên phụ trách module điền khi chạy chính thức.

#### 2.2.1 Test case 1

**Bảng 2.2: Đặc tả test case TC-147**

| **Test case** | **TC-147: Kịch bản tích hợp IT-06, vòng đời tài khoản, liên kết mời, chuyển Trưởng nhóm và rời nhóm** |
| :--- | :--- |
| Related Use case | U001 Đăng ký (US-01); U002 Đăng nhập (US-02); U003 Tạo nhóm (US-03); U004 Tạo và tạo lại liên kết mời (US-04); U005 Tham gia nhóm (US-05); U006 Cập nhật hồ sơ (US-06); U007 Rời nhóm (US-07) |
| Context | CSDL PostgreSQL kiểm thử sạch (`TEST_DATABASE_URL`). Hạn 7 ngày của liên kết mời được kiểm tra bằng cách cập nhật trực tiếp `invitation_links.expires_at` trong CSDL kiểm thử (fake timer không đổi được `now()` của PostgreSQL). |
| Input Data | Người dùng A, B, C, D (email theo mẫu `it-...@it.studysync-test.example.com`). Mật khẩu sai quy tắc: `abc12`, `abcdefgh`, `12345678`, chuỗi 73 ký tự. Tên hiển thị mới `"  Nguyễn Văn An (K24)  "` và chuỗi 101 ký tự. Nhóm "Nhóm vòng đời"; thẻ "Thẻ của B", "Thẻ của A", "Thẻ của D"; đề xuất họp "Họp vòng đời nhóm". |
| Expected Output | Đăng ký trùng email (khác hoa thường) trả `409 CONFLICT`; mật khẩu sai quy tắc trả `400`; đăng nhập sai mật khẩu trả `401`. Cập nhật hồ sơ `PATCH /api/users/me`: tên được cắt khoảng trắng hai đầu, 101 ký tự trả `400` (BR-08). Liên kết cũ sau khi tạo lại trả `404`; tham gia lần đầu `201` (`alreadyMember = false`), lần hai `200` (`alreadyMember = true`); liên kết hết hạn trả `404`. Thành viên thường D rời nhóm: thẻ của D về chưa giao. Chuyển Trưởng nhóm trả 200 (`myRole = "member"`), B có `canOrganizeMeetings = false`. Trưởng nhóm rời nhóm thiếu `successorId` trả `400`, có `successorId` trả 200 (`groupDeleted = false`), thẻ của A về chưa giao, `totalCount` của đề xuất họp giảm. Thành viên cuối rời nhóm trả 200 (`groupDeleted = true`), các bảng của nhóm bị xóa theo `ON DELETE CASCADE`, lịch cá nhân của A còn nguyên. Mức lỗi nếu không đạt: High. |
| Test steps | 1. Đăng ký, đăng nhập, `GET /api/users/me`. 2. `PATCH /api/users/me`. 3. A tạo nhóm, `POST .../invite-link`, `POST .../invite-link/regenerate`. 4. Kiểm tra `GET /api/invitations/{token}` với token cũ và mới; B gọi `POST /api/invitations/{token}/join` hai lần, D tham gia nhóm. 5. Cho liên kết hết hạn và thử lại với C. 6. Giao thẻ cho B, A, D và gửi đề xuất họp; D rời nhóm. 7. `PUT /api/groups/{groupId}/leader` sang B rồi chuyển lại A. 8. A gọi `POST /api/groups/{groupId}/leave` không có và có `successorId = B`. 9. Thành viên cuối B rời nhóm và kiểm tra dữ liệu nhóm cùng lịch cá nhân của A. |
| Actual Output | `API-IT-08` Pass (8/8 ca, trong đó ca vòng đời nhóm đạt `792 ms`) khi chạy trên PostgreSQL 18 cục bộ ngày `07/12/2026` tại commit `437836a` (tổng bộ `test:integration` đạt `32/32`, `10.04s`): đạt trọn vẹn đăng ký/đăng nhập, `PATCH /api/users/me`, tạo/tạo lại/hết hạn liên kết mời, join lặp, D rời nhóm, chuyển Trưởng nhóm, A rời nhóm kèm `successorId` và xóa `CASCADE` khi thành viên cuối rời (giữ nguyên `fixed_events` của A). |
| Result | Passed |

#### 2.2.2 Test case 2

**Bảng 2.3: Đặc tả test case TC-63**

| **Test case** | **TC-63: Bảo mật lịch cá nhân khi thành viên mới tham gia nhóm bằng liên kết mời (BR-02)** |
| :--- | :--- |
| Related Use case | U004 Tạo liên kết mời (US-04); U005 Tham gia nhóm bằng liên kết mời (US-05); U031 Tìm giờ họp chung (US-23) |
| Context | CSDL PostgreSQL kiểm thử sạch (`TEST_DATABASE_URL`). Sinh viên C đã có sẵn sự kiện cố định, việc cần làm và khung giờ học trong lịch cá nhân trước khi vào nhóm. Trưởng nhóm và một thành viên đã ở trong nhóm; giờ hệ thống cố định lúc 06:00 Thứ Hai 07/01/2030 giờ Việt Nam (`2030-01-06T23:00:00.000Z`). |
| Input Data | Sự kiện cố định riêng của C: `title = "Khám bệnh riêng tư của C"`, `startsAt = 2030-01-08T01:00:00.000Z`, `endsAt = 2030-01-08T03:00:00.000Z`, `kind = "other"`, `location = "Phòng khám Bí Mật 99"`, `notes = "Ghi chú y tế không được lộ"`. Việc cần làm của C: `title = "Bài tập riêng của C"` đã xếp khung `study_slots`. `token` liên kết mời của nhóm. |
| Expected Output | C tham gia nhóm thành công (`201`, `alreadyMember = false`). Mọi phản hồi của các API nhóm mà Trưởng nhóm gọi (`GET /api/groups/{groupId}`, `POST .../meeting-slots/search`, `GET .../cards`, `GET .../meeting-proposals`) không chứa `email`, tên, loại, địa điểm, ghi chú, nguồn của sự kiện cố định, cũng không chứa dữ liệu việc cần làm hay `studySlot.id` của C; API tìm giờ họp chỉ dùng `startsAt`, `endsAt` của `fixed_events` để tính bận hoặc rảnh (khi tìm vào khoảng `study_slots` đầu tiên của C vẫn rảnh `3/3`, khi tìm vào khoảng bận của C trả `partialSlots` chỉ có `displayName`). Mức lỗi nếu không đạt: Blocker (vi phạm BR-02). |
| Test steps | 1. C tạo sự kiện cố định, việc cần làm và xác nhận xếp lịch để có `study_slots`. 2. C gọi `GET /api/invitations/{token}` rồi `POST /api/invitations/{token}/join`. 3. Trưởng nhóm gọi `GET /api/groups/{groupId}`, `POST /api/groups/{groupId}/meeting-slots/search` (khoảng trống, khoảng bận của C và khoảng `study_slots` đầu tiên của C), `GET /api/groups/{groupId}/cards` và `GET /api/groups/{groupId}/meeting-proposals`. 4. Chuyển toàn bộ phản hồi ở bước 3 thành chuỗi và kiểm tra không xuất hiện bất kỳ chuỗi nhận diện hay trường riêng tư nào của C. |
| Actual Output | `API-IT-08` ca `TC-63` Pass (`1/1`, `403 ms`) trên PostgreSQL 18 cục bộ ngày `07/12/2026` tại commit `437836a`: C vào nhóm hợp lệ, API tìm giờ họp chỉ phản ánh bận/rảnh từ `fixed_events` kèm `displayName`, bỏ qua `study_slots` và không lộ `email`, `title`, `location`, `notes`, `source` hay `kind`. |
| Result | Passed |

#### 2.2.3 Test case 3

**Bảng 2.4: Đặc tả test case TC-158**

| **Test case** | **TC-158: Kịch bản tích hợp IT-05, nạp tệp lịch, biên 5 MB, dừng ngắt nguyên tử và cảnh báo trùng lịch** |
| :--- | :--- |
| Related Use case | U014 Nạp lịch từ tệp `.ics` (US-11); U015 Nạp lịch từ tệp `.csv` (US-15) |
| Context | Sinh viên đã đăng nhập. Tệp mẫu lấy từ `samples/import/` hoặc sinh trong mã test (tệp 5 MB không lưu vào repo). |
| Input Data | (a) `hop-le.ics` có 2 VEVENT hợp lệ. (b) Tệp `.ics` đúng 5.242.880 byte. (c) Tệp `.ics` 5.242.881 byte. (d) `trung-lich.ics` có 2 VEVENT trùng giờ. (e) `thieu-dtstart.ics` có 2 VEVENT hợp lệ và 1 VEVENT thiếu `DTSTART`. (f) `samples/import/ics/err_F5_over_20_errors.ics` có 25 VEVENT lỗi. (g) `samples/import/csv/err_A3_missing_required_cols.csv` thiếu cột bắt buộc. (h) `samples/import/csv/00_valid_standard.csv` hợp lệ, đủ 7 cột bắt buộc. |
| Expected Output | (a) HTTP 200, `totalEvents = 2`, không có `warnings`. (b) HTTP 200 (biên BR-05). (c) `413 FILE_TOO_LARGE` (BR-05). (d) HTTP 200 kèm `warnings[].code = "FIXED_EVENT_OVERLAP"` (BR-01). (e) `422 FILE_INVALID`, `details` có số dòng bắt đầu khối VEVENT lỗi, số sự kiện cố định trong CSDL không đổi (BR-06). (f) `422 FILE_INVALID`, `details` có đúng 20 phần tử, `totalErrors = 25`, CSDL không đổi (BR-06). (g) `422 FILE_INVALID`. (h) HTTP 200, các sự kiện được lưu vào lịch cá nhân. Mức lỗi nếu không đạt: High. |
| Test steps | Lần lượt gửi các tệp (a) đến (f) lên `POST /api/events/import/ics` và các tệp (g), (h) lên `POST /api/events/import/csv`; sau các tệp (e), (f) đếm lại số sự kiện cố định của người dùng trong CSDL. |
| Actual Output | Thành viên phụ trách điền khi chạy chính thức. Tham khảo lần chạy Integration Test ngày 30/11/2026: `API-IT-07` Pass (1/1). |
| Result | Passed / Failed |

#### 2.2.4 Test case 4

**Bảng 2.5: Đặc tả test case TC-30**

| **Test case** | **TC-30: Nhập 06:30 Thứ Hai giờ Việt Nam, gửi API 23:30Z Chủ Nhật và hiển thị lại đúng (BR-07)** |
| :--- | :--- |
| Related Use case | U011 Nhập sự kiện cố định (US-08); U013 Xem lịch tuần (US-10) |
| Context | Kiểm thử thành phần giao diện bằng Vitest và React Testing Library (jsdom). Biểu mẫu thêm sự kiện cố định và lưới Lịch tuần; lời gọi API được giả lập để đọc payload. |
| Input Data | Ngày Thứ Hai 02/11/2026, giờ bắt đầu 06:30, giờ kết thúc 08:30 (giờ Việt Nam). |
| Expected Output | Payload gửi API có `"startsAt": "2026-11-01T23:30:00.000Z"` (Chủ Nhật theo UTC) và `"endsAt": "2026-11-02T01:30:00.000Z"`. Khi nhận lại dữ liệu từ API, lưới Lịch tuần hiển thị sự kiện lúc 06:30 đến 08:30 trên cột Thứ Hai 02/11/2026. Mức lỗi nếu không đạt: High. |
| Test steps | 1. Render biểu mẫu thêm sự kiện cố định. 2. Chọn ngày, giờ bắt đầu, giờ kết thúc như Input Data rồi bấm "Lưu". 3. Kiểm tra payload của lời gọi API. 4. Render lưới Lịch tuần với dữ liệu API trả về và kiểm tra vị trí khối sự kiện. |
| Actual Output | Thành viên phụ trách điền khi chạy chính thức. |
| Result | Passed / Failed |

#### 2.2.5 Test case 5

**Bảng 2.6: Đặc tả test case TC-143**

| **Test case** | **TC-143: Kịch bản tích hợp IT-01, luồng xếp lịch học hoàn chỉnh** |
| :--- | :--- |
| Related Use case | U011 Nhập sự kiện cố định (US-08); U012 Thêm việc cần làm (US-09); U021 Đề xuất và xác nhận khung giờ học (US-17, US-18); U013 Xem lịch tuần (US-10) |
| Context | Sinh viên đã đăng ký và đăng nhập, có JWT hợp lệ. Giờ hệ thống cố định lúc 06:00 Thứ Hai 07/01/2030 giờ Việt Nam (`2030-01-06T23:00:00.000Z`). Chạy trên CSDL PostgreSQL kiểm thử riêng (`TEST_DATABASE_URL`). |
| Input Data | Sự kiện "Lớp Toán": `2030-01-07T00:00:00.000Z` đến `2030-01-07T02:00:00.000Z` (07:00–09:00 Thứ Hai). Sự kiện "Lớp Lý": `2030-01-07T03:00:00.000Z` đến `2030-01-07T05:00:00.000Z` (10:00–12:00 Thứ Hai). Việc cần làm "Ôn thi CSDL": `dueAt = 2030-01-11T10:00:00.000Z` (17:00 Thứ Sáu), `durationMinutes = 120`, `priority = "high"`. Tham số lịch tuần `weekStart = 2030-01-07T00:00:00.000Z`. |
| Expected Output | Bước 4: HTTP 200, đề xuất `status = "pending"`, `taskResults[].result = "full"`, mọi khung giờ không giao với 2 sự kiện cố định và kết thúc trước hạn chót (BR-01); lịch tuần lúc này chưa có khung `scheduled` nào (BR-03). Bước 5: HTTP 200, `status = "accepted"`, mọi phần tử `savedSlots[]` có `status = "scheduled"`. Bước 6: HTTP 200, lịch tuần có đủ 2 sự kiện cố định, việc "Ôn thi CSDL" và các khung `scheduled` vừa lưu; mọi mốc thời gian có dạng UTC có mili giây `.000Z` (BR-07). Mức lỗi nếu không đạt: Blocker. |
| Test steps | 1. `POST /api/events` tạo "Lớp Toán". 2. `POST /api/events` tạo "Lớp Lý". 3. `POST /api/tasks` tạo "Ôn thi CSDL". 4. `POST /api/scheduler/auto-plan`, sau đó gọi `GET /api/schedule/week` để kiểm tra lịch chưa đổi. 5. `POST /api/scheduler/confirm` với `{ "proposalId": "<id bước 4>", "action": "accept" }`. 6. `GET /api/schedule/week?weekStart=2030-01-07T00:00:00.000Z`. |
| Actual Output | Lần chạy lại ngày 08/12/2026 (các lần chạy trước: 30/11/2026 và 07/12/2026; commit và tổng số ca xem [`integration-tests.md`](./integration-tests.md) mục 8) trên PostgreSQL cục bộ (`studysync_test`), nhánh `test/tv3-core-testcases`, lệnh `npm run test:integration`: `API-IT-01` Pass (1/1). Đề xuất `pending`, `taskResults[].result = "full"`, không khung nào giao 2 sự kiện cố định; lịch tuần chưa có khung `scheduled` trước bước xác nhận; sau xác nhận, lịch tuần có đủ 2 sự kiện cố định, việc "Ôn thi CSDL" và các khung vừa lưu, mọi mốc thời gian dạng `.000Z`. |
| Result | Passed |

#### 2.2.6 Test case 6

**Bảng 2.7: Đặc tả test case TC-144**

| **Test case** | **TC-144: Kịch bản tích hợp IT-02 (Demo 2), báo lỡ buổi học và chọn khung giờ bù 1 chạm** |
| :--- | :--- |
| Related Use case | U022 Báo lỡ buổi học và nhận khung giờ bù (US-19, US-20); U021 Xác nhận đề xuất (US-18) |
| Context | Sinh viên đã có lịch như Test case 5 (`TC-143`) và đã chấp nhận đề xuất, nên có ít nhất 1 khung học `scheduled`. Giờ hệ thống được đẩy tới 5 phút sau `startsAt` của khung đầu tiên (khung đã đến giờ bắt đầu). |
| Input Data | `slotId` của khung `scheduled` đầu tiên (khung bị lỡ). Hai sự kiện cố định "Lớp Toán", "Lớp Lý" và việc "Ôn thi CSDL" (`dueAt = 2030-01-11T10:00:00.000Z`, `durationMinutes = 120`) như Test case 5 (`TC-143`). |
| Expected Output | Bước 1: HTTP 200, khung cũ chuyển sang `missed`; `data.proposal.kind = "makeup"`, `status = "pending"`, có 1 hoặc 2 khung bù không giao sự kiện cố định (BR-01), bắt đầu sau thời điểm hiện tại, nằm trong 7 ngày tới và kết thúc trước hạn chót. Bước 2: HTTP 200, khung được chọn chuyển sang `scheduled`, khung bù còn lại bị xóa (BR-03). Bước 3: gọi lặp vẫn HTTP 200 và không sinh thêm khung mới. Bước 4: khung cũ giữ `missed`, khung bù hiển thị `scheduled`. Mức lỗi nếu không đạt: Blocker. |
| Test steps | 1. `POST /api/scheduler/missed-session` với `{ "slotId": "<khung bị lỡ>" }`. 2. `POST /api/scheduler/confirm` với `{ "proposalId": "<id đề xuất bù>", "action": "accept", "slotId": "<khung bù được chọn>" }`. 3. Gửi lại đúng yêu cầu ở bước 2 (mô phỏng chạm nhiều lần). 4. `GET /api/schedule/week?weekStart=2030-01-07T00:00:00.000Z`. Luồng lỗi: báo lỡ khung chưa đến giờ hoặc khung đã `studied` phải trả `400 VALIDATION_ERROR`; khi không còn chỗ bù trả HTTP 200 kèm cảnh báo `NO_MAKEUP_SLOT`, `data.proposal = null`. |
| Actual Output | Lần chạy lại ngày 08/12/2026 (các lần chạy trước: 30/11/2026 và 07/12/2026; commit và tổng số ca xem [`integration-tests.md`](./integration-tests.md) mục 8) trên PostgreSQL cục bộ (`studysync_test`), nhánh `test/tv3-core-testcases`, lệnh `npm run test:integration`: `API-IT-03` Pass (2/2). Luồng chính: khung cũ chuyển `missed`; đề xuất `makeup` có đúng 2 khung bù ở hai ngày khác nhau, không giao sự kiện cố định, nằm trong 7 ngày tới và trước hạn chót; chọn khung thứ nhất thì khung bù còn lại bị xóa, không có trên lịch tuần (BR-03); chạm xác nhận lần hai vẫn HTTP 200, danh sách khung trên lịch tuần không đổi; trạng thái cuối trên lịch tuần: khung cũ giữ `missed`, khung bù là `scheduled`; báo lỡ khung chưa đến giờ và khung đã `studied` đều trả `400 VALIDATION_ERROR`. Luồng `NO_MAKEUP_SLOT`: HTTP 200, có cảnh báo `NO_MAKEUP_SLOT`, `data.proposal = null`, `missedSlot.status = "missed"`. |
| Result | Passed |

#### 2.2.7 Test case 7

**Bảng 2.8: Đặc tả test case TC-159**

| **Test case** | **TC-159: Kịch bản End-to-End E2E-01 (Demo 1), tìm giờ họp nhóm 5 người** |
| :--- | :--- |
| Related Use case | U014 Nạp lịch từ tệp `.ics` (US-11); U031 Tìm giờ họp chung (US-23); U032 Gửi lời mời họp (US-24); U033 Xác nhận lời mời họp (US-25) |
| Context | Chạy tự động bằng Playwright (`e2e/tests/e2e-01-group-meeting.spec.ts`) trên trình duyệt Google Chrome thật, kết nối bản dựng production-like cục bộ (`backend` cổng `3100`, `frontend` `vite preview` cổng `4173`) và CSDL PostgreSQL 16 kiểm thử riêng (`studysync_test`, dọn dữ liệu giả trước và sau khi chạy). Nhóm gồm 5 tài khoản giả (`Trưởng nhóm` và 4 thành viên) đã tham gia cùng nhóm "Nhóm Đồ Án 04 E2E" qua liên kết mời. |
| Input Data | 5 tài khoản giả (`e2e-...@e2e.studysync-test.example.com`), mỗi tài khoản 1 tệp `.ics` hợp lệ cho tuần kế tiếp (giờ Việt Nam) chứa sự kiện cố định mang tên, địa điểm và ghi chú riêng tư (ví dụ `"Khám nha sĩ riêng tư của Kiên"` tại `"Phòng khám Q1"`, `"Ca làm thêm bí mật của Nhi"` tại `"Quán cà phê Quận 3"`, `"Học gia sư riêng của QAThư"`, `"Lịch phỏng vấn kín của HAThư"`, `"Lịch tập gym cá nhân của Hưng"`), bố trí bận rải rác Thứ Hai – Thứ Ba để giữ chung nhiều khung rảnh hoàn toàn 5/5. Tiêu đề buổi họp: `"Họp chốt báo cáo kiểm thử M5"`, thời lượng 60 phút. |
| Expected Output | 1. Cả 5 thành viên nạp tệp `.ics` thành công tại `/calendar/import`, hiển thị thông báo `"Nạp thành công 1 sự kiện vào lịch cá nhân"`. 2. Khi Trưởng nhóm mở `/groups/{groupId}/meetings` và chuyển sang tuần mục tiêu, API `POST /api/groups/{groupId}/meeting-slots/search` trả HTTP `200`, `allFreeSlots[]` có `availableCount = 5`, `totalMembers = 5`, mọi mốc thời gian chuẩn ISO 8601 UTC `.000Z` (BR-07). 3. Cả phản hồi mạng lẫn toàn bộ nội dung DOM bản đồ nhiệt chỉ hiện trạng thái rảnh/bận (`5/5`, `"Cả 5 người rảnh"`) và tên hiển thị, tuyệt đối không xuất hiện bất kỳ tên sự kiện, địa điểm hay ghi chú riêng tư nào (BR-02). 4. Bấm `"Gửi lời mời họp"` -> `"Xác nhận gửi lời mời"` trả HTTP `201`, `invitationsSent = 4`, thẻ cuộc họp hiện `"Đã xác nhận: 1"`, `"Chờ phản hồi: 4"`. 5. Thành viên A đăng nhập, mở tab `"Lời mời chờ phản hồi (1)"`, bấm `"Chấp nhận"` 1 chạm trả HTTP `200` (`status = "accepted"`), tab cập nhật về `(0)`. 6. Trưởng nhóm tải lại trang thấy `"Đã xác nhận: 2"`, `"Chờ phản hồi: 3"`; bấm `"Xem phản hồi"` hiển thị Thành viên A `"Đã xác nhận"` và phản hồi API chi tiết không chứa `email` hay dữ liệu lịch cá nhân (BR-02). Mức lỗi nếu không đạt: Blocker. |
| Test steps | 1. Từng thành viên trong 5 tài khoản đăng nhập qua `/login`, mở `/calendar/import`, chọn tệp `.ics` cá nhân và bấm `"Tải lên và nạp thời khóa biểu"`. 2. Trưởng nhóm đăng nhập, mở `/groups/{groupId}/meetings`, bấm nút `"Tuần sau"` để kích hoạt tìm giờ họp chung và kiểm tra payload mạng lẫn DOM trang. 3. Bấm `"Gửi lời mời họp"`, nhập tiêu đề `"Họp chốt báo cáo kiểm thử M5"`, bấm `"Xác nhận gửi lời mời"`. 4. Đăng xuất và đăng nhập tài khoản Thành viên A, mở `/groups/{groupId}/meetings`, chọn tab `"Lời mời chờ phản hồi (1)"` và bấm `"Chấp nhận"`. 5. Đăng nhập lại Trưởng nhóm, mở `/groups/{groupId}/meetings`, kiểm tra bộ đếm phản hồi và bấm `"Xem phản hồi"` để soát chi tiết thành viên và kiểm tra không rò rỉ dữ liệu BR-02. |
| Actual Output | Đạt 100% khi chạy Playwright ngày 07/12/2026 (`e2e/tests/e2e-01-group-meeting.spec.ts`, 12,8 giây trên Google Chrome + PostgreSQL 16 `studysync_test`): cả 5 thành viên nạp `.ics` thành công; API `search` trả HTTP `200` với khung 5/5 chuẩn UTC `.000Z`, 0 chuỗi sự kiện/địa điểm/ghi chú riêng tư rò rỉ trên network và DOM (BR-02); gửi lời mời trả HTTP `201` (`invitationsSent = 4`); Thành viên A xác nhận 1 chạm trả HTTP `200`; Trưởng nhóm thấy cập nhật tức thì `"Đã xác nhận: 2"`, `"Chờ phản hồi: 3"`, chi tiết không lộ email/sự kiện cá nhân. Đồng nhất với kết quả Integration Test `API-IT-04` (Pass) và biên bản nghiệm thu Release v0.1 (`#149`). |
| Result | Passed |

#### 2.2.8 Test case 8

**Bảng 2.9: Đặc tả test case TC-160**

| **Test case** | **TC-160: Kịch bản End-to-End E2E-02 (Demo 2), tái xếp lịch khi bỏ lỡ buổi học** |
| :--- | :--- |
| Related Use case | U022 Báo lỡ buổi học và nhận khung giờ bù (US-19, US-20); U021 Xác nhận đề xuất (US-18); U013 Xem lịch tuần (US-10) |
| Context | Chạy tự động bằng Playwright (`e2e/tests/e2e-02-missed-session.spec.ts`) trên trình duyệt Google Chrome thật, kết nối bản dựng production-like cục bộ (`backend` cổng `3100`, `frontend` `vite preview` cổng `4173`) và CSDL PostgreSQL 16 kiểm thử riêng (`studysync_test`). Tài khoản sinh viên giả đã có 2 sự kiện cố định, 1 việc cần làm và 1 khung giờ học `"Đã xếp"` đã đến giờ bắt đầu trong tuần hiện tại (mô phỏng qua cập nhật `starts_at`/`ends_at` trong CSDL kiểm thử về trước thời điểm hiện tại 90 phút). |
| Input Data | Tài khoản sinh viên giả (`e2e-...@e2e.studysync-test.example.com`). Sự kiện cố định ngày kế tiếp: `"Lớp Toán cố định"` (07:00–09:00 giờ VN) và `"Ca làm thêm tối"` (18:00–21:00 giờ VN). Việc cần làm: `"Ôn thi CSDL"`, `durationMinutes = 60`, `priority = "high"`, hạn chót 17:00 giờ VN sau 4 ngày. Một khung `study_slots` trạng thái `scheduled` của việc `"Ôn thi CSDL"` đã qua giờ bắt đầu. |
| Expected Output | 1. Sau khi đăng nhập, `/calendar` hiển thị buổi học `"Ôn thi CSDL"`. 2. Tại `/scheduler`, chọn `"Báo việc phát sinh"` -> `"Bỏ lỡ buổi học"` -> chọn khung `"Ôn thi CSDL"` -> bấm `"Ghi nhận bỏ lỡ và xem khung bù"`: API `POST /api/scheduler/missed-session` trả HTTP `200`, khung cũ chuyển `status = "missed"`, `proposal.kind = "makeup"`, `status = "pending"`, trả về 1–2 khung giờ bù chuẩn UTC `.000Z` (BR-07), không giao với `"Lớp Toán cố định"` và `"Ca làm thêm tối"` (BR-01), nằm trong 7 ngày tới và kết thúc trước hạn chót. 3. Hộp thoại `"Xem trước thay đổi"` hiển thị `"Buổi đã lỡ"` và nhóm chọn `"Chọn khung giờ bù"`; gọi `GET /api/schedule/week` trước khi xác nhận cho thấy lịch tuần chưa có khung giờ bù nào (BR-03). 4. Chạm chọn 1 khung giờ bù và bấm `"Chấp nhận thay đổi"`: API `POST /api/scheduler/confirm` trả HTTP `200` (`status = "accepted"`), trình duyệt tự chuyển về `/calendar` kèm thông báo `"Đã áp dụng lịch mới: lưu 1 khung giờ học vào lịch tuần."`, buổi cũ giữ trạng thái `missed`, khung bù ở trạng thái `scheduled`. 5. Gửi lặp lại yêu cầu `confirm` với cùng `proposalId` và `slotId` vẫn trả HTTP `200`, không tạo thêm khung trùng (BR-03). Mức lỗi nếu không đạt: Blocker. |
| Test steps | 1. Khởi tạo sinh viên giả, 2 sự kiện cố định, việc `"Ôn thi CSDL"` và khung học đã đến giờ bắt đầu trên `studysync_test`. 2. Đăng nhập qua `/login`, xác nhận `/calendar` hiển thị `"Ôn thi CSDL"`. 3. Mở `/scheduler`, bấm `"Báo việc phát sinh"`, chọn radio `"Bỏ lỡ buổi học"`, chọn buổi `"Ôn thi CSDL"` và bấm `"Ghi nhận bỏ lỡ và xem khung bù"`. 4. Kiểm tra phản hồi `missed-session`, kiểm tra hộp thoại `"Xem trước thay đổi"` và xác minh `GET /api/schedule/week` chưa chứa khung bù (BR-03). 5. Chạm chọn khung giờ bù đề xuất và bấm `"Chấp nhận thay đổi"`. 6. Kiểm tra điều hướng về `/calendar`, thông báo thành công, trạng thái `missed`/`scheduled` trên lịch tuần và kiểm tra tính idempotent khi gửi lặp `confirm`. |
| Actual Output | Đạt 100% khi chạy Playwright ngày 07/12/2026 (`e2e/tests/e2e-02-missed-session.spec.ts`, 2,0 giây trên Google Chrome + PostgreSQL 16 `studysync_test`): báo lỡ trả HTTP `200` với 2 khung giờ bù không giao lịch cố định (BR-01) và chuẩn UTC `.000Z` (BR-07); lịch tuần chưa thêm khung bù trước khi bấm xác nhận (BR-03); chạm chọn khung bù và bấm `"Chấp nhận thay đổi"` trả HTTP `200`, chuyển về `/calendar` kèm thông báo thành công, buổi cũ giữ `missed`, khung bù ở trạng thái `scheduled`; gọi lặp `confirm` trả HTTP `200` không sinh khung trùng. Đồng nhất với `API-IT-03` (Pass) và biên bản nghiệm thu Release v0.1 (`#149`). |
| Result | Passed |

#### 2.2.9 Test case 9

**Bảng 2.10: Đặc tả test case TC-146**

| **Test case** | **TC-146: Kịch bản tích hợp IT-04, bảng Kanban và thống kê giờ học tuần** |
| :--- | :--- |
| Related Use case | U041 Tạo thẻ Kanban (US-29); U042 Chuyển cột thẻ (US-30); U043 Giao thẻ (US-31); U044 Lọc thẻ (US-32); U046 Sửa, xóa thẻ (US-34); U024 Đánh dấu đã học (US-22); U045 Thống kê giờ học tuần (US-33) |
| Context | Nhóm gồm Trưởng nhóm, thành viên A, thành viên B và 1 người ngoài nhóm. Giờ hệ thống cố định lúc 06:00 Thứ Hai 07/01/2030 giờ Việt Nam. |
| Input Data | Thẻ "Viết báo cáo" (Trưởng nhóm tạo, hạn 17:00 Thứ Sáu 11/01/2030), thẻ "Chuẩn bị slide" (B tạo, hạn 17:00 Thứ Tư 09/01/2030), thẻ "Soát lỗi chính tả" (Trưởng nhóm tạo, hạn 17:00 Thứ Sáu). Việc cá nhân của B "Ôn tập cá nhân của B", `durationMinutes = 60`. Khoảng thống kê `from = 2030-01-06T17:00:00.000Z`, `to = 2030-01-13T17:00:00.000Z`. Tên thẻ 200 và 201 ký tự để kiểm tra BR-08. |
| Expected Output | Giao thẻ: A hoặc B gọi trả `403 FORBIDDEN`, Trưởng nhóm gọi trả HTTP 200. Chuyển cột: chuyển được theo mọi hướng giữa `todo`, `in_progress`, `done`; giá trị khác trả `400`. Sửa, xóa: A (được giao nhưng không phải người tạo) nhận `403`; Trưởng nhóm sửa trả 200, xóa trả `204` không có nội dung. Danh sách thẻ sắp theo `dueAt`, `createdAt`, `id` tăng dần; lọc `assigneeId` và `unassigned` trả đúng tập thẻ. Tên 201 ký tự trả `400 VALIDATION_ERROR`, 200 ký tự trả 201 (BR-08). Người ngoài nhóm xem thẻ nhận `403`. Thống kê: `totalMinutes` của B bằng đúng số phút khung đã học, kể cả khi việc gốc bị xóa (khung `studied` còn lại với `taskId = null`); `totalMinutes` của A bằng 0; tuần nằm hoàn toàn ở tương lai trả `400`. Mức lỗi nếu không đạt: High. |
| Test steps | 1. Tạo 3 thẻ bằng `POST /api/groups/{groupId}/cards`. 2. A, B rồi Trưởng nhóm lần lượt gọi `PATCH .../cards/{cardId}/assignee` giao thẻ "Viết báo cáo" cho A. 3. A gọi `PATCH .../cards/{cardId}/status` qua các cột. 4. A rồi Trưởng nhóm gọi `PATCH .../cards/{cardId}` và `DELETE .../cards/{cardId}`. 5. Gọi `GET .../cards`, `?assigneeId=<id A>`, `?assigneeId=unassigned`. 6. B xếp lịch, chấp nhận, đánh dấu `POST /api/scheduler/completed-session`, rồi xóa việc gốc bằng `DELETE /api/tasks/{taskId}`. 7. A và B gọi `GET /api/statistics/weekly`. |
| Actual Output | Pass trên `backend/tests/tv5-integration.test.ts` (`TC-146 Kịch bản tích hợp IT-04`, commit `9799bd1`, 26/11/2026) và kết quả Integration Test CSDL PostgreSQL thật ngày 30/11/2026 trên commit `7ba7d6e`: `API-IT-06` Pass (1/1), `API-IT-10` Pass (1/1). Phân quyền giao/sửa/xóa thẻ Kanban (`403`/`200`/`204`), lọc và sắp xếp thẻ (`dueAt`, `createdAt`, `id` tăng dần), kiểm tra BR-08 (200/201 ký tự) và cộng phút học tuần (kể cả khung `studied` có `taskId = null`) đều khớp kết quả mong đợi. |
| Result | Passed |

#### 2.2.10 Test case 10

**Bảng 2.11: Đặc tả test case TC-56**

| **Test case** | **TC-56: Hiển thị tên dài tối đa, cắt bớt kèm dấu "..." nhưng không cắt dữ liệu gốc (BR-08)** |
| :--- | :--- |
| Related Use case | U003 Tạo nhóm (US-03); U006 Cập nhật hồ sơ (US-06); U011 Nhập sự kiện cố định (US-08); U012 Thêm việc cần làm (US-09); U041 Tạo thẻ Kanban (US-29) |
| Context | Kiểm thử thành phần giao diện bằng Vitest và React Testing Library (jsdom). Phần hiển thị dấu "..." thực tế được kiểm bằng mắt trên trình duyệt. |
| Input Data | Tên nhóm và tên hiển thị dài đúng 100 ký tự; tên thẻ Kanban, sự kiện, việc cần làm dài đúng 200 ký tự. |
| Expected Output | Các phần tử hiển thị tên có thuộc tính cắt bớt (ví dụ lớp `truncate`, `text-overflow: ellipsis`) khi tràn khung; chuỗi dữ liệu gốc trong state hoặc props vẫn đủ 100 và 200 ký tự. Mức lỗi nếu không đạt: Low. |
| Test steps | 1. Render thẻ nhóm, hồ sơ, thẻ Kanban và sự kiện với dữ liệu ở Input Data. 2. Kiểm tra lớp cắt bớt trên phần tử hiển thị. 3. Kiểm tra dữ liệu gốc không bị cắt. 4. Mở trên trình duyệt để xác nhận dấu "..." hiển thị đúng. |
| Actual Output | Pass 100% phần kiểm thử tự động RTL (jsdom) trên `frontend/tests/pages/Br08FormsAndTruncation.test.tsx`, `frontend/tests/pages/CalendarPage.test.tsx` và `frontend/tests/pages/KanbanPage.test.tsx` (`TC-KB-16`) qua các commit `a7536c0`, `c87afe8`, `049d0e6`, `1a07dd8`, `eab2fd5` (07/12/2026, bộ test frontend `416/416 Pass` trên `30/30` file): tên nhóm, hồ sơ (100 ký tự trên thanh điều hướng `Header`, `GroupsPage`, `GroupDetailPanel`, `KanbanHeader`) và sự kiện cố định, việc cần làm, thẻ Kanban (200 ký tự trên `CalendarSidebar`, `WeekGridView`, `KanbanCardItem`, banner/toast thông báo) đều áp dụng lớp cắt bớt (`truncate` / `line-clamp-2` / `line-clamp-3`), giữ nguyên chuỗi dữ liệu gốc 100 và 200 ký tự và bảo toàn phần cảnh báo nghiệp vụ ở cuối thông báo. Phần hiển thị dấu `"..."` trực quan được đối chiếu khi kiểm tra trực tiếp trên trình duyệt. |
| Result | Passed (kiểm thử tự động RTL) |

---

## Tài liệu tham khảo

<!--
Định dạng theo Template 15:
<STT>. <Tên tác giả>. (<Năm>). *<Tên tài liệu>*. Truy cập <ngày>, từ <Đường dẫn>
-->

## Ghi chú sử dụng AI

<!--
Định dạng theo Template 15 (nếu có):
<Công cụ>, truy cập <ngày>, prompt: "<prompt>", dùng hỗ trợ viết mục <số mục> trong báo cáo, AI đưa ra các gợi ý, sinh viên chọn lọc và đưa vào báo cáo.
-->
