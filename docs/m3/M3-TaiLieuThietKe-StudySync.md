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

Hệ quản trị cơ sở dữ liệu của StudySync là PostgreSQL. Lược đồ vật lý gồm **14 bảng, 116 cột và 24 khóa ngoại**, chia theo 5 module phụ trách: TV1 (4 bảng: `users`, `groups`, `group_members`, `invitation_links`), TV2 (4 bảng: `fixed_events`, `tasks`, `recurring_rules`, `imported_files`), TV3 (2 bảng: `schedule_proposals`, `study_slots`), TV4 (3 bảng: `meeting_proposals`, `meeting_invitations`, `reminders`) và TV5 (1 bảng: `kanban_cards`). Thống kê giờ học tuần của TV5 không có bảng riêng mà đọc trực tiếp các khung `studied` của `study_slots` (TV3). Hai bảng nối `group_members` và `meeting_invitations` biểu diễn các quan hệ N-N lần lượt giữa `users` – `groups` và `meeting_proposals` – `users`.

Hình 4.1 thể hiện toàn bộ bảng, cột, khóa và 24 mối quan hệ khóa ngoại; mỗi mối quan hệ ghi rõ bản số và hành vi `ON DELETE`.

```mermaid
%%{init: {'theme': 'neutral'}}%%
erDiagram
%% =====================================================================
%% QUAN HỆ GIỮA CÁC THỰC THỂ (24 MỐI QUAN HỆ - CHUẨN HÓA THEO BẢNG 4.1 & 4.2)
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
%% Module TV5: Bảng Kanban (dùng thêm study_slots của TV3 để thống kê tuần)
groups ||--o{ kanban_cards : "quản lý trên bảng (1:0..N) [ON DELETE CASCADE]"
users ||--o{ kanban_cards : "tạo thẻ (created_by) (1:0..N) [ON DELETE RESTRICT]"
users |o--o{ kanban_cards : "phụ trách (assigned_to) (0..1:0..N) [ON DELETE RESTRICT]"
%% =====================================================================
%% ĐỊNH NGHĨA CHI TIẾT 14 BẢNG (116 CỘT - KHỚP 100% DATA DICTIONARY)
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
uuid group_id FK,UK "NOT NULL -> groups.id (ON DELETE CASCADE), uq(group_id,user_id)"
uuid user_id FK,UK "NOT NULL -> users.id (ON DELETE RESTRICT), uq(group_id,user_id)"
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
uuid meeting_proposal_id FK,UK "NOT NULL -> meeting_proposals.id (ON DELETE CASCADE), uq(proposal,user)"
uuid user_id FK,UK "NOT NULL -> users.id (ON DELETE RESTRICT), uq(proposal,user)"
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

*Hình 4.1: Sơ đồ dữ liệu ERD vật lý 14 bảng của StudySync*

Bảng 4.1 liệt kê đầy đủ 24 khóa ngoại, đối chiếu trực tiếp với các câu lệnh `FOREIGN KEY` trong `backend/migrations/`.

**Bảng 4.1: Danh sách 24 khóa ngoại của lược đồ**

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

Ba nhóm hành vi xóa được chọn theo vòng đời dữ liệu:

- **ON DELETE CASCADE (7 khóa ngoại):** dữ liệu con phụ thuộc trọn vào vòng đời dữ liệu cha. Khi nhóm bị xóa, các dòng `group_members`, `invitation_links`, `meeting_proposals`, `kanban_cards` của nhóm bị xóa theo; xóa `meeting_proposals` kéo theo `meeting_invitations`; xóa `tasks` kéo theo `reminders`; xóa khung bị lỡ kéo theo lượt đề xuất bù (`schedule_proposals.missed_slot_id`).
- **ON DELETE SET NULL (5 khóa ngoại):** dữ liệu con vẫn cần giữ lại. Ví dụ `study_slots.task_id` được đặt về NULL khi xóa việc gốc để các khung `studied` và `missed` vẫn dùng được cho thống kê giờ học tuần; `fixed_events.recurring_rule_id` và `fixed_events.imported_file_id` đặt về NULL khi quy tắc lặp hoặc nhật ký tệp nạp bị xóa; `study_slots.proposal_id` và `study_slots.replaces_slot_id` đặt về NULL khi lượt đề xuất hoặc khung cũ bị xóa.
- **ON DELETE RESTRICT (12 khóa ngoại):** toàn bộ khóa ngoại trỏ về `users.id` (kể cả `organizer_user_id`, `created_by_user_id`, `assigned_to_user_id`) dùng RESTRICT vì phạm vi hiện tại không có chức năng xóa tài khoản.

**Ràng buộc liên module:**

- **Quan hệ giữa các module:** `study_slots` (TV3) tham chiếu `tasks` (TV2); `reminders` (TV4) tham chiếu `tasks` (TV2); `meeting_proposals` (TV4) và `kanban_cards` (TV5) tham chiếu `groups` (TV1); các bảng của mọi module đều tham chiếu `users` (TV1).
- **Khóa ngoại vòng của TV3:** `schedule_proposals.missed_slot_id` trỏ tới `study_slots.id`, trong khi `study_slots.proposal_id` trỏ ngược về `schedule_proposals.id`. Cặp khóa ngoại vòng này được xử lý bằng cách tạo `schedule_proposals` chưa có cột `missed_slot_id`, tạo `study_slots` (kèm `fk_study_slots_proposal_id`), rồi dùng `ALTER TABLE` thêm cột `missed_slot_id` cùng `fk_schedule_proposals_missed_slot_id` và ràng buộc `ck_schedule_proposals_missed_slot`. Khi hoàn tác (`down`), khóa ngoại này phải được gỡ trước khi xóa hai bảng. Ngoài ra `study_slots.replaces_slot_id` là khóa ngoại tự tham chiếu (khung mới thay thế khung cũ).
- **Quyền riêng tư (BR-02):** dữ liệu lịch cá nhân chuyển sang chức năng tìm giờ họp nhóm của TV4 chỉ gồm hai cột `starts_at` và `ends_at` của `fixed_events`; các cột còn lại của `fixed_events` cùng toàn bộ bảng `tasks`, `study_slots`, `reminders` không bao giờ được trả cho nhóm.
- **Giao dịch xuyên module:** khi thành viên rời nhóm, dòng `group_members` bị xóa và `kanban_cards.assigned_to_user_id` của các thẻ đang giao cho người đó được đặt về NULL trong cùng một transaction; khi xóa hoặc hoàn thành việc cần làm, các khung `study_slots` ở trạng thái `proposed` và `scheduled` chưa bắt đầu của việc đó bị xóa, chỉ giữ lại các khung `studied` và `missed`.

### 4.2 Đặc tả dữ liệu

Mục này đặc tả quy ước đặt tên, cơ chế quản lý lược đồ và từng bảng dữ liệu (tên cột, kiểu dữ liệu, khả năng rỗng, khóa và ràng buộc, giá trị mặc định, diễn giải thuộc tính, quy tắc xóa). Nội dung được đối chiếu với các tệp migration trong `backend/migrations/`.

#### 4.2.1 Quy ước đặt tên và kiểu dữ liệu

**Bảng 4.2: Quy ước đặt tên và kiểu dữ liệu của CSDL**

| Mục | Quy ước |
| :---- | :---- |
| Tên bảng và cột | Chữ thường, nối bằng gạch dưới, tiếng Anh không dấu |
| Khóa chính | Cột id kiểu uuid, mặc định gen_random_uuid() |
| Khóa ngoại | Tên cột: `<tên_bảng_số_ít>_id` hoặc `<vai_trò>_user_id`; Tên ràng buộc dùng tiền tố `fk_<bảng>_<cột>` |
| Kiểu liệt kê (loại, trạng thái) | varchar(30) kèm CHECK liệt kê giá trị hợp lệ (không dùng enum type) |
| Cắt khoảng trắng (phòng thủ CSDL) | CHECK cột = btrim(cột) cho các cột chuỗi để bắt trường hợp ứng dụng quên cắt khoảng trắng |
| Cơ chế xóa | Xóa thật (hard delete, không dùng deleted_at hay is_deleted); mọi khóa ngoại xác định rõ ON DELETE (CASCADE, SET NULL, RESTRICT) |
| Thời gian | timestamptz, lưu UTC, hiển thị giờ Việt Nam (BR-07) |
| Cột chung | created_at, updated_at trên mọi bảng |
| Độ dài tên (BR-08) | Tên nhóm (groups.name) và tên hiển thị ở hồ sơ (users.display_name) varchar(100); tên việc (tasks.title, fixed_events.title, meeting_proposals.title, kanban_cards.title) varchar(200); mọi tên NOT NULL, tối thiểu 1 ký tự (code point), lưu chuỗi NFC đã cắt khoảng trắng |
| Mật khẩu | Chỉ lưu bản băm trong password_hash |

#### 4.2.2 Cơ chế quản lý lược đồ bằng migration

- Mọi thay đổi lược đồ đều đi qua migration lưu trong repository, không sửa tay trên môi trường chạy.
- Công cụ migration chính thức là `node-pg-migrate` (viết bằng TypeScript), lưu tại `backend/migrations/`. Hiện có hai migration: `1794574466995_init-tv1-tables.ts` (hàm trigger `set_updated_at()` và 4 bảng TV1) và `1795016290231_create-remaining-tables.ts` (10 bảng còn lại của TV2, TV3, TV4, TV5).
- Thứ tự tạo bảng đi theo chiều khóa ngoại (bảng cha trước, bảng con sau); hàm `down` đảo ngược đúng thứ tự phụ thuộc.
- Hàm dùng chung `set_updated_at()` được gắn vào mọi bảng qua trigger `trg_<bảng>_set_updated_at` (BEFORE UPDATE) để tự cập nhật `updated_at`.
- Khóa ngoại vòng giữa `schedule_proposals` và `study_slots` được xử lý bằng `ALTER TABLE` như mô tả ở mục 4.1.

#### 4.2.3 Đặc tả chi tiết các bảng dữ liệu

Mỗi bảng gồm bảng thuộc tính, các ràng buộc/chỉ mục theo migration và quy tắc xóa của khóa ngoại.

**Bảng 4.3: Đặc tả dữ liệu bảng `users`**

Mỗi dòng là một tài khoản StudySync của sinh viên (thực thể: Người dùng).

*Module: TV1 · Migration tạo bảng: `1794574466995_init-tv1-tables.ts`*

| **Tên cột**   | **Kiểu**     | **Cho phép rỗng** | **Khóa, ràng buộc**                                                                                                                                             | **Mặc định**      | **Ý nghĩa**                                                                                 |
|---------------|--------------|-------------------|-----------------------------------------------------------------------------------------------------------------------------------------------------------------|-------------------|---------------------------------------------------------------------------------------------|
| id            | uuid         | Không             | Khóa chính (`pk_users`)                                                                                                                                       | gen_random_uuid() | Mã tài khoản (UUID v4)                                                                      |
| email         | varchar(254) | Không             | Duy nhất (`uq_users_email`); CHECK `ck_users_email_normalized`: `email = lower(btrim(email))`                                                             |                   | Địa chỉ email dùng để đăng nhập; chuẩn hóa chữ thường và cắt khoảng trắng hai đầu           |
| password_hash | text         | Không             |                                                                                                                                                                 |                   | Bản băm mật khẩu bảo mật bằng bcrypt (bcryptjs, cost 10); không bao giờ lưu mật khẩu thô    |
| display_name  | varchar(100) | Không             | CHECK `ck_users_display_name_not_empty`: `char_length(display_name) >= 1`; CHECK `ck_users_display_name_trimmed`: `display_name = btrim(display_name)` |                   | Tên hiển thị của sinh viên; lưu chuỗi NFC đã cắt khoảng trắng, dài 1-100 code point (BR-08) |
| created_at    | timestamptz  | Không             |                                                                                                                                                                 | now()             | Thời điểm tạo tài khoản (UTC, BR-07)                                                        |
| updated_at    | timestamptz  | Không             | Trigger `trg_users_set_updated_at`                                                                                                                            | now()             | Thời điểm sửa đổi hồ sơ gần nhất (UTC, BR-07)                                               |

Quyền riêng tư: `email` và `password_hash` là dữ liệu riêng tư tuyệt đối, không được trả về cho các thành viên khác trong nhóm (BR-02). `password_hash` tuyệt đối không bao giờ được trả qua API trong bất kỳ trường hợp nào.

Ràng buộc và chỉ mục theo migration:

- Ràng buộc duy nhất `uq_users_email`: `(email)`.
- Trigger `trg_users_set_updated_at` (BEFORE UPDATE) gọi `set_updated_at()`.

**Bảng 4.4: Đặc tả dữ liệu bảng `groups`**

Mỗi dòng là một nhóm đồ án hoặc nhóm học tập của sinh viên (thực thể: Nhóm); Trưởng nhóm được biểu diễn qua vai trò `leader` trong bảng `group_members`.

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

Mỗi dòng ghi nhận tư cách thành viên, vai trò và quyền hạn của một người dùng trong một nhóm cụ thể (thực thể: Thành viên nhóm; bảng nối giữa `users` và `groups`).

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

Quyền riêng tư: API danh sách thành viên (`GET /api/groups/{groupId}`) chỉ trả `userId`, `displayName`, `role`, `canOrganizeMeetings` và `joinedAt`. Tuyệt đối không trả `email` của thành viên khác và không làm lộ tiêu đề, mô tả sự kiện riêng tư của thành viên (BR-02).

Ràng buộc và chỉ mục theo migration:

- Ràng buộc duy nhất `uq_group_members_group_id_user_id`: `(group_id, user_id)`.
- Chỉ mục `idx_group_members_user_id` trên `(user_id)`.
- Chỉ mục duy nhất có điều kiện `uq_group_members_one_leader_per_group` trên `(group_id)` `WHERE role = 'leader'`.
- Trigger `trg_group_members_set_updated_at` (BEFORE UPDATE) gọi `set_updated_at()`.
- Quy tắc xóa của khóa ngoại: `group_id` → `groups.id`: CASCADE; `user_id` → `users.id`: RESTRICT.

**Bảng 4.6: Đặc tả dữ liệu bảng `invitation_links`**

Mỗi dòng lưu thông tin liên kết mời hiện hành của một nhóm đồ án (thực thể: Liên kết mời); mỗi nhóm duy trì tối đa một liên kết mời còn hiệu lực.

*Module: TV1 · Migration tạo bảng: `1794574466995_init-tv1-tables.ts`*

| **Tên cột** | **Kiểu**    | **Cho phép rỗng** | **Khóa, ràng buộc**                                                                                                              | **Mặc định**      | **Ý nghĩa**                                                                                          |
|-------------|-------------|-------------------|----------------------------------------------------------------------------------------------------------------------------------|-------------------|------------------------------------------------------------------------------------------------------|
| id          | uuid        | Không             | Khóa chính (`pk_invitation_links`)                                                                                             | gen_random_uuid() | Mã dòng liên kết (UUID v4)                                                                           |
| group_id    | uuid        | Không             | Khóa ngoại `fk_invitation_links_group_id` → `groups.id` (`ON DELETE CASCADE`); Duy nhất (`uq_invitation_links_group_id`) |                   | Nhóm được mời vào; mỗi nhóm có tối đa 1 dòng liên kết mời hiện hành                                  |
| token       | text        | Không             | Duy nhất (`uq_invitation_links_token`)                                                                                         |                   | Chuỗi mã ngẫu nhiên bảo mật độ dài cao (ví dụ 32 bytes base64url) gửi trong URL mời                  |
| expires_at  | timestamptz | Không             |                                                                                                                                  |                   | Thời điểm hết hạn của liên kết, tính bằng thời điểm tạo hoặc tạo lại cộng 7 ngày (U004) |
| created_at  | timestamptz | Không             |                                                                                                                                  | now()             | Thời điểm tạo hoặc làm mới liên kết mời (UTC, BR-07)                                                 |
| updated_at  | timestamptz | Không             | Trigger `trg_invitation_links_set_updated_at`                                                                                  | now()             | Thời điểm sửa gần nhất (UTC, BR-07)                                                                  |

Quyền riêng tư: `token` chỉ trả cho Trưởng nhóm của nhóm đó (hoặc xuất hiện trong đường dẫn lời mời chia sẻ cho người được mời); không lộ công khai qua API danh sách thành viên hay chi tiết nhóm. Endpoint xem lời mời công khai (`GET /api/invitations/{token}`) chỉ nhận token để tra cứu và trả `groupName`, `expiresAt`, không trả `groupId`, số lượng hay danh sách thành viên nhóm.

Ràng buộc và chỉ mục theo migration:

- Ràng buộc duy nhất `uq_invitation_links_group_id`: `(group_id)`.
- Ràng buộc duy nhất `uq_invitation_links_token`: `(token)`.
- Trigger `trg_invitation_links_set_updated_at` (BEFORE UPDATE) gọi `set_updated_at()`.
- Quy tắc xóa của khóa ngoại: `group_id` → `groups.id`: CASCADE.

**Bảng 4.7: Đặc tả dữ liệu bảng `fixed_events`**

Mỗi dòng là một sự kiện cố định không dời được của sinh viên (buổi học trên lớp, lịch thi, ca làm thêm hoặc việc cá nhân có giờ cố định theo U011; thực thể: Sự kiện cố định).

*Module: TV2 · Migration tạo bảng: `1795016290231_create-remaining-tables.ts`*

| **Tên cột**       | **Kiểu**     | **Cho phép rỗng** | **Khóa, ràng buộc**                                                                                                                        | **Mặc định**      | **Ý nghĩa**                                                                                                                       |
|-------------------|--------------|-------------------|--------------------------------------------------------------------------------------------------------------------------------------------|-------------------|-----------------------------------------------------------------------------------------------------------------------------------|
| id                | uuid         | Không             | Khóa chính (`pk_fixed_events`)                                                                                                           | gen_random_uuid() | Mã sự kiện cố định (UUID v4)                                                                                                      |
| user_id           | uuid         | Không             | Khóa ngoại `fk_fixed_events_user_id` → `users.id` (`ON DELETE RESTRICT`)                                                             |                   | Chủ sở hữu sự kiện (sinh viên)                                                                                                    |
| title             | varchar(200) | Không             | CHECK `ck_fixed_events_title_not_empty`: `char_length(title) >= 1`; CHECK `ck_fixed_events_title_trimmed`: `title = btrim(title)` |                   | Tên sự kiện; lưu chuỗi NFC đã cắt khoảng trắng hai đầu, dài 1-200 code point (BR-08)                                              |
| kind              | varchar(30)  | Không             | CHECK `ck_fixed_events_kind`: `kind IN ('class', 'exam', 'work_shift', 'other')`                                                       | `'class'`       | Loại sự kiện (`class`: buổi học, `exam`: lịch thi, `work_shift`: ca làm thêm, `other`: việc cá nhân khác có giờ cố định)  |
| starts_at         | timestamptz  | Không             |                                                                                                                                            |                   | Thời điểm bắt đầu sự kiện (UTC, BR-07)                                                                                            |
| ends_at           | timestamptz  | Không             | CHECK `ck_fixed_events_ends_after_starts`: `ends_at > starts_at`                                                                      |                   | Thời điểm kết thúc sự kiện (UTC, hiểu theo khoảng nửa mở `[starts_at, ends_at)` - BR-01, BR-07)                                |
| location          | text         | Có                |                                                                                                                                            | NULL              | Địa điểm hoặc phòng học (tùy chọn khi tạo/sửa ở U011; nạp từ CSV nếu ô phòng học để trống tự gán `(Trực tuyến)` theo US-15 AC1) |
| notes             | text         | Có                |                                                                                                                                            | NULL              | Ghi chú thêm cho sự kiện (tùy chọn khi tạo/sửa ở U011; cho phép rỗng vì người dùng không bắt buộc nhập)                           |
| source            | varchar(30)  | Không             | CHECK `ck_fixed_events_source`: `source IN ('manual', 'ics', 'csv')`                                                                   | `'manual'`      | Nguồn nhập sự kiện (`manual`: nhập thủ công, `ics`: nạp tệp iCalendar, `csv`: nạp tệp bảng tính)                            |
| recurring_rule_id | uuid         | Có                | Khóa ngoại `fk_fixed_events_recurring_rule_id` → `recurring_rules.id` (`ON DELETE SET NULL`)                                         | NULL              | Tham chiếu đến quy tắc lặp nếu sự kiện thuộc một chuỗi lặp; NULL nếu là sự kiện đơn lẻ                                            |
| imported_file_id  | uuid         | Có                | Khóa ngoại `fk_fixed_events_imported_file_id` → `imported_files.id` (`ON DELETE SET NULL`)                                           | NULL              | Tham chiếu đến tệp đã nạp nếu sự kiện được import từ file; NULL nếu nhập thủ công                                                 |
| created_at        | timestamptz  | Không             |                                                                                                                                            | now()             | Thời điểm tạo bản ghi (UTC, BR-07)                                                                                                |
| updated_at        | timestamptz  | Không             | Trigger `trg_fixed_events_set_updated_at`                                                                                                | now()             | Thời điểm sửa bản ghi gần nhất (UTC, BR-07)                                                                                       |

Quyền riêng tư: API nhóm (tìm giờ họp chung TV4) chỉ được truy vấn `starts_at` và `ends_at` (biểu diễn trạng thái "Bận") để xác định giờ rảnh chung; mọi cột còn lại (`title`, `kind`, `location`, `notes`, `source`, `recurring_rule_id`, `imported_file_id`) tuyệt đối không trả cho thành viên khác trong nhóm (BR-02).

Ràng buộc và chỉ mục theo migration:

- Chỉ mục `idx_fixed_events_user_id_starts_at` trên `(user_id, starts_at ASC)`.
- Chỉ mục `idx_fixed_events_recurring_rule_id` trên `(recurring_rule_id)`.
- Chỉ mục `idx_fixed_events_imported_file_id` trên `(imported_file_id)`.
- Trigger `trg_fixed_events_set_updated_at` (BEFORE UPDATE) gọi `set_updated_at()`.
- Quy tắc xóa của khóa ngoại: `user_id` → `users.id`: RESTRICT; `recurring_rule_id` → `recurring_rules.id`: SET NULL; `imported_file_id` → `imported_files.id`: SET NULL.

**Bảng 4.8: Đặc tả dữ liệu bảng `tasks`**

Mỗi dòng là một việc cần làm cá nhân có hạn chót do sinh viên tạo (thực thể: Việc cần làm; U012, US-09, US-12, US-13, US-14; dùng chung với TV3 cho thuật toán xếp lịch).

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

Quyền riêng tư: Việc cần làm là dữ liệu cá nhân riêng tư tuyệt đối, không bao giờ được chia sẻ cho người khác trong nhóm hoặc tính vào trạng thái bận khi tìm giờ họp (BR-02).

Ràng buộc và chỉ mục theo migration:

- Chỉ mục `idx_tasks_user_id_due_at` trên `(user_id, due_at ASC)`.
- Chỉ mục `idx_tasks_user_id_is_done` trên `(user_id, is_done)`.
- Trigger `trg_tasks_set_updated_at` (BEFORE UPDATE) gọi `set_updated_at()`.
- Quy tắc xóa của khóa ngoại: `user_id` → `users.id`: RESTRICT.

**Bảng 4.9: Đặc tả dữ liệu bảng `recurring_rules`**

Mỗi dòng lưu quy tắc lặp định kỳ cho các sự kiện lặp (lịch học hàng tuần, lặp theo thứ, hoặc từ thuộc tính `RRULE` chuẩn RFC 5545; thực thể: Quy tắc lặp sự kiện).

*Module: TV2 · Migration tạo bảng: `1795016290231_create-remaining-tables.ts`*

| **Tên cột**    | **Kiểu**    | **Cho phép rỗng** | **Khóa, ràng buộc**                                                                     | **Mặc định**      | **Ý nghĩa**                                                                                                                                                                  |
|----------------|-------------|-------------------|-----------------------------------------------------------------------------------------|-------------------|------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| id             | uuid        | Không             | Khóa chính (`pk_recurring_rules`)                                                     | gen_random_uuid() | Mã quy tắc lặp (UUID v4)                                                                                                                                                     |
| user_id        | uuid        | Không             | Khóa ngoại `fk_recurring_rules_user_id` → `users.id` (`ON DELETE RESTRICT`)       |                   | Sinh viên sở hữu quy tắc lặp                                                                                                                                                 |
| frequency      | varchar(30) | Không             | CHECK `ck_recurring_rules_frequency`: `frequency IN ('daily', 'weekly', 'monthly')` |                   | Chu kỳ lặp lại (`daily`: hàng ngày, `weekly`: hàng tuần, `monthly`: hàng tháng)                                                                                        |
| interval_value | integer     | Không             | CHECK `ck_recurring_rules_interval_value`: `interval_value >= 1`                   | `1`             | Bước lặp (ví dụ `1` là mỗi tuần, `2` là cách tuần / mỗi 2 tuần)                                                                                                          |
| by_weekday     | varchar(50) | Có                |                                                                                         | NULL              | Danh sách thứ trong tuần áp dụng lặp (chuỗi các mã thứ chuẩn RFC 5545 cách nhau bởi dấu phẩy, ví dụ `'MO,WE,FR'` cho Thứ 2, Thứ 4, Thứ 6; hoặc NULL nếu lặp theo ngày đơn) |
| until_at       | timestamptz | Có                |                                                                                         | NULL              | Mốc thời điểm kết thúc chuỗi lặp (lưu UTC, BR-07); NULL nếu chuỗi lặp không giới hạn bằng mốc thời gian                                                                      |
| count          | integer     | Có                | CHECK `ck_recurring_rules_count`: `count IS NULL OR count >= 1`                    | NULL              | Số lần lặp tối đa; đối với chuỗi lặp không giới hạn trong file `.ics`, hệ thống tự động giới hạn tối đa 150 buổi theo US-11 AC11 để chống quá tải                          |
| created_at     | timestamptz | Không             |                                                                                         | now()             | Thời điểm tạo quy tắc (UTC)                                                                                                                                                  |
| updated_at     | timestamptz | Không             | Trigger `trg_recurring_rules_set_updated_at`                                          | now()             | Thời điểm sửa quy tắc gần nhất (UTC)                                                                                                                                         |

Quyền riêng tư: Dữ liệu cá nhân của sinh viên, không công khai cho người khác trong nhóm (BR-02).

Ràng buộc và chỉ mục theo migration:

- Chỉ mục `idx_recurring_rules_user_id` trên `(user_id)`.
- Trigger `trg_recurring_rules_set_updated_at` (BEFORE UPDATE) gọi `set_updated_at()`.
- Quy tắc xóa của khóa ngoại: `user_id` → `users.id`: RESTRICT.

**Bảng 4.10: Đặc tả dữ liệu bảng `imported_files`**

Mỗi dòng lưu nhật ký và siêu dữ liệu của một tệp lịch (`.ics` hoặc `.csv`) do sinh viên nạp vào hệ thống (thực thể: Nhật ký tệp nạp; US-11, US-15, U014, U015).

*Module: TV2 · Migration tạo bảng: `1795016290231_create-remaining-tables.ts`*

| **Tên cột**     | **Kiểu**     | **Cho phép rỗng** | **Khóa, ràng buộc**                                                                         | **Mặc định**      | **Ý nghĩa**                                                                                  |
|-----------------|--------------|-------------------|---------------------------------------------------------------------------------------------|-------------------|----------------------------------------------------------------------------------------------|
| id              | uuid         | Không             | Khóa chính (`pk_imported_files`)                                                          | gen_random_uuid() | Mã nhật ký tệp nạp (UUID v4)                                                                 |
| user_id         | uuid         | Không             | Khóa ngoại `fk_imported_files_user_id` → `users.id` (`ON DELETE RESTRICT`)            |                   | Sinh viên thực hiện nạp tệp                                                                  |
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

Mỗi dòng là một lượt đề xuất của hệ thống: đề xuất xếp lịch (US-17), khung giờ bù (US-20) hoặc tái xếp lịch (US-21). Các khung trong lượt đề xuất là các dòng `study_slots` có `status = 'proposed'` trỏ về lượt này (thực thể: Lượt đề xuất xếp lịch).

*Module: TV3 · Migration tạo bảng: `1795016290231_create-remaining-tables.ts`*

| **Tên cột**    | **Kiểu**    | **Cho phép rỗng** | **Khóa, ràng buộc**                                                                                                                                                                                 | **Mặc định**      | **Ý nghĩa**                                                                                                                                                                                                                      |
|----------------|-------------|-------------------|-----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|-------------------|----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| id             | uuid        | Không             | Khóa chính (`pk_schedule_proposals`)                                                                                                                                                              | gen_random_uuid() | Mã lượt đề xuất                                                                                                                                                                                                                  |
| user_id        | uuid        | Không             | Khóa ngoại `fk_schedule_proposals_user_id` → `users.id` (`ON DELETE RESTRICT`)                                                                                                                |                   | Sinh viên nhận đề xuất                                                                                                                                                                                                           |
| kind           | varchar(30) | Không             | CHECK `ck_schedule_proposals_kind`: `kind IN ('auto_plan', 'makeup', 'replan')`                                                                                                                 |                   | Loại đề xuất (`auto_plan`: bấm "Xếp lịch", US-17; `makeup`: khung giờ bù, US-20; `replan`: tái xếp khi có việc phát sinh, US-21)                                                                                           |
| status         | varchar(30) | Không             | CHECK `ck_schedule_proposals_status`: `status IN ('pending', 'accepted', 'rejected', 'outdated')`                                                                                               | `'pending'`     | Trạng thái lượt đề xuất (`pending`: đang chờ; `accepted`: đã chấp nhận hoặc đã chọn khung bù; `rejected`: sinh viên từ chối; `outdated`: lịch đã đổi hoặc có khung đã qua giờ bắt đầu, phải tính lại, 3.14) |
| missed_slot_id | uuid        | Có                | Khóa ngoại `fk_schedule_proposals_missed_slot_id` → `study_slots.id` (`ON DELETE CASCADE`); CHECK `ck_schedule_proposals_missed_slot`: `(kind = 'makeup') = (missed_slot_id IS NOT NULL)` | NULL              | Khung "Bỏ lỡ" cần bù. Chỉ có ở đề xuất `makeup`, các loại khác để rỗng                                                                                                                                                         |
| created_at     | timestamptz | Không             |                                                                                                                                                                                                     | now()             | Thời điểm tạo đề xuất (UTC), cũng là mốc bắt đầu của phạm vi 7 ngày (Bảng 1.3 đặc tả TV3)                                                                                                                                        |
| updated_at     | timestamptz | Không             | Trigger `trg_schedule_proposals_set_updated_at`                                                                                                                                                   | now()             | Thời điểm đổi trạng thái gần nhất (UTC)                                                                                                                                                                                          |

Quyền riêng tư: Dữ liệu cá nhân, chỉ chủ tài khoản (`user_id`) đọc được; không trả cho thành viên khác trong nhóm (BR-02).

Ràng buộc và chỉ mục theo migration:

- Chỉ mục duy nhất có điều kiện `uq_schedule_proposals_user_id_pending` trên `(user_id)` `WHERE status = 'pending'`.
- Chỉ mục `idx_schedule_proposals_user_id` trên `(user_id)`.
- Chỉ mục `idx_schedule_proposals_missed_slot_id` trên `(missed_slot_id)`.
- Cột `missed_slot_id` được thêm bằng `ALTER TABLE` sau khi tạo `study_slots` (khóa ngoại vòng, xem mục 4.1); `ck_schedule_proposals_missed_slot` bảo đảm `(kind = 'makeup') = (missed_slot_id IS NOT NULL)`; chỉ mục `idx_schedule_proposals_missed_slot_id` trên `(missed_slot_id)`.
- Trigger `trg_schedule_proposals_set_updated_at` (BEFORE UPDATE) gọi `set_updated_at()`.
- Quy tắc xóa của khóa ngoại: `user_id` → `users.id`: RESTRICT; `missed_slot_id` → `study_slots.id`: CASCADE.

**Bảng 4.12: Đặc tả dữ liệu bảng `study_slots`**

Mỗi dòng là một khung giờ học của một sinh viên cho một việc cần làm: khung đề xuất đang chờ, khung "Đã xếp", "Đã học" hoặc "Bỏ lỡ" (thực thể: Khung giờ học đề xuất).

*Module: TV3 · Migration tạo bảng: `1795016290231_create-remaining-tables.ts`*

| **Tên cột**      | **Kiểu**    | **Cho phép rỗng** | **Khóa, ràng buộc**                                                                                                                                                                               | **Mặc định**      | **Ý nghĩa**                                                                                                                                                              |
|------------------|-------------|-------------------|---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|-------------------|--------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| id               | uuid        | Không             | Khóa chính (`pk_study_slots`)                                                                                                                                                                   | gen_random_uuid() | Mã khung giờ học                                                                                                                                                         |
| user_id          | uuid        | Không             | Khóa ngoại `fk_study_slots_user_id` → `users.id` (`ON DELETE RESTRICT`)                                                                                                                     |                   | Chủ khung giờ học                                                                                                                                                        |
| task_id          | uuid        | Có                | Khóa ngoại `fk_study_slots_task_id` → `tasks.id` (`ON DELETE SET NULL`)                                                                                                                     | NULL              | Việc cần làm của khung. Cho phép rỗng vì khung "Đã học" và "Bỏ lỡ" được giữ khi việc bị xóa để còn thống kê                         |
| proposal_id      | uuid        | Có                | Khóa ngoại `fk_study_slots_proposal_id` → `schedule_proposals.id` (`ON DELETE SET NULL`); CHECK `ck_study_slots_proposal_required`: `status <> 'proposed' OR proposal_id IS NOT NULL` | NULL              | Lượt đề xuất đã tạo ra khung. Khung đang chờ bắt buộc có; khung đã chấp nhận giữ lại để truy vết                                                                         |
| replaces_slot_id | uuid        | Có                | Khóa ngoại `fk_study_slots_replaces_slot_id` → `study_slots.id` (`ON DELETE SET NULL`)                                                                                                      | NULL              | Chỉ dùng ở khung đề xuất của lượt `replan`: khung cũ sẽ bị dời. Khi sinh viên xác nhận, khung cũ bị xóa và khung này thành "Đã xếp"               |
| status           | varchar(30) | Không             | CHECK `ck_study_slots_status`: `status IN ('proposed', 'scheduled', 'studied', 'missed')`                                                                                                     | `'proposed'`    | Trạng thái khung (xem bảng ánh xạ nhãn ở đầu vùng TV3)                                                                                                                   |
| starts_at        | timestamptz | Không             |                                                                                                                                                                                                   |                   | Thời điểm bắt đầu (UTC, BR-07)                                                                                                                                           |
| ends_at          | timestamptz | Không             | CHECK `ck_study_slots_ends_after_starts`: `ends_at > starts_at`; CHECK `ck_study_slots_max_2_hours`: `ends_at - starts_at <= interval '2 hours'`                                        |                   | Thời điểm kết thúc (UTC, nửa mở `[starts_at, ends_at)`, BR-01, BR-07). Mỗi khung dài tối đa 2 giờ (khung giờ bù không dài hơn khung bị lỡ) |
| created_at       | timestamptz | Không             |                                                                                                                                                                                                   | now()             | Thời điểm tạo (UTC)                                                                                                                                                      |
| updated_at       | timestamptz | Không             | Trigger `trg_study_slots_set_updated_at`                                                                                                                                                        | now()             | Thời điểm sửa gần nhất (UTC)                                                                                                                                             |

Quyền riêng tư: Toàn bộ bảng là dữ liệu cá nhân. Không trả cho thành viên khác trong nhóm và không tính là bận khi tìm giờ họp (BR-02). TV5 chỉ đọc khung `studied` của chính người đang đăng nhập để thống kê (US-33).

Ràng buộc và chỉ mục theo migration:

- Chỉ mục `idx_study_slots_user_id_starts_at` trên `(user_id, starts_at)`.
- Chỉ mục `idx_study_slots_task_id` trên `(task_id)`.
- Chỉ mục `idx_study_slots_proposal_id` trên `(proposal_id)`.
- Chỉ mục `idx_study_slots_replaces_slot_id` trên `(replaces_slot_id)`.
- `ck_study_slots_proposal_required`: `status <> 'proposed' OR proposal_id IS NOT NULL`; `ck_study_slots_max_2_hours`: `ends_at - starts_at <= interval '2 hours'`.
- Trigger `trg_study_slots_set_updated_at` (BEFORE UPDATE) gọi `set_updated_at()`.
- Quy tắc xóa của khóa ngoại: `user_id` → `users.id`: RESTRICT; `task_id` → `tasks.id`: SET NULL; `proposal_id` → `schedule_proposals.id`: SET NULL; `replaces_slot_id` → `study_slots.id`: SET NULL.

**Bảng 4.13: Đặc tả dữ liệu bảng `meeting_proposals`**

Mỗi dòng là một đề xuất buổi họp nhóm do Người tổ chức họp tạo ra sau khi tìm giờ rảnh chung, ghi lại khung giờ được chọn để gửi lời mời đến các thành viên (US-23, U031, U032).

*Module: TV4 · Migration tạo bảng: `1795016290231_create-remaining-tables.ts`*

| **Tên cột**       | **Kiểu**     | **Cho phép rỗng** | **Khóa, ràng buộc**                                                                                                                                  | **Mặc định**      | **Ý nghĩa**                                                                                                 |
|-------------------|--------------|-------------------|------------------------------------------------------------------------------------------------------------------------------------------------------|-------------------|-------------------------------------------------------------------------------------------------------------|
| id                | uuid         | Không             | Khóa chính (`pk_meeting_proposals`)                                                                                                                | gen_random_uuid() | Mã đề xuất buổi họp                                                                                         |
| group_id          | uuid         | Không             | Khóa ngoại `fk_meeting_proposals_group_id` → `groups.id` (`ON DELETE CASCADE`)                                                                 |                   | Nhóm tổ chức buổi họp; khi nhóm bị xóa thì xóa toàn bộ đề xuất (, 4.8)                               |
| organizer_user_id | uuid         | Không             | Khóa ngoại `fk_meeting_proposals_organizer_user_id` → `users.id` (`ON DELETE RESTRICT`)                                                        |                   | Người tổ chức họp tạo đề xuất (Trưởng nhóm hoặc Thành viên được ủy quyền theo U036)                         |
| title             | varchar(200) | Không             | CHECK `ck_meeting_proposals_title_not_empty`: `char_length(title) >= 1`; CHECK `ck_meeting_proposals_title_trimmed`: `title = btrim(title)` |                   | Tên buổi họp; lưu chuỗi NFC đã cắt khoảng trắng, tối đa 200 code point (BR-08)                              |
| starts_at         | timestamptz  | Không             |                                                                                                                                                      |                   | Thời điểm bắt đầu buổi họp đề xuất (UTC, BR-07)                                                             |
| ends_at           | timestamptz  | Không             | CHECK `ck_meeting_proposals_ends_after_starts`: `ends_at > starts_at`                                                                           |                   | Thời điểm kết thúc buổi họp đề xuất (UTC, hiểu theo khoảng nửa mở `[starts_at, ends_at)` - BR-01, BR-07) |
| status            | varchar(30)  | Không             | CHECK `ck_meeting_proposals_status`: `status IN ('open', 'confirmed', 'cancelled')`                                                              | `'open'`        | Trạng thái đề xuất: `open` - đang chờ phản hồi; `confirmed` - đã xác nhận; `cancelled` - đã hủy       |
| location          | text         | Có                |                                                                                                                                                      | NULL              | Địa điểm họp (tùy chọn; cho phép rỗng vì người tổ chức không bắt buộc nhập)                                 |
| notes             | text         | Có                |                                                                                                                                                      | NULL              | Ghi chú thêm cho buổi họp (tùy chọn; cho phép rỗng)                                                         |
| created_at        | timestamptz  | Không             |                                                                                                                                                      | now()             | Thời điểm tạo (UTC)                                                                                         |
| updated_at        | timestamptz  | Không             | Trigger `trg_meeting_proposals_set_updated_at`                                                                                                     | now()             | Thời điểm sửa gần nhất (UTC)                                                                                |
| **id**                                   | **group_id**                             | **organizer_user_id**                    | **title**                  | **starts_at**              | **ends_at**                | **status**    | **location**     | **notes**                         | **created_at**             | **updated_at**             |
|------------------------------------------|------------------------------------------|------------------------------------------|----------------------------|----------------------------|----------------------------|---------------|------------------|-----------------------------------|----------------------------|----------------------------|
| `e1a2b3c4-5555-4666-8777-888899990001` | `7d2c9a51-6b3e-4f08-8a1d-5e9c2b4f7a33` | `0b8f6f5e-2c1a-4c7e-9d4b-3a5f1e7c9a10` | `Họp đồ án tuần 3`       | `2026-11-03 02:00:00+00` | `2026-11-03 04:00:00+00` | `confirmed` | `Phòng họp B2` | `NULL`                          | `2026-11-01 04:00:00+00` | `2026-11-02 08:30:00+00` |
| `e1a2b3c4-5555-4666-8777-888899990002` | `7d2c9a51-6b3e-4f08-8a1d-5e9c2b4f7a33` | `5c1e8d27-9a4b-4e3f-b6d1-2f7a0c8e4b19` | `Họp chốt demo sprint 1` | `2026-11-07 07:00:00+00` | `2026-11-07 08:00:00+00` | `cancelled` | `NULL`         | `Hủy do trùng lịch thi giữa kỳ` | `2026-11-05 03:00:00+00` | `2026-11-06 02:15:00+00` |
| `e1a2b3c4-5555-4666-8777-888899990003` | `7d2c9a51-6b3e-4f08-8a1d-5e9c2b4f7a33` | `0b8f6f5e-2c1a-4c7e-9d4b-3a5f1e7c9a10` | `Họp đồ án tuần 4`       | `2026-11-10 01:00:00+00` | `2026-11-10 03:00:00+00` | `open`      | `Phòng họp B2` | `Chuẩn bị slide demo`           | `2026-11-09 10:00:00+00` | `2026-11-09 10:00:00+00` |

Quyền riêng tư: Không có cột nào chứa dữ liệu lịch cá nhân của thành viên; bảng này chỉ lưu thông tin do Người tổ chức họp nhập vào và trả được cho mọi thành viên nhóm. Dữ liệu lịch cá nhân dùng để tìm giờ họp được truy vấn trực tiếp từ `fixed_events` và chỉ lấy `starts_at`, `ends_at` (BR-02).

Ràng buộc và chỉ mục theo migration:

- Chỉ mục `idx_meeting_proposals_group_id_starts_at` trên `(group_id, starts_at)`.
- Chỉ mục `idx_meeting_proposals_organizer_user_id` trên `(organizer_user_id)`.
- Trigger `trg_meeting_proposals_set_updated_at` (BEFORE UPDATE) gọi `set_updated_at()`.
- Quy tắc xóa của khóa ngoại: `group_id` → `groups.id`: CASCADE; `organizer_user_id` → `users.id`: RESTRICT.

**Bảng 4.14: Đặc tả dữ liệu bảng `meeting_invitations`**

Mỗi dòng là một lời mời gửi đến một thành viên nhóm cho một đề xuất buổi họp cụ thể, lưu trạng thái phản hồi của thành viên đó (U032, U033, U034, U036).

*Module: TV4 · Migration tạo bảng: `1795016290231_create-remaining-tables.ts`*

| **Tên cột**         | **Kiểu**    | **Cho phép rỗng** | **Khóa, ràng buộc**                                                                                                                                                                                               | **Mặc định**      | **Ý nghĩa**                                                                                                                                                 |
|---------------------|-------------|-------------------|-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|-------------------|-------------------------------------------------------------------------------------------------------------------------------------------------------------|
| id                  | uuid        | Không             | Khóa chính (`pk_meeting_invitations`)                                                                                                                                                                           | gen_random_uuid() | Mã lời mời                                                                                                                                                  |
| meeting_proposal_id | uuid        | Không             | Khóa ngoại `fk_meeting_invitations_meeting_proposal_id` → `meeting_proposals.id` (`ON DELETE CASCADE`); Duy nhất `uq_meeting_invitations_meeting_proposal_id_user_id`: `(meeting_proposal_id, user_id)` |                   | Đề xuất buổi họp liên kết; khi đề xuất bị xóa thì xóa toàn bộ lời mời                                                                                       |
| user_id             | uuid        | Không             | Khóa ngoại `fk_meeting_invitations_user_id` → `users.id` (`ON DELETE RESTRICT`)                                                                                                                             |                   | Thành viên được mời; dùng RESTRICT vì tài khoản không bị xóa trong phạm vi hiện tại                                                                         |
| status              | varchar(30) | Không             | CHECK `ck_meeting_invitations_status`: `status IN ('pending', 'accepted', 'declined', 'superseded')`                                                                                                          | `'pending'`     | Trạng thái lời mời: `pending` - chờ phản hồi; `accepted` - đã chấp nhận; `declined` - đã từ chối; `superseded` - đã thay thế bởi đề xuất mới (U032) |
| responded_at        | timestamptz | Có                |                                                                                                                                                                                                                   | NULL              | Thời điểm thành viên phản hồi lần cuối (UTC); NULL khi chưa phản hồi                                                                                        |
| created_at          | timestamptz | Không             |                                                                                                                                                                                                                   | now()             | Thời điểm tạo lời mời (UTC)                                                                                                                                 |
| updated_at          | timestamptz | Không             | Trigger `trg_meeting_invitations_set_updated_at`                                                                                                                                                                | now()             | Thời điểm sửa gần nhất (UTC)                                                                                                                                |
| **id**                                   | **meeting_proposal_id**                  | **user_id**                              | **status**   | **responded_at**           | **created_at**             | **updated_at**             |
|------------------------------------------|------------------------------------------|------------------------------------------|--------------|----------------------------|----------------------------|----------------------------|
| `d5e6f7a8-1111-4222-8333-aaaabbbb0001` | `e1a2b3c4-5555-4666-8777-888899990003` | `5c1e8d27-9a4b-4e3f-b6d1-2f7a0c8e4b19` | `accepted` | `2026-11-09 11:30:00+00` | `2026-11-09 10:00:00+00` | `2026-11-09 11:30:00+00` |
| `d5e6f7a8-1111-4222-8333-aaaabbbb0002` | `e1a2b3c4-5555-4666-8777-888899990003` | `9e4a7c13-2d5b-4f86-a1c7-6b3d8e0f5a42` | `declined` | `2026-11-09 12:10:00+00` | `2026-11-09 10:00:00+00` | `2026-11-09 12:10:00+00` |
| `d5e6f7a8-1111-4222-8333-aaaabbbb0003` | `e1a2b3c4-5555-4666-8777-888899990003` | `3f6b9d20-8c1e-4a57-b2d9-7e0a4c6f1b85` | `pending`  | `NULL`                   | `2026-11-09 10:00:00+00` | `2026-11-09 10:00:00+00` |

Quyền riêng tư: Không có cột dữ liệu lịch cá nhân; `status` phản hồi của từng thành viên là thông tin của buổi họp nhóm, trả được cho Người tổ chức họp. Danh sách thành viên đã chấp nhận/từ chối không trả tên sự kiện cá nhân (BR-02).

Ràng buộc và chỉ mục theo migration:

- Ràng buộc duy nhất `uq_meeting_invitations_meeting_proposal_id_user_id`: `(meeting_proposal_id, user_id)`.
- Chỉ mục `idx_meeting_invitations_meeting_proposal_id` trên `(meeting_proposal_id)`.
- Chỉ mục `idx_meeting_invitations_user_id` trên `(user_id)`.
- Trigger `trg_meeting_invitations_set_updated_at` (BEFORE UPDATE) gọi `set_updated_at()`.
- Quy tắc xóa của khóa ngoại: `meeting_proposal_id` → `meeting_proposals.id`: CASCADE; `user_id` → `users.id`: RESTRICT.

**Bảng 4.15: Đặc tả dữ liệu bảng `reminders`**

Mỗi dòng là một lịch nhắc việc của người dùng gắn với một việc cần làm sắp đến hạn, lưu thời điểm sẽ gửi thông báo nhắc (U035).

*Module: TV4 · Migration tạo bảng: `1795016290231_create-remaining-tables.ts`*

| **Tên cột** | **Kiểu**    | **Cho phép rỗng** | **Khóa, ràng buộc**                                                         | **Mặc định**      | **Ý nghĩa**                                                                                                                      |
|-------------|-------------|-------------------|-----------------------------------------------------------------------------|-------------------|----------------------------------------------------------------------------------------------------------------------------------|
| id          | uuid        | Không             | Khóa chính (`pk_reminders`)                                               | gen_random_uuid() | Mã nhắc việc                                                                                                                     |
| task_id     | uuid        | Không             | Khóa ngoại `fk_reminders_task_id` → `tasks.id` (`ON DELETE CASCADE`)  |                   | Việc cần làm được nhắc; khi việc bị xóa thì xóa toàn bộ nhắc việc liên quan (, U035: nhắc việc không gửi cho việc đã xóa) |
| user_id     | uuid        | Không             | Khóa ngoại `fk_reminders_user_id` → `users.id` (`ON DELETE RESTRICT`) |                   | Chủ sở hữu nhắc việc (người được nhắc)                                                                                           |
| remind_at   | timestamptz | Không             |                                                                             |                   | Thời điểm gửi thông báo nhắc (UTC, BR-07); hệ thống tính từ `tasks.due_at` trừ đi khoảng thời gian trước hạn                   |
| is_sent     | boolean     | Không             |                                                                             | false             | Đã gửi thông báo chưa; `false` - chờ gửi, `true` - đã gửi                                                                    |
| created_at  | timestamptz | Không             |                                                                             | now()             | Thời điểm tạo nhắc việc (UTC)                                                                                                    |
| updated_at  | timestamptz | Không             | Trigger `trg_reminders_set_updated_at`                                    | now()             | Thời điểm sửa gần nhất (UTC)                                                                                                     |
| **id**                                   | **task_id**                              | **user_id**                              | **remind_at**              | **is_sent** | **created_at**             | **updated_at**             |
|------------------------------------------|------------------------------------------|------------------------------------------|----------------------------|-------------|----------------------------|----------------------------|
| `f7a8b9c0-2222-4333-8444-ccccdddd0001` | `55555555-6666-4777-8888-999999999999` | `0b8f6f5e-2c1a-4c7e-9d4b-3a5f1e7c9a10` | `2026-11-11 17:00:00+00` | `true`    | `2026-11-11 01:00:00+00` | `2026-11-11 17:00:30+00` |
| `f7a8b9c0-2222-4333-8444-ccccdddd0002` | `55555555-6666-4777-8888-999999999999` | `0b8f6f5e-2c1a-4c7e-9d4b-3a5f1e7c9a10` | `2026-11-12 16:00:00+00` | `false`   | `2026-11-11 01:00:00+00` | `2026-11-11 01:00:00+00` |
| `f7a8b9c0-2222-4333-8444-ccccdddd0003` | `66666666-7777-4888-8999-000000000000` | `0b8f6f5e-2c1a-4c7e-9d4b-3a5f1e7c9a10` | `2026-11-12 16:00:00+00` | `false`   | `2026-11-11 01:30:00+00` | `2026-11-11 01:30:00+00` |

Quyền riêng tư: `remind_at` và trạng thái nhắc việc là dữ liệu cá nhân, chỉ trả cho chủ sở hữu (`user_id`), không trả cho thành viên khác trong nhóm (BR-02). Tên việc lấy từ `tasks.title`, không lưu lại ở bảng này; trường hợp việc bị xóa thì nhắc việc cũng bị xóa theo CASCADE nên không có tình huống nhắc việc mồ côi.

Ràng buộc và chỉ mục theo migration:

- Chỉ mục `idx_reminders_user_id_remind_at` trên `(user_id, remind_at)`.
- Chỉ mục `idx_reminders_task_id` trên `(task_id)`.
- Trigger `trg_reminders_set_updated_at` (BEFORE UPDATE) gọi `set_updated_at()`.
- Quy tắc xóa của khóa ngoại: `task_id` → `tasks.id`: CASCADE; `user_id` → `users.id`: RESTRICT.

**Bảng 4.16: Đặc tả dữ liệu bảng `kanban_cards`**

Mỗi dòng là một thẻ công việc trên bảng Kanban 3 cột cố định (`Cần làm`, `Đang làm`, `Đã xong`) của một nhóm đồ án (thực thể: Thẻ Kanban; `U041`-`U044`, `U046`). Thẻ Kanban lưu tên thẻ, hạn chót gồm ngày và giờ, người tạo và tối đa một người được giao; không có thời lượng ước tính (`BR-04`), không có mô tả riêng và không lưu thứ tự kéo thả thủ công (`position`).

*Module: TV5 · Migration tạo bảng: `1795016290231_create-remaining-tables.ts`*

| **Tên cột**         | **Kiểu**     | **Cho phép rỗng** | **Khóa, ràng buộc**                                                                                                                        | **Mặc định**      | **Ý nghĩa**                                                                                                                                                                                                              |
|---------------------|--------------|-------------------|--------------------------------------------------------------------------------------------------------------------------------------------|-------------------|--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| id                  | uuid         | Không             | Khóa chính (`pk_kanban_cards`)                                                                                                           | gen_random_uuid() | Mã thẻ Kanban (UUID v4)                                                                                                                                                                                                  |
| group_id            | uuid         | Không             | Khóa ngoại `fk_kanban_cards_group_id` → `groups.id` (`ON DELETE CASCADE`)                                                            |                   | Nhóm sở hữu thẻ; khi thành viên cuối cùng rời nhóm (`U007`), xóa nhóm sẽ tự động xóa toàn bộ thẻ thuộc nhóm                                                                                                            |
| title               | varchar(200) | Không             | CHECK `ck_kanban_cards_title_not_empty`: `char_length(title) >= 1`; CHECK `ck_kanban_cards_title_trimmed`: `title = btrim(title)` |                   | Tên thẻ Kanban; lưu chuỗi Unicode chuẩn hóa NFC đã cắt khoảng trắng hai đầu, dài 1-200 code point (`BR-08`)                                                                                                            |
| status              | varchar(30)  | Không             | CHECK `ck_kanban_cards_status`: `status IN ('todo', 'in_progress', 'done')`                                                            | `'todo'`        | Cột trạng thái cố định của thẻ (`todo`: Cần làm, `in_progress`: Đang làm, `done`: Đã xong); thẻ mới tạo luôn vào cột `Cần làm` (`U041`, `U042`)                                                     |
| due_at              | timestamptz  | Không             |                                                                                                                                            |                   | Hạn chót của thẻ gồm cả ngày và giờ, lưu UTC (`BR-04`, `BR-07`); cho phép lưu hạn chót đã qua kèm cảnh báo ở API (`U041`, `U046`)                                                                                |
| created_by_user_id  | uuid         | Không             | Khóa ngoại `fk_kanban_cards_created_by_user_id` → `users.id` (`ON DELETE RESTRICT`)                                                  |                   | Sinh viên đã tạo thẻ (quy tắc vai trò + `_user_id` theo và 1.8); dùng kiểm tra quyền sửa/xóa (`U046`). Nếu người tạo rời nhóm, thẻ giữ lại trên bảng để Trưởng nhóm quản lý                                 |
| assigned_to_user_id | uuid         | Có                | Khóa ngoại `fk_kanban_cards_assigned_to_user_id` → `users.id` (`ON DELETE RESTRICT`)                                                 | NULL              | Thành viên nhóm được giao phụ trách thẻ (`U043`). Cho phép `NULL` vì thẻ mới mặc định chưa giao (`U041`), Trưởng nhóm có thể bỏ giao (`U043`) và tự động đặt về `NULL` khi người được giao rời nhóm (`U007`) |
| created_at          | timestamptz  | Không             |                                                                                                                                            | now()             | Thời điểm tạo thẻ (UTC, `BR-07`); làm tiêu chí sắp xếp phụ khi hai thẻ trùng `due_at` (thẻ tạo trước nằm trên theo `U041`, `U042`)                                                                               |
| updated_at          | timestamptz  | Không             | Trigger `trg_kanban_cards_set_updated_at`                                                                                                | now()             | Thời điểm sửa thẻ gần nhất (UTC, `BR-07`); cập nhật tự động qua trigger dùng chung `set_updated_at()`                                                                                                                |
| **id**                                   | **group_id**                             | **title**                                        | **status**      | **due_at**                 | **created_by_user_id**                   | **assigned_to_user_id**                  | **created_at**             | **updated_at**             |
|------------------------------------------|------------------------------------------|--------------------------------------------------|-----------------|----------------------------|------------------------------------------|------------------------------------------|----------------------------|----------------------------|
| `c3d4e5f6-3333-4444-8555-666677778888` | `7d2c9a51-6b3e-4f08-8a1d-5e9c2b4f7a33` | `Chốt quy ước 3 cột bảng Kanban với nhóm`      | `done`        | `2026-11-11 10:00:00+00` | `5c1e8d27-9a4b-4e3f-b6d1-2f7a0c8e4b19` | `0b8f6f5e-2c1a-4c7e-9d4b-3a5f1e7c9a10` | `2026-11-09 03:00:00+00` | `2026-11-10 04:20:00+00` |
| `a1b2c3d4-1111-4222-8333-444455556666` | `7d2c9a51-6b3e-4f08-8a1d-5e9c2b4f7a33` | `Hoàn thiện sơ đồ ERD và từ điển dữ liệu nhóm` | `in_progress` | `2026-11-13 10:00:00+00` | `0b8f6f5e-2c1a-4c7e-9d4b-3a5f1e7c9a10` | `5c1e8d27-9a4b-4e3f-b6d1-2f7a0c8e4b19` | `2026-11-10 08:15:00+00` | `2026-11-10 09:30:00+00` |
| `b2c3d4e5-2222-4333-8444-555566667777` | `7d2c9a51-6b3e-4f08-8a1d-5e9c2b4f7a33` | `Chuẩn bị dữ liệu test cho kịch bản demo 2`    | `todo`        | `2026-11-14 15:00:00+00` | `0b8f6f5e-2c1a-4c7e-9d4b-3a5f1e7c9a10` | `NULL`                                 | `2026-11-10 10:00:00+00` | `2026-11-10 10:00:00+00` |

Quyền riêng tư: Thẻ Kanban là dữ liệu dùng chung trong phạm vi nhóm (`group_id`); chỉ các thành viên hiện tại của nhóm đó mới được xem và thao tác (`403 FORBIDDEN` ở tầng API với người ngoài nhóm, `U041`-`U044`, `U046`). API trả `display_name` của người tạo và người được giao (lấy từ `users.display_name`), không bao giờ trả `email`, `password_hash`, hay lịch và việc cá nhân (`fixed_events`, `tasks`, `study_slots`) của bất kỳ thành viên nào (`BR-02`). Quyền giao/bỏ giao thẻ (`U043`) và sửa/xóa thẻ của người khác (`U046`) kiểm tra theo `role = 'leader'` trong `group_members` tại API, không chỉ ẩn nút ở giao diện. Chức năng thống kê giờ học tuần (`US-33`, `U045`) đọc `study_slots` của riêng người dùng đang đăng nhập, không chia sẻ sang thành viên khác (`BR-02`).

Ràng buộc và chỉ mục theo migration:

- Chỉ mục `idx_kanban_cards_group_id_due_at_created_at` trên `(group_id, due_at ASC, created_at ASC)`.
- Chỉ mục `idx_kanban_cards_created_by_user_id` trên `(created_by_user_id)`.
- Chỉ mục `idx_kanban_cards_assigned_to_user_id` trên `(assigned_to_user_id)`.
- Trigger `trg_kanban_cards_set_updated_at` (BEFORE UPDATE) gọi `set_updated_at()`.
- Quy tắc xóa của khóa ngoại: `group_id` → `groups.id`: CASCADE; `created_by_user_id` → `users.id`: RESTRICT; `assigned_to_user_id` → `users.id`: RESTRICT.

#### 4.2.4 Tổng hợp chỉ mục

Mọi cột khóa ngoại đều được lập chỉ mục hoặc đứng đầu một chỉ mục/ràng buộc duy nhất, nhằm phục vụ truy vấn lịch theo khoảng thời gian, danh sách nhóm của người dùng, nhắc việc đến hạn và bảng Kanban theo hạn chót. Chi tiết từng chỉ mục nằm ở phần "Ràng buộc và chỉ mục" của từng bảng trong mục 4.2.3.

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
