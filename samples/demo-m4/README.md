# Bộ Dữ Liệu Giả và Biên Bản Chạy Thử Demo Giai Đoạn 2 (M4) – StudySync Staging v0.3

- **Mã công việc:** GitHub Issue #258
- **Kịch bản tham chiếu:** Issue #257 (`[StudySync] Kịch bản Demo M4`), Template 14 (`[StudySync] Templates`)
- **Người thực hiện:** Đào Ngọc Hưng (`@Neqqipy`)
- **Người review:** Trịnh Nguyễn Huỳnh Nhi (`@HuynhNhi-311`)
- **Môi trường chạy thử:** StudySync Staging `v0.3`
  - Frontend: `https://studysync-frontend-zeta.vercel.app`
  - Backend: `https://studysync-backend-staging.onrender.com`
- **Ngày chạy thử thực tế:** 15/12/2026 (múi giờ `Asia/Ho_Chi_Minh`, `UTC+7`)

---

## 1. Nguyên Tắc Dữ Liệu Giả (Tuân Thủ Mục 4.9 & Template 14)

1. Toàn bộ tài khoản, họ tên, địa chỉ email (`@studysync-demo.example.com`), tên môn học, phòng học, ca làm thêm và sự kiện cá nhân đều là **dữ liệu giả lập 100%**, không sử dụng thời khóa biểu thật của sinh viên.
2. Tách biệt rạch ròi khung thời gian giữa 2 tình huống để tài khoản `Trần Bảo An` có thể phục vụ đồng thời vai Thành viên A (Tình huống 1) và vai An (Tình huống 2) mà không gây xung đột trạng thái:
   - **Tình huống 1 (Họp nhóm 5 người):** Tuần 52 (`21/12/2026 – 27/12/2026`).
   - **Tình huống 2 (An lỡ buổi ôn thi):** Tuần 51 (`14/12/2026 – 20/12/2026`).
3. Mọi tệp `.ics` tuân thủ chuẩn **RFC 5545** (ngắt dòng `CRLF \r\n`, mã hóa UTF-8, `TZID=Asia/Ho_Chi_Minh`). Mọi tệp `.csv` tuân thủ đúng 10 cột chuẩn của US-15 và có **UTF-8 BOM (`\uFEFF`)**.

---

## 2. Danh Sách 5 Tài Khoản Giả và Nhóm Mẫu Trên Staging

Mật khẩu dùng chung cho cả 5 tài khoản giả trên Staging đã được đổi mới và lưu nội bộ tại Google Drive chung của nhóm (không ghi mật khẩu vào kho mã nguồn công khai và mô tả PR để tránh người ngoài thay đổi dữ liệu demo).

| Vai trò trong Demo | Họ tên hiển thị | Email đăng nhập (giả lập) | Tệp lịch Tình huống 1 (Tuần 52) | Trạng thái trên Staging |
| :--- | :--- | :--- | :--- | :--- |
| Trưởng nhóm | Nguyễn Minh Quân | `demo.m4.leader@studysync-demo.example.com` | `scenario1/01_leader_minhquan.ics` | Đã nạp sẵn (4 sự kiện) |
| Thành viên A / An | Trần Bảo An | `demo.m4.an@studysync-demo.example.com` | `scenario1/02_member_a_baoan_live.ics` | Dùng để nạp trực tiếp (6 sự kiện) + đã có lịch Tình huống 2 |
| Thành viên 2 | Lê Thanh Bình | `demo.m4.binh@studysync-demo.example.com` | `scenario1/03_member_binh.ics` | Đã nạp sẵn (4 sự kiện) |
| Thành viên 3 | Phạm Khánh Chi | `demo.m4.chi@studysync-demo.example.com` | `scenario1/04_member_chi.ics` | Đã nạp sẵn (4 sự kiện) |
| Thành viên 4 | Võ Hoàng Dũng | `demo.m4.dung@studysync-demo.example.com` | `scenario1/05_member_dung.ics` | Đã nạp sẵn (4 sự kiện) |

**Nhóm đồ án đã khởi tạo sẵn trên Staging:**
- **Nhóm chính:** `Nhóm Đồ Án 04 – Demo M4` (ID: `cfcfbc1d-a991-4747-a92d-441210775634`, đủ 5 thành viên).
- **Nhóm dự phòng:** `Nhóm Đồ Án 04 – Dự phòng M4` (đủ 5 thành viên, dùng để chạy lại khi cần).

