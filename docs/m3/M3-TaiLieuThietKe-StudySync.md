**TRƯỜNG ĐẠI HỌC KHOA HỌC TỰ NHIÊN, ĐHQG-HCM**  
**KHOA CÔNG NGHỆ THÔNG TIN, BỘ MÔN CÔNG NGHỆ PHẦN MỀM**  
**MÔN HỌC: NHẬP MÔN CÔNG NGHỆ PHẦN MỀM**  

---

# TÀI LIỆU THIẾT KẾ

**Đồ án:** StudySync: Ứng dụng hỗ trợ quản lý lịch học và tối ưu thời gian cho sinh viên  
**Nhóm thực hiện:** Nhóm 04  
**Mã số sinh viên:** 24120143, 24120195, 24120226, 24120319, 24120404  

---

## Mục lục

- [Giới thiệu tài liệu thiết kế](#giới-thiệu-tài-liệu-thiết-kế)
- [1. Bảng đánh giá thành viên](#1-bảng-đánh-giá-thành-viên)
- [2. Mô hình quan niệm](#2-mô-hình-quan-niệm)
  - [2.1 Sơ đồ mô hình quan niệm (EER)](#21-sơ-đồ-mô-hình-quan-niệm-eer)
  - [2.2 Diễn giải 14 thực thể ngữ nghĩa và thuộc tính cốt lõi](#22-diễn-giải-14-thực-thể-ngữ-nghĩa-và-thuộc-tính-cốt-lõi)
  - [2.3 Diễn giải các mối quan hệ và đặc trưng ngữ nghĩa EER](#23-diễn-giải-các-mối-quan-hệ-và-đặc-trưng-ngữ-nghĩa-eer)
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

## Giới thiệu tài liệu thiết kế

Tài liệu thiết kế trình bày phương án kiến trúc, dữ liệu và giao diện của hệ thống StudySync cho giai đoạn lập trình và kiểm thử, gồm năm phần chính (đánh giá thành viên, mô hình quan niệm, kiến trúc, dữ liệu, giao diện) cùng phụ lục kỹ thuật về giao diện lập trình ứng dụng (Application Programming Interface, API), sơ đồ lớp và tuần tự, ma trận truy vết và kế hoạch kiểm thử. Các ký hiệu quy ước dùng trong tài liệu gồm: `US-xx` là User Story (câu chuyện người dùng), `BR-xx` là Quy định nghiệp vụ (Business Rule), `U001` đến `U046` là mã Use Case kế thừa từ Báo cáo Phân tích yêu cầu, và `TV1` đến `TV5` là ký hiệu năm phân hệ chức năng chính của StudySync.

## 1. Bảng đánh giá thành viên

Bảng 1.1 tổng hợp mức độ đóng góp của các thành viên Nhóm 04 trong giai đoạn thiết kế.

**Bảng 1.1: Đánh giá mức độ đóng góp của các thành viên Nhóm 04**

| **MSSV** | **Họ Tên** | **% đóng góp (tối đa 100%)** | **Chữ ký** |
| --- | --- | --- | --- |
| 24120195 | Nguyễn Đình Trung Kiên | 100% | <img src="./images/signatures/kien.jpg" alt="Chữ ký Nguyễn Đình Trung Kiên" width="130"> |
| 24120404 | Trịnh Nguyễn Huỳnh Nhi | 100% | <img src="./images/signatures/nhi.png" alt="Chữ ký Trịnh Nguyễn Huỳnh Nhi" width="130"> |
| 24120226 | Lê Huỳnh Anh Thư | 100% | <img src="./images/signatures/thu.jpg" alt="Chữ ký Lê Huỳnh Anh Thư" width="130"> |
| 24120143 | Đỗ Quỳnh Anh Thư | 100% | <img src="./images/signatures/thu.png" alt="Chữ ký Đỗ Quỳnh Anh Thư" width="130"> |
| 24120319 | Đào Ngọc Hưng | 100% | <img src="./images/signatures/hung.PNG" alt="Chữ ký Đào Ngọc Hưng" width="130"> |

## 2. Mô hình quan niệm

Mô hình quan niệm biểu diễn miền dữ liệu nghiệp vụ của hệ thống StudySync bằng Mô hình Thực thể - Quan hệ mở rộng (Enhanced Entity-Relationship, EER) ở mức ngữ nghĩa, chưa gắn với hệ quản trị cơ sở dữ liệu (CSDL) hay chi tiết cài đặt vật lý. Từ các yêu cầu chức năng và quy định nghiệp vụ đã chốt ở Báo cáo Phân tích yêu cầu, nhóm xác định 14 thực thể ngữ nghĩa và 24 mối quan hệ chia theo 5 phân hệ (Module TV1 đến TV5). Các thực thể này tương ứng với 14 bảng dữ liệu chính ở mục 4.2 (nơi tầng CSDL vật lý bổ sung bảng thứ 15 `notifications` phục vụ chuông thông báo trong ứng dụng cho việc cần làm, sự kiện cố định và buổi họp nhóm theo `US-28`, `U035`) cùng các lớp thực thể miền minh họa ở Phụ lục B.

### 2.1 Sơ đồ mô hình quan niệm (EER)

Hình 2.1 thể hiện sơ đồ EER gồm 14 thực thể của hệ thống StudySync với thuộc tính định danh, các thuộc tính chính và bản số quan hệ theo ký pháp Crow's Foot; bảng mở rộng `notifications` ở tầng thiết kế dữ liệu vật lý (mục 4) chỉ lưu thông báo tổng hợp cho tính năng nhắc việc nên không làm thay đổi 14 thực thể của mô hình quan niệm. Hai quan hệ nhiều-nhiều có mang thuộc tính nghiệp vụ riêng được biểu diễn bằng thực thể kết hợp viền đôi là Thành viên nhóm và Lời mời.

<p align="center">
  <img src="./images/hinh-2.1-mo-hinh-quan-niem.png" alt="Sơ đồ mô hình quan niệm EER của hệ thống StudySync" width="100%">
</p>
<p align="center"><em>Hình 2.1: Sơ đồ mô hình quan niệm (EER) của hệ thống StudySync</em></p>

### 2.2 Diễn giải 14 thực thể ngữ nghĩa và thuộc tính cốt lõi

Bảng 2.1 tổng hợp 14 thực thể và ngữ nghĩa nghiệp vụ theo 5 phân hệ. Người dùng nhập và xem các mốc thời gian theo giờ Việt Nam (UTC+7), còn hệ thống chuẩn hóa về giờ phối hợp quốc tế (UTC) để các phép tính khoảng thời gian dùng chung một hệ quy chiếu (BR-07). Trước khi kiểm tra độ dài, máy chủ đều chuẩn hóa Unicode và cắt khoảng trắng hai đầu với tên người dùng, nhóm, sự kiện, việc cần làm, buổi họp và thẻ Kanban (BR-08).

**Bảng 2.1: Danh mục 14 thực thể ngữ nghĩa và thuộc tính cốt lõi của StudySync**

| **STT** | **Phân hệ** | **Thực thể (tên lớp miền)** | **Thuộc tính định danh và thuộc tính chính** | **Ngữ nghĩa nghiệp vụ và quy định liên quan** |
| :---: | :---: | :--- | :--- | :--- |
| 1 | TV1 | **Người dùng** (`User`) | **Mã người dùng** (định danh); Địa chỉ email (duy nhất); Mật khẩu bảo mật (dạng băm); Tên hiển thị (1 đến 100 ký tự); Thời điểm tạo tài khoản. | Tài khoản cá nhân của một Sinh viên dùng ứng dụng để quản lý lịch học và tham gia các nhóm đồ án (U001, U002, U006). Email và mật khẩu là dữ liệu riêng tư, không trả cho thành viên khác trong nhóm (BR-02). |
| 2 | TV1 | **Nhóm** (`Group`) | **Mã nhóm** (định danh); Tên nhóm (1 đến 100 ký tự); Thời điểm tạo nhóm. | Không gian làm việc chung của một nhóm đồ án, dùng để tìm giờ họp chung và theo dõi thẻ Kanban (U003, U007). Nhiều nhóm được phép trùng tên. Khi thành viên cuối cùng rời nhóm, nhóm bị giải tán cùng toàn bộ dữ liệu chỉ thuộc về nhóm, còn dữ liệu cá nhân của Sinh viên giữ nguyên. |
| 3 | TV1 | **Thành viên nhóm** (`GroupMember`, thực thể kết hợp) | **Mã thành viên nhóm** (định danh); Cặp duy nhất (Nhóm, Người dùng); Vai trò trong nhóm (Trưởng nhóm, Thành viên nhóm); Quyền tổ chức họp (ủy quyền); Thời điểm tham gia nhóm. | Biểu diễn quan hệ nhiều-nhiều giữa Người dùng và Nhóm kèm thông tin phân quyền theo từng nhóm (U003, U005, U007, U036). Mỗi nhóm luôn có đúng một Trưởng nhóm tại mọi thời điểm. Trưởng nhóm mặc nhiên có quyền tổ chức họp và có thể bật hoặc tắt quyền này cho Thành viên nhóm khác; quyền ủy quyền tự mất khi thành viên rời nhóm. |
| 4 | TV1 | **Liên kết mời** (`InvitationLink`) | **Mã liên kết mời** (định danh); Mã mời ngẫu nhiên (duy nhất); Thời điểm hết hạn (7 ngày); Thời điểm tạo bản ghi; Thời điểm cập nhật (làm mới mã mời). | Đường dẫn do Trưởng nhóm tạo để Sinh viên tham gia nhóm mà không phải thêm thủ công (U004, U005). Tại một thời điểm, mỗi Nhóm chỉ duy trì tối đa một Liên kết mời còn hiệu lực; khi Trưởng nhóm tạo lại liên kết, mã mời cũ lập tức mất hiệu lực. |
| 5 | TV2 | **Sự kiện cố định** (`FixedEvent`) | **Mã sự kiện cố định** (định danh); Tiêu đề (1 đến 200 ký tự); Loại sự kiện (Buổi học, Lịch thi, Ca làm thêm, Khác); Thời điểm bắt đầu; Thời điểm kết thúc (sau bắt đầu); Địa điểm (tùy chọn); Ghi chú (tùy chọn); Nguồn nhập (Thủ công, .ics, .csv). | Khoảng thời gian bận không dời được của Sinh viên, hiểu theo khoảng nửa mở từ bắt đầu đến trước kết thúc nên hai khoảng nối tiếp không tính là trùng (BR-01, U011). Sinh viên tự nhập hai sự kiện chồng nhau vẫn được lưu kèm cảnh báo. Khi tìm giờ họp nhóm, chỉ khoảng thời gian bắt đầu và kết thúc được dùng để xác định trạng thái bận hoặc rảnh; tiêu đề, loại, địa điểm và ghi chú giữ riêng tư (BR-02). |
| 6 | TV2 | **Việc cần làm** (`Task`) | **Mã việc cần làm** (định danh); Tên việc (1 đến 200 ký tự); Hạn chót (ngày và giờ); Độ ưu tiên (Thấp, Trung bình, Cao); Độ khó (Dễ, Trung bình, Khó); Thời lượng ước tính (phút, mặc định 60 phút); Trạng thái hoàn thành. | Công việc học tập cá nhân cần hoàn thành trước hạn chót, làm đầu vào cho phân hệ xếp lịch tự động (TV3) và nhắc việc (TV4) theo U012. So với Báo cáo Phân tích yêu cầu (nhập thời lượng theo giờ với bước nhảy 0,5 giờ), sang bước thiết kế chi tiết hệ thống chuẩn hóa đơn vị sang phút (`duration_minutes > 0`, mặc định 60 phút, lưới xếp lịch 15 phút) để chia khung giờ học sát với thời lượng thực tế hơn. Hạn chót đã qua vẫn được lưu kèm cảnh báo nhưng không đưa vào xếp lịch (BR-04). Việc cần làm là dữ liệu cá nhân, không chia sẻ cho nhóm và không tính là bận khi tìm giờ họp (BR-02). |
| 7 | TV2 | **Quy tắc lặp sự kiện** (`RecurringRule`) | **Mã quy tắc lặp** (định danh); Chu kỳ lặp (Hàng ngày, Hàng tuần, Hàng tháng); Bước lặp (tối thiểu 1); Danh sách thứ trong tuần (tùy chọn); Thời điểm kết thúc lặp (tùy chọn); Số lần lặp tối đa (tùy chọn). | Mô tả quy luật lặp định kỳ để sinh chuỗi sự kiện cố định theo lịch học. Trong luồng nạp tệp `.ics`, quy tắc lặp được bung phẳng trực tiếp thành từng Sự kiện cố định độc lập với giới hạn tối đa 150 buổi trong 24 tuần; thực thể Quy tắc lặp phục vụ quản lý sự kiện lặp tạo thủ công hoặc mở rộng thao tác sửa, xóa theo chuỗi. |
| 8 | TV2 | **Lịch sử tệp nạp** (`ImportedFile`) | **Mã tệp nạp** (định danh); Tên tệp gốc; Định dạng tệp (.ics, .csv); Dung lượng tệp (tối đa 5 MB); Tổng số sự kiện đã nạp; Trạng thái xử lý (Thành công, Thất bại); Thời điểm nạp. | Ghi nhận nhật ký và siêu dữ liệu các lượt nạp thời khóa biểu từ tệp (U014, U015). Tệp vượt 5 MB bị từ chối (BR-05); tệp sai định dạng hoặc có dòng lỗi bị từ chối toàn bộ, không lưu dữ liệu lỗi (BR-06). Với cơ chế nạp đồng bộ một bước, chỉ các lượt nạp hợp lệ hoàn toàn mới được ghi nhận với trạng thái Thành công; giá trị Thất bại dự phòng cho cơ chế xử lý nền. |
| 9 | TV3 | **Lượt đề xuất xếp lịch** (`ScheduleProposal`) | **Mã lượt đề xuất** (định danh); Loại đề xuất (Xếp lịch tự động, Khung giờ bù, Tái xếp lịch); Trạng thái duyệt (Đang chờ, Đã chấp nhận, Đã từ chối, Lỗi thời); Thời điểm tạo lượt đề xuất. | Ghi nhận một lần hệ thống tính và gửi phương án xếp lịch chờ Sinh viên duyệt (U021, U022, U023), tuân theo quy định BR-03 rằng lịch tuần giữ nguyên cho tới khi Sinh viên xác nhận. Trạng thái Lỗi thời phát sinh khi lịch đã đổi, có khung đã qua giờ bắt đầu hoặc lượt chờ hiện tại bị một lượt đề xuất mới thay thế. Mỗi Sinh viên chỉ có tối đa một lượt ở trạng thái Đang chờ tại cùng thời điểm; riêng loại Khung giờ bù luôn gắn với đúng một Khung giờ học bị bỏ lỡ. |
| 10 | TV3 | **Khung giờ học đề xuất** (`StudySlot`) | **Mã khung giờ học** (định danh); Thời điểm bắt đầu; Thời điểm kết thúc (sau bắt đầu, tối đa 2 giờ); Trạng thái khung (Đề xuất đang chờ, Đã xếp, Đã học, Bỏ lỡ); Trạng thái dẫn xuất Cần xếp lại (tính khi đọc). | Khoảng thời gian tự học phân bổ cho một Việc cần làm trong khung 07:00 đến 22:00, không đè lên sự kiện cố định (BR-01, U021 đến U024). Nhãn Cần xếp lại không lưu cố định mà tính động khi khung Đã xếp giao sự kiện cố định hoặc kết thúc sau hạn chót. Khung Đã học và Bỏ lỡ vẫn được giữ lại khi Việc cần làm gốc bị xóa để giữ nguyên số liệu thống kê giờ học tuần (US-33). |
| 11 | TV4 | **Đề xuất buổi họp** (`MeetingProposal`) | **Mã đề xuất buổi họp** (định danh); Tên buổi họp (1 đến 200 ký tự); Thời điểm bắt đầu; Thời điểm kết thúc (sau bắt đầu); Trạng thái buổi họp (Đang mở, Đã xác nhận, Đã hủy); Địa điểm (tùy chọn); Ghi chú (tùy chọn). | Phương án khung giờ họp do Người tổ chức họp chọn và gửi cho cả nhóm sau khi tìm giờ rảnh chung (U031, U032). Chỉ lưu thông tin chung của buổi họp, không chứa tên hay nội dung sự kiện cá nhân của thành viên (BR-02). Khi hủy, bản ghi chuyển trạng thái Đã hủy thay vì xóa để giữ lịch sử. |
| 12 | TV4 | **Lời mời** (`MeetingInvitation`, thực thể kết hợp) | **Mã lời mời** (định danh); Cặp duy nhất (Đề xuất buổi họp, Người dùng); Trạng thái phản hồi (Chờ phản hồi, Đã xác nhận, Đã từ chối, Đã thay thế); Thời điểm phản hồi (tùy chọn). | Biểu diễn quan hệ nhiều-nhiều giữa Đề xuất buổi họp và các Thành viên nhóm được mời (U032, U033, U034). Người tổ chức họp mặc nhiên được tính Đã xác nhận nên không phát sinh lời mời riêng. Khi có đề xuất họp mới trong cùng nhóm, các lời mời đang Chờ phản hồi của đề xuất cũ chuyển sang Đã thay thế. |
| 13 | TV4 | **Nhắc việc** (`Reminder`) | **Mã nhắc việc** (định danh); Thời điểm nhắc (24 giờ và 1 giờ trước hạn chót); Trạng thái đã gửi (Chưa gửi, Đã gửi). | Mốc thông báo trong ứng dụng tự động nhắc Sinh viên khi một Việc cần làm cá nhân chưa hoàn thành sắp đến hạn chót (U035, BR-04). Mỗi mốc của một hạn chót chỉ gửi tối đa một lần, tự hủy khi việc bị xóa hoặc hoàn thành, và không áp dụng cho Thẻ Kanban của nhóm. |
| 14 | TV5 | **Thẻ Kanban** (`KanbanCard`) | **Mã thẻ Kanban** (định danh); Tên thẻ (1 đến 200 ký tự); Cột trạng thái (Cần làm, Đang làm, Đã xong); Hạn chót (ngày và giờ); Thời điểm tạo thẻ. | Công việc chung nằm trên bảng Kanban ba cột cố định của một Nhóm (U041 đến U044, U046). Thẻ không có thời lượng ước tính (BR-04) và không lưu thứ tự kéo thả thủ công, mà sắp xếp theo hạn chót tăng dần rồi đến thời điểm tạo. Chức năng thống kê giờ học tuần (U045) tổng hợp từ `Khung giờ học đề xuất` (giờ dự kiến và giờ đã học), `Việc cần làm` (tên việc dùng làm đề tài phân bổ) và `Thẻ Kanban` (tiến độ thẻ đến hạn trong tuần theo cá nhân và nhóm) nên không phát sinh thực thể riêng. |

### 2.3 Diễn giải các mối quan hệ và đặc trưng ngữ nghĩa EER

Bảng 2.2 liệt kê 24 mối quan hệ trong Hình 2.1 cùng loại quan hệ, bản số ở hai đầu và ý nghĩa nghiệp vụ.

**Bảng 2.2: Danh mục 24 mối quan hệ trong mô hình quan niệm StudySync**

| **STT** | **Thực thể nguồn** | **Thực thể đích** | **Tên quan hệ** | **Loại** | **Bản số (Nguồn : Đích)** | **Ý nghĩa nghiệp vụ** |
| :---: | :--- | :--- | :--- | :---: | :---: | :--- |
| 1 | Người dùng | Thành viên nhóm | tham gia | 1-N | 1 : 0..N | Một Sinh viên có thể không thuộc nhóm nào hoặc tham gia nhiều nhóm đồ án khác nhau. |
| 2 | Nhóm | Thành viên nhóm | có thành viên | 1-N | 1 : 1..N | Một Nhóm đang tồn tại có ít nhất một thành viên (Trưởng nhóm). Kết hợp với quan hệ 1 tạo thành quan hệ N-N giữa Người dùng và Nhóm. |
| 3 | Nhóm | Liên kết mời | duy trì tối đa 1 | 1-1 | 1 : 0..1 | Mỗi Nhóm có thể chưa tạo hoặc chỉ có tối đa một Liên kết mời hiện hành tại một thời điểm (U004). |
| 4 | Người dùng | Sự kiện cố định | sở hữu | 1-N | 1 : 0..N | Một Sinh viên quản lý danh sách các Sự kiện cố định riêng trên lịch cá nhân. |
| 5 | Quy tắc lặp sự kiện | Sự kiện cố định | sinh chuỗi lặp | 1-N | 0..1 : 0..N | Một Quy tắc lặp có thể sinh nhiều Sự kiện cố định; sự kiện tạo đơn lẻ không gắn quy tắc lặp. |
| 6 | Lịch sử tệp nạp | Sự kiện cố định | nạp từ tệp | 1-N | 0..1 : 0..N | Một lượt nạp tệp hợp lệ tạo ra nhiều Sự kiện cố định; sự kiện nhập thủ công không gắn tệp nạp. |
| 7 | Người dùng | Quy tắc lặp sự kiện | thiết lập | 1-N | 1 : 0..N | Một Sinh viên có thể thiết lập nhiều Quy tắc lặp cho các lịch học cố định của mình. |
| 8 | Người dùng | Lịch sử tệp nạp | tải lên | 1-N | 1 : 0..N | Một Sinh viên có thể nạp nhiều lượt tệp `.ics` hoặc `.csv`. |
| 9 | Người dùng | Việc cần làm | sở hữu | 1-N | 1 : 0..N | Một Sinh viên sở hữu danh sách các Việc cần làm cá nhân có hạn chót. |
| 10 | Người dùng | Lượt đề xuất xếp lịch | nhận đề xuất | 1-N | 1 : 0..N | Một Sinh viên có lịch sử nhiều Lượt đề xuất xếp lịch (tối đa một lượt đang chờ duyệt tại một thời điểm). |
| 11 | Người dùng | Khung giờ học đề xuất | sở hữu | 1-N | 1 : 0..N | Một Sinh viên sở hữu toàn bộ các Khung giờ học đề xuất trên lịch cá nhân của mình. |
| 12 | Việc cần làm | Khung giờ học đề xuất | phân bổ vào | 1-N | 0..1 : 0..N | Một Việc cần làm được chia thành một hoặc nhiều khung học (mỗi khung tối đa 2 giờ). Đầu nguồn là 0..1 vì khung Đã học và Bỏ lỡ vẫn được giữ lại để thống kê sau khi việc gốc bị xóa. |
| 13 | Lượt đề xuất xếp lịch | Khung giờ học đề xuất | đề xuất khung | 1-N | 0..1 : 0..N | Một Lượt đề xuất tạo ra nhiều khung học ở trạng thái Đề xuất đang chờ; khi lượt đề xuất được dọn dẹp, các khung đã chấp nhận vẫn tồn tại độc lập. |
| 14 | Khung giờ học đề xuất | Lượt đề xuất xếp lịch | phát sinh bù (khung bỏ lỡ) | 1-N | 0..1 : 0..N | Một Khung giờ học ở trạng thái Bỏ lỡ có thể phát sinh một hoặc nhiều Lượt đề xuất loại Khung giờ bù nếu các lượt trước bị từ chối hoặc trở nên lỗi thời (U022). |
| 15 | Khung giờ học đề xuất | Khung giờ học đề xuất | thay thế khung cũ | 1-N (đệ quy) | 0..1 : 0..N | Trong lượt tái xếp lịch (U023), một khung mới đề xuất tham chiếu đến khung Đã xếp cũ sẽ bị dời khi Sinh viên xác nhận. |
| 16 | Nhóm | Đề xuất buổi họp | tổ chức | 1-N | 1 : 0..N | Một Nhóm có thể tổ chức nhiều Đề xuất buổi họp trong suốt đồ án. |
| 17 | Người dùng | Đề xuất buổi họp | chủ trì (tổ chức họp) | 1-N | 1 : 0..N | Một Người tổ chức họp (Trưởng nhóm hoặc Thành viên được ủy quyền) tạo và chủ trì nhiều Đề xuất buổi họp. |
| 18 | Đề xuất buổi họp | Lời mời | gửi lời mời | 1-N | 1 : 0..N | Nhóm cần có ít nhất 2 thành viên để tạo Đề xuất buổi họp; hệ thống chỉ gửi Lời mời tới các thành viên còn lại và mặc nhiên tính người chủ trì là đã xác nhận. |
| 19 | Người dùng | Lời mời | nhận và phản hồi | 1-N | 1 : 0..N | Một Thành viên nhóm nhận và phản hồi nhiều Lời mời họp. Kết hợp với quan hệ 18 tạo thành quan hệ N-N giữa Đề xuất buổi họp và Người dùng. |
| 20 | Việc cần làm | Nhắc việc | hẹn mốc nhắc | 1-N | 1 : 0..N | Một Việc cần làm chưa hoàn thành có tối đa hai mốc nhắc trước hạn chót (24 giờ và 1 giờ); việc quá hạn hoặc đã xong không tạo mốc mới. |
| 21 | Người dùng | Nhắc việc | nhận nhắc việc | 1-N | 1 : 0..N | Một Sinh viên nhận các thông báo nhắc việc của riêng mình (BR-02). |
| 22 | Nhóm | Thẻ Kanban | quản lý trên bảng | 1-N | 1 : 0..N | Mỗi Nhóm sở hữu một bảng Kanban gồm nhiều Thẻ công việc chung. |
| 23 | Người dùng | Thẻ Kanban | tạo thẻ | 1-N | 1 : 0..N | Mỗi Thẻ Kanban luôn ghi nhận một Người dùng đã tạo thẻ để kiểm tra quyền sửa và xóa (U046). |
| 24 | Người dùng | Thẻ Kanban | được giao phụ trách | 1-N | 0..1 : 0..N | Mỗi Thẻ Kanban được Trưởng nhóm giao cho tối đa một thành viên phụ trách, hoặc để trống khi chưa giao hay sau khi người phụ trách rời nhóm (U043). |

Khi đối chiếu mô hình EER của StudySync với Báo cáo Phân tích yêu cầu và thiết kế dữ liệu tại mục 4, có bốn điểm cần lưu ý về cách tổ chức thực thể và quan hệ:

1. Ở Báo cáo Phân tích yêu cầu, vai trò Sinh viên, Thành viên nhóm và Trưởng nhóm đi theo quan hệ bao hàm. Sang mô hình dữ liệu quan niệm, nhóm không tách Người dùng thành các lớp con tĩnh vì vai trò thay đổi theo từng Nhóm (một Sinh viên có thể là Trưởng nhóm ở nhóm A nhưng là Thành viên nhóm ở nhóm B). Thay vào đó, quan hệ N-N giữa Người dùng và Nhóm tách thành thực thể kết hợp Thành viên nhóm, mang thuộc tính Vai trò trong nhóm và Quyền tổ chức họp (U036). Tương tự, quan hệ N-N giữa Đề xuất buổi họp và Người dùng đi qua thực thể kết hợp Lời mời để lưu trạng thái và thời điểm phản hồi của từng người.
2. Giữa Lượt đề xuất xếp lịch và Khung giờ học đề xuất (TV3) tồn tại hai quan hệ ngược chiều theo hai ngữ cảnh khác nhau: một lượt đề xuất sinh ra các khung chờ duyệt (quan hệ 13), còn một khung ở trạng thái Bỏ lỡ lại là đầu vào để tạo các lượt đề xuất khung giờ bù (quan hệ 14). Khung giờ học đề xuất còn có quan hệ đệ quy tự tham chiếu (quan hệ 15) để ghi nhận khung mới sẽ thay thế cho khung Đã xếp nào khi Sinh viên xác nhận tái xếp lịch (U023).
3. Cùng một cặp thực thể có thể nối nhau qua hai quan hệ mang vai trò riêng biệt. Giữa Người dùng và Thẻ Kanban có quan hệ bắt buộc "tạo thẻ" (1 : 0..N) dùng kiểm tra quyền sửa, xóa (U046) và quan hệ tùy chọn "được giao phụ trách" (0..1 : 0..N) dùng phân công việc (U043). Tương tự, ở luồng họp nhóm (TV4), Người dùng tham gia với hai vai trò tách riêng là người chủ trì Đề xuất buổi họp (quan hệ 17) và thành viên nhận Lời mời họp (quan hệ 19).
4. Dữ liệu nhóm và dữ liệu cá nhân có vòng đời tách biệt. Các thực thể thuộc phạm vi nhóm (Thành viên nhóm, Liên kết mời, Đề xuất buổi họp, Lời mời, Thẻ Kanban) gắn với vòng đời của Nhóm và bị xóa theo khi thành viên cuối cùng rời nhóm. Còn các thực thể cá nhân (Sự kiện cố định, Việc cần làm, Quy tắc lặp sự kiện, Lịch sử tệp nạp, Lượt đề xuất xếp lịch, Khung giờ học đề xuất, Nhắc việc, cùng bảng mở rộng `notifications` ở tầng CSDL) không gắn khóa tới Nhóm nên vẫn giữ nguyên khi nhóm giải tán và được bảo vệ riêng tư theo BR-02. Các ràng buộc toàn vẹn và cơ chế thực thi tương ứng ở tầng CSDL nằm tại mục 4.1 và mục 4.2.

## 3. Thiết kế kiến trúc

### 3.1 Cây phân rã hệ thống

StudySync là ứng dụng web viết bằng TypeScript ở cả hai phía. Hình 3.1 phân rã hệ thống theo chiều dọc thành ba khối lớn: Frontend chạy trên trình duyệt, Backend cung cấp giao diện lập trình ứng dụng (Application Programming Interface, API) kiểu REST, và cơ sở dữ liệu (CSDL) PostgreSQL. Mỗi khối lại chia thành các thành phần con, đánh số theo nhánh để phần diễn giải từng nhánh dẫn chiếu.

<p align="center"><img src="./images/hinh-3.1.png" alt="Cây phân rã hệ thống StudySync" width="900"></p>

<p align="center"><em>Hình 3.1: Cây phân rã hệ thống StudySync</em></p>

**Nhánh 1. Frontend.** Ứng dụng một trang (Single Page Application, SPA) viết bằng React, đóng gói bằng Vite. Năm phân hệ từ 1.1 đến 1.5 ứng với năm module TV1 đến TV5, mỗi phân hệ là một hoặc vài trang trong `frontend/src/pages`. Các phân hệ không gọi nhau, chỉ dùng chung nhánh 1.6: bố cục trang và bộ chặn trang cần đăng nhập, ngữ cảnh đăng nhập giữ token, lớp gọi API gắn JSON Web Token (JWT) vào mỗi yêu cầu, hàm đổi giữa giờ Việt Nam và giờ phối hợp quốc tế (Coordinated Universal Time, UTC), và bộ thành phần giao diện (nút, thẻ, hộp thoại, ô nhập). Frontend kiểm tra sơ bộ dữ liệu nhập để báo lỗi sớm nhưng không đọc CSDL, không tự tính lịch và không quyết định quyền.

**Nhánh 2. Backend.** Máy chủ Node.js chạy Express, các endpoint nghiệp vụ nằm dưới tiền tố `/api` (ngoại lệ `GET /health` kiểm tra tình trạng máy chủ). Yêu cầu đi qua middleware chung (2.1) rồi tới module nghiệp vụ (2.3). Mỗi module chia theo bốn tầng (2.2): Route và Controller nhận yêu cầu, Service giữ quy tắc nghiệp vụ, Repository đọc ghi CSDL, Domain/Entity giữ dữ liệu của một dòng. Phần tính lịch tách khỏi Service thành các thành phần tính toán thuần (2.4): `SchedulerEngine` xếp khung giờ học cho TV3, bộ tìm giờ chung `meeting-slot.finder.ts` cho TV4, cả hai dựng trên thư viện khoảng thời gian `utils/interval.ts`. Tác vụ nền `ReminderJob` (2.5) chạy cùng tiến trình máy chủ, định kỳ gọi `NotificationService.dispatchDue(now)` để điều phối lần lượt việc quét mốc nhắc việc trên `reminders` và sinh thông báo vào `notifications`. Nhánh 2.6 gom phần hạ tầng mà mọi module dùng chung: đọc biến môi trường, pool kết nối và hàm `withTransaction` trong `config/`, các lớp cơ sở `BaseEntity`, `BaseRepository`, `BaseController`, cây lỗi `AppError` và giao diện `TimeRange` trong `shared/`.

**Nhánh 3. CSDL.** PostgreSQL với 15 bảng, chia theo module sở hữu (3.1 đến 3.5). Thời gian lưu kiểu `timestamptz` theo UTC (BR-07). CSDL giữ toàn vẹn và thực thi các ràng buộc duy nhất bằng khóa chính, khóa ngoại, NOT NULL, CHECK và chỉ mục duy nhất có điều kiện; tầng Service xử lý phân quyền, tính lịch và điều phối giao dịch. Mọi thay đổi lược đồ đi qua migration của node-pg-migrate lưu trong `backend/migrations` (3.6). Lược đồ chi tiết trình bày ở mục 4.

Ranh giới giữa các khối được giữ như sau:

- Frontend chỉ liên lạc với Backend qua HTTP và JSON. Backend là thành phần duy nhất kết nối tới CSDL.
- Trong Backend, lời gọi chỉ đi xuống tầng liền kề: Controller gọi Service, Service gọi Repository. Không có lời gọi ngược lên và Controller không gọi thẳng Repository.
- Thành phần tính toán thuần (2.4) chỉ được Service gọi. Chúng nhận dữ liệu đã nạp sẵn, không đọc CSDL và không tự lấy giờ hiện tại.
- Mỗi phân hệ tập trung phần lớn thao tác truy xuất dữ liệu vào lớp Repository thuộc phân hệ sở hữu bảng; khi cần ghép dữ liệu xuyên phân hệ, module khác gọi qua các cổng và phương thức đã khai báo trong bảng phụ thuộc chéo module của tài liệu kiến trúc chi tiết trong kho mã nguồn.

### 3.2 Các điểm đặc biệt trong kiến trúc

#### 3.2.1 Kiến trúc Client-Server ba tầng

Hệ thống theo mô hình Client-Server, chia thành ba tầng như Hình 3.2. Tầng trình bày là SPA trên trình duyệt của Sinh viên. Tầng ứng dụng là máy chủ Express, nơi duy nhất kiểm tra quyền, áp dụng các quy định nghiệp vụ BR-01 đến BR-08 và tính lịch. Tầng dữ liệu là PostgreSQL, lo lưu trữ và giữ toàn vẹn dữ liệu.

<p align="center"><img src="./images/hinh-3.2.png" alt="Kiến trúc Client-Server ba tầng của StudySync" width="820"></p>

<p align="center"><em>Hình 3.2: Kiến trúc Client-Server ba tầng của StudySync</em></p>

Hai tầng trên giao tiếp theo một bộ quy ước chung. Dữ liệu trao đổi là JSON mã hóa UTF-8, tên trường viết camelCase, định danh là chuỗi UUID. Phản hồi thành công bọc kết quả trong `data`, kèm `warnings` khi có cảnh báo (BR-01, BR-04), còn phản hồi lỗi có dạng `{ "error": { "code", "message", "details?" } }` (trường `details` và `totalErrors` là tùy chọn tùy loại lỗi). Sinh viên nhập và xem giờ Việt Nam, Frontend đổi sang UTC trước khi gửi, API chỉ nhận chuỗi ISO 8601 có hậu tố Z và từ chối chuỗi có offset như `+07:00` bằng mã `400 VALIDATION_ERROR`. Khi cần ranh giới theo ngày Việt Nam, như khung 07:00 đến 22:00 để xếp lịch và tìm giờ họp, Backend quy đổi theo múi giờ `Asia/Ho_Chi_Minh` trước khi tính.

Công nghệ của từng tầng tóm tắt ở Bảng 3.1.

**Bảng 3.1: Công nghệ của từng tầng**

| **Tầng** | **Công nghệ** | **Lý do chọn** |
| --- | --- | --- |
| Trình bày | React 19, React Router 7, Vite 8, Tailwind CSS 3, TypeScript | Chia giao diện thành component dùng lại giữa 5 module, chuyển trang không tải lại, cấu hình màu và cỡ chữ một lần để các module đồng nhất |
| Ứng dụng | Node.js 22.12 trở lên (CI chạy bản 24), Express 5, TypeScript chế độ strict, jsonwebtoken, bcryptjs, pg | Cùng ngôn ngữ với Frontend nên cả nhóm dùng chung công cụ. Chế độ strict bắt lỗi kiểu sớm, nhất là ở phần xử lý thời gian |
| Dữ liệu | PostgreSQL, node-pg-migrate | Dữ liệu có quan hệ rõ giữa người dùng, nhóm, sự kiện và việc. Có kiểu `timestamptz` để lưu UTC và ràng buộc CHECK. Migration viết bằng TypeScript, có lệnh lùi |
| Kiểm thử và tích hợp | Vitest, Supertest, ESLint, Prettier, GitHub Actions | Unit test cho phần tính toán thuần, test API qua Supertest, CI chạy lint, build và test cho mỗi Pull Request vào nhánh chính |

#### 3.2.2 Kiến trúc phân tầng ở Backend

Tầng ứng dụng được chia nhỏ thêm theo kiến trúc phân lớp (Layered Architecture) với bốn tầng, gần với cách tách lớp của Clean Architecture: tầng trong (Entity, Service, Engine) không biết gì về HTTP hay cách CSDL được truy vấn. Hình 3.3 cho thấy đường đi của một yêu cầu.

<p align="center"><img src="./images/hinh-3.3.png" alt="Bốn tầng xử lý của Backend" width="760"></p>

<p align="center"><em>Hình 3.3: Bốn tầng xử lý một yêu cầu ở Backend</em></p>

Middleware `authenticate` xác thực JWT và gắn `userId` vào yêu cầu. Controller kiểm tra kiểu và định dạng dữ liệu rồi gọi đúng một phương thức Service. Service kiểm tra quyền theo nhóm, chạy các quy định nghiệp vụ, mở transaction khi cần và gọi một hoặc nhiều Repository. Repository chạy câu lệnh SQL có tham số và trả về đối tượng Entity. Kết quả đi ngược lên, Controller đổi Entity sang JSON. Tầng nào phát sinh lỗi cũng ném ra lớp con của `AppError` gắn sẵn mã HTTP và mã lỗi, rồi `errorHandler` ở cuối chuỗi middleware quy về một cấu trúc phản hồi chung. Lỗi ngoài dự kiến trả `500 INTERNAL_ERROR` và không lộ chi tiết kỹ thuật.

Domain/Entity không phụ thuộc tầng nào. Giờ hiện tại luôn được truyền vào qua tham số `now` thay vì đọc đồng hồ hệ thống, ví dụ `StudySlot.markStudied(now)`, nên các quy tắc phụ thuộc thời gian kiểm thử được mà không cần giả lập đồng hồ.

#### 3.2.3 Các mẫu thiết kế áp dụng

Bảng 3.2 liệt kê các mẫu thiết kế (Design Pattern) nhóm dùng, kèm vị trí cài đặt tương ứng trong kiến trúc hệ thống.

**Bảng 3.2: Các mẫu thiết kế áp dụng trong StudySync**

| **Mẫu thiết kế** | **Áp dụng ở đâu** | **Tác dụng** |
| --- | --- | --- |
| Repository | Phần lớn thao tác truy xuất dữ liệu theo bảng được gom vào lớp `...Repository` kế thừa `BaseRepository` (ví dụ `GroupRepository`, `StudySlotRepository`, `ReminderRepository`), nhận đối tượng kết nối `db: Queryable` ở các phương thức dùng chung transaction | Tầng Service điều phối quy tắc nghiệp vụ và mở transaction dùng chung (chỉ thực thi truy vấn trực tiếp trong cùng transaction khi cần đồng bộ dữ liệu nhiều bảng); nhiều Repository của nhiều module ghi chung một transaction khi Service truyền cùng một client |
| Đảo ngược phụ thuộc (Dependency Inversion) và tiêm phụ thuộc (Dependency Injection) | Module TV4 khai báo cổng `MembershipPort`, `GroupGateway`, `BusyIntervalGateway` trong `meetings/ports.ts`. `meetings.module.ts` lắp lớp thật của TV1 (`MembershipService`, `GroupRepository`) vào các cổng này. `SchedulerService` nhận Repository và Engine qua hàm khởi tạo | TV4 chỉ phụ thuộc giao diện, không phụ thuộc cách TV1, TV2 cài đặt. Khi test, các phụ thuộc được thay bằng đối tượng giả |
| Adapter | `PgBusyIntervalGateway` (`meetings/adapters.ts`) hiện thực `BusyIntervalGateway` bằng truy vấn chỉ chọn `user_id`, `starts_at`, `ends_at` | Đổi nguồn khoảng bận mà không sửa `MeetingSlotService` |
| Bộ đọc tệp tách riêng (theo hướng Strategy) | Hai lớp đọc tệp `IcsParser` và `CsvParser` trong `events/parsers/` đảm nhận việc phân tích từng định dạng nguồn và trả về cùng cấu trúc kết quả `ParseResult`. Endpoint `/import/ics` hay `/import/csv` quyết định dùng bộ nào, phần còn lại của `CalendarImportService` (kiểm tra 5 MB theo BR-05, dừng cả tệp khi có lỗi theo BR-06, kiểm tra trùng theo BR-01) dùng chung | Phần đọc định dạng tệp tách khỏi phần ghi CSDL. Thêm định dạng mới chỉ cần thêm một bộ đọc trả `ParseResult`. Ở mức thiết kế hướng đối tượng, hai lớp này tuân theo cùng cấu trúc đầu ra `ParseResult` |
| Lõi tính toán thuần (Functional Core) | `SchedulerEngine`, `findCommonFreeSlots` trong `meeting-slot.finder.ts`, các hàm của `utils/interval.ts` | Cùng đầu vào luôn cho cùng đầu ra, kiểm thử bằng unit test mà không cần CSDL (mục 3.2.4) |
| Tác vụ nền quét định kỳ (Polling Worker) | `ReminderJob` gọi `NotificationService.dispatchDue(now)` mỗi `REMINDER_POLL_SECONDS` giây | Nhắc việc và thông báo tổng hợp chạy độc lập với yêu cầu HTTP (mục 3.2.5) |
| Transaction và khóa dòng | Hàm `withTransaction(work)` trong `config/db.ts`. Khóa bằng `SELECT ... FOR UPDATE` ở `GroupRepository.lockForUpdate`, `StudySlotRepository`, `ScheduleProposalRepository`, `MeetingInvitationRepository` | Các thao tác đồng thời trên cùng nhóm, cùng đề xuất xếp hàng nhau, tránh ghi đè lẫn nhau |
| Lớp cơ sở và cây lỗi | `BaseEntity`, `BaseRepository`, `BaseController`, lớp trừu tượng `AppError` và các lớp con như `ValidationError` | Gom phần lặp lại vào một chỗ, mọi module trả lỗi cùng một dạng |

#### 3.2.4 Lõi tính toán thuần và thư viện khoảng thời gian

TV3 (xếp lịch) và TV4 (tìm giờ chung) cùng cần gộp lịch bận, lấy giờ rảnh và tìm giờ rảnh chung. Nhóm gom các phép tính này vào thư viện `backend/src/utils/interval.ts` để hai module tính theo cùng một quy tắc. Thư viện có hai kiểu dữ liệu: `TimeInterval` (hai trường `Date`, dùng bên trong Backend) và `TimeSlot` (hai chuỗi ISO 8601 hậu tố Z, dùng ở ranh giới API). Mọi khoảng hiểu theo dạng nửa mở [bắt đầu, kết thúc), nên hai khoảng nối tiếp như 09:00 đến 10:00 và 10:00 đến 11:00 không tính là trùng, khớp BR-01. Thư viện chỉ biết thời điểm, không biết tên sự kiện, nên dữ liệu đi qua nó không thể lộ nội dung lịch (BR-02).

Hai thuật toán lõi dựng trên thư viện này đều là hàm thuần, Service nạp dữ liệu và truyền giờ hiện tại vào:

- Xếp lịch học (TV3). `SchedulerEngine` xếp các việc theo độ ưu tiên giảm dần, rồi hạn chót, độ khó. Trước khi giao một vị trí cho việc đang xét, Engine dùng điều kiện của giải thuật hạn chót gần nhất trước (Earliest Deadline First, EDF) làm phép kiểm tra: với mỗi hạn chót T, số phút còn xếp được trước T phải không nhỏ hơn tổng thời lượng còn thiếu của các việc có hạn đến T. Cách kiểm tra này để việc ưu tiên cao nhận chỗ trước mà không lấy mất chỗ của việc có hạn gấp hơn. Mỗi ngày xếp tối đa 4 giờ, trong khung 07:00 đến 22:00 giờ Việt Nam. Không đủ chỗ thì xếp phần có thể và báo lý do. Đề xuất chỉ thành khung giờ học sau khi Sinh viên xác nhận (BR-03).
- Tìm giờ họp chung (TV4). Với từng thành viên, bộ tìm giờ gộp khoảng bận (`mergeIntervals`), lấy phần bù trong khung 07:00 đến 22:00 (`subtractIntervals`), rồi giao giờ rảnh của cả nhóm (`intersectIntervalLists`). Các khung ứng viên bắt đầu trên lưới 30 phút, được chấm điểm theo giờ hành chính (trọng số 0,6) và khoảng đệm với buổi bận liền kề (trọng số 0,4). API ưu tiên trả danh sách khung cả nhóm cùng rảnh (`allFreeSlots`); chỉ khi không có khung nào cả nhóm cùng rảnh mới trả tối đa 10 khung có nhiều người rảnh nhất (`partialSlots`). Danh sách kết quả mặc định sắp theo số thành viên rảnh giảm dần rồi đến thời điểm bắt đầu tăng dần, còn trường `rank` xếp hạng theo số thành viên rảnh giảm dần, điểm chấm giảm dần rồi đến thời điểm bắt đầu tăng dần.

Chi tiết hai thuật toán, mã giả và trường hợp biên nằm ở hai tài liệu đặc tả giải thuật xếp lịch và tìm giờ họp chung trong kho mã nguồn.

#### 3.2.5 Tác vụ nền nhắc việc và xử lý đồng thời

`ReminderJob` khởi động cùng máy chủ trong `server.ts` và dừng khi máy chủ nhận tín hiệu tắt. Mỗi `REMINDER_POLL_SECONDS` giây (mặc định 60), bộ hẹn giờ gọi `NotificationService.dispatchDue(now)` theo hai bước nối tiếp: gọi `ReminderService.dispatchDue(now)` xử lý các mốc nhắc việc trên bảng `reminders`, sau đó gọi `scanUpcomingReminders(now)` quét sinh thông báo vào bảng `notifications` cho ba nguồn (`task_due` từ việc cần làm, `event_upcoming` từ sự kiện cố định, và `meeting_upcoming` từ buổi họp nhóm) tại hai mốc 24 giờ và 1 giờ trước hạn. Nếu lượt trước chưa xong thì lượt mới bị bỏ qua, và lỗi trong một lượt không làm dừng bộ hẹn giờ. Trong một transaction, `ReminderRepository.lockDueBatch` chọn các mốc nhắc chưa gửi, đã đến giờ và thuộc việc chưa hoàn thành, chưa quá hạn, với mệnh đề `FOR UPDATE OF r SKIP LOCKED`; riêng bảng `notifications` dùng chỉ mục duy nhất `uq_notifications_dedupe` kèm lệnh chèn bỏ qua trùng để mỗi nguồn ở mỗi mốc không phát sinh thông báo lặp lại khi nhiều tiến trình chạy song song.

Các thao tác dễ xung đột khác đều khóa dòng trong transaction do Service mở. Ví dụ `MeetingProposalService` khóa dòng nhóm khi tạo đề xuất họp để các lần gửi đồng thời xếp hàng và đồng bộ với thao tác rời nhóm, còn phản hồi lời mời họp khóa dòng lời mời trước khi đổi trạng thái.

#### 3.2.6 Bảo mật và quyền riêng tư

Quy định BR-02 (thành viên nhóm, kể cả Trưởng nhóm, chỉ thấy trạng thái bận hoặc rảnh của nhau) được chặn ở tầng API và các tầng bên dưới, thay vì chỉ ẩn trên giao diện. Bảng 3.3 tóm tắt các lớp bảo vệ, mỗi lớp vẫn đúng khi lớp khác bị sửa nhầm.

**Bảng 3.3: Các lớp bảo vệ quyền riêng tư lịch cá nhân (BR-02)**

| **Lớp** | **Cách làm** |
| --- | --- |
| Truy vấn | Khi tìm giờ họp chung, Repository chỉ chọn `user_id`, `starts_at`, `ends_at` của `fixed_events`. Không đọc tên, loại, địa điểm, ghi chú. Bảng `tasks`, `study_slots`, `reminders`, `notifications` của người khác không được trả cho nhóm |
| Thuật toán | Thư viện khoảng thời gian chỉ nhận cặp thời điểm, không có kiểu nào chứa nội dung sự kiện |
| Phản hồi | Khung giờ trả về chỉ gồm thời điểm, số người rảnh và tên hiển thị của người bận, không kèm lý do bận. `email` và `password_hash` không trả cho người khác |
| Quyền | API dữ liệu cá nhân lọc theo `userId` lấy từ JWT, không nhận `userId` từ yêu cầu. Tìm giờ họp chỉ cho Trưởng nhóm hoặc người được ủy quyền tổ chức họp trong nhóm của họ, các trường hợp khác trả `403 FORBIDDEN` |

Về xác thực, mật khẩu được băm bằng bcrypt với cost 10, giới hạn 72 byte UTF-8. Đăng nhập luôn chạy phép so khớp bcrypt kể cả khi email không tồn tại và trả cùng một thông báo 401, để không lộ email nào đã đăng ký. Token là JWT ký HS256 bằng khóa trong biến môi trường `JWT_SECRET`, hiệu lực mặc định 7 ngày (cấu hình qua biến môi trường); hệ thống không sử dụng refresh token và chưa hỗ trợ đặt lại mật khẩu qua email ở phiên bản hiện tại do không dùng hạ tầng gửi email. Middleware chỉ chấp nhận thuật toán HS256, mọi trường hợp token thiếu, sai hoặc hết hạn đều trả `401 UNAUTHORIZED`. Vai trò lưu theo từng nhóm nên không đưa vào JWT, Service tra CSDL ở mỗi yêu cầu theo thứ tự 401, 404, 403. Liên kết mời dùng token ngẫu nhiên 32 byte, hiệu lực 7 ngày, tạo lại thì liên kết cũ vô hiệu ngay. Khi chạy ở chế độ production, Backend từ chối khởi động nếu `JWT_SECRET` ngắn hơn 32 ký tự hoặc `CORS_ORIGIN` để trống hay đặt là `*`.

#### 3.2.7 Kiến trúc triển khai và phương án dự phòng

Hình 3.4 trình bày phương án triển khai theo thiết kế, dùng các gói miễn phí. Frontend là tệp tĩnh đặt trên Vercel, Backend chạy trên Render, CSDL dùng Supabase PostgreSQL ở khu vực Singapore. Backend kết nối CSDL qua Transaction Pooler (cổng 6543) cho các truy vấn của ứng dụng và qua Session Pooler (cổng 5432) cho migration, vì lệnh thay đổi lược đồ không chạy được qua Transaction Pooler. Mọi kết nối tới CSDL đám mây đều bắt buộc SSL.

<p align="center"><img src="./images/hinh-3.4.png" alt="Kiến trúc triển khai và phương án dự phòng của StudySync" width="820"></p>

<p align="center"><em>Hình 3.4: Kiến trúc triển khai và phương án dự phòng</em></p>

Mỗi thành phần có một nơi dự phòng, chỉ bật khi dịch vụ chính gặp sự cố để không tốn hạn mức miễn phí: Frontend chuyển sang Cloudflare Pages (tệp `frontend/public/_redirects` đã có sẵn), Backend chuyển sang Railway, CSDL khôi phục sang Neon PostgreSQL từ bản `pg_dump` gần nhất. Trước mỗi buổi nghiệm thu, nhóm sao lưu CSDL bằng `pg_dump`. Khi demo tại lớp, máy thuyết trình chạy sẵn Frontend và Backend ở `localhost`, mất mạng thì chuyển sang PostgreSQL cục bộ đã nạp dữ liệu mẫu. Tác vụ định kỳ (workflow keepalive) trên GitHub Actions được cấu hình để chạy theo lịch và gửi một truy vấn nhẹ để duy trì kết nối CSDL và tránh việc Supabase tự tạm dừng khi không có lưu lượng. Danh sách biến môi trường mẫu được quản lý tại hai tệp `backend/.env.example` và `frontend/.env.example` trong kho mã nguồn.

## 4. Thiết kế dữ liệu

### 4.1 Sơ đồ dữ liệu

Hệ quản trị cơ sở dữ liệu của StudySync là PostgreSQL. Lược đồ vật lý gồm 15 bảng, 128 cột và 25 khóa ngoại, chia theo 5 module phụ trách: TV1 (4 bảng: `users`, `groups`, `group_members`, `invitation_links`), TV2 (4 bảng: `fixed_events`, `tasks`, `recurring_rules`, `imported_files`), TV3 (2 bảng: `schedule_proposals`, `study_slots`), TV4 (4 bảng: `meeting_proposals`, `meeting_invitations`, `reminders`, `notifications`) và TV5 (1 bảng: `kanban_cards`). Thống kê giờ học tuần của TV5 không có bảng riêng mà tổng hợp trực tiếp từ `study_slots` (giờ thực tế từ các khung `studied`, giờ dự kiến `plannedMinutes` từ các khung `scheduled`, `studied` và `missed` chưa có buổi bù đã xác nhận), `tasks` (tên việc cá nhân làm đề tài phân bổ `topics`) và `kanban_cards` (tiến độ `kanban` của thẻ đến hạn trong tuần theo cá nhân và nhóm). Hai bảng nối `group_members` và `meeting_invitations` biểu diễn các quan hệ N-N giữa `users` với `groups` và giữa `meeting_proposals` với `users`.

Hình 4.1 thể hiện toàn bộ bảng, cột, khóa và 25 mối quan hệ khóa ngoại; mỗi mối quan hệ ghi rõ bản số và hành vi `ON DELETE`.

```mermaid
%%{init: {'theme': 'neutral'}}%%
erDiagram
%% =====================================================================
%% QUAN HỆ GIỮA CÁC THỰC THỂ (25 MỐI QUAN HỆ - CHUẨN HÓA THEO BẢNG 4.1 & 4.2)
%% =====================================================================
%% Module TV1: Tài khoản và nhóm (Quan hệ N-N giữa users và groups qua group_members)
users ||--o{ group_members : "tham gia (1:0..N) [ON DELETE RESTRICT]"
groups ||--|{ group_members : "có thành viên (1:1..N) [ON DELETE CASCADE]"
groups ||--o| invitation_links : "duy trì tối đa 1 (1:0..1) [ON DELETE CASCADE]"
%% Module TV2: Lịch cá nhân, sự kiện cố định, việc cần làm, quy tắc lặp, tệp nạp
users ||--o{ fixed_events : "sở hữu (1:0..N) [ON DELETE RESTRICT]"
recurring_rules |o--o{ fixed_events : "sinh chuỗi lặp (0..1:0..N) [ON DELETE SET NULL]"
imported_files |o--o{ fixed_events : "nạp từ tệp (0..1:0..N) [ON DELETE SET NULL]"
users ||--o{ recurring_rules : "thiết lập (1:0..N) [ON DELETE RESTRICT]"
users ||--o{ imported_files : "tải lên (1:0..N) [ON DELETE RESTRICT]"
users ||--o{ tasks : "sở hữu (1:0..N) [ON DELETE RESTRICT]"
%% Module TV3: Đề xuất xếp lịch và khung giờ học
users ||--o{ schedule_proposals : "nhận đề xuất (1:0..N) [ON DELETE RESTRICT]"
users ||--o{ study_slots : "sở hữu (1:0..N) [ON DELETE RESTRICT]"
tasks |o--o{ study_slots : "phân bổ vào (0..1:0..N) [ON DELETE SET NULL]"
schedule_proposals |o--o{ study_slots : "đề xuất khung (0..1:0..N) [ON DELETE SET NULL]"
study_slots |o--o{ schedule_proposals : "bù cho khung lỡ (0..1:0..N) [ON DELETE CASCADE]"
study_slots |o--o{ study_slots : "thay thế khung cũ (0..1:0..N) [ON DELETE SET NULL]"
%% Module TV4: Họp nhóm, lời mời (N-N giữa meeting_proposals và users) & nhắc việc
groups ||--o{ meeting_proposals : "tổ chức (1:0..N) [ON DELETE CASCADE]"
users ||--o{ meeting_proposals : "chủ trì (organizer) (1:0..N) [ON DELETE RESTRICT]"
meeting_proposals ||--o{ meeting_invitations : "gửi lời mời (1:0..N) [ON DELETE CASCADE]"
users ||--o{ meeting_invitations : "nhận lời mời (1:0..N) [ON DELETE RESTRICT]"
tasks ||--o{ reminders : "hẹn mốc nhắc (1:0..N) [ON DELETE CASCADE]"
users ||--o{ reminders : "nhận nhắc việc (1:0..N) [ON DELETE RESTRICT]"
users ||--o{ notifications : "nhận thông báo (1:0..N) [ON DELETE RESTRICT]"
%% Module TV5: Bảng Kanban (dùng thêm study_slots của TV3 để thống kê tuần)
groups ||--o{ kanban_cards : "quản lý trên bảng (1:0..N) [ON DELETE CASCADE]"
users ||--o{ kanban_cards : "tạo thẻ (created_by) (1:0..N) [ON DELETE RESTRICT]"
users |o--o{ kanban_cards : "phụ trách (assigned_to) (0..1:0..N) [ON DELETE RESTRICT]"
%% =====================================================================
%% ĐỊNH NGHĨA CHI TIẾT 15 BẢNG (128 CỘT - KHỚP 100% TỪ ĐIỂN DỮ LIỆU & MIGRATION)
%% =====================================================================
users {
uuid id PK "NOT NULL, DEFAULT gen_random_uuid()"
varchar email UK "varchar(254) NOT NULL, uq_users_email, lower(btrim)"
text password_hash "NOT NULL, bcrypt cost 10"
varchar display_name "varchar(100) NOT NULL, NFC btrim 1..100 (BR-08)"
timestamptz created_at "NOT NULL, DEFAULT now() (UTC, BR-07)"
timestamptz updated_at "NOT NULL, DEFAULT now(), trg_users_set_updated_at"
}
groups {
uuid id PK "NOT NULL, DEFAULT gen_random_uuid()"
varchar name "varchar(100) NOT NULL, NFC btrim 1..100 (BR-08)"
timestamptz created_at "NOT NULL, DEFAULT now() (UTC, BR-07)"
timestamptz updated_at "NOT NULL, DEFAULT now(), trg_groups_set_updated_at"
}
group_members {
uuid id PK "NOT NULL, DEFAULT gen_random_uuid()"
uuid group_id FK "NOT NULL -> groups.id (ON DELETE CASCADE), UNIQUE(group_id, user_id)"
uuid user_id FK "NOT NULL -> users.id (ON DELETE RESTRICT), UNIQUE(group_id, user_id)"
varchar role "varchar(30) NOT NULL, DEFAULT 'member', IN ('leader','member')"
boolean can_organize_meetings "NOT NULL, DEFAULT false (U036)"
timestamptz joined_at "NOT NULL, DEFAULT now() (UTC, BR-07)"
timestamptz created_at "NOT NULL, DEFAULT now() (UTC, BR-07)"
timestamptz updated_at "NOT NULL, DEFAULT now(), trg_group_members_set_updated_at"
}
invitation_links {
uuid id PK "NOT NULL, DEFAULT gen_random_uuid()"
uuid group_id FK,UK "NOT NULL -> groups.id (ON DELETE CASCADE), uq_invitation_links_group_id"
text token UK "NOT NULL, uq_invitation_links_token"
timestamptz expires_at "NOT NULL, hạn 7 ngày (U004)"
timestamptz created_at "NOT NULL, DEFAULT now() (UTC, BR-07)"
timestamptz updated_at "NOT NULL, DEFAULT now(), trg_invitation_links_set_updated_at"
}
fixed_events {
uuid id PK "NOT NULL, DEFAULT gen_random_uuid()"
uuid user_id FK "NOT NULL -> users.id (ON DELETE RESTRICT)"
varchar title "varchar(200) NOT NULL, NFC btrim 1..200 (BR-08)"
varchar kind "varchar(30) NOT NULL, DEFAULT 'class', IN ('class','exam','work_shift','other')"
timestamptz starts_at "NOT NULL (UTC, BR-07)"
timestamptz ends_at "NOT NULL, ends_at > starts_at (BR-01, BR-07)"
text location "NULL, DEFAULT NULL"
text notes "NULL, DEFAULT NULL"
varchar source "varchar(30) NOT NULL, DEFAULT 'manual', IN ('manual','ics','csv')"
uuid recurring_rule_id FK "NULL, DEFAULT NULL -> recurring_rules.id (ON DELETE SET NULL)"
uuid imported_file_id FK "NULL, DEFAULT NULL -> imported_files.id (ON DELETE SET NULL)"
timestamptz created_at "NOT NULL, DEFAULT now() (UTC, BR-07)"
timestamptz updated_at "NOT NULL, DEFAULT now(), trg_fixed_events_set_updated_at"
}
tasks {
uuid id PK "NOT NULL, DEFAULT gen_random_uuid()"
uuid user_id FK "NOT NULL -> users.id (ON DELETE RESTRICT)"
varchar title "varchar(200) NOT NULL, NFC btrim 1..200 (BR-08)"
timestamptz due_at "NOT NULL (UTC, BR-04, BR-07)"
varchar priority "varchar(30) NOT NULL, DEFAULT 'medium', IN ('low','medium','high')"
varchar difficulty "varchar(30) NOT NULL, DEFAULT 'medium', IN ('easy','medium','hard')"
integer duration_minutes "NOT NULL, DEFAULT 60, > 0 (BR-04)"
boolean is_done "NOT NULL, DEFAULT false"
timestamptz created_at "NOT NULL, DEFAULT now() (UTC, BR-07)"
timestamptz updated_at "NOT NULL, DEFAULT now(), trg_tasks_set_updated_at"
}
recurring_rules {
uuid id PK "NOT NULL, DEFAULT gen_random_uuid()"
uuid user_id FK "NOT NULL -> users.id (ON DELETE RESTRICT)"
varchar frequency "varchar(30) NOT NULL, IN ('daily','weekly','monthly')"
integer interval_value "NOT NULL, DEFAULT 1, >= 1"
varchar by_weekday "varchar(50) NULL, DEFAULT NULL"
timestamptz until_at "NULL, DEFAULT NULL (UTC, BR-07)"
integer count "NULL, DEFAULT NULL, IS NULL OR >= 1"
timestamptz created_at "NOT NULL, DEFAULT now() (UTC, BR-07)"
timestamptz updated_at "NOT NULL, DEFAULT now(), trg_recurring_rules_set_updated_at"
}
imported_files {
uuid id PK "NOT NULL, DEFAULT gen_random_uuid()"
uuid user_id FK "NOT NULL -> users.id (ON DELETE RESTRICT)"
varchar file_name "varchar(255) NOT NULL"
varchar file_format "varchar(30) NOT NULL, IN ('ics','csv')"
integer file_size_bytes "NOT NULL, 1..5242880 (BR-05)"
integer total_events "NOT NULL, DEFAULT 0, >= 0"
varchar status "varchar(30) NOT NULL, DEFAULT 'success', IN ('success','failed')"
timestamptz created_at "NOT NULL, DEFAULT now() (UTC, BR-07)"
timestamptz updated_at "NOT NULL, DEFAULT now(), trg_imported_files_set_updated_at"
}
schedule_proposals {
uuid id PK "NOT NULL, DEFAULT gen_random_uuid()"
uuid user_id FK "NOT NULL -> users.id (ON DELETE RESTRICT)"
varchar kind "varchar(30) NOT NULL, IN ('auto_plan','makeup','replan')"
varchar status "varchar(30) NOT NULL, DEFAULT 'pending', IN ('pending','accepted','rejected','outdated')"
uuid missed_slot_id FK "NULL, DEFAULT NULL -> study_slots.id (ON DELETE CASCADE)"
timestamptz created_at "NOT NULL, DEFAULT now() (UTC, BR-07)"
timestamptz updated_at "NOT NULL, DEFAULT now(), trg_schedule_proposals_set_updated_at"
}
study_slots {
uuid id PK "NOT NULL, DEFAULT gen_random_uuid()"
uuid user_id FK "NOT NULL -> users.id (ON DELETE RESTRICT)"
uuid task_id FK "NULL, DEFAULT NULL -> tasks.id (ON DELETE SET NULL)"
uuid proposal_id FK "NULL, DEFAULT NULL -> schedule_proposals.id (ON DELETE SET NULL)"
uuid replaces_slot_id FK "NULL, DEFAULT NULL -> study_slots.id (ON DELETE SET NULL)"
varchar status "varchar(30) NOT NULL, DEFAULT 'proposed', IN ('proposed','scheduled','studied','missed')"
timestamptz starts_at "NOT NULL (UTC, BR-07)"
timestamptz ends_at "NOT NULL, ends_at > starts_at, <= 2h (BR-01, BR-07)"
timestamptz created_at "NOT NULL, DEFAULT now() (UTC, BR-07)"
timestamptz updated_at "NOT NULL, DEFAULT now(), trg_study_slots_set_updated_at"
}
meeting_proposals {
uuid id PK "NOT NULL, DEFAULT gen_random_uuid()"
uuid group_id FK "NOT NULL -> groups.id (ON DELETE CASCADE)"
uuid organizer_user_id FK "NOT NULL -> users.id (ON DELETE RESTRICT)"
varchar title "varchar(200) NOT NULL, NFC btrim 1..200 (BR-08)"
timestamptz starts_at "NOT NULL (UTC, BR-07)"
timestamptz ends_at "NOT NULL, ends_at > starts_at (BR-01, BR-07)"
varchar status "varchar(30) NOT NULL, DEFAULT 'open', IN ('open','confirmed','cancelled')"
text location "NULL, DEFAULT NULL"
text notes "NULL, DEFAULT NULL"
timestamptz created_at "NOT NULL, DEFAULT now() (UTC, BR-07)"
timestamptz updated_at "NOT NULL, DEFAULT now(), trg_meeting_proposals_set_updated_at"
}
meeting_invitations {
uuid id PK "NOT NULL, DEFAULT gen_random_uuid()"
uuid meeting_proposal_id FK "NOT NULL -> meeting_proposals.id (ON DELETE CASCADE), UNIQUE(meeting_proposal_id, user_id)"
uuid user_id FK "NOT NULL -> users.id (ON DELETE RESTRICT), UNIQUE(meeting_proposal_id, user_id)"
varchar status "varchar(30) NOT NULL, DEFAULT 'pending', IN ('pending','accepted','declined','superseded')"
timestamptz responded_at "NULL, DEFAULT NULL (UTC, BR-07)"
timestamptz created_at "NOT NULL, DEFAULT now() (UTC, BR-07)"
timestamptz updated_at "NOT NULL, DEFAULT now(), trg_meeting_invitations_set_updated_at"
}
reminders {
uuid id PK "NOT NULL, DEFAULT gen_random_uuid()"
uuid task_id FK "NOT NULL -> tasks.id (ON DELETE CASCADE)"
uuid user_id FK "NOT NULL -> users.id (ON DELETE RESTRICT)"
timestamptz remind_at "NOT NULL (UTC, BR-07)"
boolean is_sent "NOT NULL, DEFAULT false"
timestamptz created_at "NOT NULL, DEFAULT now() (UTC, BR-07)"
timestamptz updated_at "NOT NULL, DEFAULT now(), trg_reminders_set_updated_at"
}
notifications {
uuid id PK "NOT NULL, DEFAULT gen_random_uuid()"
uuid user_id FK "NOT NULL -> users.id (ON DELETE RESTRICT)"
varchar title "varchar(200) NOT NULL, NFC btrim 1..200 (BR-08)"
text message "NOT NULL, char_length(btrim(message)) >= 1"
varchar type "varchar(30) NOT NULL, IN ('task_due','event_upcoming','meeting_upcoming')"
varchar source_type "varchar(30) NULL, IN ('task','fixed_event','meeting')"
uuid source_id "NULL"
integer reminder_offset_minutes "NULL, IN (60, 1440)"
timestamptz target_at "NULL (UTC, BR-07)"
boolean is_read "NOT NULL, DEFAULT false"
timestamptz created_at "NOT NULL, DEFAULT now() (UTC, BR-07)"
timestamptz updated_at "NOT NULL, DEFAULT now(), trg_notifications_set_updated_at"
}
kanban_cards {
uuid id PK "NOT NULL, DEFAULT gen_random_uuid()"
uuid group_id FK "NOT NULL -> groups.id (ON DELETE CASCADE)"
varchar title "varchar(200) NOT NULL, NFC btrim 1..200 (BR-08)"
varchar status "varchar(30) NOT NULL, DEFAULT 'todo', IN ('todo','in_progress','done')"
timestamptz due_at "NOT NULL (UTC, BR-04, BR-07)"
uuid created_by_user_id FK "NOT NULL -> users.id (ON DELETE RESTRICT)"
uuid assigned_to_user_id FK "NULL, DEFAULT NULL -> users.id (ON DELETE RESTRICT)"
timestamptz created_at "NOT NULL, DEFAULT now() (UTC, BR-07)"
timestamptz updated_at "NOT NULL, DEFAULT now(), trg_kanban_cards_set_updated_at"
}
```

<p align="center"><em>Hình 4.1: Sơ đồ dữ liệu ERD vật lý 15 bảng của StudySync (có thể mở phóng to trực tiếp trên trình xem sơ đồ hoặc đối chiếu chi tiết từng bảng tại Bảng 4.3 đến Bảng 4.17)</em></p>

Bảng 4.1 liệt kê đầy đủ 25 khóa ngoại, đối chiếu trực tiếp với các câu lệnh `FOREIGN KEY` trong `backend/migrations/`.

**Bảng 4.1: Danh sách 25 khóa ngoại của lược đồ**

| **STT** | **Bảng con** | **Cột khóa ngoại** | **Bảng cha** | **Tên ràng buộc** | **ON DELETE** |
| --- | --- | --- | --- | --- | --- |
| 1 | `group_members` | `group_id` | `groups.id` | `fk_group_members_group_id` | CASCADE |
| 2 | `group_members` | `user_id` | `users.id` | `fk_group_members_user_id` | RESTRICT |
| 3 | `invitation_links` | `group_id` | `groups.id` | `fk_invitation_links_group_id` | CASCADE |
| 4 | `recurring_rules` | `user_id` | `users.id` | `fk_recurring_rules_user_id` | RESTRICT |
| 5 | `imported_files` | `user_id` | `users.id` | `fk_imported_files_user_id` | RESTRICT |
| 6 | `fixed_events` | `user_id` | `users.id` | `fk_fixed_events_user_id` | RESTRICT |
| 7 | `fixed_events` | `recurring_rule_id` | `recurring_rules.id` | `fk_fixed_events_recurring_rule_id` | SET NULL |
| 8 | `fixed_events` | `imported_file_id` | `imported_files.id` | `fk_fixed_events_imported_file_id` | SET NULL |
| 9 | `tasks` | `user_id` | `users.id` | `fk_tasks_user_id` | RESTRICT |
| 10 | `schedule_proposals` | `user_id` | `users.id` | `fk_schedule_proposals_user_id` | RESTRICT |
| 11 | `study_slots` | `user_id` | `users.id` | `fk_study_slots_user_id` | RESTRICT |
| 12 | `study_slots` | `task_id` | `tasks.id` | `fk_study_slots_task_id` | SET NULL |
| 13 | `study_slots` | `proposal_id` | `schedule_proposals.id` | `fk_study_slots_proposal_id` | SET NULL |
| 14 | `study_slots` | `replaces_slot_id` | `study_slots.id` | `fk_study_slots_replaces_slot_id` | SET NULL |
| 15 | `meeting_proposals` | `group_id` | `groups.id` | `fk_meeting_proposals_group_id` | CASCADE |
| 16 | `meeting_proposals` | `organizer_user_id` | `users.id` | `fk_meeting_proposals_organizer_user_id` | RESTRICT |
| 17 | `meeting_invitations` | `meeting_proposal_id` | `meeting_proposals.id` | `fk_meeting_invitations_meeting_proposal_id` | CASCADE |
| 18 | `meeting_invitations` | `user_id` | `users.id` | `fk_meeting_invitations_user_id` | RESTRICT |
| 19 | `reminders` | `task_id` | `tasks.id` | `fk_reminders_task_id` | CASCADE |
| 20 | `reminders` | `user_id` | `users.id` | `fk_reminders_user_id` | RESTRICT |
| 21 | `kanban_cards` | `group_id` | `groups.id` | `fk_kanban_cards_group_id` | CASCADE |
| 22 | `kanban_cards` | `created_by_user_id` | `users.id` | `fk_kanban_cards_created_by_user_id` | RESTRICT |
| 23 | `kanban_cards` | `assigned_to_user_id` | `users.id` | `fk_kanban_cards_assigned_to_user_id` | RESTRICT |
| 24 | `schedule_proposals` | `missed_slot_id` | `study_slots.id` | `fk_schedule_proposals_missed_slot_id` | CASCADE |
| 25 | `notifications` | `user_id` | `users.id` | `fk_notifications_user_id` | RESTRICT |

Ba nhóm hành vi xóa được chọn theo vòng đời dữ liệu:

- `ON DELETE CASCADE` (7 khóa ngoại): dữ liệu con gắn liền với dữ liệu cha. Khi nhóm bị xóa, các dòng `group_members`, `invitation_links`, `meeting_proposals`, `kanban_cards` của nhóm bị xóa theo; xóa `meeting_proposals` kéo theo `meeting_invitations`; xóa `tasks` kéo theo `reminders`; xóa khung bị lỡ kéo theo lượt đề xuất bù (`schedule_proposals.missed_slot_id`).
- `ON DELETE SET NULL` (5 khóa ngoại): dữ liệu con vẫn cần giữ lại. Ví dụ `study_slots.task_id` chuyển về NULL khi xóa việc gốc để các khung `studied` và `missed` vẫn dùng được cho thống kê giờ học tuần; `fixed_events.recurring_rule_id` và `fixed_events.imported_file_id` đặt về NULL khi quy tắc lặp hoặc nhật ký tệp nạp bị xóa; `study_slots.proposal_id` và `study_slots.replaces_slot_id` đặt về NULL khi lượt đề xuất hoặc khung cũ bị xóa.
- `ON DELETE RESTRICT` (13 khóa ngoại): toàn bộ khóa ngoại trỏ về `users.id` (kể cả `organizer_user_id`, `created_by_user_id`, `assigned_to_user_id` và `notifications.user_id`) dùng RESTRICT vì phạm vi hiện tại không có chức năng xóa tài khoản.

Ràng buộc liên module:

- Quan hệ giữa các module: `study_slots` (TV3) tham chiếu `tasks` (TV2); `reminders` (TV4) tham chiếu `tasks` (TV2); `meeting_proposals` (TV4) và `kanban_cards` (TV5) tham chiếu `groups` (TV1); các bảng dữ liệu cá nhân và tài nguyên gắn với thành viên của các phân hệ tham chiếu `users` (TV1), trừ `groups` và `invitation_links` gắn trực tiếp với thực thể nhóm.
- Khóa ngoại vòng của TV3: `schedule_proposals.missed_slot_id` trỏ tới `study_slots.id`, trong khi `study_slots.proposal_id` trỏ ngược về `schedule_proposals.id`. Migration xử lý cặp khóa ngoại vòng này bằng cách tạo `schedule_proposals` chưa có cột `missed_slot_id`, tạo `study_slots` (kèm `fk_study_slots_proposal_id`), rồi dùng `ALTER TABLE` thêm cột `missed_slot_id` cùng `fk_schedule_proposals_missed_slot_id` và ràng buộc `ck_schedule_proposals_missed_slot`. Khi hoàn tác (`down`), migration gỡ khóa ngoại này trước khi xóa hai bảng. Riêng `study_slots.replaces_slot_id` là khóa ngoại tự tham chiếu (khung mới thay thế khung cũ).
- Quyền riêng tư (BR-02): dữ liệu lịch cá nhân chuyển sang chức năng tìm giờ họp nhóm của TV4 chỉ đọc ba cột `user_id`, `starts_at` và `ends_at` của `fixed_events` để xác định người bận và khoảng bận (không đọc tiêu đề, loại, địa điểm hay ghi chú); các cột còn lại của `fixed_events` cùng toàn bộ bảng `tasks`, `study_slots`, `reminders`, `notifications` không trả cho nhóm.
- Giao dịch xuyên module: khi thành viên rời nhóm, transaction xóa dòng `group_members` và đưa `kanban_cards.assigned_to_user_id` của các thẻ đang giao cho người đó về NULL; khi đánh dấu hoàn thành hoặc xóa việc cần làm, tầng Service xóa các khung `study_slots` ở trạng thái `proposed` và các khung `scheduled` chưa tới giờ bắt đầu (`starts_at > now()`), giữ nguyên khung `studied`, `missed` (cùng các khung `scheduled` đã qua giờ bắt đầu nếu chưa đánh dấu), trong đó thao tác hoàn thành giữ lại bản ghi việc gốc còn thao tác xóa việc đưa `study_slots.task_id` về `NULL` theo quy tắc `ON DELETE SET NULL`.

### 4.2 Đặc tả dữ liệu

Thiết kế chi tiết CSDL gồm quy ước đặt tên, cơ chế quản lý lược đồ bằng migration và đặc tả từng bảng dựa trên các tệp trong `backend/migrations/`.

#### 4.2.1 Quy ước đặt tên và kiểu dữ liệu

**Bảng 4.2: Quy ước đặt tên và kiểu dữ liệu của CSDL**

| **Mục** | **Quy ước** |
| :---- | :---- |
| Tên bảng và cột | Chữ thường, nối bằng gạch dưới, tiếng Anh không dấu |
| Khóa chính | Cột id kiểu uuid, mặc định gen_random_uuid() |
| Khóa ngoại | Tên cột: `<tên_bảng_số_ít>_id` hoặc `<vai_trò>_user_id`; Tên ràng buộc dùng tiền tố `fk_<bảng>_<cột>` |
| Kiểu liệt kê (loại, trạng thái) | varchar(30) kèm CHECK liệt kê giá trị hợp lệ (không dùng enum type) |
| Cắt khoảng trắng ở tầng CSDL | CHECK cột = btrim(cột) áp dụng cho 7 cột tên và tiêu đề theo BR-08 (`users.display_name`, `groups.name`, `fixed_events.title`, `tasks.title`, `meeting_proposals.title`, `kanban_cards.title`, `notifications.title`), kết hợp `email = lower(btrim(email))` ở `users.email` và `char_length(btrim(message)) >= 1` ở `notifications.message`, để bắt trường hợp ứng dụng quên cắt khoảng trắng |
| Cơ chế xóa | Xóa thật (hard delete, không dùng deleted_at hay is_deleted); mọi khóa ngoại xác định rõ ON DELETE (CASCADE, SET NULL, RESTRICT) |
| Thời gian | timestamptz, lưu UTC, hiển thị giờ Việt Nam (BR-07) |
| Cột chung | created_at, updated_at trên mọi bảng |
| Độ dài tên (BR-08) | Tên nhóm (groups.name) và tên hiển thị ở hồ sơ (users.display_name) varchar(100); tên việc và tiêu đề (tasks.title, fixed_events.title, meeting_proposals.title, kanban_cards.title, notifications.title) varchar(200); mọi tên NOT NULL, tối thiểu 1 ký tự (code point), lưu chuỗi NFC đã cắt khoảng trắng |
| Mật khẩu | Chỉ lưu bản băm trong password_hash |

#### 4.2.2 Cơ chế quản lý lược đồ bằng migration

- Mọi thay đổi lược đồ đều đi qua migration lưu trong kho mã nguồn, không sửa tay trên môi trường chạy.
- Công cụ migration chính thức là `node-pg-migrate` (viết bằng TypeScript), lưu tại `backend/migrations/`. Gồm ba migration: `1794574466995_init-tv1-tables.ts` (hàm trigger `set_updated_at()` và 4 bảng TV1), `1795016290231_create-remaining-tables.ts` (10 bảng của TV2, TV3, TV4, TV5) và `1796486731791_create-notifications-table.ts` (bảng `notifications` của TV4).
- Thứ tự tạo bảng đi theo chiều khóa ngoại (bảng cha trước, bảng con sau); hàm `down` đảo ngược đúng thứ tự phụ thuộc.
- Hàm dùng chung `set_updated_at()` được gắn vào mọi bảng qua trigger `trg_<bảng>_set_updated_at` (BEFORE UPDATE) để tự cập nhật `updated_at`.
- Khóa ngoại vòng giữa `schedule_proposals` và `study_slots` dùng `ALTER TABLE` tách bước như nêu ở mục 4.1.

#### 4.2.3 Đặc tả chi tiết các bảng dữ liệu

Mỗi bảng gồm bảng thuộc tính, các ràng buộc/chỉ mục theo migration và quy tắc xóa của khóa ngoại.

**Bảng 4.3: Đặc tả dữ liệu bảng `users`**

Bảng `users` lưu tài khoản StudySync của sinh viên (thực thể: Người dùng).

*Module: TV1 · Migration tạo bảng: `1794574466995_init-tv1-tables.ts`*

| **Tên cột**   | **Kiểu**     | **Cho phép rỗng** | **Khóa, ràng buộc**                                                                                                                                             | **Mặc định**      | **Ý nghĩa**                                                                                 |
|---------------|--------------|-------------------|-----------------------------------------------------------------------------------------------------------------------------------------------------------------|-------------------|---------------------------------------------------------------------------------------------|
| id            | uuid         | Không             | Khóa chính (`pk_users`)                                                                                                                                       | gen_random_uuid() | Mã tài khoản (UUID v4)                                                                      |
| email         | varchar(254) | Không             | Duy nhất (`uq_users_email`); CHECK `ck_users_email_normalized`: `email = lower(btrim(email))`                                                             |                   | Địa chỉ email dùng để đăng nhập; chuẩn hóa chữ thường và cắt khoảng trắng hai đầu           |
| password_hash | text         | Không             |                                                                                                                                                                 |                   | Bản băm mật khẩu bảo mật bằng bcrypt (bcryptjs, cost 10); không lưu mật khẩu thô    |
| display_name  | varchar(100) | Không             | CHECK `ck_users_display_name_not_empty`: `char_length(display_name) >= 1`; CHECK `ck_users_display_name_trimmed`: `display_name = btrim(display_name)` |                   | Tên hiển thị của sinh viên; lưu chuỗi NFC đã cắt khoảng trắng, dài 1-100 code point (BR-08) |
| created_at    | timestamptz  | Không             |                                                                                                                                                                 | now()             | Thời điểm tạo tài khoản (UTC, BR-07)                                                        |
| updated_at    | timestamptz  | Không             | Trigger `trg_users_set_updated_at`                                                                                                                            | now()             | Thời điểm sửa đổi hồ sơ gần nhất (UTC, BR-07)                                               |

Quyền riêng tư: `email` và `password_hash` là dữ liệu riêng tư, không trả về cho các thành viên khác trong nhóm (BR-02). `password_hash` cũng không trả qua API trong bất kỳ trường hợp nào.

Ràng buộc và chỉ mục theo migration:

- Ràng buộc duy nhất `uq_users_email`: `(email)`.
- Trigger `trg_users_set_updated_at` (BEFORE UPDATE) gọi `set_updated_at()`.

**Bảng 4.4: Đặc tả dữ liệu bảng `groups`**

Lưu thông tin các nhóm đồ án hoặc nhóm học tập của sinh viên (thực thể: Nhóm); Trưởng nhóm được xác định qua vai trò `leader` trong bảng `group_members`.

*Module: TV1 · Migration tạo bảng: `1794574466995_init-tv1-tables.ts`*

| **Tên cột** | **Kiểu**     | **Cho phép rỗng** | **Khóa, ràng buộc**                                                                                                       | **Mặc định**      | **Ý nghĩa**                                                                     |
|-------------|--------------|-------------------|---------------------------------------------------------------------------------------------------------------------------|-------------------|---------------------------------------------------------------------------------|
| id          | uuid         | Không             | Khóa chính (`pk_groups`)                                                                                                | gen_random_uuid() | Mã nhóm (UUID v4)                                                               |
| name        | varchar(100) | Không             | CHECK `ck_groups_name_not_empty`: `char_length(name) >= 1`; CHECK `ck_groups_name_trimmed`: `name = btrim(name)` |                   | Tên nhóm đồ án; lưu chuỗi NFC đã cắt khoảng trắng, dài 1-100 code point (BR-08) |
| created_at  | timestamptz  | Không             |                                                                                                                           | now()             | Thời điểm tạo nhóm (UTC, BR-07)                                                 |
| updated_at  | timestamptz  | Không             | Trigger `trg_groups_set_updated_at`                                                                                     | now()             | Thời điểm sửa thông tin nhóm gần nhất (UTC, BR-07)                              |

Quyền riêng tư: Tên nhóm hiển thị cho các thành viên trong nhóm và hiển thị trên màn hình lời mời công khai (`GET /api/invitations/{token}`). Chỉ thành viên nhóm mới được xem các dữ liệu và tài nguyên bên trong nhóm.

Ràng buộc và chỉ mục theo migration:

- Trigger `trg_groups_set_updated_at` (BEFORE UPDATE) gọi `set_updated_at()`.

**Bảng 4.5: Đặc tả dữ liệu bảng `group_members`**

Bảng nối giữa `users` và `groups`, ghi nhận tư cách thành viên, vai trò và quyền hạn của từng người dùng trong một nhóm (thực thể: Thành viên nhóm).

*Module: TV1 · Migration tạo bảng: `1794574466995_init-tv1-tables.ts`*

| **Tên cột**           | **Kiểu**    | **Cho phép rỗng** | **Khóa, ràng buộc**                                                                                                                                    | **Mặc định**      | **Ý nghĩa**                                                                                                                                                                      |
|-----------------------|-------------|-------------------|--------------------------------------------------------------------------------------------------------------------------------------------------------|-------------------|----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| id                    | uuid        | Không             | Khóa chính (`pk_group_members`)                                                                                                                      | gen_random_uuid() | Mã tư cách thành viên (UUID v4)                                                                                                                                                  |
| group_id              | uuid        | Không             | Khóa ngoại `fk_group_members_group_id` → `groups.id` (`ON DELETE CASCADE`); Duy nhất cặp với `user_id` (`uq_group_members_group_id_user_id`) |                   | Nhóm tham gia                                                                                                                                                                    |
| user_id               | uuid        | Không             | Khóa ngoại `fk_group_members_user_id` → `users.id` (`ON DELETE RESTRICT`); Duy nhất cặp với `group_id` (`uq_group_members_group_id_user_id`) |                   | Người dùng là thành viên                                                                                                                                                         |
| role                  | varchar(30) | Không             | CHECK `ck_group_members_role`: `role IN ('leader', 'member')`                                                                                      | `'member'`      | Vai trò trong nhóm (`leader`: Trưởng nhóm, `member`: Thành viên nhóm)                                                                                                        |
| can_organize_meetings | boolean     | Không             |                                                                                                                                                        | false             | Quyền ủy quyền tổ chức họp (U036, TV4); Trưởng nhóm mặc nhiên có quyền (cột lưu `false`), Thành viên nhóm được Trưởng nhóm ủy quyền nhận `true`; tự mất khi rời nhóm (US-07) |
| joined_at             | timestamptz | Không             |                                                                                                                                                        | now()             | Thời điểm tham gia nhóm (UTC, BR-07)                                                                                                                                             |
| created_at            | timestamptz | Không             |                                                                                                                                                        | now()             | Thời điểm tạo dòng thành viên (UTC, BR-07)                                                                                                                                       |
| updated_at            | timestamptz | Không             | Trigger `trg_group_members_set_updated_at`                                                                                                           | now()             | Thời điểm sửa gần nhất (UTC, BR-07)                                                                                                                                              |

Quyền riêng tư: API danh sách thành viên (`GET /api/groups/{groupId}`) chỉ trả `userId`, `displayName`, `role`, `canOrganizeMeetings` và `joinedAt`. Không trả `email` của thành viên khác và không làm lộ tiêu đề, mô tả sự kiện riêng tư của thành viên (BR-02).

Ràng buộc và chỉ mục theo migration:

- Ràng buộc duy nhất `uq_group_members_group_id_user_id`: `(group_id, user_id)`.
- Chỉ mục `idx_group_members_user_id` trên `(user_id)`.
- Chỉ mục duy nhất có điều kiện `uq_group_members_one_leader_per_group` trên `(group_id)` `WHERE role = 'leader'` giới hạn mỗi nhóm có tối đa một Trưởng nhóm ở tầng CSDL; các giao dịch tạo nhóm, chuyển quyền và rời nhóm ở tầng Service giữ cho nhóm đang hoạt động luôn có Trưởng nhóm.
- Trigger `trg_group_members_set_updated_at` (BEFORE UPDATE) gọi `set_updated_at()`.
- Quy tắc xóa của khóa ngoại: `group_id` → `groups.id`: CASCADE; `user_id` → `users.id`: RESTRICT.

**Bảng 4.6: Đặc tả dữ liệu bảng `invitation_links`**

Lưu liên kết mời hiện hành của từng nhóm đồ án (thực thể: Liên kết mời); mỗi nhóm duy trì tối đa một liên kết mời còn hiệu lực.

*Module: TV1 · Migration tạo bảng: `1794574466995_init-tv1-tables.ts`*

| **Tên cột** | **Kiểu**    | **Cho phép rỗng** | **Khóa, ràng buộc**                                                                                                              | **Mặc định**      | **Ý nghĩa**                                                                                          |
|-------------|-------------|-------------------|----------------------------------------------------------------------------------------------------------------------------------|-------------------|------------------------------------------------------------------------------------------------------|
| id          | uuid        | Không             | Khóa chính (`pk_invitation_links`)                                                                                             | gen_random_uuid() | Mã dòng liên kết (UUID v4)                                                                           |
| group_id    | uuid        | Không             | Khóa ngoại `fk_invitation_links_group_id` → `groups.id` (`ON DELETE CASCADE`); Duy nhất (`uq_invitation_links_group_id`) |                   | Nhóm được mời vào; mỗi nhóm có tối đa 1 dòng liên kết mời hiện hành                                  |
| token       | text        | Không             | Duy nhất (`uq_invitation_links_token`)                                                                                         |                   | Chuỗi mã ngẫu nhiên bảo mật độ dài cao (ví dụ 32 bytes base64url) gửi trong URL mời                  |
| expires_at  | timestamptz | Không             |                                                                                                                                  |                   | Thời điểm hết hạn của liên kết, tính bằng thời điểm tạo hoặc tạo lại cộng 7 ngày (U004) |
| created_at  | timestamptz | Không             |                                                                                                                                  | now()             | Thời điểm tạo bản ghi liên kết mời của nhóm (khi tạo lại liên kết, chỉ cập nhật `token`, `expires_at` và `updated_at`, giữ nguyên `created_at`; UTC, BR-07) |
| updated_at  | timestamptz | Không             | Trigger `trg_invitation_links_set_updated_at`                                                                                  | now()             | Thời điểm sửa gần nhất (UTC, BR-07)                                                                  |

Quyền riêng tư: `token` chỉ trả cho Trưởng nhóm của nhóm đó (hoặc xuất hiện trong đường dẫn lời mời chia sẻ cho người được mời); không lộ công khai qua API danh sách thành viên hay chi tiết nhóm. Endpoint xem lời mời công khai (`GET /api/invitations/{token}`) chỉ nhận token để tra cứu và trả `groupName`, `expiresAt`, không trả `groupId`, số lượng hay danh sách thành viên nhóm.

Ràng buộc và chỉ mục theo migration:

- Ràng buộc duy nhất `uq_invitation_links_group_id`: `(group_id)`.
- Ràng buộc duy nhất `uq_invitation_links_token`: `(token)`.
- Trigger `trg_invitation_links_set_updated_at` (BEFORE UPDATE) gọi `set_updated_at()`.
- Quy tắc xóa của khóa ngoại: `group_id` → `groups.id`: CASCADE.

**Bảng 4.7: Đặc tả dữ liệu bảng `fixed_events`**

Lưu các sự kiện cố định không dời được của sinh viên như buổi học trên lớp, lịch thi, ca làm thêm hoặc việc cá nhân có giờ cố định (U011; thực thể: Sự kiện cố định).

*Module: TV2 · Migration tạo bảng: `1795016290231_create-remaining-tables.ts`*

| **Tên cột**       | **Kiểu**     | **Cho phép rỗng** | **Khóa, ràng buộc**                                                                                                                        | **Mặc định**      | **Ý nghĩa**                                                                                                                       |
|-------------------|--------------|-------------------|--------------------------------------------------------------------------------------------------------------------------------------------|-------------------|-----------------------------------------------------------------------------------------------------------------------------------|
| id                | uuid         | Không             | Khóa chính (`pk_fixed_events`)                                                                                                           | gen_random_uuid() | Mã sự kiện cố định (UUID v4)                                                                                                      |
| user_id           | uuid         | Không             | Khóa ngoại `fk_fixed_events_user_id` → `users.id` (`ON DELETE RESTRICT`)                                                             |                   | Chủ sở hữu sự kiện (sinh viên)                                                                                                    |
| title             | varchar(200) | Không             | CHECK `ck_fixed_events_title_not_empty`: `char_length(title) >= 1`; CHECK `ck_fixed_events_title_trimmed`: `title = btrim(title)` |                   | Tên sự kiện; lưu chuỗi NFC đã cắt khoảng trắng hai đầu, dài 1-200 code point (BR-08)                                              |
| kind              | varchar(30)  | Không             | CHECK `ck_fixed_events_kind`: `kind IN ('class', 'exam', 'work_shift', 'other')`                                                       | `'class'`       | Loại sự kiện (`class`: buổi học, `exam`: lịch thi, `work_shift`: ca làm thêm, `other`: việc cá nhân khác có giờ cố định)  |
| starts_at         | timestamptz  | Không             |                                                                                                                                            |                   | Thời điểm bắt đầu sự kiện (UTC, BR-07)                                                                                            |
| ends_at           | timestamptz  | Không             | CHECK `ck_fixed_events_ends_after_starts`: `ends_at > starts_at`                                                                      |                   | Thời điểm kết thúc sự kiện (UTC, hiểu theo khoảng nửa mở `[starts_at, ends_at)`, BR-01, BR-07)                                |
| location          | text         | Có                |                                                                                                                                            | NULL              | Địa điểm hoặc phòng học (tùy chọn khi tạo/sửa ở U011; nạp từ CSV nếu ô phòng học để trống tự gán `(Trực tuyến)` theo US-15 AC1) |
| notes             | text         | Có                |                                                                                                                                            | NULL              | Ghi chú thêm cho sự kiện (tùy chọn khi tạo/sửa ở U011; cho phép rỗng vì người dùng không bắt buộc nhập)                           |
| source            | varchar(30)  | Không             | CHECK `ck_fixed_events_source`: `source IN ('manual', 'ics', 'csv')`                                                                   | `'manual'`      | Nguồn nhập sự kiện (`manual`: nhập thủ công, `ics`: nạp tệp iCalendar, `csv`: nạp tệp bảng tính)                            |
| recurring_rule_id | uuid         | Có                | Khóa ngoại `fk_fixed_events_recurring_rule_id` → `recurring_rules.id` (`ON DELETE SET NULL`)                                         | NULL              | Tham chiếu đến quy tắc lặp nếu sự kiện thuộc một chuỗi lặp; NULL nếu là sự kiện đơn lẻ                                            |
| imported_file_id  | uuid         | Có                | Khóa ngoại `fk_fixed_events_imported_file_id` → `imported_files.id` (`ON DELETE SET NULL`)                                           | NULL              | Tham chiếu đến tệp đã nạp nếu sự kiện được import từ file; NULL nếu nhập thủ công                                                 |
| created_at        | timestamptz  | Không             |                                                                                                                                            | now()             | Thời điểm tạo bản ghi (UTC, BR-07)                                                                                                |
| updated_at        | timestamptz  | Không             | Trigger `trg_fixed_events_set_updated_at`                                                                                                | now()             | Thời điểm sửa bản ghi gần nhất (UTC, BR-07)                                                                                       |

Quyền riêng tư: API nhóm (tìm giờ họp chung TV4) chỉ được truy vấn ba cột `user_id`, `starts_at` và `ends_at` của `fixed_events` để xác định người bận và khoảng bận; mọi cột nội dung còn lại (`title`, `kind`, `location`, `notes`, `source`, `recurring_rule_id`, `imported_file_id`) không đọc cho luồng tìm giờ họp và không trả cho thành viên khác trong nhóm (BR-02).

Ràng buộc và chỉ mục theo migration:

- Chỉ mục `idx_fixed_events_user_id_starts_at` trên `(user_id, starts_at ASC)`.
- Chỉ mục `idx_fixed_events_recurring_rule_id` trên `(recurring_rule_id)`.
- Chỉ mục `idx_fixed_events_imported_file_id` trên `(imported_file_id)`.
- Trigger `trg_fixed_events_set_updated_at` (BEFORE UPDATE) gọi `set_updated_at()`.
- Quy tắc xóa của khóa ngoại: `user_id` → `users.id`: RESTRICT; `recurring_rule_id` → `recurring_rules.id`: SET NULL; `imported_file_id` → `imported_files.id`: SET NULL.

**Bảng 4.8: Đặc tả dữ liệu bảng `tasks`**

Lưu danh sách việc cần làm cá nhân có hạn chót do sinh viên tạo (thực thể: Việc cần làm; U012, US-09, US-12, US-13, US-14) để cấp đầu vào cho thuật toán xếp lịch của TV3.

*Module: TV2 · Migration tạo bảng: `1795016290231_create-remaining-tables.ts`*

| **Tên cột**      | **Kiểu**     | **Cho phép rỗng** | **Khóa, ràng buộc**                                                                                                          | **Mặc định**      | **Ý nghĩa**                                                                                                                                                         |
|------------------|--------------|-------------------|------------------------------------------------------------------------------------------------------------------------------|-------------------|---------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| id               | uuid         | Không             | Khóa chính (`pk_tasks`)                                                                                                    | gen_random_uuid() | Mã việc cần làm (UUID v4)                                                                                                                                           |
| user_id          | uuid         | Không             | Khóa ngoại `fk_tasks_user_id` → `users.id` (`ON DELETE RESTRICT`)                                                      |                   | Sinh viên sở hữu việc cần làm                                                                                                                                       |
| title            | varchar(200) | Không             | CHECK `ck_tasks_title_not_empty`: `char_length(title) >= 1`; CHECK `ck_tasks_title_trimmed`: `title = btrim(title)` |                   | Tên việc cần làm; lưu chuỗi NFC đã cắt khoảng trắng hai đầu, dài 1-200 code point (BR-08)                                                                           |
| due_at           | timestamptz  | Không             |                                                                                                                              |                   | Hạn chót hoàn thành bắt buộc gồm cả ngày và giờ, lưu UTC (BR-04, BR-07); cho phép lưu hạn chót đã qua so với hiện tại kèm cảnh báo `DEADLINE_PASSED` ở API (U012) |
| priority         | varchar(30)  | Không             | CHECK `ck_tasks_priority`: `priority IN ('low', 'medium', 'high')`                                                       | `'medium'`      | Mức độ ưu tiên của việc (`low`: thấp, `medium`: trung bình, `high`: cao; US-09)                                                                  |
| difficulty       | varchar(30)  | Không             | CHECK `ck_tasks_difficulty`: `difficulty IN ('easy', 'medium', 'hard')`                                                  | `'medium'`      | Mức độ khó của việc (`easy`: dễ, `medium`: trung bình, `hard`: khó; US-09)                                                                       |
| duration_minutes | integer      | Không             | CHECK `ck_tasks_duration_positive`: `duration_minutes > 0`                                                              | `60`            | Thời lượng ước tính cần để hoàn thành việc, tính theo phút; mặc định là 60 phút (1 giờ) khi người dùng xóa trống hoặc không nhập (BR-04)              |
| is_done          | boolean      | Không             |                                                                                                                              | `false`         | Trạng thái hoàn thành việc (`false`: chưa xong, `true`: đã hoàn thành; U012, US-14)                                                                             |
| created_at       | timestamptz  | Không             |                                                                                                                              | now()             | Thời điểm tạo việc (UTC, BR-07)                                                                                                                                     |
| updated_at       | timestamptz  | Không             | Trigger `trg_tasks_set_updated_at`                                                                                         | now()             | Thời điểm sửa việc gần nhất (UTC, BR-07)                                                                                                                            |

Quyền riêng tư: Việc cần làm là dữ liệu cá nhân riêng tư, không chia sẻ cho người khác trong nhóm hoặc tính vào trạng thái bận khi tìm giờ họp (BR-02).

Ràng buộc và chỉ mục theo migration:

- Chỉ mục `idx_tasks_user_id_due_at` trên `(user_id, due_at ASC)`.
- Chỉ mục `idx_tasks_user_id_is_done` trên `(user_id, is_done)`.
- Trigger `trg_tasks_set_updated_at` (BEFORE UPDATE) gọi `set_updated_at()`.
- Quy tắc xóa của khóa ngoại: `user_id` → `users.id`: RESTRICT.

**Bảng 4.9: Đặc tả dữ liệu bảng `recurring_rules`**

Lưu quy tắc lặp định kỳ cho các sự kiện lặp như lịch học hàng tuần, lặp theo thứ hoặc thuộc tính `RRULE` chuẩn RFC 5545 (thực thể: Quy tắc lặp sự kiện).

*Module: TV2 · Migration tạo bảng: `1795016290231_create-remaining-tables.ts`*

| **Tên cột**    | **Kiểu**    | **Cho phép rỗng** | **Khóa, ràng buộc**                                                                     | **Mặc định**      | **Ý nghĩa**                                                                                                                                                                  |
|----------------|-------------|-------------------|-----------------------------------------------------------------------------------------|-------------------|------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| id             | uuid        | Không             | Khóa chính (`pk_recurring_rules`)                                                     | gen_random_uuid() | Mã quy tắc lặp (UUID v4)                                                                                                                                                     |
| user_id        | uuid        | Không             | Khóa ngoại `fk_recurring_rules_user_id` → `users.id` (`ON DELETE RESTRICT`)       |                   | Sinh viên sở hữu quy tắc lặp                                                                                                                                                 |
| frequency      | varchar(30) | Không             | CHECK `ck_recurring_rules_frequency`: `frequency IN ('daily', 'weekly', 'monthly')` |                   | Chu kỳ lặp lại (`daily`: hàng ngày, `weekly`: hàng tuần, `monthly`: hàng tháng)                                                                                        |
| interval_value | integer     | Không             | CHECK `ck_recurring_rules_interval_value`: `interval_value >= 1`                   | `1`             | Bước lặp (ví dụ `1` là mỗi tuần, `2` là cách tuần / mỗi 2 tuần)                                                                                                          |
| by_weekday     | varchar(50) | Có                |                                                                                         | NULL              | Danh sách thứ trong tuần áp dụng lặp (chuỗi các mã thứ chuẩn RFC 5545 cách nhau bởi dấu phẩy, ví dụ `'MO,WE,FR'` cho Thứ 2, Thứ 4, Thứ 6; hoặc NULL nếu lặp theo ngày đơn) |
| until_at       | timestamptz | Có                |                                                                                         | NULL              | Mốc thời điểm kết thúc chuỗi lặp (lưu UTC, BR-07); NULL nếu chuỗi lặp không giới hạn bằng mốc thời gian                                                                      |
| count          | integer     | Có                | CHECK `ck_recurring_rules_count`: `count IS NULL OR count >= 1`                    | NULL              | Số lần lặp tối đa của chuỗi lặp thủ công (`NULL` nếu không giới hạn theo số lần; cận bung tối đa 150 buổi trong 24 tuần nằm ở bộ đọc `.ics`) |
| created_at     | timestamptz | Không             |                                                                                         | now()             | Thời điểm tạo quy tắc (UTC)                                                                                                                                                  |
| updated_at     | timestamptz | Không             | Trigger `trg_recurring_rules_set_updated_at`                                          | now()             | Thời điểm sửa quy tắc gần nhất (UTC)                                                                                                                                         |

Quyền riêng tư: Dữ liệu cá nhân của sinh viên, không công khai cho người khác trong nhóm (BR-02).

Ràng buộc và chỉ mục theo migration:

- Chỉ mục `idx_recurring_rules_user_id` trên `(user_id)`.
- Trigger `trg_recurring_rules_set_updated_at` (BEFORE UPDATE) gọi `set_updated_at()`.
- Quy tắc xóa của khóa ngoại: `user_id` → `users.id`: RESTRICT.

**Bảng 4.10: Đặc tả dữ liệu bảng `imported_files`**

Ghi nhận nhật ký và siêu dữ liệu của từng tệp lịch (`.ics` hoặc `.csv`) do sinh viên nạp lên hệ thống (thực thể: Nhật ký tệp nạp; US-11, US-15, U014, U015).

*Module: TV2 · Migration tạo bảng: `1795016290231_create-remaining-tables.ts`*

| **Tên cột**     | **Kiểu**     | **Cho phép rỗng** | **Khóa, ràng buộc**                                                                         | **Mặc định**      | **Ý nghĩa**                                                                                  |
|-----------------|--------------|-------------------|---------------------------------------------------------------------------------------------|-------------------|----------------------------------------------------------------------------------------------|
| id              | uuid         | Không             | Khóa chính (`pk_imported_files`)                                                          | gen_random_uuid() | Mã nhật ký tệp nạp (UUID v4)                                                                 |
| user_id         | uuid         | Không             | Khóa ngoại `fk_imported_files_user_id` → `users.id` (`ON DELETE RESTRICT`)            |                   | Sinh viên đã nạp tệp                                                                         |
| file_name       | varchar(255) | Không             |                                                                                             |                   | Tên gốc của tệp khi người dùng tải lên (ví dụ `tkb_hoc_ky_1.ics`, `lich_thi.csv`)        |
| file_format     | varchar(30)  | Không             | CHECK `ck_imported_files_format`: `file_format IN ('ics', 'csv')`                       |                   | Định dạng tệp nạp (`ics`: iCalendar, `csv`: Bảng tính)                                   |
| file_size_bytes | integer      | Không             | CHECK `ck_imported_files_size`: `file_size_bytes >= 1 AND file_size_bytes <= 5242880` |                   | Dung lượng tệp tính bằng byte (tối đa đúng 5.242.880 byte theo BR-05)                        |
| total_events    | integer      | Không             | CHECK `ck_imported_files_total_events`: `total_events >= 0`                            | `0`             | Tổng số sự kiện cố định được phân tích và lưu thành công vào CSDL từ tệp này                 |
| status          | varchar(30)  | Không             | CHECK `ck_imported_files_status`: `status IN ('success', 'failed')`                     | `'success'`     | Trạng thái xử lý tệp (`success`: thành công, `failed`: thất bại; dự phòng cho xử lý nền) |
| created_at      | timestamptz  | Không             |                                                                                             | now()             | Thời điểm sinh viên nạp tệp vào hệ thống (UTC, BR-07)                                        |
| updated_at      | timestamptz  | Không             | Trigger `trg_imported_files_set_updated_at`                                               | now()             | Thời điểm sửa bản ghi gần nhất (UTC, BR-07)                                                  |

Quyền riêng tư: Dữ liệu nhật ký cá nhân của tài khoản sinh viên, không chia sẻ cho người khác trong nhóm (BR-02).

Ràng buộc và chỉ mục theo migration:

- Chỉ mục `idx_imported_files_user_id_created_at` trên `(user_id, created_at DESC)`.
- Trigger `trg_imported_files_set_updated_at` (BEFORE UPDATE) gọi `set_updated_at()`.
- Quy tắc xóa của khóa ngoại: `user_id` → `users.id`: RESTRICT.

**Bảng 4.11: Đặc tả dữ liệu bảng `schedule_proposals`**

Lưu các lượt đề xuất do hệ thống tính ra: đề xuất xếp lịch (US-17), khung giờ bù (US-20) hoặc tái xếp lịch (US-21). Các khung thuộc lượt đề xuất là những bản ghi `study_slots` có `status = 'proposed'` trỏ về bảng này (thực thể: Lượt đề xuất xếp lịch).

*Module: TV3 · Migration tạo bảng: `1795016290231_create-remaining-tables.ts`*

| **Tên cột**    | **Kiểu**    | **Cho phép rỗng** | **Khóa, ràng buộc**                                                                                                                                                                                 | **Mặc định**      | **Ý nghĩa**                                                                                                                                                                                                                      |
|----------------|-------------|-------------------|-----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|-------------------|----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| id             | uuid        | Không             | Khóa chính (`pk_schedule_proposals`)                                                                                                                                                              | gen_random_uuid() | Mã lượt đề xuất                                                                                                                                                                                                                  |
| user_id        | uuid        | Không             | Khóa ngoại `fk_schedule_proposals_user_id` → `users.id` (`ON DELETE RESTRICT`)                                                                                                                |                   | Sinh viên nhận đề xuất                                                                                                                                                                                                           |
| kind           | varchar(30) | Không             | CHECK `ck_schedule_proposals_kind`: `kind IN ('auto_plan', 'makeup', 'replan')`                                                                                                                 |                   | Loại đề xuất (`auto_plan`: bấm "Xếp lịch", US-17; `makeup`: khung giờ bù, US-20; `replan`: tái xếp khi có việc phát sinh, US-21)                                                                                           |
| status         | varchar(30) | Không             | CHECK `ck_schedule_proposals_status`: `status IN ('pending', 'accepted', 'rejected', 'outdated')`                                                                                               | `'pending'`     | Trạng thái lượt đề xuất (`pending`: đang chờ; `accepted`: đã chấp nhận hoặc đã chọn khung bù; `rejected`: sinh viên từ chối; `outdated`: lịch đã đổi hoặc có khung đã qua giờ bắt đầu nên cần tính lại) |
| missed_slot_id | uuid        | Có                | Khóa ngoại `fk_schedule_proposals_missed_slot_id` → `study_slots.id` (`ON DELETE CASCADE`); CHECK `ck_schedule_proposals_missed_slot`: `(kind = 'makeup') = (missed_slot_id IS NOT NULL)` | NULL              | Khung "Bỏ lỡ" cần bù. Chỉ có ở đề xuất `makeup`, các loại khác để rỗng                                                                                                                                                         |
| created_at     | timestamptz | Không             |                                                                                                                                                                                                     | now()             | Thời điểm tạo bản ghi đề xuất (UTC, BR-07); phạm vi 7 ngày xếp lịch được thuật toán tính từ thời điểm hiện tại truyền vào (`now`) trên lưới 15 phút |
| updated_at     | timestamptz | Không             | Trigger `trg_schedule_proposals_set_updated_at`                                                                                                                                                   | now()             | Thời điểm đổi trạng thái gần nhất (UTC)                                                                                                                                                                                          |

Quyền riêng tư: Dữ liệu cá nhân, chỉ chủ tài khoản (`user_id`) đọc được; không trả cho thành viên khác trong nhóm (BR-02).

Ràng buộc và chỉ mục theo migration:

- Chỉ mục duy nhất có điều kiện `uq_schedule_proposals_user_id_pending` trên `(user_id)` `WHERE status = 'pending'`.
- Chỉ mục `idx_schedule_proposals_user_id` trên `(user_id)`.
- Chỉ mục `idx_schedule_proposals_missed_slot_id` trên `(missed_slot_id)`.
- Migration thêm cột `missed_slot_id` bằng `ALTER TABLE` sau khi tạo `study_slots` (khóa ngoại vòng, xem mục 4.1); ràng buộc `ck_schedule_proposals_missed_slot` giữ điều kiện `(kind = 'makeup') = (missed_slot_id IS NOT NULL)`.
- Trigger `trg_schedule_proposals_set_updated_at` (BEFORE UPDATE) gọi `set_updated_at()`.
- Quy tắc xóa của khóa ngoại: `user_id` → `users.id`: RESTRICT; `missed_slot_id` → `study_slots.id`: CASCADE.

**Bảng 4.12: Đặc tả dữ liệu bảng `study_slots`**

Lưu từng khung giờ học của sinh viên cho một việc cần làm ở các trạng thái đề xuất đang chờ, "Đã xếp", "Đã học" hoặc "Bỏ lỡ" (thực thể: Khung giờ học đề xuất).

*Module: TV3 · Migration tạo bảng: `1795016290231_create-remaining-tables.ts`*

| **Tên cột**      | **Kiểu**    | **Cho phép rỗng** | **Khóa, ràng buộc**                                                                                                                                                                               | **Mặc định**      | **Ý nghĩa**                                                                                                                                                              |
|------------------|-------------|-------------------|---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|-------------------|--------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| id               | uuid        | Không             | Khóa chính (`pk_study_slots`)                                                                                                                                                                   | gen_random_uuid() | Mã khung giờ học                                                                                                                                                         |
| user_id          | uuid        | Không             | Khóa ngoại `fk_study_slots_user_id` → `users.id` (`ON DELETE RESTRICT`)                                                                                                                     |                   | Chủ khung giờ học                                                                                                                                                        |
| task_id          | uuid        | Có                | Khóa ngoại `fk_study_slots_task_id` → `tasks.id` (`ON DELETE SET NULL`)                                                                                                                     | NULL              | Việc cần làm của khung. Cho phép rỗng vì khung "Đã học" và "Bỏ lỡ" được giữ khi việc bị xóa để còn thống kê                         |
| proposal_id      | uuid        | Có                | Khóa ngoại `fk_study_slots_proposal_id` → `schedule_proposals.id` (`ON DELETE SET NULL`); CHECK `ck_study_slots_proposal_required`: `status <> 'proposed' OR proposal_id IS NOT NULL` | NULL              | Lượt đề xuất đã tạo ra khung. Khung đang chờ bắt buộc có; khung đã chấp nhận giữ lại để truy vết                                                                         |
| replaces_slot_id | uuid        | Có                | Khóa ngoại `fk_study_slots_replaces_slot_id` → `study_slots.id` (`ON DELETE SET NULL`)                                                                                                      | NULL              | Chỉ dùng ở khung đề xuất của lượt `replan`: khung cũ sẽ bị dời. Khi sinh viên xác nhận, khung cũ bị xóa và khung này thành "Đã xếp"               |
| status           | varchar(30) | Không             | CHECK `ck_study_slots_status`: `status IN ('proposed', 'scheduled', 'studied', 'missed')`                                                                                                     | `'proposed'`    | Trạng thái khung: `proposed` (Đề xuất), `scheduled` (Đã xếp), `studied` (Đã học), `missed` (Bỏ lỡ)                                                                                                                   |
| starts_at        | timestamptz | Không             |                                                                                                                                                                                                   |                   | Thời điểm bắt đầu (UTC, BR-07)                                                                                                                                           |
| ends_at          | timestamptz | Không             | CHECK `ck_study_slots_ends_after_starts`: `ends_at > starts_at`; CHECK `ck_study_slots_max_2_hours`: `ends_at - starts_at <= interval '2 hours'`                                        |                   | Thời điểm kết thúc (UTC, nửa mở `[starts_at, ends_at)`, BR-01, BR-07). Mỗi khung dài tối đa 2 giờ (khung giờ bù không dài hơn khung bị lỡ) |
| created_at       | timestamptz | Không             |                                                                                                                                                                                                   | now()             | Thời điểm tạo (UTC)                                                                                                                                                      |
| updated_at       | timestamptz | Không             | Trigger `trg_study_slots_set_updated_at`                                                                                                                                                        | now()             | Thời điểm sửa gần nhất (UTC)                                                                                                                                             |

Quyền riêng tư: Toàn bộ bảng là dữ liệu cá nhân. Không trả cho thành viên khác trong nhóm và không tính là bận khi tìm giờ họp (BR-02). TV5 đọc các khung đã xác nhận của chính người đang đăng nhập trong `study_slots` để tính giờ thực tế (`studied`) và giờ dự kiến (`plannedMinutes` gồm `scheduled`, `studied`, và `missed` chưa có buổi bù đã xác nhận), đồng thời kết hợp tên việc từ `tasks` thuộc cùng người dùng để phân bổ theo đề tài (`topics`, US-33).

Ràng buộc và chỉ mục theo migration:

- Chỉ mục `idx_study_slots_user_id_starts_at` trên `(user_id, starts_at)`.
- Chỉ mục `idx_study_slots_task_id` trên `(task_id)`.
- Chỉ mục `idx_study_slots_proposal_id` trên `(proposal_id)`.
- Chỉ mục `idx_study_slots_replaces_slot_id` trên `(replaces_slot_id)`.
- `ck_study_slots_proposal_required`: `status <> 'proposed' OR proposal_id IS NOT NULL`; `ck_study_slots_max_2_hours`: `ends_at - starts_at <= interval '2 hours'`.
- Trigger `trg_study_slots_set_updated_at` (BEFORE UPDATE) gọi `set_updated_at()`.
- Quy tắc xóa của khóa ngoại: `user_id` → `users.id`: RESTRICT; `task_id` → `tasks.id`: SET NULL; `proposal_id` → `schedule_proposals.id`: SET NULL; `replaces_slot_id` → `study_slots.id`: SET NULL.

**Bảng 4.13: Đặc tả dữ liệu bảng `meeting_proposals`**

Lưu đề xuất buổi họp nhóm do Người tổ chức họp tạo sau khi tìm giờ rảnh chung, ghi nhận khung giờ đã chọn để gửi lời mời đến các thành viên (US-23, U031, U032).

*Module: TV4 · Migration tạo bảng: `1795016290231_create-remaining-tables.ts`*

| **Tên cột**       | **Kiểu**     | **Cho phép rỗng** | **Khóa, ràng buộc**                                                                                                                                  | **Mặc định**      | **Ý nghĩa**                                                                                                 |
|-------------------|--------------|-------------------|------------------------------------------------------------------------------------------------------------------------------------------------------|-------------------|-------------------------------------------------------------------------------------------------------------|
| id                | uuid         | Không             | Khóa chính (`pk_meeting_proposals`)                                                                                                                | gen_random_uuid() | Mã đề xuất buổi họp                                                                                         |
| group_id          | uuid         | Không             | Khóa ngoại `fk_meeting_proposals_group_id` → `groups.id` (`ON DELETE CASCADE`)                                                                 |                   | Nhóm tổ chức buổi họp; khi nhóm bị xóa thì xóa toàn bộ đề xuất                               |
| organizer_user_id | uuid         | Không             | Khóa ngoại `fk_meeting_proposals_organizer_user_id` → `users.id` (`ON DELETE RESTRICT`)                                                        |                   | Người tổ chức họp tạo đề xuất (Trưởng nhóm hoặc Thành viên được ủy quyền theo U036)                         |
| title             | varchar(200) | Không             | CHECK `ck_meeting_proposals_title_not_empty`: `char_length(title) >= 1`; CHECK `ck_meeting_proposals_title_trimmed`: `title = btrim(title)` |                   | Tên buổi họp; lưu chuỗi NFC đã cắt khoảng trắng, tối đa 200 code point (BR-08)                              |
| starts_at         | timestamptz  | Không             |                                                                                                                                                      |                   | Thời điểm bắt đầu buổi họp đề xuất (UTC, BR-07)                                                             |
| ends_at           | timestamptz  | Không             | CHECK `ck_meeting_proposals_ends_after_starts`: `ends_at > starts_at`                                                                           |                   | Thời điểm kết thúc buổi họp đề xuất (UTC, hiểu theo khoảng nửa mở `[starts_at, ends_at)`, BR-01, BR-07) |
| status            | varchar(30)  | Không             | CHECK `ck_meeting_proposals_status`: `status IN ('open', 'confirmed', 'cancelled')`                                                              | `'open'`        | Trạng thái đề xuất: `open` (đang chờ phản hồi), `confirmed` (đã xác nhận), `cancelled` (đã hủy)       |
| location          | text         | Có                |                                                                                                                                                      | NULL              | Địa điểm họp (tùy chọn; cho phép rỗng vì người tổ chức không bắt buộc nhập)                                 |
| notes             | text         | Có                |                                                                                                                                                      | NULL              | Ghi chú thêm cho buổi họp (tùy chọn; cho phép rỗng)                                                         |
| created_at        | timestamptz  | Không             |                                                                                                                                                      | now()             | Thời điểm tạo (UTC)                                                                                         |
| updated_at        | timestamptz  | Không             | Trigger `trg_meeting_proposals_set_updated_at`                                                                                                     | now()             | Thời điểm sửa gần nhất (UTC)                                                                                |

Quyền riêng tư: Bảng chỉ lưu thông tin chung của buổi họp (kể cả địa điểm hoặc liên kết họp) do Người tổ chức họp nhập vào, không chứa dữ liệu lịch cá nhân của thành viên. Trưởng nhóm hoặc Người tổ chức họp xem được toàn bộ trạng thái phản hồi của nhóm, còn thành viên thường chỉ xem thông tin của đề xuất và trạng thái phản hồi của chính mình. Dữ liệu lịch cá nhân dùng để tìm giờ họp chỉ truy vấn `user_id`, `starts_at`, `ends_at` từ `fixed_events` (BR-02).

Ràng buộc và chỉ mục theo migration:

- Chỉ mục `idx_meeting_proposals_group_id_starts_at` trên `(group_id, starts_at)`.
- Chỉ mục `idx_meeting_proposals_organizer_user_id` trên `(organizer_user_id)`.
- Trigger `trg_meeting_proposals_set_updated_at` (BEFORE UPDATE) gọi `set_updated_at()`.
- Quy tắc xóa của khóa ngoại: `group_id` → `groups.id`: CASCADE; `organizer_user_id` → `users.id`: RESTRICT.

**Bảng 4.14: Đặc tả dữ liệu bảng `meeting_invitations`**

Bảng nối giữa `meeting_proposals` và `users`, lưu lời mời gửi tới từng thành viên nhóm cho một đề xuất buổi họp cùng trạng thái phản hồi (U032, U033, U034, U036).

*Module: TV4 · Migration tạo bảng: `1795016290231_create-remaining-tables.ts`*

| **Tên cột**         | **Kiểu**    | **Cho phép rỗng** | **Khóa, ràng buộc**                                                                                                                                                                                               | **Mặc định**      | **Ý nghĩa**                                                                                                                                                 |
|---------------------|-------------|-------------------|-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|-------------------|-------------------------------------------------------------------------------------------------------------------------------------------------------------|
| id                  | uuid        | Không             | Khóa chính (`pk_meeting_invitations`)                                                                                                                                                                           | gen_random_uuid() | Mã lời mời                                                                                                                                                  |
| meeting_proposal_id | uuid        | Không             | Khóa ngoại `fk_meeting_invitations_meeting_proposal_id` → `meeting_proposals.id` (`ON DELETE CASCADE`); Duy nhất `uq_meeting_invitations_meeting_proposal_id_user_id`: `(meeting_proposal_id, user_id)` |                   | Đề xuất buổi họp liên kết; khi đề xuất bị xóa thì xóa toàn bộ lời mời                                                                                       |
| user_id             | uuid        | Không             | Khóa ngoại `fk_meeting_invitations_user_id` → `users.id` (`ON DELETE RESTRICT`)                                                                                                                             |                   | Thành viên được mời; dùng RESTRICT vì tài khoản không bị xóa trong phạm vi hiện tại                                                                         |
| status              | varchar(30) | Không             | CHECK `ck_meeting_invitations_status`: `status IN ('pending', 'accepted', 'declined', 'superseded')`                                                                                                          | `'pending'`     | Trạng thái lời mời: `pending` (chờ phản hồi), `accepted` (đã chấp nhận), `declined` (đã từ chối), `superseded` (đã thay thế bởi đề xuất mới, U032) |
| responded_at        | timestamptz | Có                |                                                                                                                                                                                                                   | NULL              | Thời điểm thành viên phản hồi lần cuối (UTC); NULL khi chưa phản hồi                                                                                        |
| created_at          | timestamptz | Không             |                                                                                                                                                                                                                   | now()             | Thời điểm tạo lời mời (UTC)                                                                                                                                 |
| updated_at          | timestamptz | Không             | Trigger `trg_meeting_invitations_set_updated_at`                                                                                                                                                                | now()             | Thời điểm sửa gần nhất (UTC)                                                                                                                                |

Quyền riêng tư: Không có cột dữ liệu lịch cá nhân; danh sách đầy đủ trạng thái phản hồi từng thành viên chỉ trả cho Trưởng nhóm hoặc Người tổ chức họp (`all`), trong khi thành viên được mời chỉ nhận phạm vi lời mời của chính mình (`self`) nếu còn là thành viên hợp lệ của nhóm. Danh sách phản hồi không trả tên sự kiện cá nhân (BR-02).

Ràng buộc và chỉ mục theo migration:

- Ràng buộc duy nhất `uq_meeting_invitations_meeting_proposal_id_user_id`: `(meeting_proposal_id, user_id)`.
- Chỉ mục `idx_meeting_invitations_meeting_proposal_id` trên `(meeting_proposal_id)`.
- Chỉ mục `idx_meeting_invitations_user_id` trên `(user_id)`.
- Trigger `trg_meeting_invitations_set_updated_at` (BEFORE UPDATE) gọi `set_updated_at()`.
- Quy tắc xóa của khóa ngoại: `meeting_proposal_id` → `meeting_proposals.id`: CASCADE; `user_id` → `users.id`: RESTRICT.

**Bảng 4.15: Đặc tả dữ liệu bảng `reminders`**

Lưu lịch nhắc việc cá nhân gắn với một việc cần làm sắp đến hạn cùng thời điểm dự kiến gửi nhắc (U035).

*Module: TV4 · Migration tạo bảng: `1795016290231_create-remaining-tables.ts`*

| **Tên cột** | **Kiểu**    | **Cho phép rỗng** | **Khóa, ràng buộc**                                                         | **Mặc định**      | **Ý nghĩa**                                                                                                                      |
|-------------|-------------|-------------------|-----------------------------------------------------------------------------|-------------------|----------------------------------------------------------------------------------------------------------------------------------|
| id          | uuid        | Không             | Khóa chính (`pk_reminders`)                                               | gen_random_uuid() | Mã nhắc việc                                                                                                                     |
| task_id     | uuid        | Không             | Khóa ngoại `fk_reminders_task_id` → `tasks.id` (`ON DELETE CASCADE`)  |                   | Việc cần làm được nhắc; khi việc bị xóa thì xóa toàn bộ nhắc việc liên quan |
| user_id     | uuid        | Không             | Khóa ngoại `fk_reminders_user_id` → `users.id` (`ON DELETE RESTRICT`) |                   | Chủ sở hữu nhắc việc (người được nhắc)                                                                                           |
| remind_at   | timestamptz | Không             |                                                                             |                   | Thời điểm gửi thông báo nhắc (UTC, BR-07); hệ thống tính từ `tasks.due_at` trừ đi khoảng thời gian trước hạn                   |
| is_sent     | boolean     | Không             |                                                                             | false             | Đã gửi thông báo chưa: `false` (chờ gửi), `true` (đã gửi)                                                                    |
| created_at  | timestamptz | Không             |                                                                             | now()             | Thời điểm tạo nhắc việc (UTC)                                                                                                    |
| updated_at  | timestamptz | Không             | Trigger `trg_reminders_set_updated_at`                                    | now()             | Thời điểm sửa gần nhất (UTC)                                                                                                     |

Quyền riêng tư: `remind_at` và trạng thái nhắc việc là dữ liệu cá nhân, chỉ trả cho chủ sở hữu (`user_id`), không trả cho thành viên khác trong nhóm (BR-02). Tên việc lấy từ `tasks.title`, không lưu lại ở bảng này; trường hợp việc bị xóa thì nhắc việc cũng bị xóa theo CASCADE nên không để lại bản ghi nhắc việc thừa.

Ràng buộc và chỉ mục theo migration:

- Chỉ mục `idx_reminders_user_id_remind_at` trên `(user_id, remind_at)`.
- Chỉ mục `idx_reminders_task_id` trên `(task_id)`.
- Trigger `trg_reminders_set_updated_at` (BEFORE UPDATE) gọi `set_updated_at()`.
- Quy tắc xóa của khóa ngoại: `task_id` → `tasks.id`: CASCADE; `user_id` → `users.id`: RESTRICT.

**Bảng 4.16: Đặc tả dữ liệu bảng `kanban_cards`**

Lưu các thẻ công việc trên bảng Kanban 3 cột cố định (`Cần làm`, `Đang làm`, `Đã xong`) của một nhóm đồ án (thực thể: Thẻ Kanban; `U041`-`U044`, `U046`). Thẻ Kanban lưu tên thẻ, hạn chót gồm ngày và giờ, người tạo và tối đa một người được giao; không có thời lượng ước tính (`BR-04`), không có mô tả riêng và không lưu thứ tự kéo thả thủ công (`position`).

*Module: TV5 · Migration tạo bảng: `1795016290231_create-remaining-tables.ts`*

| **Tên cột**         | **Kiểu**     | **Cho phép rỗng** | **Khóa, ràng buộc**                                                                                                                        | **Mặc định**      | **Ý nghĩa**                                                                                                                                                                                                              |
|---------------------|--------------|-------------------|--------------------------------------------------------------------------------------------------------------------------------------------|-------------------|--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| id                  | uuid         | Không             | Khóa chính (`pk_kanban_cards`)                                                                                                           | gen_random_uuid() | Mã thẻ Kanban (UUID v4)                                                                                                                                                                                                  |
| group_id            | uuid         | Không             | Khóa ngoại `fk_kanban_cards_group_id` → `groups.id` (`ON DELETE CASCADE`)                                                            |                   | Nhóm sở hữu thẻ; khi thành viên cuối cùng rời nhóm (`U007`), xóa nhóm sẽ tự động xóa toàn bộ thẻ thuộc nhóm                                                                                                            |
| title               | varchar(200) | Không             | CHECK `ck_kanban_cards_title_not_empty`: `char_length(title) >= 1`; CHECK `ck_kanban_cards_title_trimmed`: `title = btrim(title)` |                   | Tên thẻ Kanban; lưu chuỗi Unicode chuẩn hóa NFC đã cắt khoảng trắng hai đầu, dài 1-200 code point (`BR-08`)                                                                                                            |
| status              | varchar(30)  | Không             | CHECK `ck_kanban_cards_status`: `status IN ('todo', 'in_progress', 'done')`                                                            | `'todo'`        | Cột trạng thái cố định của thẻ (`todo`: Cần làm, `in_progress`: Đang làm, `done`: Đã xong); thẻ mới tạo luôn vào cột `Cần làm` (`U041`, `U042`)                                                     |
| due_at              | timestamptz  | Không             |                                                                                                                                            |                   | Hạn chót của thẻ gồm cả ngày và giờ, lưu UTC (`BR-04`, `BR-07`); cho phép lưu hạn chót đã qua kèm cảnh báo ở API (`U041`, `U046`)                                                                                |
| created_by_user_id  | uuid         | Không             | Khóa ngoại `fk_kanban_cards_created_by_user_id` → `users.id` (`ON DELETE RESTRICT`)                                                  |                   | Sinh viên đã tạo thẻ (quy tắc đặt tên `_user_id` cho khóa ngoại tham chiếu bảng `users` xem Bảng 4.2); dùng kiểm tra quyền sửa/xóa (`U046`). Nếu người tạo rời nhóm, thẻ giữ lại trên bảng để Trưởng nhóm quản lý                                 |
| assigned_to_user_id | uuid         | Có                | Khóa ngoại `fk_kanban_cards_assigned_to_user_id` → `users.id` (`ON DELETE RESTRICT`)                                                 | NULL              | Thành viên nhóm được giao phụ trách thẻ (`U043`). Cho phép `NULL` vì thẻ mới mặc định chưa giao (`U041`), Trưởng nhóm có thể bỏ giao (`U043`) và tự động đặt về `NULL` khi người được giao rời nhóm (`U007`) |
| created_at          | timestamptz  | Không             |                                                                                                                                            | now()             | Thời điểm tạo thẻ (UTC, `BR-07`); làm tiêu chí sắp xếp phụ khi hai thẻ trùng `due_at` (thẻ tạo trước nằm trên theo `U041`, `U042`)                                                                               |
| updated_at          | timestamptz  | Không             | Trigger `trg_kanban_cards_set_updated_at`                                                                                                | now()             | Thời điểm sửa thẻ gần nhất (UTC, `BR-07`); cập nhật tự động qua trigger dùng chung `set_updated_at()`                                                                                                                |

Quyền riêng tư: Thẻ Kanban là dữ liệu dùng chung trong phạm vi nhóm (`group_id`); chỉ các thành viên hiện tại của nhóm đó mới được xem và thao tác (`403 FORBIDDEN` ở tầng API với người ngoài nhóm, `U041`-`U044`, `U046`). API trả hai trường `createdByDisplayName` và `assignedToDisplayName` (lấy từ `users.display_name`), không trả `email`, `password_hash`, hay lịch và việc cá nhân (`fixed_events`, `tasks`, `study_slots`) của bất kỳ thành viên nào (`BR-02`). Quyền giao/bỏ giao thẻ (`U043`) và sửa/xóa thẻ của người khác (`U046`) kiểm tra theo `role = 'leader'` trong `group_members` tại API, không chỉ ẩn nút ở giao diện. Chức năng thống kê giờ học tuần (`US-33`, `U045`) đọc `study_slots` và `tasks` của riêng người dùng đang đăng nhập (`plannedMinutes`, `minutes`, `topics`), không chia sẻ sang thành viên khác (`BR-02`); riêng phần `kanban` chỉ đọc từ `kanban_cards` khi người gọi là thành viên hiện tại của `groupId` được chọn.

Ràng buộc và chỉ mục theo migration:

- Chỉ mục `idx_kanban_cards_group_id_due_at_created_at` trên `(group_id, due_at ASC, created_at ASC)`.
- Chỉ mục `idx_kanban_cards_created_by_user_id` trên `(created_by_user_id)`.
- Chỉ mục `idx_kanban_cards_assigned_to_user_id` trên `(assigned_to_user_id)`.
- Trigger `trg_kanban_cards_set_updated_at` (BEFORE UPDATE) gọi `set_updated_at()`.
- Quy tắc xóa của khóa ngoại: `group_id` → `groups.id`: CASCADE; `created_by_user_id` → `users.id`: RESTRICT; `assigned_to_user_id` → `users.id`: RESTRICT.

**Bảng 4.17: Đặc tả dữ liệu bảng `notifications`**

Lưu thông báo hiển thị trên chuông thông báo trong ứng dụng cho từng người dùng, phát sinh từ ba nguồn: việc cần làm sắp đến hạn (`task_due`), sự kiện cố định sắp diễn ra (`event_upcoming`) hoặc buổi họp nhóm sắp diễn ra (`meeting_upcoming`) tại hai mốc 24 giờ và 1 giờ trước hạn (`US-28`, `U035`).

*Module: TV4 · Migration tạo bảng: `1796486731791_create-notifications-table.ts`*

| **Tên cột** | **Kiểu** | **Cho phép rỗng** | **Khóa, ràng buộc** | **Mặc định** | **Ý nghĩa** |
|-------------|----------|-------------------|---------------------|--------------|-------------|
| id | uuid | Không | Khóa chính (`pk_notifications`) | gen_random_uuid() | Mã thông báo (UUID v4) |
| user_id | uuid | Không | Khóa ngoại `fk_notifications_user_id` → `users.id` (`ON DELETE RESTRICT`) | | Chủ sở hữu tài khoản nhận thông báo |
| title | varchar(200) | Không | CHECK `ck_notifications_title_not_empty`: `char_length(title) >= 1`; CHECK `ck_notifications_title_trimmed`: `title = btrim(title)` | | Tiêu đề thông báo; lưu chuỗi NFC đã cắt khoảng trắng hai đầu, dài 1-200 code point (`BR-08`) |
| message | text | Không | CHECK `ck_notifications_message_not_empty`: `char_length(btrim(message)) >= 1` | | Nội dung chi tiết thông báo (không cho phép rỗng sau khi cắt khoảng trắng) |
| type | varchar(30) | Không | CHECK `ck_notifications_type`: `type IN ('task_due', 'event_upcoming', 'meeting_upcoming')` | | Phân loại thông báo hiển thị trên chuông thông báo |
| source_type | varchar(30) | Có | CHECK `ck_notifications_source_type`: `source_type IS NULL OR source_type IN ('task', 'fixed_event', 'meeting')` | NULL | Loại thực thể nguồn phát sinh thông báo |
| source_id | uuid | Có | | NULL | Mã định danh của thực thể nguồn (`task.id`, `fixed_event.id` hoặc `meeting_proposal.id`) |
| reminder_offset_minutes | integer | Có | CHECK `ck_notifications_offset_minutes`: `reminder_offset_minutes IS NULL OR reminder_offset_minutes IN (60, 1440)` | NULL | Mốc thời gian nhắc trước hạn tính bằng phút (`1440` ứng với 24 giờ, `60` ứng với 1 giờ) |
| target_at | timestamptz | Có | | NULL | Thời điểm mục tiêu của sự kiện, hạn chót việc cần làm hoặc giờ bắt đầu buổi họp (UTC, `BR-07`) |
| is_read | boolean | Không | | `false` | Trạng thái người dùng đã đọc thông báo chưa |
| created_at | timestamptz | Không | | now() | Thời điểm tạo thông báo (UTC, `BR-07`) |
| updated_at | timestamptz | Không | Trigger `trg_notifications_set_updated_at` | now() | Thời điểm cập nhật gần nhất (UTC, `BR-07`) |

Quyền riêng tư: Toàn bộ thông báo là dữ liệu cá nhân theo `user_id` lấy từ phiên đăng nhập; API chỉ trả và cho phép đánh dấu đã đọc đúng các bản ghi thuộc về chủ sở hữu tài khoản, không chia sẻ sang thành viên khác (`BR-02`).

Ràng buộc và chỉ mục theo migration:

- Chỉ mục `idx_notifications_user_id_created_at` trên `(user_id, created_at DESC, id DESC)`.
- Chỉ mục một phần `idx_notifications_user_id_unread` trên `(user_id, is_read) WHERE is_read = false`.
- Chỉ mục duy nhất một phần `uq_notifications_dedupe` trên `(user_id, source_type, source_id, reminder_offset_minutes, target_at)` khi cả bốn cột `source_type`, `source_id`, `reminder_offset_minutes`, `target_at` đều khác `NULL` (chống sinh thông báo trùng lặp).
- Trigger `trg_notifications_set_updated_at` (BEFORE UPDATE) gọi `set_updated_at()`.
- Quy tắc xóa của khóa ngoại: `user_id` → `users.id`: RESTRICT.

#### 4.2.4 Tổng hợp chỉ mục

Mọi cột khóa ngoại đều được lập chỉ mục hoặc đứng đầu một chỉ mục hoặc ràng buộc duy nhất để tăng tốc truy vấn lịch theo khoảng thời gian, danh sách nhóm của người dùng, nhắc việc hoặc thông báo đến hạn và bảng Kanban theo hạn chót. Ba tệp migration định nghĩa tổng cộng 28 chỉ mục (`CREATE [UNIQUE] INDEX`) và 5 ràng buộc `UNIQUE`, phân bổ theo 5 phân hệ tại Bảng 4.18 (chi tiết định nghĩa cột nằm tại mục 4.2.3).

**Bảng 4.18: Tổng hợp chỉ mục và ràng buộc duy nhất theo phân hệ**

| **Phân hệ** | **Số chỉ mục** | **Số `UNIQUE`** | **Danh sách chỉ mục và ràng buộc duy nhất** |
| :---: | :---: | :---: | :--- |
| TV1 | 2 | 4 | **Chỉ mục:** `idx_group_members_user_id`, `uq_group_members_one_leader_per_group` (partial).<br>**UNIQUE:** `uq_users_email`, `uq_group_members_group_id_user_id`, `uq_invitation_links_group_id`, `uq_invitation_links_token`. |
| TV2 | 7 | 0 | **Chỉ mục:** `idx_recurring_rules_user_id`, `idx_imported_files_user_id_created_at`, `idx_fixed_events_user_id_starts_at`, `idx_fixed_events_recurring_rule_id`, `idx_fixed_events_imported_file_id`, `idx_tasks_user_id_due_at`, `idx_tasks_user_id_is_done`. |
| TV3 | 7 | 0 | **Chỉ mục:** `uq_schedule_proposals_user_id_pending` (partial), `idx_schedule_proposals_user_id`, `idx_study_slots_user_id_starts_at`, `idx_study_slots_task_id`, `idx_study_slots_proposal_id`, `idx_study_slots_replaces_slot_id`, `idx_schedule_proposals_missed_slot_id`. |
| TV4 | 9 | 1 | **Chỉ mục:** `idx_meeting_proposals_group_id_starts_at`, `idx_meeting_proposals_organizer_user_id`, `idx_meeting_invitations_meeting_proposal_id`, `idx_meeting_invitations_user_id`, `idx_reminders_user_id_remind_at`, `idx_reminders_task_id`, `idx_notifications_user_id_created_at`, `idx_notifications_user_id_unread` (partial), `uq_notifications_dedupe` (partial).<br>**UNIQUE:** `uq_meeting_invitations_meeting_proposal_id_user_id`. |
| TV5 | 3 | 0 | **Chỉ mục:** `idx_kanban_cards_group_id_due_at_created_at`, `idx_kanban_cards_created_by_user_id`, `idx_kanban_cards_assigned_to_user_id`. |
| **Tổng** | **28** | **5** | Tổng cộng 33 chỉ mục và ràng buộc duy nhất trên toàn CSDL. |

## 5. Thiết kế giao diện người dùng

Giao diện StudySync phục vụ sinh viên đại học, ưu tiên thao tác nhanh và đọc lịch rõ ràng. Mọi màn hình dùng chung một hệ thống thiết kế (Design System) lấy từ nguyên mẫu Figma của nhóm và cài đặt trong cấu hình Tailwind CSS ở frontend.

### 5.1 Nguyên tắc thiết kế và hệ thống giao diện

Tệp `frontend/tailwind.config.js` khai báo hệ thống màu thành các biến ngữ nghĩa (Design Token) trong nhóm `brand`. Mỗi biến gắn với một vai trò hiển thị cố định cho các phân hệ dùng chung (xem Bảng 5.1).

**Bảng 5.1: Bảng màu ngữ nghĩa của StudySync**

| **Biến màu** | **Mã màu** | **Vai trò hiển thị** |
| :--- | :--- | :--- |
| `brand.primary` | `#0754D8` | Hành động chính, nút bấm, biểu tượng đang chọn |
| `brand.hover` | `#083C98` | Trạng thái di chuột của nút bấm và liên kết chính |
| `brand.navy` | `#10264C` | Chữ đậm, tiêu đề chính |
| `brand.slate` | `#294873` | Tiêu đề thứ cấp, viền nhấn |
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

Bảng 5.2 quy định kiểu chữ, hình khối và bố cục.

**Bảng 5.2: Quy chuẩn kiểu chữ, hình khối và bố cục**

| **Thành phần** | **Quy chuẩn** |
| :--- | :--- |
| Phông tiêu đề | Zalando Sans Expanded (tiêu đề trang, tiêu đề phân hệ) |
| Phông nội dung | Josefin Sans (nội dung, biểu mẫu nhập liệu, bảng) |
| Bo góc | 8 px (`rounded-lg`) cho nút bấm, 12 px (`rounded-xl`) cho thẻ nội dung và 16 px (`rounded-2xl`) cho hộp thoại |
| Đổ bóng | `shadow-prototype` gồm hai lớp `0 16px 36px -6px rgba(16, 38, 76, 0.12)` và `0 4px 14px -2px rgba(16, 38, 76, 0.06)` |
| Khung trang | Rộng 100%, tối đa 1280 px, căn giữa |
| Thích ứng màn hình | Từ 768 px (breakpoint `md`) trở lên, thanh điều hướng hiển thị trên một hàng ngang và bám cố định ở đầu trang khi cuộn (`md:sticky md:top-0`); dưới 768 px (di động), thanh điều hướng đặt theo luồng trang bình thường (`relative`, không bám đầu khi cuộn) và chuyển thành thẻ nhiều tầng có cụm điều hướng 3 cột x 2 hàng. Tiêu chí thiết kế là bố cục không phát sinh thanh cuộn ngang trên dải độ rộng từ 320 px đến 1280 px |

Các thao tác thường dùng của sinh viên (đổi cột thẻ Kanban, xác nhận đề xuất khung giờ học, báo lỡ buổi học) chỉ cần 1 đến 2 lần chạm hoặc nhấp chuột. Thời gian luôn hiển thị theo giờ Việt Nam (UTC+7) dù hệ thống lưu theo UTC (BR-07).

### 5.2 Kiến trúc điều hướng và ánh xạ màn hình với Use Case

StudySync không có màn hình tổng quan (Dashboard) riêng. Sau khi đăng nhập, ứng dụng đưa sinh viên tới màn hình Lịch tuần (`/calendar`), nơi tập hợp sự kiện cố định, việc cần làm, khung giờ học và các buổi họp nhóm đã xác nhận; đường dẫn gốc (`/`) tự động chuyển hướng sang `/calendar`. Thanh điều hướng đầu trang có 6 mục ứng với 5 module: Lịch, Nhóm, Xếp lịch, Giờ chung, Kanban và Thống kê. Ngoài 6 mục này, ứng dụng có các tuyến phụ: nạp lịch (`/calendar/import`), hồ sơ cá nhân (`/profile`), tham gia nhóm qua liên kết mời (`/invite/:token`), đăng nhập (`/login`), đăng ký (`/register`), quên mật khẩu (`/forgot-password`, hiển thị thông báo tính năng đặt lại mật khẩu qua email chưa được hỗ trợ ở phiên bản hiện tại) và tuyến dự phòng không tìm thấy trang (`*`). Mọi tuyến trong ứng dụng, trừ các tuyến xác thực, liên kết mời ban đầu và trang không tìm thấy trang, đều yêu cầu đăng nhập. Thiết kế giao diện trình bày luồng thao tác mục tiêu cho cả năm phân hệ; các thao tác quản trị nhóm, tái xếp lịch nâng cao và bỏ lời gọi tự động gia hạn token nhóm hoàn thiện theo từng đợt khớp hợp đồng API ở Phụ lục A.

Bảng 5.3 ánh xạ từng màn hình chính với tuyến điều hướng, module và Use Case trong Báo cáo Phân tích yêu cầu.

**Bảng 5.3: Ánh xạ màn hình chính với tuyến điều hướng và Use Case**

| **Màn hình** | **Tuyến** | **Module** | **Use Case** | **Hình minh họa** |
| :--- | :--- | :--- | :--- | :--- |
| Đăng ký, đăng nhập và khôi phục mật khẩu | `/register`, `/login`, `/forgot-password` | TV1 | U001, U002 | Giao diện xác thực |
| Lịch tuần và nạp thời khóa biểu | `/calendar`, `/calendar/import` | TV2 | U011, U012, U013, U014, U015 | Hình 5.1, Hình 5.2 |
| Quản lý nhóm và hồ sơ cá nhân | `/groups`, `/invite/:token`, `/profile` | TV1 | U003, U004, U005, U006, U007 | Hình 5.3, Hình 5.4 |
| Đề xuất khung giờ học | `/scheduler` | TV3 | U021, U023 | Hình 5.5 |
| Buổi học bị lỡ và khung giờ bù | `/scheduler` | TV3 | U022, U024 | Hình 5.6 |
| Giờ rảnh chung của nhóm | `/meetings`, `/groups/:id/meetings` | TV4 | U031, U032, U036 | Hình 5.7 |
| Theo dõi phản hồi họp và nhắc việc | `/meetings`, `/groups/:id/meetings` | TV4 | U033, U034, U035 | Hình 5.8 |
| Bảng Kanban của nhóm | `/kanban`, `/groups/:groupId/kanban` | TV5 | U041, U042, U043, U044, U046 | Hình 5.9, Hình 5.10 |
| Thống kê giờ học tuần | `/stats` | TV5 | U045 | Hình 5.11 |

*Ghi chú:* Trang `/calendar/import` hỗ trợ nạp thời khóa biểu từ cả tệp iCalendar (`.ics`, `U014`) và bảng tính (`.csv`, `U015`), trong khi Hình 5.2 minh họa nguyên mẫu giao diện luồng iCalendar ban đầu trước khi bổ sung bộ chọn `.csv` và tải tệp mẫu.

### 5.3 Thiết kế các màn hình chính

#### 5.3.1 Lịch cá nhân và nạp thời khóa biểu (TV2)

Màn hình Lịch tuần (Hình 5.1) hiển thị lưới 7 ngày từ Thứ Hai đến Chủ Nhật theo giờ Việt Nam, trục thời gian từ 07:00 đến 22:00. Các khối lịch được phân màu theo từng loại mục (buổi học, lịch thi, ca làm thêm, sự kiện khác, việc cần làm, khung giờ học đã xếp `brand.mint` và buổi họp nhóm `brand.surface`/`brand.primary`). Đầu trang có nút chuyển tuần, nút Hôm nay, nút Nhập lịch và các nút thêm sự kiện cố định, thêm việc cần làm.

Luồng tương tác chính:

1. Khi sinh viên mở tab Lịch, giao diện gọi `GET /api/schedule/week?weekStart=...` để lấy sự kiện cố định, việc cần làm trong tuần, khung giờ học đã xếp và các buổi họp nhóm mà sinh viên chủ trì hoặc đã xác nhận tham dự.
2. Để nạp thời khóa biểu, sinh viên bấm Nhập lịch để chuyển sang trang `/calendar/import` (Hình 5.2), chọn định dạng hoặc kéo thả tệp `.ics` hoặc `.csv`. Giao diện kiểm tra sơ bộ phần mở rộng (`.ics` hoặc `.csv`) và dung lượng tối đa 5 MB ngay trên trình duyệt để chặn sớm tệp không hợp lệ trước khi gửi (BR-05). Khi tệp đạt kiểm tra sơ bộ, sinh viên bấm "Tải lên và nạp thời khóa biểu" để gửi một yêu cầu tới `POST /api/events/import/ics` hoặc `POST /api/events/import/csv`; backend tách tệp, kiểm tra dung lượng phần tệp, phân tích nội dung, kiểm tra trùng lịch rồi ghi toàn bộ sự kiện vào CSDL trong cùng một giao dịch. So với đặc tả ban đầu ở Báo cáo Phân tích yêu cầu (cho xem trước trước khi xác nhận), quy trình gộp bước kiểm tra và nạp thành một giao dịch duy nhất để giảm số bước bấm; nếu có bất kỳ dòng lỗi nào, hệ thống từ chối toàn bộ tệp (`BR-06`).
3. Khi nạp thành công (`200 OK`), kết quả (tổng số sự kiện đã nạp) và cảnh báo trùng lịch (nếu có) hiển thị ngay tại trang Nhập lịch, sau đó sinh viên bấm "Xem trên lịch tuần" để quay về `/calendar`. Cảnh báo trùng lịch (`FIXED_EVENT_OVERLAP`, BR-01) bao gồm cả sự kiện trùng với sự kiện cố định sẵn có trên lịch cá nhân lẫn các sự kiện trùng thời gian với nhau trong cùng tệp vừa nạp.
4. Ở tầng API, phản hồi lỗi tách riêng khỏi bước chặn sơ bộ trên giao diện: trả `400 VALIDATION_ERROR` khi thiếu tệp, cấu trúc multipart không hợp lệ hoặc tên tệp vượt quá 255 ký tự, trả `413 FILE_TOO_LARGE` khi phần tệp đã tách vượt 5 MB (5.242.880 byte), và trả `422 FILE_INVALID` (từ chối toàn bộ tệp, không lưu dòng nào) kèm tối đa 20 dòng lỗi đầu tiên (số dòng và lý do; bỏ trống trường `line` đối với lỗi cấp tệp như sai phần mở rộng) khi tệp sai phần mở rộng, cấu trúc hoặc nội dung tệp không hợp lệ (BR-06).
5. Để tạo việc cần làm, sinh viên mở hộp thoại thêm việc và nhập tên việc, hạn chót, độ ưu tiên, độ khó và thời lượng ước tính tính theo phút (đã chuẩn hóa từ đơn vị giờ với bước nhảy 0,5 giờ ở Báo cáo Phân tích yêu cầu sang đơn vị phút cùng lưới xếp lịch 15 phút để chia khung sát với thực tế hơn); khi lưu, giao diện gọi `POST /api/tasks`. Thời lượng để trống được hiểu là 60 phút (1 giờ theo BR-04).

<p align="center"><img src="./images/hinh-6.1.png" alt="Màn hình Lịch tuần" width="100%"></p>
<p align="center"><em>Hình 5.1: Màn hình Lịch tuần và quản lý sự kiện cá nhân (U013)</em></p>

<p align="center"><img src="./images/hinh-6.2.png" alt="Màn hình nạp thời khóa biểu từ tệp .ics" width="100%"></p>
<p align="center"><em>Hình 5.2: Nguyên mẫu màn hình nạp thời khóa biểu ở luồng iCalendar .ics (U014; phiên bản hợp nhất hỗ trợ thêm .csv theo U015 và tải tệp mẫu)</em></p>

#### 5.3.2 Quản lý nhóm và hồ sơ cá nhân (TV1)

Màn hình Nhóm (Hình 5.3) gồm khối thông tin nhóm, danh sách thành viên (tên hiển thị, vai trò, ngày tham gia, quyền tổ chức họp) và cụm nút quản trị: tạo liên kết mời (chỉ Trưởng nhóm thấy), sao chép liên kết, rời nhóm và tạo nhóm mới. Danh sách thành viên không hiển thị địa chỉ email. Màn hình Hồ sơ cá nhân (`/profile`) cho phép sinh viên xem thông tin tài khoản, danh sách nhóm đang tham gia, chỉnh sửa tên hiển thị (1 đến 100 ký tự theo BR-08) và đăng xuất khỏi phiên làm việc hiện tại.

Luồng tương tác chính:

1. Giao diện gọi `GET /api/groups` để lấy danh sách nhóm và `GET /api/groups/{groupId}` để lấy chi tiết một nhóm.
2. Trưởng nhóm lấy liên kết mời còn hiệu lực (hoặc khởi tạo nếu nhóm chưa có hoặc đã hết hạn) qua `POST /api/groups/{groupId}/invite-link`, hoặc tạo mới và vô hiệu liên kết cũ qua `POST /api/groups/{groupId}/invite-link/regenerate`; liên kết có hiệu lực 7 ngày.
3. Người được mời mở tuyến `/invite/:token` (Hình 5.4). Giao diện gọi `GET /api/invitations/{token}` để hiển thị tên nhóm; khi sinh viên xác nhận, giao diện gọi `POST /api/invitations/{token}/join`.
4. Khi Trưởng nhóm rời nhóm, nếu nhóm vẫn còn thành viên khác thì bắt buộc chọn người kế nhiệm (`successorId`) rồi gọi `POST /api/groups/{groupId}/leave`; nếu Trưởng nhóm là thành viên cuối cùng, hệ thống giải tán và xóa nhóm (`groupDeleted: true`). Nếu chỉ chuyển quyền mà không rời nhóm, giao diện gọi `PUT /api/groups/{groupId}/leader`.
5. Tại trang Hồ sơ cá nhân (`/profile`), giao diện gọi `GET /api/users/me` và `GET /api/groups` để hiển thị thông tin tài khoản cùng các nhóm đang tham gia; khi sinh viên cập nhật tên hiển thị, giao diện kiểm tra độ dài BR-08 và gọi `PATCH /api/users/me` (`U006`), hoặc xóa phiên JWT trên trình duyệt và chuyển về `/login` khi bấm Đăng xuất (`U002`).

<p align="center"><img src="./images/hinh-6.3.png" alt="Màn hình quản lý nhóm" width="100%"></p>
<p align="center"><em>Hình 5.3: Màn hình thiết kế quản lý nhóm và danh sách thành viên (U003, U007)</em></p>

<p align="center"><img src="./images/hinh-6.4.png" alt="Màn hình tham gia nhóm qua liên kết mời" width="100%"></p>
<p align="center"><em>Hình 5.4: Màn hình tham gia nhóm qua liên kết mời (U005)</em></p>

#### 5.3.3 Đề xuất khung giờ học và buổi học bị lỡ (TV3)

Màn hình Xếp lịch (Hình 5.5) liệt kê các việc cần làm chưa xếp kèm độ ưu tiên và hạn chót, cùng lưới tuần hiển thị các khung giờ học đề xuất; hai nút chính là Xác nhận áp dụng lịch và Hủy đề xuất. Màn hình buổi học bị lỡ (Hình 5.6) hiển thị buổi vừa báo lỡ và tối đa 2 khung giờ bù để sinh viên chọn.

Luồng tương tác chính:

1. Sinh viên bấm Đề xuất xếp lịch, giao diện gọi `POST /api/scheduler/auto-plan`. Kết quả là một lượt đề xuất ở trạng thái chờ; lịch tuần chưa thay đổi.
2. Sinh viên chấp nhận bằng `POST /api/scheduler/confirm` với `action = "accept"`, khi đó các khung mới chính thức xuất hiện trên lịch; hoặc từ chối với `action = "reject"`, lịch tuần giữ nguyên (BR-03).
3. Khi một khung giờ học đã đến giờ bắt đầu mà sinh viên không học được, sinh viên chọn Báo lỡ buổi học; giao diện gọi `POST /api/scheduler/missed-session`. Hệ thống tìm tối đa 2 khung giờ bù trong 7 ngày tới, trước hạn chót và không trùng sự kiện cố định. Sinh viên chọn một khung và xác nhận qua `POST /api/scheduler/confirm`. Nếu không còn khung bù, hệ thống trả cảnh báo `NO_MAKEUP_SLOT` và khung vẫn ghi nhận trạng thái bỏ lỡ.
4. Sau khi học xong, sinh viên chọn Đánh dấu đã học; giao diện gọi `POST /api/scheduler/completed-session`. Khung chuyển sang trạng thái đã học và được tính vào thống kê tuần (TV5).
5. Khi có sự kiện cố định mới chồng lên khung đã xếp hoặc phát sinh việc cần làm mới, sinh viên yêu cầu tái xếp lịch qua `POST /api/scheduler/replan` (`U023`), xem trước các khung thay thế cùng cảnh báo `CANNOT_FIT_DEADLINE` (nếu thiếu thời gian trống trước hạn chót) rồi xác nhận áp dụng qua `POST /api/scheduler/confirm` (BR-03).

<p align="center"><img src="./images/hinh-6.5.png" alt="Màn hình đề xuất khung giờ học" width="100%"></p>
<p align="center"><em>Hình 5.5: Màn hình đề xuất khung giờ học tự động (U021)</em></p>

<p align="center"><img src="./images/hinh-6.6.png" alt="Màn hình buổi học bị lỡ và khung giờ bù" width="100%"></p>
<p align="center"><em>Hình 5.6: Màn hình thiết kế xử lý buổi học bị lỡ và chọn khung giờ học bù (U022)</em></p>

#### 5.3.4 Giờ rảnh chung và họp nhóm (TV4)

Màn hình Giờ chung (Hình 5.7) cho phép người tổ chức họp chọn khoảng thời gian tìm kiếm và thời lượng buổi họp (30 đến 900 phút, bước 30 phút). Kết quả ưu tiên hiển thị danh sách khung cả nhóm cùng rảnh (`allFreeSlots`); chỉ khi không có khung nào cả nhóm cùng rảnh mới hiển thị tối đa 10 khung có nhiều người rảnh nhất (`partialSlots`) kèm tên hiển thị người bận. Giao diện không hiển thị tên, loại, địa điểm hay ghi chú của sự kiện cá nhân (BR-02). Màn hình theo dõi phản hồi (Hình 5.8) hiển thị thông tin buổi họp (gồm tiêu đề, thời gian, địa điểm hoặc liên kết họp) cùng danh sách và trạng thái phản hồi theo đúng vai trò người xem.

Luồng tương tác chính:

1. Người tổ chức họp (Trưởng nhóm hoặc thành viên được ủy quyền) gọi `POST /api/groups/{groupId}/meeting-slots/search` với `from`, `to`, `durationMinutes` (nhóm cần có ít nhất 2 thành viên).
2. Chọn một khung và nhập tiêu đề, địa điểm hoặc đường dẫn họp, ghi chú; giao diện gọi `POST /api/groups/{groupId}/meeting-proposals` để gửi lời mời tới các thành viên còn lại của nhóm (người tổ chức được tính mặc nhiên đã xác nhận).
3. Thành viên xem lời mời qua `GET /api/users/me/meeting-invitations` và phản hồi Xác nhận hoặc Từ chối qua `POST /api/groups/{groupId}/meeting-proposals/{proposalId}/invitations/{invitationId}/respond`. Khi xác nhận, buổi họp xuất hiện trên lịch tuần cá nhân; nếu từ chối hoặc rời nhóm, buổi họp không hiển thị trên lịch tuần của người đó.
4. Người dùng gọi `GET /api/groups/{groupId}/meeting-proposals` hoặc `GET /api/groups/{groupId}/meeting-proposals/{proposalId}` để theo dõi tiến độ: Trưởng nhóm hoặc người tổ chức xem đủ phản hồi của toàn nhóm, còn thành viên thường chỉ xem thông tin buổi họp và phản hồi của chính mình; nếu có người từ chối, người tổ chức có thể quay lại chọn giờ khác.
5. Trưởng nhóm bật hoặc tắt quyền tổ chức họp của thành viên qua `PATCH /api/groups/{groupId}/members/{userId}/meeting-permission`.
6. Tác vụ nền nhắc việc chạy tự động ở phía máy chủ để sinh nhắc việc cho việc cần làm, sự kiện cố định và buổi họp nhóm sắp tới tại hai mốc 24 giờ và 1 giờ trước hạn: trang Họp nhóm hiển thị danh sách nhắc việc qua `GET /api/users/me/reminders`, còn biểu tượng Chuông thông báo (`NotificationBell`) trên thanh điều hướng tải danh sách thông báo qua `GET /api/notifications`, đánh dấu đã đọc từng mục qua `PATCH /api/notifications/{id}/read` hoặc toàn bộ qua `PATCH /api/notifications/read-all`.

<p align="center"><img src="./images/hinh-6.7.png" alt="Màn hình tìm giờ rảnh chung" width="100%"></p>
<p align="center"><em>Hình 5.7: Màn hình tìm giờ rảnh chung của nhóm (U031; ghép minh họa cả trạng thái có khung cả nhóm rảnh và trạng thái gợi ý tối đa 10 khung nhiều người rảnh nhất từ hai trường hợp tìm kiếm khác nhau)</em></p>

<p align="center"><img src="./images/hinh-6.8.png" alt="Màn hình theo dõi phản hồi lời mời họp" width="100%"></p>
<p align="center"><em>Hình 5.8: Màn hình theo dõi trạng thái phản hồi lời mời họp (U034)</em></p>

#### 5.3.5 Bảng Kanban của nhóm (TV5)

Bảng Kanban (Hình 5.9) có 3 cột cố định: Cần làm (`todo`), Đang làm (`in_progress`) và Đã xong (`done`); người dùng không đổi tên hay thêm cột. Mỗi thẻ Kanban hiển thị tên thẻ, hạn chót (đổi sang màu cảnh báo khi quá hạn) và người được giao. Thẻ Kanban không có thời lượng ước tính, mô tả hay môn học. Hộp thoại chi tiết thẻ (Hình 5.10) cho phép sửa tên (1 đến 200 ký tự, BR-08), sửa hạn chót, đổi cột và xóa thẻ.

Luồng tương tác chính:

1. Giao diện gọi `GET /api/groups/{groupId}/cards` và chia thẻ vào 3 cột theo `status`, sắp theo thứ tự hạn chót (`dueAt`), thời điểm tạo (`createdAt`) rồi đến mã thẻ (`id`).
2. Thành viên tạo thẻ qua `POST /api/groups/{groupId}/cards`; tên rỗng hoặc quá 200 ký tự bị báo lỗi ngay dưới ô nhập. Thẻ mới nằm ở cột Cần làm.
3. Thành viên kéo thả thẻ hoặc chọn cột trong hộp thoại chi tiết; giao diện gọi `PATCH /api/groups/{groupId}/cards/{cardId}/status`.
4. Chỉ Trưởng nhóm thấy tùy chọn giao thẻ hoặc Bỏ giao; giao diện gọi `PATCH /api/groups/{groupId}/cards/{cardId}/assignee`.
5. Người tạo thẻ hoặc Trưởng nhóm sửa thẻ qua `PATCH /api/groups/{groupId}/cards/{cardId}` hoặc xóa thẻ qua `DELETE /api/groups/{groupId}/cards/{cardId}` sau hộp thoại xác nhận.
6. Bộ lọc nhanh trên thanh công cụ hỗ trợ tìm theo từ khóa tiêu đề, lọc theo cột trạng thái, bộ lọc nhanh (Tất cả, Của tôi, Chưa giao, Quá hạn) và lọc theo người được giao (truyền `assigneeId` hoặc `unassigned` qua API).

<p align="center"><img src="./images/hinh-6.9.png" alt="Bảng Kanban ba cột" width="100%"></p>
<p align="center"><em>Hình 5.9: Bảng Kanban ba cột của nhóm (U041 đến U044)</em></p>

<p align="center"><img src="./images/hinh-6.10.png" alt="Hộp thoại chi tiết thẻ Kanban" width="100%"></p>
<p align="center"><em>Hình 5.10: Hộp thoại chi tiết thẻ Kanban và chuyển trạng thái (U042, U046)</em></p>

#### 5.3.6 Thống kê giờ học tuần (TV5)

Màn hình Thống kê (Hình 5.11) gồm bộ chọn tuần, các thẻ tóm tắt năng suất tuần (`totalMinutes`, trung bình ngày, ngày học nhiều nhất), biểu đồ cột đôi 7 ngày từ Thứ Hai đến Chủ Nhật so sánh thời lượng dự kiến (`plannedMinutes`) với thực tế (`minutes`) kèm bảng số liệu chi tiết, biểu đồ tròn phân bổ thời lượng đã học theo đề tài (`topics`, lấy từ tên việc cần làm cá nhân `tasks.title` vì `tasks` không có cột môn học; các mục từ thứ 6 trở đi được gom vào "Khác"), và khối tiến độ thẻ Kanban đến hạn trong tuần (`kanban`, nguồn `kanban_cards`, chia theo thẻ được giao cá nhân và toàn nhóm khi chọn `groupId`). Khi mở màn hình, chuyển tuần hoặc đổi nhóm, giao diện gọi `GET /api/statistics/weekly?from=...&to=...` (kèm `groupId` nếu người dùng thuộc ít nhất một nhóm) với mốc 00:00 Thứ Hai giờ Việt Nam đổi sang UTC. Giờ dự kiến lấy từ các khung `scheduled`, `studied` và `missed` chưa có buổi bù đã xác nhận; giờ thực tế lấy từ các khung `studied`.

<p align="center"><img src="./images/hinh-6.11.png" alt="Màn hình thống kê học tập tuần: giờ dự kiến và thực tế, phân bổ theo đề tài và tiến độ Kanban" width="100%"></p>
<p align="center"><em>Hình 5.11: Màn hình thống kê học tập tuần: giờ dự kiến và thực tế, phân bổ theo đề tài và tiến độ Kanban (U045)</em></p>

### 5.4 Trạng thái đặc biệt

Mỗi màn hình có thiết kế riêng cho các tình huống chưa có dữ liệu, đang tải, có cảnh báo hoặc lỗi, và trường hợp biên, để sinh viên không gặp trang trắng (xem Bảng 5.4).

**Bảng 5.4: Thiết kế các trạng thái đặc biệt**

| **Nhóm trạng thái** | **Tình huống** | **Cách hiển thị** |
| :--- | :--- | :--- |
| Chưa có dữ liệu | Lịch tuần trống | Thông báo "Bạn chưa có sự kiện nào trong tuần này" kèm nút "Nhập thời khóa biểu ngay" và "Thêm việc cần làm" |
| Chưa có dữ liệu | Nhóm mới chỉ có Trưởng nhóm | Thông báo nhóm mới tạo chưa có thành viên khác kèm nút "Sao chép liên kết mời thành viên" |
| Chưa có dữ liệu | Bảng Kanban trống | Cột Cần làm hiển thị ô nét đứt "Nhấp để tạo thẻ công việc đầu tiên cho nhóm" |
| Chưa có dữ liệu | Thống kê tuần trống | Thông báo "Chưa có dữ liệu học tập cho tuần này. Hãy đánh dấu hoàn thành các buổi học trên Lịch để ghi nhận thống kê" |
| Đang tải | Tải trang lần đầu | Khung xương (Skeleton Screen) màu xám nhạt cho lưới lịch, danh sách thành viên và thẻ Kanban |
| Đang tải | Bấm Đề xuất xếp lịch hoặc Tìm giờ rảnh chung | Nút tạm vô hiệu hóa và hiển thị biểu tượng quay tròn để chặn gửi trùng yêu cầu |
| Cảnh báo | Sự kiện cố định trùng thời gian với sự kiện cố định khác | Vẫn cho lưu; khi nhập thủ công, biểu mẫu nền `brand.warning`, chữ `brand.warningText` hiển thị tên sự kiện trùng ("Phát hiện thời gian trùng với sự kiện cố định [Tên sự kiện]..."); khi nạp tệp hàng loạt, màn hình kết quả liệt kê tổng hợp các cặp trùng (BR-01). Việc cần làm không có giờ bắt đầu và kết thúc nên không phát sinh cảnh báo này |
| Lỗi | Xác nhận đề xuất khi lịch đã thay đổi hoặc khung đề xuất đã qua giờ (409, `schedule_changed` hoặc `proposal_expired`) | Hộp thoại lỗi kèm nút "Tải lại lịch mới nhất" để tính lại đề xuất |
| Lỗi | Mất kết nối mạng (không nhận được phản hồi HTTP) | Thông báo nổi nền `brand.alert`: "Không thể kết nối đến máy chủ. Vui lòng kiểm tra lại kết nối mạng và thử lại" |
| Lỗi | Lỗi máy chủ (`500 INTERNAL_ERROR`) | Thông báo lỗi nền `brand.alert` cho biết máy chủ gặp sự cố kèm nút thử lại, không lộ chi tiết kỹ thuật bên trong |
| Biên | Không còn đủ thời gian trống để xếp việc cần làm (Hình 5.12) | Liệt kê từng việc không xếp được kèm lý do, ví dụ "Thiếu 45 phút thời gian trống trước hạn chót 20:00 Thứ Sáu", và hai gợi ý "Điều chỉnh giảm thời lượng việc cần làm", "Dời hạn chót công việc" |
| Biên | Không có khung giờ cả nhóm cùng rảnh | Hiển thị các khung có nhiều thành viên rảnh nhất (ví dụ 4/5) kèm tên thành viên bận để Trưởng nhóm trao đổi |

<p align="center"><img src="./images/hinh-6.12.png" alt="Trạng thái không tìm được khung giờ học phù hợp" width="100%"></p>
<p align="center"><em>Hình 5.12: Trạng thái không tìm được khung giờ học phù hợp</em></p>

## Phụ lục kỹ thuật

Phần phụ lục bổ sung đặc tả API, sơ đồ lớp và tuần tự, ma trận truy vết yêu cầu cùng chiến lược kiểm thử cho các mục trên.

### Phụ lục A. Tóm tắt đặc tả API

API của StudySync theo kiểu REST, dùng chung các quy ước tại Bảng PL.1.

**Bảng PL.1: Quy ước chung của API**

| **Mục** | **Quy ước** |
| :--- | :--- |
| Định dạng | REST, JSON, UTF-8; riêng hai endpoint nạp lịch (`/api/events/import/ics` và `/api/events/import/csv`) nhận `multipart/form-data` hoặc tệp nhị phân với giới hạn body thô 10 MB ở router để chừa phần bao và giới hạn phần tệp đã tách tối đa 5 MB (5.242.880 byte, BR-05) |
| Tiền tố đường dẫn | `/api` (ngoại trừ endpoint `GET /health` kiểm tra tình trạng máy chủ) |
| Xác thực | Bearer token (JWT) trong header `Authorization` |
| Thời gian | ISO 8601 UTC hậu tố `Z`, phản hồi luôn có mili giây; không nhận offset như `+07:00` (BR-07) |
| Tên trường JSON | camelCase; backend đổi qua lại với tên cột snake_case của CSDL |
| Quyền riêng tư | API tìm giờ họp nhóm chỉ dùng thông tin bận hoặc rảnh và tên hiển thị người bận, không tiết lộ tên hay chi tiết sự kiện cá nhân (BR-02) |
| Khoảng thời gian | Đối tượng `{ "startsAt", "endsAt" }` hiểu theo nửa mở `[startsAt, endsAt)`; khoảng tìm kiếm dùng `from` và `to` |
| Định danh | Chuỗi UUID |
| Dạng phản hồi | Thành công bọc trong `data`; thành công kèm cảnh báo có thêm `warnings` ngang hàng với `data`; lỗi dùng `error` gồm `code`, `message` (kèm `details` hoặc `totalErrors` tùy mã lỗi); HTTP 204 không có nội dung |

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
| `NO_TASKS_TO_SCHEDULE` | U021 | Gọi xếp lịch khi không còn việc cần làm nào cần bổ sung thời lượng xếp lịch (không có việc mở hoặc mọi việc mở đã xếp đủ khung); không tạo đề xuất |
| `NO_MAKEUP_SLOT` | BR-01, U022 | Báo lỡ nhưng không còn khung giờ bù trong 7 ngày, trước hạn chót; khung vẫn ghi nhận bỏ lỡ |
| `CANNOT_FIT_DEADLINE` | BR-01, U023 | Khi tái xếp lịch có việc cần làm không còn đủ thời gian trống trước hạn chót |

Tài liệu thiết kế đặc tả 49 endpoint chia theo 5 phân hệ (Bảng PL.4 đến Bảng PL.8), đồng bộ với ma trận truy vết 34 User Story ở Phụ lục C. Cột Story dẫn chiếu User Story trong Báo cáo Phân tích yêu cầu.

**Bảng PL.4: Endpoint module TV1 (Tài khoản và nhóm)**

| **Phương thức và đường dẫn** | **Mô tả** | **Story** | **Quyền** |
| :--- | :--- | :--- | :--- |
| `POST /api/auth/register` | Đăng ký | US-01 | Công khai |
| `POST /api/auth/login` | Đăng nhập | US-02 | Công khai |
| `GET /api/users/me` | Lấy thông tin cá nhân | US-02, US-06 | Đã đăng nhập |
| `PATCH /api/users/me` | Cập nhật tên hiển thị | US-06 | Đã đăng nhập |
| `POST /api/groups` | Tạo nhóm | US-03 | Đã đăng nhập |
| `GET /api/groups` | Danh sách nhóm của tôi | US-03, US-07 | Đã đăng nhập |
| `GET /api/groups/{groupId}` | Chi tiết nhóm và danh sách thành viên | US-04, US-07 | Thành viên nhóm |
| `POST /api/groups/{groupId}/invite-link` | Lấy liên kết mời còn hiệu lực (hoặc khởi tạo nếu chưa có) | US-04 | Trưởng nhóm |
| `POST /api/groups/{groupId}/invite-link/regenerate` | Tạo lại liên kết mời | US-04 | Trưởng nhóm |
| `GET /api/invitations/{token}` | Xem tên nhóm của liên kết mời | US-05 | Công khai |
| `POST /api/invitations/{token}/join` | Tham gia nhóm bằng liên kết mời | US-05 | Đã đăng nhập |
| `PUT /api/groups/{groupId}/leader` | Chuyển quyền Trưởng nhóm | US-07 | Trưởng nhóm |
| `POST /api/groups/{groupId}/leave` | Rời nhóm | US-07 | Thành viên nhóm |

**Bảng PL.5: Endpoint module TV2 (Lịch cá nhân và nạp lịch)**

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
| `GET /api/schedule/week` | Xem lịch tuần tổng hợp (gồm sự kiện, việc cần làm, khung giờ học và buổi họp nhóm đã xác nhận) | US-10, US-25 | Chủ tài khoản |

Hai endpoint nạp lịch xử lý tệp trong một bước (gộp từ quy trình hai bước xem trước ở Báo cáo Phân tích yêu cầu để giảm thao tác, đồng thời giữ nguyên tắc từ chối cả tệp khi có lỗi): router tiếp nhận body thô tối đa 10 MB để chừa phần bao `multipart/form-data`, tách tệp và trả `400 VALIDATION_ERROR` nếu thiếu tệp, multipart hỏng hoặc tên tệp vượt quá 255 ký tự, trả `422 FILE_INVALID` nếu sai phần mở rộng (bỏ trống trường `line`); tầng service kiểm tra kích thước phần tệp đã tách theo ngưỡng 5.242.880 byte (`413 FILE_TOO_LARGE` nếu vượt), phân tích nội dung tệp (`422 FILE_INVALID` nếu có lỗi, từ chối toàn bộ) và quét trùng lịch (với sự kiện sẵn có trong CSDL lẫn giữa các sự kiện trong cùng tệp) trước khi mở một giao dịch duy nhất để ghi `imported_files` và lưu hàng loạt vào `fixed_events`, rồi trả `200 OK` kèm `warnings` nếu có trùng lịch.

**Bảng PL.6: Endpoint module TV3 (Xếp lịch tự động)**

| **Phương thức và đường dẫn** | **Mô tả** | **Story** | **Quyền** |
| :--- | :--- | :--- | :--- |
| `POST /api/scheduler/auto-plan` | Tính đề xuất khung giờ học | US-17 | Chủ tài khoản |
| `POST /api/scheduler/confirm` | Chấp nhận hoặc từ chối lượt đề xuất, chọn khung giờ bù | US-18, US-20, US-21 | Chủ tài khoản |
| `POST /api/scheduler/missed-session` | Báo lỡ khung giờ học, nhận khung giờ bù | US-19, US-20 | Chủ tài khoản |
| `POST /api/scheduler/replan` | Đề xuất tái xếp lịch khi có việc phát sinh | US-21 | Chủ tài khoản |
| `POST /api/scheduler/completed-session` | Đánh dấu khung đã học xong | US-22 | Chủ tài khoản |

**Bảng PL.7: Endpoint module TV4 (Giờ chung và nhắc việc)**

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
| `GET /api/notifications` | Danh sách thông báo tổng hợp và số lượng chưa đọc | US-28 | Chủ tài khoản |
| `PATCH /api/notifications/{id}/read` | Đánh dấu một thông báo là đã đọc | US-28 | Chủ tài khoản |
| `PATCH /api/notifications/read-all` | Đánh dấu toàn bộ thông báo của người dùng là đã đọc | US-28 | Chủ tài khoản |

**Bảng PL.8: Endpoint module TV5 (Kanban và thống kê)**

| **Phương thức và đường dẫn** | **Mô tả** | **Story** | **Quyền** |
| :--- | :--- | :--- | :--- |
| `GET /api/groups/{groupId}/cards` | Danh sách và lọc thẻ Kanban | US-29, US-32 | Thành viên nhóm |
| `POST /api/groups/{groupId}/cards` | Tạo thẻ Kanban | US-29 | Thành viên nhóm |
| `PATCH /api/groups/{groupId}/cards/{cardId}` | Sửa tên và hạn chót thẻ Kanban | US-34 | Người tạo thẻ hoặc Trưởng nhóm |
| `DELETE /api/groups/{groupId}/cards/{cardId}` | Xóa thẻ Kanban | US-34 | Người tạo thẻ hoặc Trưởng nhóm |
| `PATCH /api/groups/{groupId}/cards/{cardId}/status` | Chuyển cột trạng thái thẻ Kanban | US-30 | Thành viên nhóm |
| `PATCH /api/groups/{groupId}/cards/{cardId}/assignee` | Giao hoặc bỏ giao thẻ Kanban | US-31 | Trưởng nhóm |
| `GET /api/statistics/weekly` | Thống kê giờ dự kiến/đã học, phân bổ theo việc cần làm và tiến độ Kanban theo tuần | US-33 | Chủ tài khoản |

### Phụ lục B. Sơ đồ tuần tự và sơ đồ lớp tiêu biểu

Hình PL.1 là sơ đồ lớp tổng thể của 15 lớp thực thể nghiệp vụ, chỉ ghi tên lớp và quan hệ. Quan hệ nhiều-nhiều giữa `User` và `Group` đi qua lớp `GroupMember`; giữa `MeetingProposal` và `User` đi qua `MeetingInvitation`. Các quan hệ hợp thành ứng với khóa ngoại xóa dây chuyền (CASCADE) trong CSDL.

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
User "1" --> "0..*" Notification : nhận thông báo
Group "1" *-- "0..*" KanbanCard : sở hữu
User "1" --> "0..*" KanbanCard : tạo
User "0..1" --> "0..*" KanbanCard : được giao
```

<p align="center"><em>Hình PL.1: Sơ đồ lớp tổng thể các thực thể nghiệp vụ của 5 module</em></p>

Bốn sơ đồ tuần tự rút gọn từ Hình PL.2 đến Hình PL.5 tóm tắt các bước và nhánh xử lý chính của 4 luồng: nạp thời khóa biểu (TV2), đề xuất và chấp nhận khung giờ học (TV3), tìm giờ rảnh chung (TV4) và cập nhật thẻ Kanban (TV5). Các sơ đồ chi tiết kèm mọi nhánh phụ và sơ đồ lớp từng phân hệ nằm trong tài liệu thiết kế kỹ thuật đi kèm kho mã nguồn.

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
else Body thô vượt 10 MB ở tầng middleware
API-->>FE: 413 FILE_TOO_LARGE
else Thiếu tệp, multipart hỏng hoặc tên tệp vượt 255 ký tự
API-->>FE: 400 VALIDATION_ERROR
else Sai phần mở rộng .ics
API-->>FE: 422 FILE_INVALID (bỏ trống trường line)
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

<p align="center"><em>Hình PL.2: Sơ đồ tuần tự rút gọn nạp thời khóa biểu từ tệp iCalendar .ics (U014; luồng .csv U015 đi qua <code>/api/events/import/csv</code> và bộ đọc <code>CsvParser</code> tương ứng)</em></p>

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
SVC->>DB: Đọc tasks chưa hoàn thành, fixed_events và study_slots trong 7 ngày tới (BR-01)
DB-->>SVC: Danh sách việc và khoảng bận (UTC)
alt Không còn thời lượng cần xếp (không có việc mở hoặc đã xếp đủ)
SVC-->>API: Trả proposal null và freeMinutes kèm cảnh báo NO_TASKS_TO_SCHEDULE
API-->>FE: 200 OK { data, warnings }
else Có việc cần xếp
SVC->>SVC: Sắp việc theo ưu tiên, hạn chót, độ khó và tìm khoảng trống 07:00-22:00 giờ VN (BR-01, BR-07)
Note over SVC,DB: Trong một giao dịch: lưu đề xuất ở trạng thái chờ, lịch tuần chưa đổi (BR-03)
SVC->>DB: Đánh dấu lượt pending cũ là outdated rồi ghi schedule_proposals (pending) và study_slots (proposed)
DB-->>SVC: Lượt đề xuất mới
SVC-->>API: Trả lượt đề xuất mới và freeMinutes
API-->>FE: 200 OK { data: { proposal, freeMinutes } }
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
else Lượt đã đóng (proposal_closed), quá giờ (proposal_expired) hoặc lịch đã thay đổi (schedule_changed, BR-01)
SVC-->>API: Lỗi xung đột (proposal_closed / proposal_expired / schedule_changed)
API-->>FE: 409 CONFLICT
else Mọi khung còn hợp lệ
SVC->>DB: Trong một giao dịch: đổi proposed sang scheduled, gỡ khung cũ bị thay hoặc không còn đủ chỗ khi tái xếp, đặt lượt thành accepted
DB-->>SVC: Commit thành công
SVC-->>API: Trả danh sách khung đã lưu
API-->>FE: 200 OK { data }
FE-->>ND: Cập nhật lịch tuần với các khung Đã xếp
end
end
```

<p align="center"><em>Hình PL.3: Sơ đồ tuần tự rút gọn đề xuất và chấp nhận khung giờ học (U021; chi tiết nằm trong tài liệu thiết kế kỹ thuật kèm kho mã nguồn)</em></p>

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
SVC->>SVC: Chấm điểm giờ hành chính (0,6), khoảng đệm (0,4), gán rank (số người rảnh, điểm, giờ bắt đầu)
SVC-->>API: Trả allFreeSlots hoặc tối đa 10 partialSlots (mặc định theo số người rảnh giảm dần, giờ bắt đầu) kèm warnings nếu có
API-->>FE: 200 OK { data, warnings? } (kèm MEMBER_NO_FIXED_EVENTS nếu có thành viên chưa có sự kiện)
FE-->>NTH: Hiển thị khung giờ gợi ý theo giờ Việt Nam
end
```

<p align="center"><em>Hình PL.4: Sơ đồ tuần tự rút gọn tìm giờ rảnh chung của nhóm (U031; chi tiết nằm trong tài liệu thiết kế kỹ thuật kèm kho mã nguồn)</em></p>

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
FE-->>TVN: Hiển thị tại cột đích, sắp theo dueAt, createdAt và id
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

<p align="center"><em>Hình PL.5: Sơ đồ tuần tự rút gọn chuyển cột trạng thái (U042) và giao hoặc bỏ giao thẻ Kanban (U043; chi tiết nằm trong tài liệu thiết kế kỹ thuật kèm kho mã nguồn)</em></p>

### Phụ lục C. Ma trận truy vết yêu cầu

Bảng PL.9 truy vết đủ 34 User Story từ Báo cáo Phân tích yêu cầu tới Use Case, bảng dữ liệu (mục 4) và endpoint xử lý (Phụ lục A).

**Bảng PL.9: Truy vết từ User Story đến thiết kế**

| **Mã Story** | **Tóm tắt yêu cầu** | **Module** | **Use Case** | **Bảng dữ liệu liên quan** | **Endpoint xử lý** |
| :--- | :--- | :--- | :--- | :--- | :--- |
| US-01 | Đăng ký tài khoản sinh viên mới bằng họ tên, email và mật khẩu | TV1 | U001 | users | POST /api/auth/register |
| US-02 | Đăng nhập hệ thống (phiên mặc định 7 ngày) và đăng xuất an toàn (xóa phiên trên trình duyệt) | TV1 | U002 | users | POST /api/auth/login<br>GET /api/users/me |
| US-03 | Tạo nhóm đồ án mới (tên tối đa 100 ký tự BR-08), tự động là Trưởng nhóm | TV1 | U003 | groups, group_members | POST /api/groups<br>GET /api/groups |
| US-04 | Tạo và tạo lại liên kết mời tham gia nhóm (hiệu lực 7 ngày) | TV1 | U004 | groups, group_members, invitation_links | GET /api/groups/{groupId}<br>POST /api/groups/{groupId}/invite-link<br>POST /api/groups/{groupId}/invite-link/regenerate |
| US-05 | Tham gia nhóm qua mã liên kết mời | TV1 | U005 | groups, group_members, invitation_links | GET /api/invitations/{token}<br>POST /api/invitations/{token}/join |
| US-06 | Cập nhật hồ sơ cá nhân (tên hiển thị, 1-100 ký tự BR-08) | TV1 | U006 | users | GET /api/users/me<br>PATCH /api/users/me |
| US-07 | Rời nhóm đồ án (yêu cầu chuyển quyền nếu là Trưởng nhóm) | TV1 | U007 | groups, group_members (liên quan meeting_invitations, kanban_cards) | POST /api/groups/{groupId}/leave<br>PUT /api/groups/{groupId}/leader |
| US-08 | Nhập thủ công sự kiện cố định (thời khóa biểu, lịch thi, ca làm thêm) | TV2 | U011 | fixed_events | POST /api/events<br>GET /api/events/{eventId} |
| US-09 | Thêm việc cần làm kèm hạn chót, độ khó, thời lượng ước tính | TV2 | U012 | tasks | POST /api/tasks<br>GET /api/tasks<br>GET /api/tasks/{taskId} |
| US-10 | Xem lịch tuần tổng hợp (sự kiện cố định, việc cần làm, khung giờ học, buổi họp nhóm đã xác nhận) | TV2 | U013 | fixed_events, tasks, study_slots, meeting_proposals, meeting_invitations | GET /api/schedule/week<br>GET /api/events |
| US-11 | Nạp lịch từ tệp iCalendar (.ics) tự động | TV2 | U014 | fixed_events, imported_files | POST /api/events/import/ics |
| US-12 | Xóa sự kiện cố định hoặc việc cần làm (CASCADE reminders, SET NULL study_slots) | TV2 | U011, U012 | fixed_events, tasks, study_slots, reminders, recurring_rules | DELETE /api/events/{eventId}<br>DELETE /api/tasks/{taskId} |
| US-13 | Sửa thông tin sự kiện cố định hoặc việc cần làm | TV2 | U011, U012 | fixed_events, tasks, study_slots | PATCH /api/events/{eventId}<br>PATCH /api/tasks/{taskId} |
| US-14 | Đánh dấu việc cần làm là đã hoàn thành | TV2 | U012 | tasks, study_slots | PATCH /api/tasks/{taskId} |
| US-15 | Nạp lịch từ tệp bảng tính (.csv) | TV2 | U015 | fixed_events, imported_files | POST /api/events/import/csv |
| US-16 | Nhập thời khóa biểu từ ảnh chụp (Tính năng mở rộng, ưu tiên Could) | TV2 | Chưa có (Could) | Chưa thiết kế (hạng mục mở rộng mức Could, ngoài phạm vi phát hành chính thức) | Chưa thiết kế (hạng mục mở rộng mức Could, ngoài phạm vi phát hành chính thức) |
| US-17 | Đề xuất khung giờ học tự động dựa trên việc cần làm, độ khó và khoảng rảnh | TV3 | U021 | tasks, fixed_events, schedule_proposals, study_slots | POST /api/scheduler/auto-plan |
| US-18 | Chấp nhận hoặc từ chối đề xuất khung giờ học (BR-03) | TV3 | U021 | schedule_proposals, study_slots | POST /api/scheduler/confirm |
| US-19 | Báo lỡ buổi học đã xếp trên lịch | TV3 | U022 | study_slots, schedule_proposals, fixed_events | POST /api/scheduler/missed-session |
| US-20 | Nhận các khung giờ học bù không đè lịch cố định cho buổi đã lỡ | TV3 | U022 | study_slots, fixed_events, schedule_proposals | POST /api/scheduler/missed-session<br>POST /api/scheduler/confirm |
| US-21 | Tái xếp khung giờ học khi có sự kiện/việc phát sinh | TV3 | U023 | tasks, fixed_events, schedule_proposals, study_slots | POST /api/scheduler/replan<br>POST /api/scheduler/confirm |
| US-22 | Đánh dấu một buổi học đã xếp là đã học xong | TV3 | U024 | study_slots | POST /api/scheduler/completed-session |
| US-23 | Tìm các khung giờ họp nhiều thành viên cùng rảnh nhất (BR-02) | TV4 | U031, U036 | groups, group_members, fixed_events, users | POST /api/groups/{groupId}/meeting-slots/search<br>PATCH /api/groups/{groupId}/members/{userId}/meeting-permission |
| US-24 | Chọn khung giờ và gửi lời mời họp đến toàn nhóm | TV4 | U032, U036 | meeting_proposals, meeting_invitations, group_members | POST /api/groups/{groupId}/meeting-proposals<br>PATCH /api/groups/{groupId}/members/{userId}/meeting-permission |
| US-25 | Xem danh sách, xác nhận tham dự lời mời họp và hiển thị buổi họp đã xác nhận trên lịch tuần | TV4 | U033 | meeting_proposals, meeting_invitations, group_members | POST /api/groups/{groupId}/meeting-proposals/{proposalId}/invitations/{invitationId}/respond<br>GET /api/users/me/meeting-invitations<br>GET /api/schedule/week |
| US-26 | Từ chối lời mời họp nhóm (không hiển thị hoặc gỡ buổi họp khỏi lịch tuần cá nhân) | TV4 | U033 | meeting_proposals, meeting_invitations, group_members | POST /api/groups/{groupId}/meeting-proposals/{proposalId}/invitations/{invitationId}/respond<br>GET /api/users/me/meeting-invitations<br>GET /api/schedule/week |
| US-27 | Xem trạng thái xác nhận / từ chối của các thành viên trong cuộc họp | TV4 | U034 | meeting_proposals, meeting_invitations, group_members, users | GET /api/groups/{groupId}/meeting-proposals<br>GET /api/groups/{groupId}/meeting-proposals/{proposalId} |
| US-28 | Nhận thông báo nhắc việc, sự kiện và buổi họp sắp đến hạn | TV4 | U035 | reminders, notifications, tasks | GET /api/users/me/reminders<br>GET /api/notifications<br>PATCH /api/notifications/{id}/read<br>PATCH /api/notifications/read-all |
| US-29 | Tạo thẻ Kanban trong nhóm (tên BR-08, hạn chót BR-04, không duration) | TV5 | U041 | kanban_cards, group_members | POST /api/groups/{groupId}/cards<br>GET /api/groups/{groupId}/cards |
| US-30 | Chuyển thẻ Kanban giữa 3 cột trạng thái cố định (todo, in_progress, done) | TV5 | U042 | kanban_cards, group_members | PATCH /api/groups/{groupId}/cards/{cardId}/status |
| US-31 | Phân công (giao hoặc hủy giao) thẻ Kanban cho thành viên nhóm | TV5 | U043 | kanban_cards, group_members, users | PATCH /api/groups/{groupId}/cards/{cardId}/assignee |
| US-32 | Lọc thẻ Kanban theo người được giao (assigneeId hoặc unassigned) | TV5 | U044 | kanban_cards, group_members | GET /api/groups/{groupId}/cards |
| US-33 | Xem biểu đồ thống kê tổng số giờ đã học theo tuần | TV5 | U045 | study_slots (plannedMinutes, actual), tasks (topics), kanban_cards (kanban), group_members | GET /api/statistics/weekly |
| US-34 | Sửa thông tin (tên, hạn chót) hoặc xóa thẻ Kanban | TV5 | U046 | kanban_cards, group_members | PATCH /api/groups/{groupId}/cards/{cardId}<br>DELETE /api/groups/{groupId}/cards/{cardId} |

### Phụ lục D. Tóm tắt chiến lược kiểm thử hệ thống

Kiểm thử xác minh 33 trên 34 User Story thuộc phạm vi phát hành (trừ US-16 mức Could, nhập thời khóa biểu từ ảnh chụp), 8 quy định nghiệp vụ BR-01 đến BR-08 và 2 kịch bản demo. Ngoài phạm vi gồm kiểm thử tự động cho US-16, kiểm thử tải và kiểm thử tương thích đa trình duyệt diện rộng. Mọi ca kiểm thử chỉ dùng dữ liệu giả. Theo quy ước kiểm thử của nhóm, các ca truyền thẳng thời điểm hiện tại vào hàm thuần ở tầng Unit và cố định đối tượng `Date` ở tầng Integration cùng Frontend để kết quả không phụ thuộc ngày chạy thực tế.

**Bảng PL.10: Các cấp độ kiểm thử và công cụ**

| **Cấp độ** | **Công cụ** | **Phạm vi** | **Môi trường** |
| :--- | :--- | :--- | :--- |
| Unit (backend) | Vitest, `@vitest/coverage-v8` | Thư viện khoảng thời gian, bộ kiểm tra dữ liệu (BR-07, BR-08), bộ phân tích tệp `.ics`/`.csv` (BR-05, BR-06), middleware xác thực, kiểm tra quyền nhóm, Entity, bộ xếp lịch TV3 và bộ tìm giờ chung TV4 | Chạy cục bộ không cần CSDL và tự động trên GitHub Actions |
| Frontend (thành phần giao diện) | Vitest, React Testing Library, jsdom | Thành phần React có trạng thái và logic nghiệp vụ, quy đổi giờ Việt Nam, xử lý lỗi API | Chạy cục bộ và tự động trên GitHub Actions |
| Integration (API và CSDL) | Vitest, Supertest, PostgreSQL kiểm thử | Từ Route, Middleware, Controller, Service tới PostgreSQL thật; 10 kịch bản `API-IT-01` đến `API-IT-10` | CSDL kiểm thử riêng qua `TEST_DATABASE_URL`, lệnh `npm run test:integration` |
| End-to-End (E2E) | Playwright (phương án theo chiến lược kiểm thử) | 2 kịch bản demo: `E2E-01` tìm giờ họp nhóm, `E2E-02` tái xếp lịch khi bỏ lỡ buổi học | Chạy trên bản dựng cục bộ giống môi trường thật theo kế hoạch nghiệm thu (phụ thuộc chưa cài sẵn trong hai tệp `package.json`) |

Quy trình tích hợp liên tục (Continuous Integration, CI) trên GitHub Actions chạy khi có Pull Request hoặc đẩy mã nguồn vào nhánh chính với hai tác vụ riêng cho backend và frontend, chạy lần lượt `npm ci`, `npm run lint`, `npm run build`, `npm test`; riêng nhánh chính bật quy tắc bắt buộc đạt kiểm tra backend trước khi hợp nhất, và nhóm áp dụng tiêu chí đạt đủ cả hai tác vụ cùng kiểm tra nghiệm thu trước khi phát hành.

Danh mục quản lý kiểm thử gồm 193 ca (`TC-01` đến `TC-193`, trong đó có `TC-06` cho hạng mục mở rộng `US-16`): 158 ca nền ánh xạ với 64 nhóm ca `TS-01` đến `TS-64` và 6 kịch bản liên module (tài liệu chiến lược kiểm thử liệt kê 154 mã ca chính trong các nhóm này), cùng 35 ca mở rộng cho 2 kịch bản E2E và các ca biên của TV3, TV4. Bảng PL.11 tóm tắt cách kiểm thử 33 User Story thuộc phạm vi phát hành theo từng quy định nghiệp vụ.

**Bảng PL.11: Ma trận kiểm thử quy định nghiệp vụ**

| **Mã BR** | **Mức** | **Module** | **Nhóm ca** | **Kịch bản trọng tâm** |
| :--- | :--- | :--- | :--- | :--- |
| BR-01 | Blocker | TV2, TV3 | `TS-01` đến `TS-09g` | Khoảng giao nhau là trùng, khoảng nối tiếp không trùng; bộ xếp lịch không đè lịch cố định; nhập tay hoặc nạp tệp có sự kiện chồng nhau vẫn lưu kèm `FIXED_EVENT_OVERLAP` |
| BR-02 | Blocker | TV1, TV4, TV5 | `TS-10` đến `TS-14e` | 401 khi thiếu hoặc sai JWT; 403 với người ngoài nhóm hoặc chưa được ủy quyền; API tìm giờ họp không trả tên, loại, địa điểm, ghi chú của sự kiện |
| BR-03 | High | TV3 | `TS-15` đến `TS-19d` | Đề xuất chưa xác nhận không hiện trên lịch tuần; từ chối giữ nguyên lịch; xác nhận lặp không lưu trùng; 409 khi lịch đổi, đề xuất quá giờ hoặc đã đóng |
| BR-04 | High | TV2, TV4, TV5 | `TS-20` đến `TS-25e` | Thiếu hạn chót bị từ chối (400); hạn chót đã qua vẫn lưu kèm `DEADLINE_PASSED`; thời lượng việc cần làm mặc định 60 phút; thẻ Kanban không nhận thời lượng |
| BR-05 | High | TV2 | `TS-26a` đến `TS-31` | Chấp nhận tệp đúng 5.242.880 byte; từ chối tệp 5.242.881 byte với 413 và không ghi bản ghi nào; giao diện chặn sớm tệp quá 5 MB |
| BR-06 | High | TV2 | `TS-32` đến `TS-41c` | Tệp rỗng, sai mã hóa, thiếu trường bắt buộc, thời gian kết thúc không sau thời gian bắt đầu hoặc tên quá 200 ký tự bị từ chối toàn bộ (422); trả tối đa 20 lỗi đầu kèm `totalErrors` và kèm số dòng gốc với các lỗi xác định được vị trí dòng (lỗi cấp tệp bỏ trống trường `line`) |
| BR-07 | High | TV2, TV3, TV4, TV5 | `TS-42` đến `TS-51c` | Chỉ nhận ISO 8601 hậu tố `Z`, từ chối offset; lưu UTC không phụ thuộc múi giờ máy chủ; 06:30 giờ Việt Nam lưu thành 23:30Z hôm trước; thống kê tuần và mốc nhắc việc tính đúng ranh giới ngày |
| BR-08 | High | TV1, TV2, TV4, TV5 | `TS-52` đến `TS-64` | Tầng ứng dụng chuẩn hóa NFC, cắt khoảng trắng hai đầu rồi đếm ký tự và kiểm tra biên 1, 100, 101 ký tự (tên nhóm, tên hiển thị) và 1, 200, 201 ký tự (việc cần làm, sự kiện cố định, đề xuất họp, thẻ Kanban, tiêu đề thông báo); tầng CSDL kiểm tra độ dài và điều kiện `btrim` tương ứng |

Sáu kịch bản tích hợp liên module tại Bảng PL.12 kiểm tra sự khớp dữ liệu giữa các module dùng chung bảng.

**Bảng PL.12: Kịch bản kiểm thử tích hợp liên module**

| **Mã** | **Module** | **Luồng được xác minh** |
| :--- | :--- | :--- |
| IT-01 | TV1, TV2, TV3 | Tạo sự kiện cố định và việc cần làm, gọi xếp lịch, xác nhận đề xuất và kiểm tra lịch tuần |
| IT-02 | TV2, TV3 | Báo lỡ khung giờ học, nhận tối đa 2 khung bù không trùng lịch cố định và chọn 1 khung (kịch bản demo 2) |
| IT-03 | TV1, TV2, TV4 | Nhóm 5 thành viên nạp `.ics`, Trưởng nhóm tìm giờ họp theo BR-02, gửi lời mời và theo dõi phản hồi (kịch bản demo 1) |
| IT-04 | TV1, TV2, TV3, TV5 | Tạo, giao, chuyển cột, lọc, sửa, xóa thẻ Kanban; đánh dấu khung đã học, xóa việc gốc và đối chiếu thống kê tuần |
| IT-05 | TV2 | Toàn chu trình nạp tệp: biên 5 MB, vượt 5 MB (413), cảnh báo trùng lịch, từ chối toàn bộ (422) và giới hạn 20 dòng lỗi |
| IT-06 | TV1, TV4, TV5 | Vòng đời tài khoản và nhóm: đăng ký, liên kết mời, tham gia, chuyển quyền, rời nhóm gỡ giao thẻ và xóa nhóm |

Nhóm ghi nhận lỗi phát hiện được thành Issue nhãn `bug` theo 4 mức: Blocker (vi phạm BR-01, BR-02 hoặc hỏng kịch bản demo, sửa trong ngày), High (vi phạm BR-03 đến BR-08, sửa trong Sprint hiện tại), Normal và Low. Một đợt phát hành đạt khi 100% ca mức Blocker và High đạt, không còn lỗi Blocker hoặc High đang mở, tiêu chí độ bao phủ unit test của backend đạt tối thiểu 70% số dòng (cấu hình Vitest hiện tại đo trực tiếp khối tiện ích `src/utils/**/*.ts` với ngưỡng nhánh 95%), cả 8 quy định nghiệp vụ có ca đạt và 2 kịch bản E2E hoàn tất nghiệm thu.
