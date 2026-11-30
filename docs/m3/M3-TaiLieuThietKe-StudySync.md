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

StudySync là ứng dụng web viết bằng TypeScript ở cả hai phía. Hình 3.1 phân rã hệ thống theo chiều dọc thành ba khối lớn: Frontend chạy trên trình duyệt, Backend cung cấp giao diện lập trình ứng dụng (Application Programming Interface, API) kiểu REST, và cơ sở dữ liệu (CSDL) PostgreSQL. Mỗi khối lại chia thành các thành phần con, đánh số theo nhánh để phần mô tả bên dưới dẫn chiếu.

<p align="center"><img src="./images/hinh-3.1.png" alt="Cây phân rã hệ thống StudySync" width="900"></p>

<p align="center"><em>Hình 3.1: Cây phân rã hệ thống StudySync</em></p>

**Nhánh 1. Frontend.** Ứng dụng một trang (Single Page Application, SPA) viết bằng React, đóng gói bằng Vite. Năm phân hệ từ 1.1 đến 1.5 ứng với năm module TV1 đến TV5, mỗi phân hệ là một hoặc vài trang trong `frontend/src/pages`. Các phân hệ không gọi nhau, chỉ dùng chung nhánh 1.6: bố cục trang và bộ chặn trang cần đăng nhập, ngữ cảnh đăng nhập giữ token, lớp gọi API gắn JSON Web Token (JWT) vào mỗi yêu cầu, hàm đổi giữa giờ Việt Nam và giờ phối hợp quốc tế (Coordinated Universal Time, UTC), và bộ thành phần giao diện (nút, thẻ, hộp thoại, ô nhập). Frontend kiểm tra sơ bộ dữ liệu nhập để báo lỗi sớm nhưng không đọc CSDL, không tự tính lịch và không quyết định quyền.

**Nhánh 2. Backend.** Máy chủ Node.js chạy Express, mọi endpoint nằm dưới tiền tố `/api`. Yêu cầu đi qua middleware chung (2.1) rồi tới module nghiệp vụ (2.3). Mỗi module chia theo bốn tầng (2.2): Route và Controller nhận yêu cầu, Service giữ quy tắc nghiệp vụ, Repository đọc ghi CSDL, Domain/Entity giữ dữ liệu của một dòng. Phần tính lịch tách khỏi Service thành các thành phần tính toán thuần (2.4): `SchedulerEngine` xếp khung giờ học cho TV3, bộ tìm giờ chung `meeting-slot.finder.ts` cho TV4, cả hai dựng trên thư viện khoảng thời gian `utils/interval.ts`. Tác vụ nền `ReminderJob` (2.5) chạy cùng tiến trình máy chủ, định kỳ quét các mốc nhắc việc đến hạn. Nhánh 2.6 gom phần hạ tầng mà mọi module dùng chung: đọc biến môi trường, pool kết nối và hàm `withTransaction` trong `config/`, các lớp cơ sở `BaseEntity`, `BaseRepository`, `BaseController`, cây lỗi `AppError` và giao diện `TimeRange` trong `shared/`.

**Nhánh 3. CSDL.** PostgreSQL với 14 bảng, chia theo module sở hữu (3.1 đến 3.5). Thời gian lưu kiểu `timestamptz` theo UTC (BR-07). CSDL giữ toàn vẹn bằng khóa chính, khóa ngoại, NOT NULL và CHECK, không chứa logic nghiệp vụ. Mọi thay đổi lược đồ đi qua migration của node-pg-migrate lưu trong `backend/migrations` (3.6). Lược đồ chi tiết trình bày ở mục 4.

Ranh giới giữa các khối được giữ như sau:

- Frontend chỉ liên lạc với Backend qua HTTP và JSON. Backend là thành phần duy nhất kết nối tới CSDL.
- Trong Backend, lời gọi chỉ đi xuống tầng liền kề: Controller gọi Service, Service gọi Repository. Không có lời gọi ngược lên và Controller không gọi thẳng Repository.
- Thành phần tính toán thuần (2.4) chỉ được Service gọi. Chúng nhận dữ liệu đã nạp sẵn, không đọc CSDL và không tự lấy giờ hiện tại.
- Mỗi bảng có đúng một Repository nằm trong module sở hữu bảng đó. Module khác chỉ được dùng Repository này qua các phương thức đã liệt kê trong bảng phụ thuộc chéo module của `docs/architecture.md` (mục 1.3).

