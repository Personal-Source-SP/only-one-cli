---
slug: herdr-workspace-board
created_at: 2026-12-23T15:49:17.708Z
status: concept
depends_on: []
---

# Concept: Herdr Workspace Layout và Only-One Board

> **Phụ thuộc (`depends_on`)**: Không.

## 1. Problem & Goal

### Problem (Current Bottlenecks & Deficiencies)
- **Context & Trigger**: Người dùng chạy nhiều coding agent trong Herdr Desktop trên các dự án dùng `only-one`.
- **Symptom & Defect**:
  - Herdr hiển thị agent nhưng không hiển thị tasks, archives, rules và `INDEX.md`.
  - Người dùng phải chuyển qua lại giữa Herdr và IDE để xem file, sửa file và quản lý Git.
- **Root Cause**: Herdr không biết cấu trúc folder `only-one`. `only-one-cli` chưa cài được mod hoặc layout cho Herdr.
- **Impact / Blast Radius**: Người dùng khó biết task nào đang chờ. Việc điều phối nhiều agent sau này thiếu nguồn trạng thái chung.

### Goal (Target Technical Outcomes)
- **Core Goal**: Cung cấp một layout Herdr gồm agent, board `only-one`, file và Git trong cùng cửa sổ.
- **Acceptance Criteria**:
  - Board liệt kê đủ tasks, archives, rules và `INDEX.md` của dự án đang chọn.
  - Board cập nhật trong vòng 2 giây sau khi file trong folder `only-one` thay đổi trên máy local.
  - Người dùng mở, sửa, lưu và xoá file mà không rời Herdr.
  - Người dùng xem diff, stage và commit mà không rời Herdr.
  - Danh sách agent phân biệt rõ bốn trạng thái: đang chạy, chờ bạn, vừa xong và rảnh.
  - Người dùng ẩn hoặc hiện riêng panel Board và panel File bằng nút hoặc phím tắt.
  - Herdr giữ trạng thái ẩn/hiện sau khi người dùng mở lại ứng dụng.
  - Cây thư mục hiển thị toàn bộ source của dự án và đánh dấu file đã đổi.
  - Thanh Git luôn hiển thị nhánh hiện tại, số commit cần pull và số commit cần push.
  - CLI cài, cập nhật và gỡ bộ layout mà không ghi đè cấu hình Herdr của người dùng.
  - Mod vượt qua lệnh kiểm tra mod của Herdr và test tự động trong repo.

## 2. Scope Boundaries
- **In-Scope**:
  - Layout riêng gồm danh sách agent, terminal ở giữa và panel Board, File, Git.
  - Trạng thái từng agent và tổng số agent theo trạng thái.
  - Ẩn/hiện độc lập cho panel Board và panel File.
  - Cây thư mục source: mở/thu gọn folder, tìm file và ẩn/hiện file bị Git bỏ qua.
  - Thanh Git: nhánh hiện tại, tự động fetch, nút Pull và nút Push.
  - Board đọc `only-one`, có tìm kiếm và màn hình xem Markdown.
  - Sửa nhanh file text: tô màu cú pháp, lưu chủ động, cảnh báo khi file đã đổi trên đĩa.
  - Xoá file có hộp thoại xác nhận và chuyển file vào Thùng rác.
  - Tái sử dụng danh sách agent của Herdr và mod Git của cộng đồng.
  - Cài đặt, cập nhật và gỡ bỏ qua `only-one-cli`.
- **Explicit Out-of-Scope**:
  - Vai trò Quản lý, Dev, Tester, Trợ lý, BA và việc giao task tự động. Concept tiếp theo xử lý phần này.
  - Kênh liên lạc bên ngoài như Telegram hoặc Slack.
  - Kéo thả để đổi trạng thái task.
  - Force push, tự động merge và tự động rebase.
  - Tính năng IDE như autocomplete, LSP, debug và giải quyết conflict trực quan.
  - Herdr bản terminal, máy remote qua SSH và việc dựng lại TUI bằng Go.

