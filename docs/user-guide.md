# Hướng dẫn sử dụng ứng dụng StudySync

Tài liệu này hướng dẫn chi tiết cách sử dụng 5 phân hệ chức năng của ứng dụng web **StudySync**, quy trình thực hiện hai kịch bản trình diễn thực tế trên bản chạy cục bộ và cách chuyển đổi nhanh từ môi trường Staging/Production sang môi trường cục bộ khi cần dự phòng.

- **Tài liệu vận hành và cài đặt cục bộ:** [docs/local-run-guide.md](./local-run-guide.md)
- **Bộ dữ liệu mẫu đối chiếu M4:** [samples/demo-m4/README.md](../samples/demo-m4/README.md)
- **Tài liệu triển khai Staging:** [docs/deployment.md](./deployment.md)

---

## 1. Tổng quan ứng dụng và bản đồ đường dẫn màn hình

StudySync là ứng dụng web hỗ trợ sinh viên quản lý lịch cá nhân, xếp lịch tự học theo độ ưu tiên, tìm giờ rảnh chung cho nhóm, quản lý công việc trên bảng Kanban và theo dõi thống kê học tập theo tuần. Toàn bộ thời gian nhập vào và hiển thị trên giao diện tuân theo múi giờ Việt Nam (`Asia/Ho_Chi_Minh`, UTC+7).

Bảng 1.1: Bản đồ 5 phân hệ và đường dẫn màn hình của StudySync

| Phân hệ | Mục trên thanh điều hướng | Đường dẫn màn hình | Chức năng chính |
| :--- | :--- | :--- | :--- |
| **TV1 - Tài khoản và nhóm** | `Hồ sơ cá nhân`, `Nhóm` | `/login`, `/register`, `/forgot-password`, `/reset-password`, `/verify-email`, `/profile`, `/groups`, `/invite/:token` | Đăng ký, đăng nhập (email/mật khẩu hoặc Google), xác thực email, quên và đặt lại mật khẩu, thiết lập mật khẩu cho tài khoản Google, quản lý hồ sơ, tạo nhóm, chia sẻ liên kết mời, phân quyền Trưởng nhóm và rời nhóm. |
| **TV2 - Lịch cá nhân và nạp tệp** | `Lịch` | `/calendar`, `/calendar/import` | Xem lịch tuần theo giờ hoặc theo buổi, thêm/sửa/xóa sự kiện cố định và việc cần làm, đánh dấu đã học, báo bỏ lỡ và chọn khung giờ bù trực tiếp trên lịch tuần, nạp tệp `.ics`/`.csv`, xem lịch sử và hoàn tác đợt nạp. |
| **TV3 - Xếp lịch tự động** | `Xếp lịch` | `/scheduler` | Tự động tạo khung giờ học đề xuất từ việc cần làm, xem trước và xác nhận áp dụng, báo bận đột xuất hoặc báo bỏ lỡ buổi học để nhận khung giờ bù. |
| **TV4 - Tìm giờ rảnh chung và nhắc việc** | `Giờ chung`, biểu tượng chuông thông báo | `/meetings`, `/groups/:id/meetings` | Quét giờ rảnh chung của nhóm không lộ chi tiết lịch cá nhân, gửi lời mời họp, phản hồi lời mời và xem thông báo nhắc hạn. |
| **TV5 - Bảng Kanban và thống kê** | `Kanban`, `Thống kê` | `/kanban`, `/groups/:groupId/kanban`, `/stats` | Quản lý thẻ Kanban 3 cột (`Cần làm`, `Đang làm`, `Đã xong`), giao việc theo quyền và xem thống kê giờ học tuần cùng tiến độ nhóm. |

> **Lưu ý phạm vi:** Tính năng nhập thời khóa biểu từ hình ảnh bằng Nhận dạng ký tự quang học (OCR) thuộc phạm vi hoãn. Hiện tại ứng dụng hỗ trợ nhập lịch hàng loạt qua tệp `.ics` (chuẩn RFC 5545) và tệp `.csv` (UTF-8, 10 cột chuẩn), dung lượng tối đa 5 MB mỗi tệp.

---

## 2. Hướng dẫn sử dụng từng phân hệ

### 2.1. Đăng nhập, đăng ký, khôi phục mật khẩu và hồ sơ cá nhân (TV1)

