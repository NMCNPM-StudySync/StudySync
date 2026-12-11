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

Nhóm lập kế hoạch dựa trên [chiến lược kiểm thử hệ thống](./strategy.md) và [kịch bản kiểm thử tích hợp giao diện lập trình ứng dụng (API)](./integration-tests.md). Danh mục 193 ca và trạng thái từng ca nằm trong [tab Test case trên Google Sheets](https://docs.google.com/spreadsheets/d/1B3N5tuaJYXFwSwDLFFViMFJijd8BL5mMtCe3NI54WKE/edit?gid=1105#gid=1105). Mục 2.1 chọn 35 ca cốt lõi. Mục 2.2 trình bày dữ liệu, thao tác và kết quả của 10 ca.

**Quy ước**

- `TC-xx` là mã ca trên tab Test case. `IT-xx` là mã kịch bản tích hợp liên phân hệ ở mục 7 của [chiến lược kiểm thử](./strategy.md). `API-IT-xx` là mã kịch bản chạy trong [bộ kiểm thử tích hợp API](../../backend/tests/integration/api.test.ts).
- Mã Use Case `Uxxx` và mã User Story `US-xx` lấy theo [ma trận truy vết yêu cầu](../traceability-matrix.md). Tên các phân hệ `TV1` đến `TV5` nằm ở Bảng 2.1. Các mã quy định nghiệp vụ `BR-01` đến `BR-08` nằm ở Bảng 2.2 và được giải thích trong [quy định nghiệp vụ của nhóm](../../README.md#quy-định-nghiệp-vụ).
- Giờ trong báo cáo dùng giờ Việt Nam (UTC+7), trừ các mốc được ghi rõ theo UTC. API nhận chuỗi ISO 8601 có hậu tố `Z`, có thể bỏ phần mili giây. Phản hồi có ba chữ số mili giây (BR-07).

**Đối chiếu mã kịch bản và mã ca**

| **Kịch bản trong kế hoạch** | **Mã trong repo** | **Mã ca trên Sheets** |
| :--- | :--- | :--- |
| Xếp lịch học và tái xếp khi có sự kiện cố định mới (`IT-01`) | `API-IT-01` (luồng chính), `API-IT-02` (nhánh lỗi và biên) | `TC-143`, `TC-95` (tái xếp khi sự kiện mới trùng khung đã xếp), `TC-191` (phép kiểm API bổ sung về giữ trạng thái `missed` khi tái xếp) |
| Báo lỡ và chọn khung giờ bù (`IT-02`) | `API-IT-03` | `TC-144` |
| Tìm giờ họp và phản hồi lời mời (`IT-03`) | `API-IT-04`, `API-IT-05` | `TC-145` |
| Bảng Kanban và thống kê tuần (`IT-04`) | `API-IT-06`, `API-IT-10` | `TC-146` |
| Nạp tệp lịch (`IT-05`) | `API-IT-07` | `TC-158` |
| Vòng đời tài khoản, nhóm và liên kết mời (`IT-06`) | `API-IT-08` | `TC-147`, `TC-63` |
| Tìm giờ họp nhóm (Demo 1) | `E2E-01` | `TC-159` |
| Báo lỡ và chọn khung giờ bù (Demo 2, U022) | `E2E-02` | `TC-160` |
| Kiểm tra tên dài của thẻ Kanban ở tầng RTL | `TC-KB-16` trong [`KanbanPage.test.tsx`](../../frontend/tests/pages/KanbanPage.test.tsx) | `TC-56` (phần thẻ Kanban) |

`TC-KB-16` là mã ca trong kho mã nguồn. React Testing Library (RTL) kiểm tra lớp CSS và độ dài chuỗi. Dấu `"..."` khi tên tràn khung cần soát trên trình duyệt.

---

## Kế hoạch kiểm thử (Test plan)

### Mục tiêu

Nhóm kiểm tra 33 User Story thuộc phạm vi M5, 8 quy định nghiệp vụ và hai luồng demo. Demo 1 tìm giờ họp nhóm. Demo 2 báo lỡ buổi học và chọn khung giờ bù. Các mốc v0.1 đến v0.4 theo [kế hoạch M1](https://github.com/NMCNPM-StudySync/StudySync/blob/82704fdfb03059eda582e7f4c6c36e5e5986c649/docs/proposal/Nhom04-24120143-24120195-24120226-24120319-24120404/proposal.md#L138-L147). Phạm vi kiểm thử dựa trên [yêu cầu M2](https://github.com/NMCNPM-StudySync/StudySync/blob/82704fdfb03059eda582e7f4c6c36e5e5986c649/docs/analysis-report/Nhom04-24120143-24120195-24120226-24120319-24120404/requirement-analysis-report.md) và quyết định hoãn `US-16` ở Sprint 4.

### Phạm vi

- **Trong phạm vi:** mã backend của 5 phân hệ (thư viện khoảng thời gian, middleware xác thực bằng JSON Web Token (JWT), kiểm tra quyền nhóm, bộ kiểm tra dữ liệu đầu vào, bộ phân tích tệp `.ics` và `.csv`, bộ xếp lịch, logic tìm giờ rảnh chung và tác vụ nhắc việc), các thành phần giao diện React có logic nghiệp vụ, nhóm endpoint REST API và 2 kịch bản kiểm thử đầu cuối (End-to-End, E2E).
- **Ngoài phạm vi:** nhập thời khóa biểu từ ảnh (`US-16`, mức Could), theo [Mục 3.7 tài liệu dự án](https://docs.google.com/document/d/11eykJpnI5Yyl3wxH_Y6P173RNIto9kZa7LjCrNHWrbU/edit?usp=sharing) và [quyết định QĐ-S4-05 của Buổi 7](https://docs.google.com/document/d/1kl_f5gEf9lRu0ip4TJPgNG_2rDsR3oLzR4ZwU4zF7qw/edit?tab=t.zfppaeufi8h9). Các ca `TC-06`, `TC-28`, `TC-83` giữ trạng thái Hoãn. Nhóm không kiểm thử tải hoặc tương thích diện rộng. Các lượt soát trực quan dùng Chrome trên máy tính, Safari và Chrome trên điện thoại.

### Các tầng kiểm thử

M5 dùng 4 tầng kiểm thử. Bảng KH.1 cho biết 6 nhãn trên Sheets thuộc tầng nào.

**Bảng KH.1: Các tầng kiểm thử, công cụ và phạm vi**

| **Tầng** | **Nhãn trên Sheets** | **Công cụ** | **Phạm vi** |
| :--- | :--- | :--- | :--- |
| Unit Test (backend) | `[Unit - Vitest]`, `[Scenario - Unit]` | Vitest, `@vitest/coverage-v8` | Hàm thuần, thực thể và dịch vụ, bộ kiểm tra BR-07 và BR-08, bộ phân tích tệp `.ics` và `.csv` (BR-05, BR-06), middleware xác thực và phân quyền, bộ xếp lịch TV3, thuật toán tìm giờ rảnh chung TV4 |
| Frontend Test (thành phần giao diện) | `[UI - RTL]` | Vitest, React Testing Library, jsdom | `ImportFileForm`, `WeekCalendar`, `EventForm`, `TaskForm`, `ProposalConfirmModal`, `KanbanBoard`, `MeetingSlotPicker` để kiểm tra quy đổi giờ Việt Nam, chặn lỗi đầu vào tại biểu mẫu, kiểm tra không lộ thông tin riêng tư |
| Integration Test (API và CSDL) | `[API - Supertest]`, `[Scenario - API]` | Vitest, Supertest, PostgreSQL kiểm thử | Các ca đi qua Route, Middleware, Controller và Service tới cơ sở dữ liệu (CSDL) PostgreSQL. Bộ kiểm thử gồm 10 kịch bản `API-IT-01` đến `API-IT-10` và các ca lõi TV4 (`tv4-core.test.ts`) |
| End-to-End Test | `[Scenario - Playwright]` | Playwright | `E2E-01` tìm giờ họp nhóm 5 người, `E2E-02` báo lỡ buổi học và chọn khung giờ bù |

### Môi trường và dữ liệu kiểm thử

**Bảng KH.2: Môi trường kiểm thử**

| **Môi trường** | **Mục đích** | **Dữ liệu** |
| :--- | :--- | :--- |
| Môi trường cục bộ (máy cá nhân) | Chạy Unit, Frontend, Integration và E2E | Các ca tự tạo dữ liệu giả. Integration và E2E kết nối qua `TEST_DATABASE_URL` đến PostgreSQL dành riêng cho kiểm thử. Tên cơ sở dữ liệu kết thúc bằng `_test`. Áp dụng migration để có 15 bảng, gồm `notifications`. |
| Tích hợp liên tục (Continuous Integration, CI trên GitHub Actions) | Chạy `lint`, `build`, `npm test` cho mỗi Pull Request vào `main`; job Integration Test dùng PostgreSQL là cấu hình đề xuất | Dữ liệu giả do test tự tạo |
| Môi trường chạy thật | Kiểm thử hệ thống và kiểm thử chấp nhận phục vụ demo | Dữ liệu giả quy mô thực tế (5 người dùng, 2 nhóm, lịch 1 tháng) |

Nhóm dùng thời khóa biểu giả. Các ca Unit truyền giờ hiện tại qua `now`. Các ca Integration cố định `Date` bằng `vi.useFakeTimers({ toFake: ['Date'] })` và giữ các bộ định thời thật để PostgreSQL và Supertest tiếp tục chạy. Với hạn liên kết mời 7 ngày, nhóm sửa giờ hết hạn trong cơ sở dữ liệu vì PostgreSQL so sánh bằng `now()`. Tuần mẫu cố định từ Thứ Hai 07/01/2030 đến Chủ Nhật 13/01/2030.

### Tiêu chí hoàn thành kiểm thử (Definition of Done)

1. Mọi ca mức Blocker và High đều Đạt.
2. Không còn lỗi mức Blocker hoặc High đang mở.
3. Ngưỡng độ bao phủ nhánh của `src/utils/**/*.ts` là 95% theo `backend/vitest.config.mts`. Nhóm đặt mục tiêu ít nhất 70% số dòng trong `backend/src/`.
4. Mỗi quy định từ BR-01 đến BR-08 có ít nhất một ca Đạt ở mỗi tầng áp dụng.
5. Cả hai kịch bản E2E đạt trên bản dựng cục bộ giống môi trường chạy thật và trên môi trường chạy thật.
6. Tab Test case trên Google Sheets ghi kết quả của từng ca đã chạy.

Nhóm mở Issue gắn nhãn `bug` cho mỗi lỗi. Issue ghi môi trường, bước tái hiện, kết quả mong đợi và thực tế, mức độ lỗi và mã ca, mã BR liên quan.

### Tình trạng thực hiện (chốt số liệu ngày 09/12/2026)

Danh mục và kết quả từng ca nằm ở [tab Test case](https://docs.google.com/spreadsheets/d/1B3N5tuaJYXFwSwDLFFViMFJijd8BL5mMtCe3NI54WKE/edit?gid=1105#gid=1105) và [tab Tổng hợp kiểm thử](https://docs.google.com/spreadsheets/d/1B3N5tuaJYXFwSwDLFFViMFJijd8BL5mMtCe3NI54WKE/edit?gid=1622250403#gid=1622250403). Xem [bộ kịch bản tích hợp API](./integration-tests.md). Nguồn cho các đợt kiểm thử trên `main` gồm [sửa phản hồi cho tệp nạp sai định dạng (PR #231)](https://github.com/NMCNPM-StudySync/StudySync/pull/231), [kiểm thử tài khoản, vòng đời nhóm và phân quyền (PR #245)](https://github.com/NMCNPM-StudySync/StudySync/pull/245), [kiểm thử giao diện tên dài và Kanban (PR #248)](https://github.com/NMCNPM-StudySync/StudySync/pull/248), [kiểm thử báo lỡ và tái xếp lịch (PR #249)](https://github.com/NMCNPM-StudySync/StudySync/pull/249) và [đợt kiểm thử TV4 và hai kịch bản Playwright (PR #263)](https://github.com/NMCNPM-StudySync/StudySync/pull/263).

- **Kết quả trên Google Sheets tại mốc khóa 09/12/2026:** 189/193 ca Đạt (97,9%). Trong 190 ca thuộc phạm vi, 189 ca Đạt (99,5%). Ba ca Hoãn (`TC-06`, `TC-28`, `TC-83`), một ca Chưa chạy (`TC-56`) và không có ca Không đạt. Cả 21 ca Blocker và 150 ca High đều Đạt. Tại mốc khóa, còn thiếu bước soát trực quan của `TC-56` để đạt mục tiêu 190/193 trong [Biên bản Buổi 7](https://docs.google.com/document/d/1kl_f5gEf9lRu0ip4TJPgNG_2rDsR3oLzR4ZwU4zF7qw/edit?tab=t.zfppaeufi8h9).
- **Unit Test backend (`npm test`):** 724/724 ca Đạt trên 31 tệp. Các bộ kiểm thử gồm [kiểm thử lõi tài khoản và nhóm TV1 (Issue #211)](https://github.com/NMCNPM-StudySync/StudySync/issues/211), [kiểm thử lõi lịch, việc cần làm và nạp tệp TV2 (Issue #210)](https://github.com/NMCNPM-StudySync/StudySync/issues/210), [kiểm thử lõi xếp lịch TV3 (Issue #212)](https://github.com/NMCNPM-StudySync/StudySync/issues/212), TV4 (101/101 ca, gồm [kiểm tra hai lượt `ReminderJob` chạy đồng thời](https://github.com/NMCNPM-StudySync/StudySync/pull/263)) và TV5.
- **Frontend UI Test (`npm test`):** 433/433 ca Đạt trên 30 tệp. `CalendarPage.test.tsx` kiểm tra `TC-30` và `TC-31`. PR #248 có [kiểm thử giao diện tên dài và Kanban](https://github.com/NMCNPM-StudySync/StudySync/pull/248). `MeetingsPage.test.tsx` đạt 16/16, gồm [ca bảo mật giao diện `TC-106` cho BR-02](https://github.com/NMCNPM-StudySync/StudySync/pull/263).
- **Integration Test backend (`npm run test:integration`, PostgreSQL cục bộ `studysync_test`):** 44/44 ca Đạt trên 2 tệp. `api.test.ts` đạt 33/33. Trong đó, `API-IT-08` đạt 8/8 sau khi [bổ sung `PATCH /api/users/me`](https://github.com/NMCNPM-StudySync/StudySync/pull/229). `API-IT-02` đạt 7/7, gồm [`TC-95` về tái xếp khi có sự kiện cố định mới và phép kiểm API bổ sung cho `TC-191` về giữ trạng thái `missed` khi tái xếp](https://github.com/NMCNPM-StudySync/StudySync/pull/249). `tv4-core.test.ts` đạt 11/11, gồm [`TC-13` từ chối lưu các bản ghi trong tệp lỗi, `TC-81` từ chối CSV lớn hơn giới hạn đúng 1 byte, cùng `TC-64`, `TC-65` và `TC-169`](https://github.com/NMCNPM-StudySync/StudySync/pull/263).
- **End-to-End Test (`e2e/`):** 2/2 ca Đạt khi chạy [hai kịch bản Playwright tìm giờ họp và chọn khung giờ bù](https://github.com/NMCNPM-StudySync/StudySync/pull/263) ngày 07/12/2026 trên nhánh kiểm thử, dùng Google Chrome, bản dựng cục bộ giống môi trường chạy thật và PostgreSQL 16. `E2E-01` (`TC-159`) mất 12,8 giây và `E2E-02` (`TC-160`) mất 2,0 giây. Nhánh được hợp nhất vào `main` ngày 09/12/2026 tại [`b638f50`](https://github.com/NMCNPM-StudySync/StudySync/commit/b638f50). Kết quả trên Staging v0.1 nằm trong [biên bản nghiệm thu Release v0.1 (Issue #149)](https://github.com/NMCNPM-StudySync/StudySync/issues/149).
- **Lỗi tồn đọng theo mức độ:** 0 Blocker, 0 High, 0 Normal, 0 Low (chi tiết xem Bảng 2.3).

Bằng chứng sau mốc khóa: [Log kiểm thử tích hợp v0.2.0 (Issue #208)](https://github.com/NMCNPM-StudySync/StudySync/issues/208#issuecomment-7613885034) ghi 50/50 ca Đạt trên PostgreSQL cục bộ tại `427b3d4`. Issue cũng xác nhận triển khai trên Render và Vercel, migration trên Supabase và kiểm tra nhanh tài khoản đã đăng nhập trên Staging. [Đợt hồi quy v0.3 (Issue #255)](https://github.com/NMCNPM-StudySync/StudySync/issues/255) còn mở.

**Cập nhật ngày 12/12/2026.** Sau khi chạy TC-56 ngày 12/12/2026: 190/193 ca Đạt (98,4%), 190/190 trong phạm vi (100%), 3 ca Hoãn, 0 Không đạt và 0 Chưa chạy. TV5 đạt 11/11, mức Low đạt 3/3, BR-08 đạt 39/39 và danh sách cốt lõi đạt 35/35. Các bảng khóa giữ mốc 09/12/2026. Xem [ảnh kiểm thử TC-56](#ảnh-kiểm-thử-tc-56).
---

## 1. Bảng đánh giá thành viên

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

- `TC-06`, `TC-28`, `TC-83` thuộc TV2, nhãn `[API - Supertest]`, mức Normal. Ba ca Hoãn theo quyết định của Buổi 7, được ghi ở [phiếu công việc về biên bản Sprint 4 (Issue #259)](https://github.com/NMCNPM-StudySync/StudySync/issues/259). Trong phạm vi thực thi, TV1 đạt 13/13, TV2 đạt 86/86, TV3 đạt 56/56 và TV4 đạt 24/24.
- Tại mốc khóa, ca duy nhất ở trạng thái Chưa chạy trên Sheets là `TC-56` (TV5, nhãn `[UI - RTL]`, mức Low). RTL đã đạt cho 5 loại tên. Bước trực quan đạt ngày 12/12/2026.
- Kết quả theo mức độ nếu ca không đạt: Blocker 21/21, High 150/150, Normal 16/19 (3 ca Hoãn), Low 2/3 (`TC-56` chờ soát trực quan tại mốc khóa).

**Bảng 2.2: Độ phủ theo quy định nghiệp vụ và nhãn kiểm thử trong danh mục 193 test case**

| **Nhóm quy định** | **Unit - Vitest** | **UI - RTL** | **API - Supertest** | **Scenario - Unit** | **Scenario - API** | **Scenario - Playwright** | **Tổng lượt phủ** | **Kết quả thực thi** |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| BR-01 (Xếp khung học tự động tránh sự kiện cố định) | 9 | 1 | 7 | 4 | 4 | 1 | 26 | 26/26 Đạt (100,0%) |
| BR-02 (Bảo mật lịch cá nhân của nhóm) | 3 | 1 | 7 | 0 | 6 | 1 | 18 | 18/18 Đạt (100,0%) |
| BR-03 (Chỉ áp dụng các khung đề xuất sau khi xác nhận) | 1 | 2 | 8 | 0 | 4 | 1 | 16 | 16/16 Đạt (100,0%) |
| BR-04 (Hạn chót bắt buộc, việc cần làm mặc định 60 phút) | 3 | 1 | 8 | 0 | 4 | 0 | 16 | 16/16 Đạt (100,0%) |
| BR-05 (Giới hạn tệp nhập 5 MB) | 3 | 2 | 8 | 0 | 1 | 0 | 14 | 12 Đạt, 2 Hoãn US-16 (`TC-06`, `TC-83`) |
| BR-06 (Từ chối cả tệp lỗi, báo tối đa 20 lỗi) | 18 | 1 | 17 | 0 | 1 | 0 | 37 | 36 Đạt, 1 Hoãn US-16 (`TC-28`) |
| BR-07 (Hiển thị UTC+7, lưu và truyền UTC `Z`) | 7 | 3 | 12 | 0 | 4 | 0 | 26 | 26/26 Đạt (100,0%) |
| BR-08 (Chuẩn hóa NFC, biên 100 và 200 ký tự) | 15 | 2 | 19 | 0 | 3 | 0 | 39 | 38 Đạt, 1 Chưa chạy (`TC-56`, đã đạt phần RTL) |
| Thuật toán và đồng thời (không gắn mã BR riêng) | 24 | 0 | 4 | 0 | 0 | 0 | 28 | 28/28 Đạt (100,0%) |

Ghi chú cho Bảng 2.2: Trong 165 ca có mã BR, 21 ca gắn từ 2 đến 4 mã. Tổng cộng có 192 lượt gắn BR vì một ca có thể gắn nhiều BR. Có 28 ca không gắn mã BR, gồm 21 ca thuật toán xếp lịch của TV3 và 7 ca tìm giờ rảnh chung, khóa đồng thời của TV4. Mỗi BR có ít nhất một ca Đạt ở mỗi tầng có áp dụng.

**Bảng 2.3: Thống kê lỗi phát hiện và trạng thái xử lý theo mức độ**

| **Mức độ lỗi** | **Đã phát hiện** | **Đã sửa và đóng** | **Đang mở** | **Tham chiếu Issue / Pull Request** |
| :--- | :---: | :---: | :---: | :--- |
| Blocker | 1 | 1 | 0 | [thiếu xác thực ở các endpoint TV2 và TV3 (Issue #189)](https://github.com/NMCNPM-StudySync/StudySync/issues/189), [bổ sung middleware `authenticate` (PR #190)](https://github.com/NMCNPM-StudySync/StudySync/pull/190) |
| High | 3 | 3 | 0 | [Ca kiểm thử trang họp nhóm lỗi khi chạy vào cuối tuần (Issue #185)](https://github.com/NMCNPM-StudySync/StudySync/issues/185), [sửa `MeetingsPage.test.tsx` (PR #186)](https://github.com/NMCNPM-StudySync/StudySync/pull/186); [thiếu API cập nhật hồ sơ (Issue #221)](https://github.com/NMCNPM-StudySync/StudySync/issues/221), [thêm `PATCH /api/users/me` để chạy `API-IT-08` (PR #229)](https://github.com/NMCNPM-StudySync/StudySync/pull/229); [trả `422 FILE_INVALID` cho tệp sai phần mở rộng ở `TC-09` (PR #231)](https://github.com/NMCNPM-StudySync/StudySync/pull/231) |
| Normal | 0 | 0 | 0 | Không có |
| Low | 0 | 0 | 0 | Không có |
| **Tổng cộng** | **4** | **4** | **0** | **Không còn lỗi Blocker hoặc High đang mở** |

[Thư Q.A. xác nhận lỗi trang họp nhóm #185 thuộc mức High](https://github.com/NMCNPM-StudySync/StudySync/issues/217#issuecomment-7620836089). Cả bốn lỗi đã được sửa và đóng.

Danh sách cốt lõi có đủ 6 nhãn trên Sheets: `[Unit - Vitest]` (3), `[UI - RTL]` (4), `[API - Supertest]` (7), `[Scenario - Unit]` (4), `[Scenario - API]` (15) và `[Scenario - Playwright]` (2). Mỗi BR có ít nhất 3 ca đại diện. Theo phân hệ, danh sách có TV1 (4), TV2 (12), TV3 (9), TV4 (7) và TV5 (3). Tại mốc khóa, 34/35 ca Đạt. Sau lượt soát `TC-56` ngày 12/12/2026, cả 35/35 ca đã Đạt.

**Bảng 2.4: Danh sách 35 test case cốt lõi**

| **STT** | **Tên test case** | **Đối tượng test** | **Ý nghĩa** |
| :---: | :--- | :--- | :--- |
| 1 | `TC-57` Không xếp khung giờ học đề xuất, khung giờ bù và tái xếp đè lên sự kiện cố định | Bộ xếp lịch TV3 (U021, U022, U023) | Cả ba luồng đều tránh xếp đè sự kiện cố định (BR-01) |
| 2 | `TC-58` Hai khoảng nối tiếp `[07:30, 09:30)` và `[09:30, 11:00)` không tính là trùng | Thư viện khoảng thời gian, bộ xếp lịch TV3 | Hai khung dùng chung mốc 09:30 vẫn có thể xếp liền nhau (BR-01) |
| 3 | `TC-59` Lịch kín hoặc không đủ khoảng trống trước hạn chót | Bộ xếp lịch TV3 | Khi hết chỗ, bộ xếp lịch để việc chưa xếp (BR-01) |
| 4 | `TC-85` Lịch trống và lịch trùng một phần | Bộ xếp lịch TV3 | Bộ xếp lịch chỉ xếp vào phần không giao với sự kiện cố định (BR-01) |
| 5 | `TC-60` Nhập tay 2 sự kiện cố định chồng nhau | `POST /api/events` (TV2) | Vẫn lưu kèm cảnh báo `FIXED_EVENT_OVERLAP` và gộp khoảng bận (BR-01) |
| 6 | `TC-61` Chặn lộ tên, loại, địa điểm, ghi chú sự kiện riêng tư khi tìm giờ họp | `POST /api/groups/{groupId}/meeting-slots/search` (TV4) | API tính giờ bận mà không trả chi tiết lịch riêng (BR-02) |
| 7 | `TC-62` Chặn lộ chi tiết sự kiện riêng tư khi gửi và xem lời mời họp | API đề xuất buổi họp và lời mời (TV4) | Phản hồi khi gửi và xem lời mời không lộ lịch riêng (BR-02) |
| 8 | `TC-63` Bảo mật lịch cá nhân khi thành viên mới vào nhóm bằng liên kết mời | API liên kết mời và nhóm (TV1) | API nhóm do Trưởng nhóm gọi không trả chi tiết lịch riêng của thành viên mới. Khi trả khung giờ bận, mỗi phần tử `busyMembers[]` chỉ chứa `displayName` (BR-02) |
| 9 | `TC-64` Đề xuất xếp lịch, giờ bù, tái xếp ở trạng thái chờ | `POST /api/scheduler/auto-plan`, `missed-session`, `replan` (TV3) | Khi báo lỡ, khung cũ chuyển sang `missed` ngay. Khung bù và các khung trong đề xuất xếp lịch hoặc tái xếp chỉ xuất hiện trong lịch tuần sau khi xác nhận (BR-03) |
| 10 | `TC-65` Xác nhận 1 chạm chỉ lưu 1 lần, chặn đề xuất cũ | `POST /api/scheduler/confirm` (TV3) | Chống lưu trùng khi bấm nhiều lần và chặn áp dụng đề xuất đã cũ (BR-03) |
| 11 | `TC-66` Bắt buộc hạn chót cho việc cần làm và thẻ Kanban | `POST /api/tasks`, `POST /api/groups/{groupId}/cards` (TV2, TV5) | Thiếu `dueAt` trả `400 VALIDATION_ERROR` (BR-04) |
| 12 | `TC-67` Lưu việc cần làm hoặc thẻ Kanban có hạn chót đã qua | `POST /api/tasks`, `POST /api/groups/{groupId}/cards` (TV2, TV5) | Vẫn lưu HTTP `201` kèm cảnh báo `DEADLINE_PASSED` (BR-04) |
| 13 | `TC-68` Thời lượng mặc định 60 phút cho việc cần làm | `POST /api/tasks`, `POST /api/groups/{groupId}/cards` (TV2, TV5) | Việc cần làm gán mặc định 60 phút, thẻ Kanban không có thời lượng (BR-04) |
| 14 | `TC-143` Kịch bản tích hợp IT-01: luồng xếp lịch học hoàn chỉnh | TV1, TV2, TV3 (`API-IT-01`) | Kiểm tra tạo sự kiện, việc cần làm, đề xuất, xác nhận, xem lịch tuần (BR-01, BR-03, BR-07) |
| 15 | `TC-144` Kịch bản tích hợp IT-02 (Demo 2): báo lỡ buổi học và chọn khung giờ bù 1 chạm | TV2, TV3 (`API-IT-03`) | Lịch tuần chỉ nhận khung bù đã chọn; buổi cũ giữ trạng thái đã lỡ (BR-01, BR-03, BR-07) |
| 16 | `TC-145` Kịch bản tích hợp IT-03 (Demo 1): nhóm 5 người tìm giờ họp và phản hồi lời mời | TV1, TV2, TV4 (`API-IT-04`, `API-IT-05`) | Tìm giờ chung, gửi lời mời và ghi phản hồi mà vẫn giữ kín lịch cá nhân (BR-02, BR-07, BR-08) |
| 17 | `TC-146` Kịch bản tích hợp IT-04: bảng Kanban và thống kê giờ học tuần | TV1, TV3, TV5 (`API-IT-06`, `API-IT-10`) | Phân quyền thẻ Kanban, lọc, sắp xếp và cộng đúng phút học tuần (BR-02, BR-04, BR-07, BR-08) |
| 18 | `TC-158` Kịch bản tích hợp IT-05: nạp tệp lịch, biên 5 MB, từ chối toàn bộ tệp lỗi | TV2 (`API-IT-07`) | Kiểm tra dung lượng và từ chối cả tệp lỗi (BR-05, BR-06). Nạp sự kiện cố định trùng giờ vẫn lưu và có cảnh báo (BR-01) |
| 19 | `TC-147` Kịch bản tích hợp IT-06: vòng đời tài khoản, liên kết mời và nhóm | TV1, TV4, TV5 (`API-IT-08`) | Chuyển Trưởng nhóm, rời nhóm và xóa nhóm không làm mất lịch cá nhân (BR-02, BR-08) |
| 20 | `TC-159` Kịch bản End-to-End E2E-01 (Demo 1): tìm giờ họp nhóm 5 người | Giao diện và backend TV1, TV2, TV4 (Playwright) | 5 thành viên nạp thời khóa biểu, Trưởng nhóm tìm giờ họp, gửi lời mời và thành viên xác nhận trên trình duyệt mà không lộ tên sự kiện riêng tư (BR-02) |
| 21 | `TC-160` Kịch bản End-to-End E2E-02 (Demo 2): báo lỡ buổi học và chọn khung giờ bù | Giao diện và backend TV2, TV3 (Playwright) | Báo lỡ buổi học, nhận tối đa 2 khung giờ bù không đè lịch cố định và chọn bằng 1 chạm trên trình duyệt (BR-01, BR-03) |
| 22 | `TC-03` Chấp nhận tệp `.ics` đúng 5 MB (5.242.880 byte) | Endpoint nạp lịch TV2 | Tệp đúng giới hạn được chấp nhận, với 1 MB tính bằng 1.024 × 1.024 byte (BR-05) |
| 23 | `TC-04` Giao diện chặn tệp 5.242.881 byte | `ImportFileForm` (TV2) | Chặn tệp vượt 5 MB ngay tại giao diện, báo lỗi tiếng Việt (BR-05) |
| 24 | `TC-129` Tệp `.ics` có 25 khối VEVENT lỗi | `POST /api/events/import/ics` (TV2) | Trả `422 FILE_INVALID` với đúng 20 lỗi trong `details` và `totalErrors = 25` (BR-06) |
| 25 | `TC-30` Nhập 06:30 Thứ Hai giờ Việt Nam và hiển thị lại đúng | `EventForm`, `WeekCalendar` (TV2) | Gửi API `23:30Z` Chủ Nhật và hiển thị lại đúng 06:30 Thứ Hai (BR-07) |
| 26 | `TC-142` Tên đề xuất buổi họp 0, 1, 200, 201 code point | `POST /api/groups/{groupId}/meeting-proposals` (TV4) | Tên có 1 hoặc 200 code point được chấp nhận. Tên 0 hoặc 201 code point bị từ chối (BR-08) |
| 27 | `TC-56` Hiển thị tên dài tối đa, cắt bớt kèm dấu `"..."` nhưng không cắt dữ liệu gốc | Giao diện thẻ nhóm, hồ sơ, sự kiện, việc cần làm, thẻ Kanban (TV1, TV2, TV5) | RTL kiểm tra lớp cắt bớt và giữ nguyên dữ liệu tên dài 100 hoặc 200 ký tự. Lượt soát trên Staging ngày 12/12/2026 xác nhận dấu `"..."` và chuỗi gốc ở cả 5 loại tên (BR-08) |
| 28 | `TC-139` Việc cần làm cách hạn hơn 24 giờ sinh đủ 2 mốc nhắc | `POST /api/tasks`, `GET /api/users/me/reminders` (TV4) | Mốc nhắc 24 giờ và 1 giờ trước hạn chót tính đúng theo UTC (BR-04, BR-07) |
| 29 | `TC-169` Hai lượt quét nhắc việc (`ReminderJob`) chạy đồng thời | `ReminderJob`, bảng `reminders` (TV4) | Mỗi mốc nhắc chỉ được gửi đúng 1 lần nhờ khóa dòng `FOR UPDATE SKIP LOCKED` |
| 30 | `TC-100` Middleware xác thực JWT và kiểm tra quyền trả `401 UNAUTHORIZED` và `403 FORBIDDEN` | Middleware `authenticate`, `MembershipService` (TV1) | Kiểm tra chặn truy cập trái phép ở tầng Unit trước khi vào controller (BR-02) |
| 31 | `TC-50` Ràng buộc `CHECK` ở CSDL trên cả 6 bảng lưu tên | PostgreSQL `CHECK` trên `users`, `groups`, `fixed_events`, `tasks`, `meeting_proposals`, `kanban_cards` (TV1) | PostgreSQL từ chối chuỗi rỗng và chuỗi còn dấu cách ASCII ở đầu hoặc cuối trên cả 6 bảng (BR-08) |
| 32 | `TC-09` Từ chối tệp sai phần mở rộng (`.pdf`, `.txt`) với mã `422 FILE_INVALID` và không có trường `line` trong `details` | `POST /api/events/import/ics`, `POST /api/events/import/csv` (TV2) | Xác minh chuẩn mã lỗi 422 cấp tệp và kiểm tra lại sau khi [sửa phản hồi cho tệp sai phần mở rộng](https://github.com/NMCNPM-StudySync/StudySync/pull/231) (BR-06) |
| 33 | `TC-31` Biên ngày và tuần khi hiển thị Lịch tuần lúc 23:59 Chủ Nhật (`16:59Z`) và 00:00 Thứ Hai (`17:00Z`) | `WeekCalendar`, hàm quy đổi giờ Việt Nam (TV2) | Xác minh sự kiện `16:59Z` nằm ở Chủ Nhật tuần trước và `17:00Z` nằm ở đầu Thứ Hai tuần mới (BR-07) |
| 34 | `TC-190` Tái xếp lịch (`planReplan`) khi thêm sự kiện cố định nối tiếp sát khung giờ học | `SchedulerEngine.planReplan` (TV3, U023: tái xếp khi có việc hoặc sự kiện phát sinh) | Khung 15:00 đến 16:00 không bị dời khi thêm sự kiện cố định 14:00 đến 15:00 nối tiếp (BR-01) |
| 35 | `TC-151` Bộ kiểm tra thẻ Kanban không tự gán 60 phút và từ chối trường `durationMinutes` | Bộ kiểm tra và thực thể `KanbanCard` (TV5, U041) | Ca Unit kiểm tra mặc định 60 phút chỉ áp dụng cho việc cần làm (BR-04) |

### 2.2 Đặc tả các test case

Hai đặc tả cho mỗi phân hệ, gồm cả hai luồng demo chạy bằng Playwright.

#### 2.2.1 Test case 1

**Bảng 2.5: Đặc tả test case TC-147**

| **Test case** | **TC-147: Kịch bản tích hợp IT-06, vòng đời tài khoản, liên kết mời, chuyển Trưởng nhóm và rời nhóm** |
| :--- | :--- |
| **Related Use case** | U001 Đăng ký (US-01); U002 Đăng nhập (US-02); U003 Tạo nhóm (US-03); U004 Tạo và tạo lại liên kết mời (US-04); U005 Tham gia nhóm (US-05); U006 Cập nhật hồ sơ (US-06); U007 Rời nhóm (US-07) |
| **Context** | CSDL PostgreSQL riêng cho kiểm thử (`TEST_DATABASE_URL`). Để kiểm hạn 7 ngày của liên kết mời, ca sửa `invitation_links.expires_at` trực tiếp. Đồng hồ giả trong Node.js không đổi kết quả `now()` của PostgreSQL. |
| **Input Data** | Người dùng A, B, C, D (email theo mẫu `it-...@it.studysync-test.example.com`). Mật khẩu sai quy tắc: `abc12`, `abcdefgh`, `12345678`, chuỗi 73 ký tự. Tên hiển thị mới `"  Nguyễn Văn An (K24)  "` và chuỗi 101 ký tự. Nhóm "Nhóm vòng đời"; thẻ Kanban "Thẻ của B", "Thẻ của A", "Thẻ của D"; đề xuất buổi họp "Họp vòng đời nhóm". |
| **Expected Output** | Đăng ký trùng email (khác hoa thường) trả `409 CONFLICT`; mật khẩu sai quy tắc trả `400`; đăng nhập sai mật khẩu trả `401`. Cập nhật hồ sơ `PATCH /api/users/me`: tên được cắt khoảng trắng hai đầu, 101 ký tự trả `400` (BR-08). Liên kết mời cũ sau khi tạo lại trả `404`; tham gia lần đầu trả `201` (`alreadyMember = false`), lần hai trả `200` (`alreadyMember = true`); liên kết hết hạn trả `404`. Thành viên thường D rời nhóm: thẻ của D về chưa giao. Chuyển Trưởng nhóm trả `200` (`myRole = "member"`), B có `canOrganizeMeetings = false`. Trưởng nhóm rời nhóm thiếu `successorId` trả `400`, có `successorId` trả `200` (`groupDeleted = false`), thẻ của A về chưa giao, `totalCount` của đề xuất buổi họp giảm. Thành viên cuối rời nhóm trả `200` (`groupDeleted = true`), dữ liệu nhóm bị xóa theo `ON DELETE CASCADE`, lịch cá nhân của A còn nguyên. Mức lỗi nếu không đạt: High. |
| **Test steps** | 1. Đăng ký, đăng nhập, gọi `GET /api/users/me`. 2. Gọi `PATCH /api/users/me`. 3. A tạo nhóm, gọi `POST .../invite-link` rồi `POST .../invite-link/regenerate`. 4. Kiểm tra `GET /api/invitations/{token}` với token cũ và mới; B gọi `POST /api/invitations/{token}/join` hai lần; D tham gia nhóm. 5. Cập nhật liên kết hết hạn trong CSDL và thử tham gia bằng C. 6. Giao thẻ Kanban cho B, A, D và gửi đề xuất buổi họp; D rời nhóm. 7. Gọi `PUT /api/groups/{groupId}/leader` chuyển sang B rồi chuyển lại A. 8. A gọi `POST /api/groups/{groupId}/leave` không có và có `successorId` là mã của B. 9. Thành viên cuối B rời nhóm và kiểm tra dữ liệu nhóm cùng lịch cá nhân của A. |
| **Actual Output** | `API-IT-08` đạt 8/8. Ca vòng đời nhóm mất 792 ms ngày 07/12/2026 trên PostgreSQL 18 cục bộ, theo [kiểm thử vòng đời nhóm và quyền riêng tư (PR #245)](https://github.com/NMCNPM-StudySync/StudySync/pull/245) ([`437836a`](https://github.com/NMCNPM-StudySync/StudySync/commit/437836a)) (bộ tích hợp đạt 32/32 trong 10,04 giây). Chạy lại ngày 08/12/2026 trên PostgreSQL 16 (`studysync_test`), bộ tích hợp đạt 44/44.<br><br>API từ chối email trùng và mật khẩu không hợp lệ. Cập nhật hồ sơ bỏ khoảng trắng hai đầu tên. Liên kết cũ hoặc hết hạn đều trả 404. Tham gia lại bằng liên kết hợp lệ không tạo thành viên trùng. Thành viên D rời nhóm, quyền Trưởng nhóm được chuyển, và A rời nhóm sau khi gửi `successorId`. Khi thành viên cuối rời, PostgreSQL xóa dữ liệu nhóm theo `CASCADE` và giữ lại `fixed_events` của A. |
| **Result** | Passed |

#### 2.2.2 Test case 2

**Bảng 2.6: Đặc tả test case TC-63**

| **Test case** | **TC-63: Bảo mật lịch cá nhân khi thành viên mới tham gia nhóm bằng liên kết mời (BR-02)** |
| :--- | :--- |
| **Related Use case** | U004 Tạo liên kết mời (US-04); U005 Tham gia nhóm bằng liên kết mời (US-05); U031 Tìm giờ họp chung (US-23) |
| **Context** | CSDL PostgreSQL riêng cho kiểm thử (`TEST_DATABASE_URL`). Sinh viên C đã có sẵn sự kiện cố định, việc cần làm và khung giờ học trong lịch cá nhân trước khi vào nhóm. Trưởng nhóm và một thành viên đã ở trong nhóm; giờ hệ thống cố định lúc 06:00 Thứ Hai 07/01/2030 giờ Việt Nam (`2030-01-06T23:00:00.000Z`). |
| **Input Data** | Sự kiện cố định riêng của C: `title = "Khám bệnh riêng tư của C"`, `startsAt = 2030-01-08T01:00:00.000Z`, `endsAt = 2030-01-08T03:00:00.000Z`, `kind = "other"`, `location = "Phòng khám Bí Mật 99"`, `notes = "Ghi chú y tế không được lộ"`. Việc cần làm của C: `title = "Bài tập riêng của C"` đã xếp khung `study_slots`. `token` liên kết mời của nhóm. |
| **Expected Output** | C tham gia nhóm thành công (`201`, `alreadyMember = false`). Các phản hồi từ những API nhóm mà Trưởng nhóm gọi (`GET /api/groups/{groupId}`, `POST .../meeting-slots/search`, `GET .../cards`, `GET .../meeting-proposals`) không lộ `email` của C, dữ liệu việc cần làm hoặc `studySlot.id`. Các phản hồi cũng không lộ tên, loại, địa điểm, ghi chú hay nguồn của sự kiện cố định. API tìm giờ họp chỉ dùng `startsAt`, `endsAt` của `fixed_events` để tính giờ bận. Tìm vào khoảng `study_slots` đầu tiên của C vẫn trả 3/3 người rảnh. Tìm vào giờ C bận trả `partialSlots` với giờ bắt đầu và kết thúc. Mỗi phần tử `busyMembers[]` chỉ có `displayName`. Mức lỗi nếu không đạt: Blocker (vi phạm BR-02). |
| **Test steps** | 1. C tạo sự kiện cố định, việc cần làm và xác nhận xếp lịch để có `study_slots`. 2. C gọi `GET /api/invitations/{token}` rồi `POST /api/invitations/{token}/join`. 3. Trưởng nhóm gọi `GET /api/groups/{groupId}`, `POST /api/groups/{groupId}/meeting-slots/search` (khoảng trống, khoảng bận của C và khoảng `study_slots` đầu tiên của C), `GET /api/groups/{groupId}/cards` và `GET /api/groups/{groupId}/meeting-proposals`. 4. Chuyển các phản hồi ở bước 3 thành chuỗi. Kiểm tra tên sự kiện, địa điểm, ghi chú và dữ liệu lịch riêng của C không xuất hiện. |
| **Actual Output** | Ca `TC-63` trong `API-IT-08` đạt (403 ms) ngày 07/12/2026 trên PostgreSQL 18 cục bộ, theo [kiểm thử vòng đời nhóm và quyền riêng tư (PR #245)](https://github.com/NMCNPM-StudySync/StudySync/pull/245) ([`437836a`](https://github.com/NMCNPM-StudySync/StudySync/commit/437836a)). Chạy lại ngày 08/12/2026 trên PostgreSQL 16 (`studysync_test`), bộ tích hợp đạt 44/44.<br><br>C vào nhóm thành công. Khi Trưởng nhóm tìm giờ họp, API dùng `fixed_events` để tính giờ bận, bỏ qua `study_slots` của C. Mỗi phần tử `busyMembers[]` chỉ có `displayName`. Phản hồi không lộ `email` của C hay các trường `title`, `kind`, `location`, `notes` và `source` của sự kiện cá nhân. |
| **Result** | Passed |

#### 2.2.3 Test case 3

**Bảng 2.7: Đặc tả test case TC-158**

| **Test case** | **TC-158: Kịch bản tích hợp IT-05, nạp tệp lịch, biên 5 MB, từ chối toàn bộ tệp lỗi và cảnh báo trùng lịch** |
| :--- | :--- |
| **Related Use case** | U014 Nạp lịch từ tệp `.ics` (US-11); U015 Nạp lịch từ tệp `.csv` (US-15) |
| **Context** | Sinh viên đã đăng nhập, có JWT hợp lệ, chạy trên CSDL PostgreSQL kiểm thử riêng (`TEST_DATABASE_URL`). Ca dùng tệp mẫu từ `samples/import/` hoặc sinh trực tiếp trong mã kiểm thử (tệp 5 MB được sinh trong bộ nhớ bằng dòng đệm `X-PAD`, không lưu vào kho mã nguồn). |
| **Input Data** | (a) `hop-le.ics` có 2 VEVENT hợp lệ. (b) Tệp `.ics` đúng 5.242.880 byte. (c) Tệp `.ics` 5.242.881 byte. (d) `trung-lich.ics` có 2 VEVENT trùng giờ. (e) `thieu-dtstart.ics` có 2 VEVENT hợp lệ và 1 VEVENT thiếu `DTSTART`. (f) `samples/import/ics/err_F5_over_20_errors.ics` có 25 VEVENT lỗi. (g) Tệp `lich_hoc.pdf` 50 KB sai phần mở rộng (`TC-09`). (h) `samples/import/csv/err_A3_missing_required_cols.csv` thiếu cột bắt buộc. (i) `samples/import/csv/00_valid_standard.csv` hợp lệ, đủ 7 cột bắt buộc. |
| **Expected Output** | (a) HTTP 200, `totalEvents = 2`, không có `warnings`. (b) HTTP 200 (biên BR-05). (c) `413 FILE_TOO_LARGE` (BR-05). (d) HTTP 200 kèm `warnings[].code = "FIXED_EVENT_OVERLAP"` (BR-01). (e) `422 FILE_INVALID`, `details` có số dòng bắt đầu khối VEVENT lỗi, số sự kiện cố định trong CSDL không đổi (BR-06). (f) `422 FILE_INVALID`, `details` có đúng 20 phần tử, `totalErrors = 25`, CSDL không đổi (BR-06). (g) `422 FILE_INVALID`, `details` có 1 phần tử không chứa trường `line`, CSDL không đổi (BR-06). (h) `422 FILE_INVALID`. (i) HTTP 200, các sự kiện được lưu vào lịch cá nhân. Mức lỗi nếu không đạt: High. |
| **Test steps** | Lần lượt gửi các tệp (a) đến (g) lên `POST /api/events/import/ics` và các tệp (h), (i) lên `POST /api/events/import/csv`. Sau mỗi tệp lỗi (e), (f) và (g), đếm lại số bản ghi `fixed_events` của người dùng. Số bản ghi phải giữ nguyên. |
| **Actual Output** | `API-IT-07` đạt (182 ms) ngày 05/12/2026 trên PostgreSQL 16 cục bộ, theo [kiểm thử nạp tệp và hiển thị lịch (PR #231)](https://github.com/NMCNPM-StudySync/StudySync/pull/231) ([`04ceb88`](https://github.com/NMCNPM-StudySync/StudySync/commit/04ceb88)). Chạy lại ngày 08/12/2026 trên PostgreSQL 16 (`studysync_test`), bộ tích hợp đạt 44/44.<br><br>Tệp `.ics` hợp lệ và tệp đúng 5.242.880 byte trả `200`. Tệp vượt giới hạn 1 byte trả `413`. Hai sự kiện trùng giờ vẫn được lưu và trả cảnh báo `FIXED_EVENT_OVERLAP`. Tệp thiếu `DTSTART` trả `422`, CSDL không có sự kiện mới. Tệp có 25 lỗi trả 20 mục trong `details` và `totalErrors = 25`. `lich_hoc.pdf` trả `422 FILE_INVALID`; `details[0]` không có trường `line`. CSV thiếu cột trả `422`. CSV hợp lệ trả `200` và lưu sự kiện. |
| **Result** | Passed |

#### 2.2.4 Test case 4

**Bảng 2.8: Đặc tả test case TC-30**

| **Test case** | **TC-30: Nhập 06:30 Thứ Hai giờ Việt Nam, gửi API 23:30Z Chủ Nhật và hiển thị lại đúng (BR-07)** |
| :--- | :--- |
| **Related Use case** | U011 Nhập sự kiện cố định (US-08); U013 Xem lịch tuần (US-10) |
| **Context** | Kiểm thử thành phần giao diện bằng Vitest và React Testing Library (jsdom) tại `frontend/tests/pages/CalendarPage.test.tsx`. Ca mở biểu mẫu thêm sự kiện trên Lịch tuần và giả lập API. Ca kiểm tra dữ liệu biểu mẫu gửi đi và giờ mà Lịch tuần hiển thị khi đọc phản hồi. |
| **Input Data** | Ngày Thứ Hai 02/11/2026, giờ bắt đầu 06:30, giờ kết thúc 08:30 theo giờ Việt Nam (UTC+7). |
| **Expected Output** | Dữ liệu gửi lên API có `"startsAt": "2026-11-01T23:30:00.000Z"` (Chủ Nhật theo UTC) và `"endsAt": "2026-11-02T01:30:00.000Z"`. Khi nhận lại dữ liệu UTC từ API, lưới Lịch tuần quy đổi và hiển thị khối sự kiện đúng khung 06:30 đến 08:30 trên cột Thứ Hai 02/11/2026. Mức lỗi nếu không đạt: High. |
| **Test steps** | 1. Hiển thị trang Lịch tuần và mở biểu mẫu thêm sự kiện cố định. 2. Chọn ngày và nhập giờ bắt đầu, giờ kết thúc rồi bấm "Lưu". 3. Kiểm tra dữ liệu của lời gọi API tạo sự kiện. 4. Kiểm tra vị trí và nhãn giờ hiển thị của khối sự kiện trên cột Thứ Hai 02/11/2026 của lưới Lịch tuần sau khi nhận dữ liệu API. |
| **Actual Output** | `TC-30` đạt (495 ms) trong `CalendarPage.test.tsx` ngày 05/12/2026, theo [kiểm thử nạp tệp và hiển thị lịch (PR #231)](https://github.com/NMCNPM-StudySync/StudySync/pull/231) ([`04ceb88`](https://github.com/NMCNPM-StudySync/StudySync/commit/04ceb88)). Lần chạy bộ giao diện ngày 08/12/2026 đạt 433/433 trên 30 tệp trong 10,79 giây.<br><br>Biểu mẫu gửi `startsAt = "2026-11-01T23:30:00.000Z"` và `endsAt = "2026-11-02T01:30:00.000Z"`. Lịch tuần hiển thị sự kiện từ 06:30 đến 08:30 trên cột Thứ Hai 02/11/2026. |
| **Result** | Passed |

#### 2.2.5 Test case 5

**Bảng 2.9: Đặc tả test case TC-143**

| **Test case** | **TC-143: Kịch bản tích hợp IT-01, luồng xếp lịch học hoàn chỉnh** |
| :--- | :--- |
| **Related Use case** | U011 Nhập sự kiện cố định (US-08); U012 Thêm việc cần làm (US-09); U021 Đề xuất và xác nhận khung giờ học (US-17, US-18); U013 Xem lịch tuần (US-10) |
| **Context** | Sinh viên đã đăng ký và đăng nhập, có JWT hợp lệ. Giờ hệ thống cố định lúc 06:00 Thứ Hai 07/01/2030 giờ Việt Nam (`2030-01-06T23:00:00.000Z`). Chạy trên CSDL PostgreSQL kiểm thử riêng (`TEST_DATABASE_URL`). |
| **Input Data** | Sự kiện "Lớp Toán": `2030-01-07T00:00:00.000Z` đến `2030-01-07T02:00:00.000Z` (07:00 đến 09:00 Thứ Hai). Sự kiện "Lớp Lý": `2030-01-07T03:00:00.000Z` đến `2030-01-07T05:00:00.000Z` (10:00 đến 12:00 Thứ Hai). Việc cần làm "Ôn thi CSDL": `dueAt = 2030-01-11T10:00:00.000Z` (17:00 Thứ Sáu), `durationMinutes = 120`, `priority = "high"`. Tham số lịch tuần `weekStart = 2030-01-07T00:00:00.000Z`. |
| **Expected Output** | Bước 4: HTTP 200, đề xuất có `status = "pending"`, `taskResults[].result = "full"`, mọi khung giờ không giao với 2 sự kiện cố định và kết thúc trước hạn chót (BR-01); lịch tuần lúc này chưa có khung `scheduled` nào (BR-03). Bước 5: HTTP 200, `status = "accepted"`, mọi phần tử `savedSlots[]` có `status = "scheduled"`. Bước 6: HTTP 200, lịch tuần có đủ 2 sự kiện cố định, việc "Ôn thi CSDL" và các khung `scheduled` vừa lưu; các mốc thời gian trong phản hồi lịch tuần có dạng ISO 8601 UTC có ba chữ số mili giây và hậu tố `Z` (BR-07). Mức lỗi nếu không đạt: Blocker. |
| **Test steps** | 1. Gọi `POST /api/events` tạo "Lớp Toán". 2. Gọi `POST /api/events` tạo "Lớp Lý". 3. Gọi `POST /api/tasks` tạo "Ôn thi CSDL". 4. Gọi `POST /api/scheduler/auto-plan`, sau đó gọi `GET /api/schedule/week` để kiểm tra lịch tuần chưa thay đổi. 5. Gọi `POST /api/scheduler/confirm` với `proposalId` lấy từ bước 4 và `action = "accept"`. 6. Gọi `GET /api/schedule/week?weekStart=2030-01-07T00:00:00.000Z`. |
| **Actual Output** | `API-IT-01` đạt ngày 08/12/2026 theo [kiểm thử xếp lịch và báo lỡ (PR #249)](https://github.com/NMCNPM-StudySync/StudySync/pull/249) ([`927e33a`](https://github.com/NMCNPM-StudySync/StudySync/commit/927e33a)) trên PostgreSQL 18 cục bộ (`studysync_test`, 33/33 ca). Cùng ngày, bộ kiểm thử trên PostgreSQL 16 đạt 44/44. Ca này cũng đạt ngày 30/11/2026 và 07/12/2026.<br><br>Đề xuất ở trạng thái `pending` và `taskResults[].result = "full"`. Các khung đề xuất tránh cả hai sự kiện cố định. Lịch tuần chưa có khung `scheduled` trước khi xác nhận. Sau khi xác nhận, lịch tuần có hai sự kiện cố định, việc "Ôn thi CSDL" và các khung vừa lưu. Mốc thời gian trong phản hồi lịch tuần theo ISO 8601 UTC, có ba chữ số mili giây và hậu tố `Z`. |
| **Result** | Passed |

#### 2.2.6 Test case 6

**Bảng 2.10: Đặc tả test case TC-144**

| **Test case** | **TC-144: Kịch bản tích hợp IT-02 (Demo 2), báo lỡ buổi học và chọn khung giờ bù 1 chạm** |
| :--- | :--- |
| **Related Use case** | U022 Báo lỡ buổi học và nhận khung giờ bù (US-19, US-20); U021 Xác nhận đề xuất (US-18) |
| **Context** | Sinh viên đã có lịch như Test case 5 (`TC-143`) và đã chấp nhận đề xuất nên có ít nhất 1 khung học `scheduled`. Ca đặt đồng hồ vào 5 phút sau `startsAt` của khung học đầu tiên. |
| **Input Data** | `slotId` của khung `scheduled` đầu tiên (khung bị lỡ). Hai sự kiện cố định "Lớp Toán", "Lớp Lý" và việc "Ôn thi CSDL" (`dueAt = 2030-01-11T10:00:00.000Z`, `durationMinutes = 120`) như Test case 5 (`TC-143`). |
| **Expected Output** | Bước 1: HTTP 200, khung cũ chuyển sang `missed`; `data.proposal.kind = "makeup"`, `status = "pending"`, trả về hai khung bù ở hai ngày khác nhau, tránh sự kiện cố định (BR-01), bắt đầu từ thời điểm hiện tại trở đi, nằm trong 7 ngày tới và kết thúc chậm nhất vào hạn chót. Bước 2: HTTP 200, khung được chọn chuyển sang `scheduled`, khung bù còn lại bị xóa (BR-03). Bước 3: gọi lặp vẫn trả HTTP 200 và không sinh thêm khung mới. Bước 4: khung cũ giữ `missed`, khung bù hiển thị `scheduled`. Luồng lỗi: báo lỡ khung chưa đến giờ hoặc khung đã `studied` trả `400 VALIDATION_ERROR`; khi không còn chỗ bù trả HTTP 200 kèm cảnh báo `NO_MAKEUP_SLOT` và `data.proposal = null`. Mức lỗi nếu không đạt: Blocker. |
| **Test steps** | 1. Gọi `POST /api/scheduler/missed-session` với `slotId` của khung bị lỡ. 2. Gọi `POST /api/scheduler/confirm` với `proposalId` của đề xuất bù, `action = "accept"` và `slotId` của khung bù được chọn. 3. Gửi lại đúng yêu cầu ở bước 2 để mô phỏng thao tác chạm nhiều lần. 4. Gọi `GET /api/schedule/week?weekStart=2030-01-07T00:00:00.000Z`. 5. Kiểm tra bổ sung các nhánh lỗi: báo lỡ khung chưa đến giờ, khung đã `studied`, và trường hợp lịch kín không còn chỗ bù (`NO_MAKEUP_SLOT`). |
| **Actual Output** | `API-IT-03` đạt 2/2 ngày 08/12/2026 trên PostgreSQL 18 cục bộ (`studysync_test`), theo [kiểm thử xếp lịch và báo lỡ (PR #249)](https://github.com/NMCNPM-StudySync/StudySync/pull/249) ([`927e33a`](https://github.com/NMCNPM-StudySync/StudySync/commit/927e33a)). Chạy lại cùng ngày trên PostgreSQL 16, bộ tích hợp đạt 44/44.<br><br>Buổi cũ chuyển sang `missed`. Đề xuất `makeup` có hai khung ở hai ngày khác nhau trong 7 ngày tới, tránh lịch cố định và kết thúc chậm nhất vào hạn chót. Khi xác nhận, khung được chọn chuyển sang `scheduled` và khung còn lại bị xóa. Gửi lặp trả `200` và giữ nguyên danh sách khung. Báo lỡ buổi chưa đến giờ hoặc đã `studied` trả `400 VALIDATION_ERROR`. Khi không còn chỗ bù, API trả `200` kèm `NO_MAKEUP_SLOT` và `data.proposal = null`; buổi cũ giữ `missed`. |
| **Result** | Passed |

#### 2.2.7 Test case 7

**Bảng 2.11: Đặc tả test case TC-159**

| **Test case** | **TC-159: Kịch bản End-to-End E2E-01 (Demo 1), tìm giờ họp nhóm 5 người** |
| :--- | :--- |
| **Related Use case** | U014 Nạp lịch từ tệp `.ics` (US-11); U031 Tìm giờ họp chung (US-23); U032 Gửi lời mời họp (US-24); U033 Xác nhận lời mời họp (US-25); U034 Xem trạng thái phản hồi lời mời (US-27) |
| **Context** | Chạy tự động bằng Playwright (`e2e/tests/e2e-01-group-meeting.spec.ts`) trên Google Chrome, kết nối bản dựng cục bộ giống môi trường chạy thật (`backend` cổng `3100`, `frontend` `vite preview` cổng `4173`) và CSDL PostgreSQL 16 kiểm thử riêng (`studysync_test`, dọn dữ liệu giả trước và sau khi chạy). Nhóm gồm 5 tài khoản giả (Trưởng nhóm và 4 thành viên) đã tham gia cùng nhóm "Nhóm Đồ Án 04 E2E" qua liên kết mời. |
| **Input Data** | 5 tài khoản giả (`e2e-...@e2e.studysync-test.example.com`), mỗi tài khoản 1 tệp `.ics` hợp lệ cho tuần kế tiếp (giờ Việt Nam) chứa sự kiện cố định mang tên, địa điểm và ghi chú riêng tư (ví dụ `"Khám nha sĩ riêng tư của Kiên"` tại `"Phòng khám Q1"`, `"Ca làm thêm bí mật của Nhi"` tại `"Quán cà phê Quận 3"`, `"Học gia sư riêng của QAThư"`, `"Lịch phỏng vấn kín của HAThư"`, `"Lịch tập gym cá nhân của Hưng"`). Các sự kiện nằm rải rác từ Thứ Hai đến Thứ Ba, xen giữa các khung mà cả 5 người rảnh. Tiêu đề buổi họp: `"Họp chốt báo cáo kiểm thử M5"`, thời lượng 60 phút. |
| **Expected Output** | 1. Cả 5 thành viên nạp tệp `.ics` thành công tại `/calendar/import`, hiển thị thông báo `"Nạp thành công 1 sự kiện vào lịch cá nhân"`. 2. Khi Trưởng nhóm mở `/groups/{groupId}/meetings` và chuyển sang tuần mục tiêu, API `POST /api/groups/{groupId}/meeting-slots/search` trả HTTP `200`, khung đầu tiên trong `allFreeSlots[]` có `availableCount = 5`, `totalMembers = 5`, `startsAt` và `endsAt` theo ISO 8601 UTC với ba chữ số mili giây và hậu tố `Z` (BR-07). 3. Bản đồ nhiệt hiển thị khung giờ và số người rảnh (`5/5`, `"Cả 5 người rảnh"`). Phản hồi API tìm giờ và nội dung bản đồ nhiệt không chứa tên sự kiện, địa điểm hoặc ghi chú riêng tư (BR-02). 4. Bấm `"Gửi lời mời họp"` rồi `"Xác nhận gửi lời mời"` trả HTTP `201`, `invitationsSent = 4`, thẻ buổi họp hiện `"Đã xác nhận: 1"`, `"Chờ phản hồi: 4"`. 5. Thành viên A đăng nhập, mở tab `"Lời mời chờ phản hồi (1)"`, bấm `"Chấp nhận"` 1 chạm trả HTTP `200` (`status = "accepted"`), bộ đếm tab cập nhật về `(0)`. 6. Trưởng nhóm đăng nhập lại và mở trang họp, thấy `"Đã xác nhận: 2"`, `"Chờ phản hồi: 3"`; bấm `"Xem phản hồi"` hiển thị Thành viên A `"Đã xác nhận"` và phản hồi API chi tiết không chứa `email` hay dữ liệu lịch cá nhân (BR-02). Mức lỗi nếu không đạt: Blocker. |
| **Test steps** | 1. Từng thành viên trong 5 tài khoản đăng nhập qua `/login`, mở `/calendar/import`, chọn tệp `.ics` cá nhân và bấm `"Tải lên và nạp thời khóa biểu"`. 2. Trưởng nhóm đăng nhập, mở `/groups/{groupId}/meetings`, bấm nút `"Tuần sau"` để tìm giờ rảnh. Kiểm tra phản hồi mạng và nội dung hiển thị trên trang. 3. Bấm `"Gửi lời mời họp"`, nhập tiêu đề `"Họp chốt báo cáo kiểm thử M5"`, bấm `"Xác nhận gửi lời mời"`. 4. Đăng xuất và đăng nhập tài khoản Thành viên A, mở `/groups/{groupId}/meetings`, chọn tab `"Lời mời chờ phản hồi (1)"` và bấm `"Chấp nhận"`. 5. Đăng nhập lại Trưởng nhóm, mở `/groups/{groupId}/meetings`, kiểm tra bộ đếm phản hồi và bấm `"Xem phản hồi"` để soát chi tiết thành viên và kiểm tra không rò rỉ dữ liệu BR-02. |
| **Actual Output** | Đạt ngày 07/12/2026 (12,8 giây) trên nhánh [kiểm thử Playwright tìm giờ họp (PR #263)](https://github.com/NMCNPM-StudySync/StudySync/pull/263). Playwright chạy trên Google Chrome, bản dựng cục bộ giống môi trường chạy thật và PostgreSQL 16 (`studysync_test`).<br><br>Cả 5 thành viên nạp `.ics` thành công. API tìm giờ trả `200`. Khung đầu tiên có 5/5 người rảnh và mốc ISO 8601 UTC có ba chữ số mili giây, hậu tố `Z`. Phản hồi mạng và bản đồ nhiệt không lộ tên, địa điểm hoặc ghi chú sự kiện riêng tư. Gửi lời mời trả `201` với `invitationsSent = 4`. Thành viên A chấp nhận và nhận `200`. Trưởng nhóm đăng nhập lại, mở trang họp và thấy "Đã xác nhận: 2", "Chờ phản hồi: 3". Phản hồi chi tiết không lộ email hay dữ liệu lịch riêng. `API-IT-04` đạt 2/2. |
| **Result** | Passed |

#### 2.2.8 Test case 8

**Bảng 2.12: Đặc tả test case TC-160**

| **Test case** | **TC-160: Kịch bản End-to-End E2E-02 (Demo 2), báo lỡ buổi học và chọn khung giờ bù** |
| :--- | :--- |
| **Related Use case** | U022 Báo lỡ buổi học và nhận khung giờ bù (US-19, US-20); U021 Xác nhận đề xuất (US-18); U013 Xem lịch tuần (US-10) |
| **Context** | Chạy tự động bằng Playwright (`e2e/tests/e2e-02-missed-session.spec.ts`) trên Google Chrome, kết nối bản dựng cục bộ giống môi trường chạy thật (`backend` cổng `3100`, `frontend` `vite preview` cổng `4173`) và CSDL PostgreSQL 16 kiểm thử riêng (`studysync_test`). Tài khoản sinh viên giả đã có 2 sự kiện cố định, 1 việc cần làm và 1 khung giờ học `"Đã xếp"` đã đến giờ bắt đầu trong tuần hiện tại. Mã kiểm thử đặt `starts_at` sớm hơn thời điểm hiện tại tối đa 90 phút, với mốc sớm nhất là 00:05 thứ Hai theo giờ Việt Nam, rồi đặt `ends_at` sau đó 60 phút. |
| **Input Data** | Tài khoản sinh viên giả (`e2e-...@e2e.studysync-test.example.com`). Hai sự kiện cố định ngày kế tiếp: `"Lớp Toán cố định"` (07:00 đến 09:00 giờ Việt Nam) và `"Ca làm thêm tối"` (18:00 đến 21:00 giờ Việt Nam). Việc cần làm: `"Ôn thi CSDL"`, `durationMinutes = 60`, `priority = "high"`, hạn chót 17:00 giờ Việt Nam sau 4 ngày. Một khung `study_slots` trạng thái `scheduled` của việc `"Ôn thi CSDL"` đã qua giờ bắt đầu. |
| **Expected Output** | 1. Sau khi đăng nhập, `/calendar` hiển thị buổi học `"Ôn thi CSDL"`. 2. Tại `/scheduler`, chọn `"Báo việc phát sinh"`, chọn `"Bỏ lỡ buổi học"`, chọn khung `"Ôn thi CSDL"` rồi bấm `"Ghi nhận bỏ lỡ và xem khung bù"`: API `POST /api/scheduler/missed-session` trả HTTP `200`, khung cũ chuyển `status = "missed"`, `proposal.kind = "makeup"`, `status = "pending"`, trả về 1 đến 2 khung giờ bù theo ISO 8601 UTC, có ba chữ số mili giây và hậu tố `Z` (BR-07), không giao với `"Lớp Toán cố định"` và `"Ca làm thêm tối"` (BR-01), nằm trong 7 ngày tới và kết thúc trước hạn chót. 3. Hộp thoại `"Xem trước thay đổi"` hiển thị `"Buổi đã lỡ"` và nhóm chọn `"Chọn khung giờ bù"`; gọi `GET /api/schedule/week` trước khi xác nhận cho thấy lịch tuần chưa có khung giờ bù nào (BR-03). 4. Chạm chọn 1 khung giờ bù và bấm `"Chấp nhận thay đổi"`. API `POST /api/scheduler/confirm` trả HTTP `200` (`status = "accepted"`). Trình duyệt chuyển về `/calendar` và hiện thông báo `"Đã áp dụng lịch mới: lưu 1 khung giờ học vào lịch tuần."`, buổi cũ giữ trạng thái `missed`. API trả đúng một khung đã lưu, là khung người dùng chọn. Nếu khung bù nằm trong tuần đang xem, lịch tuần ghi `scheduled`. 5. Gửi lặp lại yêu cầu `confirm` với cùng `proposalId` và `slotId` vẫn trả HTTP `200`, không tạo thêm khung trùng (BR-03). Mức lỗi nếu không đạt: Blocker. |
| **Test steps** | 1. Khởi tạo sinh viên giả, 2 sự kiện cố định, việc `"Ôn thi CSDL"` và khung học đã đến giờ bắt đầu trên `studysync_test`. 2. Đăng nhập qua `/login`, xác nhận `/calendar` hiển thị `"Ôn thi CSDL"`. 3. Mở `/scheduler`, bấm `"Báo việc phát sinh"`, chọn mục `"Bỏ lỡ buổi học"`, chọn buổi `"Ôn thi CSDL"` và bấm `"Ghi nhận bỏ lỡ và xem khung bù"`. 4. Kiểm tra phản hồi `missed-session`, kiểm tra hộp thoại `"Xem trước thay đổi"` và xác minh `GET /api/schedule/week` chưa chứa khung bù (BR-03). 5. Chạm chọn khung giờ bù đề xuất và bấm `"Chấp nhận thay đổi"`. 6. Kiểm tra điều hướng về `/calendar`, thông báo thành công, buổi cũ vẫn `missed` và khung bù nằm trong tuần hiện tại có trạng thái `scheduled`. Gửi lặp `confirm` rồi kiểm tra danh sách khung không đổi. |
| **Actual Output** | Đạt ngày 07/12/2026 (2,0 giây) trên nhánh [kiểm thử Playwright báo lỡ buổi học (PR #263)](https://github.com/NMCNPM-StudySync/StudySync/pull/263). Playwright chạy trên Google Chrome, bản dựng cục bộ giống môi trường chạy thật và PostgreSQL 16 (`studysync_test`).<br><br>API báo lỡ trả `200` và hai khung giờ bù tránh lịch cố định, với thời gian ISO 8601 UTC có ba chữ số mili giây và hậu tố `Z`. Lịch tuần chưa có khung bù trước khi xác nhận. Chọn một khung và bấm "Chấp nhận thay đổi" trả `200`. Trình duyệt trở về `/calendar` và hiện thông báo thành công. Buổi cũ giữ `missed`. API lưu đúng khung được chọn và ca kiểm tra `scheduled` nếu khung đó nằm trong tuần đang xem. Gửi lặp `confirm` trả `200` và không tạo thêm khung. `API-IT-03` đạt 2/2. |
| **Result** | Passed |

#### 2.2.9 Test case 9

**Bảng 2.13: Đặc tả test case TC-146**

| **Test case** | **TC-146: Kịch bản tích hợp IT-04, bảng Kanban và thống kê giờ học tuần** |
| :--- | :--- |
| **Related Use case** | U041 Tạo thẻ Kanban (US-29); U042 Chuyển cột thẻ (US-30); U043 Giao thẻ (US-31); U044 Lọc thẻ (US-32); U046 Sửa, xóa thẻ (US-34); U024 Đánh dấu đã học (US-22); U045 Thống kê giờ học tuần (US-33) |
| **Context** | Nhóm gồm Trưởng nhóm, thành viên A và thành viên B. Ca dùng thêm một tài khoản ngoài nhóm để kiểm tra quyền truy cập. Giờ hệ thống cố định lúc 06:00 Thứ Hai 07/01/2030 giờ Việt Nam. |
| **Input Data** | Thẻ "Viết báo cáo" (Trưởng nhóm tạo, hạn 17:00 Thứ Sáu 11/01/2030), thẻ "Chuẩn bị slide" (B tạo, hạn 17:00 Thứ Tư 09/01/2030), thẻ "Soát lỗi chính tả" (Trưởng nhóm tạo, hạn 17:00 Thứ Sáu). Việc cần làm cá nhân của B "Ôn tập cá nhân của B", `durationMinutes = 60`. Khoảng thống kê `from = 2030-01-06T17:00:00.000Z`, `to = 2030-01-13T17:00:00.000Z`. Tên thẻ 200 và 201 ký tự để kiểm tra BR-08. |
| **Expected Output** | API giao thẻ trả `403 FORBIDDEN` cho A và B, trả HTTP 200 cho Trưởng nhóm. Chuyển cột: các lần chuyển đến `in_progress`, `done`, `todo` và `done` đều trả HTTP 200. Trạng thái `archived` trả `400`. Sửa và xóa: A (được giao nhưng không phải người tạo) nhận `403`; Trưởng nhóm sửa trả `200`, xóa trả `204` không có nội dung. Danh sách thẻ sắp theo `dueAt`, `createdAt`, `id` tăng dần. Lọc theo `assigneeId` trả thẻ của người được chọn, còn `unassigned` trả thẻ chưa giao. Tên 201 ký tự trả `400 VALIDATION_ERROR`, 200 ký tự trả `201` (BR-08). Người ngoài nhóm xem thẻ nhận `403`. Thống kê `API-IT-06` trả `totalMinutes` của B bằng số phút đã học và của A bằng 0. Tuần hoàn toàn ở tương lai trả `400`. Trong `API-IT-10`, xóa việc trả HTTP 204, đọc lại trả HTTP 404. Lịch tuần gỡ các khung chưa học, còn khung `studied` với `taskId = null`. Thống kê vẫn cộng số phút của khung này đúng một lần. Mức lỗi nếu không đạt: High. |
| **Test steps** | 1. Tạo 3 thẻ Kanban bằng `POST /api/groups/{groupId}/cards`. 2. A, B rồi Trưởng nhóm lần lượt thử giao thẻ "Viết báo cáo" cho A qua `PATCH .../cards/{cardId}/assignee`. 3. A chuyển cột qua `in_progress`, `done`, `todo`, `done`, rồi thử trạng thái `archived`. 4. A thử sửa và xóa thẻ "Viết báo cáo", sau đó Trưởng nhóm sửa tên thẻ đó. 5. B mở danh sách thẻ, kiểm tra thứ tự và lọc theo `assigneeId` của A hoặc `unassigned`. 6. A thử tạo thẻ có tên 201 và 200 ký tự. Tài khoản ngoài nhóm thử xem danh sách. Trưởng nhóm xóa thẻ "Soát lỗi chính tả". 7. B xếp lịch, xác nhận và đánh dấu đã học, sau đó A và B xem thống kê tuần. A thử truy vấn một tuần hoàn toàn ở tương lai. 8. Trong `API-IT-10`, tạo việc cần làm riêng, xếp lịch, đánh dấu một khung đã học hai lần rồi xóa việc. Kiểm tra các khung chưa học đã bị gỡ và thống kê chỉ cộng số phút đã học một lần. |
| **Actual Output** | Ca `TC-146` đạt trong `backend/tests/tv5-integration.test.ts` ngày 26/11/2026 ([`9799bd1`](https://github.com/NMCNPM-StudySync/StudySync/commit/9799bd1)) và khi chạy với PostgreSQL ngày 30/11/2026 ([`7ba7d6e`](https://github.com/NMCNPM-StudySync/StudySync/commit/7ba7d6e)). Ngày 08/12/2026, `API-IT-06` và `API-IT-10` cùng đạt 1/1 trong bộ 44/44 trên PostgreSQL 16 (`studysync_test`).<br><br>API chặn giao, sửa, xóa thẻ khi thiếu quyền (`403`); sửa và xóa hợp lệ trả `200` và `204`. Danh sách lọc đúng và sắp tăng dần theo `dueAt`, `createdAt`, `id`. Tên 200 ký tự được chấp nhận; tên 201 ký tự bị từ chối. Thống kê tuần cộng đúng phút của khung `studied`. Trong ca xóa việc, `API-IT-10` giữ khung `studied` với `taskId = null` và bỏ các khung chưa học. |
| **Result** | Passed |

#### 2.2.10 Test case 10

**Bảng 2.14: Đặc tả test case TC-56**

| **Test case** | **TC-56: Hiển thị tên dài tối đa, cắt bớt kèm dấu "..." nhưng không cắt dữ liệu gốc (BR-08)** |
| :--- | :--- |
| **Related Use case** | U003 Tạo nhóm (US-03); U006 Cập nhật hồ sơ (US-06); U011 Nhập sự kiện cố định (US-08); U012 Thêm việc cần làm (US-09); U041 Tạo thẻ Kanban (US-29) |
| **Context** | Kiểm thử thành phần giao diện bằng Vitest và React Testing Library (jsdom). Phần RTL kiểm tra lớp CSS và tên gốc. Cần mở giao diện trên trình duyệt để kiểm tra dấu `"..."` khi tên tràn khung. |
| **Input Data** | Tên nhóm và tên hiển thị ở hồ sơ dài đúng 100 ký tự; tên thẻ Kanban, sự kiện cố định và việc cần làm dài đúng 200 ký tự. |
| **Expected Output** | Các phần tử hiển thị tên có thuộc tính cắt bớt (`truncate`, `line-clamp-2`, `line-clamp-3` hoặc `text-overflow: ellipsis`). Khi mở trình duyệt và để tên tràn khung, tên hiển thị có dấu `"..."`. Dữ liệu trong state hoặc props giữ đủ 100 hoặc 200 ký tự. Mức lỗi nếu không đạt: Low. |
| **Test steps** | 1. Hiển thị thẻ nhóm, hồ sơ, sự kiện cố định, việc cần làm và thẻ Kanban với tên đủ 100 hoặc 200 ký tự. 2. Kiểm tra lớp CSS cắt bớt trên các phần tử hiển thị. 3. Kiểm tra dữ liệu gốc không bị cắt ngắn. 4. Mở giao diện trực tiếp trên trình duyệt để xác nhận dấu `"..."` hiển thị đúng. |
| **Actual Output** | Phần RTL (jsdom) đạt ngày 07/12/2026 theo [kiểm thử giao diện tên dài và Kanban (PR #248)](https://github.com/NMCNPM-StudySync/StudySync/pull/248), hợp nhất ngày 08/12/2026 tại [`2d94ac4`](https://github.com/NMCNPM-StudySync/StudySync/commit/2d94ac4). Các tệp gồm `Br08FormsAndTruncation.test.tsx`, `CalendarPage.test.tsx` và `KanbanPage.test.tsx` (ca `TC-KB-16`). Bộ Frontend chạy lại ngày 08/12/2026 đạt 433/433 trên 30 tệp.<br><br>RTL tìm thấy lớp cắt bớt (`truncate`, `line-clamp-2`, `line-clamp-3`) và xác nhận chuỗi gốc còn đủ độ dài. Ca kiểm tra tên nhóm và hồ sơ ở mốc 100 ký tự, tên sự kiện cố định, việc cần làm và thẻ Kanban ở mốc 200 ký tự. Các điểm kiểm tra gồm `Header`, `GroupsPage`, `GroupDetailPanel`, `KanbanHeader`, `CalendarSidebar`, `WeekGridView`, `KanbanCardItem` và thông báo.<br><br>Ngày 12/12/2026, soát trực quan trên StudySync Staging bằng Chromium 158 trên Windows (khung nhìn 1.440 × 900 px), dùng tài khoản và dữ liệu giả. Dấu ba chấm xuất hiện khi tên tràn khung ở cả 5 loại. Sau khi mở lại hồ sơ hoặc tải lại trang, chuỗi gốc còn nguyên 100 ký tự với tên nhóm và hồ sơ, 200 ký tự với tên sự kiện cố định, việc cần làm và thẻ Kanban. |
| **Result** | Passed |

##### Ảnh kiểm thử TC-56

![Nhóm, 100 ký tự, có dấu cắt bớt trên Staging](./images/tc-56/group.jpg)

![Hồ sơ, 100 ký tự, có dấu cắt bớt trên Staging](./images/tc-56/profile.jpg)

![Sự kiện cố định, 200 ký tự, có dấu cắt bớt trên Staging](./images/tc-56/event.jpg)

![Việc cần làm, 200 ký tự, có dấu cắt bớt trên Staging](./images/tc-56/task.jpg)

![Thẻ Kanban, 200 ký tự, có dấu cắt bớt trên Staging](./images/tc-56/kanban.jpg)