## 3. Proposed Solution & Core Mechanism

### Phương án đã cân nhắc

| Phương án | Ưu điểm | Nhược điểm | Độ phức tạp | Kết luận |
| :--- | :--- | :--- | :--- | :--- |
| **1. Mod Herdr đi kèm CLI** | Cùng cửa sổ với agent; board đổi cùng cấu trúc `only-one` | Phụ thuộc API mod của Herdr | Trung bình | **Đã chọn** |
| **2. Cấu hình riêng trên một máy** | Làm nhanh nhất | Không có version, test và cách chia sẻ | Thấp | Loại |
| **3. Repo mod riêng** | CLI gọn hơn | Thêm một repo; dễ lệch cấu trúc `only-one` | Trung bình | Loại |

### Core Mechanism
- **Nguồn sự thật**: Folder `only-one` giữ toàn bộ trạng thái. Board không tạo kho trạng thái thứ hai.
- **Suy ra trạng thái**: Board đọc các tài liệu có trong folder task và metadata của chúng.

| Dữ liệu trong task | Trạng thái trên board |
| :--- | :--- |
| Chỉ có `concept.md` | Ý tưởng |
| Có `plan.md` hoặc `debug.md` | Đã có kế hoạch |
| Có `evidence.md` | Đã kiểm chứng |
| Không khớp quy tắc nào | Không rõ |

- **Tái sử dụng**: Herdr cung cấp danh sách agent, trình soạn thảo cơ bản, hộp thoại và cơ chế theo dõi folder.
- **Đồng bộ Git**: Herdr tự fetch định kỳ để cập nhật số commit. Người dùng bấm nút để pull hoặc push.
- **Pull an toàn**: Pull chỉ chạy khi nhánh có thể fast-forward. Trường hợp khác, panel nêu lý do và dừng.
- **Phân phối**: CLI giới thiệu thay đổi, chờ người dùng duyệt, sau đó cài layout dưới tên riêng.

### Conceptual Flow
```mermaid
flowchart TD
    CLI["only-one-cli"] -->|"cài sau khi người dùng duyệt"| Layout["Layout only-one trong Herdr"]
    Space["Dự án đang chọn"] --> Check{"Có folder only-one?"}
    Layout --> Space
    Check -->|"không"| Empty["Màn hình hướng dẫn khởi tạo"]
    Check -->|"có"| Board["Board: tasks, archives, rules, index"]
    Board --> View["Xem Markdown hoặc file"]
    View --> Edit["Sửa file"]
    Edit --> Conflict{"File đã đổi trên đĩa?"}
    Conflict -->|"có"| Warn["Cảnh báo và giữ bản đang sửa"]
    Conflict -->|"không"| Save["Lưu file"]
    Save -->|"theo dõi thay đổi"| Board
    Save --> Git["Panel Git: diff, stage, commit"]
```

### UI Wireframe

Hiện đủ các panel:
```text
+------------------------------------------------------------------------------+
| only-one-cli | nhánh: main  pull 2  push 1  [Pull] [Push] | [Board] [File]   |
+----------------+--------------------------------+----------------------------+
| AGENTS         | Terminal | plan.md  x          | BOARD                 [ẩn] |
| 1 chạy, 1 chờ  +--------------------------------+ v Tasks (3)                |
| 1 rảnh         |                                |   Ý tưởng        1         |
|                |                                |   Đã có kế hoạch 2         |
| * codex  chạy  |  Terminal của agent            | > Archives   > Rules       |
| ! claude chờ   |  hoặc nội dung file            +----------------------------+
| - claude rảnh  |  hoặc diff                     | FILE | GIT            [ẩn] |
|                |                                | v src                      |
|                |                                |   v commands               |
|                |                                |       setup.ts   M         |
|                |  [Xem] [Sửa] [Lưu] [Xoá]       | > test                     |
+----------------+--------------------------------+----------------------------+
```