1. **Đăng nhập bằng email/mật khẩu hoặc Google (`/login`):**
   - **Bằng email và mật khẩu:** Mở địa chỉ ứng dụng (ví dụ `http://localhost:5173/login`), nhập email và mật khẩu, sau đó nhấn `Đăng nhập`. Nếu tài khoản trước đó được tạo bằng Google và chưa đặt mật khẩu, hệ thống nhắc bạn đăng nhập bằng Google hoặc vào `/profile` để thiết lập mật khẩu.
   - **Bằng tài khoản Google:** Nhấn nút `Đăng nhập bằng tài khoản Google` và chọn tài khoản Google của bạn. Nếu email chưa có trên StudySync, hệ thống tự tạo tài khoản mới và đánh dấu email đã xác minh. Nếu email đã đăng ký bằng mật khẩu và đã xác minh email, tài khoản Google được liên kết thẳng vào tài khoản hiện có (vẫn dùng được cả hai cách đăng nhập). Trường hợp email đã đăng ký nhưng chưa xác minh, hệ thống yêu cầu xác thực email trước (kèm liên kết `Gửi lại email xác thực`).
   - **Kết quả quan sát:** Sau khi đăng nhập, ứng dụng lưu phiên 7 ngày và chuyển sang màn hình Lịch cá nhân (`/calendar`). Góc phải thanh đầu trang hiện tên hiển thị của tài khoản.
2. **Đăng ký tài khoản mới và xác thực email (`/register`, `/verify-email`):**
   - **Thao tác:** Chuyển sang thẻ `Đăng ký`, nhấn `Đăng ký bằng tài khoản Google` hoặc điền họ và tên (tối đa 100 ký tự, không để trống), email hợp lệ và mật khẩu (8 đến 72 ký tự, gồm cả chữ cái và chữ số), rồi nhấn `Tạo tài khoản`.
   - **Kết quả quan sát:**
     - Nếu máy chủ chưa bật gửi email, tài khoản được tạo và chuyển thẳng vào `/calendar`.
     - Nếu máy chủ đã bật gửi email xác thực, màn hình hiện thông báo `Kiểm tra hộp thư để xác thực email` kèm hai nút `Tiếp tục vào StudySync` và `Gửi lại email xác thực`. Tài khoản chưa xác minh vẫn đăng nhập và dùng các chức năng học tập bình thường.
     - Mở liên kết trong email (có hạn 24 giờ, nên kiểm tra thêm thư mục Spam) sẽ dẫn tới `/verify-email?token=...` và đánh dấu email đã xác minh. Nếu liên kết hết hạn hoặc không hợp lệ, bạn có thể nhập email ngay tại trang `/verify-email` và nhấn `Gửi lại email xác thực`.
3. **Quên mật khẩu và đặt lại mật khẩu (`/forgot-password`, `/reset-password`):**
   - **Thao tác:** Tại `/login`, nhấn liên kết `Quên mật khẩu?`, nhập địa chỉ email đã đăng ký rồi nhấn `Gửi yêu cầu`. Mở liên kết trong hộp thư (có hạn 30 phút, nhớ kiểm tra thư mục Spam) để vào `/reset-password?token=...`, nhập `Mật khẩu mới` và `Xác nhận mật khẩu mới` (8–72 ký tự, có chữ và số), rồi nhấn `Cập nhật mật khẩu`.
   - **Kết quả quan sát:** Để tránh lộ thông tin tài khoản, trang `/forgot-password` luôn trả thông báo trung tính sau khi gửi yêu cầu. Khi đặt lại mật khẩu thành công, toàn bộ phiên đăng nhập cũ bị thu hồi và mỗi liên kết chỉ dùng một lần; nhấn `Đăng nhập ngay` để đăng nhập lại bằng mật khẩu mới.
4. **Cập nhật hồ sơ, thiết lập/đổi mật khẩu và quản lý phiên (`/profile`):**
   - **Thao tác:** Nhấn vào thẻ tên tài khoản ở góc phải thanh đầu trang để mở `/profile`.
     - Sửa tên hiển thị, số điện thoại, đường dẫn ảnh đại diện rồi nhấn `Lưu thay đổi`.
     - Nếu tài khoản đang hiện nhãn `Chưa xác minh`, bạn có thể nhấn `Gửi lại email xác thực` ngay dưới ô Email.
     - Với tài khoản tạo từ Google chưa có mật khẩu: màn hình hiển thị khung `Thiết lập mật khẩu`. Nhập `Mật khẩu mới` và `Xác nhận mật khẩu mới` rồi nhấn `Thiết lập mật khẩu` để có thể đăng nhập song song bằng cả Google lẫn email/mật khẩu (phiên hiện tại được cấp mới để bạn không bị thoát ra ngoài).
     - Với tài khoản đã có mật khẩu: màn hình hiển thị khung `Đổi mật khẩu`. Ngoài ra có nút `Đăng xuất khỏi tất cả thiết bị` và `Đăng xuất`.
   - **Kết quả quan sát:** Tên hiển thị cập nhật ngay trên thanh đầu trang. Khi đổi mật khẩu hoặc chọn `Đăng xuất khỏi tất cả thiết bị`, các phiên đăng nhập cũ trên trình duyệt khác bị thu hồi ngay và yêu cầu đăng nhập lại.

### 2.2. Quản lý nhóm và liên kết mời (TV1)

