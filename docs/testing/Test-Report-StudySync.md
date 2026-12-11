**TRƯỜNG ĐẠI HỌC KHOA HỌC TỰ NHIÊN, ĐHQG-HCM**  
**KHOA CÔNG NGHỆ THÔNG TIN - BỘ MÔN CÔNG NGHỆ PHẦN MỀM**  
**MÔN HỌC: NHẬP MÔN CÔNG NGHỆ PHẦN MỀM**  

<p align="center">
  <img src="./images/logo-truong.jpg" alt="Logo Trường Đại học Khoa học Tự nhiên, ĐHQG-HCM" width="90">
</p>

---

# TÀI LIỆU KIỂM THỬ (M5)

**Đồ án:** StudySync - Ứng dụng hỗ trợ quản lý lịch học và tối ưu thời gian cho sinh viên  
**Nhóm thực hiện:** Nhóm 04  
**Mã số sinh viên:** 24120143 - 24120195 - 24120226 - 24120319 - 24120404  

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

Tài liệu kiểm thử (M5) trình bày kế hoạch kiểm thử rút gọn, tổng hợp kết quả thực thi kiểm thử và các test case cốt lõi của hệ thống StudySync. Kế hoạch kiểm thử được trích từ hai tài liệu kỹ thuật của nhóm là chiến lược kiểm thử hệ thống ([`strategy.md`](./strategy.md)) và bộ kịch bản kiểm thử tích hợp giao diện lập trình ứng dụng (Application Programming Interface, API) ([`integration-tests.md`](./integration-tests.md)). Toàn bộ danh mục 193 test case (`TC-01` đến `TC-193`) cùng kết quả chạy từng ca được quản lý trên [Google Sheets Theo dõi (tab Test case)](https://docs.google.com/spreadsheets/d/1B3N5tuaJYXFwSwDLFFViMFJijd8BL5mMtCe3NI54WKE/edit?gid=1105#gid=1105). Theo mẫu rút gọn của môn học, báo cáo này trình bày các bảng tổng hợp 193 test case theo phân hệ, nhãn kiểm thử và quy định nghiệp vụ (Business Rule, BR), liệt kê 35 test case cốt lõi tại mục 2.1 và đặc tả chi tiết 10 test case trọng yếu nhất tại mục 2.2.

Quy ước sử dụng trong tài liệu:

- Mã `TC-xx` là mã test case trên tab Test case của Google Sheets; mã `API-IT-xx` là mã kịch bản trong `backend/tests/integration/api.test.ts`; mã `IT-xx` là mã kịch bản tích hợp liên phân hệ trong mục 7 của [`strategy.md`](./strategy.md).
- Mã Use Case `U001` đến `U046` và mã User Story `US-01` đến `US-34` lấy theo ma trận truy vết yêu cầu ([`traceability-matrix.md`](../traceability-matrix.md)).
- Các mốc thời gian hiển thị trong báo cáo ghi theo giờ Việt Nam (UTC+7); giá trị gửi và nhận qua API tuân thủ chuẩn ISO 8601 theo giờ phối hợp quốc tế (UTC) có hậu tố `Z` (BR-07).

---

## Kế hoạch kiểm thử (Test plan)

### Mục tiêu

Hoạt động kiểm thử nhằm xác minh hệ thống StudySync đáp ứng 33 User Story trong phạm vi kiểm thử theo Báo cáo Phân tích yêu cầu (M2), tuân thủ 8 quy định nghiệp vụ từ BR-01 đến BR-08 và đáp ứng 2 kịch bản demo: tìm giờ họp nhóm (Demo 1) và báo lỡ buổi học, chọn khung giờ bù (Demo 2).

### Phạm vi

- **Trong phạm vi:** toàn bộ mã nguồn backend của 5 phân hệ TV1 đến TV5 (thư viện khoảng thời gian, middleware xác thực JWT, kiểm tra quyền nhóm, bộ kiểm tra dữ liệu đầu vào, bộ phân tích tệp `.ics` và `.csv`, engine xếp lịch, logic tìm giờ rảnh chung và tác vụ nhắc việc), các thành phần giao diện React có logic nghiệp vụ, toàn bộ nhóm endpoint REST API và 2 kịch bản kiểm thử đầu cuối (End-to-End, E2E).
- **Ngoài phạm vi:** `US-16` nhập thời khóa biểu từ ảnh chụp (mức Could, hoãn cài đặt và kiểm thử tự động theo Mục 3.7 tài liệu dự án và quyết định QĐ-S4-05 tại Biên bản Buổi 7, Issue `#259`; tab Test case giữ nguyên 3 ca thiết kế ở trạng thái Hoãn là `TC-06`, `TC-28`, `TC-83`), kiểm thử tải và kiểm thử tương thích trình duyệt diện rộng (nhóm chỉ kiểm tra trực quan trên Google Chrome máy tính cùng Safari và Chrome trên điện thoại).

### Các tầng kiểm thử

Kế hoạch M5 trình bày 4 tầng kiểm thử: Unit, Frontend, Integration và End-to-End. Tab Test case dùng 6 nhãn để phân loại các ca trong 4 tầng này (xem Bảng KH.1).

**Bảng KH.1: Các tầng kiểm thử, công cụ và phạm vi**

| **Tầng** | **Nhãn trên Sheets** | **Công cụ** | **Phạm vi** |
| :--- | :--- | :--- | :--- |
| Unit Test (backend) | `[Unit - Vitest]`, `[Scenario - Unit]` | Vitest, `@vitest/coverage-v8` | Hàm thuần, Entity, Service, validator BR-07 và BR-08, bộ phân tích tệp `.ics` và `.csv` (BR-05, BR-06), middleware xác thực và phân quyền, engine xếp lịch TV3, logic tìm giờ rảnh chung TV4 |
| Frontend Test (thành phần giao diện) | `[UI - RTL]` | Vitest, React Testing Library, jsdom | `ImportFileForm`, `WeekCalendar`, `EventForm`, `TaskForm`, `ProposalConfirmModal`, `KanbanBoard`, `MeetingSlotPicker`; quy đổi giờ Việt Nam, chặn lỗi đầu vào tại biểu mẫu, kiểm tra không lộ thông tin riêng tư |
| Integration Test (API và CSDL) | `[API - Supertest]`, `[Scenario - API]` | Vitest, Supertest, PostgreSQL kiểm thử | Từ Route, Middleware, Controller, Service đến cơ sở dữ liệu (CSDL) PostgreSQL thật; 10 kịch bản `API-IT-01` đến `API-IT-10` và bộ kiểm tra lõi TV4 (`tv4-core.test.ts`) |
| End-to-End Test | `[Scenario - Playwright]` | Playwright | `E2E-01` tìm giờ họp nhóm 5 người, `E2E-02` báo lỡ buổi học và chọn khung giờ bù |

### Môi trường và dữ liệu kiểm thử

Cấu hình các môi trường kiểm thử và nguồn dữ liệu giả được tóm tắt tại Bảng KH.2.

**Bảng KH.2: Môi trường kiểm thử**

| **Môi trường** | **Mục đích** | **Dữ liệu** |
| :--- | :--- | :--- |
| Môi trường cục bộ (máy cá nhân) | Chạy Unit Test, Frontend Test, Integration Test và E2E hằng ngày | Dữ liệu giả do kịch bản tự tạo; Integration Test và E2E dùng CSDL PostgreSQL riêng qua biến `TEST_DATABASE_URL` (tên CSDL kết thúc bằng `_test`, đủ 15 bảng đã migrate gồm `notifications`, tuyệt đối không trỏ tới Supabase) |
| Tích hợp liên tục (Continuous Integration, CI trên GitHub Actions) | Chạy `lint`, `build`, `npm test` cho mỗi Pull Request vào `main`; tác vụ Integration Test riêng với dịch vụ PostgreSQL ở mức cấu hình đề xuất | Dữ liệu giả do test tự tạo |
| Môi trường chạy thật | Kiểm thử hệ thống và kiểm thử chấp nhận phục vụ demo | Dữ liệu giả quy mô thực tế (5 người dùng, 2 nhóm, lịch 1 tháng) |

Nhóm không sử dụng thời khóa biểu thật của sinh viên. Ở tầng Unit, thời điểm hiện tại được truyền trực tiếp vào hàm qua tham số `now`. Ở tầng Integration, kịch bản chỉ giả đối tượng `Date` bằng `vi.useFakeTimers({ toFake: ['Date'] })` để không làm treo kết nối PostgreSQL hay Supertest. Với điều kiện so sánh bằng `now()` của PostgreSQL (ví dụ hạn 7 ngày của liên kết mời), kịch bản cập nhật trực tiếp cột thời gian trong CSDL kiểm thử. Bộ Integration Test dùng tuần mẫu từ Thứ Hai 07/01/2030 đến Chủ Nhật 13/01/2030 để tránh lệch với đồng hồ máy chủ PostgreSQL.

### Tiêu chí hoàn thành kiểm thử (Definition of Done)

Hoạt động kiểm thử cho một bản phát hành được xác nhận hoàn thành khi thỏa mãn đủ 6 tiêu chí sau:

1. 100% test case mức Blocker và mức High đạt Pass.
2. Không còn lỗi mức Blocker hoặc High đang mở.
3. Độ bao phủ mã nguồn đạt mục tiêu đề ra: cấu hình `backend/vitest.config.mts` hiện đo trực tiếp khối tiện ích `src/utils/**/*.ts` với ngưỡng nhánh 95%, đồng thời nhóm theo dõi mục tiêu tối thiểu 70% độ bao phủ dòng lệnh trên `backend/src/`.
4. Mỗi quy định BR-01 đến BR-08 có ít nhất 1 test case Pass ở mỗi tầng kiểm thử có áp dụng.
5. Cả 2 kịch bản E2E chạy trọn vẹn trên bản dựng cục bộ giống môi trường chạy thật và trên môi trường chạy thật.
6. Kết quả thực thi được đồng bộ đầy đủ vào tab Test case trên Google Sheets.

Mọi lỗi phát hiện trong quá trình kiểm thử được tạo GitHub Issue gắn nhãn `bug`, nêu rõ môi trường, các bước tái hiện, kết quả mong đợi, kết quả thực tế, mức độ lỗi (Blocker, High, Normal, Low), mã test case và mã quy định nghiệp vụ liên quan.

### Tình trạng thực hiện (chốt số liệu ngày 09/12/2026)

Các số liệu tại mốc 09/12/2026 được tổng hợp từ các Pull Request đã hợp nhất vào nhánh `main` (gồm PR `#231` của TV2, PR `#245` của TV1, PR `#248` của TV5, PR `#249` của TV3 và PR `#263` của TV4), tài liệu [`integration-tests.md`](./integration-tests.md) cùng hai tab Test case và Tổng hợp kiểm thử trên Google Sheets:

- **Tab Test case và Tổng hợp kiểm thử trên Google Sheets:** 193 test case (`TC-01` đến `TC-193`), gồm 189 ca Đạt (97,9% trên tổng 193 ca; 99,5% trên 190 ca thuộc phạm vi thực thi), 0 ca Không đạt, 3 ca Hoãn theo phạm vi `US-16` mức Could (`TC-06`, `TC-28`, `TC-83`) và 1 ca Chưa chạy (`TC-56` của TV5, mức Low, đã đạt 100% kiểm thử tự động RTL và chỉ chờ soát trực quan dấu `"..."` trên trình duyệt). Toàn bộ 21/21 ca mức Blocker (100,0%) và 150/150 ca mức High (100,0%) đều đã Đạt. Trong bộ 35 test case cốt lõi tại mục 2.1 có 34/35 ca Đạt và 1 ca (`TC-56`) đã đạt toàn bộ phần kiểm thử tự động RTL.
- **Unit Test backend (`npm test`):** 31/31 tệp, 724/724 test Pass (gồm các bộ kiểm thử lõi TV1 từ Issue `#211`, TV2 từ Issue `#210`, TV3 từ Issue `#212`, bộ TV4 đạt 101/101 test Pass kèm khóa đồng thời `ReminderJob` từ PR `#263` và bộ TV5).
- **Frontend UI Test (`npm test`):** 30/30 tệp, 433/433 test Pass (gồm `CalendarPage.test.tsx` kiểm tra `TC-30` và `TC-31`, bộ TV3 từ PR `#249`, bộ TV5 từ PR `#248` và `MeetingsPage.test.tsx` đạt 16/16 test Pass kèm kiểm tra bảo mật giao diện `TC-106` cho BR-02 từ PR `#263`).
- **Integration Test backend (`npm run test:integration`, PostgreSQL cục bộ `studysync_test`):** 2/2 tệp, 44/44 test Pass (100,0%), gồm `backend/tests/integration/api.test.ts` (33/33 test Pass cho trọn bộ 10 kịch bản `API-IT-01` đến `API-IT-10`, trong đó `API-IT-08` đạt 8/8 sau khi PR `#229` bổ sung `PATCH /api/users/me` và `API-IT-02` đạt 7/7 sau khi PR `#249` thêm `TC-95`, `TC-191`) và `backend/tests/integration/tv4-core.test.ts` (11/11 test Pass từ PR `#263` kiểm chứng `TC-13`, `TC-81`, `TC-64`, `TC-65`, `TC-169`).
- **End-to-End Test (`e2e/`, Playwright trên Google Chrome và bản dựng cục bộ giống môi trường chạy thật):** 2/2 kịch bản Pass (100,0%), gồm `E2E-01` (`TC-159`, hoàn thành trong 12,8 giây) và `E2E-02` (`TC-160`, hoàn thành trong 2,0 giây), Hai ca chạy ngày 07/12/2026 trên nhánh PR `#263`, được hợp nhất vào `main` ngày 09/12/2026 tại commit `b638f50`. Xem thêm biên bản nghiệm thu Release v0.1 (`#149`).
- **Lỗi tồn đọng theo mức độ:** 0 Blocker, 0 High, 0 Normal, 0 Low (chi tiết xem Bảng 2.3).

---

## 1. Bảng đánh giá thành viên

Mức độ đóng góp của các thành viên Nhóm 04 trong giai đoạn kiểm thử được tổng hợp tại Bảng 1.1.

**Bảng 1.1: Đánh giá mức độ đóng góp của các thành viên Nhóm 04**

| **MSSV** | **Họ Tên** | **% đóng góp (tối đa 100%)** | **Chữ ký** |
| :--- | :--- | :---: | :---: |
| 24120195 | Nguyễn Đình Trung Kiên | 100% | <img src="../m3/images/signatures/kien.jpg" alt="Chữ ký Nguyễn Đình Trung Kiên" width="130"> |
| 24120404 | Trịnh Nguyễn Huỳnh Nhi | 100% | <img src="../m3/images/signatures/nhi.png" alt="Chữ ký Trịnh Nguyễn Huỳnh Nhi" width="130"> |
| 24120226 | Lê Huỳnh Anh Thư | 100% | <img src="../m3/images/signatures/thu.jpg" alt="Chữ ký Lê Huỳnh Anh Thư" width="130"> |
| 24120143 | Đỗ Quỳnh Anh Thư | 100% | <img src="../m3/images/signatures/thu.png" alt="Chữ ký Đỗ Quỳnh Anh Thư" width="130"> |
| 24120319 | Đào Ngọc Hưng | 100% | <img src="../m3/images/signatures/hung.PNG" alt="Chữ ký Đào Ngọc Hưng" width="130"> |

---

## 2. Test case

### 2.1 Danh sách các test case

Danh sách chi tiết toàn bộ 193 test case (`TC-01` đến `TC-193`) được lưu trữ tại [Google Sheets Theo dõi (tab Test case)](https://docs.google.com/spreadsheets/d/1B3N5tuaJYXFwSwDLFFViMFJijd8BL5mMtCe3NI54WKE/edit?gid=1105#gid=1105). Để giữ dung lượng báo cáo gọn theo mẫu Compact, nhóm tổng hợp toàn bộ 193 test case theo phân hệ, nhãn kiểm thử và quy định nghiệp vụ tại Bảng 2.1 và Bảng 2.2, thống kê tình hình xử lý lỗi tại Bảng 2.3, và liệt kê 35 test case cốt lõi tại Bảng 2.4.

**Bảng 2.1: Tổng hợp 193 test case theo phân hệ, nhãn kiểm thử và kết quả (chốt ngày 09/12/2026)**

| **Module** | **Unit - Vitest** | **UI - RTL** | **API - Supertest** | **Scenario - Unit** | **Scenario - API** | **Scenario - Playwright** | **Tổng số ca** | **Đạt** | **Không đạt** | **Hoãn (US-16)** | **Chưa chạy** | **Tỉ lệ Đạt** |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| TV1 (Xác thực, Nhóm, Hồ sơ) | 3 | 0 | 8 | 0 | 2 | 0 | 13 | 13 | 0 | 0 | 0 | 100,0% |
| TV2 (Lịch cố định, Việc cần làm, Nạp tệp) | 33 | 9 | 41 | 0 | 6 | 0 | 89 | 86 | 0 | 3 | 0 | 96,6% |
| TV3 (Xếp lịch tự động, Bù và Tái xếp lịch) | 32 | 2 | 14 | 4 | 3 | 1 | 56 | 56 | 0 | 0 | 0 | 100,0% |
| TV4 (Họp nhóm, Lời mời, Nhắc việc, E2E-01) | 9 | 1 | 10 | 0 | 3 | 1 | 24 | 24 | 0 | 0 | 0 | 100,0% |
| TV5 (Kanban 3 cột, Thống kê tuần) | 1 | 1 | 8 | 0 | 1 | 0 | 11 | 10 | 0 | 0 | 1 | 90,9% |
| **Tổng cộng** | **78** | **13** | **81** | **4** | **15** | **2** | **193** | **189** | **0** | **3** | **1** | **97,9%** |

Ghi chú cho Bảng 2.1:

- Ba ca `TC-06`, `TC-28`, `TC-83` (đều thuộc TV2, mang nhãn `[API - Supertest]`, mức `Normal`) được đánh dấu **Hoãn (US-16 Could)** theo phạm vi phát hành và quyết định QĐ-S4-05 (Biên bản Buổi 7, Issue `#259`). Tính riêng trên 190 ca trong phạm vi thực thi, tỉ lệ Đạt là 189/190 (99,5%), trong đó TV1 (13/13), TV2 trong phạm vi (86/86), TV3 (56/56) và TV4 (24/24) đạt 100,0%.
- Ca duy nhất ở trạng thái Chưa chạy trên Sheets là `TC-56` (TV5, nhãn `[UI - RTL]`, mức `Low`): phần RTL đã đạt cho 5 loại tên. Bước kiểm tra dấu `"..."` trên trình duyệt còn chờ.
- Phân theo mức độ lỗi nếu không đạt: mức Blocker đạt 21/21 (100,0%), mức High đạt 150/150 (100,0%), mức Normal đạt 16/19 (16/16 trong phạm vi, 3 ca Hoãn US-16), mức Low đạt 2/3 (1 ca `TC-56` chờ soát trực quan).

**Bảng 2.2: Độ phủ theo quy định nghiệp vụ và nhãn kiểm thử trong danh mục 193 test case**

| **Nhóm quy định** | **Unit - Vitest** | **UI - RTL** | **API - Supertest** | **Scenario - Unit** | **Scenario - API** | **Scenario - Playwright** | **Tổng lượt phủ** | **Kết quả thực thi** |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| BR-01 (Không xếp trùng lịch cố định) | 9 | 1 | 7 | 4 | 4 | 1 | 26 | 26/26 Đạt (100,0%) |
| BR-02 (Bảo mật lịch cá nhân của nhóm) | 3 | 1 | 7 | 0 | 6 | 1 | 18 | 18/18 Đạt (100,0%) |
| BR-03 (Chỉ áp dụng lịch sau khi xác nhận) | 1 | 2 | 8 | 0 | 4 | 1 | 16 | 16/16 Đạt (100,0%) |
| BR-04 (Hạn chót bắt buộc, mặc định 60 phút) | 3 | 1 | 8 | 0 | 4 | 0 | 16 | 16/16 Đạt (100,0%) |
| BR-05 (Giới hạn tệp nhập 5 MB) | 3 | 2 | 8 | 0 | 1 | 0 | 14 | 12 Đạt, 2 Hoãn US-16 (`TC-06`, `TC-83`) |
| BR-06 (Từ chối nguyên tử tệp lỗi, tối đa 20 lỗi) | 18 | 1 | 17 | 0 | 1 | 0 | 37 | 36 Đạt, 1 Hoãn US-16 (`TC-28`) |
| BR-07 (Hiển thị UTC+7, lưu và truyền UTC `Z`) | 7 | 3 | 12 | 0 | 4 | 0 | 26 | 26/26 Đạt (100,0%) |
| BR-08 (Chuẩn hóa NFC, biên 100 và 200 ký tự) | 15 | 2 | 19 | 0 | 3 | 0 | 39 | 38 Đạt, 1 Chưa chạy (`TC-56`, đạt 100% RTL) |
| Thuật toán và đồng thời (không gắn mã BR riêng) | 24 | 0 | 4 | 0 | 0 | 0 | 28 | 28/28 Đạt (100,0%) |

Ghi chú cho Bảng 2.2: Trong 193 test case trên tab Test case có 165 ca gắn ít nhất một mã quy định nghiệp vụ (trong đó 21 ca gắn từ 2 đến 4 mã BR, cho tổng cộng 192 lượt gắn mã) và 28 ca kiểm thử chuyên sâu thuật toán xếp lịch, tìm giờ rảnh chung và khóa đồng thời của TV3 (21 ca) và TV4 (7 ca). Cả 8 quy định BR-01 đến BR-08 đều có ít nhất 1 test case Đạt ở mọi tầng kiểm thử có áp dụng.

**Bảng 2.3: Thống kê lỗi phát hiện và trạng thái xử lý theo mức độ**

| **Mức độ lỗi** | **Đã phát hiện** | **Đã sửa và đóng** | **Đang mở** | **Tham chiếu Issue / Pull Request** |
| :--- | :---: | :---: | :---: | :--- |
| Blocker | 2 | 2 | 0 | Issue `#185` (PR `#186`, sửa lỗi hồi quy kiểm tra cuối tuần `TC-106`); Issue `#189` (PR `#190`, bổ sung middleware `authenticate` trên các endpoint TV2 và TV3) |
| High | 2 | 2 | 0 | Issue `#221` (PR `#229`, bổ sung endpoint `PATCH /api/users/me` mở khóa `API-IT-08`); PR `#231` (chỉnh mã lỗi tệp sai phần mở rộng sang `422 FILE_INVALID` cho `TC-09`) |
| Normal | 0 | 0 | 0 | Không có |
| Low | 0 | 0 | 0 | Không có |
| **Tổng cộng** | **4** | **4** | **0** | **Không còn lỗi Blocker hoặc High đang mở** |

Bảng 2.4 liệt kê 35 test case cốt lõi được chọn theo tiêu chí có đại diện ở cả 6 nhãn kiểm thử trên Sheets (`[Unit - Vitest]`: 3, `[UI - RTL]`: 4, `[API - Supertest]`: 7, `[Scenario - Unit]`: 4, `[Scenario - API]`: 15, `[Scenario - Playwright]`: 2), phủ đủ 8 trên 8 quy định nghiệp vụ (mỗi BR tối thiểu 3 ca) và phân bổ đầy đủ 5 phân hệ (TV1: 4, TV2: 12, TV3: 9, TV4: 7, TV5: 3). Hiện có 34 trên 35 ca đã Đạt trên Sheets; ca còn lại (`TC-56`) đã đạt 100% kiểm thử tự động RTL.

**Bảng 2.4: Danh sách 35 test case cốt lõi**

| **STT** | **Tên test case** | **Đối tượng test** | **Ý nghĩa** |
| :---: | :--- | :--- | :--- |
| 1 | `TC-57` Không xếp khung giờ học đề xuất, khung giờ bù và tái xếp đè lên sự kiện cố định | Engine xếp lịch TV3 (U021, U022, U023) | Bảo đảm BR-01 ở mức thuật toán cho cả 3 luồng xếp lịch |
| 2 | `TC-58` Hai khoảng nối tiếp `[07:30, 09:30)` và `[09:30, 11:00)` không tính là trùng | Thư viện khoảng thời gian, engine TV3 | Kiểm tra biên nửa mở của BR-01, tránh bỏ phí khoảng rảnh sát sự kiện |
| 3 | `TC-59` Lịch kín hoặc không đủ khoảng trống trước hạn chót | Engine xếp lịch TV3 | Engine không xếp ép đè lịch cố định khi không còn chỗ (BR-01) |
| 4 | `TC-85` Lịch trống và lịch trùng một phần | Engine xếp lịch TV3 | Engine chỉ xếp vào phần không giao với sự kiện cố định (BR-01) |
| 5 | `TC-60` Nhập tay 2 sự kiện cố định chồng nhau | `POST /api/events` (TV2) | Vẫn lưu kèm cảnh báo `FIXED_EVENT_OVERLAP` và gộp khoảng bận (BR-01) |
| 6 | `TC-61` Chặn lộ tên, loại, địa điểm, ghi chú sự kiện riêng tư khi tìm giờ họp | `POST /api/groups/{groupId}/meeting-slots/search` (TV4) | Bảo đảm BR-02 trên API tìm giờ rảnh chung |
| 7 | `TC-62` Chặn lộ chi tiết sự kiện riêng tư khi gửi và xem lời mời họp | API đề xuất buổi họp và lời mời (TV4) | Bảo đảm BR-02 trên luồng lời mời họp nhóm |
| 8 | `TC-63` Bảo mật lịch cá nhân khi thành viên mới tham gia nhóm bằng liên kết mời | API liên kết mời và nhóm (TV1) | Thành viên mới không thấy được lịch riêng của người khác (BR-02) |
| 9 | `TC-64` Đề xuất xếp lịch, giờ bù, tái xếp ở trạng thái chờ | `POST /api/scheduler/auto-plan`, `missed-session`, `replan` (TV3) | Khi báo lỡ, khung cũ chuyển sang `missed` ngay. Khung bù và các khung trong đề xuất xếp lịch hoặc tái xếp chỉ được lưu sau khi xác nhận (BR-03) |
| 10 | `TC-65` Xác nhận 1 chạm chỉ lưu 1 lần, chặn đề xuất cũ | `POST /api/scheduler/confirm` (TV3) | Chống lưu trùng khi bấm nhiều lần và chặn áp dụng đề xuất đã cũ (BR-03) |
| 11 | `TC-66` Bắt buộc hạn chót cho việc cần làm và thẻ Kanban | `POST /api/tasks`, `POST /api/groups/{groupId}/cards` (TV2, TV5) | Thiếu `dueAt` trả `400 VALIDATION_ERROR` (BR-04) |
| 12 | `TC-67` Lưu việc cần làm hoặc thẻ Kanban có hạn chót đã qua | `POST /api/tasks`, `POST /api/groups/{groupId}/cards` (TV2, TV5) | Vẫn lưu HTTP `201` kèm cảnh báo `DEADLINE_PASSED` (BR-04) |
| 13 | `TC-68` Thời lượng mặc định 60 phút cho việc cần làm | `POST /api/tasks`, `POST /api/groups/{groupId}/cards` (TV2, TV5) | Việc cần làm gán mặc định 60 phút, thẻ Kanban không có thời lượng (BR-04) |
| 14 | `TC-143` Kịch bản tích hợp IT-01: luồng xếp lịch học hoàn chỉnh | TV1, TV2, TV3 (`API-IT-01`) | Kiểm tra trọn luồng tạo sự kiện, việc cần làm, đề xuất, xác nhận, xem lịch tuần (BR-01, BR-03, BR-07) |
| 15 | `TC-144` Kịch bản tích hợp IT-02 (Demo 2): báo lỡ buổi học và chọn khung giờ bù 1 chạm | TV2, TV3 (`API-IT-03`) | Bảo đảm tình huống demo 2 chạy đúng (BR-01, BR-03, BR-07) |
| 16 | `TC-145` Kịch bản tích hợp IT-03 (Demo 1): nhóm 5 người tìm giờ họp và phản hồi lời mời | TV1, TV2, TV4 (`API-IT-04`) | Bảo đảm tình huống demo 1 chạy đúng (BR-02, BR-07, BR-08) |
| 17 | `TC-146` Kịch bản tích hợp IT-04: bảng Kanban và thống kê giờ học tuần | TV1, TV3, TV5 (`API-IT-06`, `API-IT-10`) | Phân quyền thẻ Kanban, lọc, sắp xếp và cộng đúng phút học tuần (BR-02, BR-04, BR-07, BR-08) |
| 18 | `TC-158` Kịch bản tích hợp IT-05: nạp tệp lịch, biên 5 MB, từ chối toàn bộ tệp lỗi | TV2 (`API-IT-07`) | Kiểm tra liền mạch BR-05, BR-06 và cảnh báo trùng BR-01 khi nạp tệp `.ics` và `.csv` |
| 19 | `TC-147` Kịch bản tích hợp IT-06: vòng đời tài khoản, liên kết mời và nhóm | TV1, TV4, TV5 (`API-IT-08`) | Chuyển Trưởng nhóm, rời nhóm và xóa nhóm không làm mất lịch cá nhân (BR-02, BR-08) |
| 20 | `TC-159` Kịch bản End-to-End E2E-01 (Demo 1): tìm giờ họp nhóm 5 người | Giao diện và backend TV1, TV2, TV4 (Playwright) | 5 thành viên nạp thời khóa biểu, Trưởng nhóm tìm giờ họp, gửi lời mời và thành viên xác nhận trên trình duyệt mà không lộ tên sự kiện riêng tư (BR-02) |
| 21 | `TC-160` Kịch bản End-to-End E2E-02 (Demo 2): báo lỡ buổi học và chọn khung giờ bù | Giao diện và backend TV2, TV3 (Playwright) | Báo lỡ buổi học, nhận tối đa 2 khung giờ bù không đè lịch cố định và chọn bằng 1 chạm trên trình duyệt (BR-01, BR-03) |
| 22 | `TC-03` Chấp nhận tệp `.ics` đúng 5 MB (5.242.880 byte) | Endpoint nạp lịch TV2 | Biên trên của BR-05, chứng minh quy ước 1 MB bằng 1.024 × 1.024 byte |
| 23 | `TC-04` Giao diện chặn tệp 5.242.881 byte | `ImportFileForm` (TV2) | Chặn tệp vượt 5 MB ngay tại giao diện, báo lỗi tiếng Việt (BR-05) |
| 24 | `TC-129` Tệp `.ics` có 25 khối VEVENT lỗi | `POST /api/events/import/ics` (TV2) | Trả `422 FILE_INVALID` với đúng 20 lỗi trong `details` và `totalErrors = 25` (BR-06) |
| 25 | `TC-30` Nhập 06:30 Thứ Hai giờ Việt Nam và hiển thị lại đúng | `EventForm`, `WeekCalendar` (TV2) | Gửi API `23:30Z` Chủ Nhật và hiển thị lại đúng 06:30 Thứ Hai (BR-07) |
| 26 | `TC-142` Tên đề xuất buổi họp 0, 1, 200, 201 code point | `POST /api/groups/{groupId}/meeting-proposals` (TV4) | Kiểm tra biên dưới và biên trên của BR-08 trên dữ liệu họp nhóm TV4 |
| 27 | `TC-56` Hiển thị tên dài tối đa, cắt bớt kèm dấu `"..."` nhưng không cắt dữ liệu gốc | Giao diện thẻ nhóm, hồ sơ, sự kiện, việc cần làm, thẻ Kanban (TV1, TV2, TV5) | Tên dài đúng 100 và 200 ký tự hiển thị gọn trong khung mà dữ liệu gốc vẫn nguyên vẹn (BR-08) |
| 28 | `TC-139` Việc cần làm cách hạn hơn 24 giờ sinh đủ 2 mốc nhắc | `POST /api/tasks`, `GET /api/users/me/reminders` (TV4) | Mốc nhắc 24 giờ và 1 giờ trước hạn chót tính đúng theo UTC (BR-04, BR-07) |
| 29 | `TC-169` Hai lượt quét nhắc việc (`ReminderJob`) chạy đồng thời | `ReminderJob`, bảng `reminders` (TV4) | Mỗi mốc nhắc chỉ được gửi đúng 1 lần nhờ khóa dòng `FOR UPDATE SKIP LOCKED` |
| 30 | `TC-100` Middleware xác thực JWT và kiểm tra quyền trả `401 UNAUTHORIZED` và `403 FORBIDDEN` | Middleware `authenticate`, `MembershipService` (TV1) | Kiểm tra chặn truy cập trái phép ở tầng Unit trước khi vào controller (BR-02) |
| 31 | `TC-50` Ràng buộc `CHECK` phòng thủ ở CSDL trên cả 6 bảng lưu tên | PostgreSQL `CHECK` trên `users`, `groups`, `fixed_events`, `tasks`, `meeting_proposals`, `kanban_cards` (TV1) | Bảo đảm CSDL từ chối trực tiếp chuỗi rỗng và chuỗi còn dấu cách ASCII ở đầu hoặc cuối trên cả 6 bảng (BR-08) |
| 32 | `TC-09` Từ chối tệp sai phần mở rộng (`.pdf`, `.txt`) với mã `422 FILE_INVALID` và không có trường `line` trong `details` | `POST /api/events/import/ics`, `POST /api/events/import/csv` (TV2) | Xác minh chuẩn mã lỗi 422 cấp tệp và hồi quy bản sửa lỗi ở PR `#231` (BR-06) |
| 33 | `TC-31` Biên ngày và tuần khi hiển thị Lịch tuần lúc 23:59 Chủ Nhật (`16:59Z`) và 00:00 Thứ Hai (`17:00Z`) | `WeekCalendar`, hàm quy đổi giờ Việt Nam (TV2) | Xác minh sự kiện `16:59Z` nằm ở Chủ Nhật tuần trước và `17:00Z` nằm ở đầu Thứ Hai tuần mới (BR-07) |
| 34 | `TC-190` Tái xếp lịch (`planReplan`) khi thêm sự kiện cố định nối tiếp sát khung giờ học | `SchedulerEngine.planReplan` (TV3, U023) | Bảo đảm khung 15:00 đến 16:00 không bị dời khi thêm sự kiện cố định 14:00 đến 15:00 nối tiếp (BR-01) |
| 35 | `TC-151` Validator thẻ Kanban không tự gán 60 phút và từ chối trường `durationMinutes` | Validator và thực thể `KanbanCard` (TV5, U041) | Kiểm tra ở tầng Unit sự tách biệt giữa việc cần làm và thẻ Kanban theo BR-04 |

### 2.2 Đặc tả các test case

Mục này đặc tả chi tiết 10 test case trọng yếu nhất (từ Bảng 2.5 đến Bảng 2.14), mỗi phân hệ 2 test case theo phân công: TV1 (`TC-147`, `TC-63`), TV2 (`TC-158`, `TC-30`), TV3 (`TC-143`, `TC-144`), TV4 (`TC-159`, `TC-160`), TV5 (`TC-146`, `TC-56`). Mười đặc tả trải đều các tầng Integration (API), Frontend (UI) và End-to-End, bao gồm trọn vẹn 2 kịch bản demo, và đã ghi nhận kết quả chạy thực tế từ các đợt kiểm thử chính thức đã hợp nhất vào `main` (`PR #231`, `PR #245`, `PR #248`, `PR #249`, `PR #263`).

#### 2.2.1 Test case 1

**Bảng 2.5: Đặc tả test case TC-147**

| **Test case** | **TC-147: Kịch bản tích hợp IT-06, vòng đời tài khoản, liên kết mời, chuyển Trưởng nhóm và rời nhóm** |
| :--- | :--- |
| **Related Use case** | U001 Đăng ký (US-01); U002 Đăng nhập (US-02); U003 Tạo nhóm (US-03); U004 Tạo và tạo lại liên kết mời (US-04); U005 Tham gia nhóm (US-05); U006 Cập nhật hồ sơ (US-06); U007 Rời nhóm (US-07) |
| **Context** | CSDL PostgreSQL kiểm thử sạch (`TEST_DATABASE_URL`). Hạn 7 ngày của liên kết mời được kiểm tra bằng cách cập nhật trực tiếp `invitation_links.expires_at` trong CSDL kiểm thử vì fake timer của Node.js không đổi được hàm `now()` của PostgreSQL. |
| **Input Data** | Người dùng A, B, C, D (email theo mẫu `it-...@it.studysync-test.example.com`). Mật khẩu sai quy tắc: `abc12`, `abcdefgh`, `12345678`, chuỗi 73 ký tự. Tên hiển thị mới `"  Nguyễn Văn An (K24)  "` và chuỗi 101 ký tự. Nhóm "Nhóm vòng đời"; thẻ Kanban "Thẻ của B", "Thẻ của A", "Thẻ của D"; đề xuất buổi họp "Họp vòng đời nhóm". |
| **Expected Output** | Đăng ký trùng email (khác hoa thường) trả `409 CONFLICT`; mật khẩu sai quy tắc trả `400`; đăng nhập sai mật khẩu trả `401`. Cập nhật hồ sơ `PATCH /api/users/me`: tên được cắt khoảng trắng hai đầu, 101 ký tự trả `400` (BR-08). Liên kết mời cũ sau khi tạo lại trả `404`; tham gia lần đầu trả `201` (`alreadyMember = false`), lần hai trả `200` (`alreadyMember = true`); liên kết hết hạn trả `404`. Thành viên thường D rời nhóm: thẻ của D về chưa giao. Chuyển Trưởng nhóm trả `200` (`myRole = "member"`), B có `canOrganizeMeetings = false`. Trưởng nhóm rời nhóm thiếu `successorId` trả `400`, có `successorId` trả `200` (`groupDeleted = false`), thẻ của A về chưa giao, `totalCount` của đề xuất buổi họp giảm. Thành viên cuối rời nhóm trả `200` (`groupDeleted = true`), dữ liệu nhóm bị xóa theo `ON DELETE CASCADE`, lịch cá nhân của A còn nguyên. Mức lỗi nếu không đạt: High. |
| **Test steps** | 1. Đăng ký, đăng nhập, gọi `GET /api/users/me`. 2. Gọi `PATCH /api/users/me`. 3. A tạo nhóm, gọi `POST .../invite-link` rồi `POST .../invite-link/regenerate`. 4. Kiểm tra `GET /api/invitations/{token}` với token cũ và mới; B gọi `POST /api/invitations/{token}/join` hai lần; D tham gia nhóm. 5. Cập nhật liên kết hết hạn trong CSDL và thử tham gia bằng C. 6. Giao thẻ Kanban cho B, A, D và gửi đề xuất buổi họp; D rời nhóm. 7. Gọi `PUT /api/groups/{groupId}/leader` chuyển sang B rồi chuyển lại A. 8. A gọi `POST /api/groups/{groupId}/leave` không có và có `successorId` là mã của B. 9. Thành viên cuối B rời nhóm và kiểm tra dữ liệu nhóm cùng lịch cá nhân của A. |
| **Actual Output** | `API-IT-08` Pass (8/8 ca, trong đó ca vòng đời nhóm đạt `792 ms`) khi chạy trên PostgreSQL 18 cục bộ ngày 07/12/2026 tại commit `437836a` (PR `#245`, tổng bộ `test:integration` lúc đó đạt 32/32 trong 10,04 giây) và chạy lại Pass ngày 08/12/2026 trên PostgreSQL 16 (`studysync_test`, tổng bộ 44/44 Pass): đạt trọn vẹn đăng ký, đăng nhập, `PATCH /api/users/me`, tạo, tạo lại và hết hạn liên kết mời, tham gia lặp, D rời nhóm, chuyển Trưởng nhóm, A rời nhóm kèm `successorId` và xóa `CASCADE` khi thành viên cuối rời (giữ nguyên `fixed_events` của A). |
| **Result** | Passed |

#### 2.2.2 Test case 2

**Bảng 2.6: Đặc tả test case TC-63**

| **Test case** | **TC-63: Bảo mật lịch cá nhân khi thành viên mới tham gia nhóm bằng liên kết mời (BR-02)** |
| :--- | :--- |
| **Related Use case** | U004 Tạo liên kết mời (US-04); U005 Tham gia nhóm bằng liên kết mời (US-05); U031 Tìm giờ họp chung (US-23) |
| **Context** | CSDL PostgreSQL kiểm thử sạch (`TEST_DATABASE_URL`). Sinh viên C đã có sẵn sự kiện cố định, việc cần làm và khung giờ học trong lịch cá nhân trước khi vào nhóm. Trưởng nhóm và một thành viên đã ở trong nhóm; giờ hệ thống cố định lúc 06:00 Thứ Hai 07/01/2030 giờ Việt Nam (`2030-01-06T23:00:00.000Z`). |
| **Input Data** | Sự kiện cố định riêng của C: `title = "Khám bệnh riêng tư của C"`, `startsAt = 2030-01-08T01:00:00.000Z`, `endsAt = 2030-01-08T03:00:00.000Z`, `kind = "other"`, `location = "Phòng khám Bí Mật 99"`, `notes = "Ghi chú y tế không được lộ"`. Việc cần làm của C: `title = "Bài tập riêng của C"` đã xếp khung `study_slots`. `token` liên kết mời của nhóm. |
| **Expected Output** | C tham gia nhóm thành công (`201`, `alreadyMember = false`). Mọi phản hồi của các API nhóm mà Trưởng nhóm gọi (`GET /api/groups/{groupId}`, `POST .../meeting-slots/search`, `GET .../cards`, `GET .../meeting-proposals`) không chứa `email`, tên, loại, địa điểm, ghi chú, nguồn của sự kiện cố định, cũng không chứa dữ liệu việc cần làm hay `studySlot.id` của C. API tìm giờ họp chỉ dùng `startsAt`, `endsAt` của `fixed_events` để tính bận hoặc rảnh (khi tìm vào khoảng `study_slots` đầu tiên của C vẫn rảnh 3/3; khi tìm vào khoảng bận của C trả `partialSlots`, trong đó `busyMembers[]` chỉ chứa `displayName`). Mức lỗi nếu không đạt: Blocker (vi phạm BR-02). |
| **Test steps** | 1. C tạo sự kiện cố định, việc cần làm và xác nhận xếp lịch để có `study_slots`. 2. C gọi `GET /api/invitations/{token}` rồi `POST /api/invitations/{token}/join`. 3. Trưởng nhóm gọi `GET /api/groups/{groupId}`, `POST /api/groups/{groupId}/meeting-slots/search` (khoảng trống, khoảng bận của C và khoảng `study_slots` đầu tiên của C), `GET /api/groups/{groupId}/cards` và `GET /api/groups/{groupId}/meeting-proposals`. 4. Chuyển toàn bộ phản hồi ở bước 3 thành chuỗi và kiểm tra không xuất hiện tên, địa điểm, ghi chú sự kiện hoặc dữ liệu lịch riêng của C. |
| **Actual Output** | `API-IT-08` ca `TC-63` Pass (1/1, `403 ms`) trên PostgreSQL 18 cục bộ ngày 07/12/2026 tại commit `437836a` (PR `#245`) và chạy lại Pass ngày 08/12/2026 trên PostgreSQL 16 (`studysync_test`, tổng bộ 44/44 Pass): C vào nhóm hợp lệ, API tìm giờ họp chỉ phản ánh trạng thái bận hoặc rảnh từ `fixed_events` kèm `displayName`, bỏ qua `study_slots` và không lộ `email`, `title`, `location`, `notes`, `source` hay `kind`. |
| **Result** | Passed |

#### 2.2.3 Test case 3

**Bảng 2.7: Đặc tả test case TC-158**

| **Test case** | **TC-158: Kịch bản tích hợp IT-05, nạp tệp lịch, biên 5 MB, từ chối toàn bộ tệp lỗi và cảnh báo trùng lịch** |
| :--- | :--- |
| **Related Use case** | U014 Nạp lịch từ tệp `.ics` (US-11); U015 Nạp lịch từ tệp `.csv` (US-15) |
| **Context** | Sinh viên đã đăng nhập, có JWT hợp lệ, chạy trên CSDL PostgreSQL kiểm thử riêng (`TEST_DATABASE_URL`). Tệp mẫu lấy từ `samples/import/` hoặc sinh trực tiếp trong mã kiểm thử (tệp 5 MB được sinh trong bộ nhớ bằng dòng đệm `X-PAD`, không lưu vào kho mã nguồn). |
| **Input Data** | (a) `hop-le.ics` có 2 VEVENT hợp lệ. (b) Tệp `.ics` đúng 5.242.880 byte. (c) Tệp `.ics` 5.242.881 byte. (d) `trung-lich.ics` có 2 VEVENT trùng giờ. (e) `thieu-dtstart.ics` có 2 VEVENT hợp lệ và 1 VEVENT thiếu `DTSTART`. (f) `samples/import/ics/err_F5_over_20_errors.ics` có 25 VEVENT lỗi. (g) Tệp `lich_hoc.pdf` 50 KB sai phần mở rộng (`TC-09`). (h) `samples/import/csv/err_A3_missing_required_cols.csv` thiếu cột bắt buộc. (i) `samples/import/csv/00_valid_standard.csv` hợp lệ, đủ 7 cột bắt buộc. |
| **Expected Output** | (a) HTTP 200, `totalEvents = 2`, không có `warnings`. (b) HTTP 200 (biên BR-05). (c) `413 FILE_TOO_LARGE` (BR-05). (d) HTTP 200 kèm `warnings[].code = "FIXED_EVENT_OVERLAP"` (BR-01). (e) `422 FILE_INVALID`, `details` có số dòng bắt đầu khối VEVENT lỗi, số sự kiện cố định trong CSDL không đổi (BR-06). (f) `422 FILE_INVALID`, `details` có đúng 20 phần tử, `totalErrors = 25`, CSDL không đổi (BR-06). (g) `422 FILE_INVALID`, `details` có 1 phần tử không chứa trường `line`, CSDL không đổi (BR-06). (h) `422 FILE_INVALID`. (i) HTTP 200, các sự kiện được lưu vào lịch cá nhân. Mức lỗi nếu không đạt: High. |
| **Test steps** | Lần lượt gửi các tệp (a) đến (g) lên `POST /api/events/import/ics` và các tệp (h), (i) lên `POST /api/events/import/csv`; sau các tệp lỗi (e), (f) và (g), truy vấn đếm lại số bản ghi trong bảng `fixed_events` của người dùng trong CSDL để xác minh tệp lỗi bị từ chối và không có sự kiện nào được lưu. |
| **Actual Output** | `API-IT-07` Pass (1/1, `182 ms`) trên PostgreSQL 16 cục bộ ngày 05/12/2026 tại PR `#231` (commit `04ceb88`, đồng thời sửa xong lỗi mã HTTP tệp sai phần mở rộng từ `400 VALIDATION_ERROR` sang `422 FILE_INVALID` cho `TC-09`) và chạy lại Pass ngày 08/12/2026 trên PostgreSQL 16 (`studysync_test`, tổng bộ 44/44 Pass): đạt đủ 9 tình huống gồm biên đúng 5.242.880 byte (`200`), thừa 1 byte (`413`), cảnh báo `FIXED_EVENT_OVERLAP` (`200`), từ chối toàn bộ tệp khi thiếu `DTSTART` (`422`, 0 bản ghi mới), cắt đúng 20 lỗi đầu với `totalErrors = 25`, `lich_hoc.pdf` trả `422 FILE_INVALID` với phần tử `details` không chứa trường `line`, tệp `.csv` thiếu cột trả `422` và `.csv` chuẩn trả `200`. |
| **Result** | Passed |

#### 2.2.4 Test case 4

**Bảng 2.8: Đặc tả test case TC-30**

| **Test case** | **TC-30: Nhập 06:30 Thứ Hai giờ Việt Nam, gửi API 23:30Z Chủ Nhật và hiển thị lại đúng (BR-07)** |
| :--- | :--- |
| **Related Use case** | U011 Nhập sự kiện cố định (US-08); U013 Xem lịch tuần (US-10) |
| **Context** | Kiểm thử thành phần giao diện bằng Vitest và React Testing Library (jsdom) tại `frontend/tests/pages/CalendarPage.test.tsx`. Biểu mẫu thêm sự kiện cố định và lưới Lịch tuần được render đầy đủ; lời gọi API được giả lập để kiểm tra payload gửi đi và dữ liệu trả về. |
| **Input Data** | Ngày Thứ Hai 02/11/2026, giờ bắt đầu 06:30, giờ kết thúc 08:30 theo giờ Việt Nam (UTC+7). |
| **Expected Output** | Payload gửi lên API có `"startsAt": "2026-11-01T23:30:00.000Z"` (Chủ Nhật theo UTC) và `"endsAt": "2026-11-02T01:30:00.000Z"`. Khi nhận lại dữ liệu UTC từ API, lưới Lịch tuần quy đổi và hiển thị khối sự kiện đúng khung 06:30 đến 08:30 trên cột Thứ Hai 02/11/2026. Mức lỗi nếu không đạt: High. |
| **Test steps** | 1. Render trang Lịch tuần và mở biểu mẫu thêm sự kiện cố định. 2. Chọn ngày, giờ bắt đầu, giờ kết thúc theo Input Data rồi bấm "Lưu". 3. Kiểm tra payload của lời gọi API tạo sự kiện. 4. Kiểm tra vị trí và nhãn giờ hiển thị của khối sự kiện trên cột Thứ Hai 02/11/2026 của lưới Lịch tuần sau khi nhận dữ liệu API. |
| **Actual Output** | Pass (`495 ms`) trên `frontend/tests/pages/CalendarPage.test.tsx` (ca `TC-30 (BR-07)`) ngày 05/12/2026 tại PR `#231` (commit `04ceb88`) và chạy lại Pass cùng toàn bộ bộ kiểm thử giao diện ngày 08/12/2026 (30/30 tệp, 433/433 test Pass trong 10,79 giây): biểu mẫu quy đổi 06:30 đến 08:30 Thứ Hai 02/11/2026 giờ Việt Nam thành `startsAt = "2026-11-01T23:30:00.000Z"` và `endsAt = "2026-11-02T01:30:00.000Z"`, sau đó lưới Lịch tuần hiển thị lại chính xác khung 06:30 đến 08:30 trên cột Thứ Hai 02/11/2026. |
| **Result** | Passed |

#### 2.2.5 Test case 5

**Bảng 2.9: Đặc tả test case TC-143**

| **Test case** | **TC-143: Kịch bản tích hợp IT-01, luồng xếp lịch học hoàn chỉnh** |
| :--- | :--- |
| **Related Use case** | U011 Nhập sự kiện cố định (US-08); U012 Thêm việc cần làm (US-09); U021 Đề xuất và xác nhận khung giờ học (US-17, US-18); U013 Xem lịch tuần (US-10) |
| **Context** | Sinh viên đã đăng ký và đăng nhập, có JWT hợp lệ. Giờ hệ thống cố định lúc 06:00 Thứ Hai 07/01/2030 giờ Việt Nam (`2030-01-06T23:00:00.000Z`). Chạy trên CSDL PostgreSQL kiểm thử riêng (`TEST_DATABASE_URL`). |
| **Input Data** | Sự kiện "Lớp Toán": `2030-01-07T00:00:00.000Z` đến `2030-01-07T02:00:00.000Z` (07:00 đến 09:00 Thứ Hai). Sự kiện "Lớp Lý": `2030-01-07T03:00:00.000Z` đến `2030-01-07T05:00:00.000Z` (10:00 đến 12:00 Thứ Hai). Việc cần làm "Ôn thi CSDL": `dueAt = 2030-01-11T10:00:00.000Z` (17:00 Thứ Sáu), `durationMinutes = 120`, `priority = "high"`. Tham số lịch tuần `weekStart = 2030-01-07T00:00:00.000Z`. |
| **Expected Output** | Bước 4: HTTP 200, đề xuất có `status = "pending"`, `taskResults[].result = "full"`, mọi khung giờ không giao với 2 sự kiện cố định và kết thúc trước hạn chót (BR-01); lịch tuần lúc này chưa có khung `scheduled` nào (BR-03). Bước 5: HTTP 200, `status = "accepted"`, mọi phần tử `savedSlots[]` có `status = "scheduled"`. Bước 6: HTTP 200, lịch tuần có đủ 2 sự kiện cố định, việc "Ôn thi CSDL" và các khung `scheduled` vừa lưu; mọi mốc thời gian có dạng ISO 8601 UTC có ba chữ số mili giây và hậu tố `Z` (BR-07). Mức lỗi nếu không đạt: Blocker. |
| **Test steps** | 1. Gọi `POST /api/events` tạo "Lớp Toán". 2. Gọi `POST /api/events` tạo "Lớp Lý". 3. Gọi `POST /api/tasks` tạo "Ôn thi CSDL". 4. Gọi `POST /api/scheduler/auto-plan`, sau đó gọi `GET /api/schedule/week` để kiểm tra lịch tuần chưa thay đổi. 5. Gọi `POST /api/scheduler/confirm` với `proposalId` lấy từ bước 4 và `action = "accept"`. 6. Gọi `GET /api/schedule/week?weekStart=2030-01-07T00:00:00.000Z`. |
| **Actual Output** | Chạy lại ngày 08/12/2026 trên PostgreSQL 18 cục bộ (`studysync_test`, PR `#249`, commit `927e33a`, 33/33 Pass) và xác nhận lại ngày 08/12/2026 trên PostgreSQL 16 (tổng bộ 44/44 Pass; các lần chạy trước ngày 30/11/2026 và 07/12/2026 đều Pass): `API-IT-01` Pass (1/1). Đề xuất ở trạng thái `pending`, `taskResults[].result = "full"`, không khung nào giao 2 sự kiện cố định; lịch tuần chưa có khung `scheduled` trước bước xác nhận; sau khi xác nhận, lịch tuần trả đủ 2 sự kiện cố định, việc "Ôn thi CSDL" và các khung vừa lưu với mọi mốc thời gian theo ISO 8601 UTC, có ba chữ số mili giây và hậu tố `Z`. |
| **Result** | Passed |

#### 2.2.6 Test case 6

**Bảng 2.10: Đặc tả test case TC-144**

| **Test case** | **TC-144: Kịch bản tích hợp IT-02 (Demo 2), báo lỡ buổi học và chọn khung giờ bù 1 chạm** |
| :--- | :--- |
| **Related Use case** | U022 Báo lỡ buổi học và nhận khung giờ bù (US-19, US-20); U021 Xác nhận đề xuất (US-18) |
| **Context** | Sinh viên đã có lịch như Test case 5 (`TC-143`) và đã chấp nhận đề xuất nên có ít nhất 1 khung học `scheduled`. Giờ hệ thống được đẩy tới 5 phút sau `startsAt` của khung đầu tiên (khung đã đến giờ bắt đầu). |
| **Input Data** | `slotId` của khung `scheduled` đầu tiên (khung bị lỡ). Hai sự kiện cố định "Lớp Toán", "Lớp Lý" và việc "Ôn thi CSDL" (`dueAt = 2030-01-11T10:00:00.000Z`, `durationMinutes = 120`) như Test case 5 (`TC-143`). |
| **Expected Output** | Bước 1: HTTP 200, khung cũ chuyển sang `missed`; `data.proposal.kind = "makeup"`, `status = "pending"`, trả về 1 hoặc 2 khung bù không giao sự kiện cố định (BR-01), bắt đầu sau thời điểm hiện tại, nằm trong 7 ngày tới và kết thúc trước hạn chót. Bước 2: HTTP 200, khung được chọn chuyển sang `scheduled`, khung bù còn lại bị xóa (BR-03). Bước 3: gọi lặp vẫn trả HTTP 200 và không sinh thêm khung mới. Bước 4: khung cũ giữ `missed`, khung bù hiển thị `scheduled`. Luồng lỗi: báo lỡ khung chưa đến giờ hoặc khung đã `studied` trả `400 VALIDATION_ERROR`; khi không còn chỗ bù trả HTTP 200 kèm cảnh báo `NO_MAKEUP_SLOT` và `data.proposal = null`. Mức lỗi nếu không đạt: Blocker. |
| **Test steps** | 1. Gọi `POST /api/scheduler/missed-session` với `slotId` của khung bị lỡ. 2. Gọi `POST /api/scheduler/confirm` với `proposalId` của đề xuất bù, `action = "accept"` và `slotId` của khung bù được chọn. 3. Gửi lại đúng yêu cầu ở bước 2 để mô phỏng thao tác chạm nhiều lần. 4. Gọi `GET /api/schedule/week?weekStart=2030-01-07T00:00:00.000Z`. 5. Kiểm tra bổ sung các nhánh lỗi: báo lỡ khung chưa đến giờ, khung đã `studied`, và trường hợp lịch kín không còn chỗ bù (`NO_MAKEUP_SLOT`). |
| **Actual Output** | Chạy lại ngày 08/12/2026 trên PostgreSQL 18 cục bộ (`studysync_test`, PR `#249`, commit `927e33a`) và xác nhận lại ngày 08/12/2026 trên PostgreSQL 16 (tổng bộ 44/44 Pass): `API-IT-03` Pass (2/2). Luồng chính: khung cũ chuyển `missed`; đề xuất `makeup` có đúng 2 khung bù ở hai ngày khác nhau, không giao sự kiện cố định, nằm trong 7 ngày tới và trước hạn chót; chọn khung thứ nhất thì khung bù còn lại bị xóa khỏi lịch tuần (BR-03); chạm xác nhận lần hai vẫn trả HTTP 200 và danh sách khung không đổi; trên lịch tuần, khung cũ giữ `missed` và khung bù ở trạng thái `scheduled`; báo lỡ khung chưa đến giờ hoặc đã `studied` đều trả `400 VALIDATION_ERROR`. Luồng `NO_MAKEUP_SLOT`: HTTP 200, kèm cảnh báo `NO_MAKEUP_SLOT`, `data.proposal = null` và `missedSlot.status = "missed"`. |
| **Result** | Passed |

#### 2.2.7 Test case 7

**Bảng 2.11: Đặc tả test case TC-159**

| **Test case** | **TC-159: Kịch bản End-to-End E2E-01 (Demo 1), tìm giờ họp nhóm 5 người** |
| :--- | :--- |
| **Related Use case** | U014 Nạp lịch từ tệp `.ics` (US-11); U031 Tìm giờ họp chung (US-23); U032 Gửi lời mời họp (US-24); U033 Xác nhận lời mời họp (US-25); U034 Xem trạng thái phản hồi lời mời (US-27) |
| **Context** | Chạy tự động bằng Playwright (`e2e/tests/e2e-01-group-meeting.spec.ts`) trên trình duyệt Google Chrome thật, kết nối bản dựng cục bộ giống môi trường chạy thật (`backend` cổng `3100`, `frontend` `vite preview` cổng `4173`) và CSDL PostgreSQL 16 kiểm thử riêng (`studysync_test`, dọn dữ liệu giả trước và sau khi chạy). Nhóm gồm 5 tài khoản giả (Trưởng nhóm và 4 thành viên) đã tham gia cùng nhóm "Nhóm Đồ Án 04 E2E" qua liên kết mời. |
| **Input Data** | 5 tài khoản giả (`e2e-...@e2e.studysync-test.example.com`), mỗi tài khoản 1 tệp `.ics` hợp lệ cho tuần kế tiếp (giờ Việt Nam) chứa sự kiện cố định mang tên, địa điểm và ghi chú riêng tư (ví dụ `"Khám nha sĩ riêng tư của Kiên"` tại `"Phòng khám Q1"`, `"Ca làm thêm bí mật của Nhi"` tại `"Quán cà phê Quận 3"`, `"Học gia sư riêng của QAThư"`, `"Lịch phỏng vấn kín của HAThư"`, `"Lịch tập gym cá nhân của Hưng"`), bố trí bận rải rác từ Thứ Hai đến Thứ Ba để giữ chung các khung rảnh hoàn toàn 5/5. Tiêu đề buổi họp: `"Họp chốt báo cáo kiểm thử M5"`, thời lượng 60 phút. |
| **Expected Output** | 1. Cả 5 thành viên nạp tệp `.ics` thành công tại `/calendar/import`, hiển thị thông báo `"Nạp thành công 1 sự kiện vào lịch cá nhân"`. 2. Khi Trưởng nhóm mở `/groups/{groupId}/meetings` và chuyển sang tuần mục tiêu, API `POST /api/groups/{groupId}/meeting-slots/search` trả HTTP `200`, khung đầu tiên trong `allFreeSlots[]` có `availableCount = 5`, `totalMembers = 5`, `startsAt` và `endsAt` theo ISO 8601 UTC với ba chữ số mili giây và hậu tố `Z` (BR-07). 3. Cả phản hồi mạng lẫn toàn bộ nội dung DOM bản đồ nhiệt chỉ hiện trạng thái bận hoặc rảnh (`5/5`, `"Cả 5 người rảnh"`) và tên hiển thị, không xuất hiện bất kỳ tên sự kiện, địa điểm hay ghi chú riêng tư nào (BR-02). 4. Bấm `"Gửi lời mời họp"` rồi `"Xác nhận gửi lời mời"` trả HTTP `201`, `invitationsSent = 4`, thẻ buổi họp hiện `"Đã xác nhận: 1"`, `"Chờ phản hồi: 4"`. 5. Thành viên A đăng nhập, mở tab `"Lời mời chờ phản hồi (1)"`, bấm `"Chấp nhận"` 1 chạm trả HTTP `200` (`status = "accepted"`), bộ đếm tab cập nhật về `(0)`. 6. Trưởng nhóm đăng nhập lại và mở trang họp, thấy `"Đã xác nhận: 2"`, `"Chờ phản hồi: 3"`; bấm `"Xem phản hồi"` hiển thị Thành viên A `"Đã xác nhận"` và phản hồi API chi tiết không chứa `email` hay dữ liệu lịch cá nhân (BR-02). Mức lỗi nếu không đạt: Blocker. |
| **Test steps** | 1. Từng thành viên trong 5 tài khoản đăng nhập qua `/login`, mở `/calendar/import`, chọn tệp `.ics` cá nhân và bấm `"Tải lên và nạp thời khóa biểu"`. 2. Trưởng nhóm đăng nhập, mở `/groups/{groupId}/meetings`, bấm nút `"Tuần sau"` để kích hoạt tìm giờ rảnh chung và kiểm tra payload mạng cùng DOM trang. 3. Bấm `"Gửi lời mời họp"`, nhập tiêu đề `"Họp chốt báo cáo kiểm thử M5"`, bấm `"Xác nhận gửi lời mời"`. 4. Đăng xuất và đăng nhập tài khoản Thành viên A, mở `/groups/{groupId}/meetings`, chọn tab `"Lời mời chờ phản hồi (1)"` và bấm `"Chấp nhận"`. 5. Đăng nhập lại Trưởng nhóm, mở `/groups/{groupId}/meetings`, kiểm tra bộ đếm phản hồi và bấm `"Xem phản hồi"` để soát chi tiết thành viên và kiểm tra không rò rỉ dữ liệu BR-02. |
| **Actual Output** | Ca đạt khi chạy Playwright ngày 07/12/2026 (nhánh của PR `#263`, tệp `e2e/tests/e2e-01-group-meeting.spec.ts`, hoàn thành trong 12,8 giây trên Google Chrome và PostgreSQL 16 `studysync_test`): cả 5 thành viên nạp `.ics` thành công; API `search` trả HTTP `200` với khung đầu tiên có 5/5 người rảnh và thời gian ở định dạng UTC có mili giây, 0 chuỗi sự kiện, địa điểm hay ghi chú riêng tư rò rỉ trên phản hồi mạng và DOM (BR-02); gửi lời mời trả HTTP `201` (`invitationsSent = 4`); Thành viên A xác nhận 1 chạm trả HTTP `200`; Sau khi đăng nhập lại và mở trang họp, Trưởng nhóm thấy `"Đã xác nhận: 2"`, `"Chờ phản hồi: 3"`, chi tiết không lộ email hay sự kiện cá nhân. Kết quả nhất quán với Integration Test `API-IT-04` (Pass 2/2) và biên bản nghiệm thu Release v0.1 (`#149`). |
| **Result** | Passed |

#### 2.2.8 Test case 8

**Bảng 2.12: Đặc tả test case TC-160**

| **Test case** | **TC-160: Kịch bản End-to-End E2E-02 (Demo 2), báo lỡ buổi học và chọn khung giờ bù** |
| :--- | :--- |
| **Related Use case** | U022 Báo lỡ buổi học và nhận khung giờ bù (US-19, US-20); U021 Xác nhận đề xuất (US-18); U013 Xem lịch tuần (US-10) |
| **Context** | Chạy tự động bằng Playwright (`e2e/tests/e2e-02-missed-session.spec.ts`) trên trình duyệt Google Chrome thật, kết nối bản dựng cục bộ giống môi trường chạy thật (`backend` cổng `3100`, `frontend` `vite preview` cổng `4173`) và CSDL PostgreSQL 16 kiểm thử riêng (`studysync_test`). Tài khoản sinh viên giả đã có 2 sự kiện cố định, 1 việc cần làm và 1 khung giờ học `"Đã xếp"` đã đến giờ bắt đầu trong tuần hiện tại. Mã kiểm thử đặt `starts_at` sớm hơn thời điểm hiện tại tối đa 90 phút, với mốc sớm nhất là 00:05 thứ Hai theo giờ Việt Nam, rồi đặt `ends_at` sau đó 60 phút. |
| **Input Data** | Tài khoản sinh viên giả (`e2e-...@e2e.studysync-test.example.com`). Hai sự kiện cố định ngày kế tiếp: `"Lớp Toán cố định"` (07:00 đến 09:00 giờ Việt Nam) và `"Ca làm thêm tối"` (18:00 đến 21:00 giờ Việt Nam). Việc cần làm: `"Ôn thi CSDL"`, `durationMinutes = 60`, `priority = "high"`, hạn chót 17:00 giờ Việt Nam sau 4 ngày. Một khung `study_slots` trạng thái `scheduled` của việc `"Ôn thi CSDL"` đã qua giờ bắt đầu. |
| **Expected Output** | 1. Sau khi đăng nhập, `/calendar` hiển thị buổi học `"Ôn thi CSDL"`. 2. Tại `/scheduler`, chọn `"Báo việc phát sinh"`, chọn `"Bỏ lỡ buổi học"`, chọn khung `"Ôn thi CSDL"` rồi bấm `"Ghi nhận bỏ lỡ và xem khung bù"`: API `POST /api/scheduler/missed-session` trả HTTP `200`, khung cũ chuyển `status = "missed"`, `proposal.kind = "makeup"`, `status = "pending"`, trả về 1 đến 2 khung giờ bù theo ISO 8601 UTC, có ba chữ số mili giây và hậu tố `Z` (BR-07), không giao với `"Lớp Toán cố định"` và `"Ca làm thêm tối"` (BR-01), nằm trong 7 ngày tới và kết thúc trước hạn chót. 3. Hộp thoại `"Xem trước thay đổi"` hiển thị `"Buổi đã lỡ"` và nhóm chọn `"Chọn khung giờ bù"`; gọi `GET /api/schedule/week` trước khi xác nhận cho thấy lịch tuần chưa có khung giờ bù nào (BR-03). 4. Chạm chọn 1 khung giờ bù và bấm `"Chấp nhận thay đổi"`: API `POST /api/scheduler/confirm` trả HTTP `200` (`status = "accepted"`), trình duyệt chuyển về `/calendar` kèm thông báo `"Đã áp dụng lịch mới: lưu 1 khung giờ học vào lịch tuần."`, buổi cũ giữ trạng thái `missed`, khung bù ở trạng thái `scheduled`. 5. Gửi lặp lại yêu cầu `confirm` với cùng `proposalId` và `slotId` vẫn trả HTTP `200`, không tạo thêm khung trùng (BR-03). Mức lỗi nếu không đạt: Blocker. |
| **Test steps** | 1. Khởi tạo sinh viên giả, 2 sự kiện cố định, việc `"Ôn thi CSDL"` và khung học đã đến giờ bắt đầu trên `studysync_test`. 2. Đăng nhập qua `/login`, xác nhận `/calendar` hiển thị `"Ôn thi CSDL"`. 3. Mở `/scheduler`, bấm `"Báo việc phát sinh"`, chọn mục `"Bỏ lỡ buổi học"`, chọn buổi `"Ôn thi CSDL"` và bấm `"Ghi nhận bỏ lỡ và xem khung bù"`. 4. Kiểm tra phản hồi `missed-session`, kiểm tra hộp thoại `"Xem trước thay đổi"` và xác minh `GET /api/schedule/week` chưa chứa khung bù (BR-03). 5. Chạm chọn khung giờ bù đề xuất và bấm `"Chấp nhận thay đổi"`. 6. Kiểm tra điều hướng về `/calendar`, thông báo thành công, trạng thái `missed` và `scheduled` trên lịch tuần, cùng tính idempotent khi gửi lặp `confirm`. |
| **Actual Output** | Ca đạt khi chạy Playwright ngày 07/12/2026 (nhánh của PR `#263`, tệp `e2e/tests/e2e-02-missed-session.spec.ts`, hoàn thành trong 2,0 giây trên Google Chrome và PostgreSQL 16 `studysync_test`): báo lỡ trả HTTP `200` với 2 khung giờ bù không giao lịch cố định (BR-01) và thời gian ở định dạng UTC có mili giây (BR-07); lịch tuần chưa thêm khung bù trước khi bấm xác nhận (BR-03); chạm chọn khung bù và bấm `"Chấp nhận thay đổi"` trả HTTP `200`, chuyển về `/calendar` kèm thông báo thành công, buổi cũ giữ `missed`, khung bù ở trạng thái `scheduled`; gọi lặp `confirm` trả HTTP `200` không sinh khung trùng. Kết quả nhất quán với `API-IT-03` (Pass 2/2) và biên bản nghiệm thu Release v0.1 (`#149`). |
| **Result** | Passed |

#### 2.2.9 Test case 9

**Bảng 2.13: Đặc tả test case TC-146**

| **Test case** | **TC-146: Kịch bản tích hợp IT-04, bảng Kanban và thống kê giờ học tuần** |
| :--- | :--- |
| **Related Use case** | U041 Tạo thẻ Kanban (US-29); U042 Chuyển cột thẻ (US-30); U043 Giao thẻ (US-31); U044 Lọc thẻ (US-32); U046 Sửa, xóa thẻ (US-34); U024 Đánh dấu đã học (US-22); U045 Thống kê giờ học tuần (US-33) |
| **Context** | Nhóm gồm Trưởng nhóm, thành viên A và thành viên B. Test dùng thêm một tài khoản ngoài nhóm để kiểm tra quyền truy cập. Giờ hệ thống cố định lúc 06:00 Thứ Hai 07/01/2030 giờ Việt Nam. |
| **Input Data** | Thẻ "Viết báo cáo" (Trưởng nhóm tạo, hạn 17:00 Thứ Sáu 11/01/2030), thẻ "Chuẩn bị slide" (B tạo, hạn 17:00 Thứ Tư 09/01/2030), thẻ "Soát lỗi chính tả" (Trưởng nhóm tạo, hạn 17:00 Thứ Sáu). Việc cần làm cá nhân của B "Ôn tập cá nhân của B", `durationMinutes = 60`. Khoảng thống kê `from = 2030-01-06T17:00:00.000Z`, `to = 2030-01-13T17:00:00.000Z`. Tên thẻ 200 và 201 ký tự để kiểm tra BR-08. |
| **Expected Output** | Giao thẻ: A hoặc B gọi trả `403 FORBIDDEN`, Trưởng nhóm gọi trả HTTP 200. Chuyển cột: các lần chuyển đến `in_progress`, `done`, `todo` và `done` đều trả HTTP 200. Trạng thái `archived` trả `400`. Sửa và xóa: A (được giao nhưng không phải người tạo) nhận `403`; Trưởng nhóm sửa trả `200`, xóa trả `204` không có nội dung. Danh sách thẻ sắp theo `dueAt`, `createdAt`, `id` tăng dần; lọc theo `assigneeId` và `unassigned` trả đúng tập thẻ. Tên 201 ký tự trả `400 VALIDATION_ERROR`, 200 ký tự trả `201` (BR-08). Người ngoài nhóm xem thẻ nhận `403`. Thống kê: `totalMinutes` của B bằng đúng số phút khung đã học, kể cả khi việc gốc bị xóa (khung `studied` còn lại với `taskId = null`); `totalMinutes` của A bằng 0; tuần nằm hoàn toàn ở tương lai trả `400`. Mức lỗi nếu không đạt: High. |
| **Test steps** | 1. Tạo 3 thẻ Kanban bằng `POST /api/groups/{groupId}/cards`. 2. A, B rồi Trưởng nhóm lần lượt thử giao thẻ "Viết báo cáo" cho A qua `PATCH .../cards/{cardId}/assignee`. 3. A chuyển cột qua `in_progress`, `done`, `todo`, `done`, rồi thử trạng thái `archived`. 4. A thử sửa và xóa thẻ "Viết báo cáo", sau đó Trưởng nhóm sửa tên thẻ đó. 5. B mở danh sách thẻ, kiểm tra thứ tự và lọc theo `assigneeId` của A hoặc `unassigned`. 6. A thử tạo thẻ có tên 201 và 200 ký tự. Tài khoản ngoài nhóm thử xem danh sách. Trưởng nhóm xóa thẻ "Soát lỗi chính tả". 7. B xếp lịch, xác nhận và đánh dấu đã học, sau đó A và B xem thống kê tuần. A thử truy vấn một tuần hoàn toàn ở tương lai. 8. Trong `API-IT-10`, kiểm tra thống kê sau khi xóa việc cần làm đã có khung `studied`. |
| **Actual Output** | Pass trên `backend/tests/tv5-integration.test.ts` (ca `TC-146 Kịch bản tích hợp IT-04`, commit `9799bd1`, 26/11/2026) và Integration Test trên CSDL PostgreSQL thật ngày 30/11/2026 (commit `7ba7d6e`) cùng lần chạy lại ngày 08/12/2026 trên PostgreSQL 16 (`studysync_test`, tổng bộ 44/44 Pass): `API-IT-06` Pass (1/1), `API-IT-10` Pass (1/1). Phân quyền giao, sửa và xóa thẻ Kanban (`403`, `200`, `204`), lọc và sắp xếp thẻ (`dueAt`, `createdAt`, `id` tăng dần), kiểm tra BR-08 (200 và 201 ký tự) và cộng phút học tuần (kể cả khung `studied` có `taskId = null`) đều khớp kết quả mong đợi. |
| **Result** | Passed |

#### 2.2.10 Test case 10

**Bảng 2.14: Đặc tả test case TC-56**

| **Test case** | **TC-56: Hiển thị tên dài tối đa, cắt bớt kèm dấu "..." nhưng không cắt dữ liệu gốc (BR-08)** |
| :--- | :--- |
| **Related Use case** | U003 Tạo nhóm (US-03); U006 Cập nhật hồ sơ (US-06); U011 Nhập sự kiện cố định (US-08); U012 Thêm việc cần làm (US-09); U041 Tạo thẻ Kanban (US-29) |
| **Context** | Kiểm thử thành phần giao diện bằng Vitest và React Testing Library (jsdom). Phần RTL kiểm tra lớp CSS và tên gốc. Bước kiểm tra dấu `"..."` khi tên tràn khung cần chạy trên trình duyệt. |
| **Input Data** | Tên nhóm và tên hiển thị ở hồ sơ dài đúng 100 ký tự; tên thẻ Kanban, sự kiện cố định và việc cần làm dài đúng 200 ký tự. |
| **Expected Output** | Các phần tử hiển thị tên có thuộc tính cắt bớt (`truncate`, `line-clamp-2`, `line-clamp-3` hoặc `text-overflow: ellipsis`) khi tràn khung; chuỗi dữ liệu gốc trong state hoặc props vẫn giữ nguyên đủ 100 và 200 ký tự. Mức lỗi nếu không đạt: Low. |
| **Test steps** | 1. Render thẻ nhóm, hồ sơ, sự kiện cố định, việc cần làm và thẻ Kanban với dữ liệu ở Input Data. 2. Kiểm tra lớp CSS cắt bớt trên các phần tử hiển thị. 3. Kiểm tra dữ liệu gốc không bị cắt ngắn. 4. Mở giao diện trực tiếp trên trình duyệt để xác nhận dấu `"..."` hiển thị đúng. |
| **Actual Output** | Đạt 100% phần kiểm thử tự động RTL (jsdom) trên `frontend/tests/pages/Br08FormsAndTruncation.test.tsx`, `frontend/tests/pages/CalendarPage.test.tsx` và `frontend/tests/pages/KanbanPage.test.tsx` (`TC-KB-16`) tại PR `#248` (chạy ngày 07/12/2026, hợp nhất ngày 08/12/2026 tại commit `2d94ac4`) và chạy lại ngày 08/12/2026 trong bộ Frontend 433/433 Pass trên 30/30 tệp: tên nhóm, hồ sơ (100 ký tự trên `Header`, `GroupsPage`, `GroupDetailPanel`, `KanbanHeader`) cùng sự kiện cố định, việc cần làm, thẻ Kanban (200 ký tự trên `CalendarSidebar`, `WeekGridView`, `KanbanCardItem` và thông báo) đều gắn lớp cắt bớt (`truncate`, `line-clamp-2`, `line-clamp-3`), giữ nguyên chuỗi dữ liệu gốc 100 và 200 ký tự. Trên Google Sheets, ca này tạm giữ trạng thái Chưa chạy (mức Low) cho tới khi hoàn tất lượt soát trực quan dấu `"..."` trên trình duyệt thật. |
| **Result** | Chưa chạy (đã đạt phần RTL) |
