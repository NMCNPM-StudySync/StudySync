# Đặc tả API (API Spec) – StudySync

> Khung tài liệu theo Template 7. Chủ module viết endpoint của mình, Nhi review. Mỗi endpoint mới hoặc đổi đều cập nhật file này trong cùng PR.
> Ký hiệu: `<nội dung>` là chỗ cần điền (thay cả dấu ngoặc nhọn). Xóa các ghi chú *Hướng dẫn* khi dùng thật.

## Quy ước chung

| Mục | Quy ước |
| --- | --- |
| Định dạng | REST, gửi và trả JSON, mã hóa UTF-8 |
| Tiền tố đường dẫn | `/api` |
| Xác thực | Bearer token (JWT) trong header `Authorization: Bearer <token>` |
| Thời gian | Chuỗi ISO 8601 theo UTC, ví dụ `2026-11-05T13:00:00Z`; nhận cả dạng có mili giây (`2026-11-05T13:00:00.000Z`), không nhận offset như `+07:00` và không nhận chuỗi thiếu hậu tố `Z` (trả `400 VALIDATION_ERROR`, BR-07); dữ liệu API trả về luôn có mili giây, ví dụ `2026-11-05T13:00:00.000Z`; frontend tự hiển thị giờ Việt Nam |
| Tên trường JSON | camelCase cho toàn bộ (ví dụ `dueAt`, `startsAt`, `durationMinutes`). Backend đổi qua lại với tên cột snake_case của CSDL, không đổi tên cột theo API |
| Khoảng thời gian | Đối tượng `{ "startsAt": "...", "endsAt": "..." }` (kiểu `TimeSlot` trong `docs/interval-library.md`), hai giá trị theo dòng Thời gian ở trên, hiểu theo nửa mở `[startsAt, endsAt)`. Khoảng tìm kiếm gửi lên dùng `from` và `to`, cũng nửa mở `[from, to)` |
| Định danh | `id` là chuỗi UUID, theo kiểu khóa chính của CSDL |
| Việc đã xóa (từ #57) | Khung học còn lưu khi việc gốc bị xóa thì có `taskId: null`. API không trả tên việc cũ; giao diện hiện nhãn mặc định, ví dụ "Việc đã xóa" (đã chốt ở việc 3, `#56`) |
| Quyền riêng tư (BR-02) | API dành cho nhóm chỉ trả trạng thái bận hoặc rảnh, không trả tên sự kiện |
| Dạng phản hồi | Thành công bọc kết quả trong `data`; thành công nhưng có cảnh báo (BR-01, BR-04) thì thêm `warnings` ngang hàng với `data`; lỗi dùng `error`. Mỗi phản hồi chỉ có `data` hoặc `error` (trừ `GET /health`, xem mục "Dạng phản hồi thành công"), không bao giờ có cả hai; HTTP 204 (xóa thành công) không có nội dung. Chi tiết xem các mục bên dưới. |

### Security headers và giới hạn xác thực

Mọi response của backend, gồm response lỗi, có các header `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-XSS-Protection: 0`, `Permissions-Policy` và `Content-Security-Policy`. HTTPS được kết thúc tại reverse proxy của Render.

`POST /api/auth/login` mặc định được giới hạn 10 request mỗi IP trong 15 phút; `POST /api/auth/register` mặc định được giới hạn 5 request mỗi IP trong 1 giờ; `POST /api/auth/google` có bộ đếm riêng, mặc định 10 request mỗi IP trong 15 phút; `POST /api/auth/forgot-password` và `POST /api/auth/resend-verification` mỗi endpoint một bộ đếm, mặc định 5 request mỗi IP trong 15 phút; `POST /api/auth/reset-password` và `POST /api/auth/verify-email` mỗi endpoint một bộ đếm, mặc định 10 request mỗi IP trong 15 phút. Có thể cấu hình bằng biến môi trường `AUTH_RATE_LIMIT_LOGIN_MAX`, `AUTH_RATE_LIMIT_LOGIN_WINDOW_MS`, `AUTH_RATE_LIMIT_REGISTER_MAX`, `AUTH_RATE_LIMIT_REGISTER_WINDOW_MS`, `AUTH_RATE_LIMIT_GOOGLE_MAX`, `AUTH_RATE_LIMIT_GOOGLE_WINDOW_MS`, `AUTH_RATE_LIMIT_EMAIL_MAX`, `AUTH_RATE_LIMIT_EMAIL_WINDOW_MS`, `AUTH_RATE_LIMIT_TOKEN_MAX`, `AUTH_RATE_LIMIT_TOKEN_WINDOW_MS` (xem `backend/README.md`). Khi vượt ngưỡng, API trả `429` với `{ "error": { "code": "RATE_LIMITED", "message": "Bạn đã gửi quá nhiều yêu cầu. Vui lòng thử lại sau ít phút." } }`, kèm `Retry-After` (giây) và `RateLimit-Limit`, `RateLimit-Remaining`, `RateLimit-Reset`. Bộ đếm hiện lưu trong bộ nhớ của từng tiến trình.

## Dạng phản hồi thành công

> Trạng thái: **đã chốt** (Nhi, việc "Chốt quy ước chung của API", `#56`). Lý do: một số quy định nghiệp vụ (BR-01, BR-04) cho gọi thành công nhưng kèm cảnh báo, nên cần chỗ đặt cảnh báo tách khỏi các trường của đối tượng.

Áp dụng cho mọi phản hồi thành công có nội dung (HTTP 200, 201). HTTP 204 không có nội dung, xem mục "Mã HTTP khi thành công".

**Thành công thường:**

```json
{
  "data": { }
}
```

**Thành công kèm cảnh báo (vẫn HTTP 200 hoặc 201):**

```json
{
  "data": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "title": "Ôn tập CSDL",
    "dueAt": "2026-11-08T10:00:00.000Z"
  },
  "warnings": [
    {
      "code": "DEADLINE_PASSED",
      "message": "Hạn hoàn thành đã qua so với thời điểm hiện tại (BR-04)."
    }
  ]
}
```

- `data`: nội dung chính của endpoint (đối tượng hoặc danh sách bọc trong đối tượng, ví dụ `data.slots`).
- `warnings`: chỉ có khi có cảnh báo, không trả mảng rỗng. Mỗi phần tử có dạng `{ code, message }`, có thể kèm `details` (xem mục "Mã HTTP khi thành công").
- Phản hồi lỗi (4xx, 5xx) dùng dạng riêng ở mục sau, không có `data`.
- `GET /health` kiểm tra kết nối PostgreSQL, nằm ngoài tiền tố `/api` và không yêu cầu đăng nhập. Phản hồi không bọc `data` hoặc `error`:
  - `200 OK` khi kết nối được: `{ "status": "ok", "database": "connected", "time": "2026-11-05T13:00:00.000Z" }`.
  - `503 Service Unavailable` khi mất kết nối: `{ "status": "error", "database": "disconnected", "time": "2026-11-05T13:00:00.000Z" }`. Backend ghi chi tiết lỗi vào log máy chủ.

Bảng mã cảnh báo dùng chung (đã chốt ở việc 3 – `#56`):

| Mã cảnh báo (`code`) | Quy tắc | Ý nghĩa / Khi nào trả về |
| --- | --- | --- |
| `FIXED_EVENT_OVERLAP` | BR-01 | Sự kiện cố định vừa tạo/nhập bị chồng thời gian với sự kiện cố định khác (vẫn cho lưu thành công kèm cảnh báo) |
| `DEADLINE_PASSED` | BR-04 | Việc cần làm được lưu với hạn hoàn thành (`dueAt`) đã qua so với thời điểm hiện tại |
| `MEMBER_NO_FIXED_EVENTS` | Yêu cầu 4.1 (U031) | Khi tìm giờ họp chung mà trong nhóm có thành viên chưa nhập sự kiện cố định nào trong tuần được chọn |
| `NO_TASKS_TO_SCHEDULE` | Yêu cầu 3.6 (U021) | Gọi xếp lịch khi không có việc cần làm chưa hoàn thành; không tạo đề xuất |
| `CANNOT_FIT_DEADLINE` | BR-01, yêu cầu 3.16 (U023) | Tái xếp (`replan`) nhưng có việc không đủ thời gian trống trước hạn chót; vẫn trả lượt đề xuất với phần xếp được, chi tiết ở `taskResults` |
| `NO_MAKEUP_SLOT` | BR-01, yêu cầu 3.14 (U022) | Báo lỡ nhưng không còn khung giờ bù trong 7 ngày, trước hạn chót; khung vẫn ghi nhận "Bỏ lỡ" |

## Mã HTTP khi thành công

> Bổ sung của Nhi cho Quy ước chung (việc 3, `#56`).

| Mã HTTP | Khi nào | Nội dung trả về |
| --- | --- | --- |
| 200 | Đọc, sửa, hoặc thao tác không tạo tài nguyên mới (ví dụ tìm giờ họp, đề xuất khung giờ) thành công | Dạng phản hồi thành công ở trên |
| 201 | Tạo tài nguyên mới thành công | Dạng phản hồi thành công ở trên, `data` là tài nguyên vừa tạo |
| 204 | Xóa thành công | Body rỗng, không gửi chuỗi JSON nào (không trả `{ "data": null }` hay `{ "data": {} }`) |

Phần tử của `warnings` có thể kèm `details` (tùy chọn, cùng dạng `[{ "field", "issue" }]` với `error.details`) khi cảnh báo gắn với một trường cụ thể để frontend hiện ngay tại trường nhập. Ví dụ `DEADLINE_PASSED` kèm `"details": [{ "field": "dueAt", "issue": "đã qua" }]`.

## Dạng thông báo lỗi thống nhất

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Thời lượng phải lớn hơn 0",
    "details": [{ "field": "durationMinutes", "issue": "phải lớn hơn 0" }]
  }
}
```

## Bảng mã lỗi dùng chung

| Mã HTTP | error.code | Khi nào |
| --- | --- | --- |
| 400 | VALIDATION_ERROR | Dữ liệu gửi lên sai định dạng hoặc thiếu trường bắt buộc |
| 401 | UNAUTHORIZED | Chưa đăng nhập hoặc token hết hạn |
| 403 | FORBIDDEN | Đã đăng nhập nhưng không có quyền (ví dụ không thuộc nhóm) |
| 404 | NOT_FOUND | Không tìm thấy tài nguyên |
| 409 | CONFLICT | Khung giờ do hệ thống xếp trùng lịch cố định (BR-01) hoặc dữ liệu bị trùng; hai sự kiện cố định chồng nhau (nhập tay hoặc import) không trả lỗi này mà chỉ cảnh báo |
| 413 | FILE_TOO_LARGE | File import (.ics, .csv, ảnh) vượt 5 MB, tính 1 MB = 1024 × 1024 byte (BR-05) |
| 422 | FILE_INVALID | File import sai định dạng hoặc có dòng không hợp lệ (kể cả tên việc quá 200 ký tự, BR-08); trả kèm tối đa 20 dòng lỗi đầu tiên (BR-06); với .ics báo theo sự kiện kèm số dòng bắt đầu khối VEVENT; lỗi gồm thiếu tên hoặc giờ bắt đầu, giờ kết thúc không sau giờ bắt đầu, TZID không nhận ra được, tệp không có sự kiện nào; mỗi phần tử details có dạng `{line?, issue}`: `line` bỏ trống khi lỗi cấp tệp (tệp rỗng, không có sự kiện, sai định dạng, ảnh), còn lỗi trong một VEVENT vẫn có `line` là dòng bắt đầu khối |
| 429 | RATE_LIMITED | Gửi yêu cầu đăng nhập hoặc đăng ký quá nhiều lần trong thời gian ngắn |
| 500 | INTERNAL_ERROR | Lỗi máy chủ, không lộ chi tiết kỹ thuật cho người dùng |
| 503 | FEATURE_DISABLED | Tính năng đang tắt theo cấu hình máy chủ (ví dụ `GOOGLE_AUTH_ENABLED=false`, `EMAIL_AUTH_ENABLED=false`) |

## Danh sách endpoint theo module

| Module | Phương thức và đường dẫn | Mô tả ngắn | Trạng thái |
| --- | --- | --- | --- |
| TV1 | POST /api/auth/register | Đăng ký tài khoản mới | Đã làm |
| TV1 | POST /api/auth/login | Đăng nhập hệ thống | Đã làm |
| TV1 | POST /api/auth/refresh | Làm mới token | Chưa hỗ trợ (v0.3) |
| TV1 | POST /api/auth/logout | Đăng xuất, thu hồi refresh token | Chưa hỗ trợ (v0.3) |
| TV1 | POST /api/auth/forgot-password | Yêu cầu email đặt lại mật khẩu | Đã làm (v1.1.0) |
| TV1 | POST /api/auth/reset-password | Đặt lại mật khẩu bằng liên kết trong email | Đã làm (v1.1.0) |
| TV1 | POST /api/auth/verify-email | Xác thực email bằng liên kết trong email | Đã làm (v1.1.0) |
| TV1 | POST /api/auth/resend-verification | Gửi lại email xác thực | Đã làm (v1.1.0) |
| TV1 | GET /api/users/me | Lấy thông tin tài khoản cá nhân | Đã làm |
| TV1 | PATCH /api/users/me | Cập nhật hồ sơ cá nhân | Đã làm |
| TV1 | PUT /api/auth/profile | Cập nhật hồ sơ cá nhân (họ tên, SĐT, avatar URL) | Đã làm |
| TV1 | POST /api/auth/change-password | Đổi mật khẩu và thu hồi toàn bộ phiên cũ | Đã làm |
| TV1 | POST /api/auth/logout-all | Đăng xuất khỏi tất cả thiết bị | Đã làm |
| TV1 | POST /api/auth/google | Đăng nhập hoặc tạo tài khoản bằng Google ID token | Đã làm (v1.1.0) |
| TV1 | POST /api/auth/set-password | Đặt mật khẩu lần đầu cho tài khoản tạo từ Google | Đã làm (v1.1.0) |
| TV1 | POST /api/groups | Tạo nhóm đồ án mới | Đã làm |
| TV1 | GET /api/groups | Danh sách nhóm của người dùng | Đã làm |
| TV1 | GET /api/groups/{groupId} | Chi tiết nhóm và danh sách thành viên | Đã làm |
| TV1 | GET /api/groups/{groupId}/members | Danh sách thành viên nhóm (BR-02) | Đã làm |
| TV1 | DELETE /api/groups/{groupId}/members/{userId} | Xóa thành viên khỏi nhóm | Đã làm |
| TV1 | DELETE /api/groups/{groupId} | Giải tán nhóm | Đã làm |
| TV1 | POST /api/groups/{groupId}/invite-link | Lấy hoặc tạo liên kết mời | Đã làm |
| TV1 | POST /api/groups/{groupId}/invite-link/regenerate | Tạo lại liên kết mời mới | Đã làm |
| TV1 | GET /api/invitations/{token} | Xem thông tin lời mời tham gia nhóm | Đã làm |
| TV1 | POST /api/invitations/{token}/join | Tham gia nhóm bằng liên kết mời | Đã làm |
| TV1 | PUT /api/groups/{groupId}/leader | Chuyển quyền Trưởng nhóm | Đã làm |
| TV1 | POST /api/groups/{groupId}/leave | Rời nhóm đồ án | Đã làm |
| TV2 | GET /api/events | Lấy danh sách sự kiện cố định theo khoảng thời gian | Đã làm |
| TV2 | POST /api/events | Tạo mới sự kiện cố định thủ công | Đã làm |
| TV2 | GET /api/events/{eventId} | Lấy chi tiết một sự kiện cố định | Đã làm |
| TV2 | PATCH /api/events/{eventId} | Cập nhật thông tin sự kiện cố định | Đã làm |
| TV2 | DELETE /api/events/{eventId} | Xóa sự kiện cố định | Đã làm |
| TV2 | POST /api/events/import/ics | Nạp lịch từ tệp iCalendar (.ics) | Đã làm |
| TV2 | POST /api/events/import/csv | Nạp lịch từ tệp bảng tính (.csv) | Đã làm |
| TV2 | GET /api/events/imports | Lấy lịch sử tối đa 20 đợt nạp tệp .ics/.csv gần nhất | Đã làm (v1.1.0) |
| TV2 | DELETE /api/events/imports/{importedFileId} | Hoàn tác một đợt nạp tệp .ics/.csv và xóa sự kiện thuộc đợt | Đã làm (v1.1.0) |
| TV2 | GET /api/events/export/ics | Xuất lịch cố định cá nhân ra tệp iCalendar (.ics) | Đã làm (v1.2.0) |
| TV2 | GET /api/events/export/csv | Xuất lịch cố định cá nhân ra tệp bảng tính (.csv) | Đã làm (v1.2.0) |
| TV2 | GET /api/tasks | Danh sách việc cần làm cá nhân | Đã làm |
| TV2 | POST /api/tasks | Tạo việc cần làm mới | Đã làm |
| TV2 | GET /api/tasks/{taskId} | Lấy chi tiết một việc cần làm | Đã làm |
| TV2 | PATCH /api/tasks/{taskId} | Cập nhật việc cần làm hoặc đánh dấu hoàn thành | Đã làm |
| TV2 | DELETE /api/tasks/{taskId} | Xóa việc cần làm | Đã làm |
| TV2 | GET /api/schedule/week | Xem lịch tuần tổng hợp | Đã làm |
| TV3 | POST /api/scheduler/auto-plan | Đề xuất khung giờ học | Đã làm |
| TV3 | POST /api/scheduler/confirm | Chấp nhận hoặc từ chối đề xuất, chọn khung giờ bù | Đã làm |
| TV3 | POST /api/scheduler/missed-session | Báo lỡ khung giờ học và nhận khung giờ bù | Đã làm |
| TV3 | POST /api/scheduler/replan | Đề xuất tái xếp lịch khi có việc phát sinh | Đã làm |
| TV3 | POST /api/scheduler/completed-session | Đánh dấu khung giờ học đã học xong | Đã làm |
| TV3 | POST /api/focus/sessions | Bắt đầu phiên tập trung Focus Timer / Pomodoro mới | Đã làm (v1.2.0) |
| TV3 | GET /api/focus/sessions/active | Lấy phiên tập trung đang chạy hoặc tạm dừng của tài khoản | Đã làm (v1.2.0) |
| TV3 | PATCH /api/focus/sessions/{sessionId} | Cập nhật trạng thái hoặc kết thúc phiên tập trung | Đã làm (v1.2.0) |
| TV3 | GET /api/focus/sessions | Lấy lịch sử các phiên tập trung cá nhân | Đã làm (v1.2.0) |
| TV4 | `POST /api/groups/{groupId}/meeting-slots/search` | Tìm giờ họp chung | Đã làm |
| TV4 | `POST /api/groups/{groupId}/meeting-proposals` | Tạo đề xuất buổi họp và gửi lời mời | Đã làm |
| TV4 | `GET /api/groups/{groupId}/meeting-proposals` | Danh sách đề xuất buổi họp của nhóm kèm trạng thái chung | Đã làm |
| TV4 | `GET /api/groups/{groupId}/meeting-proposals/{proposalId}` | Xem chi tiết đề xuất buổi họp và trạng thái phản hồi của từng thành viên | Đã làm |
| TV4 | `POST /api/groups/{groupId}/meeting-proposals/{proposalId}/invitations/{invitationId}/respond` | Phản hồi lời mời tham dự buổi họp | Đã làm |
| TV4 | `GET /api/users/me/meeting-invitations` | Lấy danh sách lời mời họp của tôi | Đã làm |
| TV4 | `GET /api/users/me/reminders` | Lấy danh sách nhắc việc sắp đến hạn và đã gửi | Đã làm |
| TV4 | `GET /api/notifications` | Lấy danh sách thông báo nhắc việc và số thông báo chưa đọc | Đã làm |
| TV4 | `PATCH /api/notifications/{id}/read` | Đánh dấu một thông báo là đã đọc | Đã làm |
| TV4 | `PATCH /api/notifications/read-all` | Đánh dấu toàn bộ thông báo của người dùng hiện tại là đã đọc | Đã làm |
| TV4 | `PATCH /api/groups/{groupId}/members/{userId}/meeting-permission` | Bật hoặc tắt quyền tổ chức họp của một thành viên | Đã làm |
| TV5 | `GET /api/groups/{groupId}/cards` | Danh sách và lọc thẻ Kanban | Đã làm |
| TV5 | `POST /api/groups/{groupId}/cards` | Tạo thẻ Kanban mới | Đã làm |
| TV5 | `PATCH /api/groups/{groupId}/cards/{cardId}` | Sửa tên và hạn chót thẻ Kanban | Đã làm |
| TV5 | `DELETE /api/groups/{groupId}/cards/{cardId}` | Xóa thẻ Kanban | Đã làm |
| TV5 | `PATCH /api/groups/{groupId}/cards/{cardId}/status` | Chuyển cột trạng thái thẻ Kanban | Đã làm |
| TV5 | `PATCH /api/groups/{groupId}/cards/{cardId}/assignee` | Giao hoặc bỏ giao thẻ Kanban | Đã làm |
| TV5 | `GET /api/statistics/weekly` | Xem thống kê giờ học theo tuần | Đã làm |

## Mẫu một endpoint (sao chép cho mỗi endpoint)

````markdown
### <PHƯƠNG THỨC> /api/<đường-dẫn>
Module: TV<x> · Story: US-<xx> · Người viết: <tên> · Trạng thái: <Nháp / Đã chốt / Đã làm>
Mô tả: <Một câu, endpoint làm gì>
Quyền: <Ai gọi được: chủ tài khoản / thành viên nhóm / trưởng nhóm>

**Tham số đường dẫn và query**

| Tên | Kiểu | Bắt buộc | Mô tả |
| --- | --- | --- | --- |

**Nội dung gửi lên (body)**

```json
<JSON mẫu>
```

**Kết quả thành công (<mã HTTP>)**

```json
{ "data": { } }
```

**Cảnh báo có thể gặp** (xóa mục này nếu endpoint không trả cảnh báo)

| Mã cảnh báo (`warnings[].code`) | Điều kiện |
| --- | --- |

**Lỗi có thể gặp**

| Mã HTTP | error.code | Điều kiện |
| --- | --- | --- |

Ghi chú: <Quy định nghiệp vụ áp dụng, giới hạn, lưu ý cho frontend>
````

---

## TV1 – Tài khoản và nhóm

<!-- Vùng của TV1: chỉ sửa trong vùng này để tránh xung đột khi merge. -->

<!-- TV1:BEGIN -->

Trạng thái endpoint: xem bảng bên dưới · Người viết: Thư H.A., Nhi · Người review: Kiên, Nhi · Cập nhật: 25/12/2026 (v1.1.0)

Phạm vi: US-01 đến US-07. Use case: U001 đến U007. Mọi endpoint theo quy ước chung ở đầu file (REST, JSON UTF-8, tiền tố `/api`, camelCase, id là UUID, thời gian ISO 8601 hậu tố Z và luôn có mili giây khi API trả về, dạng phản hồi `data` hoặc `error`).

### Quy định áp dụng cho TV1

| Mục | Quy định |
| --- | --- |
| Mật khẩu | Từ 8 đến 72 ký tự, gồm cả chữ cái và chữ số (US-01, yêu cầu 1.2; dùng thuật toán bcrypt qua thư viện bcryptjs cost 10, kiểm tra Buffer.byteLength(password, 'utf8') <= 72) |
| Phiên đăng nhập | JWT trong header `Authorization: Bearer <token>`, hiệu lực 7 ngày (`JWT_EXPIRES_IN=7d`). Token gồm các claim `sub` (id người dùng), `iat`, `exp` và `tv` (phiên bản token). Đổi mật khẩu hoặc đăng xuất khỏi tất cả thiết bị sẽ tăng phiên bản token và làm mất hiệu lực các token cũ. Hết hạn thì trả 401 UNAUTHORIZED và người dùng đăng nhập lại, hệ thống không có cơ chế làm mới token. Frontend kết thúc phiên (xóa token, chuyển về `/login`) khi token quá hạn theo `expiresAt`, kể cả lúc tab đang mở, hoặc khi API trả 401 cho token đang dùng; 403, lỗi mạng và 5xx không làm mất phiên |
| Đăng xuất | Đăng xuất thông thường xóa token đã lưu ở frontend. Đăng xuất khỏi tất cả thiết bị gọi `POST /api/auth/logout-all` để thu hồi toàn bộ token cũ của tài khoản |
| Liên kết mời | Có hiệu lực 7 ngày. Mỗi nhóm chỉ có một liên kết còn hiệu lực. Tạo lại thì liên kết cũ vô hiệu ngay (U004, yêu cầu 1.6) |
| Tên nhóm, tên hiển thị (BR-08) | Backend chuẩn hóa NFC, cắt khoảng trắng hai đầu rồi đếm theo code point. Tối đa 100 ký tự, tối thiểu 1 ký tự. Giá trị lưu và giá trị trả về là chuỗi đã chuẩn hóa. Không tự cắt tên quá dài, chỉ báo lỗi |
| Email | Backend cắt khoảng trắng và đổi chữ thường trước khi kiểm tra trùng, lưu và đối chiếu. Giá trị `email` trả về luôn là dạng đã chuẩn hóa |
| Phân quyền | Quyền Trưởng nhóm được kiểm tra ở API, trả 403 FORBIDDEN khi không đủ quyền, không chỉ ẩn nút ở giao diện |
| Riêng tư (BR-02) | Danh sách thành viên chỉ trả `userId`, `displayName`, `role`, `canOrganizeMeetings` và thời điểm vào nhóm `joinedAt`. Không trả email, không trả dữ liệu lịch |

### Kiểu dữ liệu dùng chung trong TV1

User:

```json
{
  "id": "0b8f6f5e-2c1a-4c7e-9d4b-3a5f1e7c9a10",
  "email": "an.nguyen@example.com",
  "displayName": "Nguyễn Văn An",
  "phone": null,
  "avatarUrl": null,
  "hasPassword": true,
  "emailVerified": false,
  "createdAt": "2026-11-05T13:00:00.000Z"
}
```

`emailVerified` (từ v1.1.0, Issue #312) cho biết email đã được xác thực hay chưa: bấm liên kết trong email xác thực, đặt lại mật khẩu qua email, hoặc tài khoản tạo bằng Google. Giao diện dùng trường này để hiện nút "Gửi lại email xác thực". Tài khoản chưa xác thực vẫn đăng nhập và dùng ứng dụng bình thường; chỉ bị chặn tự liên kết Google (`409 EMAIL_NOT_VERIFIED_LINK_REQUIRED`).

`hasPassword` (từ v1.1.0) cho biết tài khoản đã có mật khẩu hay chưa. Tài khoản tạo bằng Google có `hasPassword = false` cho tới khi gọi `POST /api/auth/set-password`; giao diện dùng trường này để hiện "Thiết lập mật khẩu" thay cho "Đổi mật khẩu". User không bao giờ chứa `passwordHash`, `tokenVersion` hay `googleId`.

GroupSummary (nhóm nhìn từ phía người đang đăng nhập):

```json
{
  "id": "7d2c9a51-6b3e-4f08-8a1d-5e9c2b4f7a33",
  "name": "Đồ án NMCNPM nhóm 04",
  "myRole": "leader",
  "memberCount": 5,
  "createdAt": "2026-11-05T13:00:00.000Z"
}
```

Member:

```json
{
  "userId": "0b8f6f5e-2c1a-4c7e-9d4b-3a5f1e7c9a10",
  "displayName": "Nguyễn Văn An",
  "role": "leader",
  "canOrganizeMeetings": false,
  "joinedAt": "2026-11-05T13:00:00.000Z"
}
```

`role` nhận `leader` hoặc `member`. `canOrganizeMeetings` chỉ có nghĩa với `member` (xem U036), Trưởng nhóm luôn là `false` vì mặc nhiên có quyền.

### Danh sách endpoint TV1

| Phương thức và đường dẫn | Mô tả ngắn | Story | Quyền | Trạng thái |
| --- | --- | --- | --- | --- |
| POST /api/auth/register | Đăng ký | US-01 | Công khai | Đã làm |
| POST /api/auth/login | Đăng nhập | US-02 | Công khai | Đã làm |
| POST /api/auth/refresh | Làm mới token | US-02 | Công khai (dùng cookie refresh) | Chưa hỗ trợ (v0.3) |
| POST /api/auth/logout | Đăng xuất | US-02 | Công khai (dùng cookie refresh) | Chưa hỗ trợ (v0.3) |
| POST /api/auth/forgot-password | Yêu cầu email đặt lại mật khẩu | US-02 | Công khai | Đã làm (v1.1.0) |
| POST /api/auth/reset-password | Đặt lại mật khẩu bằng liên kết trong email | US-02 | Công khai (token trong email) | Đã làm (v1.1.0) |
| POST /api/auth/verify-email | Xác thực email | US-01 | Công khai (token trong email) | Đã làm (v1.1.0) |
| POST /api/auth/resend-verification | Gửi lại email xác thực | US-01, US-06 | Công khai | Đã làm (v1.1.0) |
| GET /api/users/me | Lấy thông tin cá nhân | US-02, US-06 | Đã đăng nhập | Đã làm |
| PATCH /api/users/me | Cập nhật hồ sơ cá nhân | US-06 | Đã đăng nhập | Đã làm |
| PUT /api/auth/profile | Cập nhật hồ sơ cá nhân (họ tên, SĐT, avatar URL) | US-06 | Đã đăng nhập | Đã làm |
| POST /api/auth/change-password | Đổi mật khẩu và thu hồi phiên cũ | US-06 | Đã đăng nhập | Đã làm |
| POST /api/auth/logout-all | Đăng xuất khỏi tất cả thiết bị | US-02, US-06 | Đã đăng nhập | Đã làm |
| POST /api/auth/google | Đăng nhập hoặc tạo tài khoản bằng Google | US-01, US-02 | Công khai | Đã làm (v1.1.0) |
| POST /api/auth/set-password | Đặt mật khẩu cho tài khoản Google | US-06 | Đã đăng nhập | Đã làm (v1.1.0) |
| POST /api/groups | Tạo nhóm | US-03 | Đã đăng nhập | Đã làm |
| GET /api/groups | Danh sách nhóm của tôi | US-03, US-07 | Đã đăng nhập | Đã làm |
| GET /api/groups/{groupId} | Chi tiết nhóm và danh sách thành viên | US-04, US-07 | Thành viên nhóm | Đã làm |
| GET /api/groups/{groupId}/members | Danh sách thành viên nhóm | US-07 | Thành viên nhóm | Đã làm |
| DELETE /api/groups/{groupId}/members/{userId} | Xóa thành viên khỏi nhóm | US-07 | Trưởng nhóm | Đã làm |
| DELETE /api/groups/{groupId} | Giải tán nhóm | US-07 | Trưởng nhóm | Đã làm |
| POST /api/groups/{groupId}/invite-link | Lấy liên kết mời | US-04 | Trưởng nhóm | Đã làm |
| POST /api/groups/{groupId}/invite-link/regenerate | Tạo lại liên kết mời | US-04 | Trưởng nhóm | Đã làm |
| GET /api/invitations/{token} | Xem tên nhóm của lời mời | US-05 | Công khai | Đã làm |
| POST /api/invitations/{token}/join | Tham gia nhóm bằng liên kết mời | US-05 | Đã đăng nhập | Đã làm |
| PUT /api/groups/{groupId}/leader | Chuyển quyền Trưởng nhóm | US-07 | Trưởng nhóm | Đã làm |
| POST /api/groups/{groupId}/leave | Rời nhóm | US-07 | Thành viên nhóm | Đã làm |

Ghi chú về phạm vi: endpoint bật hoặc tắt quyền ủy quyền tổ chức họp (U036, `PATCH /api/groups/{groupId}/members/{userId}/meeting-permission`) thuộc TV4, ghi vào cột `group_members.can_organize_meetings` trong từ điển dữ liệu. Danh sách thành viên ở `GET /api/groups/{groupId}` đã trả cột này để giao diện U036 dùng.

---

### POST /api/auth/register

Module: TV1 · Story: US-01 · Người viết: Thư H.A. · Trạng thái: Đã làm  
Mô tả: tạo tài khoản mới và đăng nhập luôn, trả token.  
Quyền: công khai.

**Tham số đường dẫn và query:** Không có.

**Nội dung gửi lên (body)**

| Tên | Kiểu | Bắt buộc | Mô tả |
| --- | --- | --- | --- |
| displayName | string | Có | Họ tên dùng làm tên hiển thị. Tối đa 100 ký tự sau chuẩn hóa (BR-08) |
| email | string | Có | Địa chỉ email đúng định dạng, chưa gắn với tài khoản khác |
| password | string | Có | Từ 8 đến 72 ký tự, gồm cả chữ cái và chữ số |

```json
{
  "displayName": "Nguyễn Văn An",
  "email": "An.Nguyen@Example.com",
  "password": "matkhau2026"
}
```

Ô nhập lại mật khẩu chỉ kiểm tra ở giao diện, không gửi lên API.

**Kết quả thành công (201)**

```json
{
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.<payload>.<signature>",
    "expiresAt": "2026-11-12T13:00:00.000Z",
    "user": {
      "id": "0b8f6f5e-2c1a-4c7e-9d4b-3a5f1e7c9a10",
      "email": "an.nguyen@example.com",
      "displayName": "Nguyễn Văn An",
      "phone": null,
      "avatarUrl": null,
      "hasPassword": true,
      "emailVerified": false,
      "createdAt": "2026-11-05T13:00:00.000Z"
    },
    "verificationEmailQueued": true
  }
}
```

`expiresAt` là thời điểm token hết hạn, bằng lúc cấp cộng 7 ngày. Ví dụ trên đã chuẩn hóa email về chữ thường. `verificationEmailQueued` (từ v1.1.0) là `true` khi máy chủ đã tạo liên kết xác thực và đưa email vào hàng gửi; `false` khi `EMAIL_AUTH_ENABLED=false`, khi vừa gửi trong 60 giây hoặc khi không tạo được liên kết. Giao diện dùng trường này để quyết định có hiện hướng dẫn "Kiểm tra hộp thư" hay không.

**Cookie:** v0.3 không đặt cookie refresh token; phiên chỉ dựa vào `token` trong body (xem "Quy định áp dụng cho TV1"). Thiết kế cookie `refresh_token` để dành cho phiên bản sau, xem `POST /api/auth/refresh`.

**Lỗi có thể gặp**

| Mã HTTP | error.code | Điều kiện |
| --- | --- | --- |
| 400 | VALIDATION_ERROR | Họ tên rỗng, chỉ gồm khoảng trắng hoặc quá 100 ký tự; email sai định dạng; mật khẩu dưới 8 ký tự, quá 72 ký tự hoặc thiếu chữ cái hoặc chữ số |
| 409 | CONFLICT | Email đã được dùng cho tài khoản khác |
| 429 | RATE_LIMITED | Gửi yêu cầu quá nhiều lần trong thời gian ngắn |
| 500 | INTERNAL_ERROR | Lỗi máy chủ |

Ví dụ lỗi 400:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Dữ liệu đăng ký không hợp lệ",
    "details": [
      { "field": "displayName", "issue": "Họ tên không được để trống và tối đa 100 ký tự" },
      { "field": "email", "issue": "Địa chỉ email không đúng định dạng" },
      { "field": "password", "issue": "Mật khẩu từ 8 đến 72 ký tự, gồm cả chữ cái và chữ số" }
    ]
  }
}
```

Ví dụ lỗi 409:

```json
{
  "error": {
    "code": "CONFLICT",
    "message": "Email này đã được sử dụng. Vui lòng đăng nhập hoặc sử dụng email khác.",
    "details": [{ "field": "email", "issue": "đã được sử dụng" }]
  }
}
```

**Ghi chú:** BR-08. Việc kiểm tra email trùng dựa vào ràng buộc `uq_users_email` (xem từ điển dữ liệu), nên hai yêu cầu đăng ký đồng thời với cùng email chỉ có một yêu cầu thành công, yêu cầu còn lại nhận 409. Từ v1.1.0 (Issue #312), khi `EMAIL_AUTH_ENABLED=true` backend gửi email xác thực có liên kết `${FRONTEND_URL}/verify-email?token=...` hạn 24 giờ. Email gửi nền sau khi phản hồi: dịch vụ email chậm, lỗi hoặc tắt cờ đều không làm đăng ký thất bại (lỗi chỉ ghi log, không ghi token, địa chỉ nhận hay mật khẩu SMTP). Nếu người dùng đến từ liên kết mời, frontend dùng token vừa nhận rồi gọi tiếp `POST /api/invitations/{token}/join`.

---

### POST /api/auth/login

Module: TV1 · Story: US-02 · Người viết: Thư H.A. · Trạng thái: Đã làm  
Mô tả: đăng nhập bằng email và mật khẩu, trả token có hiệu lực 7 ngày.  
Quyền: công khai.

**Tham số đường dẫn và query:** Không có.

**Nội dung gửi lên (body)**

| Tên | Kiểu | Bắt buộc | Mô tả |
| --- | --- | --- | --- |
| email | string | Có | Email đã đăng ký. Backend chuẩn hóa chữ thường và cắt khoảng trắng trước khi tìm |
| password | string | Có | Mật khẩu |

```json
{
  "email": "an.nguyen@example.com",
  "password": "matkhau2026"
}
```

**Kết quả thành công (200)**

```json
{
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.<payload>.<signature>",
    "expiresAt": "2026-11-12T13:00:00.000Z",
    "user": {
      "id": "0b8f6f5e-2c1a-4c7e-9d4b-3a5f1e7c9a10",
      "email": "an.nguyen@example.com",
      "displayName": "Nguyễn Văn An",
      "phone": null,
      "avatarUrl": null,
      "hasPassword": true,
      "emailVerified": true,
      "createdAt": "2026-11-05T13:00:00.000Z"
    }
  }
}
```

**Cookie:** v0.3 không đặt cookie refresh token; phiên chỉ dựa vào `token` trong body (xem "Quy định áp dụng cho TV1"). Thiết kế cookie `refresh_token` để dành cho phiên bản sau, xem `POST /api/auth/refresh`.

**Lỗi có thể gặp**

| Mã HTTP | error.code | Điều kiện |
| --- | --- | --- |
| 400 | VALIDATION_ERROR | Thiếu email hoặc mật khẩu, hoặc email không đúng dạng chuỗi |
| 401 | UNAUTHORIZED | Email không tồn tại hoặc mật khẩu sai. Thông báo giống nhau cho cả hai trường hợp |
| 401 | PASSWORD_NOT_SET | Tài khoản tạo bằng Google và chưa đặt mật khẩu (từ v1.1.0); thông báo hướng người dùng chọn "Đăng nhập bằng Google" hoặc đặt mật khẩu trong Hồ sơ |
| 429 | RATE_LIMITED | Gửi yêu cầu quá nhiều lần trong thời gian ngắn |
| 500 | INTERNAL_ERROR | Lỗi máy chủ |

Ví dụ lỗi 401:

```json
{
  "error": {
    "code": "UNAUTHORIZED",
    "message": "Email hoặc mật khẩu không chính xác"
  }
}
```

**Ghi chú:** không nêu cụ thể email hay mật khẩu sai, và không đặt `details` cho lỗi này, để không lộ email nào đã đăng ký. Thời gian xử lý của hai trường hợp (email không tồn tại, mật khẩu sai) nên tương đương nhau, tức vẫn so khớp với một bản băm giả khi không tìm thấy email. Ngoại lệ từ v1.1.0 (Issue #311): tài khoản Google chưa có mật khẩu nhận `PASSWORD_NOT_SET` để người dùng biết cách đăng nhập; vẫn so với bản băm giả để thời gian phản hồi không khác biệt.

---

### POST /api/auth/refresh

> **Chưa hỗ trợ ở v0.3 (xem Issue #220).** Backend chưa có route này (gọi sẽ nhận 404 NOT_FOUND) và frontend không gọi tới. Khi token hết hạn hoặc bị trả 401, frontend xóa phiên và chuyển về /login. Nội dung bên dưới là thiết kế dự kiến cho phiên bản sau; triển khai cần migration mới, cập nhật từ điển dữ liệu và được duyệt thay đổi phạm vi (xem `docs/tv1-detailed-design.md`, mục 4.1.4.5).

Module: TV1 · Story: US-02 · Trạng thái: Chưa hỗ trợ (v0.3)  
Mô tả: cấp token truy cập mới khi token cũ hết hạn hoặc bị trả 401.  
Quyền: công khai, xác thực bằng refresh token.

**Cách gửi refresh token:** cookie `HttpOnly` do backend đặt khi đăng nhập; client gọi với `credentials: 'include'` (cần CORS `Access-Control-Allow-Credentials: true` và origin cụ thể, vì frontend `localhost:5173` gọi `localhost:3000`). Không gửi trong body.

**Chống CSRF:** vì xác thực bằng cookie, backend phải kiểm tra header `Origin` (chỉ chấp nhận origin frontend được cấu hình); dùng `SameSite=Lax` hoặc `Strict` khi cùng site, còn `SameSite=None` thì bắt buộc kiểm tra `Origin`. Mỗi lần refresh nên xoay vòng (cấp cookie mới, thu hồi cookie cũ).

**Body:** không có.

**Kết quả thành công (200):** cùng cấu trúc với `POST /api/auth/login` (`data.token`, `data.expiresAt`, `data.user`).

**Lỗi có thể gặp**

| Mã HTTP | error.code | Điều kiện |
| --- | --- | --- |
| 401 | UNAUTHORIZED | Thiếu, sai hoặc hết hạn refresh token. Client xóa phiên và chuyển về /login |
| 500 | INTERNAL_ERROR | Lỗi máy chủ |

---

### POST /api/auth/logout

> **Chưa hỗ trợ ở v0.3 (xem Issue #220).** Backend chưa có route này (gọi sẽ nhận 404 NOT_FOUND) và frontend không gọi tới. Đăng xuất thông thường xóa token phía frontend. Thu hồi mọi phiên dùng `POST /api/auth/logout-all`. Nội dung bên dưới là thiết kế dự kiến cho phiên bản sau; triển khai cần migration mới, cập nhật từ điển dữ liệu và được duyệt thay đổi phạm vi (xem `docs/tv1-detailed-design.md`, mục 4.1.4.5).

Module: TV1 · Story: US-02 · Trạng thái: Chưa hỗ trợ (v0.3)
Mô tả: đăng xuất, thu hồi refresh token và xóa cookie `refresh_token` (`Set-Cookie` với `Max-Age=0`).
Quyền: công khai (xác thực bằng cookie refresh token nếu có). Gọi với `credentials: 'include'`.

**Body:** không có. **Kết quả thành công:** 204, không có nội dung; trả 204 cả khi cookie thiếu hoặc đã hết hạn.

| Mã HTTP | error.code | Điều kiện |
| --- | --- | --- |
| 500 | INTERNAL_ERROR | Lỗi máy chủ |

---

### POST /api/auth/forgot-password

Module: TV1 · Story: US-02 · Người viết: Nhi · Trạng thái: Đã làm (v1.1.0, Issue #312)  
Mô tả: yêu cầu gửi email chứa liên kết đặt lại mật khẩu.  
Quyền: công khai.

**Body**

| Tên | Kiểu | Bắt buộc | Mô tả |
| --- | --- | --- | --- |
| email | string | Có | Email tài khoản. Backend chuẩn hóa chữ thường và cắt khoảng trắng |

```json
{ "email": "an.nguyen@example.com" }
```

**Kết quả thành công (200):** luôn trả cùng một nội dung dù email có tồn tại hay không, để không lộ email nào đã đăng ký.

```json
{
  "data": {
    "message": "Nếu email đã đăng ký tài khoản StudySync, hướng dẫn đặt lại mật khẩu đã được gửi tới hộp thư. Vui lòng kiểm tra cả thư mục Spam."
  }
}
```

Khi email thuộc một tài khoản (kể cả tài khoản Google chưa có mật khẩu), backend:

1. Bỏ qua nếu tài khoản vừa nhận email đặt lại trong 60 giây (chống spam hộp thư); phản hồi vẫn như trên.
2. Đánh dấu đã dùng (`used_at`) mọi liên kết đặt lại cũ chưa dùng, nên chỉ liên kết mới nhất còn hiệu lực.
3. Sinh token ngẫu nhiên 32 byte (chuỗi base64url 43 ký tự), lưu bản băm SHA-256 vào `auth_tokens` với `type = 'reset_password'`, hạn 30 phút. CSDL không lưu token gốc.
4. Gửi nền email có liên kết `${FRONTEND_URL}/reset-password?token=<token>`. Lỗi gửi chỉ ghi log, không đổi phản hồi.

**Lỗi có thể gặp**

| Mã HTTP | error.code | Điều kiện |
| --- | --- | --- |
| 400 | VALIDATION_ERROR | Thiếu email hoặc sai định dạng (`details` có `field: "email"`) |
| 429 | RATE_LIMITED | Gửi yêu cầu quá nhiều lần (bộ đếm riêng, xem "Security headers và giới hạn xác thực") |
| 503 | FEATURE_DISABLED | `EMAIL_AUTH_ENABLED=false` |
| 500 | INTERNAL_ERROR | Lỗi máy chủ |

---

### POST /api/auth/reset-password

Module: TV1 · Story: US-02 · Người viết: Nhi · Trạng thái: Đã làm (v1.1.0, Issue #312)  
Mô tả: đặt mật khẩu mới bằng token trong liên kết email; thu hồi mọi phiên đăng nhập cũ.  
Quyền: công khai, xác thực bằng token trong email (không cần JWT).

**Body**

| Tên | Kiểu | Bắt buộc | Mô tả |
| --- | --- | --- | --- |
| token | string | Có | Giá trị `token` trên liên kết `/reset-password?token=...` |
| newPassword | string | Có | Từ 8 đến 72 ký tự (tối đa 72 byte UTF-8), gồm cả chữ cái và chữ số |

```json
{ "token": "q3V9yZ0b2mH1c8kN6xT4rW7aP5sL0dF2gJ9eQ1uB3vC", "newPassword": "matkhaumoi2027" }
```

**Kết quả thành công (200)**

```json
{ "data": { "message": "Đặt lại mật khẩu thành công. Vui lòng đăng nhập bằng mật khẩu mới." } }
```

Trong một giao dịch, backend khóa dòng token (`FOR UPDATE`), kiểm còn hạn và `used_at IS NULL`, cập nhật `password_hash` (bcrypt cost 10), tăng `token_version` để mọi JWT cũ nhận `401 UNAUTHORIZED`, đánh dấu `used_at` cho token này và mọi liên kết đặt lại khác còn treo. Vì người dùng vừa chứng minh sở hữu hộp thư, `email_verified_at` được ghi nếu trước đó còn trống. Phản hồi không cấp JWT mới; người dùng đăng nhập lại bằng mật khẩu mới. Mật khẩu sai chuẩn bị từ chối trước khi đọc token, nên liên kết vẫn dùng được cho lần nhập sau.

**Lỗi có thể gặp**

| Mã HTTP | error.code | Điều kiện |
| --- | --- | --- |
| 400 | VALIDATION_ERROR | `newPassword` không đạt quy định (`details` có `field: "newPassword"`) |
| 400 | AUTH_TOKEN_INVALID | Thiếu token, sai dạng hoặc không tồn tại (kể cả token xác thực email) |
| 400 | AUTH_TOKEN_EXPIRED | Đã quá 30 phút kể từ lúc gửi |
| 400 | AUTH_TOKEN_USED | Liên kết đã dùng hoặc đã bị thay bằng liên kết mới hơn |
| 429 | RATE_LIMITED | Gửi yêu cầu quá nhiều lần |
| 500 | INTERNAL_ERROR | Lỗi máy chủ |

Ví dụ lỗi 400:

```json
{
  "error": {
    "code": "AUTH_TOKEN_EXPIRED",
    "message": "Liên kết đã hết hạn. Vui lòng yêu cầu gửi liên kết mới.",
    "details": [{ "field": "token", "issue": "Liên kết đã hết hạn. Vui lòng yêu cầu gửi liên kết mới." }]
  }
}
```

---

### POST /api/auth/verify-email

Module: TV1 · Story: US-01 · Người viết: Nhi · Trạng thái: Đã làm (v1.1.0, Issue #312)  
Mô tả: xác thực email bằng token trong liên kết email gửi khi đăng ký hoặc gửi lại.  
Quyền: công khai, xác thực bằng token trong email (không cần JWT).

**Body**

| Tên | Kiểu | Bắt buộc | Mô tả |
| --- | --- | --- | --- |
| token | string | Có | Giá trị `token` trên liên kết `/verify-email?token=...` |

**Kết quả thành công (200)**

```json
{
  "data": {
    "message": "Xác thực email thành công.",
    "user": {
      "id": "0b8f6f5e-2c1a-4c7e-9d4b-3a5f1e7c9a10",
      "email": "an.nguyen@example.com",
      "displayName": "Nguyễn Văn An",
      "phone": null,
      "avatarUrl": null,
      "hasPassword": true,
      "emailVerified": true,
      "createdAt": "2026-11-05T13:00:00.000Z"
    }
  }
}
```

Liên kết hạn 24 giờ, dùng một lần. Backend ghi `users.email_verified_at` và `auth_tokens.used_at`, đồng thời vô hiệu các liên kết xác thực khác còn treo. Xác thực email không thu hồi phiên đăng nhập đang có. Sau khi xác thực, đăng nhập Google cùng email sẽ được liên kết thay vì bị chặn `409 EMAIL_NOT_VERIFIED_LINK_REQUIRED`.

**Lỗi có thể gặp**

| Mã HTTP | error.code | Điều kiện |
| --- | --- | --- |
| 400 | AUTH_TOKEN_INVALID | Thiếu token, sai dạng hoặc không tồn tại (kể cả token đặt lại mật khẩu) |
| 400 | AUTH_TOKEN_EXPIRED | Đã quá 24 giờ kể từ lúc gửi |
| 400 | AUTH_TOKEN_USED | Liên kết đã dùng hoặc đã bị thay bằng liên kết mới hơn |
| 429 | RATE_LIMITED | Gửi yêu cầu quá nhiều lần |
| 500 | INTERNAL_ERROR | Lỗi máy chủ |

---

### POST /api/auth/resend-verification

Module: TV1 · Story: US-01, US-06 · Người viết: Nhi · Trạng thái: Đã làm (v1.1.0, Issue #312)  
Mô tả: gửi lại email xác thực (dùng ở trang `/verify-email` khi liên kết hết hạn và ở Hồ sơ).  
Quyền: công khai.

**Body**

| Tên | Kiểu | Bắt buộc | Mô tả |
| --- | --- | --- | --- |
| email | string | Có | Email tài khoản. Backend chuẩn hóa chữ thường và cắt khoảng trắng |

**Kết quả thành công (200):** luôn trả cùng một nội dung, dù email không tồn tại, đã xác thực hay vừa gửi trong 60 giây.

```json
{
  "data": {
    "message": "Nếu email đã đăng ký và chưa được xác thực, liên kết xác thực mới đã được gửi tới hộp thư. Vui lòng kiểm tra cả thư mục Spam."
  }
}
```

Chỉ tài khoản chưa xác thực mới nhận email. Liên kết mới thay toàn bộ liên kết xác thực cũ chưa dùng.

**Lỗi có thể gặp**

| Mã HTTP | error.code | Điều kiện |
| --- | --- | --- |
| 400 | VALIDATION_ERROR | Thiếu email hoặc sai định dạng |
| 429 | RATE_LIMITED | Gửi yêu cầu quá nhiều lần (bộ đếm riêng) |
| 503 | FEATURE_DISABLED | `EMAIL_AUTH_ENABLED=false` |
| 500 | INTERNAL_ERROR | Lỗi máy chủ |

---

### GET /api/users/me

Module: TV1 · Story: US-02, US-06 · Người viết: Thư H.A. · Trạng thái: Đã làm  
Mô tả: lấy thông tin tài khoản đang đăng nhập.  
Quyền: chủ tài khoản (đã đăng nhập).

**Tham số đường dẫn và query:** Không có.

**Kết quả thành công (200)**

```json
{
  "data": {
    "id": "0b8f6f5e-2c1a-4c7e-9d4b-3a5f1e7c9a10",
    "email": "an.nguyen@example.com",
    "displayName": "Nguyễn Văn An",
    "phone": null,
    "avatarUrl": null,
    "hasPassword": true,
    "emailVerified": true,
    "createdAt": "2026-11-05T13:00:00.000Z"
  }
}
```

**Lỗi có thể gặp**

| Mã HTTP | error.code | Điều kiện |
| --- | --- | --- |
| 401 | UNAUTHORIZED | Chưa gửi token, token sai hoặc đã hết hạn 7 ngày |
| 500 | INTERNAL_ERROR | Lỗi máy chủ |

**Ghi chú:** Khi mở lại ứng dụng, `AuthProvider` kiểm tra `expiresAt` lưu cục bộ trong `tokenStorage`; nếu token bị thu hồi hoặc tài khoản bị xóa phía máy chủ trước hạn, giao diện sẽ phát hiện khi các trang được bảo vệ gọi API (bao gồm endpoint này) và trả `401`. Không bao giờ trả `passwordHash`, `tokenVersion` hay `googleId`.

---

### PATCH /api/users/me

Module: TV1 · Story: US-06 · Người viết: Thư H.A. · Trạng thái: Đã làm  
Mô tả: sửa hồ sơ cá nhân (tên hiển thị, và tùy chọn số điện thoại, đường dẫn ảnh đại diện) của tài khoản đang đăng nhập.  
Quyền: chủ tài khoản.

**Tham số đường dẫn và query:** Không có.

**Nội dung gửi lên (body)**

| Tên | Kiểu | Bắt buộc | Mô tả |
| --- | --- | --- | --- |
| displayName | string | Tùy chọn* | Tên hiển thị mới, tối đa 100 ký tự sau chuẩn hóa NFC (BR-08) |
| phone | string \| null | Không | Số điện thoại 8–15 chữ số (chuỗi rỗng hoặc `null` để xóa) |
| avatarUrl | string \| null | Không | URL ảnh đại diện `http://` hoặc `https://`, tối đa 500 ký tự (chuỗi rỗng hoặc `null` để xóa) |

*(Cần gửi ít nhất một trường trong body).*

```json
{ "displayName": "Nguyễn Văn An (K24)" }
```

**Kết quả thành công (200)**

```json
{
  "data": {
    "id": "0b8f6f5e-2c1a-4c7e-9d4b-3a5f1e7c9a10",
    "email": "an.nguyen@example.com",
    "displayName": "Nguyễn Văn An (K24)",
    "phone": null,
    "avatarUrl": null,
    "hasPassword": true,
    "emailVerified": true,
    "createdAt": "2026-11-05T13:00:00.000Z"
  }
}
```

**Lỗi có thể gặp**

| Mã HTTP | error.code | Điều kiện |
| --- | --- | --- |
| 400 | VALIDATION_ERROR | Tên rỗng, chỉ gồm khoảng trắng hoặc quá 100 ký tự. Dữ liệu cũ giữ nguyên |
| 401 | UNAUTHORIZED | Chưa đăng nhập hoặc token hết hạn |
| 500 | INTERNAL_ERROR | Lỗi máy chủ |

Ví dụ lỗi 400:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Tên hiển thị không được để trống và tối đa 100 ký tự",
    "details": [
      { "field": "displayName", "issue": "không được để trống và tối đa 100 ký tự" }
    ]
  }
}
```

**Ghi chú:** BR-08. Email chưa cho sửa ở phiên bản này. Tên mới hiện ngay trong danh sách thành viên của mọi nhóm vì danh sách đó đọc tên từ `users.display_name`.

---

### PUT /api/auth/profile

Module: TV1 · Story: US-06 · Người viết: Thư H.A. · Trạng thái: Đã làm  
Mô tả: cập nhật thông tin hồ sơ cá nhân (họ tên theo BR-08, số điện thoại và avatar URL tùy chọn) của tài khoản đang đăng nhập.  
Quyền: chủ tài khoản.

**Nội dung gửi lên (body)**

| Tên | Kiểu | Bắt buộc | Mô tả |
| --- | --- | --- | --- |
| displayName | string | Tùy chọn* | Họ tên hiển thị mới, 1–100 ký tự Unicode sau chuẩn hóa NFC và trim (BR-08) |
| phone | string \| null | Không | Số điện thoại 8–15 chữ số (chuỗi rỗng hoặc `null` để xóa) |
| avatarUrl | string \| null | Không | URL ảnh đại diện `http://` hoặc `https://`, tối đa 500 ký tự (chuỗi rỗng hoặc `null` để xóa) |

*(Cần gửi ít nhất một trường trong body).*

**Kết quả thành công (200):** trả đối tượng `User` công khai (không có `passwordHash`).

**Lỗi có thể gặp**

| Mã HTTP | error.code | Điều kiện |
| --- | --- | --- |
| 400 | VALIDATION_ERROR | Thiếu toàn bộ trường cập nhật hoặc `displayName`, `phone`, `avatarUrl` không hợp lệ |
| 401 | UNAUTHORIZED | Chưa đăng nhập, token hết hạn hoặc đã bị thu hồi |
| 500 | INTERNAL_ERROR | Lỗi máy chủ |

---

### POST /api/auth/change-password

Module: TV1 · Story: US-06 · Người viết: Thư H.A. · Trạng thái: Đã làm  
Mô tả: đổi mật khẩu tài khoản hiện tại; xác thực mật khẩu cũ bằng bcrypt, băm mật khẩu mới và tăng `token_version` để thu hồi toàn bộ phiên cũ.  
Quyền: chủ tài khoản.

**Nội dung gửi lên (body)**

| Tên | Kiểu | Bắt buộc | Mô tả |
| --- | --- | --- | --- |
| currentPassword | string | Có | Mật khẩu hiện tại |
| newPassword | string | Có | Mật khẩu mới từ 8 đến 72 byte UTF-8, gồm cả chữ cái và chữ số, khác mật khẩu hiện tại |

**Kết quả thành công (200)**

```json
{
  "data": {
    "message": "Đổi mật khẩu thành công. Vui lòng đăng nhập lại."
  }
}
```

**Lỗi có thể gặp**

| Mã HTTP | error.code | Điều kiện |
| --- | --- | --- |
| 400 | VALIDATION_ERROR | Mật khẩu hiện tại sai, thiếu trường, hoặc mật khẩu mới không đạt chuẩn |
| 400 | PASSWORD_NOT_SET | Tài khoản tạo bằng Google chưa có mật khẩu; dùng `POST /api/auth/set-password` (từ v1.1.0) |
| 401 | UNAUTHORIZED | Chưa đăng nhập, token hết hạn hoặc đã bị thu hồi |
| 500 | INTERNAL_ERROR | Lỗi máy chủ |

---

### POST /api/auth/logout-all

Module: TV1 · Story: US-02, US-06 · Người viết: Thư H.A. · Trạng thái: Đã làm  
Mô tả: tăng `token_version` của tài khoản hiện tại để vô hiệu hóa toàn bộ token đang đăng nhập trên mọi thiết bị.  
Quyền: chủ tài khoản.

**Kết quả thành công (200)**

```json
{
  "data": {
    "message": "Đã đăng xuất khỏi tất cả thiết bị."
  }
}
```

**Lỗi có thể gặp**

| Mã HTTP | error.code | Điều kiện |
| --- | --- | --- |
| 401 | UNAUTHORIZED | Chưa đăng nhập, token hết hạn hoặc đã bị thu hồi |
| 500 | INTERNAL_ERROR | Lỗi máy chủ |

---

### POST /api/auth/google

Module: TV1 · Story: US-01, US-02 · Issue: #311 · Trạng thái: Đã làm (v1.1.0)  
Mô tả: đăng nhập bằng Google theo flow ID token đã chốt ở #308. Frontend lấy Google ID token (`credential` của Google Identity Services) và gửi lên; backend xác minh chữ ký bằng `google-auth-library`, kiểm `aud` bằng `GOOGLE_CLIENT_ID` và chỉ chấp nhận `email_verified === true`.  
Quyền: công khai. Bật/tắt bằng `GOOGLE_AUTH_ENABLED`; có giới hạn tần suất riêng (`AUTH_RATE_LIMIT_GOOGLE_*`).

**Nội dung gửi lên (body)**

| Tên | Kiểu | Bắt buộc | Mô tả |
| --- | --- | --- | --- |
| idToken | string | Có | Google ID token, tối đa 8192 ký tự |

**Cách xử lý tài khoản**

| Tình huống | Kết quả |
| --- | --- |
| Đã có tài khoản mang `google_id` này | Đăng nhập, trả 200 (kể cả khi email phía Google đã đổi) |
| Email chưa có trong hệ thống | Tạo tài khoản mới, trả 201: `password_hash` NULL, `email_verified_at` là giờ hiện tại, lưu `google_id` và `avatar_url` (bỏ qua nếu không phải URL http/https hoặc dài quá 500 ký tự). Tên hiển thị lấy từ Google theo BR-08 (bỏ ký tự điều khiển, gộp khoảng trắng, NFC, trim, cắt còn 100 code point); tên rỗng thì dùng phần trước @ của email, sau cùng là "Người dùng Google" |
| Email đã có, đã xác thực và chưa liên kết Google | Gắn `google_id`, trả 200; tên và avatar cũ giữ nguyên, mật khẩu cũ vẫn dùng được |
| Email đã có nhưng chưa xác thực | Từ chối 409 `EMAIL_NOT_VERIFIED_LINK_REQUIRED` để chống chiếm tài khoản đăng ký trước (pre-account takeover) |
| Email đã liên kết một tài khoản Google khác | Từ chối 409 `GOOGLE_ACCOUNT_CONFLICT` |

**Kết quả thành công (201 khi tạo mới, 200 khi đăng nhập hoặc liên kết)**

```json
{
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIs...",
    "expiresAt": "2026-12-30T11:30:00.000Z",
    "isNewUser": true,
    "user": {
      "id": "0b8f6f5e-2c1a-4c7e-9d4b-3a5f1e7c9a10",
      "email": "an.nguyen@gmail.com",
      "displayName": "Nguyễn Văn An",
      "phone": null,
      "avatarUrl": "https://lh3.googleusercontent.com/a/example.png",
      "hasPassword": false,
      "emailVerified": true,
      "createdAt": "2026-12-23T11:30:00.000Z"
    }
  }
}
```

**Lỗi có thể gặp**

| Mã HTTP | error.code | Điều kiện |
| --- | --- | --- |
| 400 | VALIDATION_ERROR | Thiếu `idToken`, không phải chuỗi hoặc dài quá 8192 ký tự |
| 401 | GOOGLE_TOKEN_INVALID | Token sai chữ ký, hết hạn, sai `aud`/`iss`, thiếu `sub` hoặc email |
| 401 | GOOGLE_EMAIL_NOT_VERIFIED | `email_verified` của Google khác `true` |
| 409 | EMAIL_NOT_VERIFIED_LINK_REQUIRED | Email đã đăng ký bằng mật khẩu nhưng chưa xác thực |
| 409 | GOOGLE_ACCOUNT_CONFLICT | Email đã liên kết với tài khoản Google khác |
| 429 | RATE_LIMITED | Gửi yêu cầu quá nhiều lần trong thời gian ngắn |
| 503 | FEATURE_DISABLED | `GOOGLE_AUTH_ENABLED=false` hoặc máy chủ chưa cấu hình `GOOGLE_CLIENT_ID` |
| 500 | INTERNAL_ERROR | Lỗi máy chủ |

Ví dụ lỗi 503:

```json
{
  "error": {
    "code": "FEATURE_DISABLED",
    "message": "Đăng nhập bằng Google hiện chưa được bật. Vui lòng đăng nhập bằng email và mật khẩu."
  }
}
```

---

### POST /api/auth/set-password

Module: TV1 · Story: US-06 · Issue: #311 · Trạng thái: Đã làm (v1.1.0)  
Mô tả: đặt mật khẩu lần đầu cho tài khoản tạo bằng Google (`hasPassword = false`). Băm bcrypt cost 10, tăng `token_version` để thu hồi phiên cũ và trả token mới để người dùng vẫn đăng nhập. Sau đó tài khoản đăng nhập được song song bằng Google và bằng email/mật khẩu.  
Quyền: chủ tài khoản.

**Nội dung gửi lên (body)**

| Tên | Kiểu | Bắt buộc | Mô tả |
| --- | --- | --- | --- |
| newPassword | string | Có | Từ 8 ký tự đến 72 byte UTF-8, gồm cả chữ cái và chữ số |

**Kết quả thành công (200)**

```json
{
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIs...",
    "expiresAt": "2026-12-30T11:40:00.000Z",
    "message": "Đặt mật khẩu thành công. Từ nay bạn có thể đăng nhập bằng email và mật khẩu.",
    "user": {
      "id": "0b8f6f5e-2c1a-4c7e-9d4b-3a5f1e7c9a10",
      "email": "an.nguyen@gmail.com",
      "displayName": "Nguyễn Văn An",
      "phone": null,
      "avatarUrl": null,
      "hasPassword": true,
      "emailVerified": true,
      "createdAt": "2026-12-23T11:30:00.000Z"
    }
  }
}
```

**Lỗi có thể gặp**

| Mã HTTP | error.code | Điều kiện |
| --- | --- | --- |
| 400 | VALIDATION_ERROR | Mật khẩu mới không đạt chuẩn |
| 401 | UNAUTHORIZED | Chưa đăng nhập, token hết hạn hoặc đã bị thu hồi |
| 409 | PASSWORD_ALREADY_SET | Tài khoản đã có mật khẩu; dùng `POST /api/auth/change-password` |
| 500 | INTERNAL_ERROR | Lỗi máy chủ |

---

### POST /api/groups

Module: TV1 · Story: US-03 · Người viết: Thư H.A. · Trạng thái: Đã làm  
Mô tả: tạo nhóm mới, người tạo trở thành Trưởng nhóm của nhóm đó.  
Quyền: đã đăng nhập.

**Tham số đường dẫn và query:** Không có.

**Nội dung gửi lên (body)**

| Tên | Kiểu | Bắt buộc | Mô tả |
| --- | --- | --- | --- |
| name | string | Có | Tên nhóm, tối đa 100 ký tự sau chuẩn hóa NFC, tối thiểu 1 ký tự (BR-08) |

```json
{ "name": "Đồ án NMCNPM nhóm 04" }
```

**Kết quả thành công (201)**

```json
{
  "data": {
    "id": "7d2c9a51-6b3e-4f08-8a1d-5e9c2b4f7a33",
    "name": "Đồ án NMCNPM nhóm 04",
    "myRole": "leader",
    "memberCount": 1,
    "createdAt": "2026-11-05T13:00:00.000Z"
  }
}
```

**Lỗi có thể gặp**

| Mã HTTP | error.code | Điều kiện |
| --- | --- | --- |
| 400 | VALIDATION_ERROR | Tên rỗng, chỉ gồm khoảng trắng hoặc quá 100 ký tự. Không tạo nhóm |
| 401 | UNAUTHORIZED | Chưa đăng nhập hoặc token hết hạn |
| 500 | INTERNAL_ERROR | Lỗi máy chủ |

Ví dụ lỗi 400:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Tên nhóm không được để trống và tối đa 100 ký tự",
    "details": [
      { "field": "name", "issue": "không được để trống và tối đa 100 ký tự" }
    ]
  }
}
```

**Ghi chú:** nhóm và dòng Trưởng nhóm được tạo trong cùng một transaction nên không có nhóm nào thiếu Trưởng nhóm. Một sinh viên được tạo và tham gia nhiều nhóm, vai trò tính theo từng nhóm. Cho phép trùng tên nhóm.

---

### GET /api/groups

Module: TV1 · Story: US-03, US-07 · Người viết: Thư H.A. · Trạng thái: Đã làm  
Mô tả: liệt kê các nhóm người dùng đang tham gia, mới tham gia sau cùng đứng trước.  
Quyền: đã đăng nhập.

**Tham số đường dẫn và query:** Không có.

**Kết quả thành công (200)**

```json
{
  "data": {
    "groups": [
      {
        "id": "7d2c9a51-6b3e-4f08-8a1d-5e9c2b4f7a33",
        "name": "Đồ án NMCNPM nhóm 04",
        "myRole": "leader",
        "memberCount": 5,
        "createdAt": "2026-11-05T13:00:00.000Z"
      }
    ]
  }
}
```

Chưa có nhóm nào thì `groups` là mảng rỗng, vẫn trả 200.

**Lỗi có thể gặp**

| Mã HTTP | error.code | Điều kiện |
| --- | --- | --- |
| 401 | UNAUTHORIZED | Chưa đăng nhập hoặc token hết hạn |
| 500 | INTERNAL_ERROR | Lỗi máy chủ |

**Ghi chú:** Danh sách nhóm được sắp xếp theo thời điểm tham gia mới nhất lên trước (`joinedAt DESC`). Trả mảng rỗng `groups: []` khi người dùng chưa tham gia nhóm nào.

---

### GET /api/groups/{groupId}

Module: TV1 · Story: US-04, US-07 · Người viết: Thư H.A. · Trạng thái: Đã làm  
Mô tả: lấy thông tin nhóm kèm danh sách thành viên. Giao diện dùng để hiện mục Thành viên và để chọn người kế nhiệm khi Trưởng nhóm rời nhóm.  
Quyền: thành viên của nhóm.

**Tham số đường dẫn và query**

| Tên | Kiểu | Bắt buộc | Mô tả |
| --- | --- | --- | --- |
| groupId | uuid | Có | Mã nhóm |

**Kết quả thành công (200)**

```json
{
  "data": {
    "id": "7d2c9a51-6b3e-4f08-8a1d-5e9c2b4f7a33",
    "name": "Đồ án NMCNPM nhóm 04",
    "myRole": "leader",
    "createdAt": "2026-11-05T13:00:00.000Z",
    "members": [
      {
        "userId": "0b8f6f5e-2c1a-4c7e-9d4b-3a5f1e7c9a10",
        "displayName": "Nguyễn Văn An",
        "role": "leader",
        "canOrganizeMeetings": false,
        "joinedAt": "2026-11-05T13:00:00.000Z"
      },
      {
        "userId": "5c1e8d27-9a4b-4e3f-b6d1-2f7a0c8e4b19",
        "displayName": "Trần Thị Bình",
        "role": "member",
        "canOrganizeMeetings": true,
        "joinedAt": "2026-11-06T02:30:00.000Z"
      }
    ]
  }
}
```

Danh sách `members` xếp Trưởng nhóm trước, sau đó theo `joinedAt` tăng dần.

**Lỗi có thể gặp**

| Mã HTTP | error.code | Điều kiện |
| --- | --- | --- |
| 401 | UNAUTHORIZED | Chưa đăng nhập hoặc token hết hạn |
| 403 | FORBIDDEN | Người gọi không thuộc nhóm |
| 404 | NOT_FOUND | Không có nhóm với mã này |
| 500 | INTERNAL_ERROR | Lỗi máy chủ |

**Ghi chú:** BR-02. Không trả email và không trả dữ liệu lịch của thành viên.

---

### POST /api/groups/{groupId}/invite-link

Module: TV1 · Story: US-04 · Người viết: Thư H.A. · Trạng thái: Đã làm  
Mô tả: lấy liên kết mời của nhóm. Còn hiệu lực thì trả lại đúng liên kết đó, chưa có hoặc đã hết hạn thì tạo liên kết mới có hiệu lực 7 ngày.  
Quyền: Trưởng nhóm của nhóm.

**Tham số đường dẫn và query**

| Tên | Kiểu | Bắt buộc | Mô tả |
| --- | --- | --- | --- |
| groupId | uuid | Có | Mã nhóm |

**Nội dung gửi lên (body):** Không có.

**Kết quả thành công (200 hoặc 201)**

200 khi trả lại liên kết đang còn hạn, 201 khi vừa tạo mới liên kết:

```json
{
  "data": {
    "token": "q7G2mXk9VbT4nYc1ZsLd8WpRfH3uJaE0oIiKxN5vMtA",
    "inviteUrl": "https://studysync.example.com/invite/q7G2mXk9VbT4nYc1ZsLd8WpRfH3uJaE0oIiKxN5vMtA",
    "expiresAt": "2026-11-12T13:00:00.000Z"
  }
}
```

**Lỗi có thể gặp**

| Mã HTTP | error.code | Điều kiện |
| --- | --- | --- |
| 401 | UNAUTHORIZED | Chưa đăng nhập hoặc token hết hạn |
| 403 | FORBIDDEN | Người gọi không phải Trưởng nhóm của nhóm này, kể cả Thành viên nhóm thường gọi trực tiếp API |
| 404 | NOT_FOUND | Không có nhóm với mã này |
| 500 | INTERNAL_ERROR | Lỗi máy chủ |

**Ghi chú:** dùng POST dù có lúc chỉ trả lại liên kết cũ, vì endpoint có thể tạo dữ liệu. Gọi lặp lại là an toàn: không bao giờ sinh ra hai liên kết còn hiệu lực cho một nhóm. Phần đầu của `inviteUrl` lấy từ `CORS_ORIGIN` theo thứ tự ưu tiên trong mục “Các điểm đã thống nhất sau review”. `token` và `inviteUrl` chỉ trả cho Trưởng nhóm.

---

### POST /api/groups/{groupId}/invite-link/regenerate

Module: TV1 · Story: US-04 · Người viết: Thư H.A. · Trạng thái: Đã làm  
Mô tả: tạo liên kết mời mới, liên kết cũ vô hiệu ngay lập tức.  
Quyền: Trưởng nhóm của nhóm.

**Tham số đường dẫn và query**

| Tên | Kiểu | Bắt buộc | Mô tả |
| --- | --- | --- | --- |
| groupId | uuid | Có | Mã nhóm |

**Nội dung gửi lên (body):** Không có.

**Kết quả thành công (201)**

```json
{
  "data": {
    "token": "k9VbT4nYc1ZsLd8WpRfH3uJaE0oIiKxN5vMtAq7G2mX",
    "inviteUrl": "https://studysync.example.com/invite/k9VbT4nYc1ZsLd8WpRfH3uJaE0oIiKxN5vMtAq7G2mX",
    "expiresAt": "2026-11-12T15:30:00.000Z"
  }
}
```

**Lỗi có thể gặp**

| Mã HTTP | error.code | Điều kiện |
| --- | --- | --- |
| 401 | UNAUTHORIZED | Chưa đăng nhập hoặc token hết hạn |
| 403 | FORBIDDEN | Người gọi không phải Trưởng nhóm của nhóm này |
| 404 | NOT_FOUND | Không có nhóm với mã này |
| 500 | INTERNAL_ERROR | Lỗi máy chủ |

**Ghi chú:** người mở liên kết cũ nhận 404 NOT_FOUND từ `GET /api/invitations/{token}` với cùng thông báo như liên kết hết hạn.

---

### GET /api/invitations/{token}

Module: TV1 · Story: US-05 · Người viết: Thư H.A. · Trạng thái: Đã làm  
Mô tả: kiểm tra liên kết mời và lấy tên nhóm để hiện ở màn hình lời mời, trước cả khi người mở đăng nhập.  
Quyền: công khai.

**Tham số đường dẫn và query**

| Tên | Kiểu | Bắt buộc | Mô tả |
| --- | --- | --- | --- |
| token | string | Có | Mã trong liên kết mời |

**Kết quả thành công (200)**

```json
{
  "data": {
    "groupName": "Đồ án NMCNPM nhóm 04",
    "expiresAt": "2026-11-12T13:00:00.000Z"
  }
}
```

**Lỗi có thể gặp**

| Mã HTTP | error.code | Điều kiện |
| --- | --- | --- |
| 404 | NOT_FOUND | Mã không tồn tại, đã hết hạn hoặc đã bị thay bằng liên kết mới. Thông báo: "Liên kết mời không hợp lệ hoặc đã hết hạn" |
| 500 | INTERNAL_ERROR | Lỗi máy chủ |

**Ghi chú:** endpoint công khai nên chỉ trả tên nhóm và hạn của liên kết, không trả số thành viên hay tên thành viên. Không phân biệt "không tồn tại", "hết hạn" và "đã bị thay" trong thông báo, để người ngoài không dò được trạng thái của mã.

---

### POST /api/invitations/{token}/join

Module: TV1 · Story: US-05 · Người viết: Thư H.A. · Trạng thái: Đã làm  
Mô tả: người dùng đã đăng nhập tham gia nhóm bằng liên kết mời còn hiệu lực và trở thành Thành viên nhóm.  
Quyền: đã đăng nhập.

**Tham số đường dẫn và query**

| Tên | Kiểu | Bắt buộc | Mô tả |
| --- | --- | --- | --- |
| token | string | Có | Mã trong liên kết mời |

**Nội dung gửi lên (body):** Không có.

**Kết quả thành công (201 hoặc 200)**

201 khi vừa vào nhóm mới, 200 khi người gọi đã là thành viên từ trước:

```json
{
  "data": {
    "group": {
      "id": "7d2c9a51-6b3e-4f08-8a1d-5e9c2b4f7a33",
      "name": "Đồ án NMCNPM nhóm 04",
      "myRole": "member",
      "memberCount": 5,
      "createdAt": "2026-11-05T13:00:00.000Z"
    },
    "alreadyMember": false
  }
}
```

Khi đã là thành viên, `alreadyMember` là `true`, API không tạo thêm dòng thành viên và giữ nguyên vai trò hiện tại. Frontend hiển thị "Bạn đã là thành viên của nhóm này" rồi chuyển vào nhóm.

**Lỗi có thể gặp**

| Mã HTTP | error.code | Điều kiện |
| --- | --- | --- |
| 401 | UNAUTHORIZED | Chưa đăng nhập hoặc token hết hạn |
| 404 | NOT_FOUND | Mã không tồn tại, đã hết hạn, đã bị thay bằng liên kết mới, hoặc nhóm vừa bị xóa. Thông báo: "Liên kết mời không hợp lệ hoặc đã hết hạn" |
| 500 | INTERNAL_ERROR | Lỗi máy chủ |

**Ghi chú:** BR-02. Tư cách thành viên không làm lộ dữ liệu lịch: sau khi vào nhóm, API của nhóm chỉ trả khoảng thời gian bận hoặc rảnh của người mới, không trả tên sự kiện. Mở liên kết nhiều lần chỉ có một dòng thành viên (ràng buộc `uq_group_members_group_id_user_id`). Chưa có giới hạn số thành viên mỗi nhóm.

---

### PUT /api/groups/{groupId}/leader

Module: TV1 · Story: US-07 · Người viết: Thư H.A. · Trạng thái: Đã làm  
Mô tả: Trưởng nhóm chuyển quyền Trưởng nhóm cho một Thành viên nhóm khác và ở lại nhóm với vai trò Thành viên nhóm.  
Quyền: Trưởng nhóm của nhóm.

**Tham số đường dẫn và query**

| Tên | Kiểu | Bắt buộc | Mô tả |
| --- | --- | --- | --- |
| groupId | uuid | Có | Mã nhóm |

**Nội dung gửi lên (body)**

| Tên | Kiểu | Bắt buộc | Mô tả |
| --- | --- | --- | --- |
| userId | uuid | Có | Người nhận quyền Trưởng nhóm, phải là thành viên khác của nhóm |

```json
{ "userId": "5c1e8d27-9a4b-4e3f-b6d1-2f7a0c8e4b19" }
```

**Kết quả thành công (200)**

```json
{
  "data": {
    "groupId": "7d2c9a51-6b3e-4f08-8a1d-5e9c2b4f7a33",
    "leaderUserId": "5c1e8d27-9a4b-4e3f-b6d1-2f7a0c8e4b19",
    "myRole": "member"
  }
}
```

**Lỗi có thể gặp**

| Mã HTTP | error.code | Điều kiện |
| --- | --- | --- |
| 400 | VALIDATION_ERROR | Thiếu `userId`, không đúng dạng UUID, hoặc trùng với chính người gọi |
| 401 | UNAUTHORIZED | Chưa đăng nhập hoặc token hết hạn |
| 403 | FORBIDDEN | Người gọi không phải Trưởng nhóm của nhóm này |
| 404 | NOT_FOUND | Không có nhóm với mã này, hoặc người nhận không còn là thành viên của nhóm ("Thành viên không còn trong nhóm") |
| 500 | INTERNAL_ERROR | Lỗi máy chủ |

**Ghi chú:** việc hạ Trưởng nhóm cũ và nâng người mới chạy trong một transaction (xem mục Transaction trong từ điển dữ liệu), nên nhóm không có lúc nào thiếu hoặc thừa Trưởng nhóm. Người nhận quyền bị đặt lại `canOrganizeMeetings` về `false` vì Trưởng nhóm mặc nhiên có quyền tổ chức họp. Nếu Trưởng nhóm muốn rời hẳn nhóm thì gọi `POST /api/groups/{groupId}/leave` kèm `successorId`, không cần gọi endpoint này trước. Trên giao diện v0.3, Trưởng nhóm có thể chọn “Chuyển quyền Trưởng nhóm” từ danh sách thành viên của nhóm.

---

### POST /api/groups/{groupId}/leave

Module: TV1 · Story: US-07 · Người viết: Thư H.A. · Trạng thái: Đã làm  
Mô tả: người đang đăng nhập rời nhóm. Trưởng nhóm rời khi nhóm còn thành viên khác thì phải chỉ định người kế nhiệm. Thành viên cuối cùng rời thì nhóm bị xóa.  
Quyền: thành viên của nhóm.

**Tham số đường dẫn và query**

| Tên | Kiểu | Bắt buộc | Mô tả |
| --- | --- | --- | --- |
| groupId | uuid | Có | Mã nhóm |

**Nội dung gửi lên (body)**

| Tên | Kiểu | Bắt buộc | Mô tả |
| --- | --- | --- | --- |
| successorId | uuid | Chỉ khi người rời là Trưởng nhóm và nhóm còn thành viên khác | Người kế nhiệm làm Trưởng nhóm, phải là thành viên khác của nhóm. Bỏ qua nếu người rời là Thành viên nhóm thường |
| confirmDelete | boolean | Không | Xác nhận ý định giải tán nhóm (`true` khi đã xác nhận rời với tư cách thành viên cuối cùng; `false` khi xác nhận rời bình thường hoặc chuyển quyền). Nếu trạng thái nhóm thực tế thay đổi trái với ý định (ví dụ thành viên kế nhiệm vừa rời trước đó), API trả `409 CONFLICT` và giữ nguyên nhóm |

```json
{ "successorId": "5c1e8d27-9a4b-4e3f-b6d1-2f7a0c8e4b19" }
```

Thành viên thường rời nhóm không cần body.

**Kết quả thành công (200)**

```json
{
  "data": {
    "groupId": "7d2c9a51-6b3e-4f08-8a1d-5e9c2b4f7a33",
    "groupDeleted": false
  }
}
```

`groupDeleted` là `true` khi người rời là thành viên duy nhất còn lại và nhóm đã bị xóa cùng liên kết mời, thẻ Kanban và lời mời họp của nhóm. Lịch và việc cần làm cá nhân giữ nguyên.

**Lỗi có thể gặp**

| Mã HTTP | error.code | Điều kiện |
| --- | --- | --- |
| 400 | VALIDATION_ERROR | Người rời là Trưởng nhóm, nhóm còn thành viên khác mà thiếu `successorId`, hoặc `successorId` trùng với chính người rời |
| 401 | UNAUTHORIZED | Chưa đăng nhập hoặc token hết hạn |
| 403 | FORBIDDEN | Người gọi không thuộc nhóm |
| 404 | NOT_FOUND | Không có nhóm với mã này, hoặc `successorId` không còn là thành viên của nhóm ("Thành viên không còn trong nhóm") |
| 409 | CONFLICT | Trạng thái thành viên đã thay đổi so với ý định đã xác nhận (ví dụ người kế nhiệm vừa rời nên rời nhóm sẽ giải tán nhóm khi chưa xác nhận `confirmDelete`) |
| 500 | INTERNAL_ERROR | Lỗi máy chủ |

Ví dụ lỗi 400:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Trưởng nhóm phải chọn người kế nhiệm trước khi rời nhóm",
    "details": [{ "field": "successorId", "issue": "bắt buộc khi Trưởng nhóm rời nhóm còn thành viên khác" }]
  }
}
```

**Ghi chú:** toàn bộ các nhánh (chuyển Trưởng nhóm rồi rời, rời thường, xóa nhóm) chạy trong một transaction, và dòng `groups` được khóa trước để hai người cuối cùng rời cùng lúc không để lại nhóm rỗng. Rời nhóm làm lịch cá nhân của người đó không còn được tính vào giờ rảnh chung của nhóm. Quyền ủy quyền tổ chức họp (U036) mất theo. Thẻ Kanban đang giao cho người rời trở về trạng thái chưa giao (U043). Dùng POST thay vì DELETE vì có body và vì thao tác không chỉ xóa một dòng.

---

### GET /api/groups/{groupId}/members

Module: TV1 · Story: US-07 · Người viết: Thư H.A. · Trạng thái: Đã làm  
Mô tả: lấy danh sách thành viên hiện tại của nhóm (Trưởng nhóm đứng đầu, sau đó theo `joinedAt` tăng dần).  
Quyền: thành viên của nhóm.

**Tham số đường dẫn và query**

| Tên | Kiểu | Bắt buộc | Mô tả |
| --- | --- | --- | --- |
| groupId | uuid | Có | Mã nhóm |

**Kết quả thành công (200)**

```json
{
  "data": {
    "members": [
      {
        "userId": "0b8f6f5e-2c1a-4c7e-9d4b-3a5f1e7c9a10",
        "displayName": "Nguyễn Văn An",
        "role": "leader",
        "canOrganizeMeetings": false,
        "joinedAt": "2026-11-05T13:00:00.000Z"
      },
      {
        "userId": "5c1e8d27-9a4b-4e3f-b6d1-2f7a0c8e4b19",
        "displayName": "Trần Thị Bình",
        "role": "member",
        "canOrganizeMeetings": true,
        "joinedAt": "2026-11-06T02:30:00.000Z"
      }
    ]
  }
}
```

**Lỗi có thể gặp**

| Mã HTTP | error.code | Điều kiện |
| --- | --- | --- |
| 400 | VALIDATION_ERROR | `groupId` không đúng định dạng UUID |
| 401 | UNAUTHORIZED | Chưa đăng nhập hoặc token hết hạn |
| 403 | FORBIDDEN | Người gọi không thuộc nhóm |
| 404 | NOT_FOUND | Không có nhóm với mã này |
| 500 | INTERNAL_ERROR | Lỗi máy chủ |

**Ghi chú:** BR-02. Không trả `email` và không trả dữ liệu lịch cá nhân của thành viên. `canOrganizeMeetings` luôn là `false` với Trưởng nhóm.

---

### DELETE /api/groups/{groupId}/members/{userId}

Module: TV1 · Story: US-07 · Người viết: Thư H.A. · Trạng thái: Đã làm  
Mô tả: Trưởng nhóm xóa một thành viên khác khỏi nhóm. Thẻ Kanban đang giao cho thành viên bị xóa trở về chưa giao và lời mời họp nhóm của người đó bị xóa.  
Quyền: Trưởng nhóm của nhóm.

**Tham số đường dẫn và query**

| Tên | Kiểu | Bắt buộc | Mô tả |
| --- | --- | --- | --- |
| groupId | uuid | Có | Mã nhóm |
| userId | uuid | Có | Mã thành viên cần xóa (phải khác người gọi) |

**Nội dung gửi lên (body):** Không có.

**Kết quả thành công (204):** Không có nội dung.

**Lỗi có thể gặp**

| Mã HTTP | error.code | Điều kiện |
| --- | --- | --- |
| 400 | VALIDATION_ERROR | `groupId` hoặc `userId` sai định dạng UUID, hoặc tự xóa chính mình |
| 401 | UNAUTHORIZED | Chưa đăng nhập hoặc token hết hạn |
| 403 | FORBIDDEN | Người gọi không phải Trưởng nhóm của nhóm này |
| 404 | NOT_FOUND | Không có nhóm với mã này, hoặc thành viên không còn trong nhóm ("Thành viên không còn trong nhóm") |
| 500 | INTERNAL_ERROR | Lỗi máy chủ |

---

### DELETE /api/groups/{groupId}

Module: TV1 · Story: US-07 · Người viết: Thư H.A. · Trạng thái: Đã làm  
Mô tả: Trưởng nhóm giải tán (xóa vĩnh viễn) nhóm cùng liên kết mời, danh sách thành viên, thẻ Kanban và lời mời họp của nhóm. Lịch và việc cần làm cá nhân của các thành viên giữ nguyên.  
Quyền: Trưởng nhóm của nhóm.

**Tham số đường dẫn và query**

| Tên | Kiểu | Bắt buộc | Mô tả |
| --- | --- | --- | --- |
| groupId | uuid | Có | Mã nhóm |

**Nội dung gửi lên (body):** Không có.

**Kết quả thành công (204):** Không có nội dung.

**Lỗi có thể gặp**

| Mã HTTP | error.code | Điều kiện |
| --- | --- | --- |
| 400 | VALIDATION_ERROR | `groupId` không đúng định dạng UUID |
| 401 | UNAUTHORIZED | Chưa đăng nhập hoặc token hết hạn |
| 403 | FORBIDDEN | Người gọi không phải Trưởng nhóm của nhóm này |
| 404 | NOT_FOUND | Không có nhóm với mã này |
| 500 | INTERNAL_ERROR | Lỗi máy chủ |

---

### Các điểm đã thống nhất sau review (Nhi)

1. **Địa chỉ gốc dựng `inviteUrl`:** Giữ `CORS_ORIGIN` (khai báo trong `.env.example`), không thêm biến `CLIENT_URL` (đã thống nhất ở #56 và Template 5). Backend bỏ mục rỗng và `*`. Trong production, backend ưu tiên origin đầu tiên không trỏ đến `localhost` hoặc `127.0.0.1`. Nếu không có origin ưu tiên, backend dùng mục hợp lệ đầu tiên, mặc định là `http://localhost:5173` khi danh sách không có mục phù hợp.
2. **Quy định mật khẩu và thuật toán băm:** Sử dụng thuật toán `bcrypt` qua thư viện `bcryptjs` với cost factor 10 (thuần JS). Giới hạn độ dài mật khẩu từ 8 đến 72 ký tự, gồm cả chữ cái và chữ số; backend kiểm tra thêm `Buffer.byteLength(password, 'utf8') <= 72` do giới hạn 72 byte của bcrypt. Vi phạm trả lỗi `400 VALIDATION_ERROR` với thông báo `"Mật khẩu từ 8 đến 72 ký tự, gồm cả chữ cái và chữ số"`.
3. **Cơ chế đăng xuất:** Đăng xuất thông thường do frontend thực hiện. Đổi mật khẩu và `POST /api/auth/logout-all` thu hồi token cũ bằng phiên bản token của người dùng (PR #262, Issue #202).
4. **Endpoint `GET /api/invitations/{token}`:** Đồng ý giữ công khai (public) để hiển thị tên nhóm và hạn dùng trên màn hình lời mời trước khi yêu cầu sinh viên đăng nhập, khớp luồng use case U005 (bước 2 kiểm tra mã, bước 3 kiểm tra đăng nhập) và yêu cầu 1.8.

---

### Sơ đồ tuần tự TV1

> Các sơ đồ tuần tự dưới đây được xây dựng theo đúng quy ước chung (5 cột cố định `Sinh viên → Frontend → API → Service → CSDL`, header `%%{init: {'theme': 'neutral'}}%%`, `autonumber` tự động, mã HTTP rõ ràng, rẽ nhánh `alt`/`else`, thanh thực thi Activation Bar và gắn nhãn quy tắc `Note BR-xx`), phản ánh đầy đủ quy trình xác thực JWT (BR-07), bảo mật liên kết mời công khai, và cơ chế tiếp nhận thành viên nguyên tử.

#### Sơ đồ 1. Đăng nhập hệ thống (U002, US-02)

Sơ đồ mô tả quy trình đăng nhập bằng email và mật khẩu: kiểm tra tính hợp lệ dữ liệu đầu vào tại API, truy vấn người dùng theo email chuẩn hóa (lower/btrim), so khớp mật khẩu bằng `bcrypt.compare()`, từ chối với lỗi `401 UNAUTHORIZED` nếu thông tin sai, và cấp phát JWT token có thời hạn 7 ngày (`BR-07 UTC`) khi thông tin chính xác.

```mermaid
%%{init: {'theme': 'neutral'}}%%
sequenceDiagram
    autonumber
    actor ND as Sinh viên
    participant FE as Frontend
    participant API as API
    participant SVC as AuthService
    participant DB as CSDL

    ND->>FE: Nhập email, mật khẩu và bấm Đăng nhập
    FE->>FE: Kiểm tra sơ bộ email hợp lệ và mật khẩu không rỗng
    FE->>API: POST /api/auth/login (email, password)
    activate API
    API->>API: Kiểm tra định dạng chuỗi của email và password
    alt Thiếu email hoặc mật khẩu, hoặc email sai định dạng
        API-->>FE: 400 VALIDATION_ERROR
        FE-->>ND: Báo lỗi yêu cầu nhập đầy đủ email và mật khẩu hợp lệ
    else Dữ liệu đầu vào hợp lệ
        API->>SVC: Yêu cầu đăng nhập (email, password)
        activate SVC
        Note over SVC: Chuẩn hóa email về chữ thường và cắt khoảng trắng hai đầu
        SVC->>DB: SELECT id, email, password_hash, display_name, created_at FROM users WHERE email = lower(btrim($1))
        activate DB
        DB-->>SVC: Bản ghi người dùng (hoặc null nếu không tìm thấy)
        deactivate DB

        alt Email không tồn tại hoặc mật khẩu sai
            Note over SVC: So khớp mật khẩu với bcrypt.compare() thất bại
            SVC-->>API: Lỗi xác thực người dùng (UNAUTHORIZED)
            deactivate SVC
            API-->>FE: 401 UNAUTHORIZED { message: "Email hoặc mật khẩu không chính xác" }
            FE-->>ND: Hiển thị thông báo Email hoặc mật khẩu không chính xác
        else Thông tin đăng nhập chính xác
            Note over SVC: bcrypt.compare() khớp, tạo JWT token hiệu lực 7 ngày (BR-07 UTC)
            SVC->>SVC: Ký JWT chứa sub (userId), email bằng JWT_SECRET
            SVC-->>API: Dữ liệu token, expiresAt và thông tin user
            deactivate SVC
            API-->>FE: 200 OK { data: { token, expiresAt, user } }
            FE->>FE: Lưu token vào storage trình duyệt và cập nhật trạng thái đăng nhập
            FE-->>ND: Chuyển hướng người dùng vào màn hình chính
        end
    end
    deactivate API
```

#### Sơ đồ 2. Tham gia nhóm bằng liên kết mời (U005, US-05)

Sơ đồ mô tả quy trình 2 giai đoạn của tính năng tham gia nhóm bằng liên kết mời:
- **Giai đoạn 1 (Công khai):** Người dùng mở liên kết mời chứa mã token, gọi `GET /api/invitations/{token}` để kiểm tra hiệu lực liên kết và lấy tên nhóm hiển thị màn hình xác nhận (chỉ trả về `groupName` và `expiresAt`, không để lộ thông tin thành viên nội bộ; trả về `404 NOT_FOUND` nếu token hết hạn > 7 ngày hoặc không tồn tại).
- **Giai đoạn 2 (Đã đăng nhập):** Người dùng bấm xác nhận tham gia nhóm, gọi `POST /api/invitations/{token}/join` kèm Bearer JWT token. Hệ thống kiểm tra tư cách thành viên: nếu đã là thành viên thì trả về `200 OK` kèm `alreadyMember: true` và chuyển hướng vào nhóm; nếu chưa thì thêm bản ghi vào `group_members` (`role = 'member'`) và phản hồi `201 CREATED` kèm `alreadyMember: false`. Dữ liệu cá nhân được bảo vệ theo `BR-02` (nhóm chỉ thấy trạng thái bận/rảnh).

```mermaid
%%{init: {'theme': 'neutral'}}%%
sequenceDiagram
    autonumber
    actor ND as Sinh viên
    participant FE as Frontend
    participant API as API
    participant SVC as GroupService
    participant DB as CSDL

    Note over ND,DB: Giai đoạn 1 - Xem thông tin nhóm trước khi tham gia (Công khai)
    ND->>FE: Mở liên kết mời chứa mã token trên trình duyệt
    FE->>API: GET /api/invitations/{token} (Công khai)
    activate API
    API->>SVC: Yêu cầu kiểm tra liên kết mời (token)
    activate SVC
    SVC->>DB: SELECT g.name AS group_name, i.expires_at FROM invitation_links i JOIN groups g ON i.group_id = g.id WHERE i.token = $1 AND i.expires_at > now()
    activate DB
    DB-->>SVC: Thông tin nhóm và hạn dùng (hoặc null)
    deactivate DB

    alt Mã token không tồn tại, hết hạn (> 7 ngày) hoặc bị thay thế
        SVC-->>API: Lỗi liên kết không hợp lệ (NOT_FOUND)
        deactivate SVC
        API-->>FE: 404 NOT_FOUND { message: "Liên kết mời không hợp lệ hoặc đã hết hạn" }
        deactivate API
        FE-->>ND: Báo lỗi liên kết mời không hợp lệ hoặc đã hết hạn
    else Liên kết còn hiệu lực
        Note over SVC,API: Chỉ trả về tên nhóm và hạn dùng để bảo mật (không lộ danh sách thành viên)
        SVC-->>API: Dữ liệu groupName và expiresAt
        deactivate SVC
        API-->>FE: 200 OK { data: { groupName, expiresAt } }
        deactivate API
        FE-->>ND: Hiển thị màn hình xác nhận tham gia nhóm kèm tên nhóm

        Note over ND,DB: Giai đoạn 2 - Xác nhận tham gia nhóm đồ án (Yêu cầu đăng nhập)
        ND->>FE: Bấm nút Tham gia nhóm
        FE->>API: POST /api/invitations/{token}/join (Bearer JWT token)
        activate API
        API->>API: Xác thực JWT của sinh viên
        alt Chưa đăng nhập hoặc token hết hạn
            API-->>FE: 401 UNAUTHORIZED
            deactivate API
            FE-->>ND: Yêu cầu sinh viên đăng nhập trước khi vào nhóm
        else Token JWT hợp lệ
            API->>SVC: Yêu cầu gia nhập nhóm (userId, token)
            activate SVC
            SVC->>DB: SELECT group_id FROM invitation_links WHERE token = $1 AND expires_at > now()
            activate DB
            DB-->>SVC: group_id của liên kết (hoặc null nếu vừa hết hạn/bị thay thế)
            deactivate DB

            alt Liên kết vừa hết hạn hoặc không còn hiệu lực
                SVC-->>API: Lỗi liên kết không hợp lệ (NOT_FOUND)
                deactivate SVC
                API-->>FE: 404 NOT_FOUND { message: "Liên kết mời không hợp lệ hoặc đã hết hạn" }
                deactivate API
                FE-->>ND: Báo lỗi liên kết mời không còn hiệu lực
            else Liên kết còn hiệu lực
                SVC->>DB: SELECT role FROM group_members WHERE group_id = $1 AND user_id = $2
                activate DB
                DB-->>SVC: Bản ghi thành viên (hoặc null)
                deactivate DB

                alt Sinh viên đã là thành viên của nhóm từ trước
                    Note over SVC,API: Không tạo dòng mới, giữ nguyên vai trò và báo thành công kèm cờ alreadyMember
                    SVC-->>API: Thông tin nhóm và alreadyMember = true
                    deactivate SVC
                    API-->>FE: 200 OK { data: { group, alreadyMember: true } }
                    deactivate API
                    FE-->>ND: Hiển thị Bạn đã là thành viên của nhóm này và mở nhóm
                else Sinh viên mới gia nhập nhóm lần đầu
                    Note over SVC,DB: BR-02: Vào nhóm chỉ thấy trạng thái bận/rảnh, không thấy sự kiện riêng tư
                    SVC->>DB: INSERT INTO group_members (group_id, user_id, role, can_organize_meetings, joined_at) VALUES ($1, $2, 'member', false, now())
                    activate DB
                    DB-->>SVC: Bản ghi thành viên mới đã lưu
                    deactivate DB
                    SVC-->>API: Thông tin nhóm và alreadyMember = false
                    deactivate SVC
                    API-->>FE: 201 CREATED { data: { group, alreadyMember: false } }
                    deactivate API
                    FE-->>ND: Thông báo tham gia thành công và mở không gian làm việc của nhóm
                end
            end
        end
    end
```

<!-- TV1:END -->

---

## TV2 – Lịch, sự kiện cố định và việc cần làm

<!-- Vùng của TV2: chỉ sửa trong vùng này để tránh xung đột khi merge. -->

<!-- TV2:BEGIN -->

Trạng thái endpoint: xem bảng bên dưới · Người viết: Hưng · Người review: Thư H.A. · Cập nhật: 11/11/2026

Phạm vi: US-08 đến US-15. Use case: U011 đến U015. Mọi endpoint tuân thủ quy ước chung ở đầu tài liệu (RESTful, JSON UTF-8, tiền tố `/api`, camelCase, định danh UUID, thời gian ISO 8601 UTC có hậu tố `Z` và luôn có mili giây khi API trả về, dạng phản hồi `data`, `warnings`, `error`).

### Quy định nghiệp vụ áp dụng cho TV2

| Quy định | Nội dung áp dụng |
| --- | --- |
| **BR-01 (Trùng lịch cố định)** | Cho phép lưu sự kiện cố định trùng nhau vào CSDL kèm cảnh báo `FIXED_EVENT_OVERLAP`. Hai sự kiện tiếp giáp thời gian ($endsAt_1 = startsAt_2$) không tính là trùng lịch. Ràng buộc thời gian bắt buộc $endsAt > startsAt$. |
| **BR-02 (Bảo mật riêng tư)** | Mọi thông tin chi tiết sự kiện (`title`, `location`, `notes`, `kind`, `source`) và việc cần làm (`tasks`) là dữ liệu riêng tư của cá nhân. API nhóm (TV4) tìm giờ họp chỉ được trả `startsAt` và `endsAt` (biểu thị khung giờ "Bận"). |
| **BR-04 (Ràng buộc việc cần làm)** | Việc cần làm bắt buộc phải có hạn chót `dueAt`. Nếu tạo/sửa việc có hạn chót đã qua so với hiện tại, hệ thống vẫn cho lưu và trả cảnh báo `DEADLINE_PASSED`. Thời lượng ước tính `durationMinutes` mặc định là 60 phút (1 giờ) khi người dùng xóa trống hoặc không nhập. |
| **BR-05 (Giới hạn dung lượng tệp)** | Tệp nạp (`.ics`, `.csv`) có dung lượng tối đa 5 MB (chính xác 5.242.880 byte). Nếu vượt quá, API trả về ngay mã lỗi HTTP `413 FILE_TOO_LARGE`. |
| **BR-06 (Nguyên tắc dừng ngắt - Atomic Rejection)** | Nếu tệp import sai định dạng cấu trúc hoặc có bất kỳ dòng nào bị lỗi, hệ thống từ chối toàn bộ tệp (không lưu bất kỳ dòng nào vào CSDL), trả mã lỗi HTTP `422 FILE_INVALID` kèm danh sách tối đa 20 dòng lỗi đầu tiên (`details`) và tổng số lỗi thực tế (`totalErrors`). |
| **BR-07 (Chuẩn hóa múi giờ)** | Mọi mốc thời gian lưu trữ và truyền nhận qua API đều chuẩn hóa theo giờ quốc tế UTC (hậu tố `Z`). Giao diện người dùng tại Việt Nam chịu trách nhiệm hiển thị theo múi giờ `Asia/Ho_Chi_Minh` (UTC+7). Tuần bắt đầu từ Thứ 2 đến Chủ nhật. |
| **BR-08 (Giới hạn độ dài tên)** | Tên sự kiện cố định và tên việc cần làm có độ dài tối đa 200 ký tự sau khi chuẩn hóa Unicode NFC và cắt bỏ khoảng trắng hai đầu (`btrim`). Tối thiểu 1 ký tự sau khi cắt khoảng trắng. |

### Kiểu dữ liệu dùng chung trong TV2

**FixedEvent (Sự kiện cố định):**

```json
{
  "id": "11111111-2222-4333-8444-555555555555",
  "title": "Nhập môn Công nghệ phần mềm (Lý thuyết)",
  "kind": "class",
  "startsAt": "2026-11-16T00:30:00.000Z",
  "endsAt": "2026-11-16T04:10:00.000Z",
  "location": "Phòng C.42, CS1",
  "notes": "Buổi học lý thuyết hàng tuần",
  "source": "manual",
  "recurringRuleId": "33333333-4444-4555-8666-777777777777",
  "importedFileId": null,
  "hasOverlap": false,
  "createdAt": "2026-11-11T02:00:00.000Z",
  "updatedAt": "2026-11-11T02:00:00.000Z"
}
```

`kind` nhận một trong các giá trị: `class` (buổi học), `exam` (lịch thi), `work_shift` (ca làm thêm), `other` (việc cá nhân có giờ cố định khác).  
`source` nhận: `manual` (nhập tay), `ics` (tệp iCalendar), `csv` (tệp bảng tính).  
`hasOverlap` (boolean, tùy chọn): trường tính toán động (computed field) khi hiển thị lịch tuần (`GET /api/schedule/week`) hoặc truy vấn sự kiện, cho biết sự kiện có bị trùng khung thời gian với sự kiện cố định khác hay không (BR-01) để giao diện hiển thị cảnh báo; trường này không lưu thành cột trực tiếp trong bảng `fixed_events` của CSDL.

**Task (Việc cần làm cá nhân):**

```json
{
  "id": "55555555-6666-4777-8888-999999999999",
  "title": "Soạn thảo tài liệu CSDL và API module TV2",
  "dueAt": "2026-11-12T17:00:00.000Z",
  "priority": "high",
  "difficulty": "medium",
  "durationMinutes": 120,
  "isDone": false,
  "createdAt": "2026-11-11T01:00:00.000Z",
  "updatedAt": "2026-11-11T01:00:00.000Z"
}
```

`priority` nhận: `low`, `medium`, `high`.  
`difficulty` nhận: `easy`, `medium`, `hard`.

### Danh sách endpoint TV2

| Phương thức và đường dẫn | Mô tả ngắn | Story | Quyền | Trạng thái |
| --- | --- | --- | --- | --- |
| GET /api/events | Lấy danh sách sự kiện cố định theo khoảng thời gian | US-10, US-13 | Chủ tài khoản | Đã làm |
| POST /api/events | Tạo mới sự kiện cố định thủ công | US-08 | Chủ tài khoản | Đã làm |
| GET /api/events/{eventId} | Lấy chi tiết một sự kiện cố định | US-08 | Chủ tài khoản | Đã làm |
| PATCH /api/events/{eventId} | Cập nhật thông tin sự kiện cố định | US-13 | Chủ tài khoản | Đã làm |
| DELETE /api/events/{eventId} | Xóa sự kiện cố định | US-12 | Chủ tài khoản | Đã làm |
| POST /api/events/import/ics | Nạp lịch từ tệp iCalendar (.ics) | US-11 | Chủ tài khoản | Đã làm |
| POST /api/events/import/csv | Nạp lịch từ tệp bảng tính (.csv) | US-11, US-15 | Chủ tài khoản | Đã làm |
| GET /api/events/imports | Lấy lịch sử tối đa 20 đợt nạp tệp .ics/.csv gần nhất | US-11, US-15 | Chủ tài khoản | Đã làm (v1.1.0) |
| DELETE /api/events/imports/{importedFileId} | Hoàn tác một đợt nạp tệp .ics/.csv và xóa các sự kiện cố định thuộc đợt | US-11, US-15 | Chủ tài khoản | Đã làm (v1.1.0) |
| GET /api/events/export/ics | Xuất lịch cố định cá nhân ra tệp iCalendar (.ics) | US-10, US-11 | Chủ tài khoản | Đã làm (v1.2.0) |
| GET /api/events/export/csv | Xuất lịch cố định cá nhân ra tệp bảng tính (.csv) | US-10, US-11, US-15 | Chủ tài khoản | Đã làm (v1.2.0) |
| GET /api/tasks | Danh sách việc cần làm cá nhân | US-09, US-13 | Chủ tài khoản | Đã làm |
| POST /api/tasks | Tạo việc cần làm mới | US-09 | Chủ tài khoản | Đã làm |
| GET /api/tasks/{taskId} | Lấy chi tiết một việc cần làm | US-09 | Chủ tài khoản | Đã làm |
| PATCH /api/tasks/{taskId} | Cập nhật việc cần làm hoặc đánh dấu hoàn thành | US-13, US-14 | Chủ tài khoản | Đã làm |
| DELETE /api/tasks/{taskId} | Xóa việc cần làm | US-12 | Chủ tài khoản | Đã làm |
| GET /api/schedule/week | Xem lịch tuần tổng hợp | US-10, US-15 | Chủ tài khoản | Đã làm |

---

### GET /api/events

Module: TV2 · Story: US-10, US-13 · Người viết: Hưng · Trạng thái: Đã làm  
Mô tả: Lấy danh sách sự kiện cố định của sinh viên đang đăng nhập trong một khoảng thời gian nửa mở `[from, to)`.  
Quyền: Chủ tài khoản (chỉ xem sự kiện của chính mình).

**Tham số query**

| Tên | Kiểu | Bắt buộc | Mô tả |
| --- | --- | --- | --- |
| `from` | string (ISO 8601 UTC) | Có | Mốc thời gian bắt đầu khoảng tìm kiếm (ví dụ: `2026-11-16T00:00:00.000Z`) |
| `to` | string (ISO 8601 UTC) | Có | Mốc thời gian kết thúc khoảng tìm kiếm (ví dụ: `2026-11-23T00:00:00.000Z`) |

**Nội dung gửi lên (body)**

Không có.

**Kết quả thành công (200)**

```json
{
  "data": {
    "events": [
      {
        "id": "11111111-2222-4333-8444-555555555555",
        "title": "Nhập môn Công nghệ phần mềm (Lý thuyết)",
        "kind": "class",
        "startsAt": "2026-11-16T00:30:00.000Z",
        "endsAt": "2026-11-16T04:10:00.000Z",
        "location": "Phòng C.42, CS1",
        "notes": "Buổi học lý thuyết hàng tuần",
        "source": "manual",
        "recurringRuleId": "33333333-4444-4555-8666-777777777777",
        "importedFileId": null,
        "createdAt": "2026-11-11T02:00:00.000Z",
        "updatedAt": "2026-11-11T02:00:00.000Z"
      }
    ]
  }
}
```

**Lỗi có thể gặp**

| Mã HTTP | error.code | Điều kiện |
| --- | --- | --- |
| 400 | VALIDATION_ERROR | Thiếu tham số `from` hoặc `to`, sai định dạng ISO 8601 thiếu hậu tố `Z` (BR-07), hoặc `to <= from` |
| 401 | UNAUTHORIZED | Chưa đăng nhập hoặc token hết hạn |
| 500 | INTERNAL_ERROR | Lỗi máy chủ |

Ghi chú: Khoảng thời gian tính theo nửa mở `[from, to)`. Hệ thống trả về mọi sự kiện có khoảng thời gian giao nhau với khoảng tìm kiếm: $startsAt < to \land endsAt > from$. Tiêu chuẩn sắp xếp áp dụng `ORDER BY starts_at ASC, ends_at ASC, id ASC` để đảm bảo thứ tự dữ liệu hoàn toàn tất định và nhất quán giữa các lần gọi.

---

### POST /api/events

Module: TV2 · Story: US-08 · Người viết: Hưng · Trạng thái: Đã làm  
Mô tả: Thêm mới một sự kiện cố định thủ công vào lịch cá nhân.  
Quyền: Chủ tài khoản.

**Tham số đường dẫn và query**

Không có.

**Nội dung gửi lên (body)**

| Tên | Kiểu | Bắt buộc | Mô tả |
| --- | --- | --- | --- |
| `title` | string | Có | Tên sự kiện, tối đa 200 ký tự Unicode NFC sau khi cắt khoảng trắng hai đầu (BR-08) |
| `kind` | string | Không | Loại sự kiện: `class`, `exam`, `work_shift`, `other` (mặc định: `class`) |
| `startsAt` | string (ISO 8601 UTC) | Có | Thời điểm bắt đầu sự kiện (hậu tố `Z`, BR-07) |
| `endsAt` | string (ISO 8601 UTC) | Có | Thời điểm kết thúc sự kiện, bắt buộc sau `startsAt` (BR-01, BR-07) |
| `location` | string | Không | Địa điểm hoặc phòng học |
| `notes` | string | Không | Ghi chú thêm cho sự kiện |
| `isRecurring` | boolean | Không | `true` để tạo quy tắc lặp hằng tuần (`weekly`) và tự sinh sự kiện cho 12 tuần liên tiếp; mặc định `false` |

```json
{
  "title": "Nhập môn Công nghệ phần mềm (Lý thuyết)",
  "kind": "class",
  "startsAt": "2026-11-16T00:30:00.000Z",
  "endsAt": "2026-11-16T04:10:00.000Z",
  "location": "Phòng C.42, CS1",
  "notes": "Buổi học lý thuyết hàng tuần"
}
```

**Kết quả thành công (201)**

*Trường hợp thành công không trùng lịch:*

```json
{
  "data": {
    "id": "11111111-2222-4333-8444-555555555555",
    "title": "Nhập môn Công nghệ phần mềm (Lý thuyết)",
    "kind": "class",
    "startsAt": "2026-11-16T00:30:00.000Z",
    "endsAt": "2026-11-16T04:10:00.000Z",
    "location": "Phòng C.42, CS1",
    "notes": "Buổi học lý thuyết hàng tuần",
    "source": "manual",
    "recurringRuleId": null,
    "importedFileId": null,
    "createdAt": "2026-11-11T02:00:00.000Z",
    "updatedAt": "2026-11-11T02:00:00.000Z"
  }
}
```

*Trường hợp thành công kèm cảnh báo trùng lịch (BR-01):*

```json
{
  "data": {
    "id": "11111111-2222-4333-8444-555555555555",
    "title": "Nhập môn Công nghệ phần mềm (Lý thuyết)",
    "kind": "class",
    "startsAt": "2026-11-16T00:30:00.000Z",
    "endsAt": "2026-11-16T04:10:00.000Z",
    "location": "Phòng C.42, CS1",
    "notes": "Buổi học lý thuyết hàng tuần",
    "source": "manual",
    "recurringRuleId": null,
    "importedFileId": null,
    "createdAt": "2026-11-11T02:00:00.000Z",
    "updatedAt": "2026-11-11T02:00:00.000Z"
  },
  "warnings": [
    {
      "code": "FIXED_EVENT_OVERLAP",
      "message": "Sự kiện cố định vừa tạo bị trùng thời gian với sự kiện khác trong lịch cá nhân",
      "details": [
        {
          "field": "startsAt",
          "issue": "Trùng thời gian với sự kiện: Luyện thi TOEIC (02:00 - 03:30 UTC)"
        }
      ]
    }
  ]
}
```

**Cảnh báo có thể gặp**

| Mã cảnh báo (`warnings[].code`) | Điều kiện |
| --- | --- |
| `FIXED_EVENT_OVERLAP` | Sự kiện vừa tạo bị chồng lấn thời gian với ít nhất một sự kiện cố định khác của người dùng ($startsAt < existing.endsAt \land endsAt > existing.startsAt$). Vẫn lưu thành công vào CSDL theo BR-01 |

**Lỗi có thể gặp**

| Mã HTTP | error.code | Điều kiện |
| --- | --- | --- |
| 400 | VALIDATION_ERROR | Tiêu đề để trống hoặc toàn khoảng trắng; tiêu đề quá 200 ký tự NFC (BR-08); thiếu `startsAt` hoặc `endsAt`; chuỗi thời gian thiếu hậu tố `Z` (BR-07); `endsAt <= startsAt` (thời gian kết thúc phải sau thời gian bắt đầu); `kind` không thuộc danh mục hợp lệ |
| 401 | UNAUTHORIZED | Chưa đăng nhập hoặc token hết hạn |
| 500 | INTERNAL_ERROR | Lỗi máy chủ |

Ghi chú: Hai sự kiện tiếp giáp giờ nhau ($endsAt_1 = startsAt_2$) không tính là trùng lịch (BR-01).

---

### GET /api/events/{eventId}

Module: TV2 · Story: US-08 · Người viết: Hưng · Trạng thái: Đã làm  
Mô tả: Lấy thông tin chi tiết một sự kiện cố định theo mã định danh `eventId`.  
Quyền: Chủ tài khoản sở hữu sự kiện.

**Tham số đường dẫn**

| Tên | Kiểu | Bắt buộc | Mô tả |
| --- | --- | --- | --- |
| `eventId` | uuid | Có | Mã định danh sự kiện cố định |

**Nội dung gửi lên (body)**

Không có.

**Kết quả thành công (200)**

```json
{
  "data": {
    "id": "11111111-2222-4333-8444-555555555555",
    "title": "Nhập môn Công nghệ phần mềm (Lý thuyết)",
    "kind": "class",
    "startsAt": "2026-11-16T00:30:00.000Z",
    "endsAt": "2026-11-16T04:10:00.000Z",
    "location": "Phòng C.42, CS1",
    "notes": "Buổi học lý thuyết hàng tuần",
    "source": "manual",
    "recurringRuleId": "33333333-4444-4555-8666-777777777777",
    "importedFileId": null,
    "createdAt": "2026-11-11T02:00:00.000Z",
    "updatedAt": "2026-11-11T02:00:00.000Z"
  }
}
```

**Lỗi có thể gặp**

| Mã HTTP | error.code | Điều kiện |
| --- | --- | --- |
| 400 | VALIDATION_ERROR | `eventId` không phải định dạng UUID hợp lệ |
| 401 | UNAUTHORIZED | Chưa đăng nhập hoặc token hết hạn |
| 404 | NOT_FOUND | Không tìm thấy sự kiện, hoặc sự kiện thuộc người dùng khác |
| 500 | INTERNAL_ERROR | Lỗi máy chủ |

---

### PATCH /api/events/{eventId}

Module: TV2 · Story: US-13 · Người viết: Hưng · Trạng thái: Đã làm  
Mô tả: Cập nhật thông tin sự kiện cố định (chỉ sửa đổi các trường được gửi lên trong body).  
Quyền: Chủ tài khoản sở hữu sự kiện.

**Tham số đường dẫn**

| Tên | Kiểu | Bắt buộc | Mô tả |
| --- | --- | --- | --- |
| `eventId` | uuid | Có | Mã định danh sự kiện cố định |

**Nội dung gửi lên (body)**

| Tên | Kiểu | Bắt buộc | Mô tả |
| --- | --- | --- | --- |
| `title` | string | Không | Tên sự kiện cập nhật, tối đa 200 ký tự (BR-08) |
| `kind` | string | Không | Loại sự kiện: `class`, `exam`, `work_shift`, `other` |
| `startsAt` | string (ISO 8601 UTC) | Không | Thời điểm bắt đầu mới (hậu tố `Z`, BR-07) |
| `endsAt` | string (ISO 8601 UTC) | Không | Thời điểm kết thúc mới, bắt buộc sau `startsAt` (BR-01, BR-07) |
| `location` | string | Không | Địa điểm hoặc phòng học (cho phép gửi `null` để xóa) |
| `notes` | string | Không | Ghi chú thêm (cho phép gửi `null` để xóa) |
| `isRecurring` | boolean | Không | `true` để bật lặp hằng tuần và sinh thêm 11 tuần tiếp theo; `false` để tắt lặp (gỡ rule khỏi sự kiện hiện tại và xóa các buổi lặp kế tiếp) |

```json
{
  "location": "Phòng C.43, CS1 (Đổi phòng học)",
  "notes": "Mang theo laptop để kiểm tra thực hành"
}
```

**Kết quả thành công (200)**

```json
{
  "data": {
    "id": "11111111-2222-4333-8444-555555555555",
    "title": "Nhập môn Công nghệ phần mềm (Lý thuyết)",
    "kind": "class",
    "startsAt": "2026-11-16T00:30:00.000Z",
    "endsAt": "2026-11-16T04:10:00.000Z",
    "location": "Phòng C.43, CS1 (Đổi phòng học)",
    "notes": "Mang theo laptop để kiểm tra thực hành",
    "source": "manual",
    "recurringRuleId": "33333333-4444-4555-8666-777777777777",
    "importedFileId": null,
    "createdAt": "2026-11-11T02:00:00.000Z",
    "updatedAt": "2026-11-11T04:30:00.000Z"
  }
}
```

**Cảnh báo có thể gặp**

| Mã cảnh báo (`warnings[].code`) | Điều kiện |
| --- | --- |
| `FIXED_EVENT_OVERLAP` | Mốc thời gian mới sau khi cập nhật bị chồng lấn với sự kiện cố định khác của người dùng (BR-01) |

**Lỗi có thể gặp**

| Mã HTTP | error.code | Điều kiện |
| --- | --- | --- |
| 400 | VALIDATION_ERROR | Tiêu đề rỗng hoặc quá 200 ký tự (BR-08); chuỗi thời gian sai định dạng thiếu `Z` (BR-07); mốc thời gian kết thúc không sau mốc bắt đầu; `kind` không hợp lệ |
| 401 | UNAUTHORIZED | Chưa đăng nhập hoặc token hết hạn |
| 404 | NOT_FOUND | Không tìm thấy sự kiện, hoặc sự kiện thuộc người dùng khác |
| 500 | INTERNAL_ERROR | Lỗi máy chủ |

---

### DELETE /api/events/{eventId}

Module: TV2 · Story: US-12 · Người viết: Hưng · Trạng thái: Đã làm  
Mô tả: Xóa một sự kiện cố định khỏi lịch cá nhân hoặc xóa toàn bộ chuỗi sự kiện lặp (thực hiện xóa thật khỏi CSDL).  
Quyền: Chủ tài khoản sở hữu sự kiện.

**Tham số đường dẫn**

| Tên | Kiểu | Bắt buộc | Mô tả |
| --- | --- | --- | --- |
| `eventId` | uuid | Có | Mã định danh sự kiện cố định cần xóa |

**Tham số query**

| Tên | Kiểu | Bắt buộc | Mặc định | Mô tả |
| --- | --- | --- | --- | --- |
| `scope` | string | Không | `'single'` | Phạm vi xóa sự kiện:<br>- `single`: chỉ xóa sự kiện đơn lẻ được chỉ định (`eventId`). Nếu sự kiện thuộc chuỗi lặp, chỉ xóa buổi này còn quy tắc lặp và các buổi khác được bảo lưu.<br>- `all`: thực thi database transaction xóa toàn bộ các sự kiện có cùng `recurring_rule_id` và xóa luôn dòng `recurring_rules` tương ứng (nếu sự kiện là đơn lẻ không có `recurring_rule_id` thì tương đương `single`). |

**Nội dung gửi lên (body)**

Không có.

**Kết quả thành công (204)**

Phản hồi mã HTTP 204 No Content, body rỗng.

**Lỗi có thể gặp**

| Mã HTTP | error.code | Điều kiện |
| --- | --- | --- |
| 400 | VALIDATION_ERROR | `eventId` không phải định dạng UUID hợp lệ hoặc `scope` không thuộc `['single', 'all']` |
| 401 | UNAUTHORIZED | Chưa đăng nhập hoặc token hết hạn |
| 404 | NOT_FOUND | Không tìm thấy sự kiện, hoặc sự kiện thuộc người dùng khác |
| 500 | INTERNAL_ERROR | Lỗi máy chủ |

---

### POST /api/events/import/ics

Module: TV2 · Story: US-11 · Người viết: Hưng · Trạng thái: Đã làm  
Mô tả: Nạp lịch từ tệp iCalendar (`.ics`) chuẩn RFC 5545 vào lịch cá nhân của sinh viên.  
Quyền: Chủ tài khoản.

**Tham số đường dẫn và query**

Không có.

**Nội dung gửi lên (body - multipart/form-data)**

| Tên trường | Kiểu | Bắt buộc | Mô tả |
| --- | --- | --- | --- |
| `file` | Binary | Có | Tệp `.ics` có dung lượng tối đa 5 MB (5.242.880 byte theo BR-05) |

**Kết quả thành công (200)**

*Trường hợp thành công hoàn toàn:*

```json
{
  "data": {
    "importedFileId": "44444444-5555-4666-8777-888888888888",
    "fileName": "thoi_khoa_bieu_hoc_ky_1.ics",
    "totalEvents": 7,
    "message": "Nạp lịch thành công 7 sự kiện"
  }
}
```

*Trường hợp thành công kèm cảnh báo trùng lịch cố định (BR-01):*

```json
{
  "data": {
    "importedFileId": "44444444-5555-4666-8777-888888888888",
    "fileName": "thoi_khoa_bieu_hoc_ky_1.ics",
    "totalEvents": 7,
    "message": "Nạp lịch thành công 7 sự kiện"
  },
  "warnings": [
    {
      "code": "FIXED_EVENT_OVERLAP",
      "message": "Có sự kiện trong tệp nạp bị trùng thời gian với sự kiện cố định đã có trong lịch cá nhân",
      "details": [
        {
          "field": "events[2]",
          "issue": "Sự kiện 'Kiến trúc phần mềm' bị trùng với lịch hiện có vào ngày 18/11/2026"
        }
      ]
    }
  ]
}
```

**Cảnh báo có thể gặp**

| Mã cảnh báo (`warnings[].code`) | Điều kiện |
| --- | --- |
| `FIXED_EVENT_OVERLAP` | Một hoặc nhiều sự kiện nạp vào bị trùng khung thời gian với sự kiện cố định đã tồn tại trong lịch cá nhân (BR-01) |

**Lỗi có thể gặp**

| Mã HTTP | error.code | Điều kiện |
| --- | --- | --- |
| 400 | VALIDATION_ERROR | Không đính kèm tệp, cấu trúc multipart không hợp lệ hoặc tên tệp vượt quá 255 ký tự |
| 401 | UNAUTHORIZED | Chưa đăng nhập hoặc token hết hạn |
| 413 | FILE_TOO_LARGE | Dung lượng tệp vượt quá ngưỡng tối đa 5 MB ($5 \times 1024 \times 1024 = 5.242.880\text{ byte}$ theo BR-05) |
| 422 | FILE_INVALID | Tệp sai phần mở rộng (không có đuôi `.ics`, bỏ trống trường `line`); tệp rỗng (0 bytes); tệp sai định dạng RFC 5545 (thiếu `BEGIN:VCALENDAR`, khối lồng mồ côi, thẻ con `VALARM` chưa đóng); thiếu thuộc tính bắt buộc `DTSTART`, `SUMMARY`, `UID`; thiếu cả DTEND lẫn DURATION; thời gian kết thúc không sau thời gian bắt đầu ($DTEND \le DTSTART$); tên sự kiện vượt quá 200 ký tự NFC (BR-08). Toàn bộ tệp bị từ chối và trả tối đa 20 dòng lỗi đầu tiên (BR-06) |
| 500 | INTERNAL_ERROR | Lỗi máy chủ |

Ví dụ phản hồi lỗi 413 (BR-05):

```json
{
  "error": {
    "code": "FILE_TOO_LARGE",
    "message": "Dung lượng tệp vượt quá giới hạn tối đa 5 MB (BR-05)"
  }
}
```

Ví dụ phản hồi lỗi 422 (BR-06):

```json
{
  "error": {
    "code": "FILE_INVALID",
    "message": "Phát hiện 25 lỗi trong tệp (đang hiển thị 20 lỗi đầu tiên)",
    "totalErrors": 25,
    "details": [
      { "line": 9, "issue": "Sự kiện thiếu thuộc tính bắt buộc DTSTART" },
      { "line": 17, "issue": "Chuỗi thời gian không hợp lệ: Ngày 31/04 không tồn tại" },
      { "line": 24, "issue": "Thời gian kết thúc phải sau thời gian bắt đầu" },
      { "line": 26, "issue": "Sự kiện thiếu tiêu đề (SUMMARY)" }
    ]
  }
}
```

Ghi chú: Toàn bộ quá trình nạp tệp thực thi trong một Database Transaction (nguyên tắc Atomic Rejection theo BR-06).

---

### POST /api/events/import/csv

Module: TV2 · Story: US-11, US-15 · Người viết: Hưng · Trạng thái: Đã làm  
Mô tả: Nạp thời khóa biểu từ tệp bảng tính CSV vào lịch cá nhân của sinh viên.  
Quyền: Chủ tài khoản.

**Tham số đường dẫn và query**

Không có.

**Nội dung gửi lên (body - multipart/form-data)**

| Tên trường | Kiểu | Bắt buộc | Mô tả |
| --- | --- | --- | --- |
| `file` | Binary | Có | Tệp `.csv` có dung lượng tối đa 5 MB (5.242.880 byte theo BR-05) |

**Kết quả thành công (200)**

```json
{
  "data": {
    "importedFileId": "55555555-6666-4777-8888-999999999999",
    "fileName": "thoi_khoa_bieu.csv",
    "totalEvents": 14,
    "message": "Nạp thời khóa biểu thành công 14 buổi học"
  }
}
```

**Cảnh báo có thể gặp**

| Mã cảnh báo (`warnings[].code`) | Điều kiện |
| --- | --- |
| `FIXED_EVENT_OVERLAP` | Một hoặc nhiều buổi học nạp vào bị trùng khung thời gian với sự kiện cố định đã tồn tại trong lịch cá nhân (BR-01) |

**Lỗi có thể gặp**

| Mã HTTP | error.code | Điều kiện |
| --- | --- | --- |
| 400 | VALIDATION_ERROR | Không đính kèm tệp, cấu trúc multipart không hợp lệ hoặc tên tệp vượt quá 255 ký tự |
| 401 | UNAUTHORIZED | Chưa đăng nhập hoặc token hết hạn |
| 413 | FILE_TOO_LARGE | Dung lượng tệp vượt quá 5 MB (BR-05) |
| 422 | FILE_INVALID | Tệp sai phần mở rộng (không có đuôi `.csv`, bỏ trống trường `line`); tệp rỗng; thiếu các cột bắt buộc (`Tên môn học`, `Thứ trong tuần`, `Ngày bắt đầu`, `Ngày kết thúc`, `Giờ bắt đầu`, `Giờ kết thúc`, `Phòng học` theo US-15 AC1); dấu ngoặc kép không đóng; thứ trong tuần ghi sai; ngày tháng không tồn tại (31/02, 31/04); giờ kết thúc không sau giờ bắt đầu; tên môn học vượt quá 200 ký tự (BR-08). Trả tối đa 20 dòng lỗi đầu tiên kèm `totalErrors` (BR-06) |
| 500 | INTERNAL_ERROR | Lỗi máy chủ |

Ví dụ phản hồi lỗi 413 (BR-05):

```json
{
  "error": {
    "code": "FILE_TOO_LARGE",
    "message": "Dung lượng tệp vượt quá giới hạn tối đa 5 MB (BR-05)"
  }
}
```

Ví dụ phản hồi lỗi 422 (BR-06):

```json
{
  "error": {
    "code": "FILE_INVALID",
    "message": "Phát hiện 22 lỗi trong tệp (đang hiển thị 20 lỗi đầu tiên)",
    "totalErrors": 22,
    "details": [
      { "line": 3, "issue": "Thiếu cột bắt buộc 'Giờ kết thúc'" },
      { "line": 4, "issue": "Giá trị 'Thứ 9' ở cột Thứ trong tuần không hợp lệ" },
      { "line": 5, "issue": "Chuỗi thời gian không hợp lệ: Ngày 31/02 không tồn tại" },
      { "line": 6, "issue": "Thời gian kết thúc phải sau thời gian bắt đầu" }
    ]
  }
}
```

Ghi chú: Đối với tệp CSV, nếu ô `Phòng học` để trống, hệ thống tự động gán giá trị mặc định là `(Trực tuyến)` theo US-15 AC1.

---

### GET /api/events/imports

Module: TV2 · Story: US-11, US-15 · Người viết: Hưng · Trạng thái: Đã làm (v1.1.0, Issue #313)  
Mô tả: Lấy danh sách tối đa 20 đợt nạp tệp `.ics`/`.csv` gần nhất của người dùng đang đăng nhập, kèm số lượng sự kiện ban đầu và số sự kiện hiện còn tồn tại trong bảng `fixed_events`.  
Quyền: Chủ tài khoản.

**Tham số đường dẫn và query:** Không có.

**Nội dung gửi lên (body):** Không có.

**Kết quả thành công (200)**

```json
{
  "data": {
    "imports": [
      {
        "id": "55555555-6666-4777-8888-999999999999",
        "fileName": "tkb-hk1-2026.ics",
        "fileFormat": "ics",
        "fileSizeBytes": 4096,
        "totalEvents": 12,
        "remainingEventsCount": 10,
        "status": "success",
        "createdAt": "2026-12-24T10:00:00.000Z"
      }
    ]
  }
}
```

**Lỗi có thể gặp**

| Mã HTTP | error.code | Điều kiện |
| --- | --- | --- |
| 401 | UNAUTHORIZED | Chưa đăng nhập hoặc token hết hạn |
| 500 | INTERNAL_ERROR | Lỗi máy chủ |

Ghi chú: Danh sách sắp xếp giảm dần theo `createdAt` (mới nhất lên trên), giới hạn tối đa 20 bản ghi và chỉ trả dữ liệu của `user_id` lấy từ JWT (BR-02). Mốc `createdAt` theo chuẩn ISO 8601 UTC hậu tố `Z` (BR-07).

---

### DELETE /api/events/imports/{importedFileId}

Module: TV2 · Story: US-11, US-15 · Người viết: Hưng · Trạng thái: Đã làm (v1.1.0, Issue #313)  
Mô tả: Hoàn tác một đợt nhập tệp `.ics`/`.csv` trong cùng một Database Transaction: xóa toàn bộ sự kiện cố định có `imported_file_id` tương ứng của người dùng, xóa các thông báo nhắc lịch chưa đọc liên quan và xóa bản ghi trong `imported_files`.  
Quyền: Chủ tài khoản.

**Tham số đường dẫn và query**

| Tên | Kiểu | Bắt buộc | Mô tả |
| --- | --- | --- | --- |
| `importedFileId` | uuid | Có | Mã định danh đợt nhập tệp trong `imported_files` |

**Nội dung gửi lên (body):** Không có.

**Kết quả thành công (200)**

```json
{
  "data": {
    "importedFileId": "55555555-6666-4777-8888-999999999999",
    "deletedEventsCount": 10,
    "message": "Đã hoàn tác đợt nhập lịch và xóa 10 sự kiện cố định"
  }
}
```

**Lỗi có thể gặp**

| Mã HTTP | error.code | Điều kiện |
| --- | --- | --- |
| 400 | VALIDATION_ERROR | `importedFileId` không đúng định dạng UUID |
| 401 | UNAUTHORIZED | Chưa đăng nhập hoặc token hết hạn |
| 404 | NOT_FOUND | Đợt nhập không tồn tại hoặc thuộc về người dùng khác |
| 500 | INTERNAL_ERROR | Lỗi máy chủ (transaction tự động rollback) |

Ghi chú: Bắt buộc xóa `fixed_events` trước `imported_files` trong cùng transaction vì khóa ngoại đặt `ON DELETE SET NULL`. Không tác động tới sự kiện nhập tay (`source = 'manual'`) hoặc sự kiện thuộc đợt nạp khác. Nếu đợt nạp không còn sự kiện cố định nào (`deletedEventsCount = 0`), `message` trả về `"Đã hoàn tác đợt nhập lịch (không còn sự kiện cố định nào thuộc đợt này)"`.

---

### GET /api/events/export/ics

Module: TV2 · Story: US-10, US-11 · Người viết: Hưng · Trạng thái: Đã làm (v1.2.0, Issue #337)  
Mô tả: Xuất lịch cố định cá nhân của chính chủ sang tệp iCalendar (`.ics`) chuẩn RFC 5545 (UTF-8, CRLF, `VCALENDAR`/`VEVENT`, escape ký tự đặc biệt, mốc thời gian UTC hậu tố `Z`, hỗ trợ nhập ngược lại vào `POST /api/events/import/ics`).  
Quyền: Chủ tài khoản (`WHERE user_id = $1` lấy từ JWT theo BR-02).

**Tham số query**

| Tên | Kiểu | Bắt buộc | Mô tả |
| --- | --- | --- | --- |
| `scope` | string | Không | Phạm vi xuất: `range` (mặc định) hoặc `all` |
| `from` | string (ISO 8601 UTC `Z`) | Có khi `scope=range` | Mốc bắt đầu khoảng xuất nửa mở `[from, to)`; không được truyền khi `scope=all` |
| `to` | string (ISO 8601 UTC `Z`) | Có khi `scope=range` | Mốc kết thúc khoảng xuất (`to > from`, tối đa `366` ngày); không được truyền khi `scope=all` |

**Kết quả thành công (200)**

- Header:
  - `Content-Type: text/calendar; charset=utf-8`
  - `Content-Disposition: attachment; filename="studysync-lich-co-dinh-YYYYMMDD-YYYYMMDD.ics"` (ngày theo giờ `UTC+7` của `from` và `to - 1ms` khi `scope=range`) hoặc `studysync-lich-co-dinh-tat-ca.ics` (khi `scope=all`)
  - `Cache-Control: no-store`
- Body: nội dung tệp `.ics` chuẩn RFC 5545.

**Lỗi có thể gặp**

| Mã HTTP | error.code | Điều kiện |
| --- | --- | --- |
| 400 | VALIDATION_ERROR | Sai giá trị `scope`; thiếu hoặc sai định dạng `from`/`to`; `to <= from`; khoảng xuất vượt quá 366 ngày; truyền `from` hoặc `to` khi `scope=all` |
| 401 | UNAUTHORIZED | Chưa đăng nhập hoặc token hết hạn |
| 404 | NO_EVENTS_TO_EXPORT | Không có sự kiện cố định nào trong khoảng thời gian đã chọn để xuất |

---

### GET /api/events/export/csv

Module: TV2 · Story: US-10, US-11, US-15 · Người viết: Hưng · Trạng thái: Đã làm (v1.2.0, Issue #337)  
Mô tả: Xuất lịch cố định cá nhân của chính chủ sang tệp `.csv` (UTF-8 có BOM `\uFEFF`, 7 cột chuẩn khớp `CsvParser` theo giờ `UTC+7`, tự động chống CSV formula injection và hỗ trợ nhập ngược lại vào `POST /api/events/import/csv`).  
Quyền: Chủ tài khoản (`WHERE user_id = $1` lấy từ JWT theo BR-02).

**Tham số query**

| Tên | Kiểu | Bắt buộc | Mô tả |
| --- | --- | --- | --- |
| `scope` | string | Không | Phạm vi xuất: `range` (mặc định) hoặc `all` |
| `from` | string (ISO 8601 UTC `Z`) | Có khi `scope=range` | Mốc bắt đầu khoảng xuất nửa mở `[from, to)`; không được truyền khi `scope=all` |
| `to` | string (ISO 8601 UTC `Z`) | Có khi `scope=range` | Mốc kết thúc khoảng xuất (`to > from`, tối đa `366` ngày); không được truyền khi `scope=all` |

**Kết quả thành công (200)**

- Header:
  - `Content-Type: text/csv; charset=utf-8`
  - `Content-Disposition: attachment; filename="studysync-lich-co-dinh-YYYYMMDD-YYYYMMDD.csv"` (khi `scope=range`) hoặc `studysync-lich-co-dinh-tat-ca.csv` (khi `scope=all`)
  - `Cache-Control: no-store`
- Body: nội dung tệp `.csv` có UTF-8 BOM gồm 7 cột: `Tên môn học,Thứ trong tuần,Ngày bắt đầu,Ngày kết thúc,Giờ bắt đầu,Giờ kết thúc,Phòng học`.

**Quy tắc xử lý đặc biệt**

- **Sự kiện qua nửa đêm (`UTC+7`):** Tách theo từng ngày; đoạn cuối ngày ghi giờ kết thúc `23:59`; nếu sự kiện kết thúc đúng `00:00` ngày sau thì không tạo dòng `00:00–00:00` và bỏ qua mọi đoạn có `Giờ bắt đầu >= Giờ kết thúc`.
- **Chống CSV formula injection & round-trip:** Gắn tiền tố `'` cho các ô `Tên môn học` và `Phòng học` bắt đầu bằng `=`, `+`, `-`, `@`, `\t`, `\r`. Bộ nhập `CsvParser` đồng bộ bóc đúng 1 dấu `'` trước các ký tự này trước khi chuẩn hóa và kiểm tra giới hạn 200 ký tự (`BR-08`).
- **Giới hạn số dòng:** Tối đa `5000` dòng dữ liệu sau khi tách ngày (khớp `MAX_CSV_TOTAL_EVENTS`).

**Lỗi có thể gặp**

| Mã HTTP | error.code | Điều kiện |
| --- | --- | --- |
| 400 | VALIDATION_ERROR | Sai tham số query tương tự `/export/ics` hoặc số dòng CSV sau khi tách ngày vượt quá `5000` dòng (`details: [{ field: "scope", issue: "vượt quá giới hạn 5000 dòng CSV" }]`) |
| 401 | UNAUTHORIZED | Chưa đăng nhập hoặc token hết hạn |
| 404 | NO_EVENTS_TO_EXPORT | Không có sự kiện cố định nào trong khoảng thời gian đã chọn để xuất |

Ghi chú: CORS đã mở rộng `Access-Control-Expose-Headers` bao gồm `Content-Disposition` để Frontend đọc được tên tệp tải xuống từ header phản hồi.

---

### GET /api/tasks

Module: TV2 · Story: US-09, US-13 · Người viết: Hưng · Trạng thái: Đã làm  
Mô tả: Lấy danh sách việc cần làm cá nhân của sinh viên, hỗ trợ lọc theo trạng thái hoàn thành và sắp xếp theo hạn chót.  
Quyền: Chủ tài khoản.

**Tham số query**

| Tên | Kiểu | Bắt buộc | Mô tả |
| --- | --- | --- | --- |
| `isDone` | boolean | Không | Lọc theo trạng thái hoàn thành (`true`: đã xong, `false`: chưa xong). Bỏ trống để lấy toàn bộ |
| `sortBy` | string | Không | Trường sắp xếp: `dueAt` (mặc định) hoặc `createdAt` |
| `order` | string | Không | Thứ tự sắp xếp: `asc` (tăng dần, mặc định) hoặc `desc` (giảm dần) |

**Nội dung gửi lên (body)**

Không có.

**Kết quả thành công (200)**

```json
{
  "data": {
    "tasks": [
      {
        "id": "55555555-6666-4777-8888-999999999999",
        "title": "Soạn thảo tài liệu CSDL và API module TV2",
        "dueAt": "2026-11-12T17:00:00.000Z",
        "priority": "high",
        "difficulty": "medium",
        "durationMinutes": 120,
        "isDone": false,
        "createdAt": "2026-11-11T01:00:00.000Z",
        "updatedAt": "2026-11-11T01:00:00.000Z"
      }
    ]
  }
}
```

**Lỗi có thể gặp**

| Mã HTTP | error.code | Điều kiện |
| --- | --- | --- |
| 400 | VALIDATION_ERROR | Tham số query sai định dạng (ví dụ `isDone` không phải boolean, `sortBy` ngoài danh mục) |
| 401 | UNAUTHORIZED | Chưa đăng nhập hoặc token hết hạn |
| 500 | INTERNAL_ERROR | Lỗi máy chủ |

Ghi chú: Tiêu chuẩn sắp xếp áp dụng `ORDER BY due_at ASC, created_at ASC, id ASC` (hoặc theo tham số `sortBy`, `order` và luôn có `id ASC` làm tiêu chí phụ cuối cùng) nhằm đảm bảo kết quả truy vấn luôn có thứ tự tất định.

---

### POST /api/tasks

Module: TV2 · Story: US-09 · Người viết: Hưng · Trạng thái: Đã làm  
Mô tả: Tạo mới việc cần làm cá nhân có hạn chót bắt buộc, độ ưu tiên, độ khó và thời lượng ước tính.  
Quyền: Chủ tài khoản.

**Tham số đường dẫn và query**

Không có.

**Nội dung gửi lên (body)**

| Tên | Kiểu | Bắt buộc | Mô tả |
| --- | --- | --- | --- |
| `title` | string | Có | Tên việc cần làm, tối đa 200 ký tự Unicode NFC (BR-08) |
| `dueAt` | string (ISO 8601 UTC) | Có | Hạn chót hoàn thành việc gồm cả ngày và giờ (hậu tố `Z`, BR-04, BR-07) |
| `priority` | string | Không | Mức độ ưu tiên: `low`, `medium`, `high` (mặc định: `medium`) |
| `difficulty` | string | Không | Mức độ khó: `easy`, `medium`, `hard` (mặc định: `medium`) |
| `durationMinutes` | integer | Không | Thời lượng ước tính tính theo phút (mặc định: `60` phút, tức 1 giờ theo BR-04) |

```json
{
  "title": "Soạn thảo tài liệu CSDL và API module TV2",
  "dueAt": "2026-11-12T17:00:00.000Z",
  "priority": "high",
  "difficulty": "medium",
  "durationMinutes": 120
}
```

**Kết quả thành công (201)**

*Trường hợp thành công bình thường:*

```json
{
  "data": {
    "id": "55555555-6666-4777-8888-999999999999",
    "title": "Soạn thảo tài liệu CSDL và API module TV2",
    "dueAt": "2026-11-12T17:00:00.000Z",
    "priority": "high",
    "difficulty": "medium",
    "durationMinutes": 120,
    "isDone": false,
    "createdAt": "2026-11-11T01:00:00.000Z",
    "updatedAt": "2026-11-11T01:00:00.000Z"
  }
}
```

*Trường hợp hạn chót đã qua so với thời điểm tạo (BR-04):*

```json
{
  "data": {
    "id": "55555555-6666-4777-8888-999999999999",
    "title": "Soạn thảo tài liệu CSDL và API module TV2",
    "dueAt": "2026-11-10T17:00:00.000Z",
    "priority": "high",
    "difficulty": "medium",
    "durationMinutes": 120,
    "isDone": false,
    "createdAt": "2026-11-11T01:00:00.000Z",
    "updatedAt": "2026-11-11T01:00:00.000Z"
  },
  "warnings": [
    {
      "code": "DEADLINE_PASSED",
      "message": "Hạn hoàn thành đã qua so với thời điểm hiện tại (BR-04)",
      "details": [
        {
          "field": "dueAt",
          "issue": "Hạn chót đã qua"
        }
      ]
    }
  ]
}
```

**Cảnh báo có thể gặp**

| Mã cảnh báo (`warnings[].code`) | Điều kiện |
| --- | --- |
| `DEADLINE_PASSED` | Hạn chót `dueAt` được thiết lập ở mốc thời gian trong quá khứ so với thời điểm gọi API. Vẫn cho phép lưu thành công theo quy định BR-04 |

**Lỗi có thể gặp**

| Mã HTTP | error.code | Điều kiện |
| --- | --- | --- |
| 400 | VALIDATION_ERROR | Tiêu đề để trống hoặc quá 200 ký tự (BR-08); thiếu `dueAt` (hạn chót là bắt buộc theo BR-04); `dueAt` sai định dạng ISO 8601 thiếu `Z` (BR-07); `durationMinutes <= 0`; `priority` hoặc `difficulty` ngoài danh mục |
| 401 | UNAUTHORIZED | Chưa đăng nhập hoặc token hết hạn |
| 500 | INTERNAL_ERROR | Lỗi máy chủ |

---

### GET /api/tasks/{taskId}

Module: TV2 · Story: US-09 · Người viết: Hưng · Trạng thái: Đã làm  
Mô tả: Lấy chi tiết thông tin một việc cần làm theo `taskId`.  
Quyền: Chủ tài khoản.

**Tham số đường dẫn**

| Tên | Kiểu | Bắt buộc | Mô tả |
| --- | --- | --- | --- |
| `taskId` | uuid | Có | Mã định danh việc cần làm |

**Nội dung gửi lên (body)**

Không có.

**Kết quả thành công (200)**

```json
{
  "data": {
    "id": "55555555-6666-4777-8888-999999999999",
    "title": "Soạn thảo tài liệu CSDL và API module TV2",
    "dueAt": "2026-11-12T17:00:00.000Z",
    "priority": "high",
    "difficulty": "medium",
    "durationMinutes": 120,
    "isDone": false,
    "createdAt": "2026-11-11T01:00:00.000Z",
    "updatedAt": "2026-11-11T01:00:00.000Z"
  }
}
```

**Lỗi có thể gặp**

| Mã HTTP | error.code | Điều kiện |
| --- | --- | --- |
| 400 | VALIDATION_ERROR | `taskId` không đúng định dạng UUID |
| 401 | UNAUTHORIZED | Chưa đăng nhập hoặc token hết hạn |
| 404 | NOT_FOUND | Không tìm thấy việc cần làm, hoặc việc thuộc tài khoản khác |
| 500 | INTERNAL_ERROR | Lỗi máy chủ |

---

### PATCH /api/tasks/{taskId}

Module: TV2 · Story: US-13, US-14 · Người viết: Hưng · Trạng thái: Đã làm  
Mô tả: Cập nhật thông tin việc cần làm hoặc đánh dấu hoàn thành/chưa hoàn thành (`isDone`).  
Quyền: Chủ tài khoản.

**Tham số đường dẫn**

| Tên | Kiểu | Bắt buộc | Mô tả |
| --- | --- | --- | --- |
| `taskId` | uuid | Có | Mã định danh việc cần làm |

**Nội dung gửi lên (body)**

| Tên | Kiểu | Bắt buộc | Mô tả |
| --- | --- | --- | --- |
| `title` | string | Không | Tên việc cần làm cập nhật (tối đa 200 ký tự, BR-08) |
| `dueAt` | string (ISO 8601 UTC) | Không | Hạn chót mới (BR-04, BR-07) |
| `priority` | string | Không | `low`, `medium`, `high` |
| `difficulty` | string | Không | `easy`, `medium`, `hard` |
| `durationMinutes` | integer | Không | Thời lượng ước tính mới tính bằng phút (phải lớn hơn 0) |
| `isDone` | boolean | Không | Trạng thái hoàn thành (`true`: đã xong, `false`: chưa xong) |

```json
{
  "isDone": true
}
```

**Kết quả thành công (200)**

```json
{
  "data": {
    "id": "55555555-6666-4777-8888-999999999999",
    "title": "Soạn thảo tài liệu CSDL và API module TV2",
    "dueAt": "2026-11-12T17:00:00.000Z",
    "priority": "high",
    "difficulty": "medium",
    "durationMinutes": 120,
    "isDone": true,
    "createdAt": "2026-11-11T01:00:00.000Z",
    "updatedAt": "2026-11-11T05:00:00.000Z"
  }
}
```

**Cảnh báo có thể gặp**

| Mã cảnh báo (`warnings[].code`) | Điều kiện |
| --- | --- |
| `DEADLINE_PASSED` | Hạn chót `dueAt` được cập nhật sang một mốc thời gian trong quá khứ (BR-04) |

**Lỗi có thể gặp**

| Mã HTTP | error.code | Điều kiện |
| --- | --- | --- |
| 400 | VALIDATION_ERROR | Tiêu đề rỗng hoặc quá 200 ký tự (BR-08); `dueAt` sai định dạng thiếu `Z` (BR-07); `durationMinutes <= 0`; `priority` hoặc `difficulty` không hợp lệ |
| 401 | UNAUTHORIZED | Chưa đăng nhập hoặc token hết hạn |
| 404 | NOT_FOUND | Không tìm thấy việc cần làm, hoặc việc thuộc tài khoản khác |
| 500 | INTERNAL_ERROR | Lỗi máy chủ |

---

### DELETE /api/tasks/{taskId}

Module: TV2 · Story: US-12 · Người viết: Hưng · Trạng thái: Đã làm  
Mô tả: Xóa việc cần làm cá nhân khỏi CSDL (thực hiện xóa thật).  
Quyền: Chủ tài khoản.

**Tham số đường dẫn**

| Tên | Kiểu | Bắt buộc | Mô tả |
| --- | --- | --- | --- |
| `taskId` | uuid | Có | Mã định danh việc cần làm cần xóa |

**Nội dung gửi lên (body)**

Không có.

**Kết quả thành công (204)**

Phản hồi mã HTTP 204 No Content, body rỗng.

**Lỗi có thể gặp**

| Mã HTTP | error.code | Điều kiện |
| --- | --- | --- |
| 400 | VALIDATION_ERROR | `taskId` không đúng định dạng UUID |
| 401 | UNAUTHORIZED | Chưa đăng nhập hoặc token hết hạn |
| 404 | NOT_FOUND | Không tìm thấy việc cần làm, hoặc việc thuộc tài khoản khác |
| 500 | INTERNAL_ERROR | Lỗi máy chủ |

Ghi chú: Khi việc cần làm bị xóa, giao dịch xóa thực hiện đồng thời trong cùng Database Transaction: (1) xóa các khung giờ học đề xuất (`study_slots`) đang chờ (`status = 'proposed'`) và các khung đã xếp (`status = 'scheduled'`) chưa bắt đầu; (2) các khung đã học (`studied`) và bỏ lỡ (`missed`) trong quá khứ được giữ lại với `task_id = NULL` (thực hiện qua `ON DELETE SET NULL`) để phục vụ thống kê tuần của TV5 (US-33, yêu cầu 3.19, #56, #57) kèm nhãn hiển thị "Việc đã xóa"; (3) toàn bộ thông báo nhắc việc (`reminders`) gắn với việc này tự động bị xóa qua khóa ngoại `ON DELETE CASCADE` (U035: không gửi nhắc việc cho việc đã xóa).

---

### GET /api/schedule/week

Module: TV2 · Story: US-10, US-15, US-25 · Người viết: Hưng (cập nhật tích hợp TV4: Thư Q.A.) · Trạng thái: Đã làm  
Mô tả: Xem lịch tổng hợp trong một tuần (từ Thứ 2 đến Chủ nhật) gồm sự kiện cố định, việc cần làm có hạn trong tuần, các khung giờ học đề xuất đã xếp của TV3 và các buổi họp nhóm mà người dùng tổ chức hoặc đã xác nhận tham gia (TV4).  
Quyền: Chủ tài khoản.

**Tham số query**

| Tên | Kiểu | Bắt buộc | Mô tả |
| --- | --- | --- | --- |
| `weekStart` | string (ISO 8601 UTC) | Có | Mốc thời gian bắt đầu của tuần tại `00:00:00` Thứ Hai giờ Việt Nam (`Asia/Ho_Chi_Minh`, UTC+7) quy đổi sang UTC (tức `17:00:00.000Z` Chủ Nhật trước theo BR-07; ví dụ: `2026-11-15T17:00:00.000Z`) |

**Nội dung gửi lên (body)**

Không có.

**Kết quả thành công (200)**

```json
{
  "data": {
    "weekStart": "2026-11-15T17:00:00.000Z",
    "weekEnd": "2026-11-22T17:00:00.000Z",
    "fixedEvents": [
      {
        "id": "11111111-2222-4333-8444-555555555555",
        "title": "Nhập môn Công nghệ phần mềm (Lý thuyết)",
        "kind": "class",
        "startsAt": "2026-11-16T00:30:00.000Z",
        "endsAt": "2026-11-16T04:10:00.000Z",
        "location": "Phòng C.42, CS1",
        "notes": "Buổi học lý thuyết hàng tuần",
        "source": "manual",
        "recurringRuleId": "33333333-4444-4555-8666-777777777777",
        "recurringTotalCount": 12,
        "recurringFollowingCount": 11,
        "hasOverlap": false
      }
    ],
    "tasks": [
      {
        "id": "55555555-6666-4777-8888-999999999999",
        "title": "Soạn thảo tài liệu CSDL và API module TV2",
        "dueAt": "2026-11-18T17:00:00.000Z",
        "priority": "high",
        "difficulty": "medium",
        "durationMinutes": 120,
        "isDone": false
      }
    ],
    "studySlots": [
      {
        "id": "77777777-8888-4999-9000-111111111111",
        "taskId": "55555555-6666-4777-8888-999999999999",
        "taskTitle": "Soạn thảo tài liệu CSDL và API module TV2",
        "taskIsDone": false,
        "taskDueAt": "2026-11-18T17:00:00.000Z",
        "startsAt": "2026-11-17T02:00:00.000Z",
        "endsAt": "2026-11-17T04:00:00.000Z",
        "status": "scheduled"
      }
    ],
    "meetings": [
      {
        "id": "e1a2b3c4-5555-4666-8777-888899990003",
        "groupId": "7d2c9a51-6b3e-4f08-8a1d-5e9c2b4f7a33",
        "groupName": "Đồ án NMCNPM nhóm 04",
        "organizerDisplayName": "Nguyễn Văn An",
        "title": "Họp đồ án tuần 4",
        "startsAt": "2026-11-18T12:00:00.000Z",
        "endsAt": "2026-11-18T13:30:00.000Z",
        "location": "https://meet.google.com/abc-defg-hij",
        "notes": "Chuẩn bị slide demo",
        "role": "attendee",
        "hasOverlap": false
      }
    ]
  }
}
```

**Lỗi có thể gặp**

| Mã HTTP | error.code | Điều kiện |
| --- | --- | --- |
| 400 | VALIDATION_ERROR | Thiếu `weekStart` hoặc chuỗi thời gian sai định dạng ISO 8601 thiếu `Z` (BR-07) |
| 401 | UNAUTHORIZED | Chưa đăng nhập hoặc token hết hạn |
| 500 | INTERNAL_ERROR | Lỗi máy chủ |

Ghi chú: Lịch tuần được tính theo khoảng nửa mở 7 ngày `[weekStart, weekEnd)`. Tiêu chuẩn sắp xếp: `fixedEvents` sắp theo `starts_at ASC, ends_at ASC, id ASC`; `tasks` sắp theo `due_at ASC, created_at ASC, id ASC`; `studySlots` sắp theo `starts_at ASC, ends_at ASC, id ASC`; `meetings` sắp theo `starts_at ASC, ends_at ASC, id ASC`. Với mỗi phần tử `studySlots`, backend ghép thêm từ bảng `tasks` hai trường `taskIsDone` (`boolean | null`) và `taskDueAt` (`string | null`, ISO 8601 UTC có mili giây theo BR-07) — trả `null` khi việc đã bị xóa (`taskId = null`) — để giao diện nhận biết đúng trạng thái hoàn thành và hạn chót ngay cả khi hạn chót của việc nằm ngoài tuần đang xem. Với các phần tử `fixedEvents` thuộc chuỗi lặp (`recurringRuleId != null`), backend tính thêm hai trường tùy chọn: `recurringTotalCount` (`integer`, tổng số buổi hiện có thuộc cùng `recurringRuleId`, gồm cả các buổi đã qua) và `recurringFollowingCount` (`integer`, số buổi lặp diễn ra sau mốc `startsAt` của buổi hiện tại). Mảng `meetings` gồm các buổi họp nhóm giao khoảng `[weekStart, weekEnd)` mà người dùng hiện là thành viên, là người tổ chức (`role = "organizer"`) hoặc đã bấm chấp nhận (`role = "attendee"`, `status = 'accepted'`), loại trừ đề xuất đã hủy (`cancelled`) và đề xuất cũ đã bị thay thế mà chưa đạt trạng thái "Đủ người"; khi thành viên đổi phản hồi sang từ chối hoặc rời nhóm, buổi họp tự động không còn xuất hiện; `hasOverlap` kiểm tra trùng giờ với `fixedEvents` và các cuộc họp khác theo BR-01; chỉ trả thông tin buổi họp nhóm, không lộ lịch cá nhân của thành viên khác (BR-02). Frontend nhận dữ liệu UTC và tự động phân bổ vào 7 cột Thứ Hai đến Chủ Nhật theo giờ địa phương Việt Nam (`Asia/Ho_Chi_Minh`, UTC+7).

---

### Xác nhận liên module và lưu ý cho người review (Thư H.A.)

1. **Xác nhận quyết định bảng `tasks` dùng chung với TV3 (quy ước #57 & PR #83):**
   - Bảng `tasks` thuộc quyền quản lý trực tiếp của TV2 (nghiệp vụ `U012`) nhưng đóng vai trò là dữ liệu đầu vào cốt lõi cho thuật toán xếp lịch tự động `study_slots` của TV3 (Nhi). Cột `duration_minutes` mặc định 60 phút (1 giờ) khi người dùng xóa trống hoặc không nhập (`BR-04`, quy ước `#57`).
   - Khi sinh viên xóa một việc cần làm (`DELETE /api/tasks/{taskId}`), giao dịch xóa thực hiện đồng thời: xóa các khung `proposed` và các khung `scheduled` chưa bắt đầu trong tương lai; giữ lại các khung `studied` và `missed` trong quá khứ với `task_id = NULL` (ON DELETE SET NULL) để bảo toàn dữ liệu thống kê tuần của TV5 (mục 1.5, #56, #57); đồng thời các nhắc việc (`reminders`) liên kết tự động bị xóa qua ON DELETE CASCADE (U035).
2. **Tiêu chuẩn sắp xếp tất định (Sorting Determinism):**
   - Toàn bộ các endpoint trả về danh sách lịch và việc (`GET /api/events`, `GET /api/tasks`, `GET /api/schedule/week`) đều được gắn khóa chính `id ASC` làm tiêu chí tie-breaker phụ cuối cùng, đảm bảo dữ liệu hiển thị không bao giờ bị xáo trộn ngẫu nhiên giữa các lần truy vấn.
3. **Cấu trúc cảnh báo khi import tệp có sự kiện trùng lịch (BR-01):**
   - Khi nạp tệp `.ics` hoặc `.csv` chứa nhiều sự kiện mà có các sự kiện bị trùng với lịch cá nhân đã tồn tại, hệ thống vẫn lưu toàn bộ tệp thành công và trả về mã cảnh báo `FIXED_EVENT_OVERLAP` kèm danh sách chi tiết các sự kiện trùng trong mảng `warnings[0].details`.
4. **Chính sách xử lý sự kiện cả ngày trong RFC 5545 (`VALUE=DATE`):**
   - Thực hiện theo Phương án A đã được phê duyệt tại Issue #41 và #66, kết hợp quy trình nạp trực tiếp đã chốt ở #145: Hệ thống tiếp nhận sự kiện cả ngày (`VALUE=DATE`), tự động quy đổi thành khoảng thời gian `[00:00:00.000, 23:59:59.999]` theo giờ địa phương Việt Nam (`Asia/Ho_Chi_Minh`), chuyển đổi sang UTC dạng `timestamptz`, gán phân loại `kind = 'other'` và nạp trực tiếp vào lịch cá nhân (không có màn hình chọn lọc từng sự kiện; nếu trùng lịch vẫn lưu kèm cảnh báo `BR-01`, người dùng có thể chỉnh sửa hoặc xóa lại trên Lịch tuần).
5. **Kế hoạch mở rộng nạp nhiều tệp đồng thời:**
   - Hiện tại hai endpoint `/api/events/import/ics` và `/api/events/import/csv` chỉ tiếp nhận 1 tệp duy nhất cho mỗi lượt gọi (`file`). Nếu người dùng có nhu cầu kéo thả hàng loạt nhiều tệp cùng lúc tại giao diện, đề xuất bổ sung endpoint batch ở giai đoạn Sprint 2.

---

### Sơ đồ tuần tự TV2

> Các sơ đồ tuần tự dưới đây được xây dựng theo đúng quy ước chung (5 cột cố định `Sinh viên → Frontend → API → Service → CSDL`, header `%%{init: {'theme': 'neutral'}}%%`, `autonumber` tự động, mã HTTP rõ ràng, rẽ nhánh `alt`/`else`, thanh thực thi Activation Bar và gắn nhãn quy tắc `Note BR-xx`), phản ánh đầy đủ quy trình kiểm tra dung lượng `BR-05`, tính nguyên tử dừng ngắt toàn khối `BR-06`, chính sách Phương án A cho sự kiện cả ngày và cảnh báo trùng lịch `BR-01`.

#### 1. Nạp thời khóa biểu từ tệp iCalendar .ics (`U014`, `US-11`)

Sơ đồ mô tả quy trình nạp lịch tự động từ tệp `.ics`: kiểm tra sơ bộ dung lượng trên máy khách và kiểm tra header `Content-Length` tại API Gateway (`BR-05`), dừng ngắt toàn khối trên bộ nhớ theo nguyên tắc dừng ngắt nguyên tử (`BR-06`), xử lý `DTEND` theo chuẩn RFC 5545, áp trần an toàn `RRULE` tối đa 150 buổi / 24 tuần bóc tách `EXDATE`, mở Database Transaction nạp dữ liệu và phản hồi mã `200 OK` kèm cảnh báo trùng lịch nếu có (`BR-01`).

```mermaid
%%{init: {'theme': 'neutral'}}%%
sequenceDiagram
    autonumber
    actor ND as Sinh viên
    participant FE as Frontend
    participant API as API
    participant SVC as Service
    participant DB as CSDL

    ND->>FE: Chọn tệp .ics thời khóa biểu và bấm Tải lên
    Note over FE: Kiểm tra sơ bộ dung lượng (BR-05)

    alt Dung lượng tệp vượt quá 5 MB
        FE-->>ND: Báo lỗi tệp vượt quá 5 MB (BR-05)
    else Dung lượng hợp lệ (<= 5 MB)
        FE->>API: POST /api/events/import/ics (multipart/form-data)
        activate API
        API->>API: Xác thực JWT và kiểm tra tệp đầu vào
        alt Chưa đăng nhập hoặc token hết hạn
            API-->>FE: 401 UNAUTHORIZED
            FE-->>ND: Yêu cầu đăng nhập lại
        else Không đính kèm tệp, multipart hỏng hoặc tên tệp vượt 255 ký tự
            API-->>FE: 400 VALIDATION_ERROR
            FE-->>ND: Báo lỗi thiếu tệp hoặc yêu cầu tải lên không hợp lệ
        else Sai phần mở rộng tệp
            API-->>FE: 422 FILE_INVALID (bỏ trống trường line)
            FE-->>ND: Yêu cầu chọn đúng tệp có định dạng .ics
        else Content-Length vượt quá 5.242.880 byte (BR-05)
            API-->>FE: 413 FILE_TOO_LARGE
            FE-->>ND: Hiển thị thông báo tệp vượt quá 5 MB
        else Kích thước và định dạng tệp hợp lệ
            API->>SVC: Phân tích tệp và nạp lịch (userId, fileBuffer)
            activate SVC
            SVC->>SVC: Tạo Source Map và khử nếp gấp dòng (unfold) trên bộ nhớ

            alt Tệp sai định dạng RFC 5545 hoặc tệp rỗng
                Note over SVC: Thiếu BEGIN:VCALENDAR hoặc không có VEVENT
                SVC-->>API: Lỗi cấu trúc tệp (FILE_INVALID)
                API-->>FE: 422 FILE_INVALID { totalErrors, details }
                FE-->>ND: Báo lỗi tệp không đúng định dạng
            else Thiếu SUMMARY/DTSTART hoặc tiêu đề vượt quá 200 ký tự NFC (BR-08)
                SVC-->>API: Lỗi thuộc tính sự kiện (FILE_INVALID)
                API-->>FE: 422 FILE_INVALID (tối đa 20 dòng lỗi đầu tiên)
                FE-->>ND: Hiển thị danh sách dòng lỗi chi tiết
            else Thiếu cả DTEND lẫn DURATION, hoặc DTEND <= DTSTART (BR-01, BR-06)
                Note over SVC: Không tự gán 1 giờ theo BR-04
                SVC-->>API: Lỗi thời gian sự kiện (FILE_INVALID)
                API-->>FE: 422 FILE_INVALID
                FE-->>ND: Báo lỗi thời gian sự kiện không hợp lệ
            else Múi giờ TZID không nhận diện được sau khi tra WINDOWS_TIMEZONE_MAP (BR-06, BR-07)
                SVC-->>API: Lỗi múi giờ tệp (FILE_INVALID)
                API-->>FE: 422 FILE_INVALID
                FE-->>ND: Báo lỗi múi giờ tệp không được hỗ trợ
            else Dữ liệu tệp hợp lệ
                Note over SVC,DB: Bắt đầu Database Transaction (BR-06)
                Note over SVC: Chuẩn hóa thời gian UTC và bung lặp RRULE (tối đa 150 buổi / 24 tuần, BR-01, BR-07)
                SVC->>DB: Truy vấn kiểm tra trùng lịch của userId
                activate DB
                DB-->>SVC: Danh sách sự kiện trùng lịch (nếu có)
                deactivate DB
                Note over SVC,DB: BR-01: Cho phép lưu trùng lịch kèm cảnh báo
                SVC->>DB: INSERT INTO imported_files (user_id, file_name, ...) RETURNING id
                activate DB
                DB-->>SVC: imported_file_id
                deactivate DB
                Note over SVC,DB: Bung phẳng RRULE thành các bản ghi độc lập với recurring_rule_id = NULL
                SVC->>DB: BATCH INSERT INTO fixed_events (user_id, imported_file_id, ...)
                activate DB
                DB-->>SVC: Xác nhận lưu toàn bộ các bản ghi sự kiện thành công
                deactivate DB
                Note over SVC,DB: Commit Database Transaction (Bảo toàn dữ liệu trọn vẹn)

                alt Phát hiện có sự kiện trùng lịch (BR-01)
                    SVC-->>API: Nạp thành công kèm cảnh báo
                    API-->>FE: 200 OK { data, warnings: [FIXED_EVENT_OVERLAP] }
                    FE-->>ND: Thông báo thành công kèm cảnh báo trùng lịch trên giao diện
                else Không có sự kiện trùng lịch
                    SVC-->>API: Nạp thành công toàn bộ sự kiện
                    API-->>FE: 200 OK { data }
                    FE-->>ND: Thông báo nạp thành công và cập nhật hiển thị lịch tuần
                end
            end
            deactivate SVC
        end
        deactivate API
    end
```

##### Bảng đặc tả kỹ thuật xử lý dữ liệu tệp iCalendar (U014)

| Điểm kiểm tra / Quy tắc | Quy định kỹ thuật áp dụng | Xử lý trên hệ thống |
| :--- | :--- | :--- |
| **Giới hạn dung lượng (BR-05)** | Tối đa 5 MB ($5.242.880\text{ byte}$). | Chặn tại Frontend; API Gateway kiểm tra header `Content-Length` trả `413 FILE_TOO_LARGE`. |
| **Tính nguyên tử (BR-06)** | Dừng ngắt toàn khối (Atomic Rejection). | Đọc và kiểm tra toàn bộ tệp trên bộ nhớ trước; nếu có bất kỳ lỗi nào sẽ dừng ngắt và trả `422 FILE_INVALID` kèm tối đa 20 dòng lỗi đầu tiên mà không mở Database Transaction. Chỉ mở Transaction khi toàn bộ tệp hợp lệ. |
| **Xử lý thiếu `DTEND`** | Chuẩn RFC 5545. | Có `DURATION`: tính $DTEND = DTSTART + DURATION$. Thiếu cả hai hoặc $DTEND \le DTSTART$: trả `422 FILE_INVALID`, tuyệt đối không tự ý gán 1 giờ theo BR-04. |
| **Sự kiện cả ngày (`VALUE=DATE`)** | Quyết định Phương án A (#41, #66) và luồng nạp trực tiếp (#145). | Tự động mở rộng thành khoảng `[00:00:00.000, 23:59:59.999]` giờ Việt Nam rồi chuyển UTC (`timestamptz`), gán `kind = 'other'` và nạp trực tiếp vào lịch cá nhân (không qua bước chọn lọc từng dòng; người dùng có thể sửa hoặc xóa trên Lịch tuần). |
| **Bung lặp quy tắc `RRULE`** | Chống DoS / tràn bộ nhớ. | Áp trần an toàn tối đa 150 buổi / 24 tuần, bóc tách `EXDATE` loại trừ ngày nghỉ, bung phẳng (flatten) thành các bản ghi `fixed_events` độc lập (`source = 'ics'`, `recurring_rule_id = NULL`). |
| **Cảnh báo trùng lịch (BR-01)** | Cho phép lưu sự kiện cố định trùng nhau. | Vẫn lưu thành công vào CSDL trong cùng transaction, phản hồi `200 OK` kèm mảng `warnings` (`FIXED_EVENT_OVERLAP`). |

*Ghi chú về quan hệ bảng:* Khi nạp tệp `.ics` chứa quy tắc lặp `RRULE`, hệ thống bung phẳng trực tiếp thành các bản ghi `fixed_events` độc lập (gắn `source = 'ics'`, `imported_file_id` tham chiếu `imported_files.id`, và `recurring_rule_id = NULL`). Bảng `recurring_rules` chỉ lưu cho sự kiện lặp tạo thủ công từ giao diện hoặc mở rộng sau này, đảm bảo khớp hoàn toàn với Bảng 9.1 Truy vết (`US-11` chỉ liên kết 2 bảng `imported_files` và `fixed_events`).

#### 2. Nhập sự kiện cố định thủ công (`U011`, `US-08`)

Sơ đồ mô tả quy trình sinh viên tự tạo sự kiện cố định trên lịch cá nhân: xác thực phiên đăng nhập qua JWT, kiểm tra ràng buộc độ dài tên sự kiện theo `BR-08` (1..200 ký tự NFC), kiểm tra tính hợp lệ thời gian kết thúc phải sau thời gian bắt đầu (`BR-01`), chuẩn hóa thời gian UTC theo `BR-07`, truy vấn phát hiện trùng lịch và phản hồi mã `201 CREATED`.

```mermaid
%%{init: {'theme': 'neutral'}}%%
sequenceDiagram
    autonumber
    actor ND as Sinh viên
    participant FE as Frontend
    participant API as API
    participant SVC as Service
    participant DB as CSDL

    ND->>FE: Nhập tiêu đề, chọn loại sự kiện, thời gian bắt đầu, kết thúc và bấm Lưu sự kiện
    FE->>API: POST /api/events (title, kind, startsAt, endsAt, location, notes)
    activate API
    API->>API: Xác thực JWT của sinh viên
    alt Chưa đăng nhập hoặc token hết hạn
        API-->>FE: 401 UNAUTHORIZED
        FE-->>ND: Yêu cầu đăng nhập lại
    else Tiêu đề rỗng hoặc quá 200 ký tự NFC (BR-08)
        API-->>FE: 400 VALIDATION_ERROR
        FE-->>ND: Báo lỗi tiêu đề phải từ 1 đến 200 ký tự
    else kind không hợp lệ, startsAt/endsAt thiếu hậu tố Z, hoặc endsAt <= startsAt (BR-01, BR-07)
        API-->>FE: 400 VALIDATION_ERROR
        FE-->>ND: Báo lỗi thời gian kết thúc phải sau bắt đầu và đúng định dạng UTC
    else Dữ liệu đầu vào hợp lệ
        API->>SVC: Yêu cầu tạo sự kiện cố định mới (userId, eventData)
        activate SVC
        Note over SVC: BR-07: Xác thực chuỗi ISO-8601 có hậu tố Z và chuyển đổi Date UTC
        SVC->>DB: Truy vấn kiểm tra giao nhau với các sự kiện cố định hiện có của userId
        activate DB
        DB-->>SVC: Danh sách các sự kiện cố định bị chồng lấn thời gian (nếu có)
        deactivate DB
        Note over SVC,DB: BR-01: Cho phép lưu trùng lịch, giờ tiếp giáp không tính là trùng
        SVC->>DB: INSERT INTO fixed_events (user_id, title, kind, starts_at, ends_at, location, notes, source='manual')
        activate DB
        DB-->>SVC: Bản ghi sự kiện cố định mới đã lưu thành công
        deactivate DB

        alt Phát hiện có sự kiện trùng lịch (BR-01)
            SVC-->>API: Dữ liệu sự kiện kèm cảnh báo FIXED_EVENT_OVERLAP
            API-->>FE: 201 CREATED { data, warnings }
            FE-->>ND: Hiển thị sự kiện trên lưới lịch kèm biểu tượng cảnh báo trùng lịch
        else Không có sự kiện trùng lịch
            SVC-->>API: Dữ liệu sự kiện cố định mới
            API-->>FE: 201 CREATED { data }
            FE-->>ND: Hiển thị sự kiện mới trên lưới lịch tuần theo giờ Việt Nam
        end
        deactivate SVC
    end
    deactivate API
```

<!-- TV2:END -->

---

## TV3 – Đề xuất khung giờ học

Trạng thái endpoint: xem bảng bên dưới · Người viết: Nhi · Người review: Hưng · Cập nhật: 27/11/2026

Phạm vi: US-17 đến US-22. Use case: U021 đến U024. Mọi endpoint theo quy ước chung ở đầu file (REST, JSON UTF-8, tiền tố `/api`, camelCase, id là UUID, thời gian ISO 8601 hậu tố Z và luôn có mili giây khi API trả về, dạng phản hồi `data`, `warnings`, `error`). Bảng và cột liên quan xem vùng TV3 trong `docs/data-dictionary.md`.

### Quy định áp dụng cho TV3

| Quy định | Nội dung áp dụng |
| --- | --- |
| BR-01 (không xếp trùng lịch cố định) | Mọi khung do hệ thống tạo (đề xuất, khung giờ bù, tái xếp) không giao sự kiện cố định; khung nối tiếp hợp lệ (nửa mở `[startsAt, endsAt)`); hai sự kiện cố định chồng nhau được gộp thành một khoảng bận. Không còn chỗ thì không xếp ép, trả danh sách rỗng kèm lý do. Khi xác nhận, server kiểm tra lại; khung đã trở nên trùng thì trả `409 CONFLICT` |
| BR-03 (chỉ áp dụng sau khi xác nhận) | `auto-plan`, `missed-session`, `replan` chỉ tạo lượt đề xuất ở trạng thái chờ, lịch tuần không đổi. Lịch chỉ đổi ở `POST /api/scheduler/confirm` với `action = "accept"`, đúng một lần |
| BR-04 (hạn chót, thời lượng mặc định) | TV3 đọc `dueAt` và `durationMinutes` của việc cần làm (TV2 bảo đảm luôn có, mặc định 60 phút). Việc đã quá hạn chót không được xếp và được báo lý do |
| BR-07 (giờ Việt Nam, lưu UTC) | Server tính khung 07:00–22:00 và giới hạn 4 giờ mỗi ngày theo ngày giờ Việt Nam (`APP_TIMEZONE`), trả mọi mốc thời gian theo UTC |
| BR-08 (tên việc) | TV3 không ghi tên việc. `taskTitle` trong phản hồi lấy từ `tasks.title` (đã chuẩn hóa NFC, 1 đến 200 ký tự) |
| BR-02 (riêng tư) | Mọi endpoint TV3 chỉ đọc và ghi dữ liệu của chính người gọi (`userId` trong JWT). Khung giờ học không bao giờ trả cho người khác |

Giá trị xếp lịch dùng trong các endpoint (Bảng 1.3 đặc tả TV3, chủ module đã chốt 07/11/2026): khoảng giờ 07:00–22:00; phạm vi 7 ngày kể từ lúc gọi; tối đa 4 giờ học mỗi ngày (tính khung `scheduled` và `studied`); mỗi khung tối đa 2 giờ; hai khung của cùng việc cách nhau ít nhất 30 phút; thứ tự: ưu tiên cao trước, rồi hạn chót sớm trước, rồi độ khó cao trước, kèm kiểm tra gộp theo hạn chót (yêu cầu 3.2).

### Kiểu dữ liệu dùng chung trong TV3

**StudySlot (khung giờ học):**

```json
{
  "id": "b2b2b2b2-0000-4000-8000-000000000001",
  "taskId": "55555555-6666-4777-8888-999999999999",
  "taskTitle": "Ôn chương 3 Giải tích",
  "startsAt": "2026-11-16T01:00:00.000Z",
  "endsAt": "2026-11-16T03:00:00.000Z",
  "status": "scheduled",
  "needsReschedule": false
}
```

- `status`: `proposed` (đang chờ, chỉ xuất hiện trong lượt đề xuất), `scheduled` ("Đã xếp"), `studied` ("Đã học"), `missed` ("Bỏ lỡ").
- `needsReschedule`: `true` khi khung `scheduled` đang giao sự kiện cố định hoặc kết thúc sau hạn chót hiện tại của việc; giao diện hiện nhãn "Cần xếp lại" thay cho "Đã xếp" (yêu cầu 3.18). Không lưu ở CSDL.
- `taskId: null` và `taskTitle: null` khi việc gốc đã bị xóa; giao diện hiện "Việc đã xóa" (quy ước chung, #57).

**Proposal (lượt đề xuất):**

```json
{
  "id": "a1a1a1a1-0000-4000-8000-000000000001",
  "kind": "auto_plan",
  "status": "pending",
  "createdAt": "2026-11-16T00:00:00.000Z",
  "slots": [
    {
      "id": "c3c3c3c3-0000-4000-8000-000000000001",
      "taskId": "55555555-6666-4777-8888-999999999999",
      "taskTitle": "Ôn chương 3 Giải tích",
      "startsAt": "2026-11-16T01:00:00.000Z",
      "endsAt": "2026-11-16T03:00:00.000Z",
      "replacesSlot": null
    }
  ],
  "taskResults": [
    {
      "taskId": "55555555-6666-4777-8888-999999999999",
      "taskTitle": "Ôn chương 3 Giải tích",
      "result": "partial",
      "proposedMinutes": 120,
      "missingMinutes": 120
    }
  ],
  "removedSlots": [],
  "missedSlotId": null
}
```

- `kind`: `auto_plan` (US-17), `makeup` (US-20), `replan` (US-21). `status`: `pending`, `accepted`, `rejected`, `outdated`.
- `slots[].replacesSlot`: chỉ có ở lượt `replan`, là `{ "id", "startsAt", "endsAt" }` của khung cũ sẽ bị dời; các loại khác là `null`.
- `taskResults[].result`: `full` (xếp đủ phần còn thiếu), `partial` (chỉ xếp được một phần trước hạn chót: "Chỉ xếp được X/Y giờ trước hạn chót"), `beyond_range` (phần còn lại nằm ngoài 7 ngày: "Còn X giờ chưa xếp"), `not_enough_time` ("Không đủ thời gian trước hạn chót"), `overdue` ("Việc cần làm đã quá hạn chót"). Giao diện ghép thông báo của yêu cầu 3.6 từ `result`, `proposedMinutes`, `missingMinutes`.
- `removedSlots`: các khung đang trên lịch tuần sẽ bị gỡ nếu chấp nhận lượt, mỗi phần tử là `{ "id", "taskId", "taskTitle", "startsAt", "endsAt" }`. Gồm khung cũ ở `replacesSlot` và khung "Cần xếp lại" của việc có khung mới (yêu cầu 3.7), kể cả khung không có khung thay thế (ví dụ việc có hai khung cũ bị giao nhưng chỉ xếp lại được một khung). Tính bằng cùng quy tắc với `removedSlotIds` của `confirm`, nên khi lịch không đổi giữa lúc xem trước và lúc xác nhận thì hai danh sách trùng nhau. Lượt `makeup`: danh sách như nhau với mọi khung giờ bù. Không có khung nào bị gỡ thì là `[]`.
- `missedSlotId`: chỉ có ở lượt `makeup`.

**FocusSession (phiên tập trung Focus Timer / Pomodoro, v1.2.0):**

```json
{
  "id": "f4a8d2c1-0000-4000-8000-000000000001",
  "studySlotId": "b2b2b2b2-0000-4000-8000-000000000001",
  "taskId": "55555555-6666-4777-8888-999999999999",
  "taskTitle": "Ôn chương 3 Giải tích",
  "mode": "pomodoro_25_5",
  "plannedMinutes": 25,
  "actualMinutes": 0,
  "completedPomodoros": 0,
  "status": "running",
  "startedAt": "2026-12-30T08:00:00.000Z",
  "endedAt": null,
  "createdAt": "2026-12-30T08:00:00.000Z",
  "updatedAt": "2026-12-30T08:00:00.000Z"
}
```

- `mode`: `pomodoro_25_5`, `pomodoro_50_10`, `slot_duration`, `custom`.
- `status`: `running`, `paused`, `completed`, `stopped_early`, `abandoned`. Mỗi tài khoản có tối đa 1 phiên đang hoạt động (`running` hoặc `paused`).
- `studySlotId`, `taskId`, `taskTitle`: `null` với phiên tập trung tự do hoặc khi khung/việc gốc đã bị xóa (`ON DELETE SET NULL`).

### Mã cảnh báo của TV3

Hai mã này đã có trong bảng mã cảnh báo dùng chung ở đầu file:

| Mã cảnh báo (`code`) | Quy tắc | Khi nào trả về |
| --- | --- | --- |
| `NO_TASKS_TO_SCHEDULE` | Yêu cầu 3.6 | Gọi `auto-plan` khi không có việc chưa hoàn thành ("Không có việc cần làm để xếp lịch"); `data.proposal` là `null` |
| `CANNOT_FIT_DEADLINE` | BR-01, yêu cầu 3.16 | `replan` có việc không xếp đủ trước hạn chót ("Không đủ thời gian trống trước hạn chót. Hãy lùi hạn chót hoặc dành thêm thời gian trống để học") |
| `NO_MAKEUP_SLOT` | BR-01, yêu cầu 3.14 | `missed-session` không tìm được khung giờ bù nào trong 7 ngày, trước hạn chót ("Không còn khung giờ bù trước hạn chót"); `data.proposal` là `null`, khung vẫn ghi nhận "Bỏ lỡ" |

### Danh sách endpoint TV3

| Phương thức và đường dẫn | Mô tả ngắn | Story | Quyền | Trạng thái |
| --- | --- | --- | --- | --- |
| POST /api/scheduler/auto-plan | Tính đề xuất khung giờ học | US-17 | Chủ tài khoản | Đã làm |
| POST /api/scheduler/confirm | Chấp nhận hoặc từ chối lượt đề xuất, chọn khung giờ bù | US-18, US-20, US-21 | Chủ tài khoản | Đã làm |
| POST /api/scheduler/missed-session | Báo lỡ khung giờ học, nhận khung giờ bù | US-19, US-20 | Chủ tài khoản | Đã làm |
| POST /api/scheduler/replan | Đề xuất tái xếp lịch khi có việc phát sinh | US-21 | Chủ tài khoản | Đã làm |
| POST /api/scheduler/completed-session | Đánh dấu khung đã học xong | US-22 | Chủ tài khoản | Đã làm |
| POST /api/focus/sessions | Bắt đầu phiên tập trung mới (tự do hoặc gắn buổi học) | US-22 | Chủ tài khoản | Đã làm (v1.2.0) |
| GET /api/focus/sessions/active | Lấy phiên tập trung đang chạy hoặc tạm dừng hiện tại | US-22 | Chủ tài khoản | Đã làm (v1.2.0) |
| PATCH /api/focus/sessions/{sessionId} | Cập nhật tiến độ, tạm dừng, tiếp tục hoặc kết thúc phiên | US-22 | Chủ tài khoản | Đã làm (v1.2.0) |
| GET /api/focus/sessions | Lịch sử các phiên tập trung cá nhân | US-22, US-33 | Chủ tài khoản | Đã làm (v1.2.0) |

Lịch tuần (khung "Đã xếp", "Đã học", "Bỏ lỡ" kèm `needsReschedule`) được trả ở `GET /api/schedule/week` của TV2, nên TV3 không có endpoint đọc lịch riêng.

---

### POST /api/scheduler/auto-plan

Module: TV3 · Story: US-17 · Người viết: Nhi · Trạng thái: Đã làm  
Mô tả: Tính khung giờ học đề xuất cho các việc cần làm chưa hoàn thành và lưu thành một lượt đề xuất đang chờ; lịch tuần chưa đổi (BR-03).  
Quyền: Chủ tài khoản.

**Tham số đường dẫn và query**

Không có.

**Nội dung gửi lên (body)**

Không có (gửi `{}` hoặc bỏ trống). Mốc thời gian là thời điểm server nhận yêu cầu.

**Kết quả thành công (200)**

```json
{
  "data": {
    "proposal": {
      "id": "a1a1a1a1-0000-4000-8000-000000000001",
      "kind": "auto_plan",
      "status": "pending",
      "createdAt": "2026-11-16T00:00:00.000Z",
      "slots": [
        {
          "id": "c3c3c3c3-0000-4000-8000-000000000001",
          "taskId": "55555555-6666-4777-8888-999999999999",
          "taskTitle": "Ôn chương 3 Giải tích",
          "startsAt": "2026-11-16T01:00:00.000Z",
          "endsAt": "2026-11-16T03:00:00.000Z",
          "replacesSlot": null
        },
        {
          "id": "c3c3c3c3-0000-4000-8000-000000000002",
          "taskId": "55555555-6666-4777-8888-999999999999",
          "taskTitle": "Ôn chương 3 Giải tích",
          "startsAt": "2026-11-16T03:30:00.000Z",
          "endsAt": "2026-11-16T05:30:00.000Z",
          "replacesSlot": null
        }
      ],
      "taskResults": [
        {
          "taskId": "55555555-6666-4777-8888-999999999999",
          "taskTitle": "Ôn chương 3 Giải tích",
          "result": "full",
          "proposedMinutes": 240,
          "missingMinutes": 0
        }
      ],
      "removedSlots": [],
      "missedSlotId": null
    },
    "freeMinutes": 390
  }
}
```

Ví dụ trên ứng với US-17 tiêu chí 4: việc 4 giờ, trống liền 08:00–13:00 giờ Việt Nam, được chia thành 08:00–10:00 và 10:30–12:30.

**Các trường trong `data`**

| Tên | Kiểu | Mô tả |
| --- | --- | --- |
| `proposal` | Proposal hoặc `null` | Lượt đề xuất vừa tạo (xem kiểu Proposal ở trên); `null` khi không có việc cần làm để xếp |
| `freeMinutes` | integer (≥ 0) | Tổng số phút còn có thể xếp giờ học trong 7 ngày kể từ lúc gọi, dùng cho ô "Thời gian trống" và dòng "Giờ trống còn lại" trên giao diện (Figma Node 12:2) |

Cách tính `freeMinutes` (cùng dữ liệu và quy tắc mà Scheduler Engine dùng để xếp, nên giao diện không tự tính lại):

1. Lấy đúng phạm vi xếp của Engine: từ mốc lưới 15 phút đầu tiên sau `now` đến `floorStep(now + 7 ngày)`, mỗi ngày chỉ lấy khung 07:00–22:00 giờ Việt Nam (BR-07).
2. Trừ các sự kiện cố định (BR-01; làm tròn ra ngoài theo lưới 15 phút như khi xếp, hai sự kiện chồng nhau được gộp thành một khoảng bận) và các khung `scheduled`, `studied` của người dùng.
3. Giới hạn mỗi ngày tối đa 240 phút trừ đi số phút `scheduled` và `studied` đã có trong ngày đó (tối đa 4 giờ học mỗi ngày); ngày âm thì tính 0.
4. Cộng các ngày lại, làm tròn xuống phút. Cài đặt: `SchedulerEngine.freeMinutes` (`backend/src/modules/scheduler/scheduler.engine.ts`).

Khung trong lượt đề xuất đang chờ (`proposed`) không bị trừ vì chưa được xác nhận (BR-03), nên `freeMinutes` là thời gian trống trước khi áp dụng lượt đề xuất này. Trường luôn có mặt, kể cả khi `proposal` là `null`.

**Cảnh báo có thể gặp**

| Mã cảnh báo (`warnings[].code`) | Điều kiện |
| --- | --- |
| `NO_TASKS_TO_SCHEDULE` | Không có việc cần làm chưa hoàn thành; `data.proposal` là `null`, không tạo lượt đề xuất (`data.freeMinutes` vẫn có) |

**Lỗi có thể gặp**

| Mã HTTP | error.code | Điều kiện |
| --- | --- | --- |
| 401 | UNAUTHORIZED | Chưa đăng nhập hoặc token hết hạn |
| 500 | INTERNAL_ERROR | Lỗi máy chủ |

Ghi chú:
- Có việc nhưng không xếp được khung nào (mọi việc quá hạn hoặc lịch kín): vẫn trả 200 với `proposal.slots` rỗng và `taskResults` ghi lý do từng việc; lượt này không cần xác nhận.
- Chỉ xếp phần thời lượng còn thiếu (yêu cầu 3.5): thời lượng của việc trừ các khung `scheduled` (không tính khung "Cần xếp lại") và `studied`.
- Gọi lại khi đang có lượt chờ: lượt cũ chuyển `outdated`, lượt mới thay thế.

---

### POST /api/scheduler/confirm

Module: TV3 · Story: US-18, US-20, US-21 · Người viết: Nhi · Trạng thái: Đã làm  
Mô tả: Chấp nhận hoặc từ chối một lượt đề xuất; với lượt khung giờ bù thì chọn một khung. Đây là endpoint duy nhất làm lịch tuần thay đổi (BR-03).  
Quyền: Chủ tài khoản (chủ của lượt đề xuất).

**Nội dung gửi lên (body)**

| Tên | Kiểu | Bắt buộc | Mô tả |
| --- | --- | --- | --- |
| `proposalId` | uuid | Có | Lượt đề xuất cần xử lý |
| `action` | string | Có | `accept` hoặc `reject` |
| `slotId` | uuid | Khi `accept` lượt `makeup` | Khung giờ bù sinh viên chạm chọn. Không gửi với lượt `auto_plan`, `replan` |
| `selectedSlotIds` | uuid[] | Không | Các khung giữ lại, lấy từ `proposal.slots[].id` (ít nhất 1, không trùng). Chỉ dùng khi `accept` lượt `auto_plan`. Không gửi thì áp dụng mọi khung của lượt |

```json
{
  "proposalId": "a1a1a1a1-0000-4000-8000-000000000002",
  "action": "accept",
  "slotId": "b2b2b2b2-0000-4000-8000-000000000003"
}
```

Ví dụ chỉ giữ hai khung của lượt `auto_plan`:

```json
{
  "proposalId": "a1a1a1a1-0000-4000-8000-000000000001",
  "action": "accept",
  "selectedSlotIds": [
    "b2b2b2b2-0000-4000-8000-000000000001",
    "b2b2b2b2-0000-4000-8000-000000000002"
  ]
}
```

**Kết quả thành công (200)**

```json
{
  "data": {
    "proposalId": "a1a1a1a1-0000-4000-8000-000000000002",
    "status": "accepted",
    "savedSlots": [
      {
        "id": "b2b2b2b2-0000-4000-8000-000000000003",
        "taskId": "55555555-6666-4777-8888-999999999999",
        "taskTitle": "Ôn chương 3 Giải tích",
        "startsAt": "2026-11-12T08:00:00.000Z",
        "endsAt": "2026-11-12T09:00:00.000Z",
        "status": "scheduled",
        "needsReschedule": false
      }
    ],
    "removedSlotIds": []
  }
}
```

- `savedSlots`: các khung vừa thành "Đã xếp". `removedSlotIds`: khung đã bị gỡ khỏi lịch tuần (khung cũ của lượt `replan`, khung "Cần xếp lại" của việc có khung mới, yêu cầu 3.7).
- `action = "reject"`: trả `{ "data": { "proposalId": "...", "status": "rejected", "savedSlots": [], "removedSlotIds": [] } }`.

**Lỗi có thể gặp**

| Mã HTTP | error.code | Điều kiện |
| --- | --- | --- |
| 400 | VALIDATION_ERROR | Thiếu `proposalId` hoặc `action`; `action` ngoài danh mục; thiếu `slotId` khi chấp nhận lượt `makeup`; gửi `slotId` với lượt khác; `slotId` không thuộc lượt đề xuất; `selectedSlotIds` không phải mảng (kể cả `null`), rỗng, có phần tử không phải UUID, trùng lặp hoặc không thuộc lượt; gửi `selectedSlotIds` với `reject` hoặc với lượt `replan`, `makeup`. Không lưu gì, lượt vẫn `pending` |
| 401 | UNAUTHORIZED | Chưa đăng nhập hoặc token hết hạn |
| 404 | NOT_FOUND | Không có lượt đề xuất, hoặc lượt thuộc tài khoản khác |
| 409 | CONFLICT | Lượt đã cũ, không lưu gì: `details` là `[{ "field": "proposalId", "issue": "schedule_changed" }]` khi một khung giao sự kiện cố định mới ("Lịch đã thay đổi, đề xuất đã được cập nhật"), `proposal_expired` khi có khung đã qua giờ bắt đầu ("Đề xuất đã hết hạn, đề xuất đã được cập nhật"), `proposal_closed` khi lượt đã bị từ chối, đã được thay bằng lượt mới, hoặc đã được chấp nhận với tập `selectedSlotIds` khác |
| 500 | INTERNAL_ERROR | Lỗi máy chủ |

Ghi chú:
- Chống lưu trùng (yêu cầu 3.8, 3.13): gửi lại `accept` cho lượt đã `accepted` (bấm hai lần, hoặc chạm khung giờ bù thứ hai sau khung thứ nhất) trả 200 với đúng kết quả lần đầu, không tạo thêm khung. Gửi lại kèm `selectedSlotIds` thì tập này phải trùng với các khung đã lưu (không xét thứ tự).
- Chọn từng khung (Issue #335): khung không được chọn bị xóa cùng lúc, phần thời lượng đó được đề xuất lại ở lần `auto-plan` sau. Khung "Cần xếp lại" chỉ bị gỡ khi việc của nó có ít nhất một khung được chọn; việc bị bỏ chọn hết giữ nguyên buổi cũ. Kiểm tra `schedule_changed` và `proposal_expired` chỉ xét các khung được chọn.
- Khi nhận 409 `schedule_changed` hoặc `proposal_expired`, frontend tự gọi lại endpoint đã tạo lượt (`auto-plan`, `missed-session` với cùng `slotId`, hoặc `replan`) và hiện đề xuất mới trên cùng màn hình, sinh viên không phải bấm "Xếp lịch" lại (yêu cầu 3.9, 3.14, 3.17).
- Đóng hoặc rời màn hình mà không gọi endpoint này: lượt vẫn `pending`, lịch không đổi (BR-03); lượt sẽ thành `outdated` khi có lượt mới.

---

### POST /api/scheduler/missed-session

Module: TV3 · Story: US-19, US-20 · Người viết: Nhi · Trạng thái: Đã làm  
Mô tả: Ghi nhận một khung "Đã xếp" bị lỡ và trả ngay đề xuất 1 hoặc 2 khung giờ bù đang chờ. Cũng dùng cho nút "Tìm khung giờ bù" trên khung đã "Bỏ lỡ".  
Quyền: Chủ tài khoản (chủ của khung giờ học).

**Nội dung gửi lên (body)**

| Tên | Kiểu | Bắt buộc | Mô tả |
| --- | --- | --- | --- |
| `slotId` | uuid | Có | Khung giờ học bị lỡ |

```json
{ "slotId": "b2b2b2b2-0000-4000-8000-000000000002" }
```

**Kết quả thành công (200)**

```json
{
  "data": {
    "missedSlot": {
      "id": "b2b2b2b2-0000-4000-8000-000000000002",
      "taskId": "55555555-6666-4777-8888-999999999999",
      "taskTitle": "Ôn chương 3 Giải tích",
      "startsAt": "2026-11-12T02:00:00.000Z",
      "endsAt": "2026-11-12T03:00:00.000Z",
      "status": "missed",
      "needsReschedule": false
    },
    "proposal": {
      "id": "a1a1a1a1-0000-4000-8000-000000000002",
      "kind": "makeup",
      "status": "pending",
      "createdAt": "2026-11-12T03:10:00.000Z",
      "slots": [
        { "id": "b2b2b2b2-0000-4000-8000-000000000003", "taskId": "55555555-6666-4777-8888-999999999999", "taskTitle": "Ôn chương 3 Giải tích", "startsAt": "2026-11-12T08:00:00.000Z", "endsAt": "2026-11-12T09:00:00.000Z", "replacesSlot": null },
        { "id": "b2b2b2b2-0000-4000-8000-000000000004", "taskId": "55555555-6666-4777-8888-999999999999", "taskTitle": "Ôn chương 3 Giải tích", "startsAt": "2026-11-12T09:00:00.000Z", "endsAt": "2026-11-12T10:00:00.000Z", "replacesSlot": null }
      ],
      "taskResults": [],
      "removedSlots": [],
      "missedSlotId": "b2b2b2b2-0000-4000-8000-000000000002"
    }
  }
}
```

**Cảnh báo có thể gặp**

| Mã cảnh báo (`warnings[].code`) | Điều kiện |
| --- | --- |
| `NO_MAKEUP_SLOT` | Không còn khoảng trống đủ thời lượng trong 7 ngày, trước hạn chót; `data.proposal` là `null`, khung vẫn là "Bỏ lỡ" |

**Lỗi có thể gặp**

| Mã HTTP | error.code | Điều kiện |
| --- | --- | --- |
| 400 | VALIDATION_ERROR | Thiếu `slotId` hoặc sai định dạng UUID; khung chưa đến giờ bắt đầu; khung đã "Đã học"; khung đang "Cần xếp lại"; khung "Bỏ lỡ" nhưng việc đã hoàn thành, đã bị xóa hoặc không còn thời lượng chưa xếp (phần bị lỡ đã được bù, yêu cầu 3.11) |
| 401 | UNAUTHORIZED | Chưa đăng nhập hoặc token hết hạn |
| 404 | NOT_FOUND | Không có khung, hoặc khung thuộc tài khoản khác |
| 500 | INTERNAL_ERROR | Lỗi máy chủ |

Ghi chú:
- Thời lượng mỗi khung giờ bù bằng phần nhỏ hơn giữa thời lượng khung bị lỡ và phần còn thiếu của việc; khung thứ hai ưu tiên ngày khác; không áp dụng khoảng cách 30 phút; vẫn áp dụng 07:00–22:00, 4 giờ mỗi ngày, trước hạn chót, 7 ngày kể từ lúc gọi (yêu cầu 3.12).
- Khung đã `missed` gọi lại thì không đổi trạng thái, chỉ tính lượt khung giờ bù mới theo lịch mới nhất (US-20 tiêu chí 6).
- Phiên bản này chỉ ghi nhận bỏ lỡ khi sinh viên tự báo (yêu cầu 3.10).

---

### POST /api/scheduler/replan

Module: TV3 · Story: US-21 · Người viết: Nhi · Trạng thái: Đã làm  
Mô tả: Kiểm tra việc phát sinh và tạo lượt đề xuất tái xếp lịch đang chờ: dời các khung "Đã xếp" chưa bắt đầu đang giao sự kiện cố định, và xếp khung cho việc cần làm mới.  
Quyền: Chủ tài khoản.

**Nội dung gửi lên (body)**

| Tên | Kiểu | Bắt buộc | Mô tả |
| --- | --- | --- | --- |
| `taskId` | uuid | Không | Việc cần làm mới vừa tạo (US-21 tiêu chí 3). Bỏ trống khi việc phát sinh là sự kiện cố định mới hoặc sự kiện được sửa giờ |

```json
{ "taskId": "66666666-7777-4888-8999-000000000001" }
```

**Kết quả thành công (200)**

Như `auto-plan` (gồm cả `freeMinutes`), với `proposal.kind = "replan"` và `slots[].replacesSlot` ghi khung cũ bị dời (khung của việc mới có `replacesSlot: null`). Khung của việc ưu tiên thấp hơn bị dời mà không còn chỗ xếp lại thì được ghi ở `replacesSlot` của khung việc mới đã chiếm chỗ. Không có khung nào bị giao và không có việc mới (hoặc việc mới đã hoàn thành, đã xếp đủ thời lượng): `data.proposal` là `null`, không tạo lượt (U023 kịch bản phụ 2a).

**Cảnh báo có thể gặp**

| Mã cảnh báo (`warnings[].code`) | Điều kiện |
| --- | --- |
| `CANNOT_FIT_DEADLINE` | Có việc trong `taskResults` là `partial`, `not_enough_time` hoặc `overdue`. Không áp dụng với `beyond_range` |

**Lỗi có thể gặp**

| Mã HTTP | error.code | Điều kiện |
| --- | --- | --- |
| 400 | VALIDATION_ERROR | `taskId` sai định dạng UUID |
| 401 | UNAUTHORIZED | Chưa đăng nhập hoặc token hết hạn |
| 404 | NOT_FOUND | `taskId` không tồn tại hoặc thuộc tài khoản khác |
| 500 | INTERNAL_ERROR | Lỗi máy chủ |

Ghi chú: Frontend gọi endpoint này ngay sau khi `POST /api/events`, `PATCH /api/events/{eventId}`, `POST /api/events/import/ics`, `POST /api/events/import/csv` hoặc `POST /api/tasks` của TV2 thành công (yêu cầu 3.15). Khung "Đã học", "Bỏ lỡ", khung đã bắt đầu và khung nối tiếp không bị dời. Khung của việc ưu tiên thấp hơn chỉ bị dời khi việc mới không còn chỗ trước hạn chót (yêu cầu 3.16). Khung không xếp lại được ghi `not_enough_time` trong `taskResults`.

---

### POST /api/scheduler/completed-session

Module: TV3 · Story: US-22 · Người viết: Nhi · Trạng thái: Đã làm  
Mô tả: Đánh dấu một khung "Đã xếp" đã đến giờ bắt đầu là "Đã học".  
Quyền: Chủ tài khoản (chủ của khung giờ học).

**Nội dung gửi lên (body)**

```json
{ "slotId": "b2b2b2b2-0000-4000-8000-000000000001" }
```

**Kết quả thành công (200)**

```json
{
  "data": {
    "id": "b2b2b2b2-0000-4000-8000-000000000001",
    "taskId": "55555555-6666-4777-8888-999999999999",
    "taskTitle": "Ôn chương 3 Giải tích",
    "startsAt": "2026-11-11T02:00:00.000Z",
    "endsAt": "2026-11-11T03:00:00.000Z",
    "status": "studied",
    "needsReschedule": false
  }
}
```

**Lỗi có thể gặp**

| Mã HTTP | error.code | Điều kiện |
| --- | --- | --- |
| 400 | VALIDATION_ERROR | Thiếu `slotId` hoặc sai định dạng; khung chưa đến giờ bắt đầu; khung đã "Bỏ lỡ"; khung đang "Cần xếp lại" (yêu cầu 3.18, 3.21) |
| 401 | UNAUTHORIZED | Chưa đăng nhập hoặc token hết hạn |
| 404 | NOT_FOUND | Không có khung, hoặc khung thuộc tài khoản khác |
| 500 | INTERNAL_ERROR | Lỗi máy chủ |

Ghi chú: Gọi lại với khung đã "Đã học" trả 200 với cùng dữ liệu, không đổi gì, nên thời lượng chỉ được tính một lần trong thống kê (yêu cầu 3.20). Việc cần làm không tự chuyển sang hoàn thành (yêu cầu 3.21).

---

### POST /api/focus/sessions

Module: TV3 · Story: US-22 · Người viết: Thư H.A. · Trạng thái: Đã làm (v1.2.0)  
Mô tả: Bắt đầu một phiên tập trung mới (tự do hoặc gắn `studySlotId`/`taskId`). Nếu tài khoản đang còn phiên `running` hoặc `paused` trước đó, hệ thống tự chuyển phiên cũ sang `abandoned` (`endedAt` là thời điểm gọi, giữ nguyên `actualMinutes`) trong cùng transaction trước khi tạo phiên mới.  
Quyền: Chủ tài khoản.

**Nội dung gửi lên (body)**

| Tên | Kiểu | Bắt buộc | Mô tả |
| --- | --- | --- | --- |
| `mode` | string | Có | `pomodoro_25_5`, `pomodoro_50_10`, `slot_duration`, hoặc `custom` |
| `plannedMinutes` | integer | Khi `mode` là `slot_duration` hoặc `custom` | Số nguyên `1..240`. Mặc định `25` với `pomodoro_25_5`, `50` với `pomodoro_50_10` |
| `studySlotId` | uuid hoặc `null` | Không | Khung giờ học gắn với phiên (`null` nếu tự do). Nếu bỏ trống `taskId`, server tự gán `taskId` từ khung này |
| `taskId` | uuid hoặc `null` | Không | Việc cần làm gắn với phiên. Nếu truyền cùng `studySlotId`, bắt buộc khớp với `taskId` của khung đó |

**Kết quả thành công (201)**

Trả `{ "data": FocusSession }` với `status: "running"`, `actualMinutes: 0`, `completedPomodoros: 0`, `endedAt: null`.

**Lỗi có thể gặp**

| Mã HTTP | error.code | Điều kiện |
| --- | --- | --- |
| 400 | `VALIDATION_ERROR` | Thiếu hoặc sai `mode`; `plannedMinutes` ngoài `1..240` hoặc thiếu khi `slot_duration`/`custom`; `studySlotId`/`taskId` sai UUID; hoặc `taskId` lệch với `study_slots.task_id` |
| 401 | `UNAUTHORIZED` | Chưa đăng nhập hoặc token hết hạn |
| 404 | `NOT_FOUND` | `studySlotId` hoặc `taskId` không tồn tại hoặc thuộc tài khoản khác (`BR-02`) |
| 409 | `CONFLICT` | Xung đột chỉ mục duy nhất phiên đang hoạt động (`details: [{ "field": "userId", "issue": "active_session_exists" }]`) |
| 500 | `INTERNAL_ERROR` | Lỗi máy chủ |

---

### GET /api/focus/sessions/active

Module: TV3 · Story: US-22 · Người viết: Thư H.A. · Trạng thái: Đã làm (v1.2.0)  
Mô tả: Lấy phiên tập trung đang ở trạng thái `running` hoặc `paused` của tài khoản để đồng bộ khi tải lại trang hoặc mở trên thiết bị khác.  
Quyền: Chủ tài khoản.

**Kết quả thành công (200)**

```json
{
  "data": {
    "session": null
  }
}
```

Khi có phiên đang hoạt động, `data.session` là đối tượng `FocusSession`.

---

### PATCH /api/focus/sessions/{sessionId}

Module: TV3 · Story: US-22 · Người viết: Thư H.A. · Trạng thái: Đã làm (v1.2.0)  
Mô tả: Chuyển trạng thái phiên tập trung (`pause`, `resume`, `complete`, `stop_early`, `abandon`) và cập nhật số phút tập trung thực tế, số chu kỳ Pomodoro hoàn thành.  
Quyền: Chủ tài khoản (chủ của phiên).

**Tham số đường dẫn**

| Tên | Kiểu | Bắt buộc | Mô tả |
| --- | --- | --- | --- |
| `sessionId` | uuid | Có | Mã phiên tập trung cần cập nhật |

**Nội dung gửi lên (body)**

| Tên | Kiểu | Bắt buộc | Mô tả |
| --- | --- | --- | --- |
| `action` | string | Có | `pause`, `resume`, `complete`, `stop_early`, hoặc `abandon` |
| `actualMinutes` | integer | Không | Số nguyên `0..480`, không nhỏ hơn `actualMinutes` đã lưu |
| `completedPomodoros` | integer | Không | Số nguyên `0..50`, không nhỏ hơn `completedPomodoros` đã lưu |

**Kết quả thành công (200)**

Trả `{ "data": FocusSession }`.

**Lỗi có thể gặp**

| Mã HTTP | error.code | Điều kiện |
| --- | --- | --- |
| 400 | `VALIDATION_ERROR` | `sessionId` sai UUID; thiếu hoặc sai `action`; `actualMinutes` ngoài `0..480` hoặc nhỏ hơn giá trị đã lưu; `completedPomodoros` ngoài `0..50` hoặc nhỏ hơn giá trị đã lưu |
| 401 | `UNAUTHORIZED` | Chưa đăng nhập hoặc token hết hạn |
| 404 | `NOT_FOUND` | Không tìm thấy phiên hoặc phiên thuộc tài khoản khác (`BR-02`) |
| 409 | `CONFLICT` | Phiên đã kết thúc (`completed`, `stopped_early`, `abandoned`): `details: [{ "field": "sessionId", "issue": "session_closed" }]` |
| 500 | `INTERNAL_ERROR` | Lỗi máy chủ |

Ghi chú:
- Gọi lặp `pause` khi đã `paused` hoặc `resume` khi đã `running` trả `200` lũy đẳng và không cập nhật CSDL để giữ nguyên `updatedAt`.
- Khi `complete` mà bỏ trống `actualMinutes`, server lấy `Math.max(plannedMinutes, actualMinutes đã lưu)`. Khi `stop_early` hoặc `abandon` mà bỏ trống `actualMinutes`: nếu phiên đang `running` thì cộng thêm phần chênh `(now - updatedAt)` làm tròn xuống phút (giới hạn `<= 480`), nếu đang `paused` thì giữ nguyên `actualMinutes` đã lưu.
- Kết thúc phiên (`complete`, `stop_early`, `abandon`) cập nhật `endedAt`, không tự đổi `study_slots.status` sang `studied`.

---

### GET /api/focus/sessions

Module: TV3 · Story: US-22, US-33 · Người viết: Thư H.A. · Trạng thái: Đã làm (v1.2.0)  
Mô tả: Lấy danh sách lịch sử phiên tập trung của tài khoản đang đăng nhập, sắp theo `startedAt DESC, id DESC`.  
Quyền: Chủ tài khoản.

**Tham số query**

| Tên | Kiểu | Bắt buộc | Mô tả |
| --- | --- | --- | --- |
| `from` | string | Không (đi cặp với `to`) | Mốc bắt đầu theo ISO 8601 UTC hậu tố `Z` (`BR-07`), lọc `startedAt >= from` |
| `to` | string | Không (đi cặp với `from`) | Mốc kết thúc theo ISO 8601 UTC hậu tố `Z`, `to > from`, khoảng `[from, to)` tối đa 366 ngày |
| `limit` | integer | Không | Số bản ghi tối đa (`1..100`, mặc định `20`) |
| `status` | string | Không | Danh sách trạng thái hợp lệ cách nhau bởi dấu phẩy |

**Kết quả thành công (200)**

Trả `{ "data": { "sessions": FocusSession[] } }`.

---
### Sơ đồ tuần tự TV3

#### Sơ đồ 1. Đề xuất và chấp nhận lịch học tự động (U021)

Sơ đồ mô tả luồng người dùng tạo việc cần làm (endpoint `POST /api/tasks` của TV2), bấm "Xếp lịch" và xác nhận đề xuất. Service gọi Scheduler Engine, engine dùng thư viện khoảng thời gian `backend/src/utils/interval.ts` để loại trừ sự kiện cố định (`BR-01`) trong khung 07:00–22:00 giờ Việt Nam (`BR-07`), xếp khung theo độ ưu tiên, hạn chót, độ khó (`BR-04`) và lưu một lượt đề xuất đang chờ vào `schedule_proposals` cùng các khung `study_slots` trạng thái `proposed`. Lịch tuần chỉ thay đổi khi người dùng bấm "Chấp nhận" (`POST /api/scheduler/confirm`), lúc đó khung chuyển sang `scheduled` ("Đã xếp") đúng một lần (`BR-03`).

```mermaid
%%{init: {'theme': 'neutral'}}%%
sequenceDiagram
    autonumber
    actor ND as Người dùng
    participant FE as Frontend
    participant API as API
    participant SVC as Service và Scheduler Engine
    participant DB as CSDL

    Note over ND,DB: Giai đoạn 0 - Người dùng tạo việc cần làm (endpoint của TV2)
    ND->>FE: Nhập việc cần làm (tên, hạn chót, thời lượng, độ ưu tiên, độ khó) và bấm Lưu
    FE->>API: POST /api/tasks
    API->>SVC: Tạo việc cần làm (userId, dữ liệu việc)
    Note over SVC,DB: BR-04 - Việc luôn có hạn chót, thời lượng mặc định 60 phút nếu không nhập
    SVC->>DB: INSERT tasks
    DB-->>SVC: Việc đã lưu
    SVC-->>API: Thông tin việc
    API-->>FE: 201 Created
    FE-->>ND: Hiển thị việc mới với nhãn Chưa xếp

    Note over ND,DB: Giai đoạn 1 - Yêu cầu xếp lịch và nhận đề xuất (U021 bước 1 đến 5)
    ND->>FE: Bấm Xếp lịch trên màn hình lịch tuần
    FE->>API: POST /api/scheduler/auto-plan
    API->>API: Xác thực JWT
    alt Chưa đăng nhập hoặc token hết hạn
        API-->>FE: 401 UNAUTHORIZED
        FE-->>ND: Yêu cầu đăng nhập lại
    else Đã đăng nhập
        API->>SVC: Yêu cầu xếp lịch (userId, thời điểm nhận yêu cầu)
        Note over SVC,DB: BR-02 - Chỉ đọc dữ liệu của chính userId
        SVC->>DB: Lấy tasks chưa hoàn thành (title, due_at, priority, difficulty, duration_minutes)
        SVC->>DB: Lấy starts_at, ends_at của fixed_events và study_slots scheduled, studied trong 7 ngày tới
        DB-->>SVC: Danh sách việc, khoảng bận (UTC) và khung đã xếp
        alt Không có việc cần làm chưa hoàn thành
            SVC-->>API: proposal null kèm cảnh báo NO_TASKS_TO_SCHEDULE
            API-->>FE: 200 OK { data, warnings }
            FE-->>ND: Hiển thị Không có việc cần làm để xếp lịch
        else Có việc cần xếp
            SVC->>SVC: Engine sắp việc - ưu tiên cao trước, hạn chót sớm trước, độ khó cao trước - và tính phần thời lượng còn thiếu của từng việc (yêu cầu 3.2, 3.5)
            Note over SVC,DB: BR-01, BR-07 - Khoảng nửa mở [startsAt, endsAt), chỉ xếp trong 07:00-22:00 giờ VN, khung nối tiếp không tính là trùng
            SVC->>SVC: Gọi thư viện khoảng thời gian - toInterval đổi dữ liệu sang TimeInterval, mergeIntervals gộp sự kiện cố định và khung đã xếp thành khoảng bận, subtractIntervals lấy khung 07:00-22:00 trừ khoảng bận ra khoảng trống, filterByMinDuration bỏ khoảng quá ngắn
            SVC->>SVC: Engine đặt khung theo thứ tự việc - mỗi khung tối đa 2 giờ, hai khung cùng việc cách nhau ít nhất 30 phút, tối đa 4 giờ mỗi ngày, kết thúc trước hạn chót
            Note over SVC,DB: BR-04 - Việc quá hạn chót không được xếp, taskResults ghi lý do (overdue, not_enough_time, partial, beyond_range)
            Note over SVC,DB: Các thao tác ghi dưới đây chạy trong một transaction
            SVC->>DB: UPDATE schedule_proposals pending cũ của userId thành outdated, DELETE study_slots proposed của lượt cũ
            SVC->>DB: INSERT schedule_proposals (kind auto_plan, status pending)
            SVC->>DB: INSERT study_slots (status proposed, proposal_id của lượt mới)
            DB-->>SVC: Đã lưu lượt đề xuất
            Note over SVC,DB: BR-03 - Đề xuất chỉ ở trạng thái chờ, lịch tuần chưa đổi, khung proposed không hiện trên lịch tuần
            SVC->>SVC: toSlot đổi khung sang TimeSlot (startsAt, endsAt có mili giây)
            SVC-->>API: Lượt đề xuất (slots, taskResults)
            API-->>FE: 200 OK { data.proposal }
            FE-->>ND: Hiển thị khung đề xuất theo giờ VN và thông báo của từng việc, nút Chấp nhận và Từ chối
        end
    end

    Note over ND,DB: Giai đoạn 2 - Người dùng xác nhận đề xuất (U021 bước 6, 7)
    alt Người dùng đóng hoặc rời màn hình
        Note over ND,DB: BR-03 - Không gọi API, lượt vẫn pending, lịch tuần không đổi
    else Người dùng bấm Từ chối
        ND->>FE: Bấm Từ chối
        FE->>API: POST /api/scheduler/confirm (proposalId, action reject)
        API->>SVC: Từ chối lượt đề xuất (userId, proposalId)
        SVC->>DB: UPDATE schedule_proposals thành rejected, DELETE study_slots proposed của lượt
        DB-->>SVC: Đã cập nhật
        SVC-->>API: status rejected
        API-->>FE: 200 OK
        FE-->>ND: Lịch tuần không đổi, việc chưa có khung hiển thị Chưa xếp
    else Người dùng bấm Chấp nhận
        ND->>FE: Bấm Chấp nhận
        FE->>API: POST /api/scheduler/confirm (proposalId, action accept)
        API->>API: Xác thực JWT và kiểm tra proposalId, action
        alt Chưa đăng nhập hoặc dữ liệu sai định dạng
            API-->>FE: 401 UNAUTHORIZED hoặc 400 VALIDATION_ERROR
            FE-->>ND: Yêu cầu đăng nhập lại hoặc hiển thị lỗi
        else Hợp lệ
            API->>SVC: Chấp nhận lượt đề xuất (userId, proposalId)
            SVC->>DB: SELECT schedule_proposals theo proposalId và user_id FOR UPDATE kèm các study_slots proposed
            DB-->>SVC: Lượt đề xuất và các khung
            alt Không có lượt hoặc lượt thuộc tài khoản khác
                SVC-->>API: Lỗi không tìm thấy (NOT_FOUND)
                API-->>FE: 404 NOT_FOUND
                FE-->>ND: Hiển thị thông báo không tìm thấy đề xuất
            else Lượt đã accepted do bấm Chấp nhận nhiều lần
                Note over SVC,DB: Yêu cầu 3.8 - Không ghi thêm, trả lại đúng kết quả lần đầu
                SVC-->>API: Kết quả đã lưu lần đầu
                API-->>FE: 200 OK
                FE-->>ND: Lịch tuần giữ nguyên các khung đã lưu
            else Lượt đã rejected hoặc outdated
                SVC-->>API: Lỗi xung đột proposal_closed
                API-->>FE: 409 CONFLICT
                FE-->>ND: Hiển thị thông báo đề xuất không còn hiệu lực
            else Lượt đang pending
                SVC->>DB: Lấy lại starts_at, ends_at của fixed_events, study_slots scheduled, studied và tasks liên quan
                DB-->>SVC: Lịch mới nhất
                SVC->>SVC: Engine kiểm tra lại từng khung bằng hasOverlap với khoảng bận và so giờ bắt đầu với thời điểm hiện tại (BR-01)
                alt Có khung giao sự kiện cố định mới hoặc đã qua giờ bắt đầu
                    SVC->>DB: UPDATE schedule_proposals thành outdated, DELETE study_slots proposed của lượt
                    SVC-->>API: Lỗi xung đột schedule_changed hoặc proposal_expired
                    API-->>FE: 409 CONFLICT
                    FE-->>ND: Báo Lịch đã thay đổi hoặc Đề xuất đã hết hạn, tự gọi lại auto-plan và hiện đề xuất mới
                else Mọi khung còn hợp lệ
                    Note over SVC,DB: BR-03 - Chỉ bước này làm lịch tuần thay đổi, đúng một lần, trong một transaction
                    SVC->>DB: UPDATE study_slots của lượt từ proposed sang scheduled
                    SVC->>DB: DELETE khung Cần xếp lại của các việc vừa có khung mới (yêu cầu 3.7)
                    SVC->>DB: UPDATE schedule_proposals thành accepted
                    DB-->>SVC: Đã lưu
                    SVC-->>API: savedSlots, removedSlotIds
                    API-->>FE: 200 OK { data }
                    FE-->>ND: Cập nhật lịch tuần, các khung hiển thị nhãn Đã xếp theo giờ VN
                end
            end
        end
    end
```

#### Sơ đồ 2. Báo lỡ buổi học và chọn khung giờ bù (U022, tình huống demo 2)

Sơ đồ mô tả tình huống demo 2: người dùng lỡ buổi ôn thi vì tăng ca, bấm "Bỏ lỡ" (`POST /api/scheduler/missed-session`). Service ghi nhận khung `missed` ("Bỏ lỡ"), Scheduler Engine tìm tối đa 2 khung giờ bù trống trong 7 ngày tới, trước hạn chót, không giao sự kiện cố định (`BR-01`, `BR-07`) và lưu thành lượt đề xuất `makeup` đang chờ. Người dùng chạm chọn một khung (`POST /api/scheduler/confirm` kèm `slotId`), khung đó thành "Đã xếp", khung còn lại bị bỏ (`BR-03`).

```mermaid
%%{init: {'theme': 'neutral'}}%%
sequenceDiagram
    autonumber
    actor ND as Người dùng
    participant FE as Frontend
    participant API as API
    participant SVC as Service và Scheduler Engine
    participant DB as CSDL

    Note over ND,DB: Giai đoạn 1 - Báo lỡ buổi học và nhận khung giờ bù (U022 bước 1 đến 4, tình huống demo 2)
    ND->>FE: Mở khung giờ học Đã xếp đã đến giờ bắt đầu (buổi ôn thi bị lỡ vì tăng ca) và bấm Bỏ lỡ
    FE->>API: POST /api/scheduler/missed-session (slotId)
    API->>API: Xác thực JWT và kiểm tra slotId đúng định dạng UUID
    alt Chưa đăng nhập hoặc slotId sai định dạng
        API-->>FE: 401 UNAUTHORIZED hoặc 400 VALIDATION_ERROR
        FE-->>ND: Yêu cầu đăng nhập lại hoặc hiển thị lỗi
    else Hợp lệ
        API->>SVC: Báo lỡ khung giờ học (userId, slotId)
        SVC->>DB: SELECT study_slots theo slotId và user_id FOR UPDATE kèm tasks (due_at, is_done, duration_minutes)
        DB-->>SVC: Khung giờ học và việc cần làm
        alt Không có khung hoặc khung thuộc tài khoản khác
            SVC-->>API: Lỗi không tìm thấy (NOT_FOUND)
            API-->>FE: 404 NOT_FOUND
            FE-->>ND: Hiển thị thông báo không tìm thấy khung giờ học
        else Khung chưa đến giờ bắt đầu, đã Đã học, đang Cần xếp lại, hoặc việc đã hoàn thành
            SVC-->>API: Lỗi dữ liệu nghiệp vụ (VALIDATION_ERROR)
            API-->>FE: 400 VALIDATION_ERROR
            FE-->>ND: Hiển thị thông báo không báo lỡ được khung này
        else Khung hợp lệ để báo lỡ
            Note over SVC,DB: Các thao tác ghi dưới đây chạy trong một transaction
            SVC->>DB: UPDATE study_slots từ scheduled sang missed (khung đã missed thì giữ nguyên)
            SVC->>DB: Lấy starts_at, ends_at của fixed_events và study_slots scheduled, studied trong 7 ngày tới
            DB-->>SVC: Khoảng bận (UTC) và khung đã xếp
            Note over SVC,DB: BR-01, BR-07 - Khoảng nửa mở, chỉ xét 07:00-22:00 giờ VN, tối đa 4 giờ mỗi ngày, trước hạn chót, trong 7 ngày kể từ lúc báo lỡ
            SVC->>SVC: Gọi thư viện khoảng thời gian - mergeIntervals gộp khoảng bận, subtractIntervals lấy khung 07:00-22:00 trừ khoảng bận, filterByMinDuration giữ khoảng đủ dài cho khung giờ bù
            SVC->>SVC: Engine chọn tối đa 2 khung giờ bù sớm nhất, không giao nhau, ưu tiên 2 ngày khác nhau, mỗi khung dài bằng phần nhỏ hơn giữa khung bị lỡ và phần còn thiếu của việc (yêu cầu 3.12)
            alt Không còn khoảng trống phù hợp
                SVC->>DB: Kết thúc transaction, chỉ lưu khung Bỏ lỡ, không tạo lượt đề xuất
                SVC-->>API: missedSlot, proposal null kèm cảnh báo NO_MAKEUP_SLOT
                API-->>FE: 200 OK { data, warnings }
                FE-->>ND: Báo Không còn khung giờ bù trước hạn chót, khung giữ nhãn Bỏ lỡ, lịch tuần không đổi
            else Tìm được 1 hoặc 2 khung giờ bù
                SVC->>DB: UPDATE schedule_proposals pending cũ thành outdated, DELETE study_slots proposed của lượt cũ
                SVC->>DB: INSERT schedule_proposals (kind makeup, status pending, missed_slot_id)
                SVC->>DB: INSERT 1 hoặc 2 study_slots (status proposed, proposal_id của lượt mới)
                DB-->>SVC: Đã lưu khung Bỏ lỡ và lượt đề xuất
                Note over SVC,DB: BR-03 - Khung giờ bù chỉ ở trạng thái chờ, lịch tuần chưa đổi
                SVC-->>API: missedSlot và proposal (kind makeup, slots)
                API-->>FE: 200 OK { data }
                FE-->>ND: Hiển thị 2 khung giờ bù trong tuần theo giờ VN, mỗi khung chọn bằng một chạm
            end
        end
    end

    Note over ND,DB: Giai đoạn 2 - Người dùng xác nhận một khung giờ bù bằng một chạm (U022 bước 5, 6)
    alt Người dùng đóng hoặc rời màn hình
        Note over ND,DB: BR-03 - Không gọi API, lịch tuần không đổi, khung bị lỡ có nút Tìm khung giờ bù
    else Người dùng bấm Từ chối
        ND->>FE: Bấm Từ chối
        FE->>API: POST /api/scheduler/confirm (proposalId, action reject)
        API->>SVC: Từ chối lượt khung giờ bù (userId, proposalId)
        SVC->>DB: UPDATE schedule_proposals thành rejected, DELETE study_slots proposed của lượt
        DB-->>SVC: Đã cập nhật
        SVC-->>API: status rejected
        API-->>FE: 200 OK
        FE-->>ND: Lịch tuần không đổi, khung giữ nhãn Bỏ lỡ và có nút Tìm khung giờ bù
    else Người dùng chạm chọn một khung giờ bù
        ND->>FE: Chạm vào một khung giờ bù
        FE->>API: POST /api/scheduler/confirm (proposalId, action accept, slotId của khung được chọn)
        API->>API: Xác thực JWT và kiểm tra proposalId, action, slotId
        alt Chưa đăng nhập hoặc dữ liệu sai định dạng
            API-->>FE: 401 UNAUTHORIZED hoặc 400 VALIDATION_ERROR
            FE-->>ND: Yêu cầu đăng nhập lại hoặc hiển thị lỗi
        else Hợp lệ
            API->>SVC: Chọn khung giờ bù (userId, proposalId, slotId)
            SVC->>DB: SELECT schedule_proposals theo proposalId và user_id FOR UPDATE kèm các study_slots proposed
            DB-->>SVC: Lượt đề xuất và các khung giờ bù
            alt Không có lượt hoặc lượt thuộc tài khoản khác
                SVC-->>API: Lỗi không tìm thấy (NOT_FOUND)
                API-->>FE: 404 NOT_FOUND
                FE-->>ND: Hiển thị thông báo không tìm thấy đề xuất
            else Lượt đã accepted do chạm nhiều lần, cùng khung hoặc cả hai khung
                Note over SVC,DB: Yêu cầu 3.13 - Chỉ đúng một khung giờ bù được lưu, trả lại khung đã lưu
                SVC-->>API: Khung giờ bù đã lưu lần đầu
                API-->>FE: 200 OK
                FE-->>ND: Lịch tuần giữ nguyên khung giờ bù đã chọn
            else Lượt đã rejected hoặc outdated
                SVC-->>API: Lỗi xung đột proposal_closed
                API-->>FE: 409 CONFLICT
                FE-->>ND: Hiển thị thông báo đề xuất không còn hiệu lực
            else Lượt đang pending
                SVC->>DB: Lấy lại starts_at, ends_at của fixed_events và study_slots scheduled, studied
                DB-->>SVC: Lịch mới nhất
                SVC->>SVC: Engine kiểm tra lại khung được chọn bằng hasOverlap và so giờ bắt đầu với thời điểm hiện tại (BR-01)
                alt Khung giao sự kiện cố định mới hoặc đã qua giờ bắt đầu
                    SVC->>DB: UPDATE schedule_proposals thành outdated, DELETE study_slots proposed của lượt
                    SVC-->>API: Lỗi xung đột schedule_changed hoặc proposal_expired
                    API-->>FE: 409 CONFLICT
                    FE-->>ND: Báo Lịch đã thay đổi hoặc Đề xuất đã hết hạn, tự gọi lại missed-session với cùng slotId và hiện khung giờ bù mới
                else Khung còn hợp lệ
                    Note over SVC,DB: BR-03 - Chỉ bước này làm lịch tuần thay đổi, đúng một lần, trong một transaction
                    SVC->>DB: UPDATE khung được chọn từ proposed sang scheduled, DELETE khung giờ bù còn lại
                    SVC->>DB: UPDATE schedule_proposals thành accepted
                    DB-->>SVC: Đã lưu
                    SVC-->>API: savedSlots (1 khung giờ bù)
                    API-->>FE: 200 OK { data }
                    FE-->>ND: Cập nhật lịch tuần - khung giờ bù hiển thị Đã xếp, khung bị lỡ giữ nhãn Bỏ lỡ
                end
            end
        end
    end
```

---

### Xác nhận liên module và lưu ý cho người review (Hưng)

1. `tasks` và các endpoint `/api/tasks` thuộc vùng TV2. TV3 cần từ `tasks`: `due_at`, `priority`, `difficulty`, `duration_minutes`, `is_done`, `title`.
2. Yêu cầu 3.19 chạy trong transaction của endpoint TV2: `DELETE /api/tasks/{taskId}` và `PATCH /api/tasks/{taskId}` (`isDone: true`) xóa khung `proposed` và khung `scheduled` chưa bắt đầu của việc, chỉ khung `studied` và `missed` nhận `task_id = NULL`; `PATCH` giảm `durationMinutes` thì xóa hoặc rút ngắn khung `scheduled` chưa bắt đầu từ khung muộn nhất. Ghi chú hiện tại ở vùng TV2 ghi "giữ nguyên khung học trên lịch" cho mọi khung nên cần thống nhất.
3. `GET /api/schedule/week` (TV2) trả `studySlots` dùng các giá trị `status` ở trên, không trả khung `proposed`, và thêm `needsReschedule`.

---

## TV4 – Họp nhóm, lời mời và nhắc việc

<!-- Vùng của TV4: chỉ sửa trong vùng này để tránh xung đột khi merge. -->

<!-- TV4:BEGIN -->

Trạng thái endpoint: xem bảng bên dưới · Người viết: Thư Q.A. · Người review: Kiên · Cập nhật: 19/11/2026

Phạm vi: US-23 đến US-28. Use case: U031 đến U036. Mọi endpoint theo quy ước chung ở đầu file (REST, JSON UTF-8, tiền tố `/api`, camelCase, id là UUID, thời gian ISO 8601 hậu tố Z và luôn có mili giây khi API trả về, dạng phản hồi `data`, `warnings`, `error`). Bảng và cột liên quan xem vùng TV4 trong `docs/data-dictionary.md` (`meeting_proposals`, `meeting_invitations`, `reminders`, cột `group_members.can_organize_meetings`).

### Quy định áp dụng cho TV4

| Mục | Quy định |
| --- | --- |
| Người tổ chức họp (U031, U032, U036) | Trưởng nhóm, hoặc Thành viên nhóm được Trưởng nhóm ủy quyền (`group_members.can_organize_meetings = true`). Kiểm tra động theo CSDL ở API, không chỉ ẩn nút ở giao diện. Quyền chỉ có hiệu lực trong nhóm đó và tự mất khi người đó rời nhóm |
| Quyền xem phản hồi (U034) | Trưởng nhóm hiện tại và người gửi lời mời (`organizer_user_id`) xem được trạng thái của mọi người (`viewScope = "all"`). Thành viên khác chỉ xem lời mời của chính mình (`viewScope = "self"`) |
| Riêng tư (BR-02) | Chỉ đọc `user_id`, `starts_at`, `ends_at` của `fixed_events` để tìm giờ họp. API chỉ trả `displayName` của thành viên, không trả email, tên sự kiện hay dữ liệu lịch. Điểm `score` là số tổng hợp theo nhóm. Nhắc việc chỉ trả cho chủ việc |
| Thời gian (BR-07) | Lưu và truyền UTC, hậu tố `Z`, có mili giây khi trả về. Khung tìm giờ họp xét `07:00–22:00` giờ Việt Nam (`Asia/Ho_Chi_Minh`). Giao diện tự đổi sang giờ Việt Nam |
| Tên buổi họp (BR-08) | Chuẩn hóa NFC, cắt khoảng trắng hai đầu, đếm theo code point, tối thiểu 1, tối đa 200. Quá dài thì `400 VALIDATION_ERROR`, không tự cắt |
| Một lời mời chưa chốt mỗi nhóm (US-24) | Gửi lời mời mới thì lời mời `pending` của đề xuất cũ trong nhóm chuyển `superseded`. Đề xuất đã "Đủ người" được giữ nguyên (U032 4b) |
| Nhắc việc (US-28, BR-04) | Hai mốc nhắc là 24 giờ và 1 giờ trước `dueAt`. Mốc đã qua tại lúc lưu thì bỏ, không gửi bù. Bộ hẹn giờ (`ReminderJob`) quét các mốc đã đến hạn, mặc định mỗi 60 giây (`REMINDER_POLL_SECONDS`). Nếu lượt quét chạy trễ, mốc vẫn được xử lý khi việc chưa quá hạn. Mỗi mốc được đánh dấu đã gửi một lần (U035) |
| Thông báo trong ứng dụng | Chuông thông báo đọc các nhắc hạn việc, lịch cố định và cuộc họp từ bảng `notifications` qua `GET /api/notifications`. Frontend gọi API theo chu kỳ. Thông tin lời mời và phản hồi họp vẫn lấy từ API cuộc họp |

### Thông báo trong ứng dụng và endpoint cung cấp dữ liệu

| Thông báo | Người nhận | Lấy ở |
| --- | --- | --- |
| Lời mời họp mới (U032 bước 5) | Thành viên được mời | `GET /api/users/me/meeting-invitations`, `status = "pending"` |
| "Lời mời đã được thay bằng giờ mới" (U032 4a) | Thành viên đã nhận lời mời cũ | `GET /api/users/me/meeting-invitations`, `status = "superseded"` |
| "<Tên> đã từ chối" (U033 3a, 3c) | Người gửi lời mời và Trưởng nhóm | `GET /api/groups/{groupId}/meeting-proposals`, mảng `declinedMembers` |
| Nhắc hạn việc, sự kiện cố định và cuộc họp trên chuông thông báo | Người dùng có liên quan | `GET /api/notifications` |
| Lịch sử mốc nhắc của việc cần làm (U035) | Chủ việc | `GET /api/users/me/reminders` với `isSent=true` |

### Danh sách endpoint TV4

| Phương thức và đường dẫn | Mô tả ngắn | Story | Quyền | Trạng thái |
| --- | --- | --- | --- | --- |
| `POST /api/groups/{groupId}/meeting-slots/search` | Tìm giờ họp chung | US-23 | Người tổ chức họp | Đã làm |
| `POST /api/groups/{groupId}/meeting-proposals` | Tạo đề xuất buổi họp và gửi lời mời | US-24 | Người tổ chức họp | Đã làm |
| `GET /api/groups/{groupId}/meeting-proposals` | Danh sách đề xuất buổi họp của nhóm kèm trạng thái chung | US-27 | Thành viên nhóm (phạm vi theo vai trò) | Đã làm |
| `GET /api/groups/{groupId}/meeting-proposals/{proposalId}` | Chi tiết đề xuất và trạng thái phản hồi từng thành viên | US-27 | Thành viên nhóm (phạm vi theo vai trò) | Đã làm |
| `POST /api/groups/{groupId}/meeting-proposals/{proposalId}/invitations/{invitationId}/respond` | Chấp nhận hoặc từ chối lời mời | US-25, US-26 | Người được mời | Đã làm |
| `GET /api/users/me/meeting-invitations` | Lời mời họp của tôi | US-25, US-26 | Đã đăng nhập | Đã làm |
| `PATCH /api/groups/{groupId}/members/{userId}/meeting-permission` | Bật hoặc tắt quyền tổ chức họp của một thành viên | US-23, US-24 (U036) | Trưởng nhóm | Đã làm |
| `GET /api/users/me/reminders` | Nhắc việc sắp đến hạn và đã gửi | US-28 | Đã đăng nhập | Đã làm |
| `GET /api/notifications` | Danh sách thông báo và số chưa đọc | US-28 | Đã đăng nhập | Đã làm |
| `PATCH /api/notifications/{id}/read` | Đánh dấu một thông báo đã đọc | US-28 | Chủ sở hữu thông báo | Đã làm |
| `PATCH /api/notifications/read-all` | Đánh dấu toàn bộ thông báo đã đọc | US-28 | Đã đăng nhập | Đã làm |

---

### `POST /api/groups/{groupId}/meeting-slots/search`

Module: TV4 · Story: US-23 · Người viết: Thư Q.A. · Trạng thái: Đã làm  
Mô tả: Tìm các khung giờ họp chung của nhóm dài đúng `durationMinutes` trong khoảng thời gian được chọn, dựa trên khoảng bận (`starts_at`, `ends_at`) từ sự kiện cố định của các thành viên; trả danh sách khung cả nhóm cùng rảnh (`allFreeSlots`) hoặc tối đa 10 khung có nhiều người rảnh nhất (`partialSlots`) kèm điểm thuận tiện `score` và thứ hạng `rank` (US-23, U031).  
Quyền: Người tổ chức họp của nhóm – gồm **Trưởng nhóm** hoặc **Thành viên nhóm được Trưởng nhóm ủy quyền** (kiểm tra động theo CSDL của nhóm, U036); không phải quyền tĩnh chỉ theo vai trò.

**Tham số đường dẫn**

| Tên | Kiểu | Bắt buộc | Mô tả |
| --- | --- | --- | --- |
| `groupId` | `uuid` | Có | Mã nhóm cần tìm giờ họp chung |

**Nội dung gửi lên (body)**

```json
{
  "from": "2026-11-08T17:00:00.000Z",
  "to": "2026-11-15T17:00:00.000Z",
  "durationMinutes": 60,
  "sortBy": "time"
}
```

| Trường | Kiểu | Bắt buộc | Mô tả |
| --- | --- | --- | --- |
| `from` | `string` (ISO 8601 UTC) | Có | Thời điểm bắt đầu khoảng tìm kiếm (nửa mở `[from, to)`) |
| `to` | `string` (ISO 8601 UTC) | Có | Thời điểm kết thúc khoảng tìm kiếm; khoảng `to - from` tối đa 31 ngày |
| `durationMinutes` | `integer` | Không | Thời lượng của mỗi khung giờ họp (phút); mặc định `60`, nằm trong `[30, 900]` và chia hết cho `30` (bước nhảy `30`) |
| `sortBy` | `string` | Không | Cách sắp xếp danh sách trả về: `"time"` (mặc định, đúng yêu cầu 4.1) hoặc `"score"` (xếp hạng theo độ thuận tiện) |

**Kết quả thành công (200 OK)**

```json
{
  "data": {
    "allFreeSlots": [
      {
        "startsAt": "2026-11-10T01:00:00.000Z",
        "endsAt": "2026-11-10T02:00:00.000Z",
        "availableCount": 5,
        "totalMembers": 5,
        "busyMembers": [],
        "score": 92,
        "rank": 1
      }
    ],
    "partialSlots": []
  }
}
```

Khi không có khung nào cả nhóm cùng rảnh (`allFreeSlots` rỗng), `partialSlots` trả tối đa 10 khung có nhiều thành viên rảnh nhất (bỏ qua khung có `availableCount = 0`). Mỗi phần tử có `busyMembers` chứa danh sách tên hiển thị (`displayName`) của thành viên bận tại khung đó – đây là tên hiển thị trong hồ sơ nhóm, **không phải** tên hay chi tiết sự kiện cá nhân (BR-02).

```json
{
  "data": {
    "allFreeSlots": [],
    "partialSlots": [
      {
        "startsAt": "2026-11-10T04:00:00.000Z",
        "endsAt": "2026-11-10T05:00:00.000Z",
        "availableCount": 4,
        "totalMembers": 5,
        "busyMembers": [
          { "displayName": "Nguyễn Văn B" }
        ],
        "score": 74.5,
        "rank": 1
      }
    ]
  },
  "warnings": [
    {
      "code": "MEMBER_NO_FIXED_EVENTS",
      "message": "Thành viên Trần Thị C chưa nhập sự kiện cố định nào trong tuần được chọn."
    }
  ]
}
```

| Trường trong mỗi khung | Kiểu | Mô tả |
| --- | --- | --- |
| `startsAt`, `endsAt` | `string` (ISO 8601 UTC) | Khung ứng viên dài đúng `durationMinutes`, nằm trên lưới 30 phút neo tại `07:00` giờ Việt Nam, luôn có mili giây |
| `availableCount` | `integer` | Số thành viên rảnh trọn khung |
| `totalMembers` | `integer` | Tổng số thành viên hiện tại của nhóm |
| `busyMembers` | `Array<{ displayName: string }>` | Tên hiển thị các thành viên bận trong khung (rỗng ở `allFreeSlots`) |
| `score` | `number` | Điểm thuận tiện từ `0` đến `100` (làm tròn 1 chữ số thập phân), tính từ `round(100 × (0,6 × H + 0,4 × B), 1)` với `H` là hệ số giờ hành chính và `B` là khoảng đệm cách đều các buổi bận (trần 60 phút). Là số tổng hợp trên nhóm, không kèm số liệu từng người (BR-02) |
| `rank` | `integer` | Thứ hạng thuận tiện từ `1` trở đi, luôn tính theo thứ tự `sortBy = "score"` trên tập khung trả về (không phụ thuộc `sortBy` đã chọn), để giao diện đánh dấu "Gợi ý" cho `rank` từ `1` đến `3` |

Thứ tự sắp xếp theo `sortBy`:
- `sortBy = "time"` (mặc định): `allFreeSlots` sắp theo `startsAt` tăng dần; `partialSlots` lấy tối đa 10 khung đầu sắp theo `availableCount` giảm dần, bằng nhau thì `startsAt` tăng dần.
- `sortBy = "score"`: `allFreeSlots` sắp theo `score` giảm dần, bằng nhau thì `startsAt` tăng dần; `partialSlots` lấy tối đa 10 khung đầu sắp theo `availableCount` giảm dần, rồi `score` giảm dần, rồi `startsAt` tăng dần.

**Cảnh báo có thể gặp**

| Mã cảnh báo (`warnings[].code`) | Điều kiện |
| --- | --- |
| `MEMBER_NO_FIXED_EVENTS` | Có thành viên chưa nhập sự kiện cố định nào trong khoảng `[from, to)`; sinh một cảnh báo cho từng người nêu `displayName`; thành viên đó được coi là rảnh hoàn toàn trong khoảng (yêu cầu 4.1, U031) |

**Lỗi có thể gặp**

| Mã HTTP | error.code | Điều kiện |
| --- | --- | --- |
| `400` | `VALIDATION_ERROR` | Nhóm có ít hơn 2 thành viên; `from >= to`; khoảng `to - from` vượt quá 31 ngày; toàn bộ khoảng `[from, to)` nằm trong quá khứ so với thời điểm hiện tại; `durationMinutes` nhỏ hơn 30, lớn hơn 900 hoặc không chia hết cho 30; `sortBy` không thuộc `["time", "score"]`; `from` hoặc `to` không phải chuỗi ISO 8601 hậu tố Z (BR-07) |
| `401` | `UNAUTHORIZED` | Chưa đăng nhập hoặc token không hợp lệ / hết hạn |
| `403` | `FORBIDDEN` | Người gọi không thuộc nhóm, hoặc là thành viên thường chưa được Trưởng nhóm ủy quyền tổ chức họp (U031, U036) |
| `404` | `NOT_FOUND` | Không tìm thấy nhóm với `groupId` đã truyền |
| `500` | `INTERNAL_ERROR` | Lỗi máy chủ |

Ghi chú:
- Khoảng tìm kiếm hiểu theo nửa mở `[from, to)` tính bằng UTC (BR-01, BR-07); chỉ xét trong khung hoạt động `07:00–22:00` giờ Việt Nam (`Asia/Ho_Chi_Minh`) mỗi ngày và loại bỏ các khung ứng viên có `startsAt < now` (yêu cầu 4.1).
- Khi nạp dữ liệu bận từ CSDL, Service truy vấn mở rộng lề 60 phút ở hai đầu (`[from - 60 phút, to + 60 phút)`) chỉ để tính khoảng đệm `B` cho chính xác ở mép tuần, không làm đổi giờ rảnh và không ảnh hưởng điều kiện sinh cảnh báo `MEMBER_NO_FIXED_EVENTS` (vẫn xét trong `[from, to)`).
- **Tuyệt đối không lộ tên, loại, địa điểm, ghi chú sự kiện cá nhân (BR-02):** Repository chỉ chọn ba cột `user_id`, `starts_at`, `ends_at` từ `fixed_events`; không đọc `title`, `kind`, `location`, `notes`, `source`. Không coi `tasks` hay `study_slots` là bận (yêu cầu 4.1, mục 1.7). Không ghi khoảng bận hay kết quả tìm kiếm vào nhật ký hệ thống.
- Phân quyền kiểm tra động: backend tra `group_members` xem `user_id` của token có vai trò `leader` hoặc có cờ `can_organize_meetings = true` không (U036); không chỉ kiểm tra ở giao diện.

---

### `POST /api/groups/{groupId}/meeting-proposals`

Module: TV4 · Story: US-24 · Người viết: Thư Q.A. · Trạng thái: Đã làm  
Mô tả: Người tổ chức họp tạo một đề xuất buổi họp cho nhóm (chốt một khung giờ từ kết quả tìm kiếm hoặc tự nhập) và gửi lời mời đến toàn bộ thành viên nhóm (U032).  
Quyền: Người tổ chức họp của nhóm (Trưởng nhóm hoặc Thành viên được ủy quyền, U036); kiểm tra động theo CSDL.

**Tham số đường dẫn**

| Tên | Kiểu | Bắt buộc | Mô tả |
| --- | --- | --- | --- |
| `groupId` | `uuid` | Có | Mã nhóm tổ chức buổi họp |

**Nội dung gửi lên (body)**

```json
{
  "title": "Họp đồ án tuần 4",
  "startsAt": "2026-11-10T01:00:00.000Z",
  "endsAt": "2026-11-10T02:00:00.000Z",
  "location": "Phòng họp B2",
  "notes": "Chuẩn bị slide demo"
}
```

| Trường | Kiểu | Bắt buộc | Mô tả |
| --- | --- | --- | --- |
| `title` | `string` | Có | Tên buổi họp; tối đa 200 code point, tối thiểu 1 ký tự sau chuẩn hóa NFC và cắt khoảng trắng hai đầu (BR-08) |
| `startsAt` | `string` (ISO 8601 UTC) | Có | Thời điểm bắt đầu buổi họp |
| `endsAt` | `string` (ISO 8601 UTC) | Có | Thời điểm kết thúc buổi họp; phải sau `startsAt` |
| `location` | `string` | Không | Địa điểm họp (tùy chọn) |
| `notes` | `string` | Không | Ghi chú thêm (tùy chọn) |

**Kết quả thành công (201 Created)**

```json
{
  "data": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "groupId": "661f9500-f30c-52e5-b827-557766551111",
    "organizerUserId": "772a0600-a41d-63f6-c938-668877662222",
    "title": "Họp đồ án tuần 4",
    "startsAt": "2026-11-10T01:00:00.000Z",
    "endsAt": "2026-11-10T02:00:00.000Z",
    "status": "open",
    "location": "Phòng họp B2",
    "notes": "Chuẩn bị slide demo",
    "invitationsSent": 4,
    "createdAt": "2026-11-09T10:00:00.000Z",
    "updatedAt": "2026-11-09T10:00:00.000Z"
  }
}
```

- `invitationsSent`: số lời mời vừa được tạo (bằng số thành viên nhóm trừ Người tổ chức họp; Người tổ chức họp không tự gửi mời cho chính mình).
- Hệ thống tạo một dòng `meeting_invitations` với `status = 'pending'` cho mỗi thành viên nhóm còn lại. Trước khi tạo lời mời mới, mọi lời mời `'pending'` thuộc các đề xuất `open` cũ trong cùng nhóm chuyển sang `'superseded'` (U032); lời mời `'accepted'` và `'declined'` giữ nguyên để lưu vết lịch sử. Buổi họp đã "Đủ người" không còn dòng `pending` nào nên tự được giữ nguyên (U032 4b).

**Lỗi có thể gặp**

| Mã HTTP | error.code | Điều kiện |
| --- | --- | --- |
| `400` | `VALIDATION_ERROR` | `title` rỗng, chỉ gồm khoảng trắng hoặc vượt 200 ký tự (BR-08); `endsAt <= startsAt`; `startsAt` đã qua so với thời điểm hiện tại ("Khung giờ đã qua", U032 3b); trường bắt buộc thiếu; `startsAt`/`endsAt` không phải ISO 8601 hậu tố Z (BR-07); nhóm có ít hơn 2 thành viên (không có ai để mời) |
| `401` | `UNAUTHORIZED` | Chưa đăng nhập hoặc token không hợp lệ / hết hạn |
| `403` | `FORBIDDEN` | Người gọi không thuộc nhóm hoặc chưa được ủy quyền tổ chức họp (U036) |
| `404` | `NOT_FOUND` | Không tìm thấy nhóm với `groupId` |
| `500` | `INTERNAL_ERROR` | Lỗi máy chủ |

Ghi chú:
- Toàn bộ phần xử lý trong Service chạy trong một transaction có khóa dòng `groups` (`SELECT id FROM groups WHERE id = $groupId FOR UPDATE`) để hai lần gửi đồng thời trong cùng một nhóm chạy lần lượt (bảo đảm mỗi nhóm chỉ giữ một lời mời chưa chốt) và đồng bộ với `GroupService.leaveGroup` (tránh lệch danh sách thành viên được mời).
- Cảnh báo "khung có người bận" (U032 3c) do giao diện xử lý dựa trên `availableCount` và `busyMembers` mà kết quả tìm giờ họp đã trả, người gửi xác nhận lại rồi mới gọi API. Server không bắt buộc khung gửi phải trùng một khung đã tìm ra và không kiểm tra lại số người bận.
- Người tổ chức họp được tính là `"Đã xác nhận"` thông qua cột `organizer_user_id` của bảng `meeting_proposals` khi đếm số người đã xác nhận trên tổng số thành viên (ví dụ `3/5` ở U032 bước 4, U034 bước 3), không tạo dòng `meeting_invitations` riêng.
- Khi thành viên rời nhóm sau khi đề xuất đã được tạo, lời mời của người đó không tính vào tổng lời mời đang mở (U033, U034, U036); truy vấn đọc lọc theo `group_members` và `mp.created_at >= gm.joined_at`.
- `invitationsSent` chỉ là số lượng. Danh sách đề xuất của nhóm lấy ở `GET /api/groups/{groupId}/meeting-proposals`; danh sách từng thành viên và trạng thái phản hồi (U034, US-27) lấy ở `GET /api/groups/{groupId}/meeting-proposals/{proposalId}`.

---

### `GET /api/groups/{groupId}/meeting-proposals`

Module: TV4 · Story: US-27 · Người viết: Thư Q.A. · Trạng thái: Đã làm  
Mô tả: Liệt kê các đề xuất buổi họp của nhóm, mới nhất trước, kèm trạng thái chung, để người gửi lời mời và Trưởng nhóm tìm `proposalId` mở màn hình xem phản hồi (U034) kể cả sau khi đã đóng màn hình gửi lời mời hoặc khi Trưởng nhóm không phải người gửi.  
Quyền: Thành viên hiện tại của nhóm, danh sách giới hạn theo vai trò (cùng quy tắc U034 2b với endpoint chi tiết):
- Trưởng nhóm hiện tại: mọi đề xuất của nhóm, `viewScope = "all"`.
- Người gửi lời mời (không phải Trưởng nhóm): đề xuất do mình gửi (`all`) và đề xuất mình được mời (`self`).
- Thành viên khác: chỉ đề xuất có lời mời của mình (`self`), `summary` là `null`.

**Tham số đường dẫn và query**

| Tên | Kiểu | Bắt buộc | Mô tả |
| --- | --- | --- | --- |
| `groupId` | `uuid` | Có | (đường dẫn) Mã nhóm |
| `limit` | `integer` | Không | (query) Số đề xuất tối đa trả về; mặc định `20`, tối đa `100` |

**Nội dung gửi lên (body):** Không có.

**Kết quả thành công (200 OK)**

```json
{
  "data": {
    "proposals": [
      {
        "id": "e1a2b3c4-5555-4666-8777-888899990003",
        "organizerUserId": "0b8f6f5e-2c1a-4c7e-9d4b-3a5f1e7c9a10",
        "organizerDisplayName": "Nguyễn Văn An",
        "title": "Họp đồ án tuần 4",
        "startsAt": "2026-11-10T01:00:00.000Z",
        "endsAt": "2026-11-10T03:00:00.000Z",
        "location": "https://meet.google.com/abc-defg-hij",
        "status": "open",
        "createdAt": "2026-11-09T10:00:00.000Z",
        "replacedByProposalId": null,
        "viewScope": "all",
        "summary": {
          "confirmedCount": 2,
          "pendingCount": 1,
          "declinedCount": 1,
          "supersededCount": 0,
          "totalCount": 4,
          "state": "insufficient"
        },
        "declinedMembers": [
          { "displayName": "Nguyễn Văn B", "respondedAt": "2026-11-09T12:10:00.000Z" }
        ]
      },
      {
        "id": "e1a2b3c4-5555-4666-8777-888899990001",
        "organizerUserId": "0b8f6f5e-2c1a-4c7e-9d4b-3a5f1e7c9a10",
        "organizerDisplayName": "Nguyễn Văn An",
        "title": "Họp đồ án tuần 3",
        "startsAt": "2026-11-03T02:00:00.000Z",
        "endsAt": "2026-11-03T04:00:00.000Z",
        "location": "Phòng họp B2",
        "status": "confirmed",
        "createdAt": "2026-11-01T04:00:00.000Z",
        "replacedByProposalId": null,
        "viewScope": "all",
        "summary": {
          "confirmedCount": 4,
          "pendingCount": 0,
          "declinedCount": 0,
          "supersededCount": 0,
          "totalCount": 4,
          "state": "full"
        },
        "declinedMembers": []
      }
    ]
  }
}
```

Mỗi phần tử có `summary` và `viewScope` cùng ý nghĩa như ở `GET /api/groups/{groupId}/meeting-proposals/{proposalId}` (kể cả bảng `state` và quy tắc `replacedByProposalId`), kèm `location` (địa điểm hoặc đường dẫn họp trực tuyến của buổi họp nhóm), nhưng không có `members`, `notes`; muốn xem chi tiết thì gọi endpoint chi tiết. `declinedMembers` là danh sách thành viên đang ở trạng thái `declined` (`displayName`, `respondedAt`), mới nhất trước, dùng để hiện thông báo "<Tên> đã từ chối" cho người gửi lời mời và Trưởng nhóm (U033 3a, 3c) mà không phải gọi endpoint chi tiết cho từng đề xuất; chỉ có tên hiển thị (BR-02). Phần tử `viewScope = "self"` có `summary: null` và `declinedMembers: null`. Nhóm chưa có đề xuất nào thì `proposals` là mảng rỗng, vẫn trả 200.

**Lỗi có thể gặp**

| Mã HTTP | error.code | Điều kiện |
| --- | --- | --- |
| `400` | `VALIDATION_ERROR` | `groupId` không đúng dạng UUID; `limit` không phải số nguyên hoặc ngoài khoảng `[1, 100]` |
| `401` | `UNAUTHORIZED` | Chưa đăng nhập hoặc token không hợp lệ / hết hạn |
| `403` | `FORBIDDEN` | Người gọi không thuộc nhóm hiện tại |
| `404` | `NOT_FOUND` | Không tìm thấy nhóm với `groupId` |
| `500` | `INTERNAL_ERROR` | Lỗi máy chủ |

Ghi chú:
- Sắp xếp `createdAt DESC, id DESC` để thứ tự tất định; `limit` áp dụng sau khi sắp xếp và sau khi lọc theo quyền. Phiên bản đầu chưa phân trang bằng con trỏ.
- Chỉ mục `idx_meeting_proposals_group_id_starts_at` đủ để lọc theo nhóm; số đề xuất mỗi nhóm nhỏ nên việc sắp theo `created_at` chưa cần chỉ mục mới.
- Đề xuất có `status = 'cancelled'` vẫn được liệt kê để lưu vết; giao diện chỉ cần ẩn hoặc làm mờ.
- Đề xuất mà thành viên thường không có lời mời (tạo trước khi vào nhóm, `mp.created_at < gm.joined_at`, hoặc người đã rời nhóm rồi vào lại) không xuất hiện trong danh sách của người đó (U033 2a). Trưởng nhóm không bị giới hạn này (U034 2a).
- BR-02, BR-07 như endpoint chi tiết; chỉ đọc, không gửi thông báo.

---

### `GET /api/groups/{groupId}/meeting-proposals/{proposalId}`

Module: TV4 · Story: US-27 · Người viết: Thư Q.A. · Trạng thái: Đã làm  
Mô tả: Xem chi tiết một đề xuất buổi họp (`proposalId` lấy từ `GET /api/groups/{groupId}/meeting-proposals`) kèm danh sách thành viên nhóm và trạng thái phản hồi của từng người (`pending`, `accepted`, `declined`, `superseded`), số người đã xác nhận trên tổng số và trạng thái chung của buổi họp (U034).  
Quyền: Thành viên hiện tại của nhóm, nhưng phạm vi dữ liệu theo vai trò (U034 2b):
- **Toàn bộ phản hồi** (`viewScope = "all"`): Trưởng nhóm hiện tại của nhóm, hoặc người gửi lời mời (`meeting_proposals.organizer_user_id`) khi người đó vẫn là thành viên nhóm. Quyền của người gửi không phụ thuộc việc cờ ủy quyền tổ chức họp (U036) còn bật hay không.
- **Chỉ phản hồi của chính mình** (`viewScope = "self"`): Thành viên nhóm khác có lời mời thuộc đề xuất này (U033 2a). Không thấy trạng thái, tên hay số lượng của người khác.

**Tham số đường dẫn**

| Tên | Kiểu | Bắt buộc | Mô tả |
| --- | --- | --- | --- |
| `groupId` | `uuid` | Có | Mã nhóm |
| `proposalId` | `uuid` | Có | Mã đề xuất buổi họp, lấy từ `data.id` của `POST /api/groups/{groupId}/meeting-proposals` |

**Tham số query:** Không có.

**Nội dung gửi lên (body):** Không có.

**Kết quả thành công (200 OK)**

```json
{
  "data": {
    "id": "e1a2b3c4-5555-4666-8777-888899990003",
    "groupId": "7d2c9a51-6b3e-4f08-8a1d-5e9c2b4f7a33",
    "organizerUserId": "0b8f6f5e-2c1a-4c7e-9d4b-3a5f1e7c9a10",
    "organizerDisplayName": "Nguyễn Văn An",
    "title": "Họp đồ án tuần 4",
    "startsAt": "2026-11-10T01:00:00.000Z",
    "endsAt": "2026-11-10T03:00:00.000Z",
    "status": "open",
    "location": "Phòng họp B2",
    "notes": "Chuẩn bị slide demo",
    "createdAt": "2026-11-09T10:00:00.000Z",
    "updatedAt": "2026-11-09T10:00:00.000Z",
    "replacedByProposalId": null,
    "viewScope": "all",
    "summary": {
      "confirmedCount": 2,
      "pendingCount": 1,
      "declinedCount": 1,
      "supersededCount": 0,
      "totalCount": 4,
      "state": "insufficient"
    },
    "members": [
      {
        "userId": "0b8f6f5e-2c1a-4c7e-9d4b-3a5f1e7c9a10",
        "displayName": "Nguyễn Văn An",
        "isOrganizer": true,
        "invitationId": null,
        "status": "accepted",
        "respondedAt": null
      },
      {
        "userId": "9e4a7c13-2d5b-4f86-a1c7-6b3d8e0f5a42",
        "displayName": "Nguyễn Văn B",
        "isOrganizer": false,
        "invitationId": "d5e6f7a8-1111-4222-8333-aaaabbbb0002",
        "status": "declined",
        "respondedAt": "2026-11-09T12:10:00.000Z"
      },
      {
        "userId": "3f6b9d20-8c1e-4a57-b2d9-7e0a4c6f1b85",
        "displayName": "Trần Thị C",
        "isOrganizer": false,
        "invitationId": "d5e6f7a8-1111-4222-8333-aaaabbbb0003",
        "status": "pending",
        "respondedAt": null
      },
      {
        "userId": "5c1e8d27-9a4b-4e3f-b6d1-2f7a0c8e4b19",
        "displayName": "Trần Thị Bình",
        "isOrganizer": false,
        "invitationId": "d5e6f7a8-1111-4222-8333-aaaabbbb0001",
        "status": "accepted",
        "respondedAt": "2026-11-09T11:30:00.000Z"
      }
    ]
  }
}
```

Khi người gọi chỉ có quyền `viewScope = "self"`, `summary` là `null` và `members` chỉ có đúng một phần tử là lời mời của chính người gọi (không có dòng của người tổ chức):

```json
{
  "data": {
    "id": "e1a2b3c4-5555-4666-8777-888899990003",
    "groupId": "7d2c9a51-6b3e-4f08-8a1d-5e9c2b4f7a33",
    "organizerUserId": "0b8f6f5e-2c1a-4c7e-9d4b-3a5f1e7c9a10",
    "organizerDisplayName": "Nguyễn Văn An",
    "title": "Họp đồ án tuần 4",
    "startsAt": "2026-11-10T01:00:00.000Z",
    "endsAt": "2026-11-10T03:00:00.000Z",
    "status": "open",
    "location": "Phòng họp B2",
    "notes": "Chuẩn bị slide demo",
    "createdAt": "2026-11-09T10:00:00.000Z",
    "updatedAt": "2026-11-09T10:00:00.000Z",
    "replacedByProposalId": null,
    "viewScope": "self",
    "summary": null,
    "members": [
      {
        "userId": "3f6b9d20-8c1e-4a57-b2d9-7e0a4c6f1b85",
        "displayName": "Trần Thị C",
        "isOrganizer": false,
        "invitationId": "d5e6f7a8-1111-4222-8333-aaaabbbb0003",
        "status": "pending",
        "respondedAt": null
      }
    ]
  }
}
```

| Trường | Kiểu | Mô tả |
| --- | --- | --- |
| `status` | `string` | Trạng thái đề xuất trong CSDL: `open`, `confirmed`, `cancelled` (`meeting_proposals.status`) |
| `viewScope` | `string` | `all` hoặc `self`, xem mục Quyền |
| `replacedByProposalId` | `uuid` \| `null` | Mã đề xuất mới nhất cùng nhóm được tạo sau đề xuất này khi đề xuất này bị thay (xem `state = superseded`); `null` nếu chưa bị thay |
| `summary.confirmedCount` | `integer` | Số người đã xác nhận, tính cả người tổ chức họp (U032 bước 4, U034 bước 3) |
| `summary.totalCount` | `integer` | Số người được mời tại lúc gửi, tính cả người tổ chức họp, đã loại người rời nhóm (U034 2a). Ví dụ trên là `2/4` |
| `summary.pendingCount`, `declinedCount`, `supersededCount` | `integer` | Số thành viên theo từng trạng thái; `confirmedCount + pendingCount + declinedCount + supersededCount = totalCount` |
| `summary.state` | `string` | Trạng thái chung của buổi họp, xem bảng dưới |
| `members[].isOrganizer` | `boolean` | `true` cho người gửi lời mời; người này luôn `accepted`, `invitationId` và `respondedAt` là `null` vì không có dòng `meeting_invitations` riêng |
| `members[].invitationId` | `uuid` \| `null` | Mã lời mời, dùng cho endpoint `respond` |
| `members[].status` | `string` | `pending` (Chờ phản hồi), `accepted` (Đã xác nhận), `declined` (Đã từ chối), `superseded` (Đã thay thế) |
| `members[].respondedAt` | `string` \| `null` | Thời điểm phản hồi lần cuối (UTC); `null` khi chưa phản hồi |

Giá trị `summary.state`, máy chủ tính tại thời điểm gọi (kiểm tra theo thứ tự từ trên xuống, dòng đầu đúng thì dừng):

| `state` | Nhãn giao diện (U034) | Điều kiện |
| --- | --- | --- |
| `full` | Đủ người | Mọi người được mời, kể cả người tổ chức, đều `accepted`. Đề xuất `full` được giữ nguyên dù nhóm gửi lời mời mới (U032 4b) |
| `superseded` | Đã thay thế | Chưa `full` và nhóm có đề xuất khác tạo sau đề xuất này (`replacedByProposalId` khác `null`, U032 4a, US-24 "mỗi nhóm chỉ giữ một lời mời chưa chốt") |
| `expired` | Đã hết hiệu lực | `startsAt` đã qua và chưa `full`. Gồm cả trường hợp đã có người từ chối mà không còn ai chờ, U034 4b chưa nêu riêng, nhóm chốt gộp vào đây |
| `insufficient` | Chưa đủ người | Có ít nhất một thành viên `declined`, `startsAt` chưa qua; giao diện hiện nút "Chọn giờ khác" cho người tổ chức họp (U034 4a) |
| `waiting` | Đang chờ phản hồi (x/y đã xác nhận) | Còn lại: chưa ai từ chối, `startsAt` chưa qua, còn người `pending`; `x` là `confirmedCount`, `y` là `totalCount` |

**Lỗi có thể gặp**

| Mã HTTP | error.code | Điều kiện |
| --- | --- | --- |
| `400` | `VALIDATION_ERROR` | `groupId` hoặc `proposalId` không đúng dạng UUID |
| `401` | `UNAUTHORIZED` | Chưa đăng nhập hoặc token không hợp lệ / hết hạn |
| `403` | `FORBIDDEN` | Người gọi không thuộc nhóm hiện tại; hoặc là thành viên thường nhưng không có lời mời thuộc đề xuất này (đã rời nhóm, vào nhóm sau khi lời mời được gửi, U033 2a) |
| `404` | `NOT_FOUND` | Không tìm thấy nhóm, hoặc không có đề xuất với `proposalId` trong nhóm này |
| `500` | `INTERNAL_ERROR` | Lỗi máy chủ |

Ghi chú:
- Thứ tự kiểm tra: nhóm (404), tư cách thành viên (403), đề xuất trong nhóm (404), rồi quyền xem (403), để người ngoài nhóm không dò được đề xuất nào tồn tại.
- BR-02: `members` chỉ trả `userId` và `displayName` (tên hiển thị trong hồ sơ nhóm), không trả email, không trả dữ liệu lịch hay tên sự kiện cá nhân. BR-07: thời gian trả theo UTC có mili giây, giao diện tự đổi sang giờ Việt Nam.
- Danh sách `members` lấy từ `meeting_invitations` JOIN `group_members` nên tự loại người đã rời nhóm; người rời nhóm rồi vào lại chỉ tính nếu `mp.created_at >= gm.joined_at`. Người tổ chức họp cũng bị loại khỏi `members` và khỏi `totalCount` khi đã rời nhóm (U034 2a); Trưởng nhóm mới vẫn xem được đủ phản hồi:
  `SELECT mi.id AS invitation_id, mi.user_id, u.display_name, mi.status, mi.responded_at FROM meeting_invitations mi JOIN meeting_proposals mp ON mp.id = mi.meeting_proposal_id JOIN group_members gm ON gm.group_id = mp.group_id AND gm.user_id = mi.user_id JOIN users u ON u.id = mi.user_id WHERE mp.id = $proposalId AND mp.group_id = $groupId AND mp.created_at >= gm.joined_at ORDER BY u.display_name ASC, mi.user_id ASC`.
  Dòng người tổ chức thêm từ `meeting_proposals.organizer_user_id` (JOIN `group_members` để kiểm tra còn trong nhóm) và luôn đứng đầu; các thành viên còn lại sắp theo `displayName ASC, userId ASC` để thứ tự tất định.
- `replacedByProposalId` lấy từ đề xuất mới nhất cùng nhóm có `created_at` lớn hơn, không cần cột hay migration mới: `SELECT np.id FROM meeting_proposals np WHERE np.group_id = $groupId AND np.created_at > $createdAt ORDER BY np.created_at DESC, np.id DESC LIMIT 1`. Cách tính này bắt được cả đề xuất cũ không còn lời mời `pending` nào (chỉ `pending` mới đổi sang `superseded` ở dòng lời mời nên không thể dựa vào dòng đó). Dòng lời mời `superseded` vẫn giữ để lưu vết và hiển thị "Lời mời đã được thay bằng giờ mới" cho thành viên (U032 4a).
- Endpoint chỉ đọc, dùng chung nguồn dữ liệu với thông báo từ chối của `respond` (U033 3a, 3c). Nút "Chọn giờ khác" quay lại `POST /api/groups/{groupId}/meeting-slots/search`, không có endpoint riêng.
- Thành viên thường vẫn xem lời mời của mình ở `GET /api/users/me/meeting-invitations`; endpoint này cho phép mở lại từ đề xuất cụ thể.

---

### `POST /api/groups/{groupId}/meeting-proposals/{proposalId}/invitations/{invitationId}/respond`

Module: TV4 · Story: US-25, US-26 · Người viết: Thư Q.A. · Trạng thái: Đã làm  
Mô tả: Thành viên nhóm phản hồi (chấp nhận hoặc từ chối) lời mời tham dự một buổi họp đã được đề xuất (U033).  
Quyền: Thành viên nhóm được mời (chủ sở hữu `invitationId`); chỉ người có `user_id` khớp với `meeting_invitations.user_id`, vẫn là thành viên hiện tại và đã vào nhóm trước khi đề xuất được tạo mới được phản hồi.

**Tham số đường dẫn**

| Tên | Kiểu | Bắt buộc | Mô tả |
| --- | --- | --- | --- |
| `groupId` | `uuid` | Có | Mã nhóm |
| `proposalId` | `uuid` | Có | Mã đề xuất buổi họp |
| `invitationId` | `uuid` | Có | Mã lời mời của thành viên |

**Nội dung gửi lên (body)**

```json
{
  "response": "accepted"
}
```

| Trường | Kiểu | Bắt buộc | Mô tả |
| --- | --- | --- | --- |
| `response` | `string` | Có | Phản hồi của thành viên: `"accepted"` hoặc `"declined"` |

**Kết quả thành công (200 OK)**

```json
{
  "data": {
    "invitationId": "883b1700-b52e-74g7-d049-779988773333",
    "proposalId": "550e8400-e29b-41d4-a716-446655440000",
    "status": "accepted",
    "respondedAt": "2026-11-09T11:30:00.000Z"
  }
}
```

**Lỗi có thể gặp**

| Mã HTTP | error.code | Điều kiện |
| --- | --- | --- |
| `400` | `VALIDATION_ERROR` | `response` không phải `"accepted"` hoặc `"declined"` |
| `401` | `UNAUTHORIZED` | Chưa đăng nhập hoặc token không hợp lệ / hết hạn |
| `403` | `FORBIDDEN` | Người gọi không phải chủ sở hữu lời mời (`invitationId`), không còn là thành viên nhóm, hoặc vào nhóm sau khi đề xuất được tạo (`mp.created_at < gm.joined_at`, U033 2a) |
| `404` | `NOT_FOUND` | Không tìm thấy `groupId`, `proposalId` hoặc `invitationId` khớp trên đường dẫn |
| `409` | `CONFLICT` | Lời mời hết hiệu lực ("Lời mời đã hết hiệu lực", U033 2b): lời mời đã ở trạng thái `'superseded'`, hoặc đề xuất không còn ở trạng thái `'open'`, hoặc giờ bắt đầu buổi họp (`startsAt`) đã qua, hoặc đề xuất đã bị đề xuất mới hơn của nhóm thay thế (`replacedByProposalId` khác `null`) mà chưa đạt trạng thái "Đủ người" (`full`) – kể cả khi lời mời hiện tại đang là `'accepted'` hoặc `'declined'` |
| `500` | `INTERNAL_ERROR` | Lỗi máy chủ |

Ghi chú:
- Thành viên có thể đổi phản hồi nhiều lần (từ `'accepted'` sang `'declined'` hoặc ngược lại) miễn lời mời còn hiệu lực: đề xuất còn `'open'`, `startsAt` chưa qua và đề xuất chưa bị đề xuất mới hơn thay thế (U033 3b, 3c); mỗi lần phản hồi cập nhật `responded_at`.
- Khi ghi nhận phản hồi, Service mở transaction ngắn, khóa dòng lời mời (`SELECT ... FOR UPDATE`) và kiểm tra lại trạng thái trước khi `UPDATE`, để xếp hàng với bước chuyển `'superseded'` khi nhóm tạo đề xuất mới (tránh ghi đè lời mời vừa bị thay).
- Khi thành viên phản hồi `"declined"`, thông báo từ chối cho Người tổ chức họp và Trưởng nhóm (U033 3a, 3c) được lấy trực tiếp từ các dòng `meeting_invitations` có `status = 'declined'` kèm tên hiển thị của thành viên, dùng chung nguồn dữ liệu với màn hình xem phản hồi (U034).

---

### `GET /api/users/me/meeting-invitations`

Module: TV4 · Story: US-25, US-26 · Người viết: Thư Q.A. · Trạng thái: Đã làm  
Mô tả: Lấy các lời mời họp của người dùng đang đăng nhập: đang chờ phản hồi (`pending`), đã bị thay bằng đề xuất mới (`superseded`), và lời mời đã phản hồi (`accepted`, `declined`) của đề xuất còn `open` mà giờ bắt đầu chưa qua, để thành viên mở lời mời, phản hồi hoặc đổi phản hồi (U033 3b, 3c, U032 4a).  
Quyền: Người dùng đang đăng nhập (chỉ trả lời mời của chính `user_id` trong token; chỉ trả lời mời thuộc các nhóm mà người dùng hiện đang là thành viên hoạt động).

**Tham số query:** Không có.

**Nội dung gửi lên (body):** Không có.

**Kết quả thành công (200 OK)**

```json
{
  "data": {
    "invitations": [
      {
        "invitationId": "883b1700-b52e-74g7-d049-779988773333",
        "proposalId": "550e8400-e29b-41d4-a716-446655440000",
        "groupId": "661f9500-f30c-52e5-b827-557766551111",
        "groupName": "Đồ án NMCNPM nhóm 04",
        "organizerDisplayName": "Nguyễn Văn An",
        "title": "Họp đồ án tuần 4",
        "startsAt": "2026-11-10T01:00:00.000Z",
        "endsAt": "2026-11-10T02:00:00.000Z",
        "location": "https://meet.google.com/abc-defg-hij",
        "status": "pending",
        "respondedAt": null
      }
    ]
  }
}
```

`status` nhận `pending`, `accepted`, `declined` hoặc `superseded`. `respondedAt` là thời điểm phản hồi lần cuối (UTC), `null` khi chưa phản hồi. Lời mời `accepted` hoặc `declined` chỉ còn trong danh sách khi đề xuất còn `open` và `startsAt` chưa qua, để thành viên đổi ý (US-25, US-26). Lời mời `superseded` giao diện hiển thị "Lời mời đã được thay bằng giờ mới" (U032 4a).

**Lỗi có thể gặp**

| Mã HTTP | error.code | Điều kiện |
| --- | --- | --- |
| `401` | `UNAUTHORIZED` | Chưa đăng nhập hoặc token không hợp lệ / hết hạn |
| `500` | `INTERNAL_ERROR` | Lỗi máy chủ |

Ghi chú:
- BR-02: chỉ trả tên nhóm, tiêu đề, thời gian buổi họp, địa điểm/link họp của nhóm và tên người gửi, không có dữ liệu lịch hay tên sự kiện cá nhân.
- Sắp xếp theo `startsAt ASC, invitationId ASC`. Không phân trang vì mỗi người chỉ có vài lời mời còn hiệu lực.
- Quy tắc lọc bảo đảm toàn vẹn khi thành viên rời nhóm (U033 2a, mục 1.5, 4.3): Khóa ngoại `user_id` dùng `ON DELETE RESTRICT` để ngăn xóa người dùng khi còn dữ liệu tham chiếu, ứng dụng giữ lại các dòng `meeting_invitations` để lưu lịch sử kiểm toán. Bảng `meeting_invitations` không có cột `group_id`, do đó câu truy vấn cần JOIN với `meeting_proposals` và chỉ lấy các lời mời thuộc những nhóm mà người dùng HIỆN ĐANG LÀ THÀNH VIÊN HOẠT ĐỘNG:
  `SELECT mi.id AS invitation_id, mi.meeting_proposal_id AS proposal_id, mp.group_id, g.name AS group_name, u.display_name AS organizer_display_name, mp.title, mp.starts_at, mp.ends_at, mp.location, mi.status, mi.responded_at FROM meeting_invitations mi JOIN meeting_proposals mp ON mi.meeting_proposal_id = mp.id JOIN groups g ON mp.group_id = g.id JOIN users u ON mp.organizer_user_id = u.id JOIN group_members gm ON gm.group_id = mp.group_id AND gm.user_id = mi.user_id WHERE mi.user_id = $currentUserId AND (mi.status IN ('pending', 'superseded') OR (mi.status IN ('accepted', 'declined') AND mp.status = 'open' AND mp.starts_at > now())) AND mp.created_at >= gm.joined_at ORDER BY mp.starts_at ASC, mi.id ASC`.
  Điều kiện `mp.created_at >= gm.joined_at` đảm bảo nếu thành viên rời nhóm rồi sau đó tham gia lại (qua link mời mới), người này sẽ không thấy lại các lời mời từ đợt tham gia trước.

---

### `GET /api/users/me/reminders`

Module: TV4 · Story: US-28 · Người viết: Thư Q.A. · Trạng thái: Đã làm  
Mô tả: Lấy danh sách nhắc việc sắp đến hạn của người dùng đang đăng nhập, sắp theo thời điểm nhắc gần nhất trước, tức `remindAt ASC, id ASC` (U035).  
Quyền: Người dùng đang đăng nhập (chỉ trả nhắc việc của chính `user_id` trong token; không trả của người khác).

**Tham số query**

| Tên | Kiểu | Bắt buộc | Mô tả |
| --- | --- | --- | --- |
| `from` | `string` (ISO 8601 UTC) | Không | Lọc nhắc việc có `remind_at >= from`; mặc định là thời điểm hiện tại (`now()`), hoặc `now()` trừ 7 ngày khi `isSent=true` |
| `to` | `string` (ISO 8601 UTC) | Không | Lọc nhắc việc có `remind_at < to`; mặc định là 7 ngày sau `from` |
| `isSent` | `boolean` | Không | `false`: nhắc việc chờ gửi (sắp đến); `true`: nhắc việc đã gửi, tức thông báo hiển thị cho người dùng (U035 bước 3, 5). Bỏ trống để lấy cả hai |
| `limit` | `integer` | Không | Số nhắc việc tối đa trả về; mặc định `20`, tối đa `100` |

**Nội dung gửi lên (body):** không có.

**Kết quả thành công (200 OK)**

```json
{
  "data": {
    "reminders": [
      {
        "id": "994c2800-c63f-85h8-e150-880099884444",
        "taskId": "aa5d3900-d74a-96i9-f261-991100995555",
        "taskTitle": "Ôn tập Giải tích chương 3",
        "taskDueAt": "2026-11-12T10:00:00.000Z",
        "remindAt": "2026-11-11T10:00:00.000Z",
        "isSent": false,
        "leadMinutes": 1440
      }
    ]
  }
}
```

| Trường trong `reminders[]` | Kiểu | Mô tả |
| --- | --- | --- |
| `id` | `uuid` | Mã nhắc việc |
| `taskId` | `uuid` | Mã việc cần làm |
| `taskTitle` | `string` | Tên việc cần làm (lấy từ `tasks.title`); dữ liệu cá nhân, chỉ trả cho chủ sở hữu (BR-02) |
| `taskDueAt` | `string` (ISO 8601 UTC) | Hạn hoàn thành của việc |
| `remindAt` | `string` (ISO 8601 UTC) | Thời điểm gửi thông báo nhắc |
| `isSent` | `boolean` | Đã gửi thông báo chưa |
| `leadMinutes` | `integer` | Số phút trước hạn của mốc nhắc, tính từ `taskDueAt - remindAt`: `1440` (24 giờ) hoặc `60` (1 giờ). Trường tính toán, không lưu cột |

**Lỗi có thể gặp**

| Mã HTTP | error.code | Điều kiện |
| --- | --- | --- |
| `400` | `VALIDATION_ERROR` | `from` hoặc `to` không phải ISO 8601 hậu tố Z; `from >= to`; `limit` ngoài khoảng `[1, 100]`; `isSent` không phải boolean (BR-07) |
| `401` | `UNAUTHORIZED` | Chưa đăng nhập hoặc token không hợp lệ / hết hạn |
| `500` | `INTERNAL_ERROR` | Lỗi máy chủ |

Ghi chú:
- Chỉ trả nhắc việc của việc chưa hoàn thành (`tasks.is_done = false`, U035 2a, US-14); việc được bỏ đánh dấu hoàn thành thì nhắc việc của mốc chưa qua được khôi phục (U035 2b). Mốc nhắc do `ReminderService.syncForTask` (TV4) tạo, hủy và tính lại bên trong transaction của `POST`, `PATCH`, `DELETE /api/tasks` (TV2).
- Client có thể lọc mốc chưa gửi bằng `isSent=false` hoặc mốc đã gửi bằng `isSent=true` (mặc định 7 ngày gần nhất, hoặc đặt `from`, `to`). Chuông thông báo của frontend dùng `GET /api/notifications`.
- Nhắc việc chỉ trả cho chính người dùng đang đăng nhập; không có endpoint trả nhắc việc của người khác (BR-02).
- Danh sách `reminders` luôn sắp theo `remindAt ASC, id ASC`: hai nhắc việc cùng `remindAt` (ví dụ hai việc cùng hạn, cùng nhắc trước 1 giờ) thì sắp theo khóa chính `id` tăng dần, nên thứ tự luôn xác định. `limit` áp dụng sau khi sắp xếp theo đúng thứ tự này, vì vậy kết quả cắt ở `limit` cũng xác định.
- Nhắc việc gắn với việc đã xóa sẽ bị xóa CASCADE từ `tasks` → không bao giờ trả `taskId` của việc đã xóa (mục 1.5, U035); `taskId` luôn hợp lệ, không có trường hợp `null` ở endpoint này (khác với `study_slots.task_id` có thể `null` theo quy ước từ `#57`).
- Bộ hẹn giờ hệ thống (`ReminderJob`, tác nhân `Timer` trong sơ đồ tuần tự) quét định kỳ mỗi 60 giây (biến `REMINDER_POLL_SECONDS`, mặc định `60`) bằng `ReminderService.dispatchDue(now)` theo lô tối đa 500 dòng (`WHERE r.is_sent = false AND r.remind_at <= $now AND t.is_done = false AND t.due_at > $now ... LIMIT 500 FOR UPDATE OF r SKIP LOCKED`) rồi đặt `is_sent = true` trong cùng transaction. Điều kiện `t.due_at > $now` giúp mốc đến muộn do máy chủ tạm dừng vẫn được gửi nếu việc chưa quá hạn, còn việc đã quá hạn thì bỏ qua. Endpoint này chỉ đọc danh sách, không kích hoạt gửi thông báo.

---

### `GET /api/notifications`

Module: TV4 · Story: US-28 (Issue #206) · Người viết: Hưng · Trạng thái: Đã làm  
Mô tả: Lấy danh sách thông báo nhắc việc sắp đến hạn (công việc, sự kiện cố định, cuộc họp nhóm) của người dùng đang đăng nhập kèm tổng số thông báo chưa đọc, sắp xếp mới nhất lên trước (`createdAt DESC, id DESC`).  
Quyền: Người dùng đang đăng nhập (chỉ trả thông báo của chính `user_id` trong token, tuân thủ BR-02).

**Tham số query**

| Tên | Kiểu | Bắt buộc | Mô tả |
| --- | --- | --- | --- |
| `isRead` | `boolean` | Không | `false`: chỉ lấy thông báo chưa đọc; `true`: chỉ lấy thông báo đã đọc; bỏ trống để lấy tất cả |
| `limit` | `integer` | Không | Số thông báo tối đa trả về; mặc định `20`, tối đa `100` |

**Nội dung gửi lên (body):** không có.

**Kết quả thành công (200 OK)**

```json
{
  "data": {
    "notifications": [
      {
        "id": "a1b2c3d4-1111-4222-8333-444455556666",
        "title": "Nhắc việc (1 giờ): Nộp báo cáo M3",
        "message": "Việc \"Nộp báo cáo M3\" sắp đến hạn lúc 20:00 05/12/2026 (còn dưới 1 giờ).",
        "type": "task_due",
        "sourceType": "task",
        "sourceId": "55555555-6666-4777-8888-999999999999",
        "reminderOffsetMinutes": 60,
        "targetAt": "2026-12-05T13:00:00.000Z",
        "isRead": false,
        "createdAt": "2026-12-05T12:00:00.000Z"
      }
    ],
    "unreadCount": 1
  }
}
```

**Lỗi có thể gặp**

| Mã HTTP | error.code | Điều kiện |
| --- | --- | --- |
| `400` | `VALIDATION_ERROR` | `isRead` không phải `true`/`false`; `limit` không phải số nguyên trong `[1, 100]` |
| `401` | `UNAUTHORIZED` | Chưa đăng nhập hoặc token không hợp lệ / hết hạn |
| `500` | `INTERNAL_ERROR` | Lỗi máy chủ |

---

### `PATCH /api/notifications/{id}/read`

Module: TV4 · Story: US-28 (Issue #206) · Người viết: Hưng · Trạng thái: Đã làm  
Mô tả: Đánh dấu một thông báo thuộc người dùng đang đăng nhập là đã đọc (`isRead = true`).  
Quyền: Chủ sở hữu thông báo.

**Tham số đường dẫn**

| Tên | Kiểu | Bắt buộc | Mô tả |
| --- | --- | --- | --- |
| `id` | `uuid` | Có | Mã thông báo cần đánh dấu đã đọc |

**Nội dung gửi lên (body):** không có.

**Kết quả thành công (200 OK)**

```json
{
  "data": {
    "id": "a1b2c3d4-1111-4222-8333-444455556666",
    "title": "Nhắc việc (1 giờ): Nộp báo cáo M3",
    "message": "Việc \"Nộp báo cáo M3\" sắp đến hạn lúc 20:00 05/12/2026 (còn dưới 1 giờ).",
    "type": "task_due",
    "sourceType": "task",
    "sourceId": "55555555-6666-4777-8888-999999999999",
    "reminderOffsetMinutes": 60,
    "targetAt": "2026-12-05T13:00:00.000Z",
    "isRead": true,
    "createdAt": "2026-12-05T12:00:00.000Z"
  }
}
```

**Lỗi có thể gặp**

| Mã HTTP | error.code | Điều kiện |
| --- | --- | --- |
| `400` | `VALIDATION_ERROR` | `id` không đúng định dạng UUID |
| `401` | `UNAUTHORIZED` | Chưa đăng nhập hoặc token không hợp lệ / hết hạn |
| `404` | `NOT_FOUND` | Thông báo không tồn tại hoặc thuộc về người dùng khác |
| `500` | `INTERNAL_ERROR` | Lỗi máy chủ |

---

### `PATCH /api/notifications/read-all`

Module: TV4 · Story: US-28 (Issue #206) · Người viết: Hưng · Trạng thái: Đã làm  
Mô tả: Đánh dấu toàn bộ thông báo chưa đọc của người dùng đang đăng nhập thành đã đọc.  
Quyền: Người dùng đang đăng nhập.

**Nội dung gửi lên (body):** không có.

**Kết quả thành công (200 OK)**

```json
{
  "data": {
    "updatedCount": 3,
    "unreadCount": 0
  }
}
```

**Lỗi có thể gặp**

| Mã HTTP | error.code | Điều kiện |
| --- | --- | --- |
| `401` | `UNAUTHORIZED` | Chưa đăng nhập hoặc token không hợp lệ / hết hạn |
| `500` | `INTERNAL_ERROR` | Lỗi máy chủ |

---

### `PATCH /api/groups/{groupId}/members/{userId}/meeting-permission`

Module: TV4 · Story: US-23, US-24 (U036) · Người viết: Thư Q.A. · Trạng thái: Đã làm  
Mô tả: Trưởng nhóm bật hoặc tắt quyền tổ chức họp (tìm giờ họp chung và gửi lời mời) của một Thành viên nhóm. Ghi vào cột `group_members.can_organize_meetings`.  
Quyền: Trưởng nhóm hiện tại của nhóm. Thành viên được ủy quyền không ủy quyền lại cho người khác.

**Tham số đường dẫn**

| Tên | Kiểu | Bắt buộc | Mô tả |
| --- | --- | --- | --- |
| `groupId` | `uuid` | Có | Mã nhóm |
| `userId` | `uuid` | Có | Thành viên được bật hoặc tắt quyền (`members[].userId` của `GET /api/groups/{groupId}`) |

**Nội dung gửi lên (body)**

```json
{ "canOrganizeMeetings": true }
```

| Trường | Kiểu | Bắt buộc | Mô tả |
| --- | --- | --- | --- |
| `canOrganizeMeetings` | `boolean` | Có | `true` để ủy quyền, `false` để thu hồi |

**Kết quả thành công (200 OK)**

```json
{
  "data": {
    "groupId": "7d2c9a51-6b3e-4f08-8a1d-5e9c2b4f7a33",
    "userId": "5c1e8d27-9a4b-4e3f-b6d1-2f7a0c8e4b19",
    "displayName": "Trần Thị Bình",
    "canOrganizeMeetings": true
  }
}
```

**Lỗi có thể gặp**

| Mã HTTP | error.code | Điều kiện |
| --- | --- | --- |
| `400` | `VALIDATION_ERROR` | `groupId` hoặc `userId` không đúng dạng UUID; thiếu `canOrganizeMeetings` hoặc không phải boolean; `userId` là Trưởng nhóm (Trưởng nhóm mặc nhiên có quyền, cờ luôn `false`) |
| `401` | `UNAUTHORIZED` | Chưa đăng nhập hoặc token không hợp lệ / hết hạn |
| `403` | `FORBIDDEN` | Người gọi không thuộc nhóm hoặc không phải Trưởng nhóm của nhóm này, kể cả thành viên đang được ủy quyền (U036 4a) |
| `404` | `NOT_FOUND` | Không tìm thấy nhóm; hoặc `userId` không còn là thành viên của nhóm ("Thành viên không còn trong nhóm", U036 4b) |
| `500` | `INTERNAL_ERROR` | Lỗi máy chủ |

Ghi chú:
- Gọi lặp với cùng giá trị vẫn trả `200`, không đổi gì (lũy đẳng). Thứ tự kiểm tra: nhóm (404), người gọi là Trưởng nhóm (403), `userId` còn trong nhóm (404), `userId` không phải Trưởng nhóm (400).
- Câu lệnh ghi: `UPDATE group_members SET can_organize_meetings = $value WHERE group_id = $groupId AND user_id = $userId AND role = 'member'`; không có dòng nào bị ảnh hưởng (người đó vừa rời nhóm) thì trả `404`.
- Có hiệu lực ngay ở `POST .../meeting-slots/search` và `POST .../meeting-proposals` vì hai endpoint kiểm tra quyền động. Thu hồi quyền không hủy lời mời người đó đã gửi (U036 3a); người đó vẫn xem được phản hồi của đề xuất mình gửi (U034).
- Danh sách thành viên kèm trạng thái ủy quyền lấy từ `GET /api/groups/{groupId}` (TV1, trường `canOrganizeMeetings`), nên không có endpoint đọc riêng. Chuyển Trưởng nhóm đặt lại cờ của người nhận về `false`; rời nhóm xóa dòng nên quyền tự mất (TV1).

---

### Sơ đồ tuần tự TV4

#### 1. Tìm giờ họp chung (U031, U036)

Sơ đồ mô tả quy trình Người tổ chức họp (Trưởng nhóm hoặc Thành viên nhóm được Trưởng nhóm ủy quyền, U036) tìm khung giờ rảnh chung của nhóm: kiểm tra định dạng ở API (kèm giới hạn khoảng tìm kiếm tối đa 31 ngày và tham số `sortBy`), kiểm tra quyền theo CSDL nhóm ở Service, chỉ đọc `user_id`, `starts_at` và `ends_at` của `fixed_events` kèm lề 60 phút hai đầu theo `BR-02` (không đọc `title`, `kind`, `location`, `notes`, `source`, `tasks`, `study_slots`), dựng khung tìm kiếm `07:00–22:00` giờ Việt Nam (`BR-01`, `BR-07`), gọi các hàm thuần của thư viện khoảng thời gian (`toInterval`, `mergeIntervals`, `subtractIntervals`, `intersectIntervalLists`, `filterByMinDuration`, `countCoveringLists`, `toSlot`) trên kiểu `TimeInterval`, chấm điểm giờ hành chính và khoảng đệm để gán `score` và `rank`, trả `allFreeSlots` hoặc tối đa 10 `partialSlots` kèm cảnh báo `MEMBER_NO_FIXED_EVENTS` nếu có.

```mermaid
%%{init: {'theme': 'neutral'}}%%
sequenceDiagram
    autonumber
    actor NTH as Người tổ chức họp
    participant FE as Frontend
    participant API as API
    participant SVC as Service
    participant DB as CSDL

    NTH->>FE: Chọn tuần, thời lượng (mặc định 60 phút) và bấm Tìm giờ họp
    FE->>API: POST /api/groups/{groupId}/meeting-slots/search (from, to, durationMinutes, sortBy)
    API->>API: Xác thực JWT và kiểm tra định dạng dữ liệu đầu vào
    alt Chưa đăng nhập hoặc token hết hạn
        API-->>FE: 401 UNAUTHORIZED
        FE-->>NTH: Yêu cầu đăng nhập lại
    else Sai định dạng ISO 8601 hậu tố Z, from không trước to, khoảng quá 31 ngày, durationMinutes ngoài 30 đến 900 hoặc không chia hết cho 30, sortBy không hợp lệ, hoặc cả khoảng đã qua
        Note over API: BR-07 - Thời gian ISO 8601 UTC hậu tố Z
        API-->>FE: 400 VALIDATION_ERROR
        FE-->>NTH: Hiển thị lỗi, yêu cầu chọn lại tuần hoặc thời lượng
    else Dữ liệu đầu vào hợp lệ
        API->>SVC: Yêu cầu tìm giờ họp chung (userId, groupId, from, to, durationMinutes, sortBy)
        SVC->>DB: Truy vấn nhóm, group_members (role, can_organize_meetings) của userId và danh sách thành viên
        DB-->>SVC: Thông tin nhóm, vai trò và cờ ủy quyền của userId, danh sách thành viên
        alt Không tìm thấy nhóm
            SVC-->>API: Lỗi không tìm thấy (NOT_FOUND)
            API-->>FE: 404 NOT_FOUND
            FE-->>NTH: Hiển thị thông báo không tìm thấy nhóm
        else Không thuộc nhóm hoặc không phải Người tổ chức họp
            Note over SVC,DB: U036 - Quyền kiểm tra động theo CSDL nhóm - Trưởng nhóm hoặc thành viên được ủy quyền
            SVC-->>API: Lỗi không đủ quyền (FORBIDDEN)
            API-->>FE: 403 FORBIDDEN
            FE-->>NTH: Hiển thị thông báo không có quyền tìm giờ họp
        else Nhóm có ít hơn 2 thành viên
            SVC-->>API: Lỗi dữ liệu nghiệp vụ (VALIDATION_ERROR)
            API-->>FE: 400 VALIDATION_ERROR
            FE-->>NTH: Hiển thị thông báo nhóm cần tối thiểu 2 thành viên
        else Đủ điều kiện tìm giờ họp
            Note over SVC,DB: BR-02 - Chỉ đọc user_id, starts_at, ends_at của fixed_events, không đọc title, kind, location, notes, source, tasks, study_slots
            SVC->>DB: Lấy user_id, starts_at, ends_at của fixed_events thuộc các thành viên, giao với khoảng from trừ 60 phút đến to cộng 60 phút
            DB-->>SVC: Danh sách khoảng bận (UTC) của từng thành viên
            Note over SVC: BR-01, BR-07 - Khoảng nửa mở [starts_at, ends_at), chỉ xét khung 07:00-22:00 giờ VN, bỏ mốc đã qua
            SVC->>SVC: Dựng khung tìm kiếm 07:00-22:00 giờ VN mỗi ngày trong khoảng from đến to (Service truyền now vào Finder, thư viện không đổi múi giờ và không đọc giờ hiện tại)
            SVC->>SVC: Gọi thư viện khoảng thời gian (hàm thuần, kiểu TimeInterval) - toInterval đổi from, to và khoảng bận sang TimeInterval, mergeIntervals chuẩn hóa lịch bận từng thành viên, subtractIntervals lấy khung tìm kiếm trừ lịch bận ra giờ rảnh từng người, intersectIntervalLists giao giờ rảnh của cả nhóm, filterByMinDuration giữ khoảng dài tối thiểu durationMinutes
            opt Không có khung nào cả nhóm cùng rảnh
                SVC->>SVC: countCoveringLists đếm số thành viên rảnh của từng khung ứng viên (dài durationMinutes, lưới 30 phút neo 07:00), bỏ khung 0 người rảnh, chọn tối đa 10 partialSlots nhiều người rảnh nhất kèm busyMembers chỉ gồm displayName
            end
            SVC->>SVC: toSlot đổi kết quả sang TimeSlot (startsAt, endsAt có mili giây), lập allFreeSlots hoặc partialSlots và warnings MEMBER_NO_FIXED_EVENTS nếu có thành viên chưa nhập sự kiện cố định trong from đến to
            SVC->>SVC: Chấm điểm giờ hành chính và khoảng đệm, sắp xếp theo sortBy, gán score và rank (mục 5.2.5)
            SVC-->>API: Danh sách khung giờ đề xuất kèm warnings nếu có
            API-->>FE: 200 OK { data, warnings } - chỉ có khoảng thời gian, trạng thái bận hoặc rảnh và điểm tổng hợp, không có tên sự kiện
            FE-->>NTH: Hiển thị khung giờ gợi ý theo giờ Việt Nam và cảnh báo nếu có
        end
    end
```

#### 2. Gửi lời mời họp và phản hồi xác nhận (U032, U033, U036)

Sơ đồ gồm hai giai đoạn: (1) Người tổ chức họp chốt khung giờ và gửi lời mời, trong một transaction có khóa dòng `groups` (`FOR UPDATE`), hệ thống chuyển lời mời `pending` của đề xuất `open` cũ cùng nhóm thành `superseded` rồi tạo `meeting_proposals` và `meeting_invitations` cho các thành viên còn lại, trong đó Người tổ chức họp được tính là `Đã xác nhận` qua `organizer_user_id` (`U032`, `U034`); (2) Thành viên nhóm mở ứng dụng xem danh sách lời mời (`pending`, `superseded` và lời mời đã phản hồi còn đổi được) qua `GET /api/users/me/meeting-invitations` và gửi phản hồi chấp nhận hoặc từ chối khi lời mời còn hiệu lực, hệ thống khóa dòng lời mời (`FOR UPDATE`) rồi cập nhật `status` và `responded_at` (`U033`). Thông báo trong ứng dụng cho thành viên chính là các lời mời `pending` và `superseded`; thông báo từ chối cho Người tổ chức họp và Trưởng nhóm (`U033` 3a, 3c) được tạo từ các dòng `meeting_invitations` có `status = 'declined'`, dùng chung nguồn dữ liệu với màn hình xem phản hồi (`U034`).

```mermaid
%%{init: {'theme': 'neutral'}}%%
sequenceDiagram
    autonumber
    actor NTH as Người tổ chức họp
    actor TVN as Thành viên nhóm
    participant FE as Frontend
    participant API as API
    participant SVC as Service
    participant DB as CSDL

    Note over NTH,DB: Giai đoạn 1 - Người tổ chức họp chốt giờ và gửi lời mời (U032)
    NTH->>FE: Chọn khung giờ từ kết quả tìm giờ họp và bấm Gửi lời mời
    FE->>API: POST /api/groups/{groupId}/meeting-proposals (title, startsAt, endsAt, location, notes)
    API->>API: Xác thực JWT và kiểm tra định dạng dữ liệu đầu vào
    alt Chưa đăng nhập hoặc token hết hạn
        API-->>FE: 401 UNAUTHORIZED
        FE-->>NTH: Yêu cầu đăng nhập lại
    else title rỗng hoặc quá 200 ký tự, endsAt không sau startsAt, startsAt đã qua, sai định dạng ISO 8601 hậu tố Z
        Note over API: BR-07, BR-08 - U032 3b khung giờ đã qua
        API-->>FE: 400 VALIDATION_ERROR
        FE-->>NTH: Hiển thị thông báo lỗi dữ liệu
    else Dữ liệu hợp lệ
        API->>SVC: Yêu cầu tạo đề xuất buổi họp (userId, groupId, dữ liệu buổi họp)
        Note over SVC,DB: Toàn bộ các bước đọc lại quyền và ghi dưới đây chạy trong một transaction, khóa dòng groups FOR UPDATE
        SVC->>DB: Khóa dòng groups FOR UPDATE, đọc vai trò, cờ ủy quyền của userId và danh sách thành viên hiện tại
        DB-->>SVC: Thông tin nhóm, quyền của userId, danh sách thành viên
        alt Không tìm thấy nhóm
            SVC-->>API: Lỗi không tìm thấy (NOT_FOUND)
            API-->>FE: 404 NOT_FOUND
            FE-->>NTH: Hiển thị thông báo không tìm thấy nhóm
        else Không thuộc nhóm hoặc không phải Người tổ chức họp
            Note over SVC,DB: U036 - Quyền kiểm tra động theo CSDL nhóm
            SVC-->>API: Lỗi không đủ quyền (FORBIDDEN)
            API-->>FE: 403 FORBIDDEN
            FE-->>NTH: Hiển thị thông báo không có quyền gửi lời mời
        else Nhóm có ít hơn 2 thành viên
            SVC-->>API: Lỗi dữ liệu nghiệp vụ (VALIDATION_ERROR)
            API-->>FE: 400 VALIDATION_ERROR
            FE-->>NTH: Hiển thị thông báo nhóm cần tối thiểu 2 thành viên
        else Đủ điều kiện tạo đề xuất
            Note over SVC,DB: U032 - Lời mời pending của đề xuất open cũ cùng nhóm chuyển thành superseded, lời mời accepted hoặc declined giữ nguyên
            SVC->>DB: UPDATE meeting_invitations SET status = superseded WHERE status = pending và meeting_proposal_id thuộc meeting_proposals open của nhóm
            SVC->>DB: INSERT meeting_proposals (status = open, organizer_user_id = userId)
            SVC->>DB: INSERT meeting_invitations (status = pending) cho từng thành viên còn lại, trừ Người tổ chức họp
            DB-->>SVC: Đã tạo đề xuất và lời mời, commit transaction
            Note over SVC,DB: U032, U034 - Người tổ chức họp được tính là Đã xác nhận qua organizer_user_id, không có dòng meeting_invitations riêng
            Note over SVC,DB: Thông báo trong ứng dụng chính là các lời mời pending và superseded vừa ghi, hệ thống không tạo bảng thông báo riêng - lời mời superseded hiển thị thông báo Lời mời đã được thay bằng giờ mới (U032 4a)
            SVC-->>API: Thông tin đề xuất và invitationsSent
            API-->>FE: 201 Created
            FE-->>NTH: Hiển thị xác nhận đã gửi lời mời cho invitationsSent thành viên
        end
    end

    Note over NTH,DB: Giai đoạn 2 - Thành viên nhận thông báo và phản hồi lời mời (U033)
    TVN->>FE: Mở ứng dụng, xem thông báo lời mời
    FE->>API: GET /api/users/me/meeting-invitations
    API->>API: Xác thực JWT
    alt Chưa đăng nhập hoặc token hết hạn
        API-->>FE: 401 UNAUTHORIZED
        FE-->>TVN: Yêu cầu đăng nhập lại
    else Đã đăng nhập
        API->>SVC: Lấy lời mời của userId
        SVC->>DB: Truy vấn meeting_invitations của userId gồm pending, superseded và accepted hoặc declined của đề xuất open chưa qua giờ bắt đầu, kèm tên nhóm, giờ họp, tên người gửi
        DB-->>SVC: Danh sách lời mời
        Note over SVC,DB: BR-02 - Lời mời chỉ có tên nhóm, thời gian buổi họp, tên người gửi, không có tên sự kiện riêng tư
        SVC-->>API: Danh sách lời mời
        API-->>FE: 200 OK
        FE-->>TVN: Hiển thị lời mời theo giờ Việt Nam (BR-07), lời mời superseded kèm thông báo đã được thay bằng giờ mới
    end
    TVN->>FE: Bấm Chấp nhận hoặc Từ chối
    FE->>API: POST /api/groups/{groupId}/meeting-proposals/{proposalId}/invitations/{invitationId}/respond (response)
    API->>API: Xác thực JWT và kiểm tra giá trị response
    alt Chưa đăng nhập hoặc token hết hạn
        API-->>FE: 401 UNAUTHORIZED
        FE-->>TVN: Yêu cầu đăng nhập lại
    else response không phải accepted hoặc declined
        API-->>FE: 400 VALIDATION_ERROR
        FE-->>TVN: Hiển thị thông báo phản hồi không hợp lệ
    else Phản hồi đúng định dạng
        API->>SVC: Yêu cầu cập nhật phản hồi (userId, groupId, proposalId, invitationId, response)
        SVC->>DB: Truy vấn meeting_invitations theo invitationId, proposalId, groupId kèm status lời mời, starts_at, status đề xuất và đề xuất mới hơn nếu có
        DB-->>SVC: Lời mời, user_id chủ lời mời, trạng thái lời mời, thông tin đề xuất và tư cách thành viên
        alt Không tìm thấy nhóm, đề xuất hoặc lời mời
            SVC-->>API: Lỗi không tìm thấy (NOT_FOUND)
            API-->>FE: 404 NOT_FOUND
            FE-->>TVN: Hiển thị thông báo không tìm thấy lời mời
        else Người gọi không phải chủ lời mời, không còn thuộc nhóm hoặc vào nhóm sau khi đề xuất được tạo
            SVC-->>API: Lỗi không đủ quyền (FORBIDDEN)
            API-->>FE: 403 FORBIDDEN
            FE-->>TVN: Hiển thị thông báo không có quyền phản hồi
        else Lời mời đã superseded, đề xuất không còn open, starts_at đã qua, hoặc đề xuất đã bị đề xuất mới hơn thay thế mà chưa Đủ người
            Note over SVC,DB: U033 2b - Lời mời hết hiệu lực nên không đổi trạng thái
            SVC-->>API: Lỗi xung đột (CONFLICT)
            API-->>FE: 409 CONFLICT
            FE-->>TVN: Hiển thị thông báo Lời mời đã hết hiệu lực
        else Phản hồi hợp lệ
            Note over SVC,DB: Mở transaction ngắn, khóa dòng lời mời FOR UPDATE rồi kiểm tra lại trạng thái trước khi cập nhật
            SVC->>DB: SELECT ... FOR UPDATE và UPDATE meeting_invitations SET status = accepted hoặc declined, responded_at = now() WHERE id = invitationId
            DB-->>SVC: Đã cập nhật và commit
            SVC-->>API: Thông tin lời mời đã cập nhật
            API-->>FE: 200 OK
            FE-->>TVN: Hiển thị xác nhận phản hồi đã được ghi nhận
            Note over NTH,DB: U033 3a, 3c, U034 - Thông báo từ chối cho người tổ chức họp và Trưởng nhóm được tạo từ các dòng meeting_invitations có status declined, nêu tên thành viên, cùng nguồn dữ liệu với màn hình xem phản hồi
        end
    end
```

#### 3. Xem phản hồi lời mời họp (U034)

Sơ đồ mô tả người gửi lời mời hoặc Trưởng nhóm mở danh sách đề xuất của nhóm rồi mở chi tiết một đề xuất. Phạm vi dữ liệu theo vai trò (U034 2b): Trưởng nhóm và người gửi lời mời thấy mọi phản hồi (`viewScope = all`), thành viên khác chỉ thấy lời mời của mình (`self`). Danh sách người được mời lấy từ `meeting_invitations` nối `group_members` nên loại người đã rời nhóm và người vào nhóm sau khi lời mời được gửi (U034 2a). Máy chủ tính `summary.state` và `replacedByProposalId` theo giờ hiện tại. Từ trạng thái `insufficient`, người tổ chức họp quay lại tìm giờ (U034 4a).

```mermaid
%%{init: {'theme': 'neutral'}}%%
sequenceDiagram
    autonumber
    actor NTH as Người gửi lời mời hoặc Trưởng nhóm
    participant FE as Frontend
    participant API as API
    participant SVC as Service
    participant DB as CSDL

    Note over NTH,DB: Giai đoạn 1 - Mở danh sách đề xuất của nhóm
    NTH->>FE: Mở màn hình lời mời đã gửi của nhóm
    FE->>API: GET /api/groups/{groupId}/meeting-proposals (limit)
    API->>API: Xác thực JWT và kiểm tra groupId, limit
    alt Chưa đăng nhập hoặc token hết hạn
        API-->>FE: 401 UNAUTHORIZED
        FE-->>NTH: Yêu cầu đăng nhập lại
    else groupId không phải UUID hoặc limit ngoài khoảng 1 đến 100
        API-->>FE: 400 VALIDATION_ERROR
        FE-->>NTH: Hiển thị thông báo lỗi dữ liệu
    else Dữ liệu hợp lệ
        API->>SVC: Yêu cầu danh sách đề xuất (userId, groupId, limit)
        SVC->>DB: Truy vấn nhóm, group_members (role, joined_at) của userId
        DB-->>SVC: Thông tin nhóm, vai trò và thời điểm vào nhóm của userId
        alt Không tìm thấy nhóm
            SVC-->>API: Lỗi không tìm thấy (NOT_FOUND)
            API-->>FE: 404 NOT_FOUND
            FE-->>NTH: Hiển thị thông báo không tìm thấy nhóm
        else Không thuộc nhóm
            SVC-->>API: Lỗi không đủ quyền (FORBIDDEN)
            API-->>FE: 403 FORBIDDEN
            FE-->>NTH: Hiển thị thông báo không có quyền xem
        else Là thành viên của nhóm
            Note over SVC,DB: BR-02 - Chỉ đọc displayName của thành viên, không đọc email hay dữ liệu lịch
            SVC->>DB: Lấy meeting_proposals của nhóm kèm meeting_invitations nối group_members, Trưởng nhóm xem tất cả, người gửi xem đề xuất mình gửi, thành viên khác chỉ đề xuất có lời mời của mình và tạo từ lúc vào nhóm
            DB-->>SVC: Đề xuất và trạng thái từng lời mời
            SVC->>SVC: Tính summary, state, replacedByProposalId và declinedMembers theo giờ hiện tại
            SVC-->>API: Danh sách đề xuất kèm phạm vi xem
            API-->>FE: 200 OK { data.proposals }
            FE-->>NTH: Hiển thị đề xuất theo giờ Việt Nam, đề xuất có người từ chối kèm tên người đó
        end
    end

    Note over NTH,DB: Giai đoạn 2 - Mở chi tiết một đề xuất
    NTH->>FE: Chọn một đề xuất
    FE->>API: GET /api/groups/{groupId}/meeting-proposals/{proposalId}
    API->>API: Xác thực JWT và kiểm tra groupId, proposalId
    alt Chưa đăng nhập hoặc token hết hạn
        API-->>FE: 401 UNAUTHORIZED
        FE-->>NTH: Yêu cầu đăng nhập lại
    else groupId hoặc proposalId không phải UUID
        API-->>FE: 400 VALIDATION_ERROR
        FE-->>NTH: Hiển thị thông báo lỗi dữ liệu
    else Dữ liệu hợp lệ
        API->>SVC: Yêu cầu chi tiết đề xuất (userId, groupId, proposalId)
        SVC->>DB: Truy vấn nhóm, tư cách thành viên, đề xuất trong nhóm và lời mời nối group_members
        DB-->>SVC: Nhóm, vai trò của userId, đề xuất, danh sách lời mời
        alt Không tìm thấy nhóm hoặc đề xuất không thuộc nhóm
            SVC-->>API: Lỗi không tìm thấy (NOT_FOUND)
            API-->>FE: 404 NOT_FOUND
            FE-->>NTH: Hiển thị thông báo không tìm thấy lời mời
        else Không thuộc nhóm, hoặc thành viên thường không có lời mời thuộc đề xuất
            Note over SVC,DB: U033 2a - Người đã rời nhóm hoặc vào nhóm sau khi lời mời được gửi không xem được
            SVC-->>API: Lỗi không đủ quyền (FORBIDDEN)
            API-->>FE: 403 FORBIDDEN
            FE-->>NTH: Hiển thị thông báo không có quyền xem
        else Có quyền xem
            Note over SVC,DB: U034 2b - Thành viên thường chỉ thấy lời mời của chính mình, summary là null
            SVC->>SVC: Xác định viewScope all hoặc self, thêm dòng người tổ chức là Đã xác nhận nếu còn trong nhóm, tính summary và state
            SVC-->>API: Chi tiết đề xuất, summary và members
            API-->>FE: 200 OK { data }
            FE-->>NTH: Hiển thị từng thành viên kèm trạng thái, x/y đã xác nhận và trạng thái chung
            opt state là insufficient và người xem là người tổ chức họp
                NTH->>FE: Bấm Chọn giờ khác
                Note over FE,API: U034 4a - Quay lại tìm giờ với tuần đã chọn, tính lại theo lịch hiện tại, phản hồi khác giữ nguyên đến khi gửi lời mời mới
                FE->>API: POST /api/groups/{groupId}/meeting-slots/search (from, to, durationMinutes)
            end
        end
    end
```

#### 4. Ủy quyền tổ chức họp (U036)

Sơ đồ mô tả Trưởng nhóm bật hoặc thu hồi quyền tổ chức họp của một Thành viên nhóm. API kiểm tra Trưởng nhóm ở tầng Service theo CSDL, rồi cập nhật cột `group_members.can_organize_meetings`. Quyền có hiệu lực ngay ở U031 và U032; thu hồi quyền không hủy lời mời đã gửi (U036 3a).

```mermaid
%%{init: {'theme': 'neutral'}}%%
sequenceDiagram
    autonumber
    actor TN as Trưởng nhóm
    participant FE as Frontend
    participant API as API
    participant SVC as Service
    participant DB as CSDL

    TN->>FE: Mở trang giờ chung của nhóm và chọn Ủy quyền tổ chức họp
    FE->>API: GET /api/groups/{groupId}
    API-->>FE: 200 OK { data.members kèm canOrganizeMeetings }
    FE-->>TN: Hiển thị danh sách thành viên kèm trạng thái đã ủy quyền hay chưa
    TN->>FE: Bật hoặc tắt quyền của một thành viên
    FE->>API: PATCH /api/groups/{groupId}/members/{userId}/meeting-permission (canOrganizeMeetings)
    API->>API: Xác thực JWT và kiểm tra groupId, userId là UUID, canOrganizeMeetings là boolean
    alt Chưa đăng nhập hoặc token hết hạn
        API-->>FE: 401 UNAUTHORIZED
        FE-->>TN: Yêu cầu đăng nhập lại
    else Sai định dạng dữ liệu
        API-->>FE: 400 VALIDATION_ERROR
        FE-->>TN: Hiển thị thông báo lỗi dữ liệu
    else Dữ liệu hợp lệ
        API->>SVC: Yêu cầu đổi quyền (userId người gọi, groupId, userId được chọn, canOrganizeMeetings)
        SVC->>DB: Truy vấn nhóm và group_members (role) của người gọi và của người được chọn
        DB-->>SVC: Thông tin nhóm và vai trò của hai người
        alt Không tìm thấy nhóm
            SVC-->>API: Lỗi không tìm thấy (NOT_FOUND)
            API-->>FE: 404 NOT_FOUND
            FE-->>TN: Hiển thị thông báo không tìm thấy nhóm
        else Người gọi không thuộc nhóm hoặc không phải Trưởng nhóm
            Note over SVC,DB: U036 4a - Kể cả thành viên đang được ủy quyền cũng không ủy quyền lại được
            SVC-->>API: Lỗi không đủ quyền (FORBIDDEN)
            API-->>FE: 403 FORBIDDEN
            FE-->>TN: Hiển thị thông báo không có quyền ủy quyền
        else Người được chọn đã rời nhóm
            Note over SVC,DB: U036 4b - Thành viên không còn trong nhóm
            SVC-->>API: Lỗi không tìm thấy (NOT_FOUND)
            API-->>FE: 404 NOT_FOUND
            FE-->>TN: Hiển thị thông báo Thành viên không còn trong nhóm và tải lại danh sách
        else Người được chọn là Trưởng nhóm
            SVC-->>API: Lỗi dữ liệu nghiệp vụ (VALIDATION_ERROR)
            API-->>FE: 400 VALIDATION_ERROR
            FE-->>TN: Hiển thị thông báo Trưởng nhóm mặc nhiên có quyền
        else Hợp lệ
            SVC->>DB: UPDATE group_members SET can_organize_meetings WHERE group_id, user_id và role là member
            DB-->>SVC: Đã cập nhật
            Note over SVC,DB: U036 3a - Thu hồi quyền không hủy lời mời người đó đã gửi
            SVC-->>API: Thành viên và trạng thái quyền mới
            API-->>FE: 200 OK { data }
            FE-->>TN: Hiển thị trạng thái mới trong danh sách
        end
    end
```

#### 5. Nhắc việc sắp đến hạn (U035)

Sơ đồ gồm ba giai đoạn: (1) khi Sinh viên lưu, sửa, hoàn thành hoặc xóa việc, `TaskService` (TV2) gọi `ReminderService.syncForTask` (TV4) trong cùng transaction để tạo, hủy hoặc khôi phục các mốc nhắc 24 giờ và 1 giờ trước `dueAt`, bỏ mốc đã qua (U035 1a, 1b, 1c, 2a, 2b); (2) Bộ hẹn giờ (`ReminderJob`) quét định kỳ mỗi 60 giây theo lô tối đa 500 dòng với `FOR UPDATE OF r SKIP LOCKED` và điều kiện việc chưa hoàn thành, chưa quá hạn (`t.due_at > now`), đánh dấu `is_sent = true` trong cùng transaction để mỗi mốc gửi tối đa một lần; (3) Sinh viên mở ứng dụng và xem nhắc việc đã gửi. Bộ hẹn giờ không gọi endpoint HTTP của TV4, chỉ gọi `ReminderService.dispatchDue`.

```mermaid
%%{init: {'theme': 'neutral'}}%%
sequenceDiagram
    autonumber
    actor ND as Sinh viên
    participant Timer as ReminderJob (Bộ hẹn giờ)
    participant FE as Frontend
    participant API as API
    participant SVC as Service
    participant DB as CSDL

    Note over ND,DB: Giai đoạn 1 - Tạo hoặc tính lại mốc nhắc khi lưu việc (TaskService TV2 gọi ReminderService.syncForTask TV4)
    ND->>FE: Lưu hoặc sửa việc cần làm có hạn chót
    FE->>API: POST /api/tasks hoặc PATCH /api/tasks/{taskId}
    API->>SVC: Lưu việc cần làm (userId, dữ liệu việc)
    Note over SVC,DB: BR-04, BR-07 - So sánh theo UTC, mốc là dueAt trừ 24 giờ và dueAt trừ 1 giờ, chạy trong cùng transaction
    SVC->>DB: Lưu tasks, xóa reminders chưa gửi của việc rồi INSERT mốc còn ở tương lai
    DB-->>SVC: Đã lưu
    Note over SVC,DB: U035 1a, 1b - Hạn chót đã qua thì không tạo mốc, mốc đã qua bị bỏ và không gửi bù. U035 1c - Sửa hạn chót thì mốc chưa gửi được tính lại
    SVC-->>API: Việc cần làm đã lưu
    API-->>FE: 200 OK hoặc 201 Created
    FE-->>ND: Hiển thị việc đã lưu

    Note over ND,DB: Giai đoạn 2 - Bộ hẹn giờ ReminderJob quét mỗi 60 giây (không qua HTTP)
    Timer->>SVC: dispatchDue(now) - bỏ qua nếu lượt trước chưa xong
    SVC->>DB: SELECT reminders nối tasks WHERE is_sent = false, remind_at <= now, is_done = false và due_at > now LIMIT 500 FOR UPDATE OF r SKIP LOCKED
    DB-->>SVC: Danh sách mốc đến hạn
    alt Không có mốc hợp lệ (việc đã hoàn thành, đã xóa hoặc đã quá hạn)
        Note over SVC,DB: U035 2a - Việc hoàn thành bị loại bởi is_done, việc xóa mất reminders qua CASCADE, việc quá hạn bị loại bởi due_at > now
        SVC->>SVC: Bỏ qua, không gửi
    else Có mốc cần gửi
        SVC->>DB: UPDATE reminders SET is_sent = true WHERE id = ANY(ids) rồi commit
        DB-->>SVC: Số dòng được cập nhật
        Note over SVC,DB: U035 bước 4 - Chọn và đánh dấu trong cùng transaction kèm SKIP LOCKED nên mỗi mốc gửi tối đa một lần
    end

    Note over ND,DB: Giai đoạn 3 - Sinh viên xem nhắc việc
    ND->>FE: Mở ứng dụng
    FE->>API: GET /api/users/me/reminders (isSent)
    API->>API: Xác thực JWT và kiểm tra from, to, isSent, limit
    alt Chưa đăng nhập hoặc token hết hạn
        API-->>FE: 401 UNAUTHORIZED
        FE-->>ND: Yêu cầu đăng nhập lại
    else Tham số sai định dạng
        API-->>FE: 400 VALIDATION_ERROR
        FE-->>ND: Hiển thị thông báo lỗi dữ liệu
    else Hợp lệ
        API->>SVC: Lấy nhắc việc của userId
        Note over SVC,DB: BR-02, U035 3a - Chỉ trả nhắc việc của chính userId, các thành viên nhóm khác không thấy
        SVC->>DB: Truy vấn reminders nối tasks của userId, việc chưa hoàn thành, sắp theo remind_at tăng dần rồi id tăng dần
        DB-->>SVC: Danh sách nhắc việc
        SVC-->>API: Danh sách kèm taskTitle, taskDueAt, leadMinutes
        API-->>FE: 200 OK { data.reminders }
        FE-->>ND: Hiển thị nhắc việc và hạn chót theo giờ Việt Nam
    end
    opt Đã làm xong việc
        ND->>FE: Đánh dấu hoàn thành (US-14)
        FE->>API: PATCH /api/tasks/{taskId} (isDone)
    end
```

<!-- TV4:END -->

---

## TV5 – Kanban và thống kê

<!-- Vùng của TV5: chỉ sửa trong vùng này để tránh xung đột khi merge. -->

<!-- TV5:BEGIN -->

Trạng thái endpoint: xem bảng bên dưới · Người viết: Kiên · Người review: Hưng · Cập nhật: 10/11/2026

Phạm vi: US-29 đến US-34 (Use Case U041 đến U046, mục 3.2.1 Bảng 3.6 yêu cầu 5.1 đến 5.6 của Báo cáo Yêu cầu M2). Toàn bộ endpoint tuân theo Quy ước chung ở đầu tài liệu (REST, JSON UTF-8, tiền tố `/api`, `camelCase`, `id` kiểu UUID, thời gian ISO 8601 theo UTC hậu tố `Z` và luôn có mili giây khi trả về, phản hồi `{ data }`, `{ data, warnings }` hoặc `{ error }`, HTTP `204` không có nội dung).

### Quy định áp dụng cho TV5

| Mục | Quy định |
| --- | --- |
| Bảng Kanban 3 cột cố định (`U041`, `U042`, `5.2`) | Bảng gồm đúng 3 cột `todo` (`Cần làm`), `in_progress` (`Đang làm`) và `done` (`Đã xong`); không thêm, sửa hoặc xóa cột. Thẻ chuyển được theo mọi hướng, kể cả từ `done` quay về `in_progress` hoặc `todo`. Không dùng `description` hay `position`. |
| Thứ tự sắp xếp (`U041`, `U042`) | Các thẻ trong mỗi cột luôn sắp xếp theo `dueAt` tăng dần; hai thẻ cùng `dueAt` thì thẻ có `createdAt` nhỏ hơn (tạo trước) nằm trên; nếu cùng cả `dueAt` và `createdAt` thì sắp theo khóa chính `id` tăng dần (`dueAt ASC, createdAt ASC, id ASC`). Không sắp theo thứ tự kéo thả thủ công hay thời điểm chuyển cột. |
| Tên thẻ Kanban (`BR-08`) | Bắt buộc, không có thời lượng ước tính (`durationMinutes`). Backend chuẩn hóa NFC, cắt khoảng trắng hai đầu rồi đếm theo code point Unicode (tối thiểu `1`, tối đa `200` ký tự); giá trị lưu và trả về là chuỗi đã chuẩn hóa. Quá dài thì báo `400 VALIDATION_ERROR`, không tự cắt. |
| Hạn chót (`BR-04`, `BR-07`) | Bắt buộc gồm cả ngày và giờ dưới dạng chuỗi ISO 8601 UTC hậu tố `Z` (nhận dạng có hoặc không có `.000`, từ chối offset như `+07:00` và chuỗi thiếu `Z`; dữ liệu trả về luôn có `.000Z`). Hạn chót đã qua vẫn cho lưu và trả thêm `warnings` chứa `DEADLINE_PASSED`; khi không có cảnh báo thì không trả trường `warnings`. |
| Giao thẻ (`U043`) | Mỗi thẻ có tối đa 1 người được giao (`assignedToUserId` hoặc `null`). Chỉ Trưởng nhóm (`role = 'leader'`) mới được giao hoặc bỏ giao thẻ (`403 FORBIDDEN` với thành viên thường). Giao người mới thì thay thế người cũ; không gửi thông báo riêng cho người nhận. Khi người được giao rời nhóm (`U007`), giao dịch TV1 tự đặt `assigned_to_user_id = NULL` và giữ nguyên cột. |
| Sửa và xóa thẻ (`U046`) | Chỉ người tạo thẻ (`createdByUserId`) hoặc Trưởng nhóm (`role = 'leader'`) mới được sửa `title`/`dueAt` hoặc xóa thẻ; thành viên khác (kể cả người đang được giao thẻ) nhận `403 FORBIDDEN`. Khi người tạo đã rời nhóm, thẻ vẫn giữ lại để Trưởng nhóm quản lý. Xóa thẻ là xóa thật (`204 No Content`), không khôi phục được. |
| Quyền riêng tư (`BR-02`) | Mọi endpoint Kanban kiểm tra tư cách thành viên hiện tại của nhóm tại API (`403 FORBIDDEN` nếu ngoài nhóm); chỉ trả `createdByDisplayName` và `assignedToDisplayName`, không trả `email` hay dữ liệu lịch cá nhân. Thống kê giờ học tuần (`U045`) chỉ đọc dữ liệu học của chính người dùng. Số liệu Kanban theo `groupId` chỉ dành cho thành viên hiện tại. |
| Thống kê giờ học tuần (`U045`, `US-33`, PR `#83`) | Tuần tính từ Thứ Hai `00:00:00` đến Thứ Hai kế tiếp `00:00:00` theo `Asia/Ho_Chi_Minh` (`UTC+7`, nửa mở `[from, to)`), không cho xem tuần tương lai. Cộng thời lượng thực tế từ các khung `studied` và thời lượng dự kiến từ các khung `scheduled`, `studied`, `missed`. Mỗi khung được tính trọn vào ngày chứa `starts_at` theo giờ Việt Nam. Đề tài lấy từ việc học cá nhân liên kết. |

### Kiểu dữ liệu dùng chung trong TV5

`KanbanCard`:

```json
{
  "id": "a1b2c3d4-1111-4222-8333-444455556666",
  "groupId": "7d2c9a51-6b3e-4f08-8a1d-5e9c2b4f7a33",
  "title": "Hoàn thiện sơ đồ ERD và từ điển dữ liệu nhóm",
  "status": "in_progress",
  "dueAt": "2026-11-13T10:00:00.000Z",
  "createdByUserId": "0b8f6f5e-2c1a-4c7e-9d4b-3a5f1e7c9a10",
  "createdByDisplayName": "Nguyễn Văn An",
  "assignedToUserId": "5c1e8d27-9a4b-4e3f-b6d1-2f7a0c8e4b19",
  "assignedToDisplayName": "Trần Thị Bình",
  "createdAt": "2026-11-10T08:15:00.000Z",
  "updatedAt": "2026-11-10T09:30:00.000Z"
}
```

`status` chỉ nhận một trong ba giá trị `"todo"`, `"in_progress"`, `"done"`. Khi thẻ chưa giao cho ai, cả `assignedToUserId` và `assignedToDisplayName` đều là `null`. `createdByDisplayName` và `assignedToDisplayName` nối từ `users.display_name` để frontend hiển thị trực tiếp mà không phải gọi thêm API phụ.

`WeeklyStatistics`:

```json
{
  "from": "2026-11-08T17:00:00.000Z",
  "to": "2026-11-15T17:00:00.000Z",
  "totalMinutes": 270,
  "days": [
    { "date": "2026-11-09", "dayOfWeek": 1, "minutes": 90 },
    { "date": "2026-11-10", "dayOfWeek": 2, "minutes": 0 },
    { "date": "2026-11-11", "dayOfWeek": 3, "minutes": 120 },
    { "date": "2026-11-12", "dayOfWeek": 4, "minutes": 0 },
    { "date": "2026-11-13", "dayOfWeek": 5, "minutes": 60 },
    { "date": "2026-11-14", "dayOfWeek": 6, "minutes": 0 },
    { "date": "2026-11-15", "dayOfWeek": 7, "minutes": 0 }
  ]
}
```

`days` luôn có đủ 7 phần tử từ Thứ Hai (`dayOfWeek: 1`) đến Chủ Nhật (`dayOfWeek: 7`) theo ngày Việt Nam (`YYYY-MM-DD`). Trả số phút dạng số nguyên (`totalMinutes`, `minutes`); frontend đổi sang dạng `"X giờ Y phút"` hoặc `"0 giờ"` (ví dụ `270` phút là `"4 giờ 30 phút"` theo yêu cầu 5.5).

### Danh sách endpoint TV5

| Phương thức và đường dẫn | Mô tả ngắn | Story | Quyền | Trạng thái |
| --- | --- | --- | --- | --- |
| GET /api/groups/{groupId}/cards | Danh sách và lọc thẻ Kanban | US-29, US-32 | Thành viên nhóm | Đã làm |
| POST /api/groups/{groupId}/cards | Tạo thẻ Kanban mới | US-29 | Thành viên nhóm | Đã làm |
| PATCH /api/groups/{groupId}/cards/{cardId} | Sửa tên và hạn chót thẻ Kanban | US-34 | Người tạo thẻ hoặc Trưởng nhóm | Đã làm |
| DELETE /api/groups/{groupId}/cards/{cardId} | Xóa thẻ Kanban | US-34 | Người tạo thẻ hoặc Trưởng nhóm | Đã làm |
| PATCH /api/groups/{groupId}/cards/{cardId}/status | Chuyển cột trạng thái thẻ Kanban | US-30 | Thành viên nhóm | Đã làm |
| PATCH /api/groups/{groupId}/cards/{cardId}/assignee | Giao hoặc bỏ giao thẻ Kanban | US-31 | Trưởng nhóm | Đã làm |
| GET /api/statistics/weekly | Xem thống kê giờ học theo tuần | US-33 | Chủ tài khoản | Đã làm |

---

### GET /api/groups/{groupId}/cards
Module: TV5 · Story: US-29, US-32 · Người viết: Kiên · Trạng thái: Đã làm  
Mô tả: Lấy toàn bộ thẻ Kanban của nhóm, hoặc lọc theo thành viên được giao / thẻ chưa giao, sắp theo hạn chót tăng dần.  
Quyền: Thành viên hiện tại của nhóm (kể cả Trưởng nhóm).

**Tham số đường dẫn và query**

| Tên | Kiểu | Bắt buộc | Mô tả |
| --- | --- | --- | --- |
| `groupId` | `uuid` | Có | (đường dẫn) Mã nhóm cần lấy bảng Kanban |
| `assigneeId` | `uuid` \| `"unassigned"` | Không | (query) Lọc thẻ giao cho một thành viên theo `uuid`, hoặc truyền `"unassigned"` để lọc thẻ chưa giao (`U044`); bỏ qua tham số để lấy toàn bộ thẻ |

**Nội dung gửi lên (body):** Không có.

**Kết quả thành công (200)**

```json
{
  "data": {
    "cards": [
      {
        "id": "c3d4e5f6-3333-4444-8555-666677778888",
        "groupId": "7d2c9a51-6b3e-4f08-8a1d-5e9c2b4f7a33",
        "title": "Chốt quy ước 3 cột bảng Kanban với nhóm",
        "status": "done",
        "dueAt": "2026-11-11T10:00:00.000Z",
        "createdByUserId": "5c1e8d27-9a4b-4e3f-b6d1-2f7a0c8e4b19",
        "createdByDisplayName": "Trần Thị Bình",
        "assignedToUserId": "0b8f6f5e-2c1a-4c7e-9d4b-3a5f1e7c9a10",
        "assignedToDisplayName": "Nguyễn Văn An",
        "createdAt": "2026-11-09T03:00:00.000Z",
        "updatedAt": "2026-11-10T04:20:00.000Z"
      },
      {
        "id": "a1b2c3d4-1111-4222-8333-444455556666",
        "groupId": "7d2c9a51-6b3e-4f08-8a1d-5e9c2b4f7a33",
        "title": "Hoàn thiện sơ đồ ERD và từ điển dữ liệu nhóm",
        "status": "in_progress",
        "dueAt": "2026-11-13T10:00:00.000Z",
        "createdByUserId": "0b8f6f5e-2c1a-4c7e-9d4b-3a5f1e7c9a10",
        "createdByDisplayName": "Nguyễn Văn An",
        "assignedToUserId": "5c1e8d27-9a4b-4e3f-b6d1-2f7a0c8e4b19",
        "assignedToDisplayName": "Trần Thị Bình",
        "createdAt": "2026-11-10T08:15:00.000Z",
        "updatedAt": "2026-11-10T09:30:00.000Z"
      },
      {
        "id": "b2c3d4e5-2222-4333-8444-555566667777",
        "groupId": "7d2c9a51-6b3e-4f08-8a1d-5e9c2b4f7a33",
        "title": "Chuẩn bị dữ liệu test cho kịch bản demo 2",
        "status": "todo",
        "dueAt": "2026-11-14T15:00:00.000Z",
        "createdByUserId": "0b8f6f5e-2c1a-4c7e-9d4b-3a5f1e7c9a10",
        "createdByDisplayName": "Nguyễn Văn An",
        "assignedToUserId": null,
        "assignedToDisplayName": null,
        "createdAt": "2026-11-10T10:00:00.000Z",
        "updatedAt": "2026-11-10T10:00:00.000Z"
      }
    ]
  }
}
```

**Lỗi có thể gặp**

| Mã HTTP | error.code | Điều kiện |
| --- | --- | --- |
| 400 | `VALIDATION_ERROR` | `groupId` không đúng dạng UUID, hoặc có truyền `assigneeId` nhưng giá trị rỗng, lặp tham số, hoặc không phải UUID hợp lệ hay `"unassigned"` |
| 401 | `UNAUTHORIZED` | Chưa đăng nhập hoặc token hết hạn |
| 403 | `FORBIDDEN` | Người gọi không thuộc nhóm hiện tại (`U044` 1a) |
| 404 | `NOT_FOUND` | Không tìm thấy nhóm với `groupId` đã truyền |
| 500 | `INTERNAL_ERROR` | Lỗi máy chủ |

Ghi chú: Danh sách `cards` luôn sắp theo `dueAt ASC, createdAt ASC, id ASC` nên frontend chia vào 3 cột `Cần làm`, `Đang làm`, `Đã xong` theo `status` là giữ nguyên thứ tự đúng. Nếu không có thẻ phù hợp, API vẫn trả `200` với `"cards": []`; khi lọc bằng `?assigneeId=<uuid>` ra rỗng, frontend hiện `"Chưa có thẻ nào được giao cho <Tên thành viên>"`, khi lọc `?assigneeId=unassigned` ra rỗng thì hiện `"Không có thẻ nào chưa giao"` (`U044` 2a, 2b). Nếu truyền `assigneeId` là UUID hợp lệ của người chưa có thẻ hoặc đã rời nhóm, API cũng trả `"cards": []`. Danh sách thành viên để đổ vào bộ lọc lấy từ `GET /api/groups/{groupId}`.

---

### POST /api/groups/{groupId}/cards
Module: TV5 · Story: US-29 · Người viết: Kiên · Trạng thái: Đã làm  
Mô tả: Tạo một thẻ Kanban mới vào cột `Cần làm` ở trạng thái chưa giao.  
Quyền: Thành viên hiện tại của nhóm (kể cả Trưởng nhóm).

**Tham số đường dẫn và query**

| Tên | Kiểu | Bắt buộc | Mô tả |
| --- | --- | --- | --- |
| `groupId` | `uuid` | Có | (đường dẫn) Mã nhóm chứa bảng Kanban |

**Nội dung gửi lên (body)**

| Tên | Kiểu | Bắt buộc | Mô tả |
| --- | --- | --- | --- |
| `title` | `string` | Có | Tên thẻ Kanban; tối thiểu 1, tối đa 200 code point sau chuẩn hóa NFC và cắt khoảng trắng hai đầu (`BR-08`) |
| `dueAt` | `string` | Có | Hạn chót gồm cả ngày và giờ dạng ISO 8601 UTC hậu tố `Z` (`BR-04`, `BR-07`) |

```json
{
  "title": "Chuẩn bị dữ liệu test cho kịch bản demo 2",
  "dueAt": "2026-11-14T15:00:00Z"
}
```

**Kết quả thành công (201)**

Trường hợp hạn chót chưa qua:

```json
{
  "data": {
    "id": "b2c3d4e5-2222-4333-8444-555566667777",
    "groupId": "7d2c9a51-6b3e-4f08-8a1d-5e9c2b4f7a33",
    "title": "Chuẩn bị dữ liệu test cho kịch bản demo 2",
    "status": "todo",
    "dueAt": "2026-11-14T15:00:00.000Z",
    "createdByUserId": "0b8f6f5e-2c1a-4c7e-9d4b-3a5f1e7c9a10",
    "createdByDisplayName": "Nguyễn Văn An",
    "assignedToUserId": null,
    "assignedToDisplayName": null,
    "createdAt": "2026-11-10T10:00:00.000Z",
    "updatedAt": "2026-11-10T10:00:00.000Z"
  }
}
```

Trường hợp hạn chót đã qua thời điểm hiện tại (`BR-04`, vẫn trả `201` kèm `warnings`):

```json
{
  "data": {
    "id": "d4e5f6a7-4444-4555-8666-777788889999",
    "groupId": "7d2c9a51-6b3e-4f08-8a1d-5e9c2b4f7a33",
    "title": "Rà soát biên bản họp tuần 3",
    "status": "todo",
    "dueAt": "2026-11-08T10:00:00.000Z",
    "createdByUserId": "0b8f6f5e-2c1a-4c7e-9d4b-3a5f1e7c9a10",
    "createdByDisplayName": "Nguyễn Văn An",
    "assignedToUserId": null,
    "assignedToDisplayName": null,
    "createdAt": "2026-11-10T10:05:00.000Z",
    "updatedAt": "2026-11-10T10:05:00.000Z"
  },
  "warnings": [
    {
      "code": "DEADLINE_PASSED",
      "message": "Hạn chót đã qua thời điểm hiện tại",
      "details": [{ "field": "dueAt", "issue": "đã qua" }]
    }
  ]
}
```

**Cảnh báo có thể gặp**

| Mã cảnh báo (`warnings[].code`) | Điều kiện |
| --- | --- |
| `DEADLINE_PASSED` | `dueAt` nhỏ hơn thời điểm hiện tại ở máy chủ (`BR-04`); thẻ vẫn được lưu thành công |

**Lỗi có thể gặp**

| Mã HTTP | error.code | Điều kiện |
| --- | --- | --- |
| 400 | `VALIDATION_ERROR` | `groupId` sai UUID; `title` thiếu, rỗng hoặc chỉ gồm khoảng trắng ("Vui lòng nhập tên thẻ hợp lệ"); `title` vượt quá 200 ký tự ("Tên thẻ không được vượt quá 200 ký tự"); thiếu `dueAt` hoặc sai chuẩn ISO 8601 hậu tố `Z` / chứa `+07:00` / ngày không tồn tại ("Vui lòng chọn đầy đủ ngày và giờ cho hạn chót"); hoặc gửi trường ngoài phạm vi như `status`, `assignedToUserId`, `durationMinutes` |
| 401 | `UNAUTHORIZED` | Chưa đăng nhập hoặc token hết hạn |
| 403 | `FORBIDDEN` | Người gọi không phải thành viên hiện tại của nhóm (`U041` 1a) |
| 404 | `NOT_FOUND` | Không tìm thấy nhóm với `groupId` đã truyền |
| 500 | `INTERNAL_ERROR` | Lỗi máy chủ |

Ghi chú: Thẻ mới luôn nhận `status = "todo"` (`Cần làm`) và `assignedToUserId = null`; không có thời lượng ước tính và không gán mặc định 1 giờ như `tasks` (`BR-04`). Trường `warnings` chỉ có mặt khi `dueAt` đã qua, không bao giờ trả `"warnings": []`.

---

### PATCH /api/groups/{groupId}/cards/{cardId}
Module: TV5 · Story: US-34 · Người viết: Kiên · Trạng thái: Đã làm  
Mô tả: Cập nhật tên và/hoặc hạn chót của một thẻ Kanban hiện có, giữ nguyên cột và người được giao.  
Quyền: Chỉ người tạo thẻ (`createdByUserId`) hoặc Trưởng nhóm hiện tại của nhóm (`role = 'leader'`).

**Tham số đường dẫn và query**

| Tên | Kiểu | Bắt buộc | Mô tả |
| --- | --- | --- | --- |
| `groupId` | `uuid` | Có | (đường dẫn) Mã nhóm chứa thẻ Kanban |
| `cardId` | `uuid` | Có | (đường dẫn) Mã thẻ Kanban cần sửa |

**Nội dung gửi lên (body)**

| Tên | Kiểu | Bắt buộc | Mô tả |
| --- | --- | --- | --- |
| `title` | `string` | Không (cần ít nhất `title` hoặc `dueAt`) | Tên thẻ mới; 1–200 code point sau NFC và cắt khoảng trắng (`BR-08`) |
| `dueAt` | `string` | Không (cần ít nhất `title` hoặc `dueAt`) | Hạn chót mới dạng ISO 8601 UTC hậu tố `Z` (`BR-04`, `BR-07`) |

```json
{
  "title": "Chuẩn bị dữ liệu test cho kịch bản demo 2 (đã chốt)",
  "dueAt": "2026-11-15T10:00:00Z"
}
```

**Kết quả thành công (200)**

```json
{
  "data": {
    "id": "b2c3d4e5-2222-4333-8444-555566667777",
    "groupId": "7d2c9a51-6b3e-4f08-8a1d-5e9c2b4f7a33",
    "title": "Chuẩn bị dữ liệu test cho kịch bản demo 2 (đã chốt)",
    "status": "todo",
    "dueAt": "2026-11-15T10:00:00.000Z",
    "createdByUserId": "0b8f6f5e-2c1a-4c7e-9d4b-3a5f1e7c9a10",
    "createdByDisplayName": "Nguyễn Văn An",
    "assignedToUserId": null,
    "assignedToDisplayName": null,
    "createdAt": "2026-11-10T10:00:00.000Z",
    "updatedAt": "2026-11-10T11:20:00.000Z"
  }
}
```

Nếu `dueAt` của thẻ sau cập nhật nhỏ hơn thời điểm hiện tại (`BR-04`), phản hồi `200` kèm thêm trường `warnings`:

```json
{
  "data": {
    "id": "b2c3d4e5-2222-4333-8444-555566667777",
    "groupId": "7d2c9a51-6b3e-4f08-8a1d-5e9c2b4f7a33",
    "title": "Chuẩn bị dữ liệu test cho kịch bản demo 2 (đã chốt)",
    "status": "todo",
    "dueAt": "2026-11-08T10:00:00.000Z",
    "createdByUserId": "0b8f6f5e-2c1a-4c7e-9d4b-3a5f1e7c9a10",
    "createdByDisplayName": "Nguyễn Văn An",
    "assignedToUserId": null,
    "assignedToDisplayName": null,
    "createdAt": "2026-11-10T10:00:00.000Z",
    "updatedAt": "2026-11-10T11:20:00.000Z"
  },
  "warnings": [
    {
      "code": "DEADLINE_PASSED",
      "message": "Hạn chót đã qua thời điểm hiện tại",
      "details": [{ "field": "dueAt", "issue": "đã qua" }]
    }
  ]
}
```

**Cảnh báo có thể gặp**

| Mã cảnh báo (`warnings[].code`) | Điều kiện |
| --- | --- |
| `DEADLINE_PASSED` | Hạn chót (`dueAt`) của thẻ sau cập nhật nhỏ hơn thời điểm hiện tại (`BR-04`); thẻ vẫn được lưu |

**Lỗi có thể gặp**

| Mã HTTP | error.code | Điều kiện |
| --- | --- | --- |
| 400 | `VALIDATION_ERROR` | `groupId`/`cardId` sai UUID; body rỗng `{}` không chứa `title` lẫn `dueAt`; `title` rỗng/chỉ khoảng trắng/quá 200 ký tự (`BR-08`); `dueAt` bằng `null` hoặc sai định dạng ISO 8601 UTC hậu tố `Z` (`BR-07`); hoặc truyền trường ngoài phạm vi như `status`, `assignedToUserId` |
| 401 | `UNAUTHORIZED` | Chưa đăng nhập hoặc token hết hạn |
| 403 | `FORBIDDEN` | Người gọi không thuộc nhóm, hoặc là thành viên thường không phải người tạo thẻ và không phải Trưởng nhóm (kể cả người đang được giao thẻ, `U046` 1a) |
| 404 | `NOT_FOUND` | Không tìm thấy nhóm `groupId`, hoặc thẻ `cardId` không tồn tại trong nhóm ("Thẻ không còn tồn tại", `U046` 5a) |
| 500 | `INTERNAL_ERROR` | Lỗi máy chủ |

Ghi chú: Chỉ sửa được tên và hạn chót (`U046`); đổi cột dùng `PATCH /api/groups/{groupId}/cards/{cardId}/status`, đổi người được giao dùng `PATCH /api/groups/{groupId}/cards/{cardId}/assignee`. Nếu người tạo thẻ đã rời nhóm (`U007`), thẻ vẫn giữ trên bảng và Trưởng nhóm sửa bình thường (`U046` 1b). Sau khi sửa `dueAt`, frontend cập nhật vị trí thẻ theo thứ tự `dueAt ASC, createdAt ASC, id ASC`.

---

### DELETE /api/groups/{groupId}/cards/{cardId}
Module: TV5 · Story: US-34 · Người viết: Kiên · Trạng thái: Đã làm  
Mô tả: Xóa vĩnh viễn một thẻ Kanban khỏi nhóm.  
Quyền: Chỉ người tạo thẻ (`createdByUserId`) hoặc Trưởng nhóm hiện tại của nhóm (`role = 'leader'`).

**Tham số đường dẫn và query**

| Tên | Kiểu | Bắt buộc | Mô tả |
| --- | --- | --- | --- |
| `groupId` | `uuid` | Có | (đường dẫn) Mã nhóm chứa thẻ Kanban |
| `cardId` | `uuid` | Có | (đường dẫn) Mã thẻ Kanban cần xóa |

**Nội dung gửi lên (body):** Không có.

**Kết quả thành công (204)**

Trả mã HTTP `204 No Content` với body rỗng hoàn toàn (không gửi JSON, không trả `{ "data": null }`).

**Lỗi có thể gặp**

| Mã HTTP | error.code | Điều kiện |
| --- | --- | --- |
| 400 | `VALIDATION_ERROR` | `groupId` hoặc `cardId` không đúng dạng UUID |
| 401 | `UNAUTHORIZED` | Chưa đăng nhập hoặc token hết hạn |
| 403 | `FORBIDDEN` | Người gọi không thuộc nhóm, hoặc là thành viên thường không phải người tạo thẻ và không phải Trưởng nhóm (`U046` 1a) |
| 404 | `NOT_FOUND` | Không tìm thấy nhóm `groupId`, hoặc thẻ `cardId` không tồn tại / đã bị người khác xóa trước đó ("Thẻ không còn tồn tại", `U046` 5a) |
| 500 | `INTERNAL_ERROR` | Lỗi máy chủ |

Ghi chú: Thao tác xóa là xóa thật khỏi CSDL (không có cột `deleted_at`), không khôi phục được. Trên giao diện, luôn mở hộp thoại xác nhận trước khi gọi endpoint này; nếu nhận `404 NOT_FOUND`, frontend hiển thị `"Thẻ không còn tồn tại"` và gọi lại `GET /api/groups/{groupId}/cards` để làm mới bảng (`U046` 1c, 5a).

---

### PATCH /api/groups/{groupId}/cards/{cardId}/status
Module: TV5 · Story: US-30 · Người viết: Kiên · Trạng thái: Đã làm  
Mô tả: Chuyển một thẻ Kanban sang một trong ba cột trạng thái cố định (`Cần làm`, `Đang làm`, `Đã xong`).  
Quyền: Thành viên hiện tại của nhóm (kể cả Trưởng nhóm).

**Tham số đường dẫn và query**

| Tên | Kiểu | Bắt buộc | Mô tả |
| --- | --- | --- | --- |
| `groupId` | `uuid` | Có | (đường dẫn) Mã nhóm chứa thẻ Kanban |
| `cardId` | `uuid` | Có | (đường dẫn) Mã thẻ Kanban cần chuyển cột |

**Nội dung gửi lên (body)**

| Tên | Kiểu | Bắt buộc | Mô tả |
| --- | --- | --- | --- |
| `status` | `string` | Có | Tên mã của cột đích: `"todo"` (Cần làm), `"in_progress"` (Đang làm), hoặc `"done"` (Đã xong) |

```json
{
  "status": "in_progress"
}
```

**Kết quả thành công (200)**

```json
{
  "data": {
    "id": "b2c3d4e5-2222-4333-8444-555566667777",
    "groupId": "7d2c9a51-6b3e-4f08-8a1d-5e9c2b4f7a33",
    "title": "Chuẩn bị dữ liệu test cho kịch bản demo 2",
    "status": "in_progress",
    "dueAt": "2026-11-14T15:00:00.000Z",
    "createdByUserId": "0b8f6f5e-2c1a-4c7e-9d4b-3a5f1e7c9a10",
    "createdByDisplayName": "Nguyễn Văn An",
    "assignedToUserId": null,
    "assignedToDisplayName": null,
    "createdAt": "2026-11-10T10:00:00.000Z",
    "updatedAt": "2026-11-10T12:00:00.000Z"
  }
}
```

**Lỗi có thể gặp**

| Mã HTTP | error.code | Điều kiện |
| --- | --- | --- |
| 400 | `VALIDATION_ERROR` | `groupId`/`cardId` sai UUID; thiếu `status` hoặc `status` không thuộc `["todo", "in_progress", "done"]` |
| 401 | `UNAUTHORIZED` | Chưa đăng nhập hoặc token hết hạn |
| 403 | `FORBIDDEN` | Người gọi không phải thành viên hiện tại của nhóm (`U042` 3b) |
| 404 | `NOT_FOUND` | Không tìm thấy nhóm `groupId`, hoặc thẻ `cardId` đã bị thành viên khác xóa trước khi lưu ("Thẻ không còn tồn tại", `U042` 3c) |
| 500 | `INTERNAL_ERROR` | Lỗi máy chủ |

Ghi chú: Cho phép chuyển theo mọi hướng, kể cả từ `"done"` sang `"in_progress"` hoặc `"todo"` (`U042` 2a). Thao tác lũy đẳng nếu gửi trùng trạng thái hiện tại. Không lưu `position`; thẻ ở cột đích vẫn tự xếp theo `dueAt ASC, createdAt ASC, id ASC`, giữ nguyên `title`, `dueAt` và `assignedToUserId`. Trên điện thoại, giao diện chạm thẻ chọn cột đích gọi cùng endpoint này (không cần kéo thả). Khi gọi lỗi (kể cả mất mạng), frontend hoàn thẻ về cột cũ và báo lỗi (`U042` 3a); nếu đang bật bộ lọc theo người được giao (`U044` 2c), bộ lọc vẫn được giữ nguyên.

---

### PATCH /api/groups/{groupId}/cards/{cardId}/assignee
Module: TV5 · Story: US-31 · Người viết: Kiên · Trạng thái: Đã làm  
Mô tả: Giao thẻ Kanban cho một thành viên hiện tại trong nhóm hoặc bỏ giao thẻ về trạng thái chưa giao.  
Quyền: Chỉ Trưởng nhóm hiện tại của nhóm (`role = 'leader'`).

**Tham số đường dẫn và query**

| Tên | Kiểu | Bắt buộc | Mô tả |
| --- | --- | --- | --- |
| `groupId` | `uuid` | Có | (đường dẫn) Mã nhóm chứa thẻ Kanban |
| `cardId` | `uuid` | Có | (đường dẫn) Mã thẻ Kanban cần giao hoặc bỏ giao |

**Nội dung gửi lên (body)**

| Tên | Kiểu | Bắt buộc | Mô tả |
| --- | --- | --- | --- |
| `assignedToUserId` | `uuid` \| `null` | Có | Mã thành viên hiện tại của nhóm (kể cả chính Trưởng nhóm) để giao thẻ; truyền `null` để bỏ giao thẻ (`U043`) |

```json
{
  "assignedToUserId": "5c1e8d27-9a4b-4e3f-b6d1-2f7a0c8e4b19"
}
```

**Kết quả thành công (200)**

```json
{
  "data": {
    "id": "b2c3d4e5-2222-4333-8444-555566667777",
    "groupId": "7d2c9a51-6b3e-4f08-8a1d-5e9c2b4f7a33",
    "title": "Chuẩn bị dữ liệu test cho kịch bản demo 2",
    "status": "in_progress",
    "dueAt": "2026-11-14T15:00:00.000Z",
    "createdByUserId": "0b8f6f5e-2c1a-4c7e-9d4b-3a5f1e7c9a10",
    "createdByDisplayName": "Nguyễn Văn An",
    "assignedToUserId": "5c1e8d27-9a4b-4e3f-b6d1-2f7a0c8e4b19",
    "assignedToDisplayName": "Trần Thị Bình",
    "createdAt": "2026-11-10T10:00:00.000Z",
    "updatedAt": "2026-11-10T12:15:00.000Z"
  }
}
```

Khi truyền `{ "assignedToUserId": null }`, thẻ trở về chưa giao (`"assignedToUserId": null`, `"assignedToDisplayName": null`).

**Lỗi có thể gặp**

| Mã HTTP | error.code | Điều kiện |
| --- | --- | --- |
| 400 | `VALIDATION_ERROR` | `groupId`/`cardId` sai UUID; body thiếu khóa `assignedToUserId`; hoặc `assignedToUserId` khác `null` nhưng không đúng dạng UUID |
| 401 | `UNAUTHORIZED` | Chưa đăng nhập hoặc token hết hạn |
| 403 | `FORBIDDEN` | Người gọi không thuộc nhóm, hoặc là thành viên thường không phải Trưởng nhóm (`U043` 1a) |
| 404 | `NOT_FOUND` | Không tìm thấy nhóm `groupId`, thẻ `cardId` đã bị xóa ("Thẻ không còn tồn tại", `U043` 4a), hoặc `assignedToUserId` không còn là thành viên trong nhóm ("Thành viên không còn trong nhóm") |
| 500 | `INTERNAL_ERROR` | Lỗi máy chủ |

Ghi chú: Chỉ giao cho tối đa 1 thành viên; giao lại cho người khác sẽ ghi đè người cũ và giữ nguyên `status`, `title`, `dueAt`. Thao tác này không gửi thông báo riêng cho người được giao (`U043`). Trên giao diện, nút giao thẻ chỉ hiện với Trưởng nhóm, và tùy chọn `"Bỏ giao"` chỉ hiện khi thẻ đang có `assignedToUserId` khác `null` (`U043` 3b). Ngoài endpoint này, khi người được giao rời nhóm (`POST /api/groups/{groupId}/leave`), TV1 đặt `assigned_to_user_id = NULL` trong cùng transaction (xem `docs/data-dictionary.md`).

---

### GET /api/statistics/weekly
Module: TV5 · Story: US-33 · Người viết: Kiên · Trạng thái: Đã làm  
Mô tả: Thống kê số phút dự kiến, số phút đã học và phân bổ theo đề tài của sinh viên đang đăng nhập. Truyền `groupId` để lấy thêm tiến độ Kanban trong nhóm.  
Quyền: Chủ tài khoản (Sinh viên đã đăng nhập; chỉ xem dữ liệu cá nhân).

**Tham số đường dẫn và query**

| Tên | Kiểu | Bắt buộc | Mô tả |
| --- | --- | --- | --- |
| `from` | `string` | Không (đi theo cặp với `to`) | (query) Mốc bắt đầu tuần theo ISO 8601 UTC hậu tố `Z`, phải ứng với `00:00:00` Thứ Hai giờ Việt Nam (ví dụ `"2026-11-08T17:00:00Z"` cho Thứ Hai `09/11/2026`); bỏ trống cùng `to` để lấy tuần hiện tại tại `Asia/Ho_Chi_Minh` |
| `to` | `string` | Không (đi theo cặp với `from`) | (query) Mốc kết thúc tuần nửa mở `[from, to)` theo ISO 8601 UTC hậu tố `Z`, ứng với `00:00:00` Thứ Hai kế tiếp giờ Việt Nam (`to` cách `from` đúng 7 ngày) |
| `groupId` | `string` (UUID) | Không | (query) Nhóm dùng để tính tiến độ Kanban. Người gọi phải là thành viên hiện tại. |

**Nội dung gửi lên (body):** Không có.

**Kết quả thành công (200)**

```json
{
  "data": {
    "from": "2026-11-08T17:00:00.000Z",
    "to": "2026-11-15T17:00:00.000Z",
    "totalMinutes": 270,
    "days": [
      { "date": "2026-11-09", "dayOfWeek": 1, "minutes": 90, "plannedMinutes": 90 },
      { "date": "2026-11-10", "dayOfWeek": 2, "minutes": 0, "plannedMinutes": 30 },
      { "date": "2026-11-11", "dayOfWeek": 3, "minutes": 120, "plannedMinutes": 120 },
      { "date": "2026-11-12", "dayOfWeek": 4, "minutes": 0, "plannedMinutes": 30 },
      { "date": "2026-11-13", "dayOfWeek": 5, "minutes": 60, "plannedMinutes": 60 },
      { "date": "2026-11-14", "dayOfWeek": 6, "minutes": 0, "plannedMinutes": 30 },
      { "date": "2026-11-15", "dayOfWeek": 7, "minutes": 0, "plannedMinutes": 30 }
    ],
    "topics": [
      { "taskId": "19bc2851-9c8a-4b0d-92c0-d32dacb3a624", "title": "Ôn tập CSDL", "minutes": 210 },
      { "taskId": null, "title": "Việc đã xóa", "minutes": 60 }
    ],
    "kanban": {
      "groupId": "1f81a19a-a64d-4b1e-b280-78bf06d38f40",
      "personal": { "done": 1, "total": 2 },
      "group": { "done": 3, "total": 5 }
    },
    "focusSummary": {
      "actualFocusMinutes": 115,
      "completedPomodoros": 3,
      "completedSessionsCount": 2,
      "stoppedEarlyCount": 1
    }
  }
}
```

**Lỗi có thể gặp**

| Mã HTTP | error.code | Điều kiện |
| --- | --- | --- |
| 400 | `VALIDATION_ERROR` | Chỉ truyền một trong hai tham số `from`/`to`; chuỗi thời gian có offset `+07:00`, thiếu `Z` hoặc ngày không tồn tại (`BR-07`); `to <= from` hoặc `[from, to)` không phải đúng trọn một tuần Thứ Hai đến Chủ Nhật theo giờ Việt Nam; hoặc `from` nằm ở tuần tương lai (`U045` 5a); `groupId` sai định dạng hoặc được truyền nhiều lần |
| 401 | `UNAUTHORIZED` | Chưa đăng nhập hoặc token hết hạn |
| 403 | `FORBIDDEN` | Nhóm được yêu cầu không thuộc danh sách nhóm hiện tại của người gọi |
| 500 | `INTERNAL_ERROR` | Lỗi máy chủ |

Ghi chú:
- Thời lượng thực tế lấy từ bảng `study_slots` (TV3) của chính `userId` trong JWT (`BR-02`), chỉ cộng các khung đã đánh dấu học xong (`"Đã học"` theo `U024` / `US-22`, bao gồm cả khung giờ bù `"Đã học"`). Khung đang chờ chấp nhận và khung mang nhãn `"Đã xếp"`, `"Bỏ lỡ"`, `"Cần xếp lại"` bị bỏ qua (`U045` 2b).
- `days[].plannedMinutes` gồm các khung còn lưu với trạng thái `scheduled`, `studied`, và các khung `missed` chưa có buổi bù đã xác nhận (liên kết qua `schedule_proposals.missed_slot_id` với `kind = 'makeup'` hoặc `replaces_slot_id` ở trạng thái `scheduled`, `studied`, `missed`). Khi đã xác nhận buổi bù, khung `missed` gốc bị loại để không cộng trùng giờ dự kiến; buổi bù tính vào ngày bắt đầu của chính nó. Khung chưa xác nhận (`proposed`) bị loại.
- `topics` chỉ gồm các khung `studied`, gom theo việc cần làm cá nhân (`tasks.id`, vì bảng `tasks` không có cột môn học riêng; giao diện gọi nhóm này là đề tài học). Phiên không còn việc gốc vào mục "Việc đã xóa" (`taskId: null`). Tên và thời lượng của phiên luôn thuộc riêng tài khoản đang đăng nhập.
- `kanban` là `null` khi không truyền `groupId`. Khi có nhóm, `total` đếm các thẻ còn tồn tại có hạn chót trong `[from, to)`, còn `done` đếm số thẻ trong đó có trạng thái hiện tại `done`. `personal` chỉ tính thẻ đang giao cho người gọi. `group` tính mọi thẻ trong nhóm, gồm cả thẻ chưa giao. Khi `total = 0`, giao diện báo không có thẻ đến hạn. Kanban tuần cũ phản ánh trạng thái hiện tại của các thẻ trong tuần đó.
- Khoảng lọc áp dụng `starts_at >= from AND starts_at < to` (`BR-07`), sau đó quy đổi `starts_at` sang ngày theo `Asia/Ho_Chi_Minh` (`UTC+7`) để gom vào `days`:
  - Khung bắt đầu lúc `06:30` Thứ Hai `09/11/2026` giờ VN (lưu `2026-11-08T23:30:00.000Z` UTC) được tính vào Thứ Hai `2026-11-09` trong tuần `09/11–15/11/2026` (`U045` 2c).
  - Khung kéo dài qua nửa đêm (ví dụ `23:00` Chủ Nhật đến `01:00` Thứ Hai, `120` phút) được cộng toàn bộ `120` phút vào ngày Chủ Nhật chứa `starts_at`, không tách sang Thứ Hai (`U045` 2d).
- Mảng `days` luôn trả đủ 7 ngày (ngày không có buổi học có `minutes: 0`). Nếu cả tuần có `totalMinutes: 0`, frontend hiển thị `0 giờ` thực tế kèm thông báo phù hợp với số liệu dự kiến (`U045` 2a, `A4`), và vô hiệu hóa nút `"Tuần sau"` khi đang xem tuần hiện tại (`U045` 5a).
- `focusSummary` (bổ sung từ v1.2.0): tổng hợp riêng từ bảng `focus_sessions` của chính `userId` trong khoảng `[from, to)` theo `started_at >= from AND started_at < to` (`00:00:00` Thứ Hai `UTC+7`): `actualFocusMinutes` và `completedPomodoros` cộng các phiên `completed` và `stopped_early`; `completedSessionsCount` đếm phiên `completed`; `stoppedEarlyCount` đếm phiên `stopped_early` (loại `running`, `paused`, `abandoned`). Không cộng `focus_sessions` vào `totalMinutes` hay `days[].minutes` của `US-33`.

---

### Xác nhận liên module và lưu ý cho người review

1. **Xác nhận quyết định `study_slots.task_id = NULL` (từ `#57` và PR `#83`):** Kiên xác nhận đồng ý giữ nguyên CSDL không lưu thêm cột tên việc trên `study_slots`; `GET /api/statistics/weekly` (`US-33`, `U045`) vẫn tính các khung đã học có `task_id IS NULL`. Khi phân bổ theo đề tài, nhóm này hiển thị là "Việc đã xóa".
2. **Tham chiếu mã trạng thái bảng `study_slots` (`#63`):** Khi TV3 (Nhi) điền bảng `study_slots` ở `#63`, hàm truy vấn của `GET /api/statistics/weekly` sẽ khớp đúng mã chuỗi snake_case ứng với nhãn `"Đã học"` đã chốt tại đó.

---

### Sơ đồ tuần tự TV5

> Các sơ đồ tuần tự dưới đây được xây dựng theo đúng quy ước chung (5 cột cố định, `autonumber`, rẽ nhánh `alt`/`else`, gắn nhãn `Note BR-xx`, không chứa dấu chấm phẩy hoặc dấu thăng), phản ánh mô hình Kanban 3 cột cố định (không dùng `position`) và cơ chế tổng hợp giờ học tuần từ `study_slots` đã chốt tại PR #87.

#### 1. Tạo thẻ Kanban mới (`U041`)

Sơ đồ mô tả quy trình thành viên nhóm tạo thẻ công việc mới: kiểm tra quyền thành viên nhóm, xác thực độ dài tên thẻ theo `BR-08` (1..200 ký tự sau khi chuẩn hóa NFC và cắt khoảng trắng), kiểm tra hạn chót theo `BR-04` và `BR-07` (trả kèm cảnh báo `DEADLINE_PASSED` nếu hạn chót đã qua), lưu thẻ vào cột `Cần làm` (`todo`) với `assigned_to_user_id = NULL`, và tự động sắp xếp theo `due_at ASC, created_at ASC`.

```mermaid
%%{init: {'theme': 'neutral'}}%%
sequenceDiagram
    autonumber
    actor TVN as Thành viên nhóm
    participant FE as Frontend
    participant API as API
    participant SVC as Service
    participant DB as CSDL

    TVN->>FE: Nhập tên thẻ, chọn hạn chót và bấm Tạo thẻ
    FE->>API: POST /api/groups/{groupId}/cards (title, dueAt)
    API->>API: Xác thực JWT và kiểm tra định dạng dữ liệu đầu vào
    alt Chưa đăng nhập hoặc token hết hạn
        API-->>FE: 401 UNAUTHORIZED
        FE-->>TVN: Yêu cầu đăng nhập lại
    else Token hợp lệ
        API->>SVC: Yêu cầu tạo thẻ mới (userId, groupId, title, dueAt)
        SVC->>DB: Kiểm tra tư cách thành viên nhóm của userId
        DB-->>SVC: Kết quả kiểm tra thành viên
        alt Người dùng không thuộc nhóm
            SVC-->>API: Lỗi không đủ quyền (FORBIDDEN)
            API-->>FE: 403 FORBIDDEN
            FE-->>TVN: Hiển thị thông báo không có quyền tạo thẻ trong nhóm
        else Tên thẻ hoặc hạn chót không hợp lệ
            Note over SVC: BR-08 - Chuẩn hóa NFC, cắt khoảng trắng, đếm 1 đến 200 code point. BR-07 - Hạn chót định dạng UTC
            SVC-->>API: Lỗi dữ liệu không hợp lệ (VALIDATION_ERROR)
            API-->>FE: 400 VALIDATION_ERROR
            FE-->>TVN: Báo lỗi tại trường nhập (tên rỗng hoặc quá 200 ký tự / thiếu ngày giờ)
        else Dữ liệu hợp lệ
            Note over SVC: BR-04 - Hạn chót đã qua vẫn cho lưu nhưng thêm cảnh báo DEADLINE_PASSED
            SVC->>DB: INSERT INTO kanban_cards (group_id, title, status='todo', due_at, created_by_user_id)
            DB-->>SVC: Bản ghi thẻ mới đã lưu (id, status='todo', assigned_to_user_id=NULL)
            SVC-->>API: Dữ liệu thẻ KanbanCard kèm warnings nếu quá hạn
            API-->>FE: 201 CREATED { data, warnings }
            FE-->>TVN: Hiển thị thẻ mới ở cột Cần làm, tự sắp xếp theo dueAt tăng dần
        end
    end
```

#### 2. Chuyển cột trạng thái (`U042`) và Giao / Bỏ giao thẻ (`U043`)

Sơ đồ thể hiện 2 thao tác nghiệp vụ cốt lõi trên bảng Kanban 3 cột:
- **Chuyển cột (`U042`):** Mọi thành viên nhóm có thể chuyển thẻ qua lại giữa 3 cột cố định (`todo`, `in_progress`, `done`). CSDL cập nhật `status`, không lưu vị trí `position`, frontend tự động sắp xếp lại danh sách thẻ theo `dueAt` tăng dần.
- **Giao / Bỏ giao thẻ (`U043`):** Phân quyền nghiêm ngặt theo vai trò — **chỉ Trưởng nhóm** mới có quyền giao hoặc bỏ giao thẻ (`assigned_to_user_id`), thành viên thường gọi sẽ bị từ chối với lỗi `403 FORBIDDEN`. Xử lý rẽ nhánh người nhận không còn trong nhóm với lỗi `404 NOT_FOUND` (chỉ kiểm tra thành viên khi giao việc cho người khác, bỏ giao thẻ `assignedToUserId = null` không cần kiểm tra).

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
    Note over TVN,DB: Thao tác 1 - Chuyển cột trạng thái (U042)
    TVN->>FE: Kéo hoặc chọn chuyển cột đích (todo, in_progress, done)
    FE->>API: PATCH /api/groups/{groupId}/cards/{cardId}/status (status)
    API->>API: Xác thực JWT và kiểm tra dữ liệu đầu vào
    alt Chưa đăng nhập hoặc token hết hạn
        API-->>FE: 401 UNAUTHORIZED
        FE-->>TVN: Yêu cầu đăng nhập lại
    else Token hợp lệ
        API->>SVC: Yêu cầu chuyển trạng thái thẻ (userId, groupId, cardId, status)
        SVC->>DB: Kiểm tra quyền thành viên và kiểm tra thẻ tồn tại trong group
        DB-->>SVC: Thông tin thẻ và quyền thành viên
        alt Người dùng không thuộc nhóm
            SVC-->>API: Lỗi từ chối quyền (FORBIDDEN)
            API-->>FE: 403 FORBIDDEN
            FE-->>TVN: Báo lỗi không có quyền và trả thẻ về vị trí cũ
        else Thẻ không tồn tại hoặc đã bị xóa
            SVC-->>API: Thẻ không tồn tại (NOT_FOUND)
            API-->>FE: 404 NOT_FOUND
            FE-->>TVN: Thông báo thẻ không còn tồn tại và làm mới bảng
        else Chuyển cột hợp lệ
            Note over SVC,DB: Bản 3 cột cố định không cập nhật position. Cho phép chuyển mọi hướng giữa 3 cột
            SVC->>DB: UPDATE kanban_cards SET status = newStatus, updated_at = now()
            DB-->>SVC: Cập nhật thành công
            SVC-->>API: Trả về thẻ sau cập nhật
            API-->>FE: 200 OK { data }
            FE-->>TVN: Hiển thị thẻ tại cột đích, tự sắp xếp theo dueAt tăng dần
        end
    end
    end

    rect rgb(255, 250, 245)
    Note over TN,DB: Thao tác 2 - Giao hoặc bỏ giao thẻ (U043)
    TN->>FE: Chọn thành viên được giao (hoặc chọn Bỏ giao)
    FE->>API: PATCH /api/groups/{groupId}/cards/{cardId}/assignee (assignedToUserId)
    API->>API: Xác thực JWT và kiểm tra định dạng dữ liệu đầu vào
    alt Chưa đăng nhập hoặc token hết hạn
        API-->>FE: 401 UNAUTHORIZED
        FE-->>TN: Yêu cầu đăng nhập lại
    else Token hợp lệ
        API->>SVC: Yêu cầu giao hoặc bỏ giao thẻ (userId, groupId, cardId, assignedToUserId)
        SVC->>DB: Kiểm tra vai trò người gọi (và tư cách thành viên người nhận nếu assignedToUserId != null)
        DB-->>SVC: Vai trò của người gọi và danh sách thành viên nhóm
        alt Người gọi không phải Trưởng nhóm
            SVC-->>API: Lỗi quyền trưởng nhóm (FORBIDDEN)
            API-->>FE: 403 FORBIDDEN
            FE-->>TN: Hiển thị thông báo chỉ Trưởng nhóm mới có quyền giao việc
        else Người nhận không còn thuộc nhóm (khi assignedToUserId != null)
            SVC-->>API: Thành viên không tồn tại trong nhóm (NOT_FOUND)
            API-->>FE: 404 NOT_FOUND
            FE-->>TN: Báo lỗi thành viên đã rời nhóm và cập nhật danh sách chọn
        else Hợp lệ (giao thẻ hoặc bỏ giao thẻ với assignedToUserId = null)
            SVC->>DB: UPDATE kanban_cards SET assigned_to_user_id = assignedToUserId, updated_at = now()
            DB-->>SVC: Lưu người được giao thành công
            SVC-->>API: Trả về thẻ đã cập nhật người nhận
            API-->>FE: 200 OK { data }
            FE-->>TN: Cập nhật tên người được giao trên thẻ (hoặc chuyển về Chưa giao)
        end
    end
    end
```

#### 3. Xem thống kê giờ học theo tuần (`U045`)

Sơ đồ thể hiện luồng truy vấn số giờ học cá nhân theo tuần từ bảng `study_slots` (TV3): chỉ cộng các khung giờ có trạng thái `studied` (nhãn giao diện "Đã học"), quy đổi `starts_at` sang múi giờ Việt Nam (`Asia/Ho_Chi_Minh`, `UTC+7`), tính cả các khung giờ học có `task_id = NULL` (việc gốc đã bị xóa theo `#57` và PR #83) và không chia theo môn học.

```mermaid
%%{init: {'theme': 'neutral'}}%%
sequenceDiagram
    autonumber
    actor ND as Sinh viên
    participant FE as Frontend
    participant API as API
    participant SVC as Service
    participant DB as CSDL

    ND->>FE: Mở trang Thống kê hoặc bấm chuyển tuần xem
    FE->>API: GET /api/statistics/weekly?from=...&to=...
    API->>API: Xác thực JWT của sinh viên
    alt Chưa đăng nhập hoặc token hết hạn
        API-->>FE: 401 UNAUTHORIZED
        FE-->>ND: Yêu cầu đăng nhập lại
    else Tuần không hợp lệ hoặc xem tuần tương lai
        API-->>FE: 400 VALIDATION_ERROR
        FE-->>ND: Hiển thị thông báo khoảng thời gian không hợp lệ hoặc tuần tương lai
    else Khoảng thời gian hợp lệ
        API->>SVC: Yêu cầu lấy thống kê tuần (userId, from, to)
        SVC->>SVC: Xác định tuần [from, to) theo múi giờ Asia/Ho_Chi_Minh (UTC+7, từ Thứ Hai đến Chủ Nhật)
        Note over SVC,DB: BR-02, BR-07 - Chỉ đọc study_slots của chính userId. Lọc trạng thái studied (nhãn Đã học), tính cả task_id là NULL
        SVC->>DB: SELECT starts_at, ends_at FROM study_slots WHERE user_id = userId AND status = 'studied' AND starts_at >= from AND starts_at < to
        DB-->>SVC: Danh sách các khung giờ học hoàn thành
        Note over SVC: Quy đổi starts_at sang ngày VN, tính trọn thời lượng vào ngày bắt đầu và tổng hợp 7 ngày
        SVC-->>API: Trả về WeeklyStatistics (totalMinutes, danh sách 7 ngày Thứ Hai đến Chủ Nhật)
        API-->>FE: 200 OK { data }
        FE-->>ND: Hiển thị tổng số giờ học tuần và biểu đồ cột theo dạng X giờ Y phút
    end
```

<!-- TV5:END -->

---

## Sơ đồ tuần tự mẫu

> Mọi sơ đồ tuần tự của nhóm viết bằng Mermaid trong khối ```` ```mermaid ````, theo quy ước ở danh sách dưới. Sơ đồ của từng module đặt ở vùng của module đó (hoặc file riêng trong `docs/`), lấy sơ đồ này làm mẫu.

Quy ước trình bày sơ đồ tuần tự (Sequence Diagram):
- Giữ cố định thứ tự 5 cột từ trái sang phải: `Tác nhân` → `Frontend` → `API` → `Service` → `CSDL`.
- Quy ước đặt mã viết tắt cho tác nhân (`actor`): `ND` (Người dùng / Sinh viên), `TVN` (Thành viên nhóm), `TN` (Trưởng nhóm), `NTH` (Người tổ chức họp – gồm Trưởng nhóm hoặc Thành viên nhóm được ủy quyền), hoặc tác nhân hệ thống `Timer` (`Bộ hẹn giờ` cho U035).
- Bật `autonumber`, dùng khối `alt`/`else` cho rẽ nhánh kiểm tra điều kiện/lỗi và dùng `Note` để gắn mã quy tắc nghiệp vụ (`BR-xx`). Không dùng dấu `;` hoặc `#` trong nhãn thông điệp để tránh lỗi parser của Mermaid trên GitHub.

```mermaid
%%{init: {'theme': 'neutral'}}%%
sequenceDiagram
    autonumber
    actor NTH as Người tổ chức họp
    participant FE as Frontend
    participant API as API
    participant SVC as Service
    participant DB as CSDL

    NTH->>FE: Chọn tuần, thời lượng (mặc định 60 phút) và bấm Tìm giờ họp
    FE->>API: POST /api/groups/{groupId}/meeting-slots/search
    API->>API: Xác thực JWT và kiểm tra định dạng dữ liệu đầu vào
    API->>SVC: Yêu cầu tìm giờ họp chung (userId, groupId, from, to, durationMinutes)
    SVC->>DB: Truy vấn tư cách thành viên, quyền tổ chức họp (U036) và số lượng thành viên nhóm
    DB-->>SVC: Thông tin nhóm, danh sách thành viên và quyền của userId
    alt Không thuộc nhóm hoặc không phải Người tổ chức họp
        SVC-->>API: Lỗi không đủ quyền (FORBIDDEN)
        API-->>FE: 403 FORBIDDEN
        FE-->>NTH: Hiển thị thông báo không có quyền tìm giờ họp
    else Nhóm có ít hơn 2 thành viên hoặc khoảng thời gian không hợp lệ
        SVC-->>API: Lỗi dữ liệu nghiệp vụ (VALIDATION_ERROR)
        API-->>FE: 400 VALIDATION_ERROR
        FE-->>NTH: Hiển thị thông báo yêu cầu nhóm tối thiểu 2 thành viên / chọn lại tuần
    else Đủ điều kiện tìm giờ họp
        Note over SVC,DB: BR-02 - Chỉ đọc starts_at, ends_at của fixed_events, không đọc title/tasks/study_slots
        SVC->>DB: Lấy user_id, starts_at, ends_at của fixed_events thuộc các thành viên, giao với khoảng from đến to
        DB-->>SVC: Danh sách khoảng bận (UTC) của các thành viên
        Note over SVC: BR-01, BR-07 - Hợp nhất khoảng bận nửa mở [starts_at, ends_at) trong khung 07:00-22:00 giờ VN
        SVC-->>API: Kết quả khung giờ rảnh (allFreeSlots / tối đa 10 partialSlots) kèm warnings nếu có
        API-->>FE: 200 OK { data, warnings }
        FE-->>NTH: Hiển thị danh sách khung giờ họp gợi ý và cảnh báo (nếu có)
    end
```