- **Đường dẫn:** `/groups` và `/invite/:token`.
- **Thao tác:**
  1. Trên thanh điều hướng chọn `Nhóm` (`/groups`).
  2. Nhấn `Tạo nhóm mới`, nhập tên nhóm (tối đa 100 ký tự) và xác nhận để tạo nhóm (người tạo tự động là Trưởng nhóm).
  3. Chọn một nhóm trong danh sách bên trái để xem chi tiết nhóm ở khung bên phải: số lượng thành viên, vai trò (`Trưởng nhóm` / `Thành viên`), các liên kết mở nhanh `Giờ chung` và `Kanban`.
  4. Với vai trò Trưởng nhóm: nhấn `Lấy liên kết mời` để hiển thị liên kết dạng `/invite/<token>`, sau đó dùng nút `Sao chép` để gửi cho thành viên khác tham gia (hoặc `Tạo lại liên kết` khi cần đổi mã mới); có thể chuyển quyền Trưởng nhóm cho thành viên khác hoặc rời nhóm.
- **Kết quả quan sát:**
  - Danh sách thành viên hiển thị họ tên và vai trò nhưng không lộ địa chỉ email hay chi tiết lịch riêng của từng thành viên.
  - Khi thành viên mở đường dẫn `/invite/:token` và nhấn xác nhận tham gia, số lượng thành viên tăng lên và nhóm xuất hiện trong `/groups`.

### 2.3. Lịch cá nhân, việc cần làm và nạp tệp lịch (TV2)

- **Đường dẫn:** `/calendar` và `/calendar/import`.
- **Thao tác trên Lịch tuần (`/calendar`):**
  1. Dùng nút `Hôm nay` cùng hai nút mũi tên `Tuần trước` / `Tuần sau` để chọn tuần cần xem; chuyển đổi chế độ hiển thị theo giờ (`07:00-22:00`) hoặc theo buổi; dùng bộ lọc danh mục (`Tất cả`, `Lớp học`, `Lịch thi`, `Việc cần làm`, `Giờ học`, `Làm thêm`, `Họp nhóm`, `Khác`).
  2. Nhấn `+ Thêm việc` rồi chọn thẻ `Sự kiện cố định` (nhập tiêu đề tối đa 200 ký tự, chọn loại `Lớp học`, `Lịch thi`, `Làm thêm`, `Khác`, chọn ngày giờ bắt đầu và kết thúc, địa điểm, ghi chú) hoặc giữ ở thẻ `Việc cần làm` (tiêu đề, hạn chót bắt buộc, độ ưu tiên, độ khó, thời lượng ước tính - nếu để trống hệ thống mặc định `1 giờ`).
  3. Nhấn trực tiếp vào một sự kiện cố định hoặc khung giờ học trên lưới lịch tuần để mở hộp thoại chi tiết:
     - Với sự kiện cố định hoặc việc cần làm: xem, chỉnh sửa hoặc xóa.
     - Với khung giờ học ở trạng thái `Đã xếp` và đã đến giờ bắt đầu (không bị gắn nhãn `Cần xếp lại`): nhấn `Đánh dấu đã học` để ghi nhận hoàn thành, hoặc nhấn `Báo bỏ lỡ & tìm giờ bù` ngay trong hộp thoại chi tiết (nếu việc gắn với buổi học chưa hoàn thành và chưa bị xóa) để mở trực tiếp hộp thoại `Xem trước thay đổi` và chọn 1 trong tối đa 2 khung giờ bù mà không cần chuyển sang `/scheduler`.
     - Với khung giờ học đã ở trạng thái `Bỏ lỡ` (và việc gốc vẫn còn mở): nhấn vào buổi học rồi chọn `Tìm khung giờ bù` để tìm lại khung bù ngay trên `/calendar`.
- **Kết quả quan sát trên `/calendar`:**
  - Nếu sự kiện cố định mới chồng thời gian với sự kiện cố định đã có, hệ thống vẫn lưu và hiển thị thông báo cảnh báo trùng lịch. Hai sự kiện nối tiếp nhau (ví dụ kết thúc `09:00` và bắt đầu `09:00`) không bị báo trùng.
  - Khi đánh dấu `Đã học` cho một khung giờ học, trạng thái chuyển sang `Đã học` và thời lượng của khung đó được cộng vào màn hình Thống kê (`/stats`).
  - Khi báo bỏ lỡ trực tiếp trên `/calendar`: nếu có khung bù, `Khung giờ bù 1` được chọn sẵn để chốt trong 1 chạm (`Chấp nhận thay đổi`), hoặc chọn `Khung giờ bù 2` rồi xác nhận; nếu bấm `Hủy bỏ`, buổi cũ giữ trạng thái `Bỏ lỡ` và lịch tuần không thêm khung mới. Nếu lịch kín không còn khung bù trước hạn chót, hệ thống đóng hộp thoại chi tiết, hiện thông báo rõ lý do và giữ trạng thái `Bỏ lỡ`.
