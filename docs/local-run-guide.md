# Hướng dẫn vận hành bản chạy cục bộ và bộ dữ liệu demo dự phòng - StudySync

Tài liệu dành cho người vận hành, kiểm thử viên và thành viên trình diễn để tự cài đặt StudySync từ bản checkout sạch, khởi chạy đủ 5 phân hệ trên máy cục bộ, kiểm chứng hai tình huống trình diễn (theo Issue #257 và dữ liệu giả của Issue #258) và khôi phục bộ dữ liệu demo về trạng thái ban đầu một cách an toàn.

- **Hướng dẫn sử dụng ứng dụng (5 phân hệ và 2 tình huống):** [docs/user-guide.md](./user-guide.md)
- **Tài liệu triển khai Staging:** [docs/deployment.md](./deployment.md)
- **Bộ dữ liệu mẫu M4 đối chiếu:** [samples/demo-m4/README.md](../samples/demo-m4/README.md)
- **Bộ tệp kiểm thử nhập lịch:** [samples/import/](../samples/import/)

---

## 1. Yêu cầu môi trường và phiên bản được hỗ trợ

Bảng 1.1: Phiên bản phần mềm yêu cầu cho bản chạy cục bộ

| Thành phần | Phiên bản yêu cầu | Phiên bản đã kiểm chứng thực tế | Ghi chú kỹ thuật |
| :--- | :--- | :--- | :--- |
| **Node.js** | Theo tệp `.nvmrc`: **Node.js 24** (`engines`: `>= 22.12`) | `v24.14.1` (`npm 11.11.0`) | Dùng `nvm use` (macOS/Linux) hoặc cài trực tiếp Node 24 LTS (Windows). |
| **PostgreSQL** | **`PostgreSQL >= 14`** (mã hóa `UTF8`) | `PostgreSQL 16.16` (cục bộ / tương thích bản 15, 16, 17, 18) | Hàm `gen_random_uuid()` tích hợp sẵn từ bản 13 nên không cần cài thêm extension ngoài. |
| **Git** | Phiên bản ổn định hiện hành | Git for Windows | Dùng để clone mã nguồn và kiểm tra mã băm SHA cam kết. |

---

## 2. Quy trình cài đặt và khởi chạy từ checkout sạch

Thực hiện tuần tự đúng 8 bước dưới đây trên thư mục mới hoàn toàn.

### Bước 1: Clone mã nguồn và chọn đúng phiên bản Node.js

```bash
git clone https://github.com/NMCNPM-StudySync/StudySync.git
cd StudySync
cat .nvmrc      # Kết quả: 24
node -v         # Kỳ vọng: v24.x.x (tối thiểu >= 22.12)
```

### Bước 2: Tạo cơ sở dữ liệu (CSDL) demo cục bộ `studysync_demo`

Tạo riêng một CSDL cục bộ có tên kết thúc bằng `_demo` (bắt buộc để script seed/reset nhận diện đúng CSDL demo và không đụng vào CSDL phát triển `studysync`, CSDL kiểm thử tích hợp `studysync_test` hoặc CSDL đám mây Supabase).

- **Cách A - Dùng Docker (khuyến nghị, chạy giống nhau trên Windows / macOS / Linux):**
  ```bash
  docker run --name studysync-pg-demo -d -p 5432:5432 \
    -e POSTGRES_USER=postgres \
    -e POSTGRES_PASSWORD=postgres \
    -e POSTGRES_DB=studysync_demo \
    postgres:16
  ```
- **Cách B - PostgreSQL cài trực tiếp trên máy:**
  ```bash
  createdb -U postgres -E UTF8 studysync_demo
  ```
- **Cách C - PostgreSQL cài trong WSL2 (Windows + Ubuntu):**
  ```powershell
  wsl -d Ubuntu-24.04 -u root -- service postgresql start
  wsl -d Ubuntu-24.04 -u postgres -- createdb -E UTF8 studysync_demo
  ```
  *(Lưu ý trên Windows: WSL2 tự ngủ khi không còn tiến trình nào chạy trong phiên Linux. Nếu chạy ứng dụng từ PowerShell Windows, giữ một cửa sổ WSL mở hoặc bật dịch vụ PostgreSQL cài trực tiếp / Docker Desktop để tránh mất kết nối cổng `5432`.)*

### Bước 3: Cài đặt Backend từ lockfile và cấu hình `backend/.env`

```bash
cd backend
npm ci
cp .env.example .env    # Windows PowerShell: Copy-Item .env.example .env
```

Sinh khóa `JWT_SECRET` riêng cho máy cục bộ (dài tối thiểu 32 ký tự):

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Mở tệp `backend/.env` và thay bằng cấu hình cục bộ an toàn bên dưới (thay `<user>`, `<password>` theo PostgreSQL máy bạn và dán chuỗi vừa sinh vào `JWT_SECRET`):

```dotenv
PORT=3000
NODE_ENV=development

# Trỏ cả DATABASE_URL và DIRECT_URL về CSDL demo cục bộ studysync_demo
DATABASE_URL=postgresql://<user>:<password>@localhost:5432/studysync_demo
DIRECT_URL=postgresql://<user>:<password>@localhost:5432/studysync_demo
PGSSLMODE=disable

JWT_SECRET=<chuoi_ngau_nhien_64_ky_tu_hex_vua_sinh>
JWT_EXPIRES_IN=7d
CORS_ORIGIN=http://localhost:5173
APP_TIMEZONE=Asia/Ho_Chi_Minh
MAX_IMPORT_FILE_MB=5
REMINDER_POLL_SECONDS=60

# Nới giới hạn đăng nhập cục bộ để thuận tiện chuyển đổi giữa 5 tài khoản demo
AUTH_RATE_LIMIT_REGISTER_MAX=100
AUTH_RATE_LIMIT_REGISTER_WINDOW_MS=3600000
AUTH_RATE_LIMIT_LOGIN_MAX=100
AUTH_RATE_LIMIT_LOGIN_WINDOW_MS=900000

# Bắt buộc cho script demo:seed / demo:reset / demo:verify (chỉ chấp nhận localhost + hậu tố _demo)
DEMO_DATABASE_URL=postgresql://<user>:<password>@localhost:5432/studysync_demo
DEMO_USER_PASSWORD=StudySyncDemo2026!
```

Bảng 2.1: Tóm tắt các biến môi trường chính cho bản chạy cục bộ

| Tệp cấu hình | Tên biến | Ví dụ an toàn cho cục bộ | Ý nghĩa |
| :--- | :--- | :--- | :--- |
| `backend/.env` | `DATABASE_URL` | `postgresql://<user>:<password>@localhost:5432/studysync_demo` | Chuỗi kết nối PostgreSQL cục bộ cho Express runtime. |
| `backend/.env` | `DIRECT_URL` | `postgresql://<user>:<password>@localhost:5432/studysync_demo` | Chuỗi kết nối dùng cho `npm run migrate:up`. Bắt buộc trỏ về `studysync_demo` để tránh chạy nhầm lên Supabase. |
| `backend/.env` | `PGSSLMODE` | `disable` | Tắt SSL cho PostgreSQL cục bộ chưa bật chứng chỉ TLS (mẫu `.env.example` mặc định là `require` cho Supabase). |
| `backend/.env` | `JWT_SECRET` | `<64 ký tự hex tự sinh>` | Khóa ký token JWT cục bộ; không dùng chung khóa Staging/Production. |
| `backend/.env` | `CORS_ORIGIN` | `http://localhost:5173` | Cho phép giao diện cục bộ gọi Giao diện lập trình ứng dụng (API) backend. |
| `backend/.env` | `DEMO_DATABASE_URL` | `postgresql://<user>:<password>@localhost:5432/studysync_demo` | Chuỗi kết nối riêng cho script seed/reset demo; không tự lấy `DATABASE_URL`. |
| `backend/.env` | `DEMO_USER_PASSWORD` | `StudySyncDemo2026!` | Mật khẩu dùng chung cho 5 tài khoản giả ở máy cục bộ (không dùng cho Staging/Production). |
| `backend/.env` | `AUTH_RATE_LIMIT_LOGIN_MAX` | `100` | Nới giới hạn lượt đăng nhập trong 15 phút (mặc định là `10`) khi trình diễn nhiều tài khoản trên cùng máy. |
| `frontend/.env` | `VITE_API_URL` | `http://localhost:3000/api` | Địa chỉ gốc của backend cục bộ. |
| `frontend/.env` | `VITE_USE_MOCK` | `false` | Tắt chế độ dữ liệu giả lập cục bộ của TV3 để gọi API thật. |

> **Cảnh báo bảo mật:** Không commit tệp `.env` lên kho mã nguồn Git (`.env` đã nằm trong `.gitignore`).

### Bước 4: Chạy migration tạo đủ 16 bảng trên `studysync_demo`

Tại thư mục `backend/`:

```bash
npm run migrate:up
```

*(Nếu tệp `backend/.env` hiện tại đang giữ chuỗi kết nối Supabase và không muốn sửa trực tiếp khi thử nghiệm, có thể ghi đè ngay trên phiên dòng lệnh: Linux/macOS/Git Bash dùng `PGSSLMODE=disable DIRECT_URL="postgresql://<user>:<password>@localhost:5432/studysync_demo" npm run migrate:up`; Windows PowerShell dùng `$env:PGSSLMODE="disable"; $env:DIRECT_URL="postgresql://<user>:<password>@localhost:5432/studysync_demo"; npm run migrate:up`.)*

Kết quả kỳ vọng: chạy đủ 5 tệp migration (`init-tv1-tables`, `create-remaining-tables`, `create-notifications-table`, `add-user-profile-and-token-version`, `add-auth-oauth-and-tokens`) và kết thúc với dòng `Migrations complete!`.

### Bước 5: Nạp dữ liệu demo và kiểm chứng khôi phục về điểm đầu

Tại thư mục `backend/`:

```bash
# Lần 1: Nạp bộ dữ liệu demo ban đầu và sinh 4 tệp mẫu .ics/.csv theo tuần hiện tại
npm run demo:seed

# Lần 2: Chạy lại chế độ khôi phục để xác nhận tính lũy đẳng (không trùng bản ghi)
npm run demo:reset

# Kiểm tra chỉ đọc bất kỳ lúc nào (không ghi vào CSDL)
npm run demo:verify
```

Kết quả kỳ vọng ở cả 3 lệnh: in rõ `CSDL cục bộ: postgresql://***@localhost:5432/studysync_demo` và `Trạng thái đối chiếu: ĐẠT (khớp 100% bảng trạng thái ban đầu)`.

### Bước 6: Cài đặt Frontend từ lockfile và cấu hình `frontend/.env`

Mở cửa sổ dòng lệnh thứ hai tại thư mục gốc `StudySync/`:

```bash
cd frontend
npm ci
cp .env.example .env    # Windows PowerShell: Copy-Item .env.example .env
```

Kiểm tra nội dung `frontend/.env` khớp đúng:

```dotenv
VITE_API_URL=http://localhost:3000/api
VITE_USE_MOCK=false
```

### Bước 7: Khởi động Backend và Frontend

- **Cửa sổ 1 (`StudySync/backend`):**
  ```bash
  npm run dev
  ```
  Kỳ vọng log: `Backend chạy tại http://localhost:3000 (development)`.
- **Cửa sổ 2 (`StudySync/frontend`):**
  ```bash
  npm run dev
  ```
  Kỳ vọng log: `VITE v8.x ready in ~300 ms` và đường dẫn `http://localhost:5173/`.

Bảng 2.2: Thời gian cài đặt và khởi động đo thực tế từ bản checkout sạch (Windows, Node `v24.14.1`, PostgreSQL `16.16` cục bộ, ngày 18/12/2026)

| Bước thao tác | Lệnh thực tế | Thời gian đo được | Trạng thái |
| :--- | :--- | :---: | :---: |
| Cài đặt thư viện backend | `cd backend && npm ci` | `57,3 giây` | Đạt (`exit 0`) |
| Chạy migration lên `studysync_demo` | `npm run migrate:up` | `2,1 giây` | Đạt (`exit 0`) |
| Nạp dữ liệu demo lần 1 | `npm run demo:seed` | `1,02 giây` (`171 ms` tác vụ DB + xuất tệp) | Đạt (`exit 0`) |
| Khôi phục dữ liệu demo lần 2 | `npm run demo:reset` | `1,00 giây` (`168 ms` tác vụ DB + xuất tệp) | Đạt (`exit 0`) |
| Kiểm tra chỉ đọc CSDL demo | `npm run demo:verify` | `54 ms` | Đạt (`exit 0`) |
| Cài đặt thư viện frontend | `cd frontend && npm ci` | `14,5 giây` | Đạt (`exit 0`) |
| Khởi động máy chủ backend | `cd backend && npm run dev` | `< 2 giây` | Sẵn sàng tại `http://localhost:3000` |
| Khởi động máy chủ frontend | `cd frontend && npm run dev` | `0,30 giây` (`304 ms`) | Sẵn sàng tại `http://localhost:5173` |

### Bước 8: Xác minh kết nối và cách nhận biết đang dùng đúng CSDL demo cục bộ

Kiểm tra đủ 4 dấu hiệu sau để chắc chắn ứng dụng đang chạy hoàn toàn trên `studysync_demo` cục bộ (không trỏ nhầm về Supabase hay Staging):

1. **Kiểm tra sức khỏe Backend:**
   ```bash
   curl -i http://localhost:3000/health
   # Windows PowerShell: Invoke-RestMethod http://localhost:3000/health
   ```
   Phản hồi kỳ vọng: HTTP `200 OK`, nội dung JSON `{"status":"ok","database":"connected","time":"..."}`.
2. **Xác nhận định danh CSDL qua script chỉ đọc:** Chạy `npm run demo:verify` trong `backend/`. Script truy vấn trực tiếp `SELECT current_database()` từ PostgreSQL và đối chiếu phải kết thúc bằng `_demo` (`studysync_demo`), đồng thời khớp 100% số lượng bản ghi ban đầu.
3. **Xác nhận trực tiếp bằng `psql` (tùy chọn):**
   ```bash
   psql "postgresql://<user>:<password>@localhost:5432/studysync_demo" -c "SELECT current_database(), inet_server_addr(), inet_server_port();"
   ```
   Kết quả kỳ vọng: `current_database = studysync_demo`, địa chỉ `127.0.0.1` (hoặc `::1`), cổng `5432`.
4. **Xác nhận phía trình duyệt:** Mở `http://localhost:5173/login`, mở DevTools -> thẻ `Network`, đăng nhập tài khoản `demo.m4.leader@studysync-demo.example.com` và kiểm tra yêu cầu `POST /api/auth/login` có `Request URL` là `http://localhost:3000/api/auth/login` (không phải `studysync-backend-staging.onrender.com`).

---

## 3. Bộ dữ liệu demo cục bộ, bảng trạng thái ban đầu và cơ chế đặt ngày tương đối

### 3.1. Danh sách 5 tài khoản giả và 2 nhóm mẫu (tái sử dụng từ Issue #258)

Toàn bộ tài khoản, họ tên, địa chỉ email (`@studysync-demo.example.com`), lịch học, ca làm thêm và sự kiện cá nhân là dữ liệu giả lập 100%, không chứa dữ liệu thật của sinh viên. Mật khẩu cục bộ đọc từ `DEMO_USER_PASSWORD` trong `backend/.env` (mặc định cục bộ: `StudySyncDemo2026!`).

Bảng 3.1: Danh sách 5 tài khoản giả lập trong CSDL `studysync_demo`

| STT | Vai trò | Họ tên hiển thị | Email đăng nhập | Dữ liệu cố định ban đầu sau khi seed |
| :---: | :--- | :--- | :--- | :--- |
| 1 | Trưởng nhóm (`leader`, quyền tổ chức họp) | Nguyễn Minh Quân | `demo.m4.leader@studysync-demo.example.com` | 4 sự kiện tuần `W1` (gồm sự kiện riêng tư `Khám nha sĩ riêng tư của Quân`), 2 việc cần làm, 2 buổi `Đã học` (`120 phút` tuần `W0`), 1 thông báo nhắc hạn. |
| 2 | Thành viên A / An (`member`) | Trần Bảo An | `demo.m4.an@studysync-demo.example.com` | 6 sự kiện cố định Tình huống 2 (lớp học, thi giữa kỳ, 2 ca làm thêm tối), 3 việc cần làm, 1 buổi `Đã xếp` sẵn sàng báo lỡ (`Ôn thi Cơ sở dữ liệu`, 45 phút), 1 buổi `Đã học` (`60 phút` tuần `W0`), 1 thông báo nhắc hạn. Tuần `W1` để trống để nạp trực tiếp tệp `.ics`/`.csv`. |
| 3 | Thành viên 2 (`member`) | Lê Thanh Bình | `demo.m4.binh@studysync-demo.example.com` | 4 sự kiện tuần `W1` (gồm `Ca làm thêm bí mật của Bình` kiểm tra BR-02). |
| 4 | Thành viên 3 (`member`) | Phạm Khánh Chi | `demo.m4.chi@studysync-demo.example.com` | 4 sự kiện tuần `W1` (gồm `Học gia sư riêng của Chi` kiểm tra BR-02). |
| 5 | Thành viên 4 (`member`) | Võ Hoàng Dũng | `demo.m4.dung@studysync-demo.example.com` | 4 sự kiện tuần `W1` (gồm `Lịch phỏng vấn kín của Dũng` và `Lịch tập thể thao cá nhân của Dũng` kiểm tra BR-02). |

Hai nhóm được khởi tạo sẵn (mỗi nhóm có đủ 5 thành viên trên và 1 liên kết mời còn hạn 7 ngày):
- **Nhóm chính:** `Nhóm Đồ Án 04 - Demo` (chứa đủ 6 thẻ Kanban cho TV5 và dùng cho Tình huống 1).
- **Nhóm dự phòng:** `Nhóm Đồ Án 04 - Dự phòng` (dùng chạy lại Tình huống 1 khi cần mà chưa muốn reset).

### 3.2. Bảng trạng thái ban đầu (Initial Baseline)

Bảng 3.2: Số lượng bản ghi chuẩn sau mỗi lần chạy `npm run demo:seed` hoặc `npm run demo:reset`

| Đối tượng / Bảng CSDL | Số lượng chuẩn | Chi tiết phân bổ |
| :--- | :---: | :--- |
| Tài khoản (`users`) | **5** | 1 Trưởng nhóm (`leader`) + 4 Thành viên (`member`). |
| Nhóm (`groups`) / Thành viên nhóm (`group_members`) | **2 / 10** | 2 nhóm (`Nhóm Đồ Án 04 - Demo`, `Nhóm Đồ Án 04 - Dự phòng`), 5 thành viên mỗi nhóm. |
| Sự kiện cố định (`fixed_events`) | **22** | Quân: 4, Bình: 4, Chi: 4, Dũng: 4 (ở tuần `W1`) + An: 6 (lớp học, lịch thi, ca làm thêm tối cho Tình huống 2). |
| Việc cần làm (`tasks`) | **5** | An: 3 (`Ôn thi Cơ sở dữ liệu` 45 phút, `Hoàn thiện bài tập Mạng máy tính` 90 phút sắp đến hạn, `Đọc trước chương Quy hoạch động` 120 phút); Quân: 2 (`Chuẩn bị biên bản họp nhóm tuần này` 60 phút, `Tổng hợp báo cáo tiến độ đồ án` 120 phút). |
| Khung giờ học (`study_slots`) | **4** | `scheduled`: 1 (buổi `Ôn thi Cơ sở dữ liệu` của An đã qua giờ bắt đầu, sẵn sàng báo lỡ); `studied`: 3 (An: 1 buổi `60 phút`, Quân: 2 buổi `120 phút`); `missed`: 0. |
| Thẻ Kanban (`kanban_cards`) | **6** | Trên `Nhóm Đồ Án 04 - Demo`: `Cần làm` (`todo`): 2 (gồm 1 thẻ giao Dũng, 1 thẻ chưa giao), `Đang làm` (`in_progress`): 2 (Bình, Chi), `Đã xong` (`done`): 2 (Quân, An). |
| Nhắc việc (`reminders`) / Thông báo (`notifications`) | **2 / 2** | 1 cặp nhắc việc sắp đến hạn (chưa đọc) cho An và 1 cặp cho Quân. |
| Đề xuất chờ (`meeting_proposals` / `schedule_proposals`) | **0 / 0** | Sạch hoàn toàn, sẵn sàng bắt đầu cả hai kịch bản trình diễn. |

### 3.3. Cơ chế đặt ngày tương đối theo múi giờ UTC+7

Để tuần trình diễn luôn có đầy đủ dữ liệu hợp lệ dù ngày kiểm tra hoặc lịch bảo vệ thay đổi, script `backend/scripts/demo-seed.ts` tự động tính mọi mốc thời gian theo múi giờ Việt Nam (`Asia/Ho_Chi_Minh`, `UTC+7`) dựa trên ngày tham chiếu `D` (mặc định là ngày hiện tại theo UTC+7; có thể cố định bằng cờ `--reference-date=YYYY-MM-DD`):

Bảng 3.3: Công thức đặt ngày tương đối theo ngày tham chiếu `D` (UTC+7)

| Mốc dữ liệu | Quy tắc tính theo `D` (UTC+7) | Mục đích đảm bảo nghiệp vụ |
| :--- | :--- | :--- |
| **Tuần hiện tại (`W0`)** | Thứ Hai `00:00` đến Chủ Nhật `23:59` của tuần chứa `D` | Hiển thị ngay dữ liệu Thống kê (`/stats`) và Lịch tuần mặc định (`/calendar`). |
| **Tuần mục tiêu (`W1`)** | `W0 + 7 ngày` (Thứ Hai đến Chủ Nhật tuần kế tiếp) | Dùng cho Tình huống 1 (bấm mũi tên `>` sang tuần kế tiếp trên `/meetings`), luôn ở tương lai nên không bao giờ bị từ chối "tuần đã qua". Sáng Thứ Tư `W1 + 2` (`07:00-13:30`) luôn trống `5/5` cho cả nhóm. |
| **Buổi sẵn sàng báo lỡ (Tình huống 2)** | Nếu `D` là Thứ Ba đến Chủ Nhật: `D - 1 ngày` lúc `20:15-21:00` (nằm trong `W0`).<br>Nếu `D` là Thứ Hai từ `08:00` trở đi: `D` lúc `07:00-07:45` (nằm trong `W0`).<br>Nếu `D` là Thứ Hai `01:00-07:59`: `D` lúc `00:15-01:00` (nằm trong `W0`).<br>Nếu `D` là Thứ Hai `00:00-00:59`: `D` lúc `00:00-00:45` (nằm trong `W0`). | Luôn giữ buổi cần báo lỡ nằm trong tuần hiện tại `W0` (để `SchedulerPage` hiển thị trong luồng `Bỏ lỡ buổi học`) và thỏa `startsAt <= now` trên cả 7 ngày trong tuần. |
| **Lịch cố định Tình huống 2 của An** | 3 sự kiện ở `D + 1 ngày` (`08:30-11:30`, `13:30-16:30`, `18:00-21:00`) và 3 sự kiện ở `D + 2 ngày` (`07:30-11:30`, `13:30-16:00`, `18:00-21:00`). | Tạo cấu trúc lớp học, lịch thi và ca làm thêm dày đặc nhưng luôn để trống các khe ban ngày ở 2 ngày khác nhau.<br>**Lưu ý cuối tuần (Thứ Bảy / Chủ Nhật, ví dụ 19/12 hoặc 20/12):** `D + 1` và/hoặc `D + 2` sẽ rơi sang Thứ Hai/Thứ Ba của `W1` (không nằm hết trong `W0`). Khi An nạp tệp `02_member_a_baoan_live.ics` ở Tình huống 1 Bước 2, hệ thống sẽ hiện cảnh báo trùng giờ mềm (BR-01) cho phần giao ở đầu tuần `W1` và vẫn lưu đủ 6 sự kiện; sáng Thứ Tư `W1` (`07:00-13:30`) vẫn rảnh hoàn toàn `5/5` và Tình huống 2 vẫn đề xuất đủ 2 khung giờ bù. |
| **Hạn chót việc `Ôn thi Cơ sở dữ liệu`** | `D + 5 ngày` lúc `22:00` | Luôn nằm trong cửa sổ xếp lịch 7 ngày tới, đảm bảo bộ xếp lịch luôn đề xuất đúng **2 khung giờ bù ở 2 ngày khác nhau** không trùng sự kiện cố định (BR-01). |
| **Tệp mẫu `.ics` / `.csv` tương đối** | Tự động xuất 4 tệp vào `samples/demo-local/` khớp đúng tuần `W1` và `D + 1..D + 4` mỗi khi chạy `demo:seed` / `demo:reset`. | Thành viên A luôn có sẵn tệp `.ics` (RFC 5545 CRLF) và `.csv` (UTF-8 BOM 10 cột) khớp đúng tuần `W1` mà không cần sửa ngày thủ công. |

Ví dụ đặt ngày tham chiếu cố định khi cần chạy diễn tập cho một ngày bảo vệ khác (ví dụ `12/01/2027`):

```bash
cd backend
npm run demo:seed -- --reference-date=2027-01-12
```

---

## 4. Cơ chế bảo vệ an toàn của script seed/reset

Script `backend/scripts/demo-seed.ts` (và mô-đun kiểm tra `backend/scripts/demo-seed-lib.ts`) áp dụng 6 lớp bảo vệ bắt buộc trước khi thực hiện bất kỳ thao tác ghi nào:

1. **Tách biệt biến môi trường:** Chỉ đọc `DEMO_DATABASE_URL`, không bao giờ tự fallback sang `DATABASE_URL` hoặc `DIRECT_URL`.
2. **Chặn môi trường production:** Từ chối ngay lập tức nếu `NODE_ENV=production`.
3. **Danh sách trắng máy chủ cục bộ:** Chỉ chấp nhận host `localhost`, `127.0.0.1`, `::1` hoặc `[::1]`; chặn mọi host đám mây (`supabase`, `render`, `neon`, `railway`, `rds`, `azure`).
4. **Định danh CSDL bằng hậu tố `_demo`:** Chỉ chấp nhận tên CSDL kết thúc bằng `_demo` (ví dụ `studysync_demo`), từ chối `postgres`, `studysync`, `studysync_test` và từ chối trùng `TEST_DATABASE_URL`.
5. **Xác minh trực tiếp trên phiên PostgreSQL:** Truy vấn `current_database()` và kiểm tra đủ 16 bảng lược đồ (gồm `notifications` và `auth_tokens`) trước khi ghi.
6. **Xóa có phạm vi trong một giao dịch nguyên tử (`BEGIN`/`COMMIT`):** Chỉ xóa bản ghi gắn với 5 email giả `demo.m4.%@studysync-demo.example.com` theo đúng thứ tự khóa ngoại, không dùng `TRUNCATE` hay `DROP TABLE`.

---

## 5. Xử lý các lỗi thường gặp khi cài đặt và vận hành cục bộ

Bảng 5.1: Bảng lỗi thường gặp và hướng khắc phục

| Triệu chứng / Thông báo lỗi | Nguyên nhân phổ biến | Cách khắc phục |
| :--- | :--- | :--- |
| `ECONNREFUSED 127.0.0.1:5432` hoặc `::1:5432` | Dịch vụ PostgreSQL chưa chạy, sai cổng, hoặc WSL2 tự tắt khi nhàn rỗi. | Kiểm tra `docker ps` / Windows Services (`postgresql-*`) hoặc chạy `wsl -d Ubuntu-24.04 -u root -- service postgresql start`. Nếu PostgreSQL chạy cổng khác (ví dụ `5433`), cập nhật lại cổng trong `backend/.env`. |
| `The server does not support SSL connections` | Giữ nguyên `PGSSLMODE=require` của `.env.example` (dành cho Supabase) khi chạy `migrate:up` trên PostgreSQL cục bộ. | Đặt `PGSSLMODE=disable` trong `backend/.env` (hoặc truyền biến môi trường `PGSSLMODE=disable` cùng lệnh `migrate:up`). |
| `password authentication failed for user ...` hoặc lỗi phân tích URL | Sai tài khoản/mật khẩu PostgreSQL cục bộ, hoặc mật khẩu chứa ký tự `@` chưa mã hóa URL. | Kiểm tra lại mật khẩu role PostgreSQL; thay ký tự `@` trong mật khẩu thành `%40` trong chuỗi kết nối. |
| `[LỖI DEMO SEED/RESET] Thiếu biến DEMO_DATABASE_URL` | Chưa khai báo `DEMO_DATABASE_URL` trong `backend/.env`. | Thêm `DEMO_DATABASE_URL=postgresql://<user>:<password>@localhost:5432/studysync_demo` vào `backend/.env`. |
| `[LỖI DEMO SEED/RESET] Tên CSDL demo bắt buộc kết thúc bằng "_demo"` | `DEMO_DATABASE_URL` đang trỏ tới `studysync`, `postgres` hoặc `studysync_test`. | Tạo riêng CSDL `studysync_demo` (Bước 2) và trỏ `DEMO_DATABASE_URL` về `studysync_demo`. |
| `[LỖI DEMO SEED/RESET] CSDL demo "studysync_demo" thiếu ... bảng` | Chưa chạy migration lên đúng CSDL `studysync_demo` (hoặc `DIRECT_URL` đang trỏ CSDL khác). | Kiểm tra `DIRECT_URL` trong `backend/.env` đã trỏ về `localhost:5432/studysync_demo` và chạy `npm run migrate:up`. |
| HTTP `429 RATE_LIMITED` khi đăng nhập nhiều tài khoản liên tiếp | Mức mặc định giới hạn `10 lần / 15 phút / IP` cho `/api/auth/login`. | Tăng `AUTH_RATE_LIMIT_LOGIN_MAX=100` trong `backend/.env`, khởi động lại backend và dùng 2 cửa sổ trình duyệt độc lập cho 2 vai trò chính. |
| Frontend báo lỗi kết nối hoặc dữ liệu vẫn là của Staging | `frontend/.env` chưa trỏ `VITE_API_URL=http://localhost:3000/api` hoặc `CORS_ORIGIN` ở backend thiếu `http://localhost:5173`. | Sửa `frontend/.env` và `backend/.env` theo Bước 3 & Bước 6, sau đó khởi động lại cả hai tiến trình `npm run dev`. |
| `EADDRINUSE: address already in use :::3000` hoặc cổng `5173` đã bị chiếm | Đang có phiên bản backend/frontend cũ chạy nền. | Tắt tiến trình cũ đang dùng cổng `3000`/`5173`, hoặc đổi `PORT` trong `backend/.env` đồng thời cập nhật `VITE_API_URL` tương ứng trong `frontend/.env`. |

---

## 6. Nhật ký xác minh thực tế (đã ẩn dữ liệu nhạy cảm)

Toàn bộ kết quả dưới đây được đo và đối chiếu trực tiếp từ bản checkout sạch ngày `18/12/2026` (Node `v24.14.1`, PostgreSQL `16.16` cục bộ, múi giờ `Asia/Ho_Chi_Minh`). Mọi mật khẩu và tên tài khoản CSDL đều đã được che (`postgresql://***@localhost:5432/studysync_demo`).

### 6.1. Kiểm chứng lớp bảo vệ an toàn (chặn mục tiêu không hợp lệ)

```text
=== TEST GUARD 1: SUPABASE HOST ===
[LỖI DEMO SEED/RESET] DEMO_DATABASE_URL trỏ tới host "aws-1-ap-southeast-1.pooler.supabase.com". Chỉ cho phép localhost, 127.0.0.1 hoặc ::1.
ExitCode=1

=== TEST GUARD 2: NON _demo DB ===
[LỖI DEMO SEED/RESET] Tên CSDL demo bắt buộc kết thúc bằng "_demo" (ví dụ: studysync_demo). Hiện tại: "studysync".
ExitCode=1

=== TEST GUARD 3: NODE_ENV=production ===
[LỖI DEMO SEED/RESET] Từ chối chạy demo seed/reset khi NODE_ENV=production. Chỉ cho phép chạy ở môi trường cục bộ.
ExitCode=1
```

### 6.2. Đối chiếu chạy seed/reset 2 lần liên tiếp trên bản checkout sạch

```text
[STUDYSYNC DEMO SEED/RESET - HOÀN TẤT] (Lần 1: 171 ms | Lần 2: 168 ms | Verify chỉ đọc: 54 ms)
CSDL cục bộ       : postgresql://***@localhost:5432/studysync_demo
Ngày tham chiếu   : 2026-12-18 (Asia/Ho_Chi_Minh, UTC+7)
Tuần hiện tại (W0): 2026-12-14 -> 2026-12-20
Tuần mục tiêu (W1): 2026-12-21 -> 2026-12-27
Buổi sẵn sàng báo lỡ (An): 17/12/2026 20:15-21:00 (UTC+7)
----------------------------------------------------------------------
Đối chiếu số lượng bản ghi trong CSDL demo (khớp 100% giữa Lần 1 và Lần 2):
  - Tài khoản     : 5 (Trưởng nhóm: 1, Thành viên: 4)
  - Nhóm          : 2 (Thành viên nhóm: 10)
  - Sự kiện cố định: 22 (an: 6, binh: 4, chi: 4, dung: 4, leader: 4)
  - Việc cần làm  : 5
  - Khung giờ học : 4 (scheduled: 1, studied: 3, missed: 0)
  - Thẻ Kanban    : 6 (todo: 2, in_progress: 2, done: 2)
  - Nhắc việc / TB: reminders=2, notifications=2
  - Đề xuất chờ   : meeting_proposals=0, schedule_proposals=0
----------------------------------------------------------------------
Kiểm tra mô phỏng giờ bù Tình huống 2 (chỉ đọc, không ghi CSDL):
  - Khung giờ bù 1: 18/12/2026 19:15-20:00 (UTC+7)
  - Khung giờ bù 2: 19/12/2026 07:00-07:45 (UTC+7)
----------------------------------------------------------------------
Đã xuất 4 tệp nhập mẫu theo ngày tương đối tại: samples/demo-local/
Trạng thái đối chiếu: ĐẠT (khớp 100% bảng trạng thái ban đầu).
```

### 6.3. Kiểm chứng 5 phân hệ, 2 tình huống trình diễn (#257) và phục hồi sau khi chạy

```text
[0] GET /health -> 200 OK (57 ms) database=connected
[TV1] Login Leader (79 ms) & Member A (75 ms) -> 200 OK
[S1-B1] GET /groups/<groupId> -> 200 OK (5 ms), members=5, BR-02 email leak=0
[S1-B2] POST /events/import/ics -> 200 OK (19 ms), totalEvents=6
[S1-B3] POST /meeting-slots/search -> 200 OK (9 ms), allFreeSlots=140, Wed 09:00-10:00 VN found, BR-02 leaks=0
[S1-B4] POST /meeting-proposals -> 201 Created (16 ms)
[S1-B5] POST /invitations/:id/respond -> 200 OK (12 ms), status=accepted
[S1-B6] GET /meeting-proposals/:id -> 200 OK (12 ms), confirmedCount=2, pendingCount=3, BR-02 leaks=0
[S2-B1] GET /schedule/week (W0) -> 200 OK (13 ms), fixedEvents=6, studySlots=2
[S2-B2/3] POST /scheduler/missed-session -> 200 OK (26 ms), 2 makeup slots on 2026-12-18 and 2026-12-19
[S2-B4] POST /scheduler/confirm -> 200 OK (14 ms), savedSlots=1
[S2-B5] Calendar verify after confirm -> missed=1, makeup scheduled=1 (BR-01 & BR-03 PASS)
[TV5-Kanban] GET /groups/<groupId>/cards -> 200 OK (4 ms), cards=6
[TV5-Stats] GET /statistics/weekly -> Leader=120m (13 ms), An=60m (3 ms)
[TV4-Notif] GET /notifications -> 200 OK (5 ms), unreadCount=1
[Reset] npm run demo:reset -> 190 ms | npm run demo:verify -> 54 ms (ĐẠT 100% trạng thái ban đầu)
```

- **Xác minh giao diện trên trình duyệt (`http://localhost:5173` kết nối `http://localhost:3000`):** Đăng nhập tài khoản `Nguyễn Minh Quân`, duyệt đủ 5 phân hệ (`/calendar`, `/groups`, `/scheduler`, `/meetings`, `/kanban`, `/stats`) đều hiển thị đúng dữ liệu seed (`5 thành viên`, `6 thẻ Kanban` đủ 3 cột, `120 phút` thống kê tuần, `0` chuỗi riêng tư lộ khi tìm giờ rảnh chung), `0` lỗi console và `0/50` yêu cầu mạng lỗi (`HTTP >= 400`).

### 6.4. Tham chiếu phiên bản cho kiểm thử hồi quy lần 3 (Issue #286)

- **Nhánh nền trước khi đóng gói:** `main` tại commit `79fd737` (đã gồm PR #292 của Issue #258 và các bản sửa lỗi/kiểm thử đến PR #301).
- **Lệnh xác minh nhanh khi có SHA ứng viên mới cho Issue #286:**
  1. Cập nhật mã nguồn về đúng SHA ứng viên.
  2. Chạy `cd backend && npm ci && npm run migrate:up && npm run demo:reset && npm run demo:verify`.
  3. Chạy `cd frontend && npm ci`.
  4. Khởi chạy `npm run dev` ở cả hai thư mục, xác nhận `http://localhost:3000/health` và kiểm chứng lại hai tình huống trong [docs/user-guide.md](./user-guide.md).
- Mã băm SHA chính thức của thay đổi đóng gói này sẽ được ghi nhận tại Pull Request và bình luận nghiệm thu của Issue #288 sau khi được duyệt merge vào `main`.
