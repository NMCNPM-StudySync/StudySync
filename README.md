# StudySync

StudySync là ứng dụng web tự động xếp lịch học cá nhân và quản lý đồ án nhóm. Ứng dụng hỗ trợ nạp lịch học (.ics/.csv), tự động đề xuất giờ học theo độ ưu tiên, tích hợp bảng Kanban và tìm kiếm nhanh thời gian rảnh chung của nhóm.

## Tính năng

| Mã  | Tính năng                                            |
| --- | ---------------------------------------------------- |
| TV1 | Tài khoản và nhóm                                    |
| TV2 | Lịch cá nhân và nhập lịch (.ics, .csv)               |
| TV3 | Xếp lịch tự động theo độ ưu tiên, độ khó, thời lượng |
| TV4 | Tìm giờ rảnh chung và nhắc việc                      |
| TV5 | Bảng Kanban và thống kê                              |

## Quy định nghiệp vụ

- **BR1:** Không xếp trùng lịch cố định (lớp học, lịch thi).
- **BR2:** Nhóm chỉ thấy bận/rảnh, không thấy tên sự kiện riêng.
- **BR3:** Tái xếp lịch chỉ áp dụng sau khi sinh viên xác nhận.
- **BR4:** Mỗi việc có hạn chót; thời lượng mặc định 1 giờ nếu không nhập.
- **BR5:** Mỗi tệp nhập (.ics, .csv) không vượt quá 5 MB; vượt giới hạn thì từ chối và trả mã lỗi `413 FILE_TOO_LARGE`.
- **BR6:** Tệp sai định dạng hoặc có bất kỳ dòng nào không hợp lệ thì từ chối toàn bộ tệp, không nhập dòng nào; trả mã lỗi `422 FILE_INVALID` kèm tối đa 20 dòng lỗi đầu tiên (số dòng và lý do).
- **BR7:** Nhập và hiển thị theo giờ Việt Nam (`Asia/Ho_Chi_Minh`, UTC+7); thời gian lưu ở cơ sở dữ liệu theo UTC dạng `timestamptz`; API trao đổi chuỗi ISO 8601 có hậu tố `Z`; không có thiết lập múi giờ riêng cho từng người dùng.
- **BR8:** Tên nhóm tối đa 100 ký tự; tên việc (việc cần làm, sự kiện cố định, thẻ Kanban) tối đa 200 ký tự; đếm theo ký tự Unicode sau khi cắt khoảng trắng đầu và cuối, vượt giới hạn thì không lưu và báo lỗi tại trường nhập.

## Bản chạy thử (Staging)

- Giao diện: https://studysync-frontend-zeta.vercel.app
- Kiểm tra backend và kết nối PostgreSQL: https://studysync-backend-staging.onrender.com/health (gói Free có thể mất khoảng 1 phút ở request đầu tiên)

Cách triển khai Staging: [docs/deployment.md](docs/deployment.md).

## Hướng dẫn sử dụng và Bản chạy cục bộ dự phòng

- **Hướng dẫn người dùng (5 phân hệ và 2 tình huống trình diễn):** [docs/user-guide.md](docs/user-guide.md)
- **Hướng dẫn người vận hành (cài đặt từ checkout sạch, CSDL demo `studysync_demo`, script seed/reset và xử lý sự cố):** [docs/local-run-guide.md](docs/local-run-guide.md)
- **Bộ tệp nhập lịch mẫu:** [samples/import/](samples/import/), [samples/demo-m4/](samples/demo-m4/README.md) và [samples/demo-local/](samples/demo-local/README.md)

## Công nghệ

- Ngôn ngữ: TypeScript (chế độ `strict`)
- Frontend: React + Vite + Tailwind CSS
- Backend: Node.js + Express
- CSDL: PostgreSQL
- Kiểm thử: Vitest, Supertest (backend)
- Lint và định dạng: ESLint, Prettier
- CI: GitHub Actions (build, lint, test mỗi PR)

## Cấu trúc thư mục