- **Thao tác nạp tệp hàng loạt (`/calendar/import`):**
  1. Từ `/calendar`, nhấn nút `Nhập lịch` (hoặc truy cập trực tiếp `/calendar/import`).
  2. Chọn hoặc kéo thả tệp `.ics` hoặc `.csv` (dung lượng tối đa 5 MB). Có thể xem mẫu định dạng `.ics` / `.csv` hoặc tải tệp mẫu ngay trên trang.
  3. Nhấn nút `Tải lên và nạp thời khóa biểu`.
- **Kết quả quan sát trên `/calendar/import`:**
  - Tệp hợp lệ: trang giữ nguyên tại `/calendar/import`, hiển thị số sự kiện đã nạp thành công (kèm cảnh báo trùng giờ nếu có) và nút `Xem trên lịch tuần` để bạn bấm quay về `/calendar` kiểm tra các sự kiện mới theo giờ Việt Nam (UTC+7).
  - Tệp vượt quá 5 MB: hệ thống từ chối và báo vượt giới hạn dung lượng.
  - Tệp sai định dạng hoặc có bất kỳ dòng nào không hợp lệ (ví dụ giờ kết thúc trước giờ bắt đầu): hệ thống từ chối toàn bộ tệp (không lưu sự kiện nào vào cơ sở dữ liệu) và liệt kê tối đa 20 dòng lỗi đầu tiên kèm số dòng và lý do.
- **Xem lịch sử và hoàn tác đợt nạp tệp (`/calendar/import`):**
  1. Kéo xuống mục `Lịch sử tệp đã nạp` ngay bên dưới khung tải tệp. Danh sách hiển thị tối đa 20 đợt nạp gần nhất (mới nhất lên trên, theo giờ Việt Nam UTC+7), kèm nút `Làm mới`.
  2. Mỗi dòng ghi rõ định dạng (`.ics` hoặc `.csv`), tên tệp, dung lượng, thời điểm nhập, số sự kiện ban đầu (`Ban đầu`) và số sự kiện hiện còn trên lịch (`Hiện còn`).
  3. Để gỡ toàn bộ sự kiện của một đợt nạp nhầm, nhấn `Hoàn tác` (hoặc `Xóa lịch sử` nếu đợt đó đã không còn sự kiện nào trên lịch). Trong hộp thoại xác nhận (`Hoàn tác đợt nhập?`), kiểm tra lại tên tệp và số sự kiện sẽ bị gỡ rồi nhấn `Xác nhận hoàn tác` (hoặc `Hủy`).
  4. **Kết quả quan sát:** Toàn bộ sự kiện cố định hiện còn thuộc đợt nạp đó (kể cả sự kiện bạn đã sửa thủ công sau khi nạp) và các thông báo nhắc lịch chưa đọc của chúng được xóa sạch, không ảnh hưởng tới sự kiện nhập tay hay các đợt nạp khác. Thanh thông báo kết quả hiện kèm liên kết mở nhanh `kiểm tra lại lịch tuần` hoặc `tự động xếp lịch`.

### 2.4. Xếp lịch tự động và tái xếp lịch đột xuất (TV3)

- **Đường dẫn:** `/scheduler`.
- **Luồng 1 - Tự động đề xuất lịch học:**
  1. **Thao tác:** Mở mục `Xếp lịch` (`/scheduler`), kiểm tra danh sách việc cần làm đang chờ xếp, sau đó nhấn `Đề xuất xếp lịch`.
  2. **Kết quả quan sát:** Hệ thống tính toán và hiển thị các khung giờ học đề xuất trong phạm vi 7 ngày tới, không đè lên sự kiện cố định nào. Ở giai đoạn xem trước này, lịch tuần `/calendar` chưa hề thay đổi.
  3. **Thao tác xác nhận:** Nhấn `Xác nhận áp dụng lịch` để lưu các khung giờ học vào lịch tuần, hoặc nhấn `Hủy đề xuất` để giữ nguyên lịch hiện tại.
  4. **Kết quả quan sát:** Sau khi nhấn `Xác nhận áp dụng lịch`, giao diện báo số khung đã lưu và các khung giờ học xuất hiện tại `/calendar` với trạng thái `Đã xếp`.
- **Luồng 2 - Báo việc phát sinh (Báo bận đột xuất hoặc Bỏ lỡ buổi học):**
  1. **Thao tác:** Trên `/scheduler`, nhấn nút `Báo việc phát sinh` (riêng thao tác báo bỏ lỡ buổi học cũng có thể bấm trực tiếp trên từng khung giờ học ở `/calendar` theo mục 2.3).
  2. Chọn một trong hai nhánh:
     - `Báo bận đột xuất`: nhập tiêu đề, ngày giờ khoảng bận mới rồi gửi. Hệ thống lưu ngay khoảng bận vào lịch cố định và tính đề xuất tái xếp lịch cho các khung giờ học bị ảnh hưởng.
     - `Bỏ lỡ buổi học`: chọn buổi học đã đến giờ bắt đầu trong danh sách rồi nhấn `Ghi nhận bỏ lỡ và xem khung bù`. Hệ thống chuyển trạng thái buổi cũ sang `Bỏ lỡ` và mở hộp thoại `Xem trước thay đổi`.
  3. **Kết quả quan sát:** Hộp thoại `Xem trước thay đổi` hiển thị buổi cũ bị gạch ngang (`Buổi đã lỡ`) và đề xuất tối đa 2 khung giờ bù ở 2 ngày khác nhau không trùng sự kiện cố định. Khung giờ bù 1 được chọn sẵn.
  4. **Thao tác xác nhận:**
     - Để dùng `Khung giờ bù 1`: nhấn trực tiếp nút `Chấp nhận thay đổi` (thao tác 1 chạm).
     - Để chuyển sang `Khung giờ bù 2`: chọn ô chọn `Khung giờ bù 2`, sau đó nhấn `Chấp nhận thay đổi`.
     - Để không thêm khung bù: nhấn `Hủy bỏ` (buổi cũ vẫn giữ trạng thái `Bỏ lỡ`, không thêm khung mới vào lịch tuần).