Ẩn cả Board và File, terminal chiếm phần còn lại:
```text
+------------------------------------------------------------------------------+
| only-one-cli | nhánh: main  pull 2  push 1  [Pull] [Push] | [Board] [File]   |
+----------------+-------------------------------------------------------------+
| AGENTS         | Terminal của agent                                          |
+----------------+-------------------------------------------------------------+
```

### UI State Matrix

| Trạng thái | Hiển thị | Hành động |
| :--- | :--- | :--- |
| **Empty** | "Chưa có task" | Gợi ý lệnh `/only-one-idea` |
| **Chưa khởi tạo** | "Dự án chưa dùng only-one" | Gợi ý lệnh cài đặt |
| **Loading** | Danh sách cũ kèm dấu hiệu đang tải | Không khoá thao tác |
| **Error** | Tên file lỗi và lý do ngắn | Thử lại hoặc mở file gốc |
| **Git không pull/push được** | Lý do: có thay đổi chưa commit, nhánh phân kỳ hoặc chưa có upstream | Mở panel Git |
| **Populated** | Task theo trạng thái, archives, rules | Xem, sửa, xoá |

## 4. Critical Risks & Edge Cases (Phân tích Rủi ro & Cơ chế Phòng vệ)
- **Rủi ro 1: Agent và người dùng cùng sửa một file**
  - *Mặt tiêu cực / Nguy cơ*: Bản lưu sau ghi đè nội dung của bản trước.
  - *Cơ chế phòng vệ*: So sánh nội dung gốc trước khi lưu. Nếu khác, dừng lưu và cho người dùng xem khác biệt.
- **Rủi ro 2: Xoá nhầm file**
  - *Mặt tiêu cực / Nguy cơ*: Người dùng mất tài liệu chưa commit.
  - *Cơ chế phòng vệ*: Hiện tên file, yêu cầu xác nhận và dùng Thùng rác. Từ chối mọi đường dẫn ngoài dự án.
- **Rủi ro 3: Herdr thay đổi API mod**
  - *Mặt tiêu cực / Nguy cơ*: Panel ngừng hoạt động sau khi Herdr cập nhật.
  - *Cơ chế phòng vệ*: Ghi rõ phiên bản đã kiểm tra. CLI chạy kiểm tra mod sau khi cài và báo lỗi rõ ràng.
- **Rủi ro 4: Ghi đè cấu hình Herdr**
  - *Mặt tiêu cực / Nguy cơ*: Người dùng mất layout hoặc phím tắt riêng.
  - *Cơ chế phòng vệ*: Dùng tên riêng, không sửa layout hiện có và chỉ gỡ file do CLI đã cài.
- **Rủi ro 5: Mod bên thứ ba chạy với toàn quyền**
  - *Mặt tiêu cực / Nguy cơ*: Một bản cập nhật xấu có thể đọc dữ liệu hoặc chạy lệnh trên máy.
  - *Cơ chế phòng vệ*: Cố định phiên bản, đọc mã trước khi nâng cấp và giữ thông tin license Apache 2.0.
- **Rủi ro 6: Nhiều worktree chứa cùng một task**
  - *Mặt tiêu cực / Nguy cơ*: Board hiển thị trạng thái cũ hoặc trùng task.
  - *Cơ chế phòng vệ*: Board chỉ đọc worktree của space đang chọn và hiển thị tên branch.
- **Rủi ro 7: Pull khi agent đang sửa code**
  - *Mặt tiêu cực / Nguy cơ*: File đổi giữa chừng khiến agent làm việc trên nội dung cũ.
  - *Cơ chế phòng vệ*: Cảnh báo khi có agent đang chạy trong cùng thư mục và yêu cầu xác nhận.
- **Rủi ro 8: Push ngoài ý muốn**
  - *Mặt tiêu cực / Nguy cơ*: Code chưa kiểm tra hoặc secret lên remote; push vào nhánh chính có thể kích hoạt deploy.
  - *Cơ chế phòng vệ*: Chỉ push khi người dùng bấm nút. Yêu cầu xác nhận với nhánh chính và cấm force push.