### 3.2 Các điểm đặc biệt trong kiến trúc

#### 3.2.1 Kiến trúc Client-Server ba tầng

Hệ thống theo mô hình Client-Server, chia thành ba tầng như Hình 3.2. Tầng trình bày là SPA trên trình duyệt của Sinh viên. Tầng ứng dụng là máy chủ Express, nơi duy nhất kiểm tra quyền, áp dụng các quy định nghiệp vụ BR-01 đến BR-08 và tính lịch. Tầng dữ liệu là PostgreSQL, lo lưu trữ bền vững và toàn vẹn dữ liệu.

<p align="center"><img src="./images/hinh-3.2.png" alt="Kiến trúc Client-Server ba tầng của StudySync" width="820"></p>

<p align="center"><em>Hình 3.2: Kiến trúc Client-Server ba tầng của StudySync</em></p>

Hai tầng trên giao tiếp theo một bộ quy ước chung. Dữ liệu trao đổi là JSON mã hóa UTF-8, tên trường viết camelCase, định danh là chuỗi UUID. Phản hồi thành công bọc kết quả trong `data`, kèm `warnings` khi có cảnh báo (BR-01, BR-04), còn phản hồi lỗi có dạng `{ "error": { "code", "message", "details" } }`. Sinh viên nhập và xem giờ Việt Nam, Frontend đổi sang UTC trước khi gửi, API chỉ nhận chuỗi ISO 8601 có hậu tố Z và từ chối chuỗi có offset như `+07:00` bằng mã `400 VALIDATION_ERROR`. Khi cần ranh giới theo ngày Việt Nam, như khung 07:00 đến 22:00 để xếp lịch và tìm giờ họp, Backend quy đổi theo múi giờ `Asia/Ho_Chi_Minh` trước khi tính.

Công nghệ của từng tầng tóm tắt ở Bảng 3.1.

**Bảng 3.1: Công nghệ của từng tầng**

| **Tầng** | **Công nghệ** | **Lý do chọn** |
| --- | --- | --- |
| Trình bày | React 19, React Router 7, Vite 8, Tailwind CSS 3, TypeScript | Chia giao diện thành component dùng lại giữa 5 module, chuyển trang không tải lại, cấu hình màu và cỡ chữ một lần để các module đồng nhất |
| Ứng dụng | Node.js 22.12 trở lên (CI chạy bản 24), Express 5, TypeScript chế độ strict, jsonwebtoken, bcryptjs, pg | Cùng ngôn ngữ với Frontend nên cả nhóm dùng chung công cụ. Chế độ strict bắt lỗi kiểu sớm, nhất là ở phần xử lý thời gian |
| Dữ liệu | PostgreSQL, node-pg-migrate | Dữ liệu có quan hệ rõ giữa người dùng, nhóm, sự kiện và việc. Có kiểu `timestamptz` để lưu UTC và ràng buộc CHECK. Migration viết bằng TypeScript, có lệnh lùi |
| Kiểm thử và tích hợp | Vitest, Supertest, ESLint, Prettier, GitHub Actions | Unit test cho phần tính toán thuần, test API qua Supertest, CI chạy lint, build và test cho mỗi Pull Request vào `main` |

#### 3.2.2 Kiến trúc phân tầng ở Backend

Tầng ứng dụng được chia nhỏ thêm theo kiến trúc phân lớp (Layered Architecture) với bốn tầng, gần với cách tách lớp của Clean Architecture: tầng trong (Entity, Service, Engine) không biết gì về HTTP hay cách CSDL được truy vấn. Hình 3.3 cho thấy đường đi của một yêu cầu.

<p align="center"><img src="./images/hinh-3.3.png" alt="Bốn tầng xử lý của Backend" width="760"></p>

<p align="center"><em>Hình 3.3: Bốn tầng xử lý một yêu cầu ở Backend</em></p>

Middleware `authenticate` xác thực JWT và gắn `userId` vào yêu cầu. Controller kiểm tra kiểu và định dạng dữ liệu rồi gọi đúng một phương thức Service. Service kiểm tra quyền theo nhóm, áp dụng quy định nghiệp vụ, mở transaction khi cần và gọi một hoặc nhiều Repository. Repository chạy câu lệnh SQL có tham số và trả về đối tượng Entity. Kết quả đi ngược lên, Controller đổi Entity sang JSON. Lỗi ở bất kỳ tầng nào được ném dưới dạng lớp con của `AppError`, mỗi lớp gắn sẵn mã HTTP và mã lỗi, và `errorHandler` cuối chuỗi middleware đổi chúng sang dạng lỗi thống nhất. Lỗi ngoài dự kiến trả `500 INTERNAL_ERROR` và không lộ chi tiết kỹ thuật.

