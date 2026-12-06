**TRƯỜNG ĐẠI HỌC KHOA HỌC TỰ NHIÊN, ĐHQG-HCM**  
**KHOA CÔNG NGHỆ THÔNG TIN - BỘ MÔN CÔNG NGHỆ PHẦN MỀM**  
**MÔN HỌC: NHẬP MÔN CÔNG NGHỆ PHẦN MỀM**  

---

# BÁO CÁO PHÂN TÍCH YÊU CẦU (M2)

**Đồ án:** StudySync - Ứng dụng hỗ trợ quản lý lịch học và tối ưu thời gian cho sinh viên  
**Nhóm thực hiện:** Nhóm 04

## Mục lục

- [BÁO CÁO PHÂN TÍCH YÊU CẦU (M2)](#báo-cáo-phân-tích-yêu-cầu-m2)
  - [Mục lục](#mục-lục)
  - [Các nội dung chính](#các-nội-dung-chính)
  - [1. Bảng đánh giá thành viên](#1-bảng-đánh-giá-thành-viên)
  - [2. Mô tả bài toán](#2-mô-tả-bài-toán)
    - [2.1 Nghiệp vụ bài toán](#21-nghiệp-vụ-bài-toán)
    - [2.2 Môi trường hoạt động](#22-môi-trường-hoạt-động)
    - [2.3 Ràng buộc về thiết kế và triển khai](#23-ràng-buộc-về-thiết-kế-và-triển-khai)
  - [3. Tổng quan yêu cầu](#3-tổng-quan-yêu-cầu)
    - [3.1 Danh sách các stakeholder](#31-danh-sách-các-stakeholder)
    - [3.2 Danh sách yêu cầu](#32-danh-sách-yêu-cầu)
      - [3.2.1 Đặc tả yêu cầu chức năng](#321-đặc-tả-yêu-cầu-chức-năng)
        - [Nhóm 1. Tài khoản và nhóm (Module TV1)](#nhóm-1-tài-khoản-và-nhóm-module-tv1)
        - [Nhóm 2. Lịch cá nhân và nhập lịch (Module TV2)](#nhóm-2-lịch-cá-nhân-và-nhập-lịch-module-tv2)
        - [Nhóm 3. Xếp lịch tự động (Module TV3)](#nhóm-3-xếp-lịch-tự-động-module-tv3)
        - [Nhóm 4. Giờ chung và nhắc việc (Module TV4)](#nhóm-4-giờ-chung-và-nhắc-việc-module-tv4)
        - [Nhóm 5. Kanban và thống kê (Module TV5)](#nhóm-5-kanban-và-thống-kê-module-tv5)
      - [3.2.2 Đặc tả yêu cầu phi chức năng](#322-đặc-tả-yêu-cầu-phi-chức-năng)
        - [Nhóm A. Khả năng sử dụng](#nhóm-a-khả-năng-sử-dụng)
        - [Nhóm B. Bảo mật và quyền riêng tư](#nhóm-b-bảo-mật-và-quyền-riêng-tư)
        - [Nhóm C. Tính đúng đắn của dữ liệu thời gian](#nhóm-c-tính-đúng-đắn-của-dữ-liệu-thời-gian)
        - [Nhóm D. Giao tiếp giữa các thành phần](#nhóm-d-giao-tiếp-giữa-các-thành-phần)
        - [Nhóm E. Khả năng kiểm thử và bảo trì](#nhóm-e-khả-năng-kiểm-thử-và-bảo-trì)
  - [4. Đặc tả yêu cầu](#4-đặc-tả-yêu-cầu)
    - [4.1 Sơ đồ Use Case](#41-sơ-đồ-use-case)
      - [Tác nhân](#tác-nhân)
      - [Quan hệ trong sơ đồ](#quan-hệ-trong-sơ-đồ)
    - [4.2 Đặc tả Use Case](#42-đặc-tả-use-case)
      - [Nhóm 1. Tài khoản và nhóm (Module TV1): U001 đến U010](#nhóm-1-tài-khoản-và-nhóm-module-tv1-u001-đến-u010)
        - [4.2.1 Đặc tả Use Case U001](#421-đặc-tả-use-case-u001)
        - [4.2.2 Đặc tả Use Case U002](#422-đặc-tả-use-case-u002)
        - [4.2.3 Đặc tả Use Case U003](#423-đặc-tả-use-case-u003)
        - [4.2.4 Đặc tả Use Case U004](#424-đặc-tả-use-case-u004)
        - [4.2.5 Đặc tả Use Case U005](#425-đặc-tả-use-case-u005)
        - [4.2.6 Đặc tả Use Case U006](#426-đặc-tả-use-case-u006)
        - [4.2.7 Đặc tả Use Case U007](#427-đặc-tả-use-case-u007)
      - [Nhóm 2. Lịch cá nhân và nhập lịch (Module TV2): U011 đến U020](#nhóm-2-lịch-cá-nhân-và-nhập-lịch-module-tv2-u011-đến-u020)
        - [4.2.8 Đặc tả Use Case U011](#428-đặc-tả-use-case-u011)
        - [4.2.9 Đặc tả Use Case U012](#429-đặc-tả-use-case-u012)
        - [4.2.10 Đặc tả Use Case U013](#4210-đặc-tả-use-case-u013)
        - [4.2.11 Đặc tả Use Case U014](#4211-đặc-tả-use-case-u014)
        - [4.2.12 Đặc tả Use Case U015](#4212-đặc-tả-use-case-u015)
      - [Nhóm 3. Xếp lịch tự động (Module TV3): U021 đến U030](#nhóm-3-xếp-lịch-tự-động-module-tv3-u021-đến-u030)
        - [4.2.13 Đặc tả Use Case U021](#4213-đặc-tả-use-case-u021)
        - [4.2.14 Đặc tả Use Case U022](#4214-đặc-tả-use-case-u022)
        - [4.2.15 Đặc tả Use Case U023](#4215-đặc-tả-use-case-u023)
        - [4.2.16 Đặc tả Use Case U024](#4216-đặc-tả-use-case-u024)
      - [Nhóm 4. Giờ chung và nhắc việc (Module TV4): U031 đến U040](#nhóm-4-giờ-chung-và-nhắc-việc-module-tv4-u031-đến-u040)
        - [4.2.17 Đặc tả Use Case U031](#4217-đặc-tả-use-case-u031)
        - [4.2.18 Đặc tả Use Case U032](#4218-đặc-tả-use-case-u032)
        - [4.2.19 Đặc tả Use Case U033](#4219-đặc-tả-use-case-u033)
        - [4.2.20 Đặc tả Use Case U034](#4220-đặc-tả-use-case-u034)
        - [4.2.21 Đặc tả Use Case U035](#4221-đặc-tả-use-case-u035)
        - [4.2.22 Đặc tả Use Case U036](#4222-đặc-tả-use-case-u036)
      - [Nhóm 5. Kanban và thống kê (Module TV5): U041 đến U050](#nhóm-5-kanban-và-thống-kê-module-tv5-u041-đến-u050)
        - [4.2.23 Đặc tả Use Case U041](#4223-đặc-tả-use-case-u041)
        - [4.2.24 Đặc tả Use Case U042](#4224-đặc-tả-use-case-u042)
        - [4.2.25 Đặc tả Use Case U043](#4225-đặc-tả-use-case-u043)
        - [4.2.26 Đặc tả Use Case U044](#4226-đặc-tả-use-case-u044)
        - [4.2.27 Đặc tả Use Case U045](#4227-đặc-tả-use-case-u045)
        - [4.2.28 Đặc tả Use Case U046](#4228-đặc-tả-use-case-u046)
  - [5. Bản mẫu (Prototype)](#5-bản-mẫu-prototype)
    - [5.1 Bộ giao diện dùng chung](#51-bộ-giao-diện-dùng-chung)
    - [5.2 Các màn hình chính](#52-các-màn-hình-chính)
      - [5.2.1 Quản lý nhóm (Module TV1; U003, U004)](#521-quản-lý-nhóm-module-tv1-u003-u004)
      - [5.2.2 Lịch tuần (Module TV2; U013)](#522-lịch-tuần-module-tv2-u013)
      - [5.2.3 Xếp lịch (Module TV3; U021)](#523-xếp-lịch-module-tv3-u021)
      - [5.2.4 Buổi học bị lỡ (Module TV3; U022)](#524-buổi-học-bị-lỡ-module-tv3-u022)
      - [5.2.5 Giờ rảnh chung của nhóm (Module TV4; U031)](#525-giờ-rảnh-chung-của-nhóm-module-tv4-u031)
      - [5.2.6 Phản hồi lời mời họp (Module TV4; U034)](#526-phản-hồi-lời-mời-họp-module-tv4-u034)
      - [5.2.7 Bảng Kanban của nhóm (Module TV5; U041 đến U044, U046)](#527-bảng-kanban-của-nhóm-module-tv5-u041-đến-u044-u046)
      - [5.2.8 Thống kê giờ học (Module TV5; U045)](#528-thống-kê-giờ-học-module-tv5-u045)

## Các nội dung chính

Mục tiêu tài liệu tập trung vào các chủ đề:

- Tạo ra tài liệu phân tích yêu cầu
- Hoàn chỉnh tài liệu phân tích yêu cầu với các nội dung:
  - Mô tả phát biểu bài toán
  - Tổng quan về các yêu cầu (chức năng và phi chức năng), Stakeholders.
  - Mô hình use case
  - Đặc tả use case
  - Vẽ mô hình prototype, mockups giao diện của hệ thống
- Đọc hiểu tài liệu phân tích yêu cầu.

## 1. Bảng đánh giá thành viên

| MSSV | Họ tên | % đóng góp (tối đa 100%) | Chữ ký |
|---|---|---|---|
| 24120195 | Nguyễn Đình Trung Kiên | 100% | <img src="signatures/kien.jpg" alt="Chữ ký Nguyễn Đình Trung Kiên" width="130"> |
| 24120404 | Trịnh Nguyễn Huỳnh Nhi | 100% | <img src="signatures/nhi.png" alt="Chữ ký Trịnh Nguyễn Huỳnh Nhi" width="130"> |
| 24120226 | Lê Huỳnh Anh Thư | 100% | <img src="signatures/thu.jpg" alt="Chữ ký Lê Huỳnh Anh Thư" width="130"> |
| 24120143 | Đỗ Quỳnh Anh Thư | 100% | <img src="signatures/thu.png" alt="Chữ ký Đỗ Quỳnh Anh Thư" width="130"> |
| 24120319 | Đào Ngọc Hưng | 100% | <img src="signatures/hung.PNG" alt="Chữ ký Đào Ngọc Hưng" width="130"> |

## 2. Mô tả bài toán

### 2.1 Nghiệp vụ bài toán

Một sinh viên cùng lúc phải theo thời khóa biểu cố định, hạn chót bài tập, lịch thi và việc làm thêm. Những thông tin này nằm rải rác ở nhiều nơi, nên việc chọn giờ tự học gần như làm bằng tay. Khi có việc phát sinh, chẳng hạn phải tăng ca và lỡ một buổi ôn thi, sinh viên lại xếp lại từ đầu và dễ trễ hạn.

Khi làm việc nhóm, việc điều phối lịch họp càng phức tạp hơn. Để tìm một khung giờ phù hợp cho tất cả thành viên, sinh viên thường phải lập cuộc bình chọn thủ công và chờ đợi phản hồi kéo dài. Các công cụ hiện hành trên thị trường chỉ giải quyết được một phần bài toán: Google Calendar chỉ lưu sự kiện, muốn tìm giờ chung thì cả nhóm phải chia sẻ toàn bộ lịch cá nhân cho nhau mà không hỗ trợ quản lý hạn chót hay độ ưu tiên; Notion và Todoist quản lý công việc nhưng không liên kết với thời khóa biểu và không tự động xếp khung giờ; Reclaim và Motion có tính năng xếp lịch tự động nhưng hướng tới người đi làm, giao diện tiếng Anh, có phí và không hỗ trợ mô hình lớp học hay đồ án sinh viên; trong khi When2meet và Doodle yêu cầu người tham gia phải tự đánh dấu giờ rảnh thủ công cho từng cuộc họp phát sinh.

StudySync là ứng dụng web tích hợp quản lý thời gian dành riêng cho sinh viên Việt Nam. Người dùng nhập thời khóa biểu (nhập thủ công hoặc nạp tệp .ics, .csv), việc cần làm kèm hạn chót và lịch thi. Hệ thống tự động đề xuất khung giờ học theo độ ưu tiên, độ khó và thời lượng ước tính; đề xuất tái xếp lịch khi có việc phát sinh hoặc khi bỏ lỡ buổi học; đồng thời tìm khung giờ rảnh chung cho cả nhóm chỉ bằng một thao tác. Điểm khác biệt của StudySync là tập trung giải quyết trọn vẹn bối cảnh học tập tại Việt Nam: vừa tự động xếp lịch tự học cá nhân, vừa hỗ trợ tìm giờ họp nhóm mà vẫn bảo vệ quyền riêng tư lịch trình của từng thành viên.

Phạm vi của sản phẩm gồm đúng năm nhóm chức năng, tương ứng với 5 module được phân công cho 5 thành viên trong nhóm đồ án môn học (ký hiệu là Module TV1 đến Module TV5):

1. Tài khoản và nhóm (Module TV1): đăng ký, đăng nhập, hồ sơ; tạo nhóm, mời Thành viên nhóm bằng liên kết, rời nhóm.
2. Lịch cá nhân và nhập lịch (Module TV2): nhập thủ công thời khóa biểu, việc cần làm kèm hạn chót, lịch thi; nạp lịch từ tệp .ics hoặc .csv; xem lịch tuần.
3. Xếp lịch tự động (Module TV3): đề xuất khung giờ học, tái xếp lịch khi có việc phát sinh hoặc bỏ lỡ buổi.
4. Giờ chung và nhắc việc (Module TV4): tìm giờ họp nhiều người rảnh nhất, gửi lời mời để xác nhận, nhắc việc sắp đến hạn.
5. Kanban và thống kê (Module TV5): bảng Kanban giao việc trong nhóm, thống kê giờ học theo tuần.

Người dùng của hệ thống đều là Sinh viên. Sinh viên tạo nhóm trong ứng dụng thì trở thành Trưởng nhóm của nhóm đó và có thêm quyền tạo liên kết mời, tìm giờ họp, gửi lời mời, giao thẻ Kanban. Trưởng nhóm có thể ủy quyền cho Thành viên nhóm tìm giờ họp và gửi lời mời; Trưởng nhóm và người được ủy quyền gọi chung là người tổ chức họp. Sinh viên vào nhóm bằng liên kết mời thì là Thành viên nhóm. Vai trò tính theo từng nhóm, nên một Sinh viên có thể là Trưởng nhóm ở nhóm này và là Thành viên nhóm ở nhóm khác.

Hệ thống phải tuân theo tám quy định nghiệp vụ (viết tắt là BR) ở Bảng 2.1. BR-01 đến BR-04 có từ mô tả ý tưởng ban đầu; BR-05 đến BR-08 do nhóm bổ sung khi phân tích yêu cầu. Cách áp dụng từng quy định cho từng chức năng được ghi ở cột Details của mục 3.2.1.

Bảng 2.1: Các quy định nghiệp vụ (BR) của StudySync

| Mã | Quy định |
|---|---|
| BR-01 | Không xếp khung giờ học hay giờ họp trùng với sự kiện cố định (lớp học, lịch thi). Hai khoảng thời gian nối tiếp nhau, tức khoảng này kết thúc đúng lúc khoảng kia bắt đầu, không tính là trùng. Sự kiện cố định chồng nhau vẫn được lưu, kèm cảnh báo. |
| BR-02 | Nhóm chỉ thấy trạng thái bận hoặc rảnh của từng Thành viên nhóm, không thấy tên, mô tả hay loại sự kiện riêng tư. Giới hạn này được kiểm tra ở tầng API và áp dụng cho mọi người dùng, kể cả Trưởng nhóm. |
| BR-03 | Khung giờ học đề xuất, khung giờ bù và lịch tái xếp chỉ có hiệu lực sau khi Sinh viên xác nhận; trước đó lịch của Sinh viên giữ nguyên. |
| BR-04 | Mỗi việc cần làm và thẻ Kanban phải có hạn chót gồm ngày và giờ. Hạn chót đã qua vẫn được lưu, kèm cảnh báo quá hạn. Việc cần làm không nhập thời lượng thì lấy mặc định 1 giờ; thẻ Kanban không có thời lượng. |
| BR-05 | Mỗi tệp nạp lịch (.ics, .csv) tối đa 5 MB. Tệp lớn hơn bị từ chối với mã lỗi 413 FILE_TOO_LARGE. |
| BR-06 | Tệp sai định dạng hoặc có dòng không hợp lệ thì bị từ chối cả tệp, không dòng nào được nhập vào cơ sở dữ liệu (CSDL). Hệ thống trả mã lỗi 422 FILE_INVALID kèm tối đa 20 dòng lỗi đầu tiên. Hai sự kiện chồng nhau trong tệp không phải lỗi. |
| BR-07 | Người dùng nhập và xem thời gian theo giờ Việt Nam (UTC+7). Hệ thống lưu thời gian theo giờ phối hợp quốc tế (UTC) và trao đổi qua API bằng chuỗi ISO 8601 có hậu tố Z. Không có múi giờ riêng cho từng người dùng. |
| BR-08 | Tên nhóm và tên hiển thị tối đa 100 ký tự; tên việc cần làm, sự kiện cố định và thẻ Kanban tối đa 200 ký tự. Mọi tên có ít nhất 1 ký tự sau khi bỏ khoảng trắng ở đầu và cuối, và được đếm theo code point Unicode sau khi chuẩn hóa NFC. |

Các nội dung nằm ngoài phạm vi là ứng dụng mobile, thanh toán, đồng bộ hai chiều với Google Calendar, tìm việc làm thêm và chat trong ứng dụng. Nhập thời khóa biểu từ ảnh chụp là hạng mục làm thêm, chỉ làm khi các chức năng chính đã xong và còn thời gian. Dữ liệu của hệ thống dự kiến xoay quanh các đối tượng: người dùng, nhóm, Thành viên nhóm, sự kiện cố định, việc cần làm, khung giờ học đề xuất, đề xuất buổi họp, lời mời, nhắc việc và thẻ Kanban.

### 2.2 Môi trường hoạt động

StudySync chạy trên nền web. Người dùng truy cập bằng trình duyệt web, trên máy tính hoặc điện thoại, nên giao diện phải co giãn linh hoạt theo kích thước màn hình. Hệ thống không cần phần cứng riêng.

Về kiến trúc, hệ thống chia ba tầng. Trình duyệt chạy giao diện React và gọi giao diện lập trình ứng dụng (API) kiểu REST do Express cung cấp, dữ liệu trao đổi dạng JSON; dữ liệu được lưu trong PostgreSQL. Thời gian lưu theo UTC và hiển thị theo giờ Việt Nam.

Nhóm dùng hai môi trường. Môi trường cục bộ chạy trên máy cá nhân của từng thành viên để phát triển. Môi trường chạy thật dùng để demo, được tự động triển khai từ nhánh main sau khi bước kiểm tra tích hợp liên tục tự động (CI) đạt. Môi trường chạy thật dùng gói miễn phí của ba dịch vụ hosting: Vercel cho frontend, Render cho backend và Supabase cho CSDL PostgreSQL.

### 2.3 Ràng buộc về thiết kế và triển khai

Toàn bộ mã nguồn viết bằng TypeScript. Frontend dùng React, Vite và Tailwind CSS; backend dùng Node.js và Express; cơ sở dữ liệu (CSDL) là PostgreSQL, đặt trên Supabase. Dùng một ngôn ngữ cho cả hai phía để nhóm chỉ cần một công cụ build và một môi trường chạy.

Chức năng xếp lịch tự động (Module TV3) và tìm giờ rảnh chung (Module TV4) triển khai toàn bộ logic tính toán ở backend dưới dạng hàm thuần: nhận vào danh sách khoảng thời gian và trả về các khoảng thời gian kết quả. Hai chức năng dùng chung một thư viện xử lý thời gian độc lập để cô lập logic nghiệp vụ và phục vụ viết unit test thuận tiện.

Chi phí vận hành dự kiến là 0 VNĐ; toàn bộ dịch vụ lưu trữ và máy chủ hoạt động trong phạm vi gói miễn phí. Sản phẩm tập trung hoàn thiện phiên bản nền web thích ứng đa màn hình, không phát triển ứng dụng di động riêng, và giới hạn phạm vi trong năm module chức năng đã nêu ở mục 2.1. Ngôn ngữ giao diện là tiếng Việt.

Nhóm thiết kế bản mẫu giao diện trên Figma và trình bày tài liệu theo mẫu chuẩn của môn học.

## 3. Tổng quan yêu cầu

### 3.1 Danh sách các stakeholder

Các bên liên quan của StudySync gồm người dùng trực tiếp của ứng dụng, giảng viên phụ trách môn học và nhóm phát triển.

Người dùng trực tiếp có ba vai trò lồng nhau: Trưởng nhóm ⊂ Thành viên nhóm ⊂ Sinh viên. Mọi người dùng có tài khoản trong hệ thống đều mang vai trò Sinh viên; khi tham gia một nhóm đồ án thì nhận thêm vai trò Thành viên nhóm; người tạo nhóm sẽ đảm nhận vai trò Trưởng nhóm. Bên cạnh người dùng trực tiếp, các bên liên quan còn bao gồm Giảng viên phụ trách môn học (đơn vị giao đề tài, định hướng yêu cầu và đánh giá kết quả) và Nhóm dự án StudySync (chịu trách nhiệm phân tích, thiết kế, hiện thực, kiểm thử và vận hành hệ thống).

Sơ đồ ngữ cảnh mô tả ranh giới hệ thống StudySync cùng các bên liên quan và các luồng tương tác chính (xem Hình 3.1).

```mermaid
%%{init: {"flowchart": {"wrappingWidth": 350, "htmlLabels": true}}}%%
flowchart TD
    subgraph Users ["Người dùng trực tiếp (Quan hệ bao hàm)"]
        TN["<b>Trưởng nhóm</b><br/>(Tạo nhóm đồ án trong ứng dụng)"]
        TVN["<b>Thành viên nhóm</b><br/>(Tham gia nhóm làm đồ án)"]
        SV["<b>Sinh viên</b><br/>(Người dùng cá nhân quản lý lịch)"]

        TN -->|Bao hàm quyền| TVN
        TVN -->|Bao hàm quyền| SV
    end

    SYS(("<b>Hệ thống phần mềm<br/>StudySync</b>"))

    subgraph Academic_Project ["Giảng viên và nhóm phát triển"]
        GV["<b>Giảng viên phụ trách môn học</b><br/>(Khách hàng, người chấm điểm)"]
        DEV["<b>Nhóm dự án StudySync</b><br/>(5 sinh viên phát triển và vận hành)"]

        GV -.->|"Giao đề cương,<br/>phỏng vấn yêu cầu,<br/>đánh giá kết quả"| DEV
    end

    %% Tương tác với Hệ thống
    TN <-->|"Tạo liên kết mời,<br/>tìm giờ họp chung,<br/>gửi lời mời họp,<br/>ủy quyền tổ chức họp,<br/>phân công Kanban"| SYS
    TVN <-->|"Phản hồi lời mời họp,<br/>cập nhật thẻ Kanban,<br/>tìm giờ họp khi được ủy quyền"| SYS
    SV <-->|"Quản lý lịch cá nhân,<br/>việc cần làm,<br/>nạp lịch từ tệp .ics/.csv,<br/>nhận đề xuất và nhắc việc"| SYS

    %% Nhóm dự án
    DEV <-->|"Hiện thực mã nguồn,<br/>kiểm thử tự động,<br/>thiết lập môi trường,<br/>quản trị CSDL"| SYS
```

Hình 3.1: Sơ đồ ngữ cảnh các bên liên quan của hệ thống StudySync

Vai trò và mối quan tâm của từng bên liên quan được liệt kê ở Bảng 3.1.

Bảng 3.1: Danh sách các bên liên quan của hệ thống StudySync

| **STT** | **Stakeholder** | **Mô tả** |
| :---: | :--- | :--- |
| 1 | Sinh viên | Người dùng cá nhân, vai trò mặc định của mọi tài khoản. Quản lý sự kiện cố định và việc cần làm, nạp lịch từ tệp .ics hoặc .csv, nhận khung giờ học đề xuất và nhắc việc, xem thống kê giờ học cá nhân, tạo nhóm hoặc tham gia nhóm qua liên kết mời. Quan tâm: tiết kiệm thời gian lập kế hoạch, không trễ hạn, không bị xếp trùng lịch cố định (BR-01). |
| 2 | Thành viên nhóm | Sinh viên đã tham gia ít nhất một nhóm đồ án trong ứng dụng, có đủ quyền của Sinh viên. Phản hồi lời mời họp, cập nhật thẻ Kanban chung của nhóm đồ án; tìm giờ họp và gửi lời mời khi được Trưởng nhóm ủy quyền. Quan tâm: chốt được giờ họp mà không phải lập poll, theo dõi tiến độ chung của nhóm, nhóm chỉ thấy trạng thái bận hoặc rảnh chứ không thấy tên sự kiện riêng tư (BR-02). |
| 3 | Trưởng nhóm | Thành viên nhóm đã tạo nhóm đồ án đó, có đủ quyền của Thành viên nhóm; vai trò tính riêng theo từng nhóm đồ án. Tạo liên kết mời, tìm giờ họp chung, gửi lời mời họp, ủy quyền cho Thành viên nhóm tìm giờ họp và gửi lời mời, phân công thẻ Kanban cho Thành viên nhóm. Quan tâm: chốt giờ họp có nhiều người tham gia nhất, phân công và kiểm soát tiến độ đồ án rõ ràng. |
| 4 | Giảng viên phụ trách môn học | Là khách hàng và người chấm điểm của đồ án, thuộc Bộ môn Công nghệ Phần mềm. Cung cấp đề cương, yêu cầu và mẫu tài liệu, gặp nhóm làm rõ yêu cầu, chấm điểm các báo cáo, buổi demo và buổi bảo vệ của môn học. Quan tâm: nhóm làm đúng quy trình công nghệ phần mềm, tài liệu nhất quán và truy vết được, sản phẩm chạy đúng kịch bản demo. |
| 5 | Nhóm dự án StudySync | Nhóm 5 sinh viên trực tiếp phân tích, thiết kế, hiện thực, kiểm thử, triển khai và bàn giao hệ thống; mỗi người phụ trách một module từ Module TV1 đến Module TV5, vai trò DevOps do Lê Huỳnh Anh Thư phụ trách chính và Đào Ngọc Hưng hỗ trợ. Quan tâm: phân công công việc rõ ràng, mã nguồn TypeScript strict qua review và CI, môi trường demo ổn định trên gói miễn phí của Vercel, Render và Supabase, đạt các mốc đánh giá môn học. |

Vai trò Thành viên nhóm và Trưởng nhóm tính theo từng nhóm trong ứng dụng: một Sinh viên có thể là Trưởng nhóm của nhóm này và là Thành viên nhóm của nhóm khác. Trưởng nhóm trong ứng dụng khác với trưởng nhóm dự án (Nguyễn Đình Trung Kiên). Các xử lý tự động của StudySync như phân tích tệp lịch, xếp lịch và tìm giờ rảnh chung là phản hồi của hệ thống trong kịch bản use case ở mục 4, không phải stakeholder. Riêng việc gửi nhắc việc theo mốc thời gian được mô hình bằng tác nhân Bộ hẹn giờ (mục 4.1).

### 3.2 Danh sách yêu cầu

#### 3.2.1 Đặc tả yêu cầu chức năng

##### Nhóm 1. Tài khoản và nhóm (Module TV1)

Bảng 3.2: Yêu cầu chức năng nhóm 1, Tài khoản và nhóm (Module TV1)

| User Story | Requirement | Details |
|---|---|---|
| US-01. Là sinh viên, tôi muốn đăng ký tài khoản, để lưu lịch và tham gia nhóm. | **1.1 Đăng ký tài khoản.** Hệ thống cho phép Sinh viên chưa có tài khoản tạo tài khoản mới bằng họ tên, email và mật khẩu. | Dữ liệu vào: họ tên (dùng làm tên hiển thị trong hồ sơ, tối đa 100 ký tự theo BR-08), địa chỉ email, mật khẩu và ô nhập lại mật khẩu.<br>Dữ liệu ra: tài khoản mới được lưu, mật khẩu chỉ lưu ở dạng băm. Sinh viên được đăng nhập ngay và chuyển đến màn hình lịch tuần. Nếu Sinh viên đến trang đăng ký từ một liên kết mời, sau khi đăng ký hệ thống đưa Sinh viên về màn hình xác nhận tham gia nhóm.<br>Ghi chú: phiên bản đầu chưa gửi email kích hoạt, tài khoản dùng được ngay sau khi đăng ký.<br>Quy định áp dụng: BR-08. |
| (US-01) | **1.2 Kiểm tra dữ liệu đăng ký.** Hệ thống kiểm tra từng trường của biểu mẫu đăng ký và chỉ tạo tài khoản khi mọi trường đều hợp lệ. | Điều kiện xử lý:<br>- Họ tên: không được rỗng hoặc chỉ gồm khoảng trắng, tối đa 100 ký tự sau khi chuẩn hóa NFC và cắt khoảng trắng hai đầu. Nếu không hợp lệ, hệ thống báo "Họ tên không được để trống và tối đa 100 ký tự".<br>- Email: đúng định dạng địa chỉ email và chưa gắn với tài khoản khác. Nếu sai định dạng, hệ thống báo "Địa chỉ email không đúng định dạng". Nếu đã được sử dụng, hệ thống báo "Email này đã được sử dụng. Vui lòng đăng nhập hoặc sử dụng email khác." và giữ nguyên họ tên, email đã nhập.<br>- Mật khẩu: tối thiểu 8 ký tự, gồm cả chữ cái và chữ số. Ô nhập lại phải trùng với mật khẩu, nếu không hệ thống báo "Mật khẩu xác nhận không khớp".<br>Khi có lỗi, hệ thống không tạo tài khoản và hiển thị thông báo ngay tại ô liên quan.<br>Quy định áp dụng: BR-08. |
| US-02. Là sinh viên, tôi muốn đăng nhập và đăng xuất, để truy cập dữ liệu của mình an toàn. | **1.3 Đăng nhập.** Hệ thống cho phép Sinh viên đã có tài khoản đăng nhập bằng email và mật khẩu. | Dữ liệu vào: email và mật khẩu.<br>Dữ liệu ra: phiên đăng nhập có hiệu lực 7 ngày, Sinh viên được chuyển đến màn hình lịch tuần. Hết 7 ngày, lần truy cập kế tiếp yêu cầu đăng nhập lại.<br>Điều kiện xử lý: hệ thống so khớp mật khẩu nhập vào với bản băm đã lưu. Nếu email không tồn tại hoặc mật khẩu sai, hệ thống báo "Email hoặc mật khẩu không chính xác", không nêu cụ thể trường nào sai, và giữ lại email đã nhập.<br>Quy định áp dụng: Không có quy định nghiệp vụ áp dụng trực tiếp. |
| (US-02) | **1.4 Đăng xuất.** Hệ thống cho phép Sinh viên đang đăng nhập kết thúc phiên làm việc của mình. | Thao tác: Sinh viên mở menu tài khoản và chọn "Đăng xuất".<br>Dữ liệu ra: hệ thống kết thúc phiên hiện tại và chuyển Sinh viên về trang Đăng nhập. Sau đó, truy cập vào các màn hình cần đăng nhập sẽ bị chuyển về trang Đăng nhập.<br>Quy định áp dụng: Không có quy định nghiệp vụ áp dụng trực tiếp. |
| US-03. Là sinh viên, tôi muốn tạo nhóm cho đồ án, để quy tụ các thành viên cùng làm. | **1.5 Tạo nhóm.** Hệ thống cho phép Sinh viên đã đăng nhập tạo một nhóm mới cho đồ án và tự trở thành Trưởng nhóm của nhóm đó. | Dữ liệu vào: tên nhóm, tối đa 100 ký tự và có ít nhất 1 ký tự sau khi cắt khoảng trắng hai đầu. Tên được chuẩn hóa NFC, độ dài đếm theo code point.<br>Dữ liệu ra: nhóm mới được lưu, Sinh viên tạo nhóm vừa là Thành viên nhóm vừa là Trưởng nhóm, sau đó được chuyển đến màn hình tổng quan của nhóm kèm thông báo "Tạo nhóm thành công".<br>Điều kiện xử lý: tên rỗng, chỉ gồm khoảng trắng hoặc quá 100 ký tự thì hệ thống không tạo nhóm và báo "Tên nhóm không được để trống và tối đa 100 ký tự" tại ô tên nhóm. Vai trò Trưởng nhóm tính theo từng nhóm, một Sinh viên có thể tạo hoặc tham gia nhiều nhóm.<br>Quy định áp dụng: BR-08. |
| US-04. Là trưởng nhóm, tôi muốn tạo liên kết mời, để thành viên vào nhóm mà không phải thêm thủ công. | **1.6 Tạo, lấy và tạo lại liên kết mời.** Hệ thống cho phép Trưởng nhóm lấy liên kết mời của nhóm để gửi cho người muốn tham gia, và tạo lại liên kết mới khi cần thay liên kết cũ. | Thao tác: Trưởng nhóm vào mục Thành viên của nhóm và chọn "Lấy liên kết mời".<br>Dữ liệu ra: nếu nhóm chưa có liên kết hoặc liên kết cũ đã hết hạn, hệ thống tạo liên kết mới chứa mã ngẫu nhiên, có hiệu lực 7 ngày. Nếu liên kết hiện tại còn hạn, hệ thống hiển thị lại chính liên kết đó. Liên kết được sao chép vào bộ nhớ tạm kèm thông báo "Đã sao chép liên kết mời".<br>Tạo lại liên kết: Trưởng nhóm chọn "Tạo lại liên kết mời", hệ thống vô hiệu hóa liên kết cũ ngay, tạo liên kết mới chứa mã ngẫu nhiên có hiệu lực 7 ngày, sao chép vào bộ nhớ tạm và báo "Đã tạo liên kết mời mới". Người mở liên kết cũ nhận thông báo như liên kết hết hạn (1.8). Mỗi nhóm chỉ có một liên kết mời còn hiệu lực tại một thời điểm.<br>Phân quyền: chỉ Trưởng nhóm của nhóm đó thấy và dùng được hai chức năng này. Với Thành viên nhóm thường, nút "Lấy liên kết mời" và "Tạo lại liên kết mời" không hiển thị, và máy chủ cũng từ chối yêu cầu gửi trực tiếp.<br>Quy định áp dụng: Không có quy định nghiệp vụ áp dụng trực tiếp. |
| US-05. Là sinh viên, tôi muốn tham gia nhóm bằng liên kết mời, để trở thành thành viên nhóm. | **1.7 Tham gia nhóm bằng liên kết mời.** Hệ thống cho phép Sinh viên đã đăng nhập mở liên kết mời còn hiệu lực và trở thành Thành viên nhóm. | Dữ liệu vào: liên kết mời còn hiệu lực. Hệ thống hiển thị màn hình lời mời gồm tên nhóm và nút "Tham gia nhóm".<br>Dữ liệu ra: khi Sinh viên bấm "Tham gia nhóm", Sinh viên trở thành Thành viên nhóm, nhận thông báo chào mừng và được chuyển vào không gian làm việc của nhóm.<br>Riêng tư: sau khi tham gia, API và màn hình của nhóm chỉ trả khoảng thời gian bận hoặc rảnh của mọi Thành viên nhóm, kể cả thành viên mới; không trả tên, mô tả hay loại sự kiện, kể cả với Trưởng nhóm (BR-02).<br>Quy định áp dụng: BR-02. |
| (US-05) | **1.8 Xử lý liên kết mời không hợp lệ và các trường hợp đặc biệt.** Hệ thống xử lý đúng các trường hợp liên kết hết hạn hoặc bị thu hồi, người mở chưa đăng nhập và người mở đã là Thành viên nhóm. | Điều kiện xử lý:<br>- Liên kết không tồn tại, đã hết hạn hoặc đã bị thu hồi (do Trưởng nhóm tạo lại liên kết): hệ thống báo "Liên kết mời không hợp lệ hoặc đã hết hạn" kèm nút quay về trang chủ, không thêm Thành viên nhóm nào.<br>- Người mở chưa đăng nhập: hệ thống ghi nhớ liên kết và chuyển sang trang Đăng nhập hoặc Đăng ký. Sau khi đăng nhập hoặc đăng ký thành công, Sinh viên được đưa lại màn hình xác nhận tham gia nhóm.<br>- Người mở đã là Thành viên nhóm: hệ thống báo "Bạn đã là thành viên của nhóm này" và chuyển thẳng vào nhóm, không tạo thêm bản ghi Thành viên nhóm.<br>Quy định áp dụng: Không có quy định nghiệp vụ áp dụng trực tiếp. |
| US-06. Là sinh viên, tôi muốn cập nhật hồ sơ cá nhân, để thông tin hiển thị trong nhóm luôn đúng. | **1.9 Cập nhật hồ sơ cá nhân.** Hệ thống cho phép Sinh viên sửa tên hiển thị của mình. | Dữ liệu vào: tên hiển thị mới, tối đa 100 ký tự, không rỗng và không chỉ gồm khoảng trắng. Tên được chuẩn hóa NFC và cắt khoảng trắng hai đầu trước khi kiểm tra, độ dài đếm theo code point.<br>Dữ liệu ra: thông tin mới được lưu, hệ thống thông báo cập nhật thành công và đổi tên hiển thị trên thanh điều hướng cũng như trong danh sách Thành viên nhóm của các nhóm Sinh viên đang tham gia.<br>Điều kiện xử lý: nếu tên hiển thị không hợp lệ, hệ thống báo "Tên hiển thị không được để trống và tối đa 100 ký tự" và giữ nguyên thông tin cũ.<br>Quy định áp dụng: BR-08. |
| US-07. Là thành viên nhóm, tôi muốn rời nhóm, để không còn bị tính vào lịch của nhóm đó. | **1.10 Rời nhóm.** Hệ thống cho phép Thành viên nhóm rời khỏi nhóm sau khi xác nhận. | Thao tác: Thành viên nhóm vào cài đặt nhóm, chọn "Rời nhóm" và xác nhận trong hộp thoại. Nếu chọn hủy, hộp thoại đóng lại và mọi thứ giữ nguyên.<br>Dữ liệu ra: tư cách Thành viên nhóm bị xóa, lịch cá nhân của Sinh viên không còn được tính vào giờ rảnh chung của nhóm, và nhóm không còn xuất hiện trong danh sách nhóm của Sinh viên đó.<br>Quy định áp dụng: Không có quy định nghiệp vụ áp dụng trực tiếp. |
| (US-07) | **1.11 Rời nhóm khi là Trưởng nhóm hoặc là thành viên cuối cùng.** Hệ thống xử lý riêng hai trường hợp này để nhóm không rơi vào trạng thái thiếu người quản lý. | Điều kiện xử lý:<br>- Trưởng nhóm khi nhóm còn Thành viên nhóm khác: hộp thoại yêu cầu chọn một Thành viên nhóm kế nhiệm từ danh sách. Chỉ khi đã chọn và xác nhận, hệ thống mới chuyển vai trò Trưởng nhóm cho người đó rồi cho phép rời nhóm.<br>- Thành viên nhóm duy nhất còn lại: hộp thoại cảnh báo rằng rời nhóm sẽ xóa nhóm. Khi Sinh viên xác nhận, hệ thống xóa nhóm và các dữ liệu chỉ thuộc về nhóm (liên kết mời, thẻ Kanban, lời mời họp; lịch và việc cá nhân giữ nguyên).<br>Quy định áp dụng: Không có quy định nghiệp vụ áp dụng trực tiếp. |

##### Nhóm 2. Lịch cá nhân và nhập lịch (Module TV2)

Bảng 3.3: Yêu cầu chức năng nhóm 2, Lịch cá nhân và nhập lịch (Module TV2)

| User Story | Requirement | Details |
|---|---|---|
| US-08. Là sinh viên, tôi muốn nhập thủ công các sự kiện cố định (thời khóa biểu, lịch thi, ca làm thêm hoặc việc cá nhân có giờ cố định), để hệ thống biết khi nào tôi bận. | **2.1 Nhập sự kiện cố định.** Hệ thống cho phép Sinh viên nhập thủ công từng sự kiện cố định vào lịch cá nhân để ghi nhận các khoảng thời gian bận. | Dữ liệu vào: Tiêu đề sự kiện (bắt buộc, tối đa 200 ký tự sau khi cắt khoảng trắng hai đầu theo BR-08), thời gian bắt đầu, thời gian kết thúc (gồm ngày và giờ theo giờ Việt Nam), địa điểm hoặc phòng học (tùy chọn), ghi chú (tùy chọn).<br>Dữ liệu ra: Sự kiện cố định mới được lưu vào CSDL theo chuẩn UTC (`timestamptz`) và hiển thị trên lưới lịch tuần với khối màu xanh dương đậm theo giờ Việt Nam kèm thông báo "Thêm sự kiện cố định thành công".<br>Điều kiện xử lý: Tiêu đề không được để trống (báo "Vui lòng nhập tên sự kiện"), chỉ chứa khoảng trắng (báo "Vui lòng nhập tên sự kiện hợp lệ") hoặc vượt quá 200 ký tự (báo "Tên sự kiện không được vượt quá 200 ký tự"); thời gian bắt đầu và kết thúc được kiểm tra theo yêu cầu 2.2. Sinh viên bấm "Lưu" nhiều lần liên tiếp chỉ tạo đúng một sự kiện.<br>Quy định áp dụng: BR-07, BR-08. |
| (US-08) | **2.2 Ràng buộc thời gian và xử lý trùng lịch cố định.** Hệ thống kiểm tra hợp lệ thời gian và cho phép lưu sự kiện cố định trùng nhau kèm cảnh báo. | Điều kiện xử lý:<br>- Kiểm tra thời gian: Bỏ trống thời gian bắt đầu báo "Vui lòng chọn thời gian bắt đầu"; bỏ trống thời gian kết thúc báo "Vui lòng chọn thời gian kết thúc"; thời gian kết thúc sớm hơn hoặc bằng thời gian bắt đầu báo "Thời gian kết thúc phải sau thời gian bắt đầu"; hệ thống từ chối lưu và giữ nguyên dữ liệu trên biểu mẫu.<br>- Xử lý trùng lịch (BR-01): Nếu khoảng thời gian của sự kiện mới giao nhau thực sự với một sự kiện cố định đã có trên lịch, hệ thống vẫn lưu sự kiện vào CSDL và hiển thị thông báo cảnh báo "Sự kiện bị trùng thời gian với sự kiện khác" kèm nhãn cảnh báo trên lịch; hai sự kiện có mốc thời gian nối tiếp sát nhau (sự kiện sau bắt đầu đúng lúc sự kiện trước kết thúc) không tính là trùng.<br>Quy định áp dụng: BR-01, BR-07. |
| US-09. Là sinh viên, tôi muốn thêm việc cần làm kèm hạn chót, mức độ quan trọng, độ khó và thời lượng ước tính, để hệ thống có dữ liệu xếp khung giờ học. | **2.3 Thêm việc cần làm.** Hệ thống cho phép Sinh viên thêm việc cần làm kèm đầy đủ các thuộc tính định lượng phục vụ thuật toán tự động xếp lịch học của Module TV3. | Dữ liệu vào: Tên việc cần làm (bắt buộc, tối đa 200 ký tự theo BR-08), hạn chót (bắt buộc gồm cả ngày và giờ theo BR-04), độ ưu tiên (Thấp, Trung bình, Cao), độ khó (Dễ, Trung bình, Khó), thời lượng ước tính (tính bằng giờ; bước nhảy 0,5 giờ; ví dụ 1,5 giờ, 2 giờ).<br>Dữ liệu ra: Việc cần làm mới được lưu vào CSDL và hiển thị trên danh sách việc cần làm chưa hoàn thành của tuần theo giờ Việt Nam kèm thông báo "Thêm việc cần làm thành công".<br>Điều kiện xử lý: Bắt buộc phải có hạn chót; nếu để trống hạn chót thì từ chối lưu, viền đỏ trường hạn chót và thông báo "Việc cần làm phải có hạn chót". Tên việc để trống (báo "Vui lòng nhập tên việc cần làm"), chỉ có khoảng trắng (báo "Vui lòng nhập tên việc cần làm hợp lệ") hoặc vượt quá 200 ký tự (báo "Tên việc cần làm không được vượt quá 200 ký tự") thì từ chối lưu.<br>Quy định áp dụng: BR-04, BR-07, BR-08. |
| (US-09) | **2.4 Gán thời lượng mặc định và xử lý việc quá hạn.** Hệ thống tự động gán thời lượng ước tính khi bỏ trống và ghi nhận việc có hạn chót trong quá khứ. | Điều kiện xử lý:<br>- Thời lượng mặc định (BR-04): Nếu Sinh viên để trống trường thời lượng ước tính, hệ thống tự động gán giá trị mặc định là 1 giờ khi lưu (chỉ áp dụng cho việc cần làm đưa vào xếp lịch, không áp dụng cho thẻ Kanban của Module TV5).<br>- Hạn chót trong quá khứ (BR-04): Nếu hạn chót đã qua so với thời điểm hiện tại lúc lưu, hệ thống vẫn lưu việc cần làm vào CSDL và hiển thị thông báo cảnh báo "Việc cần làm đã quá hạn chót". Việc này không được đưa vào thuật toán xếp lịch tự động của Module TV3.<br>Quy định áp dụng: BR-04, BR-07. |
| US-10. Là sinh viên, tôi muốn xem lịch tuần, để thấy toàn bộ sự kiện cố định, việc cần làm và khung giờ học đã xếp trong tuần. | **2.5 Hiển thị lưới lịch tuần tổng hợp.** Hệ thống hiển thị toàn bộ lịch trình trong một tuần trên giao diện thống nhất, phân biệt rõ từng loại mục lịch. | Dữ liệu vào: Tuần được chọn (mặc định là tuần hiện tại tính từ Thứ Hai 00:00 đến Chủ Nhật 23:59 theo giờ Việt Nam).<br>Dữ liệu ra: Lưới lịch gồm 7 cột ngày; sự kiện cố định hiển thị khối màu xanh dương đậm; khung giờ học đề xuất do Module TV3 xếp đã được Sinh viên xác nhận hiển thị khối màu xanh lá kèm các nhãn trạng thái ("Đã xếp", "Đã học", "Bỏ lỡ", "Cần xếp lại"); danh sách việc cần làm có hạn chót trong tuần hiển thị ở thanh việc cần làm bên cạnh lưới lịch.<br>Quy đổi thời gian (BR-07): Dữ liệu lưu trong CSDL theo chuẩn UTC được đổi sang giờ Việt Nam (UTC+7) trước khi vẽ lên lưới lịch (ví dụ sự kiện lưu 23:30Z Chủ Nhật ngày 01/11/2026 sẽ hiển thị tại 06:30 Thứ Hai ngày 02/11/2026 trên cột Thứ Hai).<br>Quy định áp dụng: BR-07. |
| (US-10) | **2.6 Chuyển tuần và xem chi tiết mục lịch.** Hệ thống cho phép Sinh viên chuyển đổi giữa các tuần và xem thông tin chi tiết của từng mục lịch. | Thao tác:<br>- Chuyển tuần: Bấm nút "Tuần sau" để xem tuần kế tiếp; bấm nút "Tuần trước" để xem tuần liền trước; bấm "Hôm nay" để quay về tuần hiện tại. Hệ thống tải và hiển thị đúng dữ liệu tương ứng của tuần được chọn.<br>- Xem chi tiết: Khi bấm vào một khối sự kiện cố định hoặc khung giờ học trên lịch, hệ thống hiển thị hộp thoại chi tiết gồm tiêu đề, thời gian bắt đầu, thời gian kết thúc, địa điểm (nếu có) và ghi chú (nếu có). Khi bấm vào việc cần làm ở thanh bên, hệ thống hiển thị chi tiết gồm tên việc, hạn chót, độ ưu tiên, độ khó và thời lượng ước tính.<br>Điều kiện xử lý: Nếu tuần được chọn chưa có dữ liệu, hiển thị lưới lịch trống kèm thông báo gợi ý "Tuần này chưa có lịch trình. Thêm thủ công hoặc nạp từ tệp.".<br>Quy định áp dụng: BR-07. |
| US-11. Là sinh viên, tôi muốn import file .ics, để không phải nhập từng buổi học. | **2.7 Nạp lịch từ tệp iCalendar (.ics).** Hệ thống cho phép Sinh viên tải lên tệp `.ics` theo chuẩn RFC 5545 để trích xuất, xem trước và lưu hàng loạt sự kiện cố định vào lịch cá nhân. | Dữ liệu vào: Tệp `.ics` được xuất từ Google Calendar hoặc cổng đào tạo đại học.<br>Dữ liệu ra: Danh sách sự kiện cố định được trích xuất để Sinh viên xem trước; sau khi Sinh viên bấm "Xác nhận nạp", toàn bộ các sự kiện cố định hợp lệ được lưu vào CSDL theo chuẩn UTC (`timestamptz`), hiển thị trên lưới lịch tuần theo giờ Việt Nam và thông báo "Nạp lịch thành công".<br>Điều kiện xử lý: Phân tích từng khối `VEVENT`; trích xuất `SUMMARY` thành tiêu đề; `DTSTART`, `DTEND` thành thời gian bắt đầu và kết thúc; trích xuất `LOCATION` thành phòng học; `DESCRIPTION` thành ghi chú. Hỗ trợ mốc thời gian dạng UTC (hậu tố Z), dạng giờ địa phương kèm thuộc tính `TZID`; nếu giờ không kèm múi giờ thì hệ thống mặc định hiểu là giờ Việt Nam (UTC+7) rồi quy đổi sang UTC theo BR-07.<br>Ghi chú: cách xử lý sự kiện lặp, sự kiện cả ngày, sự kiện thiếu giờ kết thúc và nạp cùng một tệp hai lần sẽ được chốt ở giai đoạn thiết kế.<br>Quy định áp dụng: BR-07. |
| (US-11) | **2.8 Kiểm tra dung lượng và từ chối tệp .ics lỗi.** Hệ thống kiểm soát dung lượng tối đa và từ chối nạp toàn bộ tệp nếu phát hiện bất kỳ dòng lỗi nào hoặc tệp không có sự kiện. | Điều kiện xử lý:<br>- Giới hạn dung lượng (BR-05): Tệp vượt quá 5 MB (5.242.880 byte) bị chặn ngay tại giao diện với câu "Tệp vượt quá 5 MB"; tại tầng API vẫn kiểm tra và từ chối với mã lỗi `413 FILE_TOO_LARGE`.<br>- Từ chối toàn bộ khi có lỗi (BR-06): Nếu tệp rỗng (0 byte) hoặc sai phần mở rộng tệp, hệ thống từ chối với thông báo "Tệp không đúng định dạng hoặc tệp rỗng" (mã `422 FILE_INVALID`). Nếu tệp sai định dạng RFC 5545, không chứa sự kiện nào (không có khối `VEVENT` nào), TZID không nhận diện được, hoặc có bất kỳ khối sự kiện nào không hợp lệ (thiếu `SUMMARY`, thiếu `DTSTART`, sai định dạng ngày giờ, `DTEND` sớm hơn hoặc bằng `DTSTART`, hoặc `SUMMARY` dài quá 200 ký tự theo BR-08), hệ thống từ chối toàn bộ tệp, không lưu dòng nào vào CSDL theo BR-06, trả mã lỗi `422 FILE_INVALID` kèm danh sách tối đa 20 dòng lỗi đầu tiên theo mẫu "Tệp không hợp lệ. Lỗi tại dòng N: <lý do>" (với .ics, N là số dòng bắt đầu khối VEVENT bị lỗi; trường số dòng được bỏ trống khi là lỗi cấp tệp; tệp không chứa sự kiện báo "Tệp không chứa sự kiện nào để nạp" với mã 422 FILE_INVALID).<br>- Cảnh báo trùng lịch (BR-01): Sự kiện trong tệp nạp trùng giờ với sự kiện cố định đã có vẫn được hiển thị trên màn hình xem trước kèm thông báo cảnh báo "Sự kiện bị trùng thời gian với sự kiện khác".<br>Quy định áp dụng: BR-01, BR-05, BR-06, BR-07, BR-08. |
| US-12. Là sinh viên, tôi muốn xóa sự kiện cố định hoặc việc cần làm, để loại bỏ dữ liệu nhập sai hoặc import nhầm. | **2.9 Xóa sự kiện cố định hoặc việc cần làm.** Hệ thống cho phép Sinh viên xóa bỏ một sự kiện cố định hoặc một việc cần làm khỏi lịch cá nhân. | Thao tác: Sinh viên mở chi tiết mục lịch và bấm nút "Xóa", hoặc bấm trực tiếp vào biểu tượng xóa (thùng rác) cạnh việc cần làm trong danh sách; hệ thống hiển thị hộp thoại xác nhận "Bạn có chắc chắn muốn xóa mục này?".<br>Dữ liệu ra: Khi Sinh viên bấm "Đồng ý", mục lịch được xóa khỏi CSDL; lưới lịch tuần và danh sách việc cần làm được cập nhật ngay mà không cần tải lại toàn bộ trang kèm thông báo tương ứng ("Đã xóa sự kiện thành công" hoặc "Đã xóa việc cần làm thành công"). Nếu Sinh viên bấm "Hủy", hộp thoại đóng lại và dữ liệu giữ nguyên.<br>Tác động liên module: Xóa sự kiện cố định giải phóng khoảng thời gian bận; xóa việc cần làm sẽ loại bỏ việc đó khỏi hàng đợi xếp lịch của Module TV3 và hủy các mốc nhắc việc tương ứng của Module TV4 (US-28).<br>Quy định áp dụng: Không có quy định nghiệp vụ áp dụng trực tiếp. |
| US-13. Là sinh viên, tôi muốn sửa sự kiện cố định hoặc việc cần làm, để lịch phản ánh đúng thay đổi. | **2.10 Sửa thông tin sự kiện cố định hoặc việc cần làm.** Hệ thống cho phép Sinh viên chỉnh sửa các thuộc tính của sự kiện cố định hoặc việc cần làm đã tồn tại. | Dữ liệu vào: Biểu mẫu chỉnh sửa với các giá trị hiện tại của mục lịch; Sinh viên cập nhật các trường thông tin và bấm "Cập nhật".<br>Dữ liệu ra: Bản ghi trong CSDL được cập nhật và giao diện lịch phản ánh thay đổi ngay kèm thông báo: "Đã cập nhật sự kiện thành công" (với sự kiện cố định) hoặc "Đã cập nhật việc cần làm thành công" (với việc cần làm).<br>Điều kiện xử lý: Với sự kiện cố định: Thời gian kết thúc phải sau bắt đầu, tiêu đề tối đa 200 ký tự (BR-08), cảnh báo nếu trùng thời gian với sự kiện khác (BR-01). Với việc cần làm: Hạn chót là bắt buộc, cảnh báo nếu hạn chót ở quá khứ (BR-04), nếu xóa trống trường thời lượng ước tính thì tự động gán lại 1 giờ (BR-04), tên việc tối đa 200 ký tự (BR-08). Đổi hạn chót việc cần làm kích hoạt hủy và tính lại mốc nhắc việc bên Module TV4.<br>Quy định áp dụng: BR-01, BR-04, BR-07, BR-08. |
| US-14. Là sinh viên, tôi muốn đánh dấu việc cần làm là đã hoàn thành, để hệ thống không nhắc hay xếp giờ cho việc đó nữa. | **2.11 Đánh dấu và bỏ đánh dấu hoàn thành việc cần làm.** Hệ thống cho phép Sinh viên chuyển đổi trạng thái hoàn thành của việc cần làm. | Thao tác:<br>- Đánh dấu hoàn thành: Sinh viên bấm vào ô đánh dấu cạnh tên việc cần làm; hệ thống hiển thị thông báo "Đã hoàn thành việc cần làm", việc được chuyển xuống nhóm việc đã hoàn thành, tên việc hiển thị định dạng gạch ngang và mờ đi.<br>- Bỏ đánh dấu hoàn thành: Sinh viên có thể bấm lại vào ô đánh dấu để chuyển việc về trạng thái chưa hoàn thành; việc trở lại hiển thị ở nhóm việc chưa hoàn thành và được đưa lại vào diện xếp lịch nếu hạn chót chưa qua; nếu việc đã quá hạn chót, hệ thống hiển thị nhãn "Việc cần làm đã quá hạn chót" trên danh sách việc và không đưa vào diện xếp lịch tự động.<br>Tác động liên module: Việc đã hoàn thành sẽ không được xếp vào khung giờ học đề xuất của Module TV3 (US-17) và hệ thống không gửi thông báo nhắc việc sắp đến hạn ở Module TV4 (US-28). Áp dụng cho việc cần làm cá nhân; không tự động đánh dấu hoàn thành cho thẻ Kanban của Module TV5.<br>Quy định áp dụng: Không có quy định nghiệp vụ áp dụng trực tiếp. |
| US-15. Là sinh viên, tôi muốn import file .csv, để nhập lịch từ nguồn không có định dạng .ics. | **2.12 Nạp lịch từ tệp bảng tính (.csv).** Hệ thống cho phép Sinh viên tải lên tệp bảng tính `.csv` thời khóa biểu để trích xuất và hiển thị xem trước danh sách buổi học lặp hàng tuần trước khi lưu. | Dữ liệu vào: Tệp bảng tính `.csv` mã hóa chuẩn UTF-8; dòng 1 là tiêu đề gồm 7 cột bắt buộc: `Tên môn học, Thứ trong tuần, Ngày bắt đầu, Ngày kết thúc, Giờ bắt đầu, Giờ kết thúc, Phòng học`; và 3 cột tùy chọn: `Mã môn, Giảng viên, Ghi chú`. Đây là cấu trúc đề xuất; cột bắt buộc, dấu phân cách và bảng mã sẽ được chốt ở giai đoạn thiết kế.<br>Dữ liệu ra: Danh sách các buổi học được trích xuất và bung lặp theo tuần để Sinh viên xem trước; sau khi Sinh viên bấm "Xác nhận nạp", các sự kiện hợp lệ được lưu vào CSDL theo chuẩn UTC (`timestamptz`), hiển thị trên lưới lịch tuần theo giờ Việt Nam và thông báo "Nạp lịch thành công".<br>Điều kiện xử lý: Cột ngày theo định dạng `DD/MM/YYYY`; cột giờ theo định dạng `HH:mm`; giá trị cột `Thứ trong tuần` từ "Thứ Hai" đến "Chủ Nhật"; hệ thống tự động bung mỗi hàng dữ liệu thành các buổi học lặp định kỳ tương ứng trong khoảng từ `Ngày bắt đầu` đến `Ngày kết thúc`; tên môn học bắt buộc, tối đa 200 ký tự theo BR-08.<br>Quy định áp dụng: BR-07, BR-08. |
| (US-15) | **2.13 Kiểm tra định dạng cột và từ chối tệp .csv lỗi.** Hệ thống kiểm soát dung lượng và từ chối nạp toàn bộ tệp nếu phát hiện bất kỳ dòng nào sai quy cách hoặc tệp không có dữ liệu. | Điều kiện xử lý:<br>- Giới hạn dung lượng (BR-05): Tệp vượt quá 5 MB bị chặn ngay tại giao diện với câu "Tệp vượt quá 5 MB"; tại tầng API vẫn kiểm tra và từ chối với mã lỗi `413 FILE_TOO_LARGE`.<br>- Từ chối toàn bộ khi có lỗi (BR-06): Nếu tệp rỗng (0 byte) hoặc sai phần mở rộng tệp, hệ thống từ chối với câu "Tệp không đúng định dạng hoặc tệp rỗng" (mã `422 FILE_INVALID`). Nếu không đúng bảng mã UTF-8, hệ thống từ chối tệp với mã lỗi 422 FILE_INVALID và thông báo "Tệp .csv không đúng định dạng mã hóa UTF-8. Vui lòng lưu tệp theo bảng mã UTF-8 và thử lại.". Nếu thiếu cột bắt buộc trong 7 cột quy định theo cấu trúc cột dự kiến ở yêu cầu 2.12, hệ thống từ chối tệp với mã lỗi `422 FILE_INVALID` và thông báo "Tệp không hợp lệ: Thiếu cột bắt buộc '<tên cột>'". Nếu tệp không có dòng dữ liệu nào (chỉ có dòng tiêu đề), hoặc có bất kỳ dòng nào không hợp lệ (sai định dạng ngày giờ `DD/MM/YYYY`, thứ không khớp hoặc không hợp lệ, ngày kết thúc trước ngày bắt đầu, giờ kết thúc sớm hơn hoặc bằng giờ bắt đầu, hoặc tên môn vượt quá 200 ký tự theo BR-08), hệ thống từ chối toàn bộ tệp, không lưu dòng nào vào CSDL theo BR-06, trả mã lỗi `422 FILE_INVALID` kèm danh sách tối đa 20 dòng lỗi đầu tiên theo mẫu "Tệp không hợp lệ. Lỗi tại dòng N: <lý do>" (ghi rõ số dòng trong tệp tính từ dòng 1 và lý do lỗi cụ thể).<br>- Cảnh báo trùng lịch (BR-01): Sự kiện trong tệp nạp trùng giờ với sự kiện cố định đã có vẫn được hiển thị trên màn hình xem trước kèm thông báo cảnh báo "Sự kiện bị trùng thời gian với sự kiện khác".<br>Quy định áp dụng: BR-01, BR-05, BR-06, BR-07, BR-08. |

Bảng 3.3 không có US-16 (nhập thời khóa biểu từ ảnh chụp). Đây là hạng mục làm thêm, chỉ làm khi các chức năng chính đã xong, nên không thuộc yêu cầu bắt buộc của báo cáo. Mã US-16 được giữ nguyên để khớp với backlog của nhóm.

##### Nhóm 3. Xếp lịch tự động (Module TV3)

Bảng 3.4: Yêu cầu chức năng nhóm 3, Xếp lịch tự động (Module TV3)

| User Story | Requirement | Details |
|---|---|---|
| US-17. Là sinh viên, tôi muốn xem các khung giờ học do hệ thống đề xuất theo mức độ quan trọng, độ khó và thời lượng, để biết nên học gì vào lúc nào mà không phải tự xếp. | **3.1 Đề xuất khung giờ học.** Khi Sinh viên yêu cầu xếp lịch, hệ thống đề xuất khung giờ học cho các việc cần làm chưa hoàn thành, nằm trong khoảng trống của lịch cá nhân. | Dữ liệu vào: các việc cần làm chưa hoàn thành (hạn chót, độ ưu tiên, độ khó, thời lượng ước tính; thời lượng mặc định 1 giờ được gán ở bước nhập việc), các sự kiện cố định và các khung giờ học đã xếp.<br>Dữ liệu ra: danh sách khung giờ học đề xuất, mỗi khung ghi tên việc, ngày, giờ bắt đầu và giờ kết thúc theo giờ Việt Nam.<br>Điều kiện xử lý: mỗi khung bắt đầu sau thời điểm hiện tại, kết thúc không muộn hơn hạn chót của việc, nằm trọn trong khoảng 07:00-22:00 của một ngày, và bắt đầu lẫn kết thúc đều trong 7 ngày kể từ lúc yêu cầu. Thời gian bận gồm sự kiện cố định và các khung giờ học "Đã xếp", "Đã học".<br>Quy định áp dụng: BR-01, BR-07. |
| (US-17) | **3.2 Thứ tự xếp và kiểm tra hạn chót.** Khi có nhiều việc cần xếp, hệ thống xếp theo thứ tự ưu tiên và kiểm tra gộp theo hạn chót trước khi đặt mỗi khung. | Điều kiện xử lý:<br>- Thứ tự: độ ưu tiên cao trước; cùng độ ưu tiên thì hạn chót sớm trước; vẫn bằng nhau thì độ khó cao trước.<br>- Kiểm tra gộp trước khi đặt khung: hệ thống chỉ đặt khung vào vị trí đang xét nếu, sau khi đặt, với mọi hạn chót T của các việc chưa xếp đủ, tổng thời lượng còn thiếu của các việc có hạn chót không muộn hơn T không vượt tổng khoảng trống còn xếp được trước T (theo điều kiện ở yêu cầu 3.1, 3.3 và 3.4). Nếu không thỏa thì hệ thống bỏ qua vị trí đó và thử vị trí tiếp theo.<br>- Ví dụ 1: lúc 07:00 Thứ 2, Sinh viên chỉ trống 08:00-10:00 và 14:00-16:00 Thứ 2; việc A ưu tiên Thấp, 2 giờ, hạn 12:00 Thứ 2; việc B ưu tiên Cao, 2 giờ, hạn 20:00 Thứ 3. Kết quả: A được xếp 08:00-10:00 và B được xếp 14:00-16:00, vì xếp B vào 08:00-10:00 thì trước 12:00 Thứ 2 không còn chỗ cho A.<br>- Ví dụ 2: lúc 07:00 Thứ 2, Sinh viên trống 08:00-12:00 Thứ 2 và cả ngày Thứ 3; việc A1 và A2 ưu tiên Thấp, mỗi việc 2 giờ, hạn 12:00 Thứ 2; việc B ưu tiên Cao, 2 giờ, hạn 20:00 Thứ 3. Kết quả: A1 được xếp 08:00-10:00, A2 được xếp 10:00-12:00 Thứ 2 và B được xếp 07:00-09:00 Thứ 3, vì xếp B vào Thứ 2 thì trước 12:00 Thứ 2 chỉ còn 2 giờ trống cho 4 giờ của A1 và A2.<br>- Các mức: độ ưu tiên Cao, Trung bình, Thấp; độ khó Dễ, Trung bình, Khó (trùng với mức ở bước nhập việc, US-09).<br>Quy định áp dụng: Không có quy định nghiệp vụ áp dụng trực tiếp. |
| (US-17) | **3.3 Chia khung và giới hạn giờ học mỗi ngày.** Hệ thống chia việc dài thành nhiều khung và giới hạn số giờ học mỗi ngày. | Điều kiện xử lý:<br>- Mỗi khung dài tối đa 2 giờ; hai khung của cùng một việc cách nhau ít nhất 30 phút.<br>- Tổng giờ học trong một ngày không quá 4 giờ, tính cả khung "Đã xếp" và "Đã học".<br>- Phần thời lượng không xếp được trong 7 ngày hiển thị "Còn X giờ chưa xếp" trên việc đó và được xếp ở lần yêu cầu sau.<br>Quy định áp dụng: Không có quy định nghiệp vụ áp dụng trực tiếp. |
| (US-17) | **3.4 Không trùng sự kiện cố định.** Hệ thống không xếp khung giờ học trùng sự kiện cố định. | Điều kiện xử lý:<br>- Hai khoảng thời gian chỉ trùng khi giao nhau thực sự; khung bắt đầu đúng lúc sự kiện trước kết thúc (nối tiếp) là hợp lệ.<br>- Hai sự kiện cố định nhập chồng nhau được gộp thành một khoảng bận liền.<br>Quy định áp dụng: BR-01. |
| (US-17) | **3.5 Chỉ xếp phần thời lượng còn thiếu.** Hệ thống chỉ đề xuất phần thời lượng còn thiếu của mỗi việc. | Điều kiện xử lý:<br>- Thời lượng đã xếp gồm các khung có nhãn "Đã xếp" và "Đã học"; khung "Bỏ lỡ" và "Cần xếp lại" không được tính.<br>- Việc đã xếp đủ thời lượng thì không có đề xuất mới; các khung đã xếp được giữ nguyên.<br>Quy định áp dụng: Không có quy định nghiệp vụ áp dụng trực tiếp. |
| (US-17) | **3.6 Báo lý do khi không xếp được.** Hệ thống báo rõ lý do khi không xếp được, không xếp ép. | Điều kiện xử lý:<br>- Không có việc chưa hoàn thành: báo "Không có việc cần làm để xếp lịch", không tạo đề xuất.<br>- Việc đã quá hạn chót: không xếp, báo "Việc cần làm đã quá hạn chót" kèm tên việc.<br>- Không còn khoảng trống trước hạn chót: báo "Không đủ thời gian trước hạn chót" kèm tên việc; các việc khác vẫn được xếp.<br>- Chỉ đủ chỗ cho một phần: đề xuất phần còn trống và báo "Chỉ xếp được X/Y giờ trước hạn chót".<br>Quy định áp dụng: Không có quy định nghiệp vụ áp dụng trực tiếp. |
| US-18. Là sinh viên, tôi muốn chấp nhận hoặc từ chối khung giờ do hệ thống đề xuất, để lịch chỉ thay đổi khi tôi đồng ý. | **3.7 Chấp nhận hoặc từ chối đề xuất.** Đề xuất của hệ thống chỉ ghi vào lịch tuần khi Sinh viên chấp nhận. | Thao tác: Sinh viên chấp nhận hoặc từ chối cả lượt đề xuất.<br>Dữ liệu ra:<br>- Đề xuất ở trạng thái chờ và chưa hiện trên lịch tuần.<br>- Chấp nhận: các khung được lưu với nhãn "Đã xếp". Với mỗi việc có khung mới trong đề xuất, mọi khung "Cần xếp lại" của việc đó được gỡ khỏi lịch tuần, kể cả khi đề xuất chỉ xếp được một phần thời lượng. Gỡ hết không làm mất phần còn thiếu, vì khung "Cần xếp lại" vốn không được tính vào thời lượng đã xếp (yêu cầu 3.5): phần còn thiếu luôn bằng thời lượng của việc trừ thời lượng các khung "Đã xếp" và "Đã học", và được hiển thị "Còn X giờ chưa xếp" trên việc đó (yêu cầu 3.3, 3.6 và 3.18).<br>- Từ chối, đóng hoặc rời màn hình: lịch tuần giữ nguyên; việc chưa có khung giờ học hiển thị nhãn "Chưa xếp".<br>Quy định áp dụng: BR-03. |
| (US-18) | **3.8 Chống lưu trùng khi chấp nhận.** Mỗi lần chấp nhận chỉ được lưu đúng một lần. | Điều kiện xử lý: Bấm "Chấp nhận" nhiều lần liên tiếp không tạo khung bị nhân đôi trên lịch tuần.<br>Quy định áp dụng: Không có quy định nghiệp vụ áp dụng trực tiếp. |
| (US-18) | **3.9 Xử lý đề xuất đã cũ.** Hệ thống không cho chấp nhận đề xuất đã cũ và tự tính lại đề xuất mới. | Điều kiện xử lý:<br>- Lịch thay đổi khi đề xuất đang mở (thêm hoặc sửa sự kiện cố định làm một khung bị trùng): khóa nút "Chấp nhận", báo "Lịch đã thay đổi, đề xuất đã được cập nhật" và hiển thị đề xuất mới trên cùng màn hình.<br>- Có khung đã qua giờ bắt đầu lúc bấm "Chấp nhận": không lưu, báo "Đề xuất đã hết hạn, đề xuất đã được cập nhật" và hiển thị đề xuất mới chỉ gồm khung bắt đầu sau thời điểm hiện tại.<br>- Sinh viên không phải yêu cầu xếp lịch lại.<br>Quy định áp dụng: BR-01, BR-03. |
| US-19. Là sinh viên, tôi muốn báo đã lỡ một buổi học đã xếp, để hệ thống xếp lại phần bị lỡ. | **3.10 Báo lỡ khung giờ học.** Sinh viên báo lỡ một khung giờ học đã xếp từ lúc khung bắt đầu trở đi. | Dữ liệu vào: khung giờ học có nhãn "Đã xếp" và đã đến giờ bắt đầu, kể cả khi đang diễn ra.<br>Dữ liệu ra: khung được gắn nhãn "Bỏ lỡ"; hệ thống tự hiển thị đề xuất khung giờ bù (yêu cầu 3.12) mà Sinh viên không phải bấm thêm.<br>Ghi chú: Phiên bản này chỉ ghi nhận bỏ lỡ khi Sinh viên tự báo, hệ thống không tự đánh dấu.<br>Quy định áp dụng: Không có quy định nghiệp vụ áp dụng trực tiếp. |
| (US-19) | **3.11 Điều kiện báo lỡ và tìm khung giờ bù.** Hệ thống chỉ cho báo lỡ và tìm khung giờ bù khi hợp lệ, và giữ lại lịch sử khung bị lỡ. | Điều kiện xử lý:<br>- Không có nút "Bỏ lỡ" khi khung chưa đến giờ bắt đầu, đã có nhãn "Đã học" hoặc đã có nhãn "Bỏ lỡ".<br>- Khung "Bỏ lỡ" chỉ có nút "Tìm khung giờ bù" khi việc của khung đó chưa hoàn thành và còn thời lượng chưa xếp (theo cách tính ở yêu cầu 3.5). Khi phần bị lỡ đã được xếp lại, bằng khung giờ bù hoặc bằng một lần xếp lịch đã được chấp nhận, nút này không còn, để phần bị lỡ không được bù hai lần.<br>- Khung "Bỏ lỡ" vẫn hiển thị trên lịch tuần và không được tính vào giờ đã học trong thống kê theo tuần (US-33).<br>Quy định áp dụng: Không có quy định nghiệp vụ áp dụng trực tiếp. |
| US-20. Là sinh viên, tôi muốn nhận các khung giờ bù không đè lịch cố định cho buổi đã lỡ, để học bù trong tuần. | **3.12 Đề xuất khung giờ bù.** Hệ thống đề xuất tối đa 2 khung giờ bù cho khung bị lỡ. | Dữ liệu vào: khung bị lỡ (thời lượng, việc cần làm và hạn chót), sự kiện cố định, khung giờ học đã xếp.<br>Dữ liệu ra: 1 hoặc 2 khung giờ bù không giao nhau, ghi ngày và giờ theo giờ Việt Nam. Thời lượng mỗi khung giờ bù bằng phần nhỏ hơn giữa thời lượng khung bị lỡ và phần thời lượng còn thiếu của việc (yêu cầu 3.5), để không bù vượt thời lượng của việc.<br>Điều kiện xử lý: như yêu cầu 3.1 và 3.4, tính 7 ngày kể từ lúc báo lỡ. Từ yêu cầu 3.3, khung giờ bù chỉ áp dụng giới hạn tổng giờ học mỗi ngày không quá 4 giờ. Giới hạn 2 giờ mỗi khung luôn được bảo đảm vì khung giờ bù không dài hơn khung bị lỡ. Khoảng cách 30 phút không áp dụng: hai khung giờ bù là hai lựa chọn thay thế nhau và có thể nằm trong cùng một khoảng trống. Khung thứ nhất là vị trí sớm nhất; khung thứ hai là vị trí sớm nhất ở ngày khác, không có ngày khác thì lấy vị trí sớm nhất cùng ngày.<br>Quy định áp dụng: BR-01, BR-07. |
| (US-20) | **3.13 Chọn khung giờ bù bằng một chạm.** Sinh viên chọn khung giờ bù bằng một chạm. | Thao tác: Chạm vào một khung giờ bù.<br>Dữ liệu ra:<br>- Khung được chạm lưu với nhãn "Đã xếp", khung còn lại bị bỏ, đề xuất đóng lại. Chạm nhiều lần liên tiếp chỉ lưu đúng một khung giờ bù.<br>- Từ chối, đóng hoặc rời màn hình: lịch tuần giữ nguyên; khung bị lỡ giữ nhãn "Bỏ lỡ" và có nút "Tìm khung giờ bù" theo điều kiện ở yêu cầu 3.11, bấm nút thì hệ thống tính lại theo lịch mới nhất.<br>Quy định áp dụng: BR-03. |
| (US-20) | **3.14 Lịch kín hoặc lịch thay đổi khi chọn khung giờ bù.** Hệ thống xử lý trường hợp lịch kín, lịch thay đổi hoặc đề xuất đã cũ khi đang chọn khung giờ bù. | Điều kiện xử lý:<br>- Chỉ còn chỗ cho 1 khung: đề xuất 1 khung.<br>- Không còn chỗ: báo "Không còn khung giờ bù trước hạn chót", không xếp ép, lịch tuần giữ nguyên.<br>- Sinh viên thêm hoặc sửa sự kiện cố định làm một khung giờ bù bị trùng khi đề xuất đang mở: khung đó không chọn được, hệ thống báo "Lịch đã thay đổi, đề xuất đã được cập nhật" và hiển thị đề xuất mới.<br>- Khung được chạm đã qua giờ bắt đầu: không lưu, báo "Đề xuất đã hết hạn, đề xuất đã được cập nhật" và hiển thị đề xuất mới chỉ gồm khung bắt đầu sau thời điểm hiện tại.<br>Quy định áp dụng: BR-01, BR-03. |
| US-21. Là sinh viên, tôi muốn hệ thống tái xếp khung giờ học khi có việc phát sinh, để không phải xếp lại từ đầu. | **3.15 Phát hiện việc phát sinh.** Hệ thống phát hiện việc phát sinh và đề xuất tái xếp lịch. | Dữ liệu vào: Việc phát sinh gồm sự kiện cố định được thêm (nhập tay hoặc nạp lịch từ tệp) hoặc được sửa giờ mà giao với khung giờ học đã xếp chưa đến giờ bắt đầu; hoặc việc cần làm mới.<br>Dữ liệu ra: đề xuất tái xếp lịch ở trạng thái chờ, ghi khung cũ và khung mới theo giờ Việt Nam.<br>Điều kiện xử lý: Chỉ khung "Đã xếp" chưa đến giờ bắt đầu và giao thực sự với sự kiện đó mới bị dời; khung nối tiếp, khung "Đã học" và khung "Bỏ lỡ" giữ nguyên.<br>Quy định áp dụng: Không có quy định nghiệp vụ áp dụng trực tiếp. |
| (US-21) | **3.16 Ràng buộc của đề xuất tái xếp.** Đề xuất tái xếp tuân theo cùng ràng buộc với đề xuất khung giờ học. | Điều kiện xử lý:<br>- Khung mới tuân theo điều kiện ở yêu cầu 3.1, 3.3 và 3.4 (tính 7 ngày từ lúc có việc phát sinh); việc mới được xếp theo thứ tự và phép kiểm tra ở yêu cầu 3.2.<br>- Khung đã xếp của việc có độ ưu tiên thấp hơn chỉ bị dời khi việc mới không còn chỗ trước hạn chót.<br>- Khung không xếp lại được thì đề xuất ghi rõ "Không đủ thời gian trước hạn chót", không xếp ép.<br>Quy định áp dụng: BR-01, BR-07. |
| (US-21) | **3.17 Xác nhận tái xếp lịch.** Lịch tuần chỉ thay đổi khi Sinh viên xác nhận đề xuất tái xếp. | Thao tác: Sinh viên xác nhận hoặc từ chối đề xuất tái xếp.<br>Dữ liệu ra:<br>- Xác nhận: lịch tuần được cập nhật theo đề xuất đúng một lần.<br>- Từ chối, đóng hoặc rời màn hình: không khung nào bị dời; các nhãn hiển thị theo yêu cầu 3.18.<br>Điều kiện xử lý:<br>- Lịch thay đổi khi đề xuất đang mở: khóa nút "Xác nhận", báo "Lịch đã thay đổi, đề xuất đã được cập nhật" và hiển thị đề xuất mới.<br>- Có khung mới đã qua giờ bắt đầu lúc bấm "Xác nhận": không áp dụng, báo "Đề xuất đã hết hạn, đề xuất đã được cập nhật" và hiển thị đề xuất mới.<br>Quy định áp dụng: BR-01, BR-03. |
| (US-21) | **3.18 Nhãn "Cần xếp lại" và "Chưa xếp".** Nhãn "Cần xếp lại" và "Chưa xếp" hiển thị theo trạng thái lịch, không phụ thuộc vào việc Sinh viên từ chối hay đóng đề xuất. | Điều kiện xử lý:<br>- "Cần xếp lại": khung "Đã xếp" chưa đến giờ bắt đầu mà đang giao với sự kiện cố định, hoặc kết thúc sau hạn chót hiện tại của việc. Khi hết lý do đó trước giờ bắt đầu (ví dụ sự kiện gây trùng bị xóa) thì khung trở lại nhãn "Đã xếp".<br>- Khung "Cần xếp lại" đã qua giờ bắt đầu mà chưa được xếp lại: giữ nhãn "Cần xếp lại", không có nút "Đã học" và "Bỏ lỡ", không được tính vào thời lượng đã xếp và giờ đã học.<br>- "Chưa xếp": việc cần làm chưa hoàn thành chưa có khung "Đã xếp" hoặc "Đã học" nào.<br>- Khung "Cần xếp lại" không được tính vào thời lượng đã xếp (yêu cầu 3.5), nên lần xếp lịch sau đề xuất lại phần thời lượng này. Khi một đề xuất có khung mới cho việc đó được chấp nhận hoặc xác nhận, mọi khung "Cần xếp lại" của việc được gỡ khỏi lịch tuần (yêu cầu 3.7). Nếu đề xuất chỉ xếp được một phần, phần còn thiếu chuyển thành "Còn X giờ chưa xếp" trên việc và được đề xuất lại ở lần xếp lịch sau.<br>- Ví dụ: việc 4 giờ có hai khung 2 giờ đều "Cần xếp lại"; đề xuất mới chỉ xếp được 2 giờ. Khi chấp nhận, cả hai khung "Cần xếp lại" được gỡ, lịch có một khung "Đã xếp" 2 giờ và việc hiển thị "Còn 2 giờ chưa xếp".<br>- Các nhãn này chỉ để cảnh báo, không tự làm thay đổi lịch tuần.<br>Quy định áp dụng: Không có quy định nghiệp vụ áp dụng trực tiếp. |
| (US-21) | **3.19 Cập nhật khung khi việc cần làm thay đổi.** Hệ thống cập nhật khung giờ học khi việc cần làm bị xóa, được đánh dấu hoàn thành hoặc đổi hạn chót, đổi thời lượng. | Điều kiện xử lý:<br>- Luồng này chạy ngay sau khi Sinh viên lưu thao tác xóa việc (US-12), sửa việc (US-13) hoặc đánh dấu hoàn thành (US-14) của Module TV2. Thay đổi đi kèm thao tác Sinh viên đã thực hiện nên không tạo đề xuất chờ xác nhận riêng.<br>- Xóa việc hoặc đánh dấu hoàn thành: gỡ các khung "Đã xếp" và "Cần xếp lại" chưa bắt đầu của việc đó; giữ khung "Đã học" và "Bỏ lỡ" để thống kê.<br>- Bỏ đánh dấu hoàn thành: không khôi phục các khung đã gỡ; việc hiển thị "Chưa xếp" và được xếp ở lần yêu cầu sau.<br>- Đổi hạn chót sớm hơn (US-13): khung "Đã xếp" kết thúc sau hạn mới hiển thị "Cần xếp lại"; đổi muộn hơn thì giữ nguyên.<br>- Giảm thời lượng ước tính: nếu thời lượng đã xếp vượt thời lượng mới thì gỡ các khung "Đã xếp" chưa bắt đầu, từ khung muộn nhất trở về trước, cho đến khi không còn vượt; khung cuối cùng được rút ngắn nếu cần. Nếu việc đã đủ thời lượng thì các khung "Cần xếp lại" của việc cũng được gỡ. Tăng thời lượng: phần tăng hiển thị "Còn X giờ chưa xếp" và được xếp ở lần yêu cầu sau.<br>Quy định áp dụng: Không có quy định nghiệp vụ áp dụng trực tiếp. |
| US-22. Là sinh viên, tôi muốn đánh dấu một buổi học đã xếp là đã học xong, để hệ thống ghi nhận giờ học và không đề xuất bù. | **3.20 Đánh dấu đã học.** Sinh viên đánh dấu một khung giờ học đã xếp là đã học xong. | Dữ liệu vào: khung có nhãn "Đã xếp" và đã đến giờ bắt đầu.<br>Dữ liệu ra: khung được gắn nhãn "Đã học"; thời lượng của khung được tính một lần vào giờ đã học trong thống kê theo tuần (US-33), kể cả khi bấm nhiều lần. Khung "Đã học" không còn nút "Bỏ lỡ" và không được đề xuất khung giờ bù.<br>Quy định áp dụng: Không có quy định nghiệp vụ áp dụng trực tiếp. |
| (US-22) | **3.21 Điều kiện đánh dấu đã học.** Hệ thống chỉ cho đánh dấu đã học khi hợp lệ. | Điều kiện xử lý:<br>- Không có nút "Đã học" khi khung chưa đến giờ bắt đầu hoặc đã có nhãn "Bỏ lỡ"; với khung bị lỡ, Sinh viên đánh dấu trên khung giờ bù tương ứng.<br>- Đánh dấu "Đã học" áp dụng cho từng khung giờ học; việc cần làm không tự chuyển sang hoàn thành, Sinh viên vẫn tự đánh dấu hoàn thành (US-14).<br>Quy định áp dụng: Không có quy định nghiệp vụ áp dụng trực tiếp. |

##### Nhóm 4. Giờ chung và nhắc việc (Module TV4)

Trong các yêu cầu 4.1 đến 4.5, người tổ chức họp là Trưởng nhóm hoặc Thành viên nhóm được Trưởng nhóm ủy quyền (xem yêu cầu 4.1). Người tổ chức họp gửi lời mời nào thì nhận thông báo từ chối và xem phản hồi của lời mời đó; Trưởng nhóm luôn xem được phản hồi của mọi lời mời trong nhóm.

Bảng 3.5: Yêu cầu chức năng nhóm 4, Giờ chung và nhắc việc (Module TV4)

| User Story | Requirement | Details |
|---|---|---|
| US-23. Là trưởng nhóm, tôi muốn bấm "Tìm giờ họp", để thấy ngay các khung giờ nhiều thành viên cùng rảnh nhất (ưu tiên cả nhóm) mà không phải lập poll. | **4.1 Tìm giờ họp chung.** Hệ thống cho phép người tổ chức họp (Trưởng nhóm hoặc Thành viên nhóm được Trưởng nhóm ủy quyền) tìm, trong một tuần được chọn, các khung giờ họp mà nhiều Thành viên nhóm của nhóm cùng rảnh nhất, dựa trên sự kiện cố định mà các Thành viên nhóm đã nhập. | Dữ liệu vào: tuần cần họp (tính từ Thứ Hai đến Chủ Nhật theo giờ Việt Nam) và thời lượng họp (mặc định 60 phút).<br>Dữ liệu ra: danh sách khung đề xuất buổi họp sắp theo thời gian tăng dần; mỗi khung ghi ngày, giờ bắt đầu, giờ kết thúc theo giờ Việt Nam. Khi không có khung nào cả nhóm cùng rảnh: báo "Không có giờ rảnh chung" và liệt kê tối đa 10 khung có nhiều người rảnh nhất, mỗi khung ghi số người rảnh trên tổng số (ví dụ 4/5) và tên những người đang bận; sắp theo số người rảnh giảm dần, bằng nhau thì theo thời gian tăng dần.<br>Điều kiện xử lý:<br>- Thành viên nhóm được xét: các Thành viên nhóm hiện tại của nhóm; người đã rời nhóm (US-07) không còn được tính.<br>- Dữ liệu dùng để tính: chỉ khoảng thời gian của sự kiện cố định từng Thành viên nhóm; hai sự kiện chồng nhau của cùng một người được gộp thành một khoảng bận. Khung giờ học đã xếp hoặc đề xuất của Module TV3 và việc cần làm không được coi là bận. Thành viên nhóm chưa nhập sự kiện cố định nào được tính là rảnh, kèm cảnh báo nêu tên người đó.<br>- Cách tính: xét từng ngày trong khoảng 07:00-22:00; các khung ứng viên bắt đầu cách nhau 30 phút, dài đúng bằng thời lượng họp và nằm trọn trong khoảng này. Một khung hợp lệ khi không giao với khoảng bận của bất kỳ Thành viên nhóm nào; khung nối tiếp sát sự kiện (kết thúc đúng lúc sự kiện bắt đầu, hoặc ngược lại) không tính là giao nhau, cùng quy ước với BR-01 (ví dụ Thành viên nhóm bận 07:30-09:30 thì khung 09:30-10:30 vẫn hợp lệ, còn khung 09:00-10:00 thì không). Nếu tuần được chọn là tuần hiện tại thì bỏ các khung đã qua.<br>- Riêng tư: màn hình và phản hồi API dành cho nhóm chỉ chứa trạng thái bận/rảnh, không có tên, mô tả hay loại sự kiện; việc chặn thực hiện ở tầng API, kể cả với Trưởng nhóm.<br>- Ủy quyền: ở trang giờ chung của nhóm, Trưởng nhóm bật hoặc tắt quyền tổ chức họp (tìm giờ họp và gửi lời mời) cho từng Thành viên nhóm. Quyền chỉ có hiệu lực trong nhóm đó và tự mất khi người được ủy quyền rời nhóm (US-07). Thu hồi quyền không hủy lời mời mà người đó đã gửi.<br>- Phân quyền và lỗi: chỉ người tổ chức họp của nhóm đó dùng được chức năng; người khác bị từ chối (403 FORBIDDEN) và không nhận dữ liệu lịch của nhóm. Nhóm phải có ít nhất 2 Thành viên nhóm ("Nhóm cần có ít nhất 2 thành viên để tìm giờ họp"). Tuần đã qua hoàn toàn bị từ chối ("Không thể tìm giờ họp cho tuần đã qua"). Thời lượng nhỏ hơn hoặc bằng 0 phút, hoặc dài hơn tổng khoảng xét mỗi ngày (900 phút), bị từ chối ("Thời lượng họp không hợp lệ").<br>Quy định áp dụng: BR-02, BR-07. |
| US-24. Là trưởng nhóm, tôi muốn chọn một khung giờ rồi gửi lời mời, để cả nhóm xác nhận buổi họp. | **4.2 Gửi lời mời họp.** Hệ thống cho phép người tổ chức họp chọn một khung giờ trong đề xuất buổi họp và gửi lời mời tới các Thành viên nhóm còn lại của nhóm. | Dữ liệu vào: khung giờ được chọn trong đề xuất buổi họp.<br>Dữ liệu ra: hệ thống tạo một lời mời cho mỗi Thành viên nhóm khác với trạng thái "Chờ phản hồi"; người gửi mặc định "Đã xác nhận". Danh sách người được mời chốt theo Thành viên nhóm tại lúc gửi. Mỗi người được mời nhận một thông báo trong ứng dụng gồm tên nhóm, thời gian buổi họp theo giờ Việt Nam và tên người gửi; không có tên sự kiện của bất kỳ Thành viên nhóm nào.<br>Điều kiện xử lý:<br>- Khung có người bận: nếu khung được chọn có Thành viên nhóm bận (trường hợp không có giờ rảnh chung), hệ thống cảnh báo số người bận và chỉ gửi sau khi người gửi xác nhận lại.<br>- Chặn gửi: chưa chọn khung giờ thì báo "Chưa chọn khung giờ" tại vùng chọn; giờ bắt đầu đã qua tại lúc bấm gửi thì báo "Khung giờ đã qua". Chỉ người tổ chức họp gửi được lời mời; người khác bị từ chối (403 FORBIDDEN).<br>- Thay lời mời cũ: mỗi nhóm chỉ giữ một lời mời chưa chốt. Khi gửi lời mời mới, lời mời cũ đang "Chờ phản hồi" (kể cả khi đang hiển thị "Chưa đủ người") chuyển sang "Đã thay thế", và mỗi người đã nhận lời mời cũ nhận thông báo "Lời mời đã được thay bằng giờ mới". Buổi họp đã "Đủ người" được giữ nguyên; lời mời mới là một buổi họp khác.<br>Quy định áp dụng: BR-02, BR-07. |
| US-25. Là thành viên nhóm, tôi muốn xác nhận lời mời họp, để người tổ chức họp biết tôi tham dự. | **4.3 Xác nhận lời mời họp.** Hệ thống cho phép Thành viên nhóm được mời xác nhận tham dự buổi họp và ghi nhận phản hồi đó cho người gửi lời mời xem. | Thao tác: Thành viên nhóm mở lời mời từ thông báo và bấm "Xác nhận".<br>Dữ liệu ra: trạng thái chuyển thành "Đã xác nhận", người gửi lời mời và Trưởng nhóm thấy ngay. Thời gian buổi họp hiển thị theo giờ Việt Nam.<br>Điều kiện xử lý:<br>- Đổi phản hồi: Thành viên nhóm đã "Đã từ chối" vẫn xác nhận lại được nếu giờ bắt đầu chưa qua.<br>- Lời mời hết hiệu lực: lời mời đã "Đã thay thế" hoặc đã qua giờ bắt đầu thì không đổi trạng thái và báo "Lời mời đã hết hiệu lực".<br>- Quyền xem: chỉ người nằm trong danh sách được mời mới xem được lời mời; người không thuộc nhóm, người đã rời nhóm hoặc người vào nhóm sau khi lời mời được gửi bị từ chối (403 FORBIDDEN) và không thấy nội dung.<br>- Rời nhóm (US-07): Thành viên nhóm đã xác nhận rồi rời nhóm thì phản hồi không còn được tính và người đó bị loại khỏi tổng số người được mời.<br>Quy định áp dụng: BR-07. |
| US-26. Là thành viên nhóm, tôi muốn từ chối lời mời họp, để người tổ chức họp biết tôi không dự được và chọn giờ khác. | **4.4 Từ chối lời mời họp.** Hệ thống cho phép Thành viên nhóm được mời từ chối buổi họp, báo cho người gửi lời mời biết và cho người đó quay lại chọn giờ khác. | Thao tác: Thành viên nhóm bấm "Từ chối".<br>Dữ liệu ra: trạng thái chuyển thành "Đã từ chối", người gửi lời mời và Trưởng nhóm nhận thông báo trong ứng dụng nêu tên Thành viên nhóm đã từ chối. Thời gian hiển thị theo giờ Việt Nam.<br>Điều kiện xử lý:<br>- Đổi phản hồi: Thành viên nhóm đã xác nhận trước đó vẫn từ chối được nếu giờ bắt đầu chưa qua.<br>- Lời mời hết hiệu lực: lời mời "Đã thay thế" hoặc đã qua giờ bắt đầu thì không đổi trạng thái và báo "Lời mời đã hết hiệu lực".<br>- Chọn giờ khác: từ lời mời, người tổ chức họp bấm "Chọn giờ khác" để quay về trang tìm giờ họp của tuần đã chọn; hệ thống tính lại theo lịch hiện tại của các Thành viên nhóm, không dùng lại kết quả cũ. Phản hồi của các Thành viên nhóm khác được giữ nguyên cho đến khi người tổ chức họp gửi lời mời mới.<br>- Lý do từ chối: chưa có trong backlog nên chưa yêu cầu nhập; nếu bổ sung ở giai đoạn thiết kế thì phải bổ sung giới hạn độ dài vào BR-08, vì BR-08 hiện chưa quy định cho trường này.<br>Quy định áp dụng: BR-07. |
| US-27. Là người tổ chức họp, tôi muốn xem ai đã xác nhận hoặc từ chối lời mời, để biết buổi họp đã đủ người hay cần chọn giờ khác. | **4.5 Xem phản hồi lời mời.** Hệ thống cho phép người gửi lời mời và Trưởng nhóm xem trạng thái phản hồi của từng Thành viên nhóm và tình trạng chung của buổi họp. | Dữ liệu ra:<br>- Danh sách phản hồi: người gửi lời mời và Trưởng nhóm thấy từng Thành viên nhóm được mời kèm trạng thái ("Chờ phản hồi", "Đã xác nhận" hoặc "Đã từ chối") và số người đã xác nhận trên tổng số người được mời tại lúc gửi, tính cả người tổ chức họp (ví dụ 3/5). Thời gian hiển thị theo giờ Việt Nam.<br>- Trạng thái chung: "Đủ người" khi mọi người được mời đều đã xác nhận; "Đang chờ phản hồi (x/y đã xác nhận)" khi chưa ai từ chối, giờ chưa qua và còn người chờ; "Chưa đủ người" kèm nút "Chọn giờ khác" cho người tổ chức họp khi có ít nhất một người từ chối và giờ chưa qua; "Đã hết hiệu lực" khi giờ bắt đầu đã qua mà còn người chưa phản hồi, các phản hồi đã lưu giữ nguyên.<br>Điều kiện xử lý:<br>- Thay đổi thành viên: người rời nhóm (US-07) bị loại khỏi danh sách và khỏi tổng (ví dụ 3/4 thay vì 3/5); người vào nhóm sau khi lời mời gửi không nằm trong lời mời đang mở. Nếu Trưởng nhóm đã gửi lời mời rồi rời nhóm và chỉ định người kế nhiệm (US-07), Trưởng nhóm cũ bị loại khỏi danh sách và khỏi tổng như mọi người rời nhóm, còn Trưởng nhóm mới xem được phản hồi.<br>- Quyền xem: Thành viên nhóm không phải Trưởng nhóm chỉ thấy phản hồi của chính mình, không thấy trạng thái của người khác.<br>Quy định áp dụng: BR-07. |
| US-28. Là sinh viên, tôi muốn được nhắc khi việc cần làm chưa hoàn thành sắp đến hạn, để không trễ hạn chót. | **4.6 Nhắc việc sắp đến hạn.** Hệ thống tự động gửi nhắc việc trong ứng dụng cho Sinh viên khi việc cần làm chưa hoàn thành sắp đến hạn chót. | Dữ liệu vào: việc cần làm cá nhân chưa hoàn thành có hạn chót (BR-04); không áp dụng cho thẻ Kanban của nhóm (Module TV5), người được giao thẻ không nhận thông báo riêng.<br>Dữ liệu ra: thông báo nhắc việc trong ứng dụng tại mốc 24 giờ và 1 giờ trước hạn chót (ví dụ hạn chót 18:00 12/11/2026 thì nhắc vào 18:00 11/11/2026 và 17:00 12/11/2026). Mỗi mốc gửi trong vòng 5 phút sau khi tới mốc, mỗi mốc của một hạn chót gửi tối đa một lần. Nội dung nhắc ghi tên việc và hạn chót theo giờ Việt Nam; việc so sánh mốc thực hiện theo giờ phối hợp quốc tế (UTC).<br>Điều kiện xử lý:<br>- Không gửi khi: việc đã đánh dấu hoàn thành (US-14) hoặc đã bị xóa trước mốc; hạn chót đã qua ngay lúc lưu (BR-04 vẫn cho lưu, kèm cảnh báo quá hạn).<br>- Mốc đã qua lúc lưu: bị bỏ và không gửi bù. Ví dụ lưu khi còn 5 giờ thì chỉ còn mốc 1 giờ; lưu khi còn 30 phút thì không có nhắc nào.<br>- Khi dữ liệu thay đổi: sửa hạn chót (US-13) thì hủy các mốc chưa gửi và tính lại theo hạn mới, không gửi nhắc theo hạn cũ. Khi Sinh viên bỏ đánh dấu hoàn thành (US-14 cho phép bỏ đánh dấu) và hạn chót chưa qua, hệ thống khôi phục các mốc chưa qua, không gửi bù mốc đã qua.<br>- Riêng tư: chỉ chủ việc nhận và xem được nhắc việc; các Thành viên nhóm khác trong nhóm không thấy.<br>Quy định áp dụng: BR-04, BR-07. |

##### Nhóm 5. Kanban và thống kê (Module TV5)

Bảng 3.6: Yêu cầu chức năng nhóm 5, Kanban và thống kê (Module TV5)

| User Story | Requirement | Details |
|---|---|---|
| US-29. Là thành viên nhóm, tôi muốn tạo thẻ Kanban trong nhóm, để ghi lại việc cần làm chung. | **5.1 Tạo thẻ Kanban.** Hệ thống cho phép Thành viên nhóm tạo thẻ Kanban mới, gồm tên và hạn chót, trong bảng Kanban của nhóm. | Dữ liệu vào: tên thẻ và hạn chót (gồm ngày và giờ), cả hai đều bắt buộc, nhập theo giờ Việt Nam. Tên tối đa 200 ký tự, đếm sau khi chuẩn hóa NFC và cắt khoảng trắng ở đầu và cuối.<br>Dữ liệu ra: Thẻ mới nằm ở cột Cần làm, chưa giao cho ai, không có thời lượng và không gán thời lượng mặc định 1 giờ. Các thẻ trong một cột xếp theo hạn chót tăng dần (so sánh cả ngày và giờ); hai thẻ cùng hạn chót thì thẻ tạo trước nằm trên.<br>Điều kiện xử lý: Tên rỗng hoặc chỉ có khoảng trắng, tên vượt giới hạn, hoặc hạn chót thiếu ngày hay giờ thì hệ thống không lưu và báo lỗi tại trường tương ứng. Hạn chót đã qua vẫn được lưu, kèm cảnh báo quá hạn. Sinh viên không thuộc nhóm gọi trực tiếp API tạo thẻ thì bị từ chối (403 FORBIDDEN).<br>Quy định áp dụng: BR-04, BR-07, BR-08. |
| US-30. Là thành viên nhóm, tôi muốn chuyển thẻ Kanban giữa các cột trạng thái, để cả nhóm thấy tiến độ. | **5.2 Chuyển thẻ giữa các cột.** Hệ thống cho phép Thành viên nhóm chuyển thẻ Kanban giữa ba cột trạng thái cố định của bảng. | Thao tác: Bảng có ba cột cố định: Cần làm, Đang làm, Đã xong, hệ thống không thêm cột và không đổi tên cột. Thẻ chuyển được theo mọi hướng, kể cả từ Đã xong về Đang làm. Trên máy tính, Thành viên nhóm kéo thẻ sang cột đích. Trên điện thoại, Thành viên nhóm chạm thẻ rồi chọn cột đích mà không cần kéo thả.<br>Dữ liệu ra: Thẻ giữ nguyên tên, hạn chót và người được giao, được xếp vào cột đích theo hạn chót tăng dần (cùng hạn chót thì thẻ tạo trước nằm trên, không phụ thuộc thời điểm chuyển). Các Thành viên nhóm khác thấy thẻ ở cột mới khi tải lại trang nhóm.<br>Điều kiện xử lý: Nếu hệ thống không lưu được, thẻ trở về cột cũ và hiển thị thông báo lỗi. Nếu thẻ đã bị xóa trước khi lưu, hệ thống báo thẻ không còn tồn tại (404 NOT_FOUND) và làm mới bảng. Sinh viên không thuộc nhóm bị từ chối (403 FORBIDDEN).<br>Quy định áp dụng: Không có quy định nghiệp vụ áp dụng trực tiếp. |
| US-31. Là trưởng nhóm, tôi muốn giao thẻ Kanban cho thành viên, để mỗi việc có người chịu trách nhiệm. | **5.3 Giao thẻ cho thành viên.** Hệ thống cho phép Trưởng nhóm giao thẻ Kanban cho một Thành viên nhóm, hoặc bỏ giao để thẻ trở về trạng thái chưa giao. | Thao tác: Trưởng nhóm chọn thẻ và chọn người nhận trong danh sách Thành viên nhóm hiện tại của nhóm, kể cả Trưởng nhóm. Thẻ đang có người được giao có thêm tùy chọn Bỏ giao, còn thẻ chưa giao không có tùy chọn này.<br>Dữ liệu ra: Mỗi thẻ có tối đa một người được giao, giao lại cho người khác thì thay người cũ. Giao và bỏ giao không làm đổi cột, tên và hạn chót của thẻ. Người được giao không nhận thông báo riêng; họ thấy thẻ khi mở nhóm hoặc khi lọc (yêu cầu 5.4).<br>Điều kiện xử lý: Chỉ Trưởng nhóm thấy chức năng giao và bỏ giao. Thành viên nhóm khác gọi trực tiếp API giao hoặc bỏ giao thì bị từ chối (403 FORBIDDEN) và thẻ không đổi. Nếu thẻ đã bị xóa trước khi lưu, hệ thống báo thẻ không còn tồn tại (404 NOT_FOUND). Khi người được giao rời nhóm (US-07, Module TV1), thẻ trở về trạng thái chưa giao và giữ nguyên cột.<br>Quy định áp dụng: Không có quy định nghiệp vụ áp dụng trực tiếp. |
| US-32. Là thành viên nhóm, tôi muốn lọc thẻ Kanban theo người được giao, để xem nhanh việc của mình. | **5.4 Lọc thẻ theo người được giao.** Hệ thống cho phép Thành viên nhóm lọc các thẻ trên bảng theo người được giao hoặc theo trạng thái chưa giao. | Thao tác: Thành viên nhóm chọn một người trong nhóm hoặc chọn "Chưa giao" làm bộ lọc. Nút Bỏ lọc hiển thị lại toàn bộ thẻ của nhóm.<br>Dữ liệu ra: Cả ba cột khi đó chỉ hiển thị các thẻ giao cho người đó, hoặc các thẻ chưa giao. Nếu người được chọn chưa có thẻ nào, bảng hiển thị "Chưa có thẻ nào được giao cho" kèm tên người đó. Nếu không có thẻ chưa giao, bảng hiển thị "Không có thẻ nào chưa giao". Hệ thống không để trang trắng.<br>Điều kiện xử lý: Khi đang lọc mà chuyển thẻ sang cột khác, thẻ chuyển đúng cột và bộ lọc giữ nguyên. Bộ lọc chỉ ảnh hưởng hiển thị, không làm đổi dữ liệu. Sinh viên không thuộc nhóm gọi API lấy bảng thì bị từ chối (403 FORBIDDEN).<br>Quy định áp dụng: Không có quy định nghiệp vụ áp dụng trực tiếp. |
| US-33. Là sinh viên, tôi muốn xem thống kê giờ học theo tuần của mình, để biết mình đã học bao nhiêu. | **5.5 Thống kê giờ học theo tuần.** Hệ thống hiển thị cho Sinh viên thống kê số giờ học của chính mình theo tuần. | Dữ liệu vào: Tuần được chọn (tính từ Thứ Hai đến Chủ Nhật theo giờ Việt Nam) và các khung giờ học mà Sinh viên đã đánh dấu học xong (nhãn "Đã học" theo US-22, Module TV3).<br>Dữ liệu ra: Màn hình hiển thị tổng số giờ của tuần và số giờ từng ngày từ Thứ Hai đến Chủ Nhật, theo dạng giờ và phút (ví dụ 4 giờ 30 phút; không có giờ học thì hiển thị 0 giờ). Tuần không có giờ học nào hiển thị 0 giờ ở mọi ngày, kèm thông báo trống.<br>Điều kiện xử lý: Khung đang chờ chấp nhận và khung có nhãn "Đã xếp", "Bỏ lỡ" hoặc "Cần xếp lại" không được tính. Khung giờ bù chỉ được tính khi chính nó được đánh dấu "Đã học". Số giờ của một khung bằng thời lượng Module TV3 đã lưu (giờ kết thúc trừ giờ bắt đầu); Module TV3 không lưu thời gian học thực tế. Mỗi khung được tính trọn vào ngày chứa thời điểm bắt đầu theo giờ Việt Nam, kể cả khi kéo dài qua nửa đêm. Thời gian lưu theo giờ phối hợp quốc tế (UTC), nên khung bắt đầu lúc 06:30 Thứ Hai (lưu 23:30Z của Chủ Nhật) vẫn thuộc tuần của Thứ Hai. Nút Tuần trước lùi một tuần. Nút Tuần sau tiến một tuần và bị vô hiệu hóa khi đang xem tuần hiện tại, nên không xem được tuần tương lai. Sinh viên chỉ xem được giờ học của chính mình.<br>Quy định áp dụng: BR-07. |
| US-34. Là thành viên nhóm, tôi muốn sửa hoặc xóa thẻ Kanban do mình tạo, để chỉnh lại hoặc loại bỏ thẻ nhập sai. | **5.6 Sửa và xóa thẻ.** Hệ thống cho phép người tạo thẻ và Trưởng nhóm sửa tên, hạn chót hoặc xóa thẻ Kanban. | Dữ liệu vào: Tên thẻ và hạn chót mới khi sửa; hoặc xác nhận xóa thẻ.<br>Dữ liệu ra: Khi sửa, chỉ đổi được tên và hạn chót; cột và người được giao giữ nguyên (đổi cột thuộc yêu cầu 5.2, đổi người được giao thuộc yêu cầu 5.3). Sau khi sửa hạn chót, thẻ được xếp lại đúng vị trí theo hạn chót tăng dần. Khi xóa qua hộp thoại xác nhận, thẻ không còn trên bảng của mọi Thành viên nhóm khi họ tải lại trang nhóm và không khôi phục được; bấm Hủy thì thẻ không đổi.<br>Điều kiện xử lý: Việc kiểm tra dữ liệu giống yêu cầu 5.1: tên không rỗng và tối đa 200 ký tự, hạn chót bắt buộc, hạn chót đã qua vẫn được lưu kèm cảnh báo quá hạn. Trưởng nhóm sửa và xóa được mọi thẻ của nhóm, kể cả thẻ của người tạo đã rời nhóm (US-07, Module TV1). Thành viên nhóm không phải người tạo thẻ và không phải Trưởng nhóm không thấy nút Sửa và Xóa; nếu gọi trực tiếp API thì bị từ chối (403 FORBIDDEN). Nếu thẻ đã bị người khác xóa, hệ thống báo thẻ không còn tồn tại (404 NOT_FOUND) và làm mới bảng.<br>Quy định áp dụng: BR-04, BR-07, BR-08. |

#### 3.2.2 Đặc tả yêu cầu phi chức năng

Mục này mô tả các yêu cầu về chất lượng mà StudySync phải đáp ứng, ngoài các chức năng đã nêu ở mục 3.2.1. Môi trường hoạt động và các ràng buộc về thiết kế, triển khai được trình bày ở mục 2. Các quy định nghiệp vụ (BR) được nhắc đến ở đây được liệt kê ở Bảng 2.1.

Các yêu cầu chia thành năm nhóm A đến E, mỗi nhóm một bảng (Bảng 3.7 đến Bảng 3.11). Cột User Story ghi nguyên văn các user story chịu yêu cầu đó; yêu cầu áp cho toàn hệ thống hoặc cho nhiều story thì ghi phạm vi thay vì chép từng story. Cột Details ghi phạm vi áp dụng, cách kiểm tra và quy định nghiệp vụ liên quan.

##### Nhóm A. Khả năng sử dụng

Bảng 3.7: Yêu cầu phi chức năng nhóm A, Khả năng sử dụng

| User Story | Requirement | Details |
|---|---|---|
| Áp dụng cho mọi user story. | **A1 Giao diện tiếng Việt.** Toàn bộ giao diện và thông báo hiển thị cho người dùng được viết bằng tiếng Việt. | Phạm vi áp dụng: nhãn, nút bấm, thông báo, thông báo lỗi và nội dung nhắc việc trên mọi màn hình (mục 2.3).<br>Cách kiểm tra: mọi nội dung hiển thị cho người dùng trên các màn hình ở mục 5 và mọi thông báo lỗi nêu ở mục 3.2.1 đều bằng tiếng Việt.<br>Quy định áp dụng: không có. |
| Áp dụng cho mọi user story. | **A2 Giao diện responsive.** Giao diện web dùng được trên trình duyệt của cả máy tính và điện thoại. | Phạm vi áp dụng: mọi màn hình; người dùng không phải cài ứng dụng riêng (mục 2.2).<br>Cách kiểm tra: mở các màn hình ở mục 5 trên trình duyệt máy tính và điện thoại; bố cục co giãn theo kích thước màn hình và mọi chức năng vẫn dùng được.<br>Quy định áp dụng: không có. |
| US-20. Là sinh viên, tôi muốn nhận các khung giờ bù không đè lịch cố định cho buổi đã lỡ, để học bù trong tuần.<br>US-23. Là trưởng nhóm, tôi muốn bấm "Tìm giờ họp", để thấy ngay các khung giờ nhiều thành viên cùng rảnh nhất (ưu tiên cả nhóm) mà không phải lập poll. | **A3 Thao tác nhanh.** Tìm giờ họp cho nhóm và xác nhận khung giờ bù làm được trong 1 đến 2 chạm. | Phạm vi áp dụng: tìm giờ họp (yêu cầu 4.1) và chọn khung giờ bù (yêu cầu 3.12).<br>Cách kiểm tra: với tìm giờ họp, đếm số chạm từ lúc người tổ chức họp đã chọn tuần ở trang giờ chung của nhóm đến khi danh sách khung giờ hiện ra; với khung giờ bù, đếm từ lúc hệ thống hiển thị các khung giờ bù đề xuất đến khi khung giờ được chọn áp dụng vào lịch.<br>Quy định áp dụng: không có. |
| Áp dụng cho mọi user story. | **A4 Ba trạng thái hiển thị.** Mỗi màn hình có hiển thị dữ liệu đều có cách hiển thị riêng khi chưa có dữ liệu, khi đang tải và khi gặp lỗi. | Phạm vi áp dụng: mọi màn hình có hiển thị dữ liệu.<br>Cách kiểm tra: với từng màn hình, thử ba trường hợp chưa có dữ liệu, đang tải và gặp lỗi; mỗi trường hợp có nội dung riêng, người dùng không gặp trang trắng.<br>Quy định áp dụng: không có. |
| Áp dụng cho mọi user story. | **A5 Giao diện thống nhất.** Các module dùng chung một bảng màu, cỡ chữ và kiểu nút bấm. | Phạm vi áp dụng: màn hình của cả năm module.<br>Cách kiểm tra: các màn hình ở mục 5 dùng bảng màu, cỡ chữ và kiểu nút trong bộ giao diện dùng chung ở mục 5.1.<br>Quy định áp dụng: không có. |

##### Nhóm B. Bảo mật và quyền riêng tư

Bảng 3.8: Yêu cầu phi chức năng nhóm B, Bảo mật và quyền riêng tư

| User Story | Requirement | Details |
|---|---|---|
| US-01. Là sinh viên, tôi muốn đăng ký tài khoản, để lưu lịch và tham gia nhóm.<br>US-02. Là sinh viên, tôi muốn đăng nhập và đăng xuất, để truy cập dữ liệu của mình an toàn. | **B1 Lưu mật khẩu đã băm.** Mật khẩu người dùng được lưu dưới dạng đã băm. | Phạm vi áp dụng: đăng ký tài khoản và đăng nhập.<br>Cách kiểm tra: mật khẩu trong CSDL ở dạng đã băm; hệ thống không lưu và không trả về mật khẩu ở dạng gốc.<br>Quy định áp dụng: không có. |
| US-05. Là sinh viên, tôi muốn tham gia nhóm bằng liên kết mời, để trở thành thành viên nhóm.<br>US-23. Là trưởng nhóm, tôi muốn bấm "Tìm giờ họp", để thấy ngay các khung giờ nhiều thành viên cùng rảnh nhất (ưu tiên cả nhóm) mà không phải lập poll.<br>US-24. Là trưởng nhóm, tôi muốn chọn một khung giờ rồi gửi lời mời, để cả nhóm xác nhận buổi họp. | **B2 Riêng tư lịch cá nhân.** Khi lịch của Thành viên nhóm được dùng cho nhóm, hệ thống chỉ cung cấp các khoảng thời gian bận hoặc rảnh. | Phạm vi áp dụng: mọi màn hình và API dành cho nhóm, với mọi Thành viên nhóm kể cả Trưởng nhóm.<br>Cách kiểm tra: phản hồi API dành cho nhóm chỉ có khoảng thời gian bận hoặc rảnh, không có tên, mô tả hay loại sự kiện; việc chặn thực hiện ở tầng API, không chỉ ẩn trên giao diện.<br>Quy định áp dụng: BR-02. |
| Áp dụng cho mọi user story. | **B3 Giữ kín thông tin bí mật.** Khóa API, chuỗi kết nối CSDL và các thông tin bí mật khác không nằm trong mã nguồn hay trong repo. | Phạm vi áp dụng: mã nguồn, repo và cấu hình của các môi trường.<br>Cách kiểm tra: repo không chứa khóa API hay chuỗi kết nối CSDL; hệ thống đọc các giá trị này từ biến môi trường, ở môi trường chạy thật thì từ phần cấu hình của Vercel, Render và Supabase.<br>Quy định áp dụng: không có. |
| Áp dụng cho mọi user story. | **B4 Phân quyền truy cập.** Người dùng chỉ truy cập được dữ liệu cá nhân của chính mình và dữ liệu của những nhóm mình đang là Thành viên nhóm. | Phạm vi áp dụng: mọi API và màn hình.<br>Cách kiểm tra: yêu cầu tới dữ liệu cá nhân của người khác, hoặc tới dữ liệu của nhóm mà người dùng không tham gia, bị từ chối ở tầng API (403 FORBIDDEN); giao diện không hiển thị chức năng mà người dùng không có quyền dùng.<br>Quy định áp dụng: không có. |

##### Nhóm C. Tính đúng đắn của dữ liệu thời gian

Bảng 3.9: Yêu cầu phi chức năng nhóm C, Tính đúng đắn của dữ liệu thời gian

| User Story | Requirement | Details |
|---|---|---|
| Áp dụng cho mọi user story có nhập hoặc hiển thị thời gian. | **C1 Một múi giờ.** Người dùng nhập và xem mọi mốc thời gian theo giờ Việt Nam. | Phạm vi áp dụng: mọi biểu mẫu nhập và màn hình có thời gian.<br>Cách kiểm tra: mọi mốc thời gian nhập và hiển thị theo giờ Việt Nam (UTC+7); hệ thống không có thiết lập múi giờ riêng cho từng người dùng.<br>Quy định áp dụng: BR-07. |
| Áp dụng cho các user story có lưu hoặc tính toán thời gian: US-08 đến US-15, US-17 đến US-29, US-33, US-34. | **C2 Lưu thời gian theo UTC.** Thời gian được lưu theo UTC và trao đổi qua API bằng chuỗi ISO 8601 có hậu tố Z. | Phạm vi áp dụng: CSDL, API và các phép tính xếp lịch, tìm giờ rảnh chung, thống kê.<br>Cách kiểm tra: thời gian trong CSDL lưu theo UTC và API trả chuỗi ISO 8601 có hậu tố Z; việc đổi sang giờ Việt Nam chỉ diễn ra ở lớp hiển thị và biểu mẫu nhập, nên kết quả xếp lịch, tìm giờ rảnh chung và thống kê không đổi khi máy chủ hoặc máy người dùng đặt múi giờ khác.<br>Quy định áp dụng: BR-07. |

##### Nhóm D. Giao tiếp giữa các thành phần

Bảng 3.10: Yêu cầu phi chức năng nhóm D, Giao tiếp giữa các thành phần

| User Story | Requirement | Details |
|---|---|---|
| Áp dụng cho mọi user story. | **D1 API kiểu REST.** Backend cung cấp API theo kiểu REST, dữ liệu trao đổi ở dạng JSON. | Phạm vi áp dụng: giao tiếp giữa frontend và backend (mục 2.2).<br>Cách kiểm tra: frontend chỉ lấy và gửi dữ liệu qua API kiểu REST của backend, dữ liệu trao đổi dạng JSON.<br>Quy định áp dụng: không có. |
| Áp dụng cho mọi user story. | **D2 Mã lỗi thống nhất.** Mọi API dùng chung một bộ mã lỗi và một dạng thông báo lỗi. | Phạm vi áp dụng: mọi API của năm module.<br>Cách kiểm tra: các lỗi trả về cùng một dạng và dùng chung bộ mã lỗi, ví dụ 403 FORBIDDEN, 413 FILE_TOO_LARGE và 422 FILE_INVALID; frontend xử lý lỗi của các module theo cùng một cách.<br>Quy định áp dụng: BR-05, BR-06 (mã 413 và 422). |

##### Nhóm E. Khả năng kiểm thử và bảo trì

Bảng 3.11: Yêu cầu phi chức năng nhóm E, Khả năng kiểm thử và bảo trì

| User Story | Requirement | Details |
|---|---|---|
| Áp dụng cho mọi user story; bộ test trường hợp biên áp dụng cho US-17 đến US-28. | **E1 Kiểm thử trường hợp biên.** Logic của từng module có unit test; Module TV3 và Module TV4 có thêm bộ test cho các trường hợp biên. | Phạm vi áp dụng: logic của cả năm module; bộ test trường hợp biên dành cho Module TV3 và Module TV4.<br>Cách kiểm tra: bộ test có các trường hợp lịch trống, lịch kín, hai khoảng thời gian chạm nhau đúng giờ biên, và các Thành viên nhóm không có giờ rảnh chung.<br>Quy định áp dụng: BR-01 (khoảng nối tiếp không tính là trùng). |
| Áp dụng cho mọi user story. | **E2 Thay đổi CSDL qua migration.** Lược đồ CSDL chỉ được thay đổi qua migration lưu trong repo. | Phạm vi áp dụng: lược đồ CSDL ở mọi môi trường.<br>Cách kiểm tra: mỗi thay đổi lược đồ có một migration tương ứng trong repo; không sửa tay lược đồ trực tiếp trên môi trường chạy thật.<br>Quy định áp dụng: không có. |

## 4. Đặc tả yêu cầu

### 4.1 Sơ đồ Use Case

Sơ đồ use case của toàn hệ thống StudySync gồm 28 use case của 5 nhóm chức năng (Module TV1 đến Module TV5) và 4 tác nhân.

![Sơ đồ Use Case](usecase_diagram/UC_diagram.png)

Hình 4.1: Sơ đồ Use Case của hệ thống StudySync

#### Tác nhân

Bảng 4.1: Danh sách tác nhân

| Tác nhân | Loại | Mô tả |
|---|---|---|
| Sinh viên | Người dùng | Người dùng cá nhân có tài khoản, quản lý lịch học của mình. Mọi người dùng đều mang vai trò này. |
| Thành viên nhóm | Người dùng | Sinh viên đã tham gia một nhóm đồ án. Có toàn bộ quyền của Sinh viên. Khi được Trưởng nhóm ủy quyền (U036) thì tìm giờ họp và gửi lời mời được. |
| Trưởng nhóm | Người dùng | Thành viên nhóm đã tạo nhóm. Có toàn bộ quyền của Thành viên nhóm. |
| Bộ hẹn giờ | Thời gian | Đại diện cho thời điểm tới mốc nhắc việc (24 giờ và 1 giờ trước hạn chót). Bộ hẹn giờ khởi động U035; Sinh viên là người nhận nhắc việc. Đây không phải người dùng. |

#### Quan hệ trong sơ đồ

- Quan hệ tổng quát hóa (mũi tên rỗng): Trưởng nhóm là một Thành viên nhóm, Thành viên nhóm là một Sinh viên. Theo đó, Thành viên nhóm kế thừa toàn bộ use case của Sinh viên, và Trưởng nhóm kế thừa toàn bộ use case của Thành viên nhóm.
- Quan hệ liên kết (đường thẳng): nối tác nhân với use case theo cột "Tác nhân" của bảng đặc tả ở mục 4.2. Mỗi tác nhân được ghi trong bảng đặc tả đều có đường nối.
- Quan hệ mở rộng (mũi tên nét đứt có nhãn «extend», hướng từ use case mở rộng tới use case gốc):
  - U001 Đăng ký tài khoản và U002 Đăng nhập và đăng xuất mở rộng U005 Tham gia nhóm bằng liên kết mời, tại bước 3 của U005, khi người mở liên kết chưa đăng nhập (U002) hoặc chưa có tài khoản (U001).
  - U032 Gửi lời mời họp mở rộng U031 Tìm giờ họp chung của nhóm, sau bước 7 của U031, khi người tổ chức họp chọn một khung giờ để gửi lời mời.
- Sơ đồ không sử dụng quan hệ bao gồm («include») do không có use case nào bắt buộc phải thực thi một use case độc lập khác trong mọi trường hợp. Các chuỗi thao tác liên tiếp (như U021 rồi U022, hoặc U032 rồi U034) thể hiện trình tự nghiệp vụ trong kịch bản người dùng, không cấu thành quan hệ bao gồm trong mô hình use case.
- Dải mã use case chưa dùng (U008 đến U010, U016 đến U020, U025 đến U030, U037 đến U040, U047 đến U050) được để trống và không có trong sơ đồ.

### 4.2 Đặc tả Use Case

#### Nhóm 1. Tài khoản và nhóm (Module TV1): U001 đến U010

##### 4.2.1 Đặc tả Use Case U001

| ***Use case ID*** | **U001** |
|---|---|
| *Tên Use Case* | Đăng ký tài khoản |
| *Tóm tắt* | Cho phép Sinh viên chưa có tài khoản tạo tài khoản StudySync bằng họ tên, email và mật khẩu để lưu lịch và tham gia nhóm. Yêu cầu liên quan: 1.1, 1.2 (US-01). |
| *Tác nhân* | Sinh viên |
| *Điều kiện tiên quyết* | Sinh viên đã mở trang StudySync trên trình duyệt và chưa đăng nhập. |
| *Kết quả* | Tài khoản mới được lưu với mật khẩu ở dạng băm. Sinh viên ở trạng thái đã đăng nhập và đang ở màn hình lịch tuần, hoặc ở màn hình xác nhận tham gia nhóm nếu đến từ liên kết mời. |
| *Kịch bản chính* | 1. Sinh viên chọn "Đăng ký".<br>2. Hệ thống hiển thị biểu mẫu gồm họ tên, email, mật khẩu và nhập lại mật khẩu.<br>3. Sinh viên điền thông tin và bấm "Đăng ký".<br>4. Hệ thống kiểm tra họ tên, định dạng email, email chưa được dùng, mật khẩu và ô nhập lại mật khẩu.<br>5. Hệ thống băm mật khẩu và lưu tài khoản mới.<br>6. Hệ thống tạo phiên đăng nhập và chuyển Sinh viên đến màn hình lịch tuần. Use case kết thúc. |
| *Kịch bản phụ* | 4a. Nếu họ tên rỗng, chỉ gồm khoảng trắng hoặc quá 100 ký tự (BR-08) thì hệ thống báo "Họ tên không được để trống và tối đa 100 ký tự" tại ô họ tên, không tạo tài khoản, quay lại bước 3.<br>4b. Nếu email sai định dạng thì hệ thống báo "Địa chỉ email không đúng định dạng", quay lại bước 3.<br>4c. Nếu email đã được sử dụng thì hệ thống báo "Email này đã được sử dụng. Vui lòng đăng nhập hoặc sử dụng email khác.", giữ nguyên họ tên và email đã nhập, quay lại bước 3.<br>4d. Nếu mật khẩu dưới 8 ký tự hoặc thiếu chữ cái hay chữ số thì hệ thống báo lỗi tại ô mật khẩu, quay lại bước 3.<br>4e. Nếu ô nhập lại không khớp mật khẩu thì hệ thống báo "Mật khẩu xác nhận không khớp", quay lại bước 3.<br>6a. Nếu Sinh viên vào trang đăng ký từ một liên kết mời thì ở bước 6, hệ thống chuyển Sinh viên về màn hình xác nhận tham gia nhóm (xem U005). |
| *Ràng buộc phi chức năng* | Mật khẩu chỉ lưu ở dạng băm, không lưu nguyên văn. Họ tên được chuẩn hóa NFC trước khi lưu và đếm độ dài theo code point (BR-08). Phiên bản đầu không gửi email kích hoạt. |

##### 4.2.2 Đặc tả Use Case U002

| ***Use case ID*** | **U002** |
|---|---|
| *Tên Use Case* | Đăng nhập và đăng xuất |
| *Tóm tắt* | Cho phép Sinh viên đã có tài khoản đăng nhập để truy cập dữ liệu của mình và đăng xuất để kết thúc phiên làm việc. Yêu cầu liên quan: 1.3, 1.4 (US-02). |
| *Tác nhân* | Sinh viên |
| *Điều kiện tiên quyết* | Sinh viên đã có tài khoản StudySync. Riêng thao tác đăng xuất yêu cầu Sinh viên đang ở trạng thái đã đăng nhập. |
| *Kết quả* | Sinh viên đăng nhập thành công với phiên có hiệu lực 7 ngày và vào màn hình lịch tuần, hoặc phiên bị kết thúc và Sinh viên về trang Đăng nhập. |
| *Kịch bản chính* | 1. Sinh viên mở trang Đăng nhập.<br>2. Hệ thống hiển thị biểu mẫu gồm email và mật khẩu.<br>3. Sinh viên nhập email, mật khẩu và bấm "Đăng nhập".<br>4. Hệ thống tìm tài khoản theo email và so khớp mật khẩu với bản băm đã lưu.<br>5. Hệ thống tạo phiên đăng nhập và chuyển Sinh viên đến màn hình lịch tuần.<br>6. Khi muốn kết thúc phiên, Sinh viên mở menu tài khoản và chọn "Đăng xuất".<br>7. Hệ thống kết thúc phiên hiện tại và chuyển Sinh viên về trang Đăng nhập. Use case kết thúc. |
| *Kịch bản phụ* | 4a. Nếu email không tồn tại hoặc mật khẩu sai thì hệ thống báo "Email hoặc mật khẩu không chính xác", không nêu trường nào sai, giữ lại email đã nhập, quay lại bước 3.<br>4b. Nếu mất kết nối tới máy chủ thì hệ thống báo chưa thể kết nối và đề nghị Sinh viên thử lại sau.<br>5a. Nếu Sinh viên đăng nhập từ một liên kết mời thì ở bước 5, hệ thống đưa Sinh viên về màn hình xác nhận tham gia nhóm (xem U005).<br>5b. Nếu phiên đã quá 7 ngày thì ở lần truy cập kế tiếp, hệ thống yêu cầu Sinh viên đăng nhập lại từ bước 1. |
| *Ràng buộc phi chức năng* | Mật khẩu được so khớp với bản băm, không bao giờ lưu hay so sánh ở dạng nguyên văn. Thông báo lỗi đăng nhập không cho biết email hay mật khẩu sai. Phiên đăng nhập có hiệu lực 7 ngày. |

##### 4.2.3 Đặc tả Use Case U003

| ***Use case ID*** | **U003** |
|---|---|
| *Tên Use Case* | Tạo nhóm |
| *Tóm tắt* | Cho phép Sinh viên đã đăng nhập tạo một nhóm cho đồ án và trở thành Trưởng nhóm của nhóm đó. Yêu cầu liên quan: 1.5 (US-03). |
| *Tác nhân* | Sinh viên |
| *Điều kiện tiên quyết* | Sinh viên đã đăng nhập vào StudySync. |
| *Kết quả* | Nhóm mới được lưu. Sinh viên tạo nhóm là Thành viên nhóm và là Trưởng nhóm của nhóm đó, đồng thời đang ở màn hình tổng quan của nhóm. |
| *Kịch bản chính* | 1. Sinh viên vào mục "Quản lý nhóm" và chọn "Tạo nhóm".<br>2. Hệ thống hiển thị hộp thoại nhập tên nhóm.<br>3. Sinh viên nhập tên nhóm và bấm "Xác nhận".<br>4. Hệ thống chuẩn hóa tên theo NFC, cắt khoảng trắng hai đầu và kiểm tra độ dài theo BR-08.<br>5. Hệ thống lưu nhóm mới và thêm Sinh viên vào danh sách Thành viên nhóm với vai trò Trưởng nhóm.<br>6. Hệ thống đóng hộp thoại, báo "Tạo nhóm thành công" và chuyển Sinh viên đến màn hình tổng quan của nhóm. Use case kết thúc. |
| *Kịch bản phụ* | 3a. Nếu Sinh viên bấm "Hủy" thì hệ thống đóng hộp thoại, không tạo nhóm, use case kết thúc.<br>4a. Nếu tên nhóm rỗng, chỉ gồm khoảng trắng hoặc quá 100 ký tự (BR-08) thì hệ thống báo "Tên nhóm không được để trống và tối đa 100 ký tự" tại ô tên nhóm, không tạo nhóm, giữ nguyên hộp thoại, quay lại bước 3. |
| *Ràng buộc phi chức năng* | Độ dài tên nhóm đếm theo code point và tên được lưu ở dạng NFC (BR-08). Việc lưu nhóm và gán vai trò Trưởng nhóm được thực hiện cùng nhau, không để tồn tại nhóm chưa có Trưởng nhóm. |

##### 4.2.4 Đặc tả Use Case U004

| ***Use case ID*** | **U004** |
|---|---|
| *Tên Use Case* | Tạo liên kết mời |
| *Tóm tắt* | Cho phép Trưởng nhóm lấy liên kết mời của nhóm để người khác tham gia mà không cần thêm thủ công, và tạo lại liên kết khi cần thay liên kết cũ. Yêu cầu liên quan: 1.6 (US-04). |
| *Tác nhân* | Trưởng nhóm |
| *Điều kiện tiên quyết* | Trưởng nhóm đã đăng nhập và đang ở màn hình của nhóm do mình làm Trưởng nhóm. |
| *Kết quả* | Liên kết mời còn hiệu lực 7 ngày được hiển thị và đã sao chép vào bộ nhớ tạm của Trưởng nhóm. |
| *Kịch bản chính* | 1. Trưởng nhóm vào mục "Thành viên" của nhóm và chọn "Lấy liên kết mời".<br>2. Hệ thống kiểm tra nhóm đã có liên kết mời còn hạn hay chưa.<br>3. Hệ thống tạo một mã ngẫu nhiên có thời hạn 7 ngày và dựng liên kết đầy đủ.<br>4. Hệ thống hiển thị liên kết, sao chép vào bộ nhớ tạm và báo "Đã sao chép liên kết mời". Use case kết thúc. |
| *Kịch bản phụ* | 1a. Nếu người dùng là Thành viên nhóm thường thì nút "Lấy liên kết mời" và "Tạo lại liên kết mời" không hiển thị, và yêu cầu gửi trực tiếp tới máy chủ cũng bị từ chối.<br>1b. Nếu Trưởng nhóm chọn "Tạo lại liên kết mời" thì hệ thống vô hiệu hóa liên kết cũ ngay, tạo mã ngẫu nhiên mới có thời hạn 7 ngày, hiển thị và sao chép liên kết mới vào bộ nhớ tạm, báo "Đã tạo liên kết mời mới", use case kết thúc. Người mở liên kết cũ nhận thông báo như liên kết hết hạn (xem U005).<br>3a. Nếu nhóm đã có liên kết còn hạn thì hệ thống dùng lại liên kết đó, bỏ qua việc tạo mã mới, tiếp tục bước 4.<br>3b. Nếu liên kết cũ đã hết hạn thì hệ thống xử lý như trường hợp chưa có liên kết, tạo mã mới ở bước 3.<br>4a. Nếu trình duyệt không cho sao chép tự động thì hệ thống vẫn hiển thị liên kết để Trưởng nhóm tự sao chép. |
| *Ràng buộc phi chức năng* | Mã trong liên kết được sinh ngẫu nhiên, đủ khó đoán. Quyền lấy và tạo lại liên kết được kiểm tra ở máy chủ, không chỉ dựa vào việc ẩn nút trên giao diện. Mỗi nhóm chỉ có một liên kết mời còn hiệu lực tại một thời điểm. |

##### 4.2.5 Đặc tả Use Case U005

| ***Use case ID*** | **U005** |
|---|---|
| *Tên Use Case* | Tham gia nhóm bằng liên kết mời |
| *Tóm tắt* | Cho phép Sinh viên mở liên kết mời để trở thành Thành viên nhóm của một nhóm. Yêu cầu liên quan: 1.7, 1.8 (US-05). |
| *Tác nhân* | Sinh viên |
| *Điều kiện tiên quyết* | Sinh viên có liên kết mời của một nhóm. |
| *Kết quả* | Sinh viên trở thành Thành viên nhóm và vào không gian làm việc của nhóm. Nhóm chỉ thấy khoảng thời gian bận hoặc rảnh của Sinh viên, không thấy tên sự kiện (BR-02). |
| *Kịch bản chính* | 1. Sinh viên mở liên kết mời trên trình duyệt.<br>2. Hệ thống kiểm tra mã trong liên kết tồn tại và còn hạn.<br>3. Hệ thống kiểm tra Sinh viên đã đăng nhập.<br>4. Hệ thống hiển thị màn hình lời mời gồm tên nhóm và nút "Tham gia nhóm".<br>5. Sinh viên bấm "Tham gia nhóm".<br>6. Hệ thống thêm Sinh viên vào danh sách thành viên với vai trò Thành viên nhóm.<br>7. Hệ thống hiển thị thông báo chào mừng và chuyển Sinh viên vào không gian làm việc của nhóm. Use case kết thúc. |
| *Kịch bản phụ* | 2a. Nếu mã không tồn tại, đã hết hạn hoặc đã bị thu hồi (do Trưởng nhóm tạo lại liên kết, xem U004) thì hệ thống báo "Liên kết mời không hợp lệ hoặc đã hết hạn" kèm nút quay về trang chủ, use case kết thúc.<br>3a. Nếu Sinh viên chưa đăng nhập thì hệ thống ghi nhớ đường dẫn lời mời và chuyển sang trang Đăng nhập hoặc Đăng ký (U002, U001 mở rộng use case này, xem mục 4.1); sau khi thành công, hệ thống đưa Sinh viên về bước 4.<br>3b. Nếu Sinh viên đã là Thành viên nhóm của nhóm thì hệ thống báo "Bạn đã là thành viên của nhóm này" và chuyển thẳng vào nhóm, không thêm bản ghi mới, use case kết thúc. |
| *Ràng buộc phi chức năng* | Theo BR-02, màn hình và API của nhóm chỉ trả khoảng thời gian bận hoặc rảnh của Thành viên nhóm mới, không trả tên, mô tả hay loại sự kiện, kể cả với Trưởng nhóm. Một Sinh viên chỉ có một bản ghi Thành viên nhóm trong mỗi nhóm, dù mở liên kết nhiều lần. |

##### 4.2.6 Đặc tả Use Case U006

| ***Use case ID*** | **U006** |
|---|---|
| *Tên Use Case* | Cập nhật hồ sơ cá nhân |
| *Tóm tắt* | Cho phép Sinh viên sửa tên hiển thị để thông tin hiển thị trong nhóm luôn đúng. Yêu cầu liên quan: 1.9 (US-06). |
| *Tác nhân* | Sinh viên |
| *Điều kiện tiên quyết* | Sinh viên đã đăng nhập vào StudySync. |
| *Kết quả* | Tên hiển thị mới được lưu và xuất hiện trên thanh điều hướng cũng như trong danh sách Thành viên nhóm của các nhóm Sinh viên đang tham gia. |
| *Kịch bản chính* | 1. Sinh viên mở trang "Hồ sơ cá nhân".<br>2. Hệ thống hiển thị thông tin hiện tại, gồm tên hiển thị.<br>3. Sinh viên sửa tên hiển thị và bấm "Lưu thay đổi".<br>4. Hệ thống chuẩn hóa tên theo NFC, cắt khoảng trắng hai đầu và kiểm tra độ dài theo BR-08.<br>5. Hệ thống lưu tên mới.<br>6. Hệ thống báo cập nhật thành công và đổi tên hiển thị trên thanh điều hướng cùng các danh sách Thành viên nhóm. Use case kết thúc. |
| *Kịch bản phụ* | 3a. Nếu Sinh viên rời trang mà không bấm "Lưu thay đổi" thì hệ thống giữ nguyên thông tin cũ, use case kết thúc.<br>4a. Nếu tên hiển thị rỗng, chỉ gồm khoảng trắng hoặc quá 100 ký tự (BR-08) thì hệ thống báo "Tên hiển thị không được để trống và tối đa 100 ký tự", giữ nguyên thông tin cũ, quay lại bước 3. |
| *Ràng buộc phi chức năng* | Độ dài tên hiển thị đếm theo code point và tên được lưu ở dạng NFC (BR-08). |

##### 4.2.7 Đặc tả Use Case U007

| ***Use case ID*** | **U007** |
|---|---|
| *Tên Use Case* | Rời nhóm |
| *Tóm tắt* | Cho phép Thành viên nhóm rời khỏi một nhóm để lịch cá nhân không còn bị tính vào lịch của nhóm đó. Yêu cầu liên quan: 1.10, 1.11 (US-07). |
| *Tác nhân* | Thành viên nhóm (chính), Trưởng nhóm |
| *Điều kiện tiên quyết* | Sinh viên đã đăng nhập và đang là Thành viên nhóm của nhóm muốn rời. |
| *Kết quả* | Sinh viên không còn là Thành viên nhóm của nhóm, và lịch cá nhân của Sinh viên không còn được tính vào giờ rảnh chung của nhóm đó. |
| *Kịch bản chính* | 1. Thành viên nhóm vào cài đặt nhóm và chọn "Rời nhóm".<br>2. Hệ thống hiển thị hộp thoại xác nhận.<br>3. Thành viên nhóm bấm "Xác nhận".<br>4. Hệ thống xóa tư cách Thành viên nhóm và loại lịch cá nhân của Sinh viên khỏi phần tính giờ rảnh chung của nhóm.<br>5. Hệ thống báo đã rời nhóm và chuyển Sinh viên về danh sách nhóm. Use case kết thúc. |
| *Kịch bản phụ* | 2a. Nếu người rời là Trưởng nhóm và nhóm còn Thành viên nhóm khác thì hộp thoại yêu cầu chọn một Thành viên nhóm kế nhiệm từ danh sách; hệ thống không cho xác nhận khi chưa chọn; sau khi chọn và xác nhận, hệ thống chuyển vai trò Trưởng nhóm cho người đó rồi tiếp tục bước 4.<br>2b. Nếu người rời là Thành viên nhóm duy nhất còn lại thì hộp thoại cảnh báo rằng rời nhóm sẽ xóa nhóm; sau khi xác nhận, hệ thống xóa nhóm và các dữ liệu chỉ thuộc về nhóm (liên kết mời, thẻ Kanban, lời mời họp; lịch và việc cá nhân giữ nguyên) rồi tiếp tục bước 5.<br>3a. Nếu Thành viên nhóm bấm "Hủy" thì hệ thống đóng hộp thoại, giữ nguyên trạng thái, use case kết thúc. |
| *Ràng buộc phi chức năng* | Việc chuyển vai trò Trưởng nhóm và việc xóa tư cách Thành viên nhóm được thực hiện cùng nhau, không để nhóm còn Thành viên nhóm mà không có Trưởng nhóm. |

#### Nhóm 2. Lịch cá nhân và nhập lịch (Module TV2): U011 đến U020

##### 4.2.8 Đặc tả Use Case U011

| ***Use case ID*** | **U011** |
|---|---|
| *Tên Use Case* | Nhập và quản lý sự kiện cố định thủ công |
| *Tóm tắt* | Cho phép Sinh viên tự nhập các sự kiện cố định (lịch học, lịch thi, ca làm thêm, việc cá nhân có giờ cố định) vào lịch cá nhân để xác định khoảng thời gian bận; Sinh viên có thể chỉnh sửa thông tin hoặc xóa sự kiện khi có thay đổi. Yêu cầu liên quan: 2.1, 2.2, 2.9, 2.10 (US-08, US-12, US-13). |
| *Tác nhân* | Sinh viên |
| *Điều kiện tiên quyết* | Sinh viên đã đăng nhập thành công vào StudySync và đang ở màn hình lịch cá nhân. |
| *Kết quả* | Sự kiện cố định được tạo mới, cập nhật hoặc xóa khỏi CSDL theo chuẩn thời gian UTC (BR-07); lưới lịch tuần hiển thị chính xác các khối sự kiện theo giờ Việt Nam (UTC+7). |
| *Kịch bản chính* | 1. Sinh viên bấm nút "Thêm sự kiện" trên giao diện lịch cá nhân.<br>2. Hệ thống hiển thị biểu mẫu nhập sự kiện cố định gồm các trường: Tiêu đề, Thời gian bắt đầu, Thời gian kết thúc, Địa điểm/phòng học và Ghi chú.<br>3. Sinh viên nhập tiêu đề sự kiện, chọn ngày và giờ bắt đầu, ngày và giờ kết thúc, nhập địa điểm và ghi chú (nếu có).<br>4. Sinh viên bấm "Lưu".<br>5. Hệ thống kiểm tra hợp lệ dữ liệu: Tiêu đề không rỗng và không quá 200 ký tự (BR-08); thời gian bắt đầu và kết thúc không được để trống; thời gian kết thúc phải sau thời gian bắt đầu.<br>6. Hệ thống chuyển đổi mốc thời gian sang chuẩn UTC và lưu sự kiện cố định vào CSDL theo BR-07.<br>7. Hệ thống cập nhật hiển thị sự kiện trên lưới lịch tuần với khối màu xanh dương đậm theo giờ Việt Nam và thông báo "Thêm sự kiện cố định thành công". Use case kết thúc. |
| *Kịch bản phụ* | 1a. Nếu Sinh viên bấm vào một sự kiện có sẵn trên lịch tuần và chọn "Chỉnh sửa" (US-13, yêu cầu 2.10) thì hệ thống mở biểu mẫu chứa thông tin hiện tại; khi Sinh viên sửa các trường thông tin và bấm nút "Cập nhật", hệ thống áp dụng các kiểm tra ở bước 5, cập nhật CSDL, làm mới giao diện lịch tuần và thông báo "Đã cập nhật sự kiện thành công".<br>1b. Nếu Sinh viên mở chi tiết sự kiện và bấm nút "Xóa" (US-12, yêu cầu 2.9) thì hệ thống hiển thị hộp thoại xác nhận "Bạn có chắc chắn muốn xóa mục này?"; khi Sinh viên bấm "Đồng ý", hệ thống xóa sự kiện khỏi CSDL, giải phóng khoảng thời gian bận trên lịch tuần và thông báo "Đã xóa sự kiện thành công".<br>5a. Nếu Sinh viên để trống tiêu đề thì hệ thống từ chối lưu, viền đỏ trường tiêu đề và thông báo "Vui lòng nhập tên sự kiện"; nếu tiêu đề chỉ chứa khoảng trắng thì hệ thống thông báo "Vui lòng nhập tên sự kiện hợp lệ", quay lại bước 3.<br>5b. Nếu tiêu đề sự kiện vượt quá 200 code point Unicode sau khi chuẩn hóa NFC (BR-08) thì hệ thống từ chối lưu và thông báo "Tên sự kiện không được vượt quá 200 ký tự", quay lại bước 3.<br>5c. Nếu Sinh viên để trống thời gian bắt đầu thì hệ thống từ chối lưu, viền đỏ trường thời gian bắt đầu và thông báo "Vui lòng chọn thời gian bắt đầu", quay lại bước 3.<br>5d. Nếu Sinh viên để trống thời gian kết thúc thì hệ thống từ chối lưu, viền đỏ trường thời gian kết thúc và thông báo "Vui lòng chọn thời gian kết thúc", quay lại bước 3.<br>5e. Nếu thời gian kết thúc sớm hơn hoặc trùng với thời gian bắt đầu thì hệ thống từ chối lưu và thông báo "Thời gian kết thúc phải sau thời gian bắt đầu", quay lại bước 3.<br>5f. Nếu thời gian sự kiện mới giao nhau thực sự với một sự kiện cố định đã có sẵn (BR-01) thì hệ thống vẫn lưu sự kiện vào CSDL, hiển thị thông báo "Sự kiện bị trùng thời gian với sự kiện khác" và gắn biểu tượng cảnh báo trùng lịch trên khối sự kiện tại lịch tuần, tiếp tục bước 7.<br>4a. Nếu Sinh viên bấm nút "Hủy" thì hệ thống đóng biểu mẫu, không lưu dữ liệu và giữ nguyên trạng thái lịch, use case kết thúc. |
| *Ràng buộc phi chức năng* | BR-01 (cho phép trùng lịch cố định kèm cảnh báo; giờ nối tiếp không trùng). BR-07 (nhập và hiển thị theo giờ Việt Nam UTC+7, lưu trữ CSDL theo UTC dạng `timestamptz`). BR-08 (tên sự kiện tối đa 200 code point Unicode sau khi chuẩn hóa NFC). Thao tác lưu không tạo bản ghi trùng lặp khi người dùng bấm liên tiếp nhiều lần. |

##### 4.2.9 Đặc tả Use Case U012

| ***Use case ID*** | **U012** |
|---|---|
| *Tên Use Case* | Quản lý việc cần làm cá nhân |
| *Tóm tắt* | Cho phép Sinh viên thêm việc cần làm kèm hạn chót bắt buộc, độ ưu tiên, độ khó và thời lượng ước tính để làm dữ liệu đầu vào cho thuật toán xếp lịch tự động; Sinh viên có thể sửa, xóa hoặc đánh dấu hoàn thành việc cần làm. Yêu cầu liên quan: 2.3, 2.4, 2.9, 2.10, 2.11 (US-09, US-12, US-13, US-14). |
| *Tác nhân* | Sinh viên |
| *Điều kiện tiên quyết* | Sinh viên đã đăng nhập thành công vào StudySync. |
| *Kết quả* | Việc cần làm được lưu trữ vào CSDL với đầy đủ thuộc tính; hiển thị tại danh sách việc cần làm chưa hoàn thành của tuần theo giờ Việt Nam; cung cấp dữ liệu cho Module TV3 và thông báo nhắc việc ở Module TV4. |
| *Kịch bản chính* | 1. Sinh viên mở bảng việc cần làm và bấm nút "Thêm việc cần làm".<br>2. Hệ thống hiển thị biểu mẫu thêm việc gồm: Tên việc, Hạn chót (ngày và giờ), Độ ưu tiên (Thấp, Trung bình, Cao), Độ khó (Dễ, Trung bình, Khó) và Thời lượng ước tính (giờ).<br>3. Sinh viên nhập tên việc, chọn hạn chót, chọn độ ưu tiên, độ khó và thời lượng ước tính.<br>4. Sinh viên bấm "Thêm".<br>5. Hệ thống kiểm tra hợp lệ dữ liệu: Tên việc không rỗng và không quá 200 ký tự (BR-08); hạn chót là bắt buộc (BR-04).<br>6. Nếu trường thời lượng ước tính bị bỏ trống, hệ thống tự động gán giá trị mặc định là 1 giờ theo BR-04.<br>7. Hệ thống lưu việc cần làm vào CSDL theo chuẩn UTC và hiển thị lên danh sách việc cần làm của tuần theo giờ Việt Nam kèm thông báo "Thêm việc cần làm thành công". Use case kết thúc. |
| *Kịch bản phụ* | 1a. Nếu Sinh viên bấm vào ô chọn cạnh việc cần làm (US-14, yêu cầu 2.11) thì hệ thống hiển thị thông báo "Đã hoàn thành việc cần làm", chuyển việc xuống nhóm đã hoàn thành, hiển thị gạch ngang tên việc, loại bỏ khỏi hàng đợi xếp lịch của Module TV3 và hủy các mốc nhắc việc sắp tới của Module TV4.<br>1b. Nếu Sinh viên bấm lại vào ô chọn của việc đã hoàn thành (US-14, yêu cầu 2.11) thì hệ thống khôi phục trạng thái chưa hoàn thành và chuyển việc trở lại nhóm việc cần làm; nếu hạn chót chưa qua thì kích hoạt lại các mốc nhắc việc bên Module TV4 và đưa vào xếp lịch; nếu việc đã quá hạn chót thì hiển thị nhãn "Việc cần làm đã quá hạn chót" trên danh sách việc và không đưa vào thuật toán xếp lịch tự động.<br>1c. Nếu Sinh viên chọn "Chỉnh sửa" trên một việc cần làm (US-13, yêu cầu 2.10) thì hệ thống mở biểu mẫu; khi Sinh viên cập nhật thông tin và bấm nút "Cập nhật", hệ thống thông báo "Đã cập nhật việc cần làm thành công"; nếu xóa trống thời lượng ước tính thì hệ thống tự động gán lại 1 giờ; nếu sửa hạn chót thì hệ thống cập nhật lại mốc nhắc việc bên Module TV4.<br>1d. Nếu Sinh viên chọn "Xóa" trong chi tiết hoặc bấm trực tiếp vào biểu tượng xóa (thùng rác) cạnh việc trong danh sách (US-12, yêu cầu 2.9) thì hệ thống hiển thị hộp thoại xác nhận "Bạn có chắc chắn muốn xóa mục này?"; khi Sinh viên bấm "Đồng ý", hệ thống xóa việc khỏi CSDL, hủy nhắc việc bên Module TV4 và cập nhật danh sách việc với thông báo "Đã xóa việc cần làm thành công".<br>5a. Nếu Sinh viên không chọn hạn chót thì hệ thống từ chối lưu, viền đỏ trường hạn chót và thông báo "Việc cần làm phải có hạn chót" theo BR-04, quay lại bước 3.<br>5b. Nếu tên việc để trống (báo "Vui lòng nhập tên việc cần làm") hoặc chỉ chứa khoảng trắng (báo "Vui lòng nhập tên việc cần làm hợp lệ") thì hệ thống từ chối lưu, quay lại bước 3.<br>5c. Nếu tên việc vượt quá 200 code point Unicode sau khi chuẩn hóa NFC (BR-08) thì hệ thống từ chối lưu và thông báo "Tên việc cần làm không được vượt quá 200 ký tự", quay lại bước 3.<br>5d. Nếu hạn chót đã qua so với thời điểm hiện tại (BR-04) thì hệ thống vẫn lưu việc vào CSDL, hiển thị nhãn cảnh báo "Việc cần làm đã quá hạn chót" trên danh sách việc và không đưa việc này vào thuật toán xếp lịch tự động, tiếp tục bước 7.<br>4a. Nếu Sinh viên bấm "Hủy" thì biểu mẫu đóng lại, không lưu dữ liệu, use case kết thúc. |
| *Ràng buộc phi chức năng* | BR-04 (bắt buộc có hạn chót; quá hạn vẫn cho lưu kèm cảnh báo; thời lượng mặc định 1 giờ khi bỏ trống, chỉ áp dụng cho việc cần làm đưa vào xếp lịch). BR-07 (lưu UTC, hiển thị UTC+7). BR-08 (tên việc tối đa 200 code point Unicode sau khi chuẩn hóa NFC). |

##### 4.2.10 Đặc tả Use Case U013

| ***Use case ID*** | **U013** |
|---|---|
| *Tên Use Case* | Xem lịch tuần tổng hợp |
| *Tóm tắt* | Cho phép Sinh viên theo dõi tổng quan toàn bộ lịch trình học tập, sinh hoạt và việc cần làm trong một tuần trên một màn hình; Sinh viên có thể chuyển đổi giữa các tuần và xem thông tin chi tiết từng mục lịch. Yêu cầu liên quan: 2.5, 2.6 (US-10). |
| *Tác nhân* | Sinh viên |
| *Điều kiện tiên quyết* | Sinh viên đã đăng nhập thành công vào StudySync. |
| *Kết quả* | Giao diện hiển thị toàn bộ sự kiện cố định, khung giờ học đề xuất đã xác nhận và danh sách việc cần làm trong tuần được chọn theo giờ Việt Nam (UTC+7). |
| *Kịch bản chính* | 1. Sinh viên truy cập vào mục "Lịch cá nhân".<br>2. Hệ thống xác định phạm vi tuần hiện tại (từ Thứ Hai 00:00 đến Chủ Nhật 23:59 theo giờ Việt Nam theo BR-07).<br>3. Hệ thống truy vấn CSDL để lấy: các sự kiện cố định trong tuần, các khung giờ học đề xuất do Module TV3 xếp đã được Sinh viên xác nhận, và các việc cần làm có hạn chót trong tuần.<br>4. Hệ thống hiển thị giao diện lưới lịch gồm 7 cột tương ứng với 7 ngày trong tuần.<br>5. Hệ thống phân biệt các loại mục lịch: khối màu xanh dương đậm cho sự kiện cố định, khối màu xanh lá cho khung giờ học đề xuất từ Module TV3 kèm các nhãn trạng thái ("Đã xếp", "Đã học", "Bỏ lỡ", "Cần xếp lại"), và danh sách việc cần làm chưa hoàn thành ở thanh bên cạnh (việc đã hoàn thành hiển thị định dạng chữ gạch ngang).<br>6. Sinh viên theo dõi lịch trình tổng hợp trong tuần. Use case kết thúc. |
| *Kịch bản phụ* | 3a. Nếu tuần hiện tại chưa có sự kiện hay việc cần làm nào thì hệ thống hiển thị lưới lịch trống kèm thông báo gợi ý "Tuần này chưa có lịch trình. Thêm thủ công hoặc nạp từ tệp.", tiếp tục bước 6.<br>6a. Nếu Sinh viên bấm nút "Tuần sau" để xem tuần tiếp theo, hoặc "Tuần trước" để xem tuần trước đó, hoặc "Hôm nay" để quay lại tuần hiện tại thì hệ thống tải và hiển thị dữ liệu tương ứng của tuần được chọn theo các bước từ 2 đến 5.<br>6b. Nếu Sinh viên bấm vào một khối sự kiện cố định hoặc khung giờ học trên lịch thì hệ thống mở hộp thoại hiển thị đầy đủ thông tin: Tiêu đề, Thời gian bắt đầu, Thời gian kết thúc, Địa điểm/phòng học và Ghi chú; khi bấm vào việc cần làm ở thanh bên, hệ thống hiển thị chi tiết gồm tên việc, hạn chót, độ ưu tiên, độ khó và thời lượng ước tính; bấm ra ngoài hoặc nút "Đóng" để đóng hộp thoại.<br>6c. Nếu mất kết nối tới máy chủ trong lúc tải dữ liệu thì hệ thống hiển thị thông báo "Không thể tải dữ liệu lịch. Vui lòng kiểm tra kết nối mạng và thử lại". |
| *Ràng buộc phi chức năng* | BR-07: tuần tính từ Thứ Hai đến Chủ Nhật theo giờ Việt Nam (UTC+7); dữ liệu lấy từ các trường `timestamptz` lưu theo UTC. Giao diện responsive, dùng được trên máy tính và điện thoại. |

##### 4.2.11 Đặc tả Use Case U014

| ***Use case ID*** | **U014** |
|---|---|
| *Tên Use Case* | Nạp lịch từ tệp iCalendar (.ics) |
| *Tóm tắt* | Cho phép Sinh viên tải lên tệp `.ics` theo chuẩn RFC 5545 để trích xuất, xem trước danh sách sự kiện cố định và nạp vào lịch cá nhân; tệp lỗi bị từ chối toàn khối để bảo toàn dữ liệu. Yêu cầu liên quan: 2.7, 2.8 (US-11). |
| *Tác nhân* | Sinh viên |
| *Điều kiện tiên quyết* | Sinh viên đã đăng nhập vào StudySync và có tệp `.ics` thời khóa biểu trên thiết bị. |
| *Kết quả* | Các sự kiện cố định hợp lệ trong tệp được lưu vào CSDL theo chuẩn UTC (BR-07) sau khi Sinh viên xác nhận ở màn hình xem trước; nếu tệp có lỗi, không có bản ghi rác nào được lưu vào CSDL. |
| *Kịch bản chính* | 1. Sinh viên bấm nút "Nạp lịch từ tệp" trên giao diện lịch cá nhân và chọn loại tệp `.ics`.<br>2. Hệ thống hiển thị vùng tải tệp kèm thông tin hướng dẫn và giới hạn dung lượng tối đa 5 MB (BR-05).<br>3. Sinh viên chọn tệp `.ics` từ thiết bị và bấm "Tải lên".<br>4. Hệ thống kiểm tra dung lượng tệp: Dung lượng không vượt quá 5 MB (5.242.880 byte) theo BR-05.<br>5. Hệ thống phân tích cú pháp tệp theo chuẩn RFC 5545, duyệt qua tất cả các khối `VEVENT` và kiểm tra toàn vẹn dữ liệu: Có đầy đủ trường bắt buộc (`SUMMARY`, `DTSTART`), thời gian kết thúc phải sau bắt đầu, tiêu đề không quá 200 ký tự (BR-08).<br>6. Hệ thống hiển thị màn hình xem trước: số lượng sự kiện, tên môn học, ngày và giờ bắt đầu/kết thúc (kèm cảnh báo nếu có sự kiện bị trùng thời gian với sự kiện khác theo BR-01).<br>7. Sinh viên rà soát danh sách xem trước và bấm "Xác nhận nạp".<br>8. Hệ thống chuyển đổi thời gian sang chuẩn UTC và lưu các sự kiện cố định vào CSDL theo BR-07.<br>9. Hệ thống hiển thị thông báo "Nạp lịch thành công" và cập nhật hiển thị lưới lịch tuần theo giờ Việt Nam. Use case kết thúc. |
| *Kịch bản phụ* | 3a. Nếu tại bước 3 hoặc màn hình xem trước (bước 6), Sinh viên bấm "Hủy" thì hệ thống đóng hộp thoại, không lưu dữ liệu và giữ nguyên lịch tuần hiện tại, use case kết thúc.<br>4a. Nếu tệp vượt quá dung lượng 5 MB (BR-05) thì hệ thống chặn ngay tại giao diện người dùng và hiển thị thông báo lỗi "Tệp vượt quá 5 MB"; tại tầng API từ chối nhận tệp với mã lỗi `413 FILE_TOO_LARGE`, không thực hiện phân tích tệp, quay lại bước 2.<br>4b. Nếu tệp có dung lượng 0 byte (tệp rỗng) hoặc tệp có phần mở rộng khác `.ics` thì hệ thống từ chối nhận tệp với mã lỗi `422 FILE_INVALID`, hiển thị thông báo "Tệp không đúng định dạng hoặc tệp rỗng", quay lại bước 2.<br>5a. Nếu tệp không chứa cấu trúc `BEGIN:VCALENDAR` / `END:VCALENDAR` hợp lệ, hoặc tệp rỗng không có khối `VEVENT` nào thì hệ thống từ chối tệp với mã lỗi `422 FILE_INVALID` và thông báo "Tệp không chứa sự kiện nào để nạp", use case kết thúc.<br>5b. Nếu phát hiện bất kỳ lỗi nào trong tệp (thiếu trường `SUMMARY`, thiếu `DTSTART`, TZID không nhận diện được, sai định dạng ngày giờ, giờ kết thúc sớm hơn hoặc bằng giờ bắt đầu, hoặc tên sự kiện vượt quá 200 ký tự theo BR-08) thì hệ thống từ chối toàn bộ tệp (không lưu bất kỳ dòng nào vào CSDL theo BR-06), trả mã lỗi `422 FILE_INVALID` và hiển thị danh sách tối đa 20 dòng lỗi đầu tiên theo mẫu "Tệp không hợp lệ. Lỗi tại dòng N: <lý do>" (ghi rõ số dòng trong tệp gốc và lý do lỗi cụ thể; với .ics, N là số dòng bắt đầu khối VEVENT bị lỗi) để Sinh viên sửa tệp, use case kết thúc.<br>5c. Nếu mốc thời gian của sự kiện không có hậu tố Z và không có thuộc tính `TZID` thì hệ thống tự động áp dụng quy tắc mặc định hiểu là giờ Việt Nam (UTC+7) theo BR-07 để quy đổi sang chuẩn UTC và hiển thị xem trước.<br>6a. Nếu sự kiện trong tệp nạp trùng giờ với sự kiện cố định đã có trên lịch (BR-01) thì hệ thống hiển thị biểu tượng và thông báo cảnh báo "Sự kiện bị trùng thời gian với sự kiện khác" trên màn hình xem trước; các sự kiện này vẫn được lưu khi Sinh viên xác nhận. |
| *Ràng buộc phi chức năng* | BR-05 (giới hạn dung lượng tệp 5 MB, chặn giao diện "Tệp vượt quá 5 MB", mã lỗi API `413 FILE_TOO_LARGE`). BR-06 (từ chối toàn bộ tệp nếu có bất kỳ dòng nào không hợp lệ, trả mã `422 FILE_INVALID` kèm tối đa 20 dòng lỗi đầu tiên theo mẫu "Tệp không hợp lệ. Lỗi tại dòng N: <lý do>"). BR-07 (lưu UTC, hiển thị UTC+7). BR-08 (tên sự kiện tối đa 200 ký tự). BR-01 (cảnh báo nếu trùng lịch cố định). |

##### 4.2.12 Đặc tả Use Case U015

| ***Use case ID*** | **U015** |
|---|---|
| *Tên Use Case* | Nạp lịch từ tệp bảng tính (.csv) |
| *Tóm tắt* | Cho phép Sinh viên tải lên tệp bảng tính `.csv` thời khóa biểu để trích xuất, bung buổi lặp hàng tuần, xem trước và nạp danh sách sự kiện cố định vào lịch cá nhân; toàn bộ tệp bị từ chối nếu phát hiện bất kỳ dòng nào sai quy cách. Yêu cầu liên quan: 2.12, 2.13 (US-15). |
| *Tác nhân* | Sinh viên |
| *Điều kiện tiên quyết* | Sinh viên đã đăng nhập vào StudySync và có tệp `.csv` thời khóa biểu trên thiết bị. |
| *Kết quả* | Các buổi học lặp hợp lệ trong tệp `.csv` được lưu vào CSDL theo chuẩn UTC (BR-07) sau khi Sinh viên xác nhận ở màn hình xem trước; nếu có dòng lỗi thì không có dữ liệu nào được lưu. |
| *Kịch bản chính* | 1. Sinh viên bấm nút "Nạp lịch từ tệp" trên giao diện lịch cá nhân và chọn loại tệp `.csv`.<br>2. Hệ thống hiển thị biểu mẫu nạp tệp kèm cấu trúc các cột đề xuất ở yêu cầu 2.12 gồm 7 cột bắt buộc: `Tên môn học, Thứ trong tuần` (giá trị từ "Thứ Hai" đến "Chủ Nhật"), `Ngày bắt đầu, Ngày kết thúc, Giờ bắt đầu, Giờ kết thúc, Phòng học`; và 3 cột tùy chọn: `Mã môn, Giảng viên, Ghi chú`.<br>3. Sinh viên chọn tệp `.csv` từ thiết bị và bấm "Tải lên".<br>4. Hệ thống kiểm tra dung lượng tệp: Dung lượng không vượt quá 5 MB theo BR-05.<br>5. Hệ thống đọc tệp theo bảng mã UTF-8, kiểm tra dòng tiêu đề và cú pháp các dòng dữ liệu: Định dạng ngày `DD/MM/YYYY`, định dạng giờ `HH:mm`, giờ kết thúc sau giờ bắt đầu, tên môn không quá 200 ký tự (BR-08).<br>6. Hệ thống tự động bung các buổi học lặp định kỳ theo `Thứ trong tuần` trong khoảng từ `Ngày bắt đầu` đến `Ngày kết thúc`.<br>7. Hệ thống hiển thị màn hình xem trước: tổng số buổi học được bung ra, tên môn học, thứ, ngày và khung giờ (kèm cảnh báo nếu có sự kiện bị trùng thời gian với sự kiện khác theo BR-01).<br>8. Sinh viên rà soát danh sách xem trước và bấm "Xác nhận nạp".<br>9. Hệ thống quy đổi các mốc thời gian sang chuẩn UTC và lưu các sự kiện cố định vào CSDL theo BR-07.<br>10. Hệ thống hiển thị thông báo "Nạp lịch thành công" và cập nhật lưới lịch tuần theo giờ Việt Nam. Use case kết thúc. |
| *Kịch bản phụ* | 3a. Nếu tại bước 3 hoặc màn hình xem trước (bước 7), Sinh viên bấm "Hủy" thì hệ thống đóng hộp thoại, không lưu dữ liệu và giữ nguyên lịch tuần, use case kết thúc.<br>4a. Nếu tệp vượt quá dung lượng 5 MB (BR-05) thì hệ thống chặn ngay tại giao diện người dùng và hiển thị thông báo "Tệp vượt quá 5 MB"; tại tầng API từ chối nhận tệp với mã lỗi `413 FILE_TOO_LARGE`, quay lại bước 2.<br>4b. Nếu tệp có dung lượng 0 byte hoặc tệp có phần mở rộng khác `.csv` thì hệ thống từ chối nhận tệp với mã lỗi `422 FILE_INVALID`, hiển thị thông báo "Tệp không đúng định dạng hoặc tệp rỗng", quay lại bước 2.<br>5a. Nếu sai dòng tiêu đề hoặc thiếu cột bắt buộc theo cấu trúc cột dự kiến ở yêu cầu 2.12 thì hệ thống từ chối tệp với mã lỗi `422 FILE_INVALID` và thông báo "Tệp không hợp lệ: Thiếu cột bắt buộc '<tên cột>'", use case kết thúc.<br>5b. Nếu tệp không chứa sự kiện nào (chỉ có dòng tiêu đề) thì hệ thống từ chối tệp với mã lỗi `422 FILE_INVALID` và thông báo "Tệp không chứa sự kiện nào để nạp", use case kết thúc.<br>5c. Nếu có bất kỳ dòng nào sai định dạng ngày giờ `DD/MM/YYYY`, thứ không hợp lệ, ngày kết thúc trước ngày bắt đầu, giờ kết thúc không sau bắt đầu, hoặc tên môn học vượt quá 200 ký tự (BR-08) thì hệ thống từ chối toàn bộ tệp (không lưu dòng nào theo BR-06), trả mã lỗi `422 FILE_INVALID` kèm danh sách tối đa 20 dòng lỗi đầu tiên theo mẫu "Tệp không hợp lệ. Lỗi tại dòng N: <lý do>" (nêu rõ số dòng trong tệp tính từ dòng 1 và lý do lỗi cụ thể), use case kết thúc.<br>5d. Nếu tại bước 5, tệp không được mã hóa theo chuẩn UTF-8 (ví dụ dùng bảng mã ANSI, Windows-1252) thì hệ thống từ chối tệp với mã lỗi `422 FILE_INVALID` và thông báo "Tệp .csv không đúng định dạng mã hóa UTF-8. Vui lòng lưu tệp theo bảng mã UTF-8 và thử lại.", use case kết thúc.<br>7a. Nếu buổi học trong tệp nạp trùng giờ với sự kiện cố định đã có trên lịch (BR-01) thì hệ thống hiển thị cảnh báo "Sự kiện bị trùng thời gian với sự kiện khác" trên màn hình xem trước; các buổi học này vẫn được lưu khi Sinh viên xác nhận. |
| *Ràng buộc phi chức năng* | BR-05 (dung lượng tối đa 5 MB, chặn giao diện "Tệp vượt quá 5 MB", mã lỗi API `413 FILE_TOO_LARGE`). BR-06 (từ chối toàn bộ tệp nếu có bất kỳ dòng nào không hợp lệ, trả mã `422 FILE_INVALID` kèm tối đa 20 dòng lỗi đầu tiên theo mẫu "Tệp không hợp lệ. Lỗi tại dòng N: <lý do>"). BR-07 (lưu UTC, hiển thị UTC+7). BR-08 (tên sự kiện/môn học tối đa 200 ký tự). BR-01 (cảnh báo nếu trùng lịch cố định). Hỗ trợ mã hóa ký tự UTF-8 (có hoặc không có BOM). |

#### Nhóm 3. Xếp lịch tự động (Module TV3): U021 đến U030

##### 4.2.13 Đặc tả Use Case U021

| ***Use case ID*** | **U021** |
|---|---|
| *Tên Use Case* | Đề xuất khung giờ học |
| *Tóm tắt* | Sinh viên yêu cầu xếp lịch; hệ thống đề xuất khung giờ học cho các việc cần làm chưa hoàn thành theo độ ưu tiên, hạn chót, độ khó và thời lượng, không trùng sự kiện cố định; Sinh viên chấp nhận hoặc từ chối đề xuất. Yêu cầu liên quan: 3.1 đến 3.9 (US-17, US-18). |
| *Tác nhân* | Sinh viên |
| *Điều kiện tiên quyết* | Sinh viên đã đăng nhập và đang ở màn hình lịch tuần. Các việc cần làm và sự kiện cố định đã được nhập ở Module TV2 (việc nào không nhập thời lượng thì đã được gán mặc định 1 giờ). |
| *Kết quả* | Khi Sinh viên chấp nhận: các khung giờ học được lưu đúng một lần vào lịch tuần với nhãn "Đã xếp", không khung nào trùng sự kiện cố định. Khi Sinh viên từ chối hoặc đóng màn hình: lịch tuần không thay đổi, việc chưa có khung giờ học hiển thị nhãn "Chưa xếp". |
| *Kịch bản chính* | 1. Sinh viên bấm "Xếp lịch" trên màn hình lịch tuần.<br>2. Hệ thống lấy các việc cần làm chưa hoàn thành, các sự kiện cố định và các khung giờ học đã xếp của Sinh viên.<br>3. Hệ thống sắp các việc theo thứ tự ở yêu cầu 3.2 và tính phần thời lượng còn thiếu của từng việc (yêu cầu 3.5).<br>4. Hệ thống tìm khoảng trống và đặt khung giờ học cho từng việc theo các điều kiện ở yêu cầu 3.1 đến 3.4.<br>5. Hệ thống hiển thị các khung giờ học đề xuất ở trạng thái chờ, theo giờ Việt Nam.<br>6. Sinh viên bấm "Chấp nhận".<br>7. Hệ thống kiểm tra đề xuất vẫn còn hợp lệ, lưu các khung với nhãn "Đã xếp", gỡ các khung "Cần xếp lại" của những việc vừa được xếp (yêu cầu 3.7) và cập nhật lịch tuần. Use case kết thúc. |
| *Kịch bản phụ* | 2a. Nếu Sinh viên không có việc cần làm chưa hoàn thành thì hệ thống báo "Không có việc cần làm để xếp lịch", không tạo đề xuất, use case kết thúc.<br>4a. Nếu việc đã quá hạn chót thì hệ thống không xếp việc đó và báo "Việc cần làm đã quá hạn chót" kèm tên việc; các việc khác tiếp tục bước 4.<br>4b. Nếu không còn khoảng trống trước hạn chót của một việc thì hệ thống không xếp ép, báo "Không đủ thời gian trước hạn chót" kèm tên việc; các việc khác tiếp tục bước 4.<br>4c. Nếu chỉ đủ chỗ cho một phần thời lượng trước hạn chót thì hệ thống đề xuất phần còn trống và báo "Chỉ xếp được X/Y giờ trước hạn chót" kèm tên việc.<br>4d. Nếu phần thời lượng còn lại nằm ngoài 7 ngày tới thì việc đó hiển thị "Còn X giờ chưa xếp", phần này được xếp ở lần sau.<br>5a. Nếu Sinh viên thêm hoặc sửa sự kiện cố định làm một khung đề xuất bị trùng khi đề xuất đang mở thì hệ thống khóa nút "Chấp nhận", báo "Lịch đã thay đổi, đề xuất đã được cập nhật", quay lại bước 2.<br>6a. Nếu Sinh viên bấm "Từ chối" thì đề xuất đóng, lịch tuần không thay đổi, việc chưa có khung giờ học hiển thị nhãn "Chưa xếp", use case kết thúc.<br>6b. Nếu Sinh viên đóng hoặc rời màn hình mà chưa bấm nút nào thì lịch tuần không thay đổi, use case kết thúc.<br>6c. Nếu Sinh viên bấm "Chấp nhận" nhiều lần liên tiếp thì các khung chỉ được lưu một lần, tiếp tục bước 7.<br>7a. Nếu có khung đã qua giờ bắt đầu thì hệ thống không lưu, báo "Đề xuất đã hết hạn, đề xuất đã được cập nhật", quay lại bước 2. |
| *Ràng buộc phi chức năng* | Giờ nhập và hiển thị theo giờ Việt Nam, thời gian lưu theo UTC (BR-07). Lịch tuần không thay đổi trước khi Sinh viên chấp nhận (BR-03). Thao tác lưu không tạo dữ liệu trùng khi Sinh viên bấm nhiều lần. Đề xuất không có khung nào trùng sự kiện cố định; khung nối tiếp không tính là trùng (BR-01). |

##### 4.2.14 Đặc tả Use Case U022

| ***Use case ID*** | **U022** |
|---|---|
| *Tên Use Case* | Báo lỡ khung giờ học và chọn khung giờ bù |
| *Tóm tắt* | Sinh viên báo lỡ một khung giờ học đã xếp; hệ thống đề xuất tối đa 2 khung giờ bù trong 7 ngày tới, không đè lịch cố định; Sinh viên chọn một khung bằng một chạm. Ví dụ: bạn An lỡ buổi ôn thi vì tăng ca, ứng dụng đề xuất 2 khung giờ bù trong tuần, An chạm chọn một khung. Yêu cầu liên quan: 3.10 đến 3.14 (US-19, US-20). |
| *Tác nhân* | Sinh viên |
| *Điều kiện tiên quyết* | Sinh viên đã đăng nhập và đã nhập sự kiện cố định, gồm cả ca làm thêm. Khung giờ học có nhãn "Đã xếp" (đã được chấp nhận ở U021) và đã đến giờ bắt đầu. Việc cần làm của khung có hạn chót (với việc ôn thi, hạn chót là giờ bắt đầu buổi thi). |
| *Kết quả* | Khi Sinh viên chọn khung giờ bù: lịch tuần có thêm một khung giờ bù với nhãn "Đã xếp", không trùng sự kiện cố định; khung bị lỡ được giữ lại với nhãn "Bỏ lỡ", không được tính vào giờ đã học; nút "Tìm khung giờ bù" hiển thị theo yêu cầu 3.11. Khi Sinh viên từ chối hoặc đóng màn hình: lịch tuần không thay đổi, khung bị lỡ có nhãn "Bỏ lỡ" và có nút "Tìm khung giờ bù" theo yêu cầu 3.11. |
| *Kịch bản chính* | 1. Sinh viên mở khung giờ học đã lỡ trên lịch tuần và bấm "Bỏ lỡ".<br>2. Hệ thống gắn nhãn "Bỏ lỡ" cho khung đó.<br>3. Hệ thống tìm khoảng trống cho khung giờ bù theo các điều kiện ở yêu cầu 3.12.<br>4. Hệ thống hiển thị 2 khung giờ bù không giao nhau ở trạng thái chờ, theo giờ Việt Nam, có thời lượng và cách chọn theo yêu cầu 3.12.<br>5. Sinh viên chạm vào một khung giờ bù.<br>6. Hệ thống kiểm tra khung vẫn còn hợp lệ, lưu khung đó vào lịch tuần với nhãn "Đã xếp", bỏ khung còn lại và cập nhật lịch tuần. Use case kết thúc. |
| *Kịch bản phụ* | 1a. Nếu khung chưa đến giờ bắt đầu hoặc đã có nhãn "Đã học" thì không có nút "Bỏ lỡ", use case không bắt đầu.<br>1b. Nếu khung đã có nhãn "Bỏ lỡ", việc của khung chưa hoàn thành và còn thời lượng chưa xếp thì Sinh viên bấm "Tìm khung giờ bù", tiếp tục bước 3 theo lịch mới nhất. Nếu việc đã hoàn thành hoặc phần bị lỡ đã được xếp lại thì không có nút này, use case không bắt đầu.<br>4a. Nếu không có ngày khác còn chỗ thì khung thứ hai là vị trí sớm nhất cùng ngày, không giao khung thứ nhất.<br>4b. Nếu chỉ còn chỗ cho đúng 1 khung thì hệ thống hiển thị 1 khung giờ bù, tiếp tục bước 5.<br>4c. Nếu không còn khoảng trống phù hợp thì hệ thống báo "Không còn khung giờ bù trước hạn chót", không xếp ép, lịch tuần không thay đổi, use case kết thúc.<br>4d. Nếu Sinh viên thêm hoặc sửa sự kiện cố định làm một khung giờ bù bị trùng khi đề xuất đang mở thì khung đó không chọn được, hệ thống báo "Lịch đã thay đổi, đề xuất đã được cập nhật", quay lại bước 3.<br>5a. Nếu Sinh viên chạm nhiều lần liên tiếp (cùng một khung hoặc cả hai khung) thì chỉ đúng một khung giờ bù được lưu, tiếp tục bước 6.<br>5b. Nếu Sinh viên bấm "Từ chối" thì lịch tuần không thay đổi, khung bị lỡ giữ nhãn "Bỏ lỡ" và có nút "Tìm khung giờ bù", use case kết thúc.<br>5c. Nếu Sinh viên đóng hoặc rời màn hình mà chưa chạm khung nào thì lịch tuần không thay đổi, khung bị lỡ có nút "Tìm khung giờ bù", use case kết thúc.<br>6a. Nếu khung được chạm đã qua giờ bắt đầu thì hệ thống không lưu, báo "Đề xuất đã hết hạn, đề xuất đã được cập nhật", quay lại bước 3. |
| *Ràng buộc phi chức năng* | Giờ nhập và hiển thị theo giờ Việt Nam, thời gian lưu theo UTC (BR-07). Khung giờ bù không trùng sự kiện cố định; khung nối tiếp không tính là trùng (BR-01). Lịch tuần chỉ thay đổi sau khi Sinh viên chọn khung giờ bù (BR-03). Sinh viên chỉ cần một chạm để xác nhận khung giờ bù. |

##### 4.2.15 Đặc tả Use Case U023

| ***Use case ID*** | **U023** |
|---|---|
| *Tên Use Case* | Tái xếp lịch khi có việc phát sinh |
| *Tóm tắt* | Khi Sinh viên thêm (nhập tay hoặc nạp lịch từ tệp) hoặc sửa sự kiện cố định làm nó giao với khung giờ học đã xếp, hoặc thêm việc cần làm mới, hệ thống đề xuất dời các khung bị ảnh hưởng và xếp khung cho việc mới; lịch tuần chỉ thay đổi khi Sinh viên xác nhận. Yêu cầu liên quan: 3.15 đến 3.18 (US-21). |
| *Tác nhân* | Sinh viên |
| *Điều kiện tiên quyết* | Sinh viên đã đăng nhập và vừa lưu một trong hai loại thay đổi sau. (1) Một sự kiện cố định mới (nhập tay hoặc nạp lịch từ tệp) hoặc một sự kiện cố định vừa sửa giờ; nhánh này chỉ áp dụng khi Sinh viên có khung giờ học "Đã xếp" trong 7 ngày tới. (2) Một việc cần làm mới; nhánh này không cần Sinh viên đã có khung giờ học nào. |
| *Kết quả* | Khi Sinh viên xác nhận: lịch tuần được cập nhật đúng một lần theo đề xuất, không khung mới nào trùng sự kiện cố định. Khi Sinh viên từ chối hoặc đóng màn hình: lịch tuần không thay đổi; khung đang giao với sự kiện cố định hiển thị nhãn "Cần xếp lại", việc mới chưa có khung hiển thị "Chưa xếp" (yêu cầu 3.18). |
| *Kịch bản chính* | 1. Sinh viên lưu một sự kiện cố định mới (nhập tay hoặc nạp lịch từ tệp), sửa giờ một sự kiện cố định, hoặc lưu một việc cần làm mới.<br>2. Hệ thống xác định các khung bị ảnh hưởng theo yêu cầu 3.15.<br>3. Hệ thống tính đề xuất tái xếp theo yêu cầu 3.16: dời các khung bị giao và xếp khung cho việc mới.<br>4. Hệ thống hiển thị đề xuất tái xếp lịch ở trạng thái chờ, ghi khung cũ và khung mới theo giờ Việt Nam.<br>5. Sinh viên bấm "Xác nhận".<br>6. Hệ thống kiểm tra đề xuất vẫn còn hợp lệ, cập nhật lịch tuần theo đề xuất đúng một lần. Use case kết thúc. |
| *Kịch bản phụ* | 2a. Nếu không có khung nào bị giao (khung nối tiếp, khung "Đã học", khung "Bỏ lỡ" và khung đã bắt đầu đều giữ nguyên) và không có việc mới thì hệ thống không hiển thị đề xuất, use case kết thúc.<br>3a. Nếu việc mới không còn chỗ trước hạn chót thì hệ thống được dời khung đã xếp của việc có độ ưu tiên thấp hơn để lấy chỗ.<br>3b. Nếu một khung không xếp lại được trước hạn chót thì đề xuất ghi rõ việc đó kèm "Không đủ thời gian trước hạn chót", không xếp ép, tiếp tục bước 4.<br>4a. Nếu Sinh viên thêm hoặc sửa sự kiện cố định làm một khung trong đề xuất bị trùng khi đề xuất đang mở thì hệ thống khóa nút "Xác nhận", báo "Lịch đã thay đổi, đề xuất đã được cập nhật", quay lại bước 2.<br>5a. Nếu Sinh viên bấm "Từ chối" thì lịch tuần không thay đổi, không khung nào bị dời; nhãn "Cần xếp lại" và "Chưa xếp" hiển thị theo yêu cầu 3.18, use case kết thúc.<br>5b. Nếu Sinh viên đóng hoặc rời màn hình mà chưa bấm nút nào thì lịch tuần không thay đổi; nhãn hiển thị như 5a, use case kết thúc.<br>6a. Nếu có khung mới đã qua giờ bắt đầu thì hệ thống không áp dụng, báo "Đề xuất đã hết hạn, đề xuất đã được cập nhật", quay lại bước 2. |
| *Ràng buộc phi chức năng* | Giờ hiển thị theo giờ Việt Nam, thời gian lưu theo UTC (BR-07). Không khung mới nào trùng sự kiện cố định; khung nối tiếp không tính là trùng (BR-01). Lịch tuần chỉ thay đổi sau khi Sinh viên xác nhận (BR-03). Nhãn "Cần xếp lại" và "Chưa xếp" chỉ để cảnh báo, không tự làm thay đổi lịch. |

##### 4.2.16 Đặc tả Use Case U024

| ***Use case ID*** | **U024** |
|---|---|
| *Tên Use Case* | Đánh dấu khung giờ học đã học xong |
| *Tóm tắt* | Sinh viên đánh dấu một khung giờ học đã xếp là đã học xong; hệ thống ghi nhận giờ học vào thống kê theo tuần và không đề xuất khung giờ bù cho khung này. Yêu cầu liên quan: 3.20, 3.21 (US-22). |
| *Tác nhân* | Sinh viên |
| *Điều kiện tiên quyết* | Sinh viên đã đăng nhập. Khung giờ học có nhãn "Đã xếp" và đã đến giờ bắt đầu. |
| *Kết quả* | Khung được gắn nhãn "Đã học"; thời lượng của khung được tính đúng một lần vào giờ đã học trong thống kê theo tuần; khung không còn nút "Bỏ lỡ". |
| *Kịch bản chính* | 1. Sinh viên mở khung giờ học trên lịch tuần.<br>2. Hệ thống hiển thị nút "Đã học" và nút "Bỏ lỡ".<br>3. Sinh viên bấm "Đã học".<br>4. Hệ thống gắn nhãn "Đã học" cho khung, ghi nhận thời lượng của khung vào giờ đã học và cập nhật lịch tuần. Use case kết thúc. |
| *Kịch bản phụ* | 2a. Nếu khung chưa đến giờ bắt đầu thì không có nút "Đã học", use case kết thúc.<br>2b. Nếu khung đã có nhãn "Bỏ lỡ" thì không có nút "Đã học"; Sinh viên đánh dấu trên khung giờ bù tương ứng, use case kết thúc.<br>2c. Nếu khung đã có nhãn "Đã học" thì không có nút "Bỏ lỡ" và hệ thống không đề xuất khung giờ bù, use case kết thúc.<br>3a. Nếu Sinh viên bấm "Đã học" nhiều lần liên tiếp thì thời lượng của khung chỉ được tính một lần, tiếp tục bước 4. |
| *Ràng buộc phi chức năng* | Giờ hiển thị theo giờ Việt Nam, thời gian lưu theo UTC (BR-07). Thao tác đánh dấu không làm giờ học bị tính trùng khi bấm nhiều lần. Đánh dấu "Đã học" không tự đánh dấu việc cần làm là hoàn thành. |

#### Nhóm 4. Giờ chung và nhắc việc (Module TV4): U031 đến U040

Trong các use case U031 đến U034, người tổ chức họp là Trưởng nhóm hoặc Thành viên nhóm được Trưởng nhóm ủy quyền ở U036; Trưởng nhóm luôn có quyền xem phản hồi của mọi lời mời trong nhóm.

##### 4.2.17 Đặc tả Use Case U031

| ***Use case ID*** | **U031** |
|---|---|
| *Tên Use Case* | Tìm giờ họp chung của nhóm |
| *Tóm tắt* | Người tổ chức họp (Trưởng nhóm hoặc Thành viên nhóm được ủy quyền) chọn tuần và thời lượng họp, hệ thống tính và hiển thị đề xuất buổi họp gồm các khung giờ mà nhiều Thành viên nhóm cùng rảnh nhất. Yêu cầu liên quan: 4.1 (US-23). |
| *Tác nhân* | Trưởng nhóm, Thành viên nhóm được ủy quyền |
| *Điều kiện tiên quyết* | Người tổ chức họp đã đăng nhập; nhóm có ít nhất 2 Thành viên nhóm. |
| *Kết quả* | Đề xuất buổi họp được hiển thị theo giờ Việt Nam để người tổ chức họp chọn ở U032. Màn hình và phản hồi API không chứa tên, mô tả hay loại sự kiện của Thành viên nhóm (BR-02). |
| *Kịch bản chính* | 1. Người tổ chức họp mở trang giờ chung của nhóm.<br>2. Người tổ chức họp chọn tuần cần họp, giữ thời lượng họp mặc định hoặc đổi thời lượng.<br>3. Người tổ chức họp bấm "Tìm giờ họp".<br>4. Hệ thống kiểm tra quyền người tổ chức họp, số Thành viên nhóm, tuần và thời lượng.<br>5. Hệ thống lấy khoảng bận từ sự kiện cố định của từng Thành viên nhóm hiện tại (chỉ khoảng thời gian, không lấy tên sự kiện).<br>6. Hệ thống tìm các khung giờ không giao với khoảng bận của ai; khung nối tiếp sát sự kiện vẫn hợp lệ.<br>7. Hệ thống hiển thị các khung giờ cả nhóm cùng rảnh, sắp theo thời gian tăng dần, kèm ngày, giờ bắt đầu và giờ kết thúc theo giờ Việt Nam. Use case kết thúc. |
| *Kịch bản phụ* | 4a. Nếu người bấm không phải người tổ chức họp của nhóm thì hệ thống từ chối (403 FORBIDDEN), không trả dữ liệu lịch của nhóm.<br>4b. Nếu nhóm chỉ có 1 Thành viên nhóm, hoặc tuần được chọn đã qua hoàn toàn, hoặc thời lượng họp không hợp lệ thì hệ thống không tìm và báo lỗi tương ứng; người tổ chức họp sửa rồi quay lại bước 2.<br>5a. Nếu có Thành viên nhóm chưa nhập sự kiện cố định nào thì hệ thống tính người đó là rảnh, hiển thị cảnh báo kèm tên người đó rồi tiếp tục bước 6.<br>6a. Nếu tuần được chọn là tuần hiện tại thì hệ thống bỏ các khung đã qua.<br>6b. Nếu không có khung nào cả nhóm cùng rảnh thì hệ thống báo "Không có giờ rảnh chung" và hiển thị tối đa 10 khung có nhiều người rảnh nhất, mỗi khung kèm số người rảnh trên tổng số và tên những người bận; người tổ chức họp đổi tuần (về bước 2) hoặc chọn một khung ở U032.<br>7a. Nếu người tổ chức họp chọn một khung giờ để gửi lời mời thì hệ thống chuyển sang U032 (điểm mở rộng "chọn khung giờ", quan hệ «extend» ở mục 4.1). |
| *Ràng buộc phi chức năng* | BR-02: chặn lộ tên sự kiện riêng tư ngay ở tầng API dành cho nhóm. BR-07: hiển thị giờ Việt Nam (UTC+7), lưu UTC, API dùng ISO 8601 hậu tố Z. Khả năng sử dụng: thao tác tìm giờ họp làm được trong 1 đến 2 lần bấm trên giao diện web responsive. |

##### 4.2.18 Đặc tả Use Case U032

| ***Use case ID*** | **U032** |
|---|---|
| *Tên Use Case* | Gửi lời mời họp |
| *Tóm tắt* | Người tổ chức họp chọn một khung giờ trong đề xuất buổi họp của U031 và gửi lời mời tới các Thành viên nhóm còn lại để họ xác nhận. Yêu cầu liên quan: 4.2 (US-24). |
| *Tác nhân* | Trưởng nhóm, Thành viên nhóm được ủy quyền (chính); các Thành viên nhóm khác (nhận thông báo) |
| *Điều kiện tiên quyết* | Người tổ chức họp đã đăng nhập và đang xem đề xuất buổi họp của U031. |
| *Kết quả* | Lời mời được lưu: các Thành viên nhóm khác ở trạng thái "Chờ phản hồi", người tổ chức họp ở "Đã xác nhận"; mỗi người được mời nhận một thông báo trong ứng dụng. Thời gian lưu theo UTC. Lời mời chỉ có tên nhóm, thời gian buổi họp và tên người gửi (BR-02, BR-07). |
| *Kịch bản chính* | 1. Người tổ chức họp chọn một khung giờ trong đề xuất buổi họp.<br>2. Người tổ chức họp bấm "Gửi lời mời".<br>3. Hệ thống kiểm tra khung được chọn (đã chọn, chưa qua giờ bắt đầu, số người bận).<br>4. Hệ thống tạo lời mời "Chờ phản hồi" cho từng Thành viên nhóm còn lại, ghi người tổ chức họp là "Đã xác nhận"; danh sách người được mời lấy theo Thành viên nhóm tại lúc gửi.<br>5. Hệ thống gửi cho mỗi người được mời một thông báo trong ứng dụng gồm tên nhóm, thời gian buổi họp theo giờ Việt Nam và tên người gửi.<br>6. Hệ thống hiển thị lời mời đã gửi cho người tổ chức họp để theo dõi phản hồi (U034). Use case kết thúc. |
| *Kịch bản phụ* | 3a. Nếu chưa chọn khung giờ thì hệ thống không gửi, báo "Chưa chọn khung giờ", quay lại bước 1.<br>3b. Nếu giờ bắt đầu của khung đã qua thì hệ thống không gửi, báo "Khung giờ đã qua", quay lại bước 1.<br>3c. Nếu khung có Thành viên nhóm đang bận thì hệ thống cảnh báo số người bận và yêu cầu xác nhận; người tổ chức họp đồng ý thì tiếp tục bước 4, không thì quay lại bước 1.<br>3d. Nếu người bấm không phải người tổ chức họp của nhóm thì hệ thống từ chối (403 FORBIDDEN), không tạo lời mời.<br>4a. Nếu nhóm đang có lời mời "Chờ phản hồi" (kể cả khi đang hiển thị "Chưa đủ người") thì hệ thống chuyển lời mời cũ sang "Đã thay thế", gửi thông báo "Lời mời đã được thay bằng giờ mới" cho những người đã nhận lời mời cũ, rồi tiếp tục bước 4.<br>4b. Nếu nhóm đã có buổi họp ở trạng thái "Đủ người" thì hệ thống giữ nguyên buổi họp đó, lời mời mới là một buổi họp khác. |
| *Ràng buộc phi chức năng* | BR-02: lời mời không chứa tên sự kiện riêng tư của Thành viên nhóm nào. BR-07: giờ hiển thị theo Việt Nam, lưu UTC, API dùng ISO 8601 hậu tố Z. Thông báo chỉ gửi trong ứng dụng. |

##### 4.2.19 Đặc tả Use Case U033

| ***Use case ID*** | **U033** |
|---|---|
| *Tên Use Case* | Phản hồi lời mời họp (xác nhận hoặc từ chối) |
| *Tóm tắt* | Thành viên nhóm được mời mở lời mời họp và xác nhận hoặc từ chối tham dự. Yêu cầu liên quan: 4.3, 4.4 (US-25, US-26). |
| *Tác nhân* | Thành viên nhóm (chính), người gửi lời mời và Trưởng nhóm (nhận thông báo khi có người từ chối) |
| *Điều kiện tiên quyết* | Thành viên nhóm đã đăng nhập và đã nhận một lời mời họp do người tổ chức họp gửi (U032). |
| *Kết quả* | Trạng thái phản hồi của Thành viên nhóm được cập nhật thành "Đã xác nhận" hoặc "Đã từ chối" và được lưu; người gửi lời mời và Trưởng nhóm thấy phản hồi này ở U034. Nếu từ chối, người gửi lời mời và Trưởng nhóm nhận thông báo trong ứng dụng nêu tên Thành viên nhóm. |
| *Kịch bản chính* | 1. Thành viên nhóm mở thông báo lời mời (đăng nhập nếu chưa đăng nhập).<br>2. Hệ thống kiểm tra Thành viên nhóm nằm trong danh sách được mời và lời mời còn hiệu lực, rồi hiển thị tên nhóm, thời gian buổi họp theo giờ Việt Nam và tên người gửi.<br>3. Thành viên nhóm bấm "Xác nhận".<br>4. Hệ thống đổi trạng thái của Thành viên nhóm thành "Đã xác nhận" và lưu.<br>5. Hệ thống cập nhật số người đã xác nhận cho người gửi lời mời và Trưởng nhóm xem. Use case kết thúc. |
| *Kịch bản phụ* | 2a. Nếu người mở lời mời không nằm trong danh sách được mời (không thuộc nhóm, đã rời nhóm hoặc vào nhóm sau khi lời mời được gửi) thì hệ thống từ chối (403 FORBIDDEN), không hiển thị nội dung lời mời.<br>2b. Nếu lời mời "Đã thay thế" hoặc đã qua giờ bắt đầu thì hệ thống không đổi trạng thái và báo "Lời mời đã hết hiệu lực".<br>3a. Nếu Thành viên nhóm bấm "Từ chối" thay vì "Xác nhận" thì hệ thống đổi trạng thái thành "Đã từ chối", gửi thông báo cho người gửi lời mời và Trưởng nhóm nêu tên Thành viên nhóm, use case kết thúc.<br>3b. Nếu Thành viên nhóm đã từ chối trước đó nay bấm "Xác nhận" khi giờ bắt đầu chưa qua thì hệ thống đổi trạng thái thành "Đã xác nhận".<br>3c. Nếu Thành viên nhóm đã xác nhận trước đó nay bấm "Từ chối" khi giờ bắt đầu chưa qua thì hệ thống đổi trạng thái thành "Đã từ chối" và thông báo cho người gửi lời mời và Trưởng nhóm.<br>5a. Nếu Thành viên nhóm đã xác nhận rồi rời nhóm (US-07) thì phản hồi không còn được tính và người đó bị loại khỏi tổng số người được mời. |
| *Ràng buộc phi chức năng* | BR-07: thời gian hiển thị theo giờ Việt Nam, lưu UTC. |

##### 4.2.20 Đặc tả Use Case U034

| ***Use case ID*** | **U034** |
|---|---|
| *Tên Use Case* | Xem phản hồi lời mời họp |
| *Tóm tắt* | Người gửi lời mời hoặc Trưởng nhóm xem từng Thành viên nhóm đã xác nhận, từ chối hay chưa phản hồi, và biết buổi họp đã đủ người hay cần chọn giờ khác. Yêu cầu liên quan: 4.5 (US-27). |
| *Tác nhân* | Trưởng nhóm hoặc người gửi lời mời (chính), Thành viên nhóm (chỉ xem phản hồi của chính mình) |
| *Điều kiện tiên quyết* | Người tổ chức họp hoặc Trưởng nhóm đã đăng nhập và đã gửi ít nhất một lời mời họp (U032). |
| *Kết quả* | Người gửi lời mời và Trưởng nhóm biết trạng thái từng người và trạng thái chung của buổi họp; nếu chưa đủ người, người tổ chức họp có thể quay lại U031 để chọn giờ khác. |
| *Kịch bản chính* | 1. Người gửi lời mời hoặc Trưởng nhóm mở lời mời đã gửi.<br>2. Hệ thống lấy danh sách người được mời tại lúc gửi (loại người đã rời nhóm) và phản hồi của từng người.<br>3. Hệ thống hiển thị từng Thành viên nhóm kèm trạng thái và số người đã xác nhận trên tổng số người được mời, tính cả người tổ chức họp (ví dụ 3/5).<br>4. Hệ thống hiển thị "Đang chờ phản hồi (x/y đã xác nhận)" khi chưa ai từ chối, giờ chưa qua và còn người chờ.<br>5. Khi mọi người được mời đều đã xác nhận, hệ thống hiển thị "Đủ người". Use case kết thúc. |
| *Kịch bản phụ* | 2a. Nếu có Thành viên nhóm rời nhóm (US-07) khi lời mời đang mở thì hệ thống loại người đó khỏi danh sách và khỏi tổng (ví dụ 3/4). Người vào nhóm sau khi lời mời gửi không nằm trong lời mời đang mở. Nếu Trưởng nhóm đã gửi lời mời rồi rời nhóm và chỉ định người kế nhiệm (US-07), Trưởng nhóm cũ bị loại khỏi danh sách và khỏi tổng như mọi người rời nhóm, còn Trưởng nhóm mới xem được phản hồi.<br>2b. Nếu người mở không phải Trưởng nhóm thì hệ thống chỉ hiển thị phản hồi của chính người đó, không hiển thị trạng thái của người khác.<br>4a. Nếu có ít nhất một Thành viên nhóm "Đã từ chối" và giờ bắt đầu chưa qua thì hệ thống hiển thị "Chưa đủ người" kèm nút "Chọn giờ khác" cho người tổ chức họp; khi người tổ chức họp bấm nút thì quay lại U031 với tuần đã chọn, hệ thống tính lại theo lịch hiện tại của các Thành viên nhóm (không dùng kết quả cũ); phản hồi của các Thành viên nhóm khác giữ nguyên đến khi người tổ chức họp gửi lời mời mới ở U032.<br>4b. Nếu giờ bắt đầu đã qua mà còn Thành viên nhóm chưa phản hồi thì hệ thống hiển thị "Đã hết hiệu lực" và giữ nguyên các phản hồi đã lưu. |
| *Ràng buộc phi chức năng* | BR-07: thời gian hiển thị theo giờ Việt Nam. Quyền xem: Thành viên nhóm không phải Trưởng nhóm không thấy trạng thái phản hồi của người khác. |

##### 4.2.21 Đặc tả Use Case U035

| ***Use case ID*** | **U035** |
|---|---|
| *Tên Use Case* | Nhắc việc sắp đến hạn |
| *Tóm tắt* | Khi tới mốc 24 giờ hoặc 1 giờ trước hạn chót của một việc cần làm chưa hoàn thành, Bộ hẹn giờ khởi động use case và hệ thống gửi nhắc việc trong ứng dụng cho Sinh viên sở hữu việc. Yêu cầu liên quan: 4.6 (US-28). |
| *Tác nhân* | Bộ hẹn giờ (chính), Sinh viên (nhận nhắc việc) |
| *Điều kiện tiên quyết* | Sinh viên đã lưu ít nhất một việc cần làm chưa hoàn thành và có hạn chót theo BR-04. |
| *Kết quả* | Nhắc việc được gửi đúng cho Sinh viên sở hữu việc, thời điểm gửi được lưu theo UTC; mỗi mốc nhắc của một hạn chót chỉ gửi tối đa một lần. |
| *Kịch bản chính* | 1. Khi Sinh viên lưu việc cần làm, hệ thống tính các mốc nhắc là 24 giờ và 1 giờ trước hạn chót.<br>2. Bộ hẹn giờ báo tới một mốc nhắc; hệ thống kiểm tra việc còn tồn tại và chưa hoàn thành.<br>3. Hệ thống gửi cho chủ việc một nhắc việc trong ứng dụng, ghi tên việc và hạn chót theo giờ Việt Nam.<br>4. Hệ thống ghi nhận mốc đã gửi để không gửi lặp.<br>5. Sinh viên mở nhắc việc, xem việc; nếu đã làm xong thì đánh dấu hoàn thành (US-14). Use case kết thúc. |
| *Kịch bản phụ* | 1a. Nếu hạn chót đã qua tại lúc lưu (BR-04 vẫn cho lưu, kèm cảnh báo quá hạn) thì hệ thống không tạo mốc nhắc nào.<br>1b. Nếu một mốc đã qua tại lúc lưu thì hệ thống bỏ mốc đó, không gửi bù, chỉ giữ mốc còn lại (lưu khi còn 5 giờ thì chỉ còn mốc 1 giờ); nếu cả hai mốc đã qua (lưu khi còn 30 phút) thì không gửi nhắc nào.<br>1c. Nếu Sinh viên sửa hạn chót (US-13) thì hệ thống hủy các mốc chưa gửi và tính lại theo hạn chót mới.<br>2a. Nếu việc đã hoàn thành hoặc đã bị xóa (US-12) trước mốc thì hệ thống không gửi nhắc việc.<br>2b. Nếu Sinh viên bỏ đánh dấu hoàn thành (US-14) khi hạn chót chưa qua thì hệ thống khôi phục các mốc chưa qua, không gửi bù mốc đã qua.<br>3a. Nếu Sinh viên tham gia nhiều nhóm thì nhắc việc của việc cần làm cá nhân chỉ gửi và hiển thị cho chính Sinh viên đó, các Thành viên nhóm khác trong nhóm không nhận và không xem được. |
| *Ràng buộc phi chức năng* | BR-04: mỗi việc cần làm bắt buộc có hạn chót gồm cả ngày và giờ. BR-07: so sánh mốc theo UTC, hiển thị nội dung nhắc theo giờ Việt Nam. Độ trễ: nhắc việc gửi trong tối đa 5 phút kể từ mốc nhắc. |

##### 4.2.22 Đặc tả Use Case U036

| ***Use case ID*** | **U036** |
|---|---|
| *Tên Use Case* | Ủy quyền tổ chức họp |
| *Tóm tắt* | Trưởng nhóm cho phép hoặc thu hồi quyền tìm giờ họp và gửi lời mời của một Thành viên nhóm. Yêu cầu liên quan: 4.1, 4.2 (US-23, US-24). |
| *Tác nhân* | Trưởng nhóm |
| *Điều kiện tiên quyết* | Trưởng nhóm đã đăng nhập; nhóm có ít nhất 2 Thành viên nhóm. |
| *Kết quả* | Quyền tổ chức họp của Thành viên nhóm được lưu. Người được ủy quyền dùng được U031 và U032 trong nhóm đó. |
| *Kịch bản chính* | 1. Trưởng nhóm mở trang giờ chung của nhóm và chọn "Ủy quyền tổ chức họp".<br>2. Hệ thống hiển thị danh sách Thành viên nhóm kèm trạng thái đã được ủy quyền hay chưa.<br>3. Trưởng nhóm bật quyền cho một Thành viên nhóm.<br>4. Hệ thống kiểm tra người bấm là Trưởng nhóm của nhóm và người được chọn còn trong nhóm.<br>5. Hệ thống lưu quyền và hiển thị trạng thái mới trong danh sách. Use case kết thúc. |
| *Kịch bản phụ* | 3a. Nếu Trưởng nhóm tắt quyền của một người đang được ủy quyền thì hệ thống thu hồi quyền ở bước 5; lời mời người đó đã gửi vẫn giữ nguyên.<br>4a. Nếu người bấm không phải Trưởng nhóm của nhóm thì hệ thống từ chối (403 FORBIDDEN).<br>4b. Nếu người được chọn đã rời nhóm thì hệ thống báo "Thành viên không còn trong nhóm" và quay lại bước 2. |
| *Ràng buộc phi chức năng* | Quyền chỉ có hiệu lực trong nhóm đó và được kiểm tra ở tầng API. Khi người được ủy quyền rời nhóm (US-07), quyền tự mất. |

#### Nhóm 5. Kanban và thống kê (Module TV5): U041 đến U050

##### 4.2.23 Đặc tả Use Case U041

| ***Use case ID*** | **U041** |
|---|---|
| *Tên Use Case* | Tạo thẻ Kanban |
| *Tóm tắt* | Thành viên nhóm tạo một thẻ Kanban mới gồm tên và hạn chót. Yêu cầu liên quan: 5.1 (US-29). |
| *Tác nhân* | Thành viên nhóm, kể cả Trưởng nhóm |
| *Điều kiện tiên quyết* | Đã đăng nhập, thuộc nhóm và đang mở bảng Kanban của nhóm. |
| *Kết quả* | Thẻ mới được lưu ở cột Cần làm, chưa giao cho ai, có tên và hạn chót, không có thời lượng, và hiển thị cho mọi Thành viên nhóm của nhóm khi họ tải lại trang nhóm. |
| *Kịch bản chính* | 1. Tác nhân mở bảng Kanban của nhóm.<br>2. Hệ thống hiển thị bảng và biểu mẫu tạo thẻ gồm tên và hạn chót (ngày và giờ, theo giờ Việt Nam).<br>3. Tác nhân nhập tên, chọn hạn chót rồi bấm "Tạo thẻ".<br>4. Hệ thống kiểm tra: tên không rỗng và tối đa 200 ký tự (sau khi chuẩn hóa NFC và cắt khoảng trắng đầu, cuối); hạn chót có đủ ngày và giờ.<br>5. Hệ thống lưu thẻ vào cột Cần làm, chưa giao cho ai, rồi hiển thị thẻ theo thứ tự hạn chót tăng dần (cùng hạn chót thì thẻ tạo trước nằm trên). Use case kết thúc. |
| *Kịch bản phụ* | 1a. Nếu Sinh viên không thuộc nhóm gọi trực tiếp API tạo thẻ thì hệ thống từ chối (403 FORBIDDEN), không tạo thẻ, use case kết thúc.<br>4a. Nếu tên rỗng hoặc chỉ gồm khoảng trắng thì hệ thống không lưu và báo "Vui lòng nhập tên thẻ hợp lệ"; nếu dài hơn 200 ký tự thì báo "Tên thẻ không được vượt quá 200 ký tự".<br>4b. Nếu thiếu hạn chót, hoặc chỉ chọn ngày mà không chọn giờ, hoặc chỉ chọn giờ mà không chọn ngày thì hệ thống không lưu và báo "Vui lòng chọn đầy đủ ngày và giờ cho hạn chót".<br>4c. Nếu hạn chót đã qua thì hệ thống vẫn lưu, kèm cảnh báo "Hạn chót đã qua thời điểm hiện tại", tiếp tục bước 5.<br>5a. Nếu hệ thống không lưu được thì báo lỗi và không tạo thẻ. |
| *Ràng buộc phi chức năng* | BR-04: bắt buộc có hạn chót; hạn chót đã qua vẫn lưu kèm cảnh báo; thẻ Kanban không có thời lượng và không gán mặc định 1 giờ.<br>BR-07: nhập và hiển thị theo giờ Việt Nam, lưu UTC.<br>BR-08: tên tối đa 200 ký tự, chuẩn hóa NFC trước khi đếm. |

##### 4.2.24 Đặc tả Use Case U042

| ***Use case ID*** | **U042** |
|---|---|
| *Tên Use Case* | Chuyển thẻ Kanban giữa các cột |
| *Tóm tắt* | Thành viên nhóm chuyển một thẻ giữa ba cột Cần làm, Đang làm và Đã xong. Yêu cầu liên quan: 5.2 (US-30). |
| *Tác nhân* | Thành viên nhóm, kể cả Trưởng nhóm |
| *Điều kiện tiên quyết* | Đã đăng nhập, thuộc nhóm, thẻ tồn tại. |
| *Kết quả* | Thẻ nằm ở cột đích theo thứ tự hạn chót tăng dần (cùng hạn chót thì thẻ tạo trước nằm trên), giữ nguyên tên, hạn chót và người được giao; mọi Thành viên nhóm thấy thẻ ở cột mới khi tải lại trang nhóm. |
| *Kịch bản chính* | 1. Tác nhân chọn thẻ cần chuyển trên bảng Kanban.<br>2. Tác nhân chọn cột đích: trên máy tính kéo thẻ sang cột đích; trên điện thoại chạm vào thẻ rồi chọn cột đích.<br>3. Hệ thống lưu cột mới của thẻ.<br>4. Hệ thống hiển thị thẻ ở cột đích, đúng vị trí theo hạn chót tăng dần, giữ nguyên hạn chót và người được giao. Use case kết thúc. |
| *Kịch bản phụ* | 2a. Nếu thẻ đang ở cột Đã xong thì vẫn chuyển được sang cột Đang làm (cho phép chuyển ngược).<br>3a. Nếu hệ thống không lưu được (ví dụ mất kết nối) thì thẻ trở về cột cũ và hiển thị thông báo lỗi.<br>3b. Nếu Sinh viên không thuộc nhóm gọi trực tiếp API chuyển thẻ thì hệ thống từ chối (403 FORBIDDEN), thẻ không đổi.<br>3c. Nếu thẻ đã bị Thành viên nhóm khác xóa trước khi lưu thì hệ thống báo thẻ không còn tồn tại (404 NOT_FOUND) và làm mới bảng. |
| *Ràng buộc phi chức năng* | Không có quy định nghiệp vụ áp dụng trực tiếp. Bảng chỉ có ba cột cố định, không thêm hoặc đổi tên cột. Trên điện thoại, thao tác chuyển cột không cần kéo thả. |

##### 4.2.25 Đặc tả Use Case U043

| ***Use case ID*** | **U043** |
|---|---|
| *Tên Use Case* | Giao thẻ Kanban cho thành viên |
| *Tóm tắt* | Trưởng nhóm giao một thẻ Kanban cho một Thành viên nhóm của nhóm, hoặc bỏ giao thẻ. Yêu cầu liên quan: 5.3 (US-31). |
| *Tác nhân* | Trưởng nhóm |
| *Điều kiện tiên quyết* | Đã đăng nhập, là Trưởng nhóm của nhóm, thẻ tồn tại. |
| *Kết quả* | Thẻ có đúng một người được giao và hiển thị tên người đó, hoặc ở trạng thái chưa giao nếu Trưởng nhóm bỏ giao; cột, tên và hạn chót của thẻ giữ nguyên. |
| *Kịch bản chính* | 1. Tác nhân mở thẻ và chọn chức năng giao việc.<br>2. Hệ thống hiển thị danh sách Thành viên nhóm hiện tại của nhóm, kể cả Trưởng nhóm.<br>3. Tác nhân chọn một Thành viên nhóm rồi xác nhận.<br>4. Hệ thống lưu và hiển thị tên Thành viên nhóm đó là người được giao. Use case kết thúc. |
| *Kịch bản phụ* | 1a. Nếu người dùng không phải Trưởng nhóm thì không thấy chức năng giao việc; nếu gọi trực tiếp API giao thẻ hoặc bỏ giao thì hệ thống từ chối (403 FORBIDDEN) và thẻ không đổi.<br>3a. Nếu thẻ đang giao cho người khác thì hệ thống thay người cũ bằng người mới, thẻ chỉ còn một người được giao.<br>3b. Nếu thẻ đang có người được giao và tác nhân chọn "Bỏ giao" rồi xác nhận thì hệ thống lưu thẻ ở trạng thái chưa giao, giữ nguyên cột, tên và hạn chót (thẻ chưa giao không có tùy chọn "Bỏ giao").<br>4a. Nếu thẻ đã bị Thành viên nhóm khác xóa trước khi lưu thì hệ thống báo thẻ không còn tồn tại (404 NOT_FOUND) và làm mới bảng. |
| *Ràng buộc phi chức năng* | Không có quy định nghiệp vụ áp dụng trực tiếp. Người được giao không nhận thông báo riêng; họ thấy thẻ khi mở nhóm hoặc khi lọc (U044). Ngoài use case này, khi người được giao rời nhóm, thẻ tự trở về trạng thái chưa giao và giữ nguyên cột. |

##### 4.2.26 Đặc tả Use Case U044

| ***Use case ID*** | **U044** |
|---|---|
| *Tên Use Case* | Lọc thẻ Kanban theo người được giao |
| *Tóm tắt* | Thành viên nhóm lọc bảng Kanban để chỉ xem các thẻ giao cho một người, hoặc các thẻ chưa giao. Yêu cầu liên quan: 5.4 (US-32). |
| *Tác nhân* | Thành viên nhóm, kể cả Trưởng nhóm |
| *Điều kiện tiên quyết* | Đã đăng nhập, thuộc nhóm và đang mở bảng Kanban của nhóm. |
| *Kết quả* | Bảng chỉ hiển thị các thẻ giao cho người được chọn, hoặc các thẻ chưa giao; dữ liệu của thẻ không đổi. |
| *Kịch bản chính* | 1. Tác nhân chọn bộ lọc và chọn một Thành viên nhóm của nhóm, hoặc chọn "Chưa giao".<br>2. Hệ thống hiển thị ở cả ba cột chỉ các thẻ giao cho Thành viên nhóm đó, hoặc chỉ các thẻ chưa giao.<br>3. Tác nhân bấm "Bỏ lọc".<br>4. Hệ thống hiển thị lại toàn bộ thẻ của nhóm. Use case kết thúc. |
| *Kịch bản phụ* | 1a. Nếu Sinh viên không thuộc nhóm gọi trực tiếp API lấy bảng thì hệ thống từ chối (403 FORBIDDEN).<br>2a. Nếu Thành viên nhóm được chọn chưa có thẻ nào thì hệ thống hiển thị thông báo "Chưa có thẻ nào được giao cho" kèm tên Thành viên nhóm đó, không để trang trắng.<br>2b. Nếu chọn "Chưa giao" mà không có thẻ nào chưa giao thì hệ thống hiển thị thông báo "Không có thẻ nào chưa giao", không để trang trắng.<br>2c. Nếu trong khi đang lọc, tác nhân chuyển một thẻ sang cột khác (U042) thì thẻ chuyển đúng cột và bộ lọc giữ nguyên. |
| *Ràng buộc phi chức năng* | Không có quy định nghiệp vụ áp dụng trực tiếp. Bộ lọc chỉ ảnh hưởng hiển thị, không làm đổi dữ liệu. |

##### 4.2.27 Đặc tả Use Case U045

| ***Use case ID*** | **U045** |
|---|---|
| *Tên Use Case* | Xem thống kê giờ học theo tuần |
| *Tóm tắt* | Sinh viên xem số giờ học của chính mình theo từng tuần, lấy từ các khung giờ học đã đánh dấu học xong ở Module TV3 (US-22). Yêu cầu liên quan: 5.5 (US-33). |
| *Tác nhân* | Sinh viên |
| *Điều kiện tiên quyết* | Sinh viên đã đăng nhập. |
| *Kết quả* | Màn hình hiển thị tổng số giờ học và số giờ của từng ngày từ Thứ Hai đến Chủ Nhật trong tuần được chọn, theo dạng giờ và phút, chỉ của người đang xem. |
| *Kịch bản chính* | 1. Tác nhân mở mục "Thống kê".<br>2. Hệ thống xác định tuần hiện tại (từ Thứ Hai đến Chủ Nhật, theo giờ Việt Nam) và lấy các khung giờ học có nhãn "Đã học" của tác nhân trong tuần đó, tính mỗi khung giờ vào ngày chứa thời điểm bắt đầu.<br>3. Hệ thống hiển thị tổng số giờ của tuần và số giờ của từng ngày.<br>4. Tác nhân bấm "Tuần trước"; hệ thống hiển thị số giờ của tuần liền trước (bấm nhiều lần để lùi tiếp).<br>5. Tác nhân bấm "Tuần sau"; hệ thống hiển thị tuần liền sau tuần đang xem. Use case kết thúc. |
| *Kịch bản phụ* | 2a. Nếu tuần được chọn không có khung giờ nào đã học xong thì hệ thống hiển thị 0 giờ ở mọi ngày kèm thông báo trống, không để trang trắng.<br>2b. Nếu có khung giờ đang chờ chấp nhận, hoặc có nhãn "Đã xếp", "Bỏ lỡ", "Cần xếp lại" thì các khung giờ đó không được tính; khung giờ bù chỉ được tính khi chính nó được đánh dấu "Đã học".<br>2c. Nếu có khung giờ học xong bắt đầu lúc 06:30 Thứ Hai theo giờ Việt Nam (lưu 23:30Z của Chủ Nhật) thì khung giờ được tính vào tuần của Thứ Hai, dù thời điểm lưu (UTC) thuộc Chủ Nhật của tuần trước. Ca này kiểm tra việc quy đổi UTC sang giờ Việt Nam.<br>2d. Nếu có khung giờ học xong kéo dài qua nửa đêm (ví dụ 23:00 Chủ Nhật đến 01:00 Thứ Hai) thì toàn bộ 2 giờ được tính vào Chủ Nhật, không chia sang Thứ Hai. Module TV3 hiện không tạo khung qua nửa đêm; quy tắc này vẫn áp dụng nếu khoảng giờ xếp của Module TV3 thay đổi.<br>5a. Nếu đang xem tuần hiện tại thì nút "Tuần sau" bị vô hiệu hóa, không xem được tuần tương lai. |
| *Ràng buộc phi chức năng* | BR-07: tuần tính theo giờ Việt Nam, dữ liệu lưu UTC. Chỉ hiển thị giờ học của chính người xem, không hiển thị giờ học của người khác. |

##### 4.2.28 Đặc tả Use Case U046

| ***Use case ID*** | **U046** |
|---|---|
| *Tên Use Case* | Sửa và xóa thẻ Kanban |
| *Tóm tắt* | Người tạo thẻ hoặc Trưởng nhóm sửa tên, hạn chót hoặc xóa một thẻ Kanban. Yêu cầu liên quan: 5.6 (US-34). |
| *Tác nhân* | Thành viên nhóm đã tạo thẻ (chính), Trưởng nhóm |
| *Điều kiện tiên quyết* | Đã đăng nhập, thuộc nhóm, thẻ tồn tại. |
| *Kết quả* | Thẻ được cập nhật tên và hạn chót, giữ nguyên cột và người được giao, nằm đúng vị trí theo hạn chót tăng dần; hoặc thẻ bị xóa, không còn trên bảng của mọi Thành viên nhóm khi họ tải lại trang nhóm và không khôi phục được. |
| *Kịch bản chính* | 1. Tác nhân mở thẻ và bấm "Sửa".<br>2. Hệ thống hiển thị biểu mẫu với tên và hạn chót hiện tại.<br>3. Tác nhân đổi tên hoặc hạn chót rồi bấm "Lưu".<br>4. Hệ thống kiểm tra như bước 4 của U041.<br>5. Hệ thống lưu và hiển thị thẻ đã cập nhật, giữ nguyên cột và người được giao, xếp lại theo hạn chót tăng dần. Use case kết thúc. |
| *Kịch bản phụ* | 1a. Nếu người dùng không phải người tạo thẻ và không phải Trưởng nhóm thì không thấy nút "Sửa" và "Xóa"; nếu gọi trực tiếp API thì hệ thống từ chối (403 FORBIDDEN).<br>1b. Nếu người tạo thẻ đã rời nhóm (US-07, Module TV1) thì thẻ vẫn nằm trên bảng; Trưởng nhóm sửa và xóa theo kịch bản chính.<br>1c. Nếu thay vì bấm "Sửa", tác nhân bấm "Xóa" thì hệ thống hiển thị hộp thoại xác nhận; khi tác nhân xác nhận, hệ thống xóa thẻ và cập nhật bảng; khi tác nhân bấm "Hủy", thẻ không đổi.<br>4a. Nếu tên rỗng hoặc chỉ gồm khoảng trắng thì báo "Vui lòng nhập tên thẻ hợp lệ"; nếu dài hơn 200 ký tự thì báo "Tên thẻ không được vượt quá 200 ký tự"; nếu thiếu ngày hoặc thiếu giờ cho hạn chót thì báo "Vui lòng chọn đầy đủ ngày và giờ cho hạn chót", thẻ giữ giá trị cũ.<br>4b. Nếu hạn chót đã qua thì hệ thống vẫn lưu, kèm cảnh báo "Hạn chót đã qua thời điểm hiện tại", tiếp tục bước 5.<br>5a. Nếu thẻ đã bị người khác xóa thì hệ thống báo thẻ không còn tồn tại (404 NOT_FOUND) và làm mới bảng. |
| *Ràng buộc phi chức năng* | BR-04, BR-07, BR-08 (kiểm tra như U041). Xóa thẻ luôn qua hộp thoại xác nhận. |

## 5. Bản mẫu (Prototype)

Nhóm làm bản mẫu tương tác của StudySync trên Figma. Mục này trình bày bộ giao diện dùng chung và 8 màn hình chính của năm module. Các màn hình phụ, hộp thoại và trạng thái chi tiết nằm trong bản mẫu trên Figma và được nối với nhau theo kịch bản use case ở mục 4.

Liên kết Figma:

- Bản mẫu tương tác: [StudySync, bản mẫu tương tác](https://www.figma.com/proto/lPCeWCs1PJ07TU3r8GgcUr/StudySync?node-id=4-2&t=whrioouuH5GPX9cp-1&scaling=scale-down-width&content-scaling=fixed&page-id=0%3A1&starting-point-node-id=4%3A2)
- Tệp thiết kế: [StudySync, tệp thiết kế trên Figma](https://www.figma.com/design/lPCeWCs1PJ07TU3r8GgcUr/StudySync---Prototype)

### 5.1 Bộ giao diện dùng chung

Toàn bộ hệ thống giao diện được chuẩn hóa qua bộ thành phần dùng chung gồm bảng màu, kiểu chữ, biểu mẫu, nút bấm và nhãn trạng thái (đáp ứng yêu cầu A5). Bố cục giao diện co giãn linh hoạt theo kích thước màn hình máy tính và thiết bị di động (đáp ứng yêu cầu A2).

![Bộ giao diện dùng chung của StudySync](prototypes/ui-kit.png)

Hình 5.1: Bộ giao diện dùng chung của StudySync

### 5.2 Các màn hình chính

Mục 5.2.1 đến 5.2.8 trình bày 8 màn hình giao diện chính, kèm thông tin định danh module và use case tương ứng ở mục 4.

#### 5.2.1 Quản lý nhóm (Module TV1; U003, U004)

Sinh viên xem danh sách các nhóm đồ án mình đang tham gia và thành viên của từng nhóm, tạo nhóm mới. Trưởng nhóm tạo liên kết mời có hiệu lực 7 ngày.

![Màn hình quản lý nhóm](prototypes/prototype-01-groups.png)

Hình 5.2: Màn hình quản lý nhóm

#### 5.2.2 Lịch tuần (Module TV2; U013)

Lưới lịch tuần theo giờ Việt Nam (BR-07). Sự kiện cố định như thời khóa biểu và lịch thi hiện bằng khối xanh dương, khung giờ học đã xếp hiện bằng khối xanh lá, kèm danh sách việc cần làm trong tuần.

![Màn hình lịch tuần](prototypes/prototype-02-weekly-schedule.png)

Hình 5.3: Màn hình lịch tuần

#### 5.2.3 Xếp lịch (Module TV3; U021)

Hệ thống đề xuất các khung giờ học trong khoảng 07:00-22:00, không trùng sự kiện cố định (BR-01), theo độ ưu tiên, hạn chót và độ khó của từng việc. Lịch chỉ thay đổi sau khi Sinh viên xác nhận (BR-03).

![Màn hình xếp lịch](prototypes/prototype-03-schedule-planner.png)

Hình 5.4: Màn hình xếp lịch

#### 5.2.4 Buổi học bị lỡ (Module TV3; U022)

Khi Sinh viên báo lỡ một khung giờ học, hệ thống đề xuất tối đa 2 khung giờ bù. Sinh viên chọn một khung để áp dụng vào lịch bằng một chạm (yêu cầu A3).

![Màn hình buổi học bị lỡ](prototypes/prototype-04-missed-session.png)

Hình 5.5: Màn hình buổi học bị lỡ

#### 5.2.5 Giờ rảnh chung của nhóm (Module TV4; U031)

Người tổ chức họp chọn tuần và thời lượng họp; hệ thống liệt kê các khung giờ có nhiều Thành viên nhóm rảnh nhất. Màn hình chỉ cho biết ai bận, ai rảnh, không hiện tên sự kiện riêng (BR-02).

![Màn hình giờ rảnh chung của nhóm](prototypes/prototype-05-common-availability.png)

Hình 5.6: Màn hình giờ rảnh chung của nhóm

#### 5.2.6 Phản hồi lời mời họp (Module TV4; U034)

Người gửi lời mời và Trưởng nhóm xem trạng thái phản hồi của từng Thành viên nhóm: Đã xác nhận, Chờ phản hồi hoặc Đã từ chối. Khi có người từ chối, buổi họp chuyển sang "Chưa đủ người" và hiện nút "Chọn giờ khác".

![Màn hình phản hồi lời mời họp](prototypes/prototype-06-meeting-responses-tracker.png)

Hình 5.7: Màn hình phản hồi lời mời họp

#### 5.2.7 Bảng Kanban của nhóm (Module TV5; U041 đến U044, U046)

Bảng có ba cột cố định: Cần làm, Đang làm và Đã xong. Thành viên nhóm tạo, chuyển, sửa thẻ và lọc thẻ theo người được giao; Trưởng nhóm giao thẻ cho Thành viên nhóm.

![Bảng Kanban của nhóm](prototypes/prototype-07-kanban.png)

Hình 5.8: Bảng Kanban của nhóm

#### 5.2.8 Thống kê giờ học (Module TV5; U045)

Biểu đồ tổng số giờ học của Sinh viên trong tuần, tính từ các khung giờ học đã đánh dấu "Đã học".

![Màn hình thống kê giờ học](prototypes/prototype-08-study-hours-statistics.png)

Hình 5.9: Màn hình thống kê giờ học