### 2.5. Tìm giờ rảnh chung, gửi lời mời họp và nhắc việc (TV4)

- **Đường dẫn:** `/meetings` hoặc `/groups/:id/meetings`.
- **Thao tác:**
  1. Chọn mục `Giờ chung` trên thanh điều hướng (hoặc nhấn liên kết `Giờ chung` từ trang `/groups`).
  2. Chọn nhóm cần họp, dùng hai nút mũi tên `<` / `>` cạnh `Tuần <số>` (hoặc nhập `Từ ngày` / `Đến ngày` trong tối đa 7 ngày), chọn thời lượng họp (ví dụ `60 phút`) và nhấn `Tìm giờ họp`.
  3. Trên lưới mật độ giờ rảnh chung, chọn một khung giờ có đủ số thành viên rảnh (ví dụ `5/5 thành viên rảnh`).
  4. Nhấn `Gửi lời mời họp` ở cột phải để mở hộp thoại `Gửi lời mời họp nhóm`, nhập tiêu đề cuộc họp (ví dụ `Họp đồ án tuần này`), địa điểm hoặc liên kết họp trực tuyến, ghi chú và nhấn `Xác nhận gửi lời mời`.
  5. Với vai trò thành viên được mời: mở `/meetings` (hoặc `/groups/:id/meetings`), chuyển sang thẻ `Lời mời chờ phản hồi`, nhấn `Chấp nhận` hoặc `Từ chối`.
  6. Kiểm tra thông báo nhắc việc: nhấn biểu tượng hình chuông ở góc phải thanh đầu trang để xem danh sách thông báo sắp đến hạn (trước 24 giờ và 1 giờ) và đánh dấu đã đọc.
- **Kết quả quan sát:**
  - Lưới giờ rảnh chung chỉ hiển thị số người rảnh/bận và danh sách tên người bận, tuyệt đối không hiển thị tên sự kiện riêng tư, địa điểm cá nhân hay email của thành viên khác.
  - Sau khi Trưởng nhóm gửi lời mời, đề xuất hiển thị `1/5 đã xác nhận` (Trưởng nhóm mặc định đã xác nhận).
  - Sau khi thành viên bấm `Chấp nhận`, thông báo xác nhận xuất hiện, buổi họp tự động hiển thị trên lịch tuần (`/calendar`) của thành viên đó và danh sách `Xem phản hồi` của Trưởng nhóm tăng số người đã xác nhận lên `2/5`.

### 2.6. Bảng Kanban nhóm và thống kê giờ học tuần (TV5)

- **Đường dẫn:** `/kanban` (hoặc `/groups/:groupId/kanban`) và `/stats`.
- **Thao tác trên Bảng Kanban (`/kanban`):**
  1. Chọn nhóm làm việc ở thanh chọn nhóm.
  2. Nhấn `Tạo thẻ` để mở hộp thoại `Tạo thẻ công việc mới`, nhập `Tên thẻ công việc` (tối đa 200 ký tự) và `Hạn chót`, sau đó lưu thẻ.
  3. Để giao việc, Trưởng nhóm bấm vào thẻ vừa tạo để mở chi tiết thẻ và chọn `Người thực hiện` (hoặc `Bỏ giao`). Người tạo thẻ hoặc Trưởng nhóm được sửa tên, sửa hạn chót hoặc xóa thẻ; mọi thành viên trong nhóm đều có quyền chuyển cột trạng thái.
  4. Kéo thả thẻ hoặc dùng menu chuyển cột trên từng thẻ để di chuyển giữa 3 cột: `Cần làm`, `Đang làm`, `Đã xong`.
  5. Dùng bộ lọc để lọc theo từng thành viên, lọc các thẻ `Chưa giao`, hoặc tìm theo từ khóa.
- **Kết quả quan sát trên `/kanban`:** Thẻ di chuyển đúng cột, số lượng thẻ trên tiêu đề từng cột cập nhật ngay và giữ nguyên trạng thái sau khi tải lại trang.
- **Thao tác trên Thống kê (`/stats`):**
  1. Chọn mục `Thống kê` trên thanh điều hướng (`/stats`).
  2. Chọn tuần muốn xem bằng các nút `Tuần trước`, `Tuần hiện tại` (hoặc `Về tuần hiện tại`), `Tuần sau` và chọn nhóm để đối chiếu tiến độ Kanban.