Domain/Entity không phụ thuộc tầng nào. Giờ hiện tại luôn được truyền vào qua tham số `now` thay vì đọc đồng hồ hệ thống, ví dụ `StudySlot.markStudied(now)`, nên các quy tắc phụ thuộc thời gian kiểm thử được mà không cần giả lập đồng hồ.

#### 3.2.3 Các mẫu thiết kế áp dụng

Bảng 3.2 liệt kê các mẫu thiết kế (Design Pattern) nhóm dùng, kèm vị trí trong mã nguồn trên nhánh `main`.

**Bảng 3.2: Các mẫu thiết kế áp dụng trong StudySync**

| **Mẫu thiết kế** | **Áp dụng ở đâu** | **Tác dụng** |
| --- | --- | --- |
| Repository | Mỗi bảng một lớp `...Repository` kế thừa `BaseRepository`, ví dụ `GroupRepository`, `StudySlotRepository`, `ReminderRepository`. Mọi phương thức nhận tham số cuối `db: Queryable` | Service không viết SQL. Nhiều Repository của nhiều module ghi chung một transaction khi Service truyền cùng một client |
| Đảo ngược phụ thuộc (Dependency Inversion) và tiêm phụ thuộc (Dependency Injection) | Module TV4 khai báo cổng `MembershipPort`, `GroupGateway`, `BusyIntervalGateway` trong `meetings/ports.ts`. `meetings.module.ts` lắp lớp thật của TV1 (`MembershipService`, `GroupRepository`) vào các cổng này. `SchedulerService` nhận Repository và Engine qua hàm khởi tạo | TV4 chỉ phụ thuộc giao diện, không phụ thuộc cách TV1, TV2 cài đặt. Khi test, các phụ thuộc được thay bằng đối tượng giả |
| Adapter | `PgBusyIntervalGateway` (`meetings/adapters.ts`) hiện thực `BusyIntervalGateway` bằng truy vấn chỉ chọn `user_id`, `starts_at`, `ends_at` | Đổi nguồn khoảng bận mà không sửa `MeetingSlotService` |
| Bộ đọc tệp tách riêng (theo hướng Strategy) | `IcsParser` và `CsvParser` trong `events/parsers/` có cùng phương thức `parse()` trả cùng kiểu `ParseResult`. Endpoint `/import/ics` hay `/import/csv` quyết định dùng bộ nào, phần còn lại của `CalendarImportService` (kiểm tra 5 MB theo BR-05, dừng cả tệp khi có lỗi theo BR-06, kiểm tra trùng theo BR-01) dùng chung | Phần đọc định dạng tệp tách khỏi phần ghi CSDL. Thêm định dạng mới chỉ cần thêm một bộ đọc trả `ParseResult`. Sơ đồ lớp mục 4.7 bản chi tiết gom hai lớp dưới giao diện `CalendarFileParser`, mã hiện tại chưa khai báo giao diện này |
| Lõi tính toán thuần (Functional Core) | `SchedulerEngine`, `findCommonFreeSlots` trong `meeting-slot.finder.ts`, các hàm của `utils/interval.ts` | Cùng đầu vào luôn cho cùng đầu ra, kiểm thử bằng unit test mà không cần CSDL (mục 3.2.4) |
| Tác vụ nền quét định kỳ (Polling Worker) | `ReminderJob` gọi `ReminderService.dispatchDue(now)` mỗi `REMINDER_POLL_SECONDS` giây | Nhắc việc chạy độc lập với yêu cầu HTTP (mục 3.2.5) |
| Transaction và khóa dòng | Hàm `withTransaction(work)` trong `config/db.ts`. Khóa bằng `SELECT ... FOR UPDATE` ở `GroupRepository.lockForUpdate`, `StudySlotRepository`, `ScheduleProposalRepository`, `MeetingInvitationRepository` | Các thao tác đồng thời trên cùng nhóm, cùng đề xuất xếp hàng nhau, tránh ghi đè lẫn nhau |
| Lớp cơ sở và cây lỗi | `BaseEntity`, `BaseRepository`, `BaseController`, lớp trừu tượng `AppError` và các lớp con như `ValidationError` | Gom phần lặp lại vào một chỗ, mọi module trả lỗi cùng một dạng |

