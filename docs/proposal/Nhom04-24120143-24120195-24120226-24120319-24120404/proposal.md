# Project Proposal - StudySync

Nhập môn Công nghệ phần mềm · 18/10/2026

## Mục lục

- [Project Proposal - StudySync](#project-proposal---studysync)
  - [Mục lục](#mục-lục)
  - [1. Bảng đánh giá thành viên](#1-bảng-đánh-giá-thành-viên)
  - [2. Phát biểu bài toán sơ lược](#2-phát-biểu-bài-toán-sơ-lược)
  - [3. Giải pháp đề xuất](#3-giải-pháp-đề-xuất)
    - [3.1 Phần mềm](#31-phần-mềm)
      - [3.1.1 Danh sách các chức năng phần mềm](#311-danh-sách-các-chức-năng-phần-mềm)
      - [3.1.2 Kiến trúc tổng thể phần mềm](#312-kiến-trúc-tổng-thể-phần-mềm)
    - [3.2 Phần cứng](#32-phần-cứng)
  - [4. Kế hoạch phát triển](#4-kế-hoạch-phát-triển)
    - [4.1 Phân tích yêu cầu](#41-phân-tích-yêu-cầu)
    - [4.2 Thiết kế phần mềm](#42-thiết-kế-phần-mềm)
    - [4.3 Cài đặt phần mềm](#43-cài-đặt-phần-mềm)
    - [4.4 Kiểm thử phần mềm](#44-kiểm-thử-phần-mềm)
    - [4.5 Triển khai, bảo trì](#45-triển-khai-bảo-trì)
  - [5. Kế hoạch nhân sự và chi phí](#5-kế-hoạch-nhân-sự-và-chi-phí)
    - [5.1 Nhân sự](#51-nhân-sự)
    - [5.2 Khối lượng công việc](#52-khối-lượng-công-việc)
    - [5.3 Chi phí dự kiến](#53-chi-phí-dự-kiến)

## 1. Bảng đánh giá thành viên

| MSSV | Họ và tên | % đóng góp (tối đa 100%) | Chữ ký |
| --- | --- | --- | --- |
| 24120195 | Nguyễn Đình Trung Kiên | 100% | <img src="signatures/kien.jpg" alt="Chữ ký Nguyễn Đình Trung Kiên" width="130"> |
| 24120404 | Trịnh Nguyễn Huỳnh Nhi | 100% | <img src="signatures/nhi.png" alt="Chữ ký Trịnh Nguyễn Huỳnh Nhi" width="130"> |
| 24120226 | Lê Huỳnh Anh Thư (Thư H.A.) | 100% | <img src="signatures/thu.jpg" alt="Chữ ký Lê Huỳnh Anh Thư" width="130"> |
| 24120143 | Đỗ Quỳnh Anh Thư (Thư Q.A.) | 100% | <img src="signatures/thu.png" alt="Chữ ký Đỗ Quỳnh Anh Thư" width="130"> |
| 24120319 | Đào Ngọc Hưng | 100% | <img src="signatures/hung.PNG" alt="Chữ ký Đào Ngọc Hưng" width="130"> |

Các thành viên bắt đầu ở mức đóng góp 100%; nhóm cập nhật tỷ lệ nếu có phát sinh theo quy định nội bộ.

## 2. Phát biểu bài toán sơ lược

**STUDYSYNC - XẾP LỊCH HỌC VÀ ĐỒ ÁN NHÓM TỰ ĐỘNG**

Sinh viên cần theo dõi thời khóa biểu cố định, deadline, lịch thi và công việc cá nhân. Khi các thông tin này nằm ở nhiều nơi, sinh viên phải tự đối chiếu chúng để quyết định lúc nào học và làm bài. Việc lập kế hoạch cũng cần thay đổi khi phát sinh công việc hoặc khi sinh viên bỏ lỡ một buổi học. Đồ án nhóm đặt thêm hai yêu cầu: tìm giờ họp phù hợp với nhiều thành viên và theo dõi công việc đã giao. Cách hỏi lịch hoặc tạo khảo sát thủ công đòi hỏi từng thành viên phản hồi trước khi nhóm có thể chốt giờ. Nếu lịch thay đổi, nhóm cần kiểm tra lại các lựa chọn.

StudySync lưu thời khóa biểu, deadline và lịch thi của sinh viên trong cùng một ứng dụng web. Hệ thống xếp lịch học theo độ ưu tiên, độ khó và thời lượng của công việc. Khi lịch thay đổi, hệ thống đưa ra phương án mới để người dùng xác nhận. Trưởng nhóm đồ án hoặc thành viên được trưởng nhóm ủy quyền có thể tìm giờ họp chung và gửi lời mời; các thành viên theo dõi task trên bảng Kanban.
Sinh viên đăng ký tài khoản, cập nhật hồ sơ, tạo nhóm đồ án, mời thành viên bằng liên kết hoặc rời nhóm.
Người dùng nhập thời khóa biểu thủ công hoặc nạp tệp `.ics` và `.csv`, đồng thời khai báo deadline và lịch thi. Mỗi công việc cần có hạn chót; thời lượng mặc định là một giờ nếu người dùng không nhập. Lịch hiển thị theo tuần. Nhóm sẽ chốt giới hạn kích thước tệp, cách xử lý tệp lỗi và múi giờ mặc định trong giai đoạn phân tích yêu cầu.

Lịch học được xếp theo độ ưu tiên, độ khó và thời lượng ước tính của từng việc, tránh giờ học và lịch thi cố định. Khi có việc phát sinh hoặc người dùng bỏ lỡ một buổi, hệ thống đưa ra lịch thay thế. Lịch mới chỉ có hiệu lực sau khi người dùng xác nhận.
Trong nhóm, trưởng nhóm đồ án hoặc thành viên được trưởng nhóm ủy quyền tìm khung giờ có nhiều thành viên rảnh nhất rồi gửi lời mời xác nhận. Thành viên chỉ xem trạng thái bận hoặc rảnh, không xem tên sự kiện riêng tư. Bảng Kanban dùng để giao task; hệ thống nhắc các việc sắp đến hạn và thống kê giờ học theo tuần.
Nhóm dùng hai tình huống để kiểm thử chấp nhận: nhóm năm người tìm giờ họp chung sau khi nhập lịch cá nhân; sinh viên nhận đề xuất thời gian bù sau khi bỏ lỡ buổi ôn thi vì tăng ca. Hệ thống phải tính đến lịch cố định và chờ người dùng xác nhận. StudySync hướng đến sinh viên Việt Nam, kết hợp lịch học, lịch thi và đồ án nhóm.

Ứng dụng chạy trên trình duyệt hiện đại ở máy tính và điện thoại với giao diện responsive. Giao diện dùng React, Vite và Tailwind CSS; backend dùng Node.js và Express; dữ liệu lưu trong PostgreSQL. Mã nguồn viết bằng TypeScript và giao diện thiết kế trên Figma. Nhóm kiểm tra điều kiện và giới hạn của các dịch vụ miễn phí trước khi triển khai. Ứng dụng di động riêng, thanh toán, đồng bộ hai chiều với Google Calendar, tìm việc làm thêm và chat trong ứng dụng nằm ngoài phạm vi. Yêu cầu bảo vệ thông tin đăng nhập sẽ được xác định trong giai đoạn phân tích và thiết kế.

## 3. Giải pháp đề xuất

### 3.1 Phần mềm

#### 3.1.1 Danh sách các chức năng phần mềm

Bảng sau ghép nhu cầu của người dùng với yêu cầu tương ứng của hệ thống.

| Nhu cầu | Yêu cầu |
| --- | --- |
| Là sinh viên, tôi muốn đăng ký tài khoản và đăng nhập để sử dụng hệ thống | Quản lý tài khoản |
| Là trưởng nhóm đồ án, tôi muốn tạo nhóm và mời các bạn tham gia bằng một đường liên kết, để cả nhóm cùng dùng chung một nơi | Quản lý nhóm |
| Là sinh viên, tôi muốn nhập hoặc nạp thời khóa biểu, deadline và lịch thi vào một nơi, để không phải theo dõi rải rác | Nhập và xem lịch cá nhân |
| Là sinh viên, tôi muốn được đề xuất khung giờ học theo độ ưu tiên, độ khó và thời lượng của từng việc, để học đúng việc quan trọng mà không trùng lịch cố định | Xếp lịch học tự động |
| Là sinh viên vừa lỡ một buổi học vì việc đột xuất, tôi muốn được gợi ý khung giờ bù và xác nhận nhanh, để không phải xếp lại từ đầu | Tái xếp lịch |
| Là trưởng nhóm đồ án hoặc thành viên được trưởng nhóm ủy quyền, tôi muốn biết ngay khung giờ nhiều thành viên cùng rảnh nhất và gửi lời mời xác nhận, để không phải lập khảo sát thủ công | Tìm giờ họp chung |
| Là sinh viên, tôi muốn được nhắc khi có việc sắp đến hạn, để không trễ deadline | Nhắc việc |
| Là thành viên nhóm, tôi muốn thấy bảng giao việc trong nhóm và số giờ học mỗi tuần của mình, để theo dõi tiến độ | Giao việc bằng Kanban và thống kê giờ học |
| Là sinh viên, tôi muốn bạn cùng nhóm chỉ thấy mình đang bận hay rảnh mà không thấy tên các sự kiện riêng tư | Bảo vệ quyền riêng tư lịch cá nhân |
| Là sinh viên, tôi muốn dùng được cả trên máy tính và điện thoại | Giao diện co giãn theo màn hình |

Nhóm chia phạm vi thành năm chức năng và giao một thành viên phụ trách từng chức năng:

| Chức năng | Nội dung chính | Quy định liên quan | Phụ trách |
| --- | --- | --- | --- |
| 1. Tài khoản và nhóm | Đăng ký, đăng nhập, hồ sơ; tạo nhóm, mời thành viên bằng liên kết, rời nhóm | Thành viên chỉ thấy trạng thái bận/rảnh của nhau | Lê Huỳnh Anh Thư |
| 2. Lịch cá nhân và nhập lịch | Nhập thủ công thời khóa biểu, deadline, lịch thi; nạp tệp .ics/.csv; xem lịch tuần | Không xếp trùng lịch cố định; mỗi việc có hạn chót, thời lượng mặc định 1 giờ | Đào Ngọc Hưng |
| 3. Xếp lịch tự động | Đề xuất khung giờ học theo độ ưu tiên, độ khó, thời lượng; tái xếp lịch khi có việc phát sinh hoặc bỏ lỡ buổi học | Không xếp trùng lịch cố định; lịch mới chỉ áp dụng sau khi sinh viên xác nhận | Trịnh Nguyễn Huỳnh Nhi |
| 4. Giờ chung và nhắc việc | Tìm giờ họp nhiều người rảnh nhất, gửi lời mời để xác nhận; nhắc việc sắp đến hạn | Chỉ dùng trạng thái bận/rảnh, không lộ tên sự kiện riêng tư | Đỗ Quỳnh Anh Thư |
| 5. Kanban và thống kê | Bảng Kanban giao việc trong nhóm; thống kê giờ học theo tuần | Mỗi việc phải có hạn chót | Nguyễn Đình Trung Kiên |


**Phân tích đối thủ**

Bảng này ghi lại các điểm khác biệt ban đầu của một số công cụ có chức năng liên quan. Nhóm cần kiểm chứng các nhận định này trong giai đoạn phân tích yêu cầu.

| Đối thủ | Hạn chế so với nhu cầu của StudySync |
| --- | --- |
| Google Calendar | Chỉ lưu sự kiện; tìm giờ chung cần cả nhóm chia sẻ lịch, chưa xét deadline và độ ưu tiên. |
| Notion, Todoist | Quản lý công việc nhưng không gắn với thời khóa biểu để tự xếp giờ học. |
| Reclaim, Motion | Xếp lịch cho người đi làm, giao diện tiếng Anh và có phí; không hướng đến lớp học, đồ án nhóm. |
| When2meet, Doodle | Thành viên tự nhập giờ rảnh cho từng cuộc họp. |

#### 3.1.2 Kiến trúc tổng thể phần mềm

Kiến trúc gồm ba tầng: giao diện React gửi yêu cầu JSON đến REST API trên Node.js và Express; backend xử lý nghiệp vụ và truy vấn PostgreSQL qua SQL. Logic xếp lịch và tìm giờ chung dùng chung thư viện xử lý khoảng thời gian, có thể kiểm thử độc lập. Cơ sở dữ liệu lưu người dùng, nhóm, thành viên, sự kiện cố định, công việc, khung giờ học, đề xuất họp, lời mời, nhắc việc và thẻ Kanban. Nhóm chốt ERD và nhà cung cấp dịch vụ sau khi hoàn tất phân tích yêu cầu và kiểm tra giới hạn gói miễn phí.
```mermaid
flowchart LR
    subgraph TD["Trình duyệt"]
        FE["React + Vite + Tailwind CSS<br/>Giao diện responsive trên máy tính và điện thoại"]
    end

    subgraph BE["Backend Node.js + Express"]
        API["REST API cho 5 chức năng"]
        LOGIC["Hàm thuần: xếp lịch, tìm giờ chung"]
        LIB["Thư viện khoảng thời gian dùng chung"]
        API --> LOGIC --> LIB
    end

    DB[("PostgreSQL<br/>Cơ sở dữ liệu")]

    FE <-->|JSON| API
    BE <-->|SQL| DB
```

### 3.2 Phần cứng

| Nhóm sử dụng | Thiết bị và yêu cầu |
| --- | --- |
| Sinh viên sử dụng ứng dụng | Máy tính để bàn, laptop hoặc điện thoại có trình duyệt web hiện đại. Cần kết nối Internet để truy cập ứng dụng và dữ liệu nhóm. Giao diện responsive hỗ trợ nhiều kích cỡ màn hình. |
| Nhóm phát triển | Máy tính cá nhân của năm thành viên để lập trình và kiểm thử. Các máy này chạy môi trường phát triển cục bộ, trình duyệt kiểm tra giao diện và công cụ làm việc nhóm như GitHub, Figma, Google Workspace. |
| Máy chủ và cơ sở dữ liệu | Nhóm không mua máy chủ riêng. Backend và PostgreSQL chạy trên dịch vụ hosting và cơ sở dữ liệu có gói miễn phí. Nhà cung cấp và giới hạn tài nguyên sẽ được chốt sau khi kiểm tra ở Sprint 0. |

Đề bài chưa quy định cấu hình tối thiểu về CPU, RAM, dung lượng lưu trữ hoặc phiên bản trình duyệt. Nhóm sẽ xác định các ngưỡng hỗ trợ khi hoàn thiện yêu cầu và chọn dịch vụ triển khai.

## 4. Kế hoạch phát triển

Nhóm áp dụng quy trình kết hợp (Hybrid): báo cáo và mốc làm việc theo thứ tự các giai đoạn của môn học, còn giai đoạn cài đặt chia thành các sprint ngắn. Bốn báo cáo lần lượt gồm Yêu cầu, Phân tích thiết kế, UI và Testing, và Báo cáo cuối kỳ. Kế hoạch hiện chia Tuần 6-9 thành bốn sprint, mỗi sprint kéo dài một tuần. Sprint 0 diễn ra ở Tuần 3 để dựng phần kỹ thuật dùng chung khi nhóm còn hoàn thiện yêu cầu. Thời lượng và nội dung sprint có thể thay đổi sau khi backlog được xác nhận.

Kế hoạch kéo dài 13 tuần. Hạn nội bộ sớm hơn hạn chính thức một ngày. Nhóm họp qua Google Meet lúc 20:00 Thứ Năm hằng tuần để xem bản chạy được, ghi vướng mắc và chọn việc cho sprint tiếp theo.

GitHub Projects và Issues là nơi duy nhất ghi backlog, sprint, người thực hiện và người review. Các thẻ đi qua các trạng thái Backlog, Todo, In progress, In review và Done. Mỗi thay đổi mã nguồn được gửi qua Pull Request; nhánh main được bảo vệ và cần ít nhất một lượt review trước khi gộp. Nhóm dùng GitHub Actions cho các kiểm tra tự động cơ bản. Google Sheets lưu thông tin đóng góp, nhật ký họp, danh mục tài liệu và test case.

Báo cáo và buổi gặp giảng viên là các mốc rà soát theo giai đoạn. Trong từng sprint, nhóm tích hợp phần việc đã xong, review bản chạy được và chọn việc tiếp theo. Kiểm thử diễn ra xuyên suốt giai đoạn cài đặt; Tuần 10 dành cho kiểm thử hệ thống, hồi quy và chấp nhận. Theo phương án hiện tại, nhóm khóa tính năng cuối Tuần 9 và đóng băng mã cuối Tuần 11. Nhóm sẽ điều chỉnh hai mốc này nếu tiến độ thực tế thay đổi.

| Giai đoạn | Thời gian (tạm tính) | Thành phẩm chính và mốc kiểm tra |
| --- | --- | --- |
| Khởi động | Tuần 1 | Proposal, chốt vai trò, tạo kho mã nguồn, GitHub Projects và bảng theo dõi phụ trợ (M1) |
| Phân tích yêu cầu | Tuần 2-3 | User story, tiêu chí chấp nhận, use case, quy định nghiệp vụ; Báo cáo Yêu cầu (M2) |
| Thiết kế phần mềm | Tuần 4-5 | Kiến trúc, ERD, API, biểu đồ, wireframe và mockup; Báo cáo Thiết kế (M3), gặp giảng viên |
| Cài đặt | Tuần 6-9 (tạm tính) | Bốn sprint, các bản v0.1-v0.4; demo tiến độ giai đoạn 2 (M4); dự kiến khóa tính năng cuối Tuần 9 |
| Kiểm thử | Tuần 10 | Test plan, test case, báo cáo lỗi, kiểm thử chấp nhận; Báo cáo UI và Testing (M5) |
| Triển khai, bảo trì | Tuần 11-13 | Bản ổn định, hướng dẫn sử dụng, Báo cáo cuối kỳ, slide, video demo và bảo vệ (M6) |

### 4.1 Phân tích yêu cầu

Trong Tuần 2-3, từng thành viên soạn user story và use case cho chức năng mình phụ trách. Kiên tổng hợp backlog, tiêu chí chấp nhận và thứ tự ưu tiên; Thư H.A. review yêu cầu. Nhóm làm rõ giới hạn tệp nhập, cách xử lý tệp lỗi, múi giờ và độ dài tên nhóm hoặc tên việc. Buổi làm việc với giảng viên dùng để xác nhận các yêu cầu còn mở. Trong Tuần 3 (Sprint 0), Nhi hoàn thiện khung backend và thư viện xử lý khoảng thời gian có kiểm thử; các thành viên khác dựng khung giao diện, đăng nhập và schema cơ sở dữ liệu tạm để thử nghiệm. Schema chính thức sẽ được cập nhật sau khi nhóm chốt ERD ở Tuần 4-5.

**Thành phẩm:** Báo cáo Yêu cầu phần mềm.

### 4.2 Thiết kế phần mềm

Trong Tuần 4-5, nhóm hoàn thiện kiến trúc và API, ERD, từ điển dữ liệu, biểu đồ trình tự và biểu đồ lớp cho các chức năng chính. Kiên và Hưng chuẩn bị wireframe, sau đó nhóm hoàn thiện mockup trên Figma. Thư H.A. chủ trì báo cáo thiết kế; Thư Q.A. cùng Lê Huỳnh Anh Thư viết ERD. Thư Q.A. viết sequence/class cho Chức năng 4 (Giờ chung và nhắc việc), đồng thời soát tổng thể và tính nhất quán. Nhi soát chéo ERD và sequence/class của Chức năng 4. Nhóm trình bày thiết kế với giảng viên ở mốc M3 và ghi lại các điểm cần chỉnh.

**Thành phẩm:** Báo cáo Phân tích thiết kế hệ thống.

### 4.3 Cài đặt phần mềm

Kế hoạch hiện tại chia Tuần 6-9 thành bốn sprint, mỗi sprint một tuần. Mỗi sprint bắt đầu bằng việc chọn các issue ưu tiên trên GitHub Projects, giao người làm và người review. Trong tuần, thành viên cập nhật trạng thái thẻ và gửi Pull Request khi hoàn thành phần việc. Tại buổi họp Thứ Năm, nhóm review bản chạy được, xử lý vướng mắc và lên kế hoạch cho sprint sau. Mỗi sprint tạo một bản tăng dần, từ v0.1 đến v0.4.

Sprint 1 tập trung vào tài khoản, cập nhật hồ sơ, tạo nhóm, mời thành viên, rời nhóm, lịch cố định và lịch tuần. Sprint 2 bổ sung nhập `.ics`/`.csv`, khai báo deadline, lịch thi và thời lượng công việc, xếp lịch bản đầu, đồng thời tìm giờ chung. Sprint 3 phát triển tái xếp lịch có xác nhận, lời mời họp, nhắc việc, Kanban và thống kê. Sprint 4 tích hợp các module, xử lý lỗi và hoàn thiện quyền riêng tư. Nhóm chỉ nhận thêm việc khi còn đủ thời gian và không ảnh hưởng các yêu cầu đã xác nhận.

Mọi Pull Request cần ít nhất một thành viên khác review; kiểm tra tự động cơ bản phải đạt trước khi gộp vào main. Reviewer theo mảng gồm: Kiên review giao diện, Nhi review backend và engine, Thư H.A. review cơ sở dữ liệu và CI, Thư Q.A. review kiểm thử. Nhóm ghi người review trên từng issue/PR và đổi người khi trùng người thực hiện hoặc khi có thành viên quá tải. Khi một thành viên gặp vướng kỹ thuật, nhóm xem lại phân công tại buổi họp tuần.

**Thành phẩm:** bốn bản phần mềm từ v0.1 đến v0.4.

### 4.4 Kiểm thử phần mềm

Trong mỗi sprint, người làm và reviewer kiểm tra chức năng cùng các trường hợp liên quan trước khi đóng issue. Tuần 10 dành cho kiểm thử hệ thống và hồi quy trên các module đã tích hợp. Nhóm lập test plan, chạy test case, ghi lỗi theo mức Blocker, High, Normal hoặc Low và ưu tiên sửa lỗi nghiêm trọng trước. Các trường hợp kiểm tra engine gồm lịch trống, lịch kín, khoảng thời gian trùng nhau và không có giờ chung. Nhóm kiểm thử chấp nhận theo hai kịch bản ở mục 2 bằng dữ liệu chuẩn bị sẵn.

**Thành phẩm:** kế hoạch kiểm thử, danh sách ca kiểm thử, báo cáo lỗi, Báo cáo Giao diện và Kiểm thử.

### 4.5 Triển khai, bảo trì

Theo kế hoạch hiện tại, Tuần 11-13 dành cho sửa lỗi, triển khai, sao lưu và chuẩn bị bảo vệ; mã nguồn dự kiến đóng băng vào cuối Tuần 11. Tuần 12 dành cho báo cáo cuối kỳ, hướng dẫn sử dụng, slide, kịch bản và video demo; nhóm chạy thử lần đầu vào cuối tuần. Tuần 13 dành cho lần chạy thử cuối, nộp bài và bảo vệ. Nếu hosting gặp sự cố, nhóm dùng bản chạy cục bộ và video demo. Lịch tuần sẽ cập nhật theo thông báo của giảng viên.

**Thành phẩm:** bản chạy ổn định, hướng dẫn sử dụng, Báo cáo cuối kỳ, slide, video demo.

## 5. Kế hoạch nhân sự và chi phí

### 5.1 Nhân sự

Dự án do năm thành viên thực hiện. Mỗi người đảm nhiệm các vai trò phù hợp với năng lực và phụ trách một chức năng, đồng thời có một người dự phòng cho chức năng đó.

| Thành viên | Vai trò chính | Vai trò phụ | Chức năng phụ trách | Người dự phòng |
| --- | --- | --- | --- | --- |
| Nguyễn Đình Trung Kiên | Trưởng nhóm dự án (Scrum Master), phân tích nghiệp vụ và Product Owner | Thiết kế giao diện và trải nghiệm người dùng | Kanban và thống kê | Đào Ngọc Hưng |
| Trịnh Nguyễn Huỳnh Nhi | Trưởng nhóm kỹ thuật phía máy chủ (xem lại mã nguồn) | Cố vấn kiểm thử tự động | Xếp lịch tự động | Lê Huỳnh Anh Thư |
| Lê Huỳnh Anh Thư | Kiến trúc sư hệ thống và cơ sở dữ liệu, DevOps và phát hành | Cùng xem lại yêu cầu | Tài khoản và nhóm | Trịnh Nguyễn Huỳnh Nhi |
| Đỗ Quỳnh Anh Thư | Kiểm thử chất lượng, biên tập và soát tài liệu | Viết ERD cùng Lê Huỳnh Anh Thư; sequence/class cho Chức năng 4 (Giờ chung và nhắc việc) | Giờ chung và nhắc việc | Nguyễn Đình Trung Kiên |
| Đào Ngọc Hưng | Lập trình viên fullstack | Hỗ trợ DevOps | Lịch cá nhân và nhập lịch | Nguyễn Đình Trung Kiên |

Trong proposal này, “trưởng nhóm dự án” là Nguyễn Đình Trung Kiên, người điều phối nhóm thực hiện đồ án; “trưởng nhóm đồ án” là vai trò người dùng trong StudySync, có thể ủy quyền cho thành viên khác tìm giờ họp và gửi lời mời. Nguyễn Đình Trung Kiên là người trình bày chính; mỗi thành viên tự giải thích phần chức năng của mình khi giảng viên hỏi.

### 5.2 Khối lượng công việc

Mỗi người dành khoảng 8 giờ mỗi tuần trong 13 tuần, tổng cộng 520 giờ cho cả nhóm. Nhóm ước tính phân bổ thời gian như sau:

| Nhóm công việc | Tỷ lệ | Số giờ |
| --- | --- | --- |
| Yêu cầu và thiết kế | khoảng 30% | khoảng 156 |
| Lập trình | khoảng 40% | khoảng 208 |
| Kiểm thử | khoảng 15% | khoảng 78 |
| Báo cáo cuối kỳ và demo | khoảng 15% | khoảng 78 |

### 5.3 Chi phí dự kiến

Dự án không phát sinh chi phí bằng tiền: nhóm dùng máy cá nhân của thành viên và các gói miễn phí (GitHub, dịch vụ lưu trữ trực tuyến, PostgreSQL, Figma, Google Workspace cá nhân).

| Khoản mục | Dự kiến |
| --- | --- |
| Nhân sự | 5 người × 8 giờ/tuần × 13 tuần = 520 giờ |
| Thiết bị | Máy cá nhân của thành viên |
| Hạ tầng và công cụ | Gói miễn phí |
| Chi phí bằng tiền | 0 đồng |