---

## 3. Cấu Trúc Thư Mục Tài Nguyên Mẫu

```text
samples/demo-m4/
├── README.md                                  # Hướng dẫn dữ liệu giả và biên bản chạy thử Staging v0.3
├── scenario1/                                 # Bộ tệp lịch giả cho Tình huống 1 (Tuần 52: 21-27/12/2026)
│   ├── 01_leader_minhquan.ics                 # Trưởng nhóm (chứa sự kiện riêng tư kiểm tra BR-02)
│   ├── 02_member_a_baoan_live.ics             # Thành viên A nạp trực tiếp (có biên đầu/cuối ngày 07:00 và 22:00)
│   ├── 02_member_a_baoan_backup.ics           # Tệp .ics dự phòng cho Thành viên A (UID độc lập)
│   ├── 02_member_a_baoan_live.csv             # Tệp .csv UTF-8 BOM tương đương (có ô phòng học trống -> Trực tuyến)
│   ├── 03_member_binh.ics                     # Thành viên 2 (chứa sự kiện riêng tư kiểm tra BR-02)
│   ├── 04_member_chi.ics                      # Thành viên 3 (chứa sự kiện riêng tư kiểm tra BR-02)
│   └── 05_member_dung.ics                     # Thành viên 4 (chứa sự kiện riêng tư kiểm tra BR-02)
├── scenario2/                                 # Bộ tệp lịch giả cho Tình huống 2 (Tuần 51: 14-20/12/2026)
│   ├── an_fixed_schedule.ics                  # 6 sự kiện cố định của An (lớp học, thi giữa kỳ, ca làm thêm tối)
│   ├── an_fixed_schedule.csv                  # Bản .csv UTF-8 BOM tương đương lịch cố định của An
│   └── edge_busy_full_no_makeup.ics           # Ca biên lịch bận kín 07:00-22:00 (16-19/12, kiểm tra NO_MAKEUP_SLOT)
└── screenshots/                               # 10 ảnh chụp màn hình dự phòng trực tiếp từ Staging v0.3
    ├── s1_01_group_5_members.png
    ├── s1_02_member_a_import_ics.png
    ├── s1_03_heatmap_5of5_br02.png
    ├── s1_04_proposal_sent_1of5.png
    ├── s1_05_member_a_accepted.png
    ├── s1_06_responses_modal_2of5_br02.png
    ├── s2_01_an_calendar_before.png
    ├── s2_03_preview_2_makeup_slots.png
    ├── s2_05_an_calendar_after_confirm.png
    └── s2_05b_missed_slot_status_modal.png
```

---

## 4. Biên Bản Chạy Thử Trực Tiếp Trên Staging v0.3 (15/12/2026)

### 4.1. Tình huống 1 – Nhóm 5 người chốt giờ họp đồ án (Đạt 6/6 bước)