#### 3.2.4 Lõi tính toán thuần và thư viện khoảng thời gian

TV3 (xếp lịch) và TV4 (tìm giờ chung) cùng cần gộp lịch bận, lấy giờ rảnh và tìm giờ rảnh chung. Nhóm gom các phép tính này vào thư viện `backend/src/utils/interval.ts` để hai module cho kết quả nhất quán. Thư viện có hai kiểu dữ liệu: `TimeInterval` (hai trường `Date`, dùng bên trong Backend) và `TimeSlot` (hai chuỗi ISO 8601 hậu tố Z, dùng ở ranh giới API). Mọi khoảng hiểu theo dạng nửa mở [bắt đầu, kết thúc), nên hai khoảng nối tiếp như 09:00 đến 10:00 và 10:00 đến 11:00 không tính là trùng, khớp BR-01. Thư viện chỉ biết thời điểm, không biết tên sự kiện, nên dữ liệu đi qua nó không thể lộ nội dung lịch (BR-02).

Hai thuật toán lõi dựng trên thư viện này đều là hàm thuần, Service nạp dữ liệu và truyền giờ hiện tại vào:

- Xếp lịch học (TV3). `SchedulerEngine` xếp các việc theo độ ưu tiên giảm dần, rồi hạn chót, độ khó. Trước khi giao một vị trí cho việc đang xét, Engine dùng điều kiện của giải thuật hạn chót gần nhất trước (Earliest Deadline First, EDF) làm phép kiểm tra: với mỗi hạn chót T, số phút còn xếp được trước T phải không nhỏ hơn tổng thời lượng còn thiếu của các việc có hạn đến T. Nhờ vậy việc ưu tiên cao được chọn chỗ trước nhưng không lấy mất chỗ của việc có hạn gấp hơn. Mỗi ngày xếp tối đa 4 giờ, trong khung 07:00 đến 22:00 giờ Việt Nam. Không đủ chỗ thì xếp phần có thể và báo lý do. Đề xuất chỉ thành khung giờ học sau khi Sinh viên xác nhận (BR-03).
- Tìm giờ họp chung (TV4). Với từng thành viên, bộ tìm giờ gộp khoảng bận (`mergeIntervals`), lấy phần bù trong khung 07:00 đến 22:00 (`subtractIntervals`), rồi giao giờ rảnh của cả nhóm (`intersectIntervalLists`). Các khung ứng viên bắt đầu trên lưới 30 phút, được chấm điểm theo giờ hành chính (trọng số 0,6) và khoảng đệm với buổi bận liền kề (trọng số 0,4). Nếu không có khung nào cả nhóm cùng rảnh, kết quả là tối đa 10 khung có nhiều người rảnh nhất.

Chi tiết hai thuật toán, mã giả và trường hợp biên nằm ở `docs/scheduler-algorithm.md` và `docs/meeting-slot-algorithm.md`.

#### 3.2.5 Tác vụ nền nhắc việc và xử lý đồng thời

`ReminderJob` được khởi động cùng máy chủ trong `server.ts` và dừng khi máy chủ nhận tín hiệu tắt. Mỗi `REMINDER_POLL_SECONDS` giây (mặc định 60), nó gọi `ReminderService.dispatchDue(now)`. Nếu lượt trước chưa xong thì lượt mới bị bỏ qua, và lỗi trong một lượt không làm dừng bộ hẹn giờ. Trong một transaction, `ReminderRepository.lockDueBatch` chọn các mốc nhắc chưa gửi, đã đến giờ và thuộc việc chưa hoàn thành, chưa quá hạn, với mệnh đề `FOR UPDATE OF r SKIP LOCKED`. Dòng đang bị một tiến trình khác giữ thì được bỏ qua thay vì chờ, nên khi chạy nhiều bản Backend cùng lúc, một mốc nhắc không bị gửi hai lần.

Các thao tác dễ xung đột khác đều khóa dòng trong transaction do Service mở. Ví dụ `MeetingProposalService` khóa dòng nhóm khi tạo đề xuất họp để các lần gửi đồng thời xếp hàng và đồng bộ với thao tác rời nhóm, còn phản hồi lời mời họp khóa dòng lời mời trước khi đổi trạng thái.

#### 3.2.6 Bảo mật và quyền riêng tư