```
studysync/
├── .github/
│   ├── ISSUE_TEMPLATE/  # 3 mẫu Issue: việc code, việc khác, báo lỗi
│   ├── workflows/       # CI (GitHub Actions)
│   └── pull_request_template.md
├── backend/             # API Node.js + Express + TypeScript
│   ├── src/
│   │   ├── app.ts       # Tạo app Express, gắn các route
│   │   ├── server.ts    # Điểm chạy: đọc cấu hình, mở cổng
│   │   ├── config/      # Đọc biến môi trường
│   │   ├── routes/      # Các route API (vd. health.ts)
│   │   └── utils/       # Hàm thuần dùng chung (vd. interval.ts, thư viện khoảng thời gian)
│   ├── tests/           # Test (Vitest + Supertest)
│   ├── .env.example     # Danh sách biến môi trường cần có
│   └── package.json
├── frontend/            # Single Page Application (React 19 + Vite + TypeScript + Tailwind CSS)
│   ├── src/             # Mã nguồn giao diện, layout và các trang module
│   ├── tests/           # Kiểm thử Vitest + React Testing Library
│   ├── .env.example     # Biến môi trường mẫu cho frontend
│   └── package.json
├── docs/                # Tài liệu kỹ thuật
├── .nvmrc               # Phiên bản Node dùng chung (24)
├── .prettierrc.json     # Quy tắc định dạng chung
├── CONTRIBUTING.md      # Quy trình nhánh, commit, PR
└── README.md
```

## Cài đặt và chạy backend

Yêu cầu: Node.js 24 (xem `.nvmrc`), Git và PostgreSQL cục bộ. Tạo trước một cơ sở dữ liệu rỗng tên `studysync`.

```bash
git clone https://github.com/NMCNPM-StudySync/StudySync.git
cd StudySync/backend
npm install
cp .env.example .env     # Windows PowerShell: Copy-Item .env.example .env
```

Sửa các giá trị sau trong `backend/.env` theo tài khoản PostgreSQL của bạn. Thay hoặc bỏ dòng `DIRECT_URL` có sẵn trong mẫu vì `migrate:up` ưu tiên biến này.

```dotenv
DATABASE_URL=postgresql://<user>:<password>@localhost:5432/studysync
DIRECT_URL=postgresql://<user>:<password>@localhost:5432/studysync
PGSSLMODE=disable
CORS_ORIGIN=http://localhost:5173
```

```bash
npm run migrate:up
npm run dev
```

Mở http://localhost:3000/health. Khi backend kết nối được PostgreSQL, phản hồi là `200 OK` với `status: "ok"` và `database: "connected"`. Nếu cần dùng Supabase của nhóm, làm theo [quy trình migration trên CSDL dùng chung](backend/README.md).

| Lệnh (chạy trong `backend/`) | Tác dụng                                           |
| ---------------------------- | -------------------------------------------------- |
| `npm run dev`                | Chạy server, tự khởi động lại khi sửa code         |
| `npm run build`              | Biên dịch TypeScript sang `dist/`                  |
| `npm start`                  | Chạy bản đã build                                  |
| `npm run lint`               | Kiểm tra lỗi code (ESLint) và định dạng (Prettier) |
| `npm run format`             | Tự định dạng lại code                              |
| `npm test`                   | Chạy test                                          |
| `npm run test:coverage`      | Chạy test kèm báo cáo độ phủ (ngưỡng nhánh 95%)    |
| `npm run demo:seed`          | Nạp bộ dữ liệu giả vào CSDL demo cục bộ (`*_demo`) |
| `npm run demo:reset`         | Đưa bộ dữ liệu demo cục bộ về trạng thái ban đầu   |
| `npm run demo:verify`        | Kiểm tra chỉ đọc CSDL demo và đối chiếu số bản ghi |

### Biến môi trường

