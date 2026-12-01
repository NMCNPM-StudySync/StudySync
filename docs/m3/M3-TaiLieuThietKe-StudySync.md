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

Mô hình quan niệm biểu diễn miền dữ liệu nghiệp vụ của hệ thống StudySync bằng Mô hình Thực thể - Quan hệ mở rộng (Enhanced Entity-Relationship, EER) ở mức ngữ nghĩa, độc lập với hệ quản trị cơ sở dữ liệu (CSDL) và các chi tiết cài đặt vật lý. Từ các yêu cầu chức năng và quy định nghiệp vụ đã chốt ở Báo cáo Yêu cầu (M2), nhóm xác định 14 thực thể ngữ nghĩa và 24 mối quan hệ chia theo 5 phân hệ (Module TV1 đến TV5). Các thực thể này tương ứng với 14 bảng dữ liệu vật lý ở mục 4.2 và các lớp thực thể miền minh họa ở Phụ lục B.

### 2.1 Sơ đồ mô hình quan niệm (EER)

Sơ đồ EER của toàn hệ thống StudySync thể hiện 14 thực thể, thuộc tính định danh, các thuộc tính ngữ nghĩa cốt lõi và bản số quan hệ theo ký pháp Crow's Foot (xem Hình 2.1). Hai quan hệ nhiều-nhiều có mang thuộc tính nghiệp vụ riêng được biểu diễn bằng thực thể kết hợp viền đôi là Thành viên nhóm và Lời mời.

<p align="center">
  <img src="./images/hinh-2.1-mo-hinh-quan-niem.png" alt="Sơ đồ mô hình quan niệm EER của hệ thống StudySync" width="100%">
</p>
<p align="center"><em>Hình 2.1: Sơ đồ mô hình quan niệm (EER) của hệ thống StudySync</em></p>

### 2.2 Diễn giải 14 thực thể ngữ nghĩa và thuộc tính cốt lõi

Danh sách 14 thực thể và ngữ nghĩa nghiệp vụ của từng thực thể được tổng hợp theo 5 phân hệ tại Bảng 2.1. Mọi mốc thời gian trong mô hình được người dùng nhập và xem theo giờ Việt Nam (UTC+7), còn hệ thống chuẩn hóa theo giờ phối hợp quốc tế (UTC) để bảo đảm phép tính khoảng thời gian luôn thống nhất (BR-07). Mọi tên gọi của người dùng, nhóm, sự kiện, việc cần làm, buổi họp và thẻ Kanban đều được chuẩn hóa Unicode và cắt khoảng trắng hai đầu trước khi kiểm tra độ dài (BR-08).

**Bảng 2.1: Danh mục 14 thực thể ngữ nghĩa và thuộc tính cốt lõi của StudySync**