- **Kết quả quan sát trên `/stats`:** Hiển thị tổng thời lượng đã học trong tuần (chỉ tính các khung trạng thái `Đã học`, không cộng buổi `Bỏ lỡ`), biểu đồ cột thời lượng học theo 7 ngày trong tuần, biểu đồ tỷ trọng theo việc cần làm và thanh tiến độ thẻ Kanban có hạn hoàn thành trong tuần đang chọn của nhóm.

---

## 3. Kiểm chứng hai kịch bản trình diễn chuẩn trên bản cục bộ (đối chiếu Issue #257)

Trước khi thực hiện, bảo đảm đã khởi động backend (`http://localhost:3000`), frontend (`http://localhost:5173`) và chạy `npm run demo:seed` trên CSDL cục bộ `studysync_demo` theo [docs/local-run-guide.md](./local-run-guide.md).

**Chuẩn bị 2 phiên trình duyệt song song** (để không phải đăng xuất qua lại):
- **Cửa sổ 1 (Trình duyệt thường):** Đăng nhập bằng tài khoản Trưởng nhóm `Nguyễn Minh Quân` (`demo.m4.leader@studysync-demo.example.com`).
- **Cửa sổ 2 (Cửa sổ ẩn danh):** Đăng nhập bằng tài khoản Thành viên A / An `Trần Bảo An` (`demo.m4.an@studysync-demo.example.com`).
- Mật khẩu cục bộ dùng chung lấy từ biến `DEMO_USER_PASSWORD` trong `backend/.env` (mặc định cục bộ được ghi trong `backend/.env.example`).

### 3.1. Tình huống 1 - Nhóm 5 người chốt giờ họp đồ án

Bảng 3.1: Các bước thực hiện và kết quả quan sát cho Tình huống 1 trên bản cục bộ

| Bước | Cửa sổ & Người thao tác | Đường dẫn màn hình | Thao tác thực hiện | Kết quả quan sát kỳ vọng |
| :---: | :--- | :--- | :--- | :--- |
| 1 | Cửa sổ 1 - `Nguyễn Minh Quân` | `/groups` | Chọn nhóm `Nhóm Đồ Án 04 - Demo` ở danh sách nhóm. | Khung chi tiết hiển thị đủ 5 thành viên (1 Trưởng nhóm, 4 Thành viên) và không lộ email hay lịch cá nhân. |
| 2 | Cửa sổ 2 - `Trần Bảo An` | `/calendar/import` -> `/calendar` | Chọn tệp `samples/demo-local/02_member_a_baoan_live.ics` (hoặc bản `.csv` tương ứng) vừa được sinh theo tuần mục tiêu `W1`, nhấn `Tải lên và nạp thời khóa biểu`, nhấn `Xem trên lịch tuần`, sau đó chuyển sang `Tuần sau` trên `/calendar`. | Thông báo nạp thành công 6 sự kiện tại `/calendar/import` (và ghi nhận 1 đợt mới trong `Lịch sử tệp đã nạp`). Lịch `Tuần sau` (`W1`) hiển thị đủ 6 sự kiện đúng múi giờ Việt Nam (gồm cả mốc biên `07:00-08:30` và `20:30-22:00` ngày Thứ Năm). *(Lưu ý cuối tuần: nếu seed vào Thứ Bảy hoặc Chủ Nhật, một phần lịch Tình huống 2 rơi sang Thứ Hai/Thứ Ba của `W1` nên hệ thống sẽ hiện cảnh báo trùng giờ mềm và vẫn lưu đủ 6 sự kiện.)* |
| 3 | Cửa sổ 1 - `Nguyễn Minh Quân` | `/groups/:id/meetings` | Nhấn liên kết `Giờ chung` từ trang nhóm (hoặc mở mục `Giờ chung`), chọn nhóm `Nhóm Đồ Án 04 - Demo`, bấm mũi tên `>` sang tuần kế tiếp (`W1`), chọn thời lượng `60 phút` rồi bấm `Tìm giờ họp`. | Hệ thống hiển thị danh sách khung rảnh hoàn toàn `5/5 thành viên rảnh` (ví dụ sáng Thứ Tư `07:00-13:30`). Tuyệt đối không xuất hiện các chuỗi riêng tư (`Khám nha sĩ`, `Ca làm thêm`, `Khám sức khỏe`, `Học gia sư`, `phỏng vấn kín`). |
| 4 | Cửa sổ 1 - `Nguyễn Minh Quân` | `/groups/:id/meetings` | Chọn khung `09:00-10:00` sáng Thứ Tư tuần `W1`, nhấn `Gửi lời mời họp` ở cột phải, nhập tiêu đề `Họp đồ án tuần này`, rồi nhấn `Xác nhận gửi lời mời` trong hộp thoại `Gửi lời mời họp nhóm`. | Đề xuất họp mới xuất hiện ở trạng thái chờ phản hồi với bộ đếm `1/5 đã xác nhận` (`Đã xác nhận: 1`, `Chờ phản hồi: 4`). |
| 5 | Cửa sổ 2 - `Trần Bảo An` | `/meetings` | Mở mục `Giờ chung`, chọn thẻ `Lời mời chờ phản hồi (1)` và nhấn nút `Chấp nhận`. | Hệ thống báo đã xác nhận tham gia, bộ đếm lời mời chờ về `0`, đồng thời buổi `Họp đồ án tuần này` (`09:00-10:00` Thứ Tư tuần `W1`) tự động hiển thị trên `/calendar` của An. |
| 6 | Cửa sổ 1 - `Nguyễn Minh Quân` | `/groups/:id/meetings` | Tải lại trang và nhấn `Xem phản hồi` trên đề xuất `Họp đồ án tuần này`. | Bộ đếm cập nhật thành `Đã xác nhận: 2`, `Chờ phản hồi: 3`; hộp thoại phản hồi ghi nhận `Trần Bảo An - Đã xác nhận`, không lộ email và không lộ lịch riêng. |