| Biến | Ý nghĩa | Mặc định |
| --- | --- | --- |
| `NODE_ENV` | `development`, `production` hoặc `test` | `development` |
| `PORT` | Cổng của backend | `3000` |
| `DATABASE_URL` | Chuỗi kết nối PostgreSQL (bắt buộc khi chạy ứng dụng) | không có |
| `DIRECT_URL` | Chuỗi kết nối dùng cho migration | `DATABASE_URL` |
| `PGSSLMODE` | Chế độ SSL khi chạy migration (`disable` cho PostgreSQL cục bộ theo ví dụ trên, `require` cho Supabase) | theo cấu hình PostgreSQL |
| `JWT_SECRET` | Khóa ký JWT. Production bắt buộc dùng khóa riêng dài ít nhất 32 ký tự | khóa tạm ngoài production |
| `CORS_ORIGIN` | Origin được gọi API, cách nhau bằng dấu phẩy. Production yêu cầu origin cụ thể | `*` ngoài production |

Danh sách đầy đủ (gồm giới hạn tần suất đăng nhập, đăng ký) xem [backend/README.md](backend/README.md) và `backend/.env.example`.

Không commit file `.env`. Khi thêm biến mới, cập nhật `backend/.env.example` và bảng trên.

## Cài đặt và chạy frontend

Yêu cầu: Node.js 24 (xem `.nvmrc`), Git.

```bash
cd StudySync/frontend
npm install
cp .env.example .env     # Windows PowerShell: Copy-Item .env.example .env
npm run dev
```

Mở http://localhost:5173, thấy trang giới thiệu StudySync (đã đăng nhập thì vào thẳng Lịch cá nhân) là chạy được.

| Lệnh (chạy trong `frontend/`) | Tác dụng                                                      |
| ----------------------------- | ------------------------------------------------------------- |
| `npm run dev`                 | Khởi chạy máy chủ phát triển Vite tại `http://localhost:5173` |
| `npm run build`               | Kiểm tra kiểu TypeScript (`tsc -b`) và biên dịch sang `dist/` |
| `npm run preview`             | Chạy thử bản biên dịch production tại máy cục bộ              |
| `npm run lint`                | Kiểm tra lỗi code (ESLint) và định dạng (Prettier)            |
| `npm run format`              | Tự định dạng lại code                                         |
| `npm test`                    | Chạy bộ kiểm thử tự động với Vitest                           |

### Biến môi trường frontend

| Biến            | Ý nghĩa                                                                                                  | Mặc định                    |
| --------------- | -------------------------------------------------------------------------------------------------------- | --------------------------- |
| `VITE_API_URL`  | Địa chỉ API backend của StudySync                                                                        | `http://localhost:3000/api` |
| `VITE_USE_MOCK` | `true` để trang Xếp lịch (TV3) dùng dữ liệu giả khi chạy `npm run dev` (thêm `?mock=empty` để thử trường hợp không có khung phù hợp); bản build bỏ qua biến này | `false`                     |

Không commit file `.env`. Khi thêm biến mới, cập nhật `frontend/.env.example` và bảng trên.

## Quy trình làm việc

Xem [CONTRIBUTING.md](CONTRIBUTING.md): đặt tên nhánh, viết commit, mở PR và review.

## Thành viên

| Thành viên             | Vai trò                     |
| ---------------------- | --------------------------- |
| Nguyễn Đình Trung Kiên | Team Leader, BA/PO, UI/UX   |
| Trịnh Nguyễn Huỳnh Nhi | Backend Lead                |
| Lê Huỳnh Anh Thư       | System/DB Architect, DevOps |
| Đỗ Quỳnh Anh Thư       | QA/Tester, Technical Writer |
| Đào Ngọc Hưng          | Developer                   |

## Tài liệu

- Hướng dẫn sử dụng ứng dụng (User Guide): [docs/user-guide.md](docs/user-guide.md)
- Hướng dẫn người vận hành bản chạy cục bộ và dữ liệu demo: [docs/local-run-guide.md](docs/local-run-guide.md)
- Tài liệu kỹ thuật: thư mục [`docs/`](docs/)