| **STT** | **Phân hệ** | **Thực thể (tên lớp miền)** | **Thuộc tính định danh và thuộc tính cốt lõi** | **Ngữ nghĩa nghiệp vụ và quy định liên quan** |
| :---: | :---: | :--- | :--- | :--- |
| 1 | TV1 | **Người dùng** (`User`) | **Mã người dùng** (định danh); Địa chỉ email (duy nhất); Mật khẩu bảo mật (dạng băm); Tên hiển thị (1 đến 100 ký tự); Thời điểm tạo tài khoản. | Đại diện cho tài khoản cá nhân của một Sinh viên sử dụng ứng dụng để quản lý lịch học và tham gia các nhóm đồ án (U001, U002, U006). Email và mật khẩu là dữ liệu riêng tư, không trả cho thành viên khác trong nhóm (BR-02). |
| 2 | TV1 | **Nhóm** (`Group`) | **Mã nhóm** (định danh); Tên nhóm (1 đến 100 ký tự); Thời điểm tạo nhóm. | Không gian làm việc chung của một nhóm đồ án, dùng để tìm giờ họp chung và theo dõi thẻ Kanban (U003, U007). Nhiều nhóm được phép trùng tên. Khi thành viên cuối cùng rời nhóm, nhóm bị giải tán cùng toàn bộ dữ liệu chỉ thuộc về nhóm, còn dữ liệu cá nhân của Sinh viên giữ nguyên. |
| 3 | TV1 | **Thành viên nhóm** (`GroupMember`, thực thể kết hợp) | **Mã thành viên nhóm** (định danh); Cặp duy nhất (Nhóm, Người dùng); Vai trò trong nhóm (Trưởng nhóm, Thành viên nhóm); Quyền tổ chức họp (ủy quyền); Thời điểm tham gia nhóm. | Biểu diễn quan hệ nhiều-nhiều giữa Người dùng và Nhóm kèm thông tin phân quyền theo từng nhóm (U003, U005, U007, U036). Mỗi nhóm luôn có đúng một Trưởng nhóm tại mọi thời điểm. Trưởng nhóm mặc nhiên có quyền tổ chức họp và có thể bật hoặc tắt quyền này cho Thành viên nhóm khác; quyền ủy quyền tự mất khi thành viên rời nhóm. |
| 4 | TV1 | **Liên kết mời** (`InvitationLink`) | **Mã liên kết mời** (định danh); Mã mời ngẫu nhiên (duy nhất); Thời điểm hết hạn (7 ngày); Thời điểm tạo hoặc làm mới. | Đường dẫn do Trưởng nhóm tạo để Sinh viên tham gia nhóm mà không phải thêm thủ công (U004, U005). Tại một thời điểm, mỗi Nhóm chỉ duy trì tối đa một Liên kết mời còn hiệu lực; khi Trưởng nhóm tạo lại liên kết, mã mời cũ lập tức mất hiệu lực. |
| 5 | TV2 | **Sự kiện cố định** (`FixedEvent`) | **Mã sự kiện cố định** (định danh); Tiêu đề (1 đến 200 ký tự); Loại sự kiện (Buổi học, Lịch thi, Ca làm thêm, Khác); Thời điểm bắt đầu; Thời điểm kết thúc (sau bắt đầu); Địa điểm (tùy chọn); Ghi chú (tùy chọn); Nguồn nhập (Thủ công, .ics, .csv). | Khoảng thời gian bận không dời được của Sinh viên, hiểu theo khoảng nửa mở từ bắt đầu đến trước kết thúc nên hai khoảng nối tiếp không tính là trùng (BR-01, U011). Sinh viên tự nhập hai sự kiện chồng nhau vẫn được lưu kèm cảnh báo. Khi tìm giờ họp nhóm, chỉ khoảng thời gian bắt đầu và kết thúc được dùng để xác định trạng thái bận hoặc rảnh; tiêu đề, loại, địa điểm và ghi chú giữ riêng tư (BR-02). |
| 6 | TV2 | **Việc cần làm** (`Task`) | **Mã việc cần làm** (định danh); Tên việc (1 đến 200 ký tự); Hạn chót (ngày và giờ); Độ ưu tiên (Thấp, Trung bình, Cao); Độ khó (Dễ, Trung bình, Khó); Thời lượng ước tính (phút, mặc định 60 phút); Trạng thái hoàn thành. | Công việc học tập cá nhân cần hoàn thành trước hạn chót, làm đầu vào cho phân hệ xếp lịch tự động (TV3) và nhắc việc (TV4) theo U012. Hạn chót đã qua vẫn được lưu kèm cảnh báo nhưng không đưa vào xếp lịch (BR-04). Việc cần làm là dữ liệu cá nhân, không chia sẻ cho nhóm và không tính là bận khi tìm giờ họp (BR-02). |
| 7 | TV2 | **Quy tắc lặp sự kiện** (`RecurringRule`) | **Mã quy tắc lặp** (định danh); Chu kỳ lặp (Hàng ngày, Hàng tuần, Hàng tháng); Bước lặp (tối thiểu 1); Danh sách thứ trong tuần (tùy chọn); Thời điểm kết thúc lặp (tùy chọn); Số lần lặp tối đa (tùy chọn). | Mô tả quy luật lặp định kỳ để sinh chuỗi sự kiện cố định theo lịch học. Trong luồng nạp tệp `.ics`, quy tắc lặp được bung phẳng trực tiếp thành từng Sự kiện cố định độc lập với giới hạn tối đa 150 buổi trong 24 tuần; thực thể Quy tắc lặp phục vụ quản lý sự kiện lặp tạo thủ công hoặc mở rộng thao tác sửa, xóa theo chuỗi. |
| 8 | TV2 | **Lịch sử tệp nạp** (`ImportedFile`) | **Mã tệp nạp** (định danh); Tên tệp gốc; Định dạng tệp (.ics, .csv); Dung lượng tệp (tối đa 5 MB); Tổng số sự kiện đã nạp; Trạng thái xử lý (Thành công, Thất bại); Thời điểm nạp. | Ghi nhận nhật ký và siêu dữ liệu các lượt nạp thời khóa biểu từ tệp (U014, U015). Tệp vượt 5 MB bị từ chối (BR-05); tệp sai định dạng hoặc có dòng lỗi bị từ chối toàn bộ, không lưu dữ liệu rác (BR-06). Trong luồng nạp đồng bộ hiện tại, chỉ các lượt nạp hợp lệ hoàn toàn mới được ghi nhận với trạng thái Thành công; giá trị Thất bại dự phòng cho cơ chế xử lý nền. |
| 9 | TV3 | **Lượt đề xuất xếp lịch** (`ScheduleProposal`) | **Mã lượt đề xuất** (định danh); Loại đề xuất (Xếp lịch tự động, Khung giờ bù, Tái xếp lịch); Trạng thái duyệt (Đang chờ, Đã chấp nhận, Đã từ chối, Lỗi thời); Thời điểm tạo lượt đề xuất. | Đại diện cho một lần hệ thống tính và gửi phương án xếp lịch chờ Sinh viên duyệt (U021, U022, U023). Phản ánh trực tiếp quy định BR-03: lịch tuần giữ nguyên cho tới khi Sinh viên xác nhận. Trạng thái Lỗi thời phát sinh khi lịch đã đổi hoặc có khung đã qua giờ bắt đầu nên cần tính lại. Mỗi Sinh viên chỉ có tối đa một lượt ở trạng thái Đang chờ tại cùng thời điểm; riêng loại Khung giờ bù luôn gắn với đúng một Khung giờ học bị bỏ lỡ. |
| 10 | TV3 | **Khung giờ học đề xuất** (`StudySlot`) | **Mã khung giờ học** (định danh); Thời điểm bắt đầu; Thời điểm kết thúc (sau bắt đầu, tối đa 2 giờ); Trạng thái khung (Đề xuất đang chờ, Đã xếp, Đã học, Bỏ lỡ); Trạng thái dẫn xuất Cần xếp lại (tính khi đọc). | Khoảng thời gian tự học phân bổ cho một Việc cần làm trong khung 07:00 đến 22:00, không đè lên sự kiện cố định (BR-01, U021 đến U024). Nhãn Cần xếp lại không lưu cố định mà tính động khi khung Đã xếp giao sự kiện cố định hoặc kết thúc sau hạn chót. Khung Đã học và Bỏ lỡ vẫn được giữ lại khi Việc cần làm gốc bị xóa để bảo toàn số liệu thống kê giờ học tuần (US-33). |
| 11 | TV4 | **Đề xuất buổi họp** (`MeetingProposal`) | **Mã đề xuất buổi họp** (định danh); Tên buổi họp (1 đến 200 ký tự); Thời điểm bắt đầu; Thời điểm kết thúc (sau bắt đầu); Trạng thái buổi họp (Đang mở, Đã xác nhận, Đã hủy); Địa điểm (tùy chọn); Ghi chú (tùy chọn). | Phương án khung giờ họp do Người tổ chức họp chọn và gửi cho cả nhóm sau khi tìm giờ rảnh chung (U031, U032). Chỉ lưu thông tin chung của buổi họp, không chứa tên hay nội dung sự kiện cá nhân của thành viên (BR-02). Khi hủy, bản ghi chuyển trạng thái Đã hủy thay vì xóa để giữ lịch sử. |
| 12 | TV4 | **Lời mời** (`MeetingInvitation`, thực thể kết hợp) | **Mã lời mời** (định danh); Cặp duy nhất (Đề xuất buổi họp, Người dùng); Trạng thái phản hồi (Chờ phản hồi, Đã xác nhận, Đã từ chối, Đã thay thế); Thời điểm phản hồi (tùy chọn). | Biểu diễn quan hệ nhiều-nhiều giữa Đề xuất buổi họp và các Thành viên nhóm được mời (U032, U033, U034). Người tổ chức họp mặc nhiên được tính Đã xác nhận nên không phát sinh lời mời riêng. Khi có đề xuất họp mới trong cùng nhóm, các lời mời đang Chờ phản hồi của đề xuất cũ chuyển sang Đã thay thế. |
| 13 | TV4 | **Nhắc việc** (`Reminder`) | **Mã nhắc việc** (định danh); Thời điểm nhắc (24 giờ và 1 giờ trước hạn chót); Trạng thái đã gửi (Chưa gửi, Đã gửi). | Mốc thông báo trong ứng dụng tự động nhắc Sinh viên khi một Việc cần làm cá nhân chưa hoàn thành sắp đến hạn chót (U035, BR-04). Mỗi mốc của một hạn chót chỉ gửi tối đa một lần, tự hủy khi việc bị xóa hoặc hoàn thành, và không áp dụng cho Thẻ Kanban của nhóm. |
| 14 | TV5 | **Thẻ Kanban** (`KanbanCard`) | **Mã thẻ Kanban** (định danh); Tên thẻ (1 đến 200 ký tự); Cột trạng thái (Cần làm, Đang làm, Đã xong); Hạn chót (ngày và giờ); Thời điểm tạo thẻ. | Công việc chung nằm trên bảng Kanban ba cột cố định của một Nhóm (U041 đến U044, U046). Thẻ không có thời lượng ước tính (BR-04) và không lưu thứ tự kéo thả thủ công, mà sắp xếp theo hạn chót tăng dần rồi đến thời điểm tạo. Chức năng thống kê giờ học tuần (U045) tổng hợp trực tiếp từ Khung giờ học đề xuất ở trạng thái Đã học nên không phát sinh thực thể riêng. |