| Bước | Vai trò & Thao tác thực tế | Thời gian phản hồi | Kết quả thực tế & Đối chiếu quy định nghiệp vụ | Ảnh dự phòng |
| :---: | :--- | :---: | :--- | :--- |
| 1 | Trưởng nhóm mở `/groups`, chọn `Nhóm Đồ Án 04 – Demo M4` | `0,49s` (danh sách) / `1,28s` (chi tiết) | **Đạt.** Hiển thị đủ `Thành viên (5)`: 1 Trưởng nhóm và 4 Thành viên. | `s1_01_group_5_members.png` |
| 2 | Thành viên A mở `/calendar/import`, nạp tệp `02_member_a_baoan_live.ics` và mở `/calendar` Tuần 52 | `0,94s` (nạp `.ics`) / `0,76s` (tải lịch tuần) | **Đạt.** Thông báo `Nạp thành công 6 sự kiện vào lịch cá nhân`. Toàn bộ 6 sự kiện (kể cả biên `07:00–08:30` và `20:30–22:00` ngày 24/12) hiển thị đúng múi giờ VN (`BR-07`). | `s1_02_member_a_import_ics.png` |
| 3 | Trưởng nhóm mở `/groups/:id/meetings`, chọn `Tuần sau` (Tuần 52), thời lượng `60 phút` | `1,68s` (UI) / `0,31s` (API search) | **Đạt.** Tìm được `138` khung rảnh hoàn toàn `5/5 thành viên rảnh` (ví dụ sáng Thứ Tư `23/12/2026` `07:00–13:30`). **Kiểm tra `BR-02`:** 0 chuỗi riêng tư (`Khám nha sĩ`, `Ca làm thêm`, `Khám sức khỏe`, `Học gia sư`, `phỏng vấn kín`) bị lộ trên cả DOM lẫn JSON API. | `s1_03_heatmap_5of5_br02.png` |
| 4 | Trưởng nhóm chọn khung `09:00–10:00` Thứ Tư `23/12/2026`, gửi lời mời tiêu đề `"Họp đồ án tuần này"` | `~1,5s` | **Đạt.** Đề xuất họp được tạo thành công (`Đang chờ phản hồi (1/5 đã xác nhận)`, `Đã xác nhận: 1`, `Chờ phản hồi: 4`). | `s1_04_proposal_sent_1of5.png` |
| 5 | Thành viên A mở tab `Lời mời chờ phản hồi ( 1 )`, bấm `Chấp nhận` | `1,02s` | **Đạt.** Hiển thị thông báo `Đã xác nhận tham gia buổi họp và tự động hiển thị trên lịch tuần cá nhân.`, bộ đếm cập nhật về `( 0 )`. | `s1_05_member_a_accepted.png` |
| 6 | Trưởng nhóm tải lại trang họp nhóm và mở `Xem phản hồi` | `0,46s` (trang) / `1,81s` (modal) | **Đạt.** Cập nhật `Đã xác nhận: 2`, `Chờ phản hồi: 3`. Modal ghi nhận `Trần Bảo An` – `Đã xác nhận`. **Kiểm tra `BR-02`:** Không lộ email và không lộ chi tiết lịch cá nhân trên cả DOM lẫn JSON API. | `s1_06_responses_modal_2of5_br02.png` |

### 4.2. Tình huống 2 – An lỡ buổi ôn thi và chọn khung giờ bù (Đạt 5/5 bước)

| Bước | Vai trò & Thao tác thực tế | Thời gian phản hồi | Kết quả thực tế & Đối chiếu quy định nghiệp vụ | Ảnh dự phòng |
| :---: | :--- | :---: | :--- | :--- |
| 1 | An mở `/calendar` Tuần 51 (`14–20/12/2026`) | `0,69s` | **Đạt.** Hiển thị đủ 6 sự kiện cố định và buổi `"Ôn thi Cơ sở dữ liệu"` (`21:15–22:00` Thứ Ba `15/12/2026`, đã qua giờ bắt đầu). *(Lưu ý: ảnh `s2_01_an_calendar_before.png` được chụp bổ sung ngày `17/12/2026` sau khi đã xác nhận giờ bù để hiển thị trọn khung `07:00–22:00` gồm buổi `21:15–22:00` ngày `15/12`, nên trên lưới đã có sẵn khung bù `17/12 11:30–12:15`.)* | `s2_01_an_calendar_before.png` |
| 2 | An mở `/scheduler`, bấm `Báo việc phát sinh` -> `Bỏ lỡ buổi học` -> chọn `"Ôn thi Cơ sở dữ liệu"` -> bấm `Ghi nhận bỏ lỡ và xem khung bù` | `1,92s` (`POST /api/scheduler/missed-session` `200 OK`) | **Đạt.** Hệ thống chỉ liệt kê buổi đã đến giờ bắt đầu (tự loại trừ buổi dự phòng sáng 16/12 chưa đến giờ). | — |
| 3 | Kiểm tra modal `Xem trước thay đổi` | — | **Đạt.** Buổi cũ đánh dấu `Buổi đã lỡ` (gạch ngang). Đề xuất đúng **2 khung giờ bù** ở 2 ngày khác nhau: (1) `Thứ Tư 11:30–12:15 · 16/12` và (2) `Thứ Năm 11:30–12:15 · 17/12`. **Kiểm tra `BR-01`:** Không trùng với bất kỳ sự kiện cố định nào. **Kiểm tra `BR-03`:** Chưa lưu vào lịch tuần trước khi xác nhận. *(Lưu ý: ảnh `s2_03_preview_2_makeup_slots.png` được chụp lại ngày `17/12/2026` bằng buổi dự phòng `16/12` với 2 khung giờ bù `17/12 12:15–13:15` và `18/12 07:00–08:00`, sau đó đã bấm `Hủy bỏ` để giữ nguyên lịch theo `BR-03`.)* | `s2_03_preview_2_makeup_slots.png` |
| 4 | An chọn `Khung giờ bù 2` (`Thứ Năm 11:30–12:15 · 17/12`) và bấm `Chấp nhận thay đổi` | `1,26s` (`POST /api/scheduler/confirm` `200 OK`) | **Đạt.** Hệ thống lưu đúng 1 khung đã chọn (`2026-12-17T04:30:00.000Z` – `05:15:00.000Z`) và hiển thị thông báo `Đã áp dụng lịch mới: lưu 1 khung giờ học vào lịch tuần.` | — |
| 5 | An kiểm tra `/calendar` Tuần 51 sau xác nhận | `0,22s` (API verify) | **Đạt.** Khung giờ bù hiển thị đúng tại Thứ Năm `17/12` `11:30–12:15`. Buổi cũ Thứ Ba `15/12` `21:15–22:00` vẫn giữ nguyên trạng thái `Bỏ lỡ` (hiển thị rõ trong modal chi tiết sự kiện). | `s2_05_an_calendar_after_confirm.png`, `s2_05b_missed_slot_status_modal.png` |