### 3.2. Tình huống 2 - An lỡ buổi ôn thi và xác nhận khung giờ bù

Bảng 3.2: Các bước thực hiện và kết quả quan sát cho Tình huống 2 trên bản cục bộ

| Bước | Cửa sổ & Người thao tác | Đường dẫn màn hình | Thao tác thực hiện | Kết quả quan sát kỳ vọng |
| :---: | :--- | :--- | :--- | :--- |
| 1 | Cửa sổ 2 - `Trần Bảo An` | `/calendar` | Mở Lịch cá nhân ở tuần hiện tại (`W0`). | Hiển thị buổi `Ôn thi Cơ sở dữ liệu` (45 phút, đã qua giờ bắt đầu) cùng các sự kiện cố định của An (lớp học, thi giữa kỳ, ca làm thêm tối) và 1 buổi `Đọc trước chương Quy hoạch động` ở trạng thái `Đã học`. *(Lưu ý cuối tuần: nếu seed vào Thứ Bảy hoặc Chủ Nhật, một phần hoặc toàn bộ 6 sự kiện cố định tại `D + 1` và `D + 2` sẽ hiển thị ở đầu tuần `W1` khi chuyển sang `Tuần sau`, trong khi buổi cần báo lỡ vẫn nằm trong `W0`.)* |
| 2 | Cửa sổ 2 - `Trần Bảo An` | `/scheduler` (hoặc trực tiếp trên `/calendar`) | Chuyển sang mục `Xếp lịch`, nhấn `Báo việc phát sinh`, chọn `Bỏ lỡ buổi học`, chọn buổi `Ôn thi Cơ sở dữ liệu`, nhấn `Ghi nhận bỏ lỡ và xem khung bù` *(hoặc bấm trực tiếp buổi `Ôn thi Cơ sở dữ liệu` trên `/calendar` rồi nhấn `Báo bỏ lỡ & tìm giờ bù`)*. | Hệ thống chỉ cho báo lỡ buổi đã đến giờ bắt đầu và mở hộp thoại `Xem trước thay đổi`. |
| 3 | Cửa sổ 2 - `Trần Bảo An` | `/scheduler` hoặc `/calendar` (Hộp thoại `Xem trước thay đổi`) | Quan sát danh sách đề xuất trong hộp thoại. | Buổi cũ bị gạch ngang (`Buổi đã lỡ`). Hệ thống đề xuất đúng 2 khung giờ bù (45 phút) ở 2 ngày khác nhau, không trùng bất kỳ sự kiện cố định nào của An. `Khung giờ bù 1` được chọn sẵn. Trước khi bấm chấp nhận, lịch tuần `/calendar` chưa thêm khung mới. |
| 4 | Cửa sổ 2 - `Trần Bảo An` | `/scheduler` hoặc `/calendar` (Hộp thoại `Xem trước thay đổi`) | Chọn trực tiếp `Chấp nhận thay đổi` để xác nhận 1 chạm `Khung giờ bù 1`, hoặc chạm chọn `Khung giờ bù 2` rồi nhấn `Chấp nhận thay đổi`. | Hệ thống lưu đúng 1 khung giờ bù đã chọn, loại bỏ khung còn lại và hiển thị thông báo áp dụng lịch mới thành công. |
| 5 | Cửa sổ 2 - `Trần Bảo An` | `/calendar` và `/stats` | Kiểm tra lại lưới lịch tuần trên `/calendar`, nhấn vào buổi cũ để xem hộp thoại chi tiết, sau đó mở `/stats`. | Khung giờ bù hiển thị đúng vị trí đã chọn trên lịch tuần. Buổi cũ giữ nguyên trạng thái `Bỏ lỡ` và không bị cộng vào tổng thời lượng học trên `/stats` (chỉ tính `60 phút` từ buổi `Đã học`). |