### 2.3 Diễn giải các mối quan hệ và đặc trưng ngữ nghĩa EER

Toàn bộ 24 mối quan hệ trong Hình 2.1 được liệt kê chi tiết tại Bảng 2.2 cùng loại quan hệ, bản số ở hai đầu và ý nghĩa nghiệp vụ tương ứng.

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
| 8 | Người dùng | Lịch sử tệp nạp | tải lên | 1-N | 1 : 0..N | Một Sinh viên có thể thực hiện nhiều lượt nạp tệp `.ics` hoặc `.csv`. |
| 9 | Người dùng | Việc cần làm | sở hữu | 1-N | 1 : 0..N | Một Sinh viên sở hữu danh sách các Việc cần làm cá nhân có hạn chót. |
| 10 | Người dùng | Lượt đề xuất xếp lịch | nhận đề xuất | 1-N | 1 : 0..N | Một Sinh viên có lịch sử nhiều Lượt đề xuất xếp lịch (tối đa một lượt đang chờ duyệt tại một thời điểm). |
| 11 | Người dùng | Khung giờ học đề xuất | sở hữu | 1-N | 1 : 0..N | Một Sinh viên sở hữu toàn bộ các Khung giờ học đề xuất trên lịch cá nhân của mình. |
| 12 | Việc cần làm | Khung giờ học đề xuất | phân bổ vào | 1-N | 0..1 : 0..N | Một Việc cần làm được chia thành một hoặc nhiều khung học (mỗi khung tối đa 2 giờ). Đầu nguồn là 0..1 vì khung Đã học và Bỏ lỡ vẫn được giữ lại để thống kê sau khi việc gốc bị xóa. |
| 13 | Lượt đề xuất xếp lịch | Khung giờ học đề xuất | đề xuất khung | 1-N | 0..1 : 0..N | Một Lượt đề xuất tạo ra nhiều khung học ở trạng thái Đề xuất đang chờ; khi lượt đề xuất được dọn dẹp, các khung đã chấp nhận vẫn tồn tại độc lập. |
| 14 | Khung giờ học đề xuất | Lượt đề xuất xếp lịch | phát sinh bù (khung bỏ lỡ) | 1-N | 0..1 : 0..N | Một Khung giờ học ở trạng thái Bỏ lỡ có thể phát sinh một hoặc nhiều Lượt đề xuất loại Khung giờ bù nếu các lượt trước bị từ chối hoặc trở nên lỗi thời (U022). |
| 15 | Khung giờ học đề xuất | Khung giờ học đề xuất | thay thế khung cũ | 1-N (đệ quy) | 0..1 : 0..N | Trong lượt tái xếp lịch (U023), một khung mới đề xuất tham chiếu đến khung Đã xếp cũ sẽ bị dời khi Sinh viên xác nhận. |
| 16 | Nhóm | Đề xuất buổi họp | tổ chức | 1-N | 1 : 0..N | Một Nhóm có thể tổ chức nhiều Đề xuất buổi họp trong suốt đồ án. |
| 17 | Người dùng | Đề xuất buổi họp | chủ trì (tổ chức họp) | 1-N | 1 : 0..N | Một Người tổ chức họp (Trưởng nhóm hoặc Thành viên được ủy quyền) tạo và chủ trì nhiều Đề xuất buổi họp. |
| 18 | Đề xuất buổi họp | Lời mời | gửi lời mời | 1-N | 1 : 0..N | Một Đề xuất buổi họp gửi Lời mời đến các thành viên còn lại của nhóm (không tự gửi cho người chủ trì; nhóm 1 người có 0 lời mời). |
| 19 | Người dùng | Lời mời | nhận và phản hồi | 1-N | 1 : 0..N | Một Thành viên nhóm nhận và phản hồi nhiều Lời mời họp. Kết hợp với quan hệ 18 tạo thành quan hệ N-N giữa Đề xuất buổi họp và Người dùng. |
| 20 | Việc cần làm | Nhắc việc | hẹn mốc nhắc | 1-N | 1 : 0..N | Một Việc cần làm chưa hoàn thành có tối đa hai mốc nhắc trước hạn chót (24 giờ và 1 giờ); việc quá hạn hoặc đã xong không tạo mốc mới. |
| 21 | Người dùng | Nhắc việc | nhận nhắc việc | 1-N | 1 : 0..N | Một Sinh viên nhận các thông báo nhắc việc của riêng mình (BR-02). |
| 22 | Nhóm | Thẻ Kanban | quản lý trên bảng | 1-N | 1 : 0..N | Mỗi Nhóm sở hữu một bảng Kanban gồm nhiều Thẻ công việc chung. |
| 23 | Người dùng | Thẻ Kanban | tạo thẻ | 1-N | 1 : 0..N | Mỗi Thẻ Kanban luôn ghi nhận một Người dùng đã tạo thẻ để kiểm tra quyền sửa và xóa (U046). |
| 24 | Người dùng | Thẻ Kanban | được giao phụ trách | 1-N | 0..1 : 0..N | Mỗi Thẻ Kanban được Trưởng nhóm giao cho tối đa một thành viên phụ trách, hoặc để trống khi chưa giao hay sau khi người phụ trách rời nhóm (U043). |