### 4.3. Đối chiếu thao tác xác nhận khung bù theo lưu ý của Issue #257

Theo yêu cầu đối chiếu tại Issue #257 (so sánh mô tả "xác nhận 1 chạm" ở Template 14 với hành vi thực tế trên Staging `v0.3`):
- Khi modal `Xem trước thay đổi` mở ra, hệ thống **tự động chọn sẵn** `Khung giờ bù 1` (`aria-checked="true"`).
- Nếu người dùng đồng ý với đề xuất đầu tiên, thao tác xác nhận chỉ tốn **1 chạm** (bấm trực tiếp nút `Chấp nhận thay đổi`).
- Nếu người dùng muốn chuyển sang `Khung giờ bù 2`, thao tác gồm **2 bước**: chạm chọn radio `Khung giờ bù 2` rồi bấm nút `Chấp nhận thay đổi`.
- Hai nút chân modal có nhãn chính xác là `Hủy bỏ` và `Chấp nhận thay đổi`. Cách diễn đạt hiện tại trong Kịch bản Demo M4 (#257) khớp hoàn toàn với Staging `v0.3`.

---

## 5. Kết Quả Kiểm Thử Bổ Sung Các Ca Biên Trên Staging v0.3

Bên cạnh 2 luồng chính, các trường hợp biên nghiệp vụ đã được xác minh trực tiếp qua API Staging (`E1–E6` chạy ngày `15/12/2026`; `E7` chạy bổ sung ngày `17/12/2026`):

| Mã kiểm tra | Trường hợp biên | HTTP | Thời gian | Kết quả thực tế |
| :---: | :--- | :---: | :---: | :--- |
| E1 | `POST /api/groups/:id/meeting-slots/search` kiểm tra `BR-02` và chuẩn ISO UTC `.000Z` (`BR-07`) | `200` | `310 ms` | **Đạt.** Trả về `138` khung `5/5`, định dạng `2026-12-21T05:00:00.000Z`, `0` rò rỉ dữ liệu riêng tư. |
| E2 | `GET /api/groups/:id/meeting-proposals/:id` kiểm tra bảo mật `BR-02` | `200` | `145 ms` | **Đạt.** Không chứa email hay tên sự kiện riêng tư của bất kỳ thành viên nào. |
| E3 | Gọi `POST /api/scheduler/missed-session` với buổi học **chưa đến giờ bắt đầu** (buổi dự phòng sáng 16/12) | `400` | `133 ms` | **Đạt.** Hệ thống chặn hợp lệ với thông báo `"Khung giờ học chưa đến giờ bắt đầu"`. |
| E4 | Nạp tệp `.ics` vi phạm `BR-06` (`samples/import/ics/err_E1_dtend_before_dtstart.ics`, `DTEND < DTSTART`) | `422` | `111 ms` | **Đạt.** Từ chối toàn bộ tệp (`FILE_INVALID: Thời gian kết thúc phải sau thời gian bắt đầu`), không ghi dữ liệu lỗi. |
| E5 | Nạp tệp `.csv` UTF-8 BOM (`samples/demo-m4/scenario2/an_fixed_schedule.csv`) | `200` | `173 ms` | **Đạt.** Nạp thành công đủ 6 sự kiện từ bảng tính CSV, không vỡ dấu tiếng Việt. |
| E6 | Đối chiếu toàn vẹn CSDL lịch tuần 51 của An sau xác nhận (`BR-03`, thời điểm `15/12/2026`) | `200` | `222 ms` | **Đạt.** Tại thời điểm `15/12/2026`: đúng 1 khung `missed` (`15/12 21:15`), 1 khung bù `scheduled` (`17/12 11:30`), 1 khung dự phòng `scheduled` (`16/12 07:00`). *(Cập nhật ngày `17/12/2026`: buổi dự phòng `16/12 07:00` đã chuyển sang trạng thái `missed` khi chụp lại ảnh `s2_03`, nên trạng thái hiện tại trên Staging là 2 khung `missed` và 1 khung bù `scheduled`.)* |
| E7 | Nạp `edge_busy_full_no_makeup.ics` (kín `07:00–22:00` cả 4 ngày `16–19/12`) rồi gọi `POST /api/scheduler/missed-session` (`NO_MAKEUP_SLOT`, chạy ngày `17/12/2026`) | `200` | `155 ms` | **Đạt.** Nạp 4 sự kiện (`440 ms`), API báo lỡ trả `proposal: null`, `missedSlot.status = "missed"`, kèm cảnh báo `NO_MAKEUP_SLOT: "Không còn khung giờ bù trước hạn chót"`. Đã xóa 4 sự kiện tạm ngay sau khi xác minh. |

---

## 6. Lưu Ý Vận Hành Trước Buổi Demo M4 (16/12/2026)

1. **Làm ấm Backend Render trước 5 phút:** Render Free có thể mất `~12–20 giây` ở yêu cầu đầu tiên khi khởi động lạnh (đo thực tế `/health` lần đầu: `12,6s`, các yêu cầu sau ổn định ở mức `0,11s – 1,9s`). Cần mở trước `https://studysync-backend-staging.onrender.com/health` trước khi trình bày.
2. **Giới hạn tần suất đăng nhập (`Rate Limit`):** Staging bật giới hạn `10 lượt / 15 phút / IP` cho `/api/auth/login` và `5 lượt / giờ / IP` cho `/api/auth/register`. Khi demo, mở sẵn **2 cửa sổ trình duyệt độc lập** (1 cửa sổ thường cho Trưởng nhóm, 1 cửa sổ ẩn danh cho Thành viên A / An) để không phải đăng xuất/đăng nhập nhiều lần.
3. **Trạng thái dự phòng và lưu ý hiển thị khi Demo:**
   - **Tình huống 1:** Có sẵn nhóm `Nhóm Đồ Án 04 – Dự phòng M4` (5 thành viên) và tệp `scenario1/02_member_a_baoan_backup.ics`.
   - **Tình huống 2:** Buổi dự phòng `07:00–08:00` ngày `16/12/2026` đã chuyển sang trạng thái `Bỏ lỡ` trong lần chụp lại ảnh `s2_03` ngày `17/12/2026`. Nếu còn cần chạy lại Demo Tình huống 2 trên Staging, cần tạo một việc cần làm mới với hạn chót phù hợp và chạy `auto-plan` trước giờ trình bày để có buổi `Đã xếp` đã đến giờ bắt đầu sẵn sàng báo lỡ.
   - **Nhãn loại sự kiện khi nạp từ tệp:** Các sự kiện như lịch thi giữa kỳ hoặc ca làm thêm khi nạp từ tệp `.ics`/`.csv` đang được hệ thống hiển thị mặc định với nhãn `"Lớp học"` trên giao diện lịch tuần. Người demo lưu ý điểm này khi giới thiệu màn hình lịch của An để tránh bất ngờ.