---

## 4. Chuyển đổi từ URL đang dùng (Staging/Production) sang bản chạy cục bộ

Khi đang trình bày trên môi trường đám mây (`https://studysync-frontend-zeta.vercel.app`) mà gặp sự cố mất mạng hội trường, máy chủ Render khởi động chậm hoặc dịch vụ đám mây gián đoạn, thực hiện chuyển sang bản chạy cục bộ theo quy trình dưới đây.

### 4.1. Quy tắc đổi URL và xử lý phiên đăng nhập

1. **Giữ nguyên phần đường dẫn sau tên miền**, chỉ thay phần tên miền gốc:
   - Staging/Production: `https://studysync-frontend-zeta.vercel.app/<duong-dan>`
   - Bản chạy cục bộ: `http://localhost:5173/<duong-dan>`
2. **Xác nhận backend cục bộ đang hoạt động:** Kiểm tra `http://localhost:3000/health` trả về `200 OK` với `{"status":"ok","database":"connected",...}` (xem bước khởi động tại [docs/local-run-guide.md](./local-run-guide.md)).
3. **Đăng nhập lại trên cửa sổ cục bộ:** Trình duyệt tách biệt `localStorage` theo từng nguồn gốc (origin), nên token đăng nhập của Vercel không dùng chung với `http://localhost:5173`. Nên mở sẵn 2 cửa sổ đã đăng nhập sẵn tại `http://localhost:5173` trước giờ trình bày để chuyển tab trong dưới 5 giây.

### 4.2. Bảng điểm tiếp tục tương ứng khi chuyển sang bản cục bộ

Bảng 4.1: Điểm tiếp tục tương ứng khi chuyển từ URL đang dùng sang bản chạy cục bộ

| Ngữ cảnh đang dừng ở Staging/Production | URL cục bộ cần mở | Hành động tiếp tục ngay trên bản cục bộ |
| :--- | :--- | :--- |
| Chưa đăng nhập hoặc vừa xong phần giới thiệu | `http://localhost:5173/login` | Đăng nhập Cửa sổ 1 (`Nguyễn Minh Quân`) và Cửa sổ 2 (`Trần Bảo An`), bắt đầu từ bước 1 Tình huống 1. |
| Đang ở **Tình huống 1 - Bước 1 hoặc 2** (xem nhóm / nạp tệp `.ics` của Thành viên A) | Cửa sổ 1: `http://localhost:5173/groups`<br>Cửa sổ 2: `http://localhost:5173/calendar/import` | Dữ liệu seed cục bộ đã có sẵn nhóm 5 người và lịch của 4 thành viên ở tuần `W1`; Thành viên A nạp trực tiếp tệp `samples/demo-local/02_member_a_baoan_live.ics` để tiếp tục ngay. |
| Đang ở **Tình huống 1 - Bước 3 đến 6** (tìm giờ họp, gửi và chấp nhận lời mời) | Cửa sổ 1: `http://localhost:5173/meetings`<br>Cửa sổ 2: `http://localhost:5173/meetings` | Nếu Thành viên A chưa nạp tệp ở local thì nạp nhanh tệp `.ics` mất dưới 5 giây (hoặc tìm ngay trên 4 thành viên đã có lịch), chuyển mũi tên `>` sang tuần kế tiếp (`W1`), bấm `Tìm giờ họp`, chọn `09:00-10:00` Thứ Tư rồi nhấn `Gửi lời mời họp` -> `Xác nhận gửi lời mời`. |
| Đang ở **Tình huống 2 - Bước 1 đến 5** (An báo lỡ buổi ôn thi và chọn giờ bù) | Cửa sổ 2: `http://localhost:5173/calendar` -> `http://localhost:5173/scheduler` | Dữ liệu seed cục bộ đã đặt sẵn buổi `Ôn thi Cơ sở dữ liệu` ở trạng thái sẵn sàng báo lỡ; mở thẳng `/scheduler` -> `Báo việc phát sinh` -> `Bỏ lỡ buổi học` để tiếp tục ngay. |
| Đang giới thiệu **Bảng Kanban hoặc Thống kê (TV5)** | Cửa sổ 1: `http://localhost:5173/kanban` và `http://localhost:5173/stats` | Bảng Kanban đã có sẵn 6 thẻ đủ 3 cột (`2 Cần làm`, `2 Đang làm`, `2 Đã xong`); trang Thống kê đã có sẵn dữ liệu giờ học tuần `W0` (`120 phút` của Quân, `60 phút` của An). |
| Cần chạy lại toàn bộ từ trạng thái ban đầu | Chạy `npm run demo:reset` trong thư mục `backend/` | Khôi phục toàn bộ CSDL `studysync_demo` về đúng trạng thái đầu trong dưới 1 giây, sau đó tải lại trang (F5) trên cả 2 cửa sổ trình duyệt. |