Quy định BR-02 (thành viên nhóm, kể cả Trưởng nhóm, chỉ thấy trạng thái bận hoặc rảnh của nhau) được chặn ở tầng API và các tầng bên dưới, không dựa vào việc ẩn trên giao diện. Bảng 3.3 tóm tắt các lớp bảo vệ, mỗi lớp vẫn đúng khi lớp khác bị sửa nhầm.

**Bảng 3.3: Các lớp bảo vệ quyền riêng tư lịch cá nhân (BR-02)**

| **Lớp** | **Cách làm** |
| --- | --- |
| Truy vấn | Khi tìm giờ họp chung, Repository chỉ chọn `user_id`, `starts_at`, `ends_at` của `fixed_events`. Không đọc tên, loại, địa điểm, ghi chú. Bảng `tasks`, `study_slots`, `reminders` của người khác không được trả cho nhóm |
| Thuật toán | Thư viện khoảng thời gian chỉ nhận cặp thời điểm, không có kiểu nào chứa nội dung sự kiện |
| Phản hồi | Khung giờ trả về chỉ gồm thời điểm, số người rảnh và tên hiển thị của người bận, không kèm lý do bận. `email` và `password_hash` không bao giờ trả cho người khác |
| Quyền | API dữ liệu cá nhân lọc theo `userId` lấy từ JWT, không nhận `userId` từ yêu cầu. Tìm giờ họp chỉ cho Trưởng nhóm hoặc người được ủy quyền tổ chức họp trong nhóm của họ, ngoài ra trả `403 FORBIDDEN` |

Về xác thực, mật khẩu được băm bằng bcrypt với cost 10, giới hạn 72 byte UTF-8. Đăng nhập luôn chạy phép so khớp bcrypt kể cả khi email không tồn tại và trả cùng một thông báo 401, để không lộ email nào đã đăng ký. Token là JWT ký HS256 bằng khóa trong biến môi trường `JWT_SECRET`, hiệu lực 7 ngày. Middleware chỉ chấp nhận thuật toán HS256, mọi trường hợp token thiếu, sai hoặc hết hạn đều trả `401 UNAUTHORIZED`. Vai trò lưu theo từng nhóm nên không đưa vào JWT, Service tra CSDL ở mỗi yêu cầu theo thứ tự 401, 404, 403. Liên kết mời dùng token ngẫu nhiên 32 byte, hiệu lực 7 ngày, tạo lại thì liên kết cũ vô hiệu ngay. Khi chạy ở chế độ production, Backend từ chối khởi động nếu `JWT_SECRET` ngắn hơn 32 ký tự hoặc `CORS_ORIGIN` để trống hay đặt là `*`.

#### 3.2.7 Kiến trúc triển khai và phương án dự phòng

Hình 3.4 trình bày phương án triển khai theo thiết kế, dùng các gói miễn phí. Frontend là tệp tĩnh đặt trên Vercel, Backend chạy trên Render, CSDL dùng Supabase PostgreSQL ở khu vực Singapore. Backend kết nối CSDL qua Transaction Pooler (cổng 6543) cho các truy vấn của ứng dụng và qua Session Pooler (cổng 5432) cho migration, vì lệnh thay đổi lược đồ không chạy được qua Transaction Pooler. Mọi kết nối tới CSDL đám mây đều bắt buộc SSL.

<p align="center"><img src="./images/hinh-3.4.png" alt="Kiến trúc triển khai và phương án dự phòng của StudySync" width="820"></p>

<p align="center"><em>Hình 3.4: Kiến trúc triển khai và phương án dự phòng</em></p>

Mỗi thành phần có một nơi dự phòng, chỉ bật khi dịch vụ chính gặp sự cố để không tốn hạn mức miễn phí: Frontend chuyển sang Cloudflare Pages (tệp `frontend/public/_redirects` đã có sẵn), Backend chuyển sang Railway, CSDL khôi phục sang Neon PostgreSQL từ bản `pg_dump` gần nhất. Trước mỗi buổi nghiệm thu, nhóm sao lưu CSDL bằng `pg_dump`. Khi demo tại lớp, máy thuyết trình chạy sẵn Frontend và Backend ở `localhost`, mất mạng thì chuyển sang PostgreSQL cục bộ đã nạp dữ liệu mẫu. Workflow keepalive của GitHub Actions chạy theo lịch và gửi một truy vấn nhẹ để Supabase không tự tạm dừng sau 7 ngày không hoạt động. Biến môi trường và cách quản lý khóa bí mật trình bày chi tiết ở mục 7 và 8 của `docs/m3/0-M3-StudySync.md`.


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