Khi đối chiếu mô hình EER của StudySync với Báo cáo M2 và thiết kế dữ liệu tại mục 4, có bốn điểm cần lưu ý về cách tổ chức thực thể và quan hệ:

1. Ở Báo cáo M2, vai trò Sinh viên, Thành viên nhóm và Trưởng nhóm được mô tả theo quan hệ bao hàm. Sang mô hình dữ liệu quan niệm, nhóm không tách Người dùng thành các lớp con tĩnh vì vai trò thay đổi theo từng Nhóm (một Sinh viên có thể là Trưởng nhóm ở nhóm A nhưng là Thành viên nhóm ở nhóm B). Thay vào đó, quan hệ N-N giữa Người dùng và Nhóm được tách thành thực thể kết hợp Thành viên nhóm, mang thuộc tính Vai trò trong nhóm và Quyền tổ chức họp (U036). Tương tự, quan hệ N-N giữa Đề xuất buổi họp và Người dùng đi qua thực thể kết hợp Lời mời để lưu trạng thái và thời điểm phản hồi của từng người.
2. Giữa Lượt đề xuất xếp lịch và Khung giờ học đề xuất (TV3) tồn tại hai quan hệ ngược chiều theo hai ngữ cảnh khác nhau: một lượt đề xuất sinh ra các khung chờ duyệt (quan hệ 13), còn một khung ở trạng thái Bỏ lỡ lại là đầu vào để tạo các lượt đề xuất khung giờ bù (quan hệ 14). Bên cạnh đó, Khung giờ học đề xuất có quan hệ đệ quy tự tham chiếu (quan hệ 15) nhằm ghi nhận khung mới sẽ thay thế cho khung Đã xếp nào khi Sinh viên xác nhận tái xếp lịch (U023).
3. Cùng một cặp thực thể có thể nối nhau qua hai quan hệ mang vai trò riêng biệt. Giữa Người dùng và Thẻ Kanban có quan hệ bắt buộc "tạo thẻ" (1 : 0..N) dùng kiểm tra quyền sửa, xóa (U046) và quan hệ tùy chọn "được giao phụ trách" (0..1 : 0..N) dùng phân công việc (U043). Tương tự, ở luồng họp nhóm (TV4), Người dùng tham gia với hai vai trò tách riêng là người chủ trì Đề xuất buổi họp (quan hệ 17) và thành viên nhận Lời mời họp (quan hệ 19).
4. Mô hình tách rạch ròi ranh giới tồn tại giữa dữ liệu nhóm và dữ liệu cá nhân. Các thực thể thuộc phạm vi nhóm (Thành viên nhóm, Liên kết mời, Đề xuất buổi họp, Lời mời, Thẻ Kanban) gắn liền với vòng đời của Nhóm và bị xóa theo khi thành viên cuối cùng rời nhóm. Ngược lại, mọi thực thể cá nhân (Sự kiện cố định, Việc cần làm, Quy tắc lặp sự kiện, Lịch sử tệp nạp, Lượt đề xuất xếp lịch, Khung giờ học đề xuất, Nhắc việc) chỉ nối trực tiếp tới Người dùng, không liên kết với Nhóm, nên vẫn giữ nguyên khi nhóm giải tán và được bảo vệ riêng tư theo BR-02. Các ràng buộc toàn vẹn và cơ chế thực thi tương ứng ở tầng CSDL được trình bày tại mục 4.1 và mục 4.2.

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
