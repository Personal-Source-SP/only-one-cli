---
slug: add-specialist-subagents
created_at: 2026-12-20T21:12:00+07:00
status: concept
depends_on: []
---

# Concept: Bổ sung 5 Subagent Chuyên biệt ở Chế độ Read-Only

## 1. Problem & Goal

### Problem (Current Bottlenecks & Deficiencies)
- **Context & Trigger**: Hệ thống hiện có 6 subagent tập trung vào code scouting, security review, và testing; chưa có subagent chuyên biệt cho GitHub, UI/UX, báo cáo tiến độ, BA nghiệp vụ, và Database.
- **Symptom & Defect**: Khi cần phân tích PR/issue, đánh giá giao diện, tổng hợp báo cáo tiến độ, giải đáp nghiệp vụ dự án, hoặc rà soát schema/query, main agent phải gánh toàn bộ ngữ cảnh thô.
- **Root Cause**: Thiếu các vai trò tư vấn chuyên môn tách biệt ngữ cảnh với quyền hạn read-only an toàn.
- **Impact / Blast Radius**: Tăng tốn token trên phiên chính, phản hồi thiếu chuẩn cấu trúc digest, và giảm chất lượng phân tích chuyên sâu.

### Goal (Target Technical Outcomes)
- **Core Goal**: Bổ sung 5 subagent phẳng chuẩn Antigravity và Claude Code (`github-analyst`, `ui-ux-designer`, `progress-assistant`, `project-ba`, `database-advisor`), tất cả ở chế độ read-only / tư vấn.
- **Acceptance Criteria**:
  - `AC-1`: Cả 5 subagent đều khai báo khóa quyền ghi (`disallowedTools: [write_file, edit_file]`) và viết system prompt bằng tiếng Anh theo chuẩn hiện có.
  - `AC-2`: `github-analyst` phân tích PR, issue, commit, conflict, review comments ở chế độ chỉ đọc và trả về **GitHub Digest**.
  - `AC-3`: `ui-ux-designer` tham khảo các skills UI/UX liên quan (`ui-ux-pro-max`, `ui-styling`, `design`, `design-system`, `brand`) khi có sẵn để đưa ra **UX Review Digest** chính xác và wireframe ASCII.
  - `AC-4`: `progress-assistant` chỉ đọc dữ liệu local trong repo (`tasks`, `git log`), trả **Progress Digest** và hỗ trợ **soạn báo cáo tiến độ theo yêu cầu** (daily standup, weekly summary, milestone recap).
  - `AC-5`: `project-ba` chỉ đọc tài liệu và mã nguồn local trong repo (`tasks`, `rules`, `archives`, `CONTEXT`), trả **BA Answer Digest** kèm trích dẫn nguồn và điểm còn mơ hồ.
  - `AC-6`: `database-advisor` tham khảo các skills Database liên quan (`postgres-patterns`, `database-migrations`) và dùng công cụ kiểm tra ở chế độ chỉ đọc để trả **DB Audit Digest**.
  - `AC-7`: Đăng ký đầy đủ 5 subagent mới vào manifest để CLI đồng bộ được cho Antigravity, Claude Code, và Cursor.

## 2. Scope Boundaries
- **In-Scope**:
  - Tạo 5 file định nghĩa subagent phẳng (tiếng Anh, chuẩn cấu trúc Digest, khóa quyền ghi).
  - Đăng ký metadata 5 subagent mới trong manifest chung.
  - Chỉ định rõ việc tận dụng skills hiện có cho `ui-ux-designer` và `database-advisor`, cũng như khả năng viết báo cáo theo yêu cầu cho `progress-assistant`.
- **Explicit Out-of-Scope**:
  - Tạo script helper riêng cho từng subagent mới.
  - Cấp quyền sửa source code, chạy migration ghi dữ liệu, hoặc tạo/merge PR trực tiếp cho 5 subagent này.
  - Kết nối MCP ngoài cho `progress-assistant` và `project-ba`.
  - Thay đổi logic đồng bộ subagent của CLI.

## 3. Proposed Solution & Core Mechanism
- **Core Mechanism**: Áp dụng **Phương án A (5 file `.md` phẳng chuẩn native)** đồng nhất với 6 subagent hiện có:
  - Mỗi subagent cô lập ngữ cảnh của main agent, chỉ nhận nhiệm vụ chuyên biệt và trả về Markdown Digest ngắn gọn.
  - `ui-ux-designer` đọc thêm hướng dẫn từ các skills thiết kế đã cài đặt để chuẩn hóa tiêu chí layout, màu sắc, typography, accessibility, và token.
  - `progress-assistant` quét trạng thái task local và lịch sử git, vừa báo cáo nhanh vừa viết báo cáo theo định dạng người dùng yêu cầu.
  - `database-advisor` kết hợp skills database đã cài đặt và công cụ kiểm tra chỉ đọc để phát hiện vấn đề schema, index, N+1 query, transaction lock, và rủi ro migration.
- **Conceptual Flow / Domain Model**:
```mermaid
flowchart LR
    A["Main Agent / Người dùng"] --> B{"Chọn vai trò tư vấn"}
    B --> C["github-analyst (PR, issue, commit)"]
    B --> D["ui-ux-designer (+ UI/UX skills)"]
    B --> E["progress-assistant (local + báo cáo theo yêu cầu)"]
    B --> F["project-ba (local docs, rules, CONTEXT)"]
    B --> G["database-advisor (+ DB skills và read-only tools)"]
    C --> H["Trả Digest có cấu trúc (read-only)"]
    D --> H
    E --> H
    F --> H
    G --> H
```

## 4. Critical Risks & Edge Cases (Phân tích Rủi ro & Cơ chế Phòng vệ)
- **Rủi ro 1: Subagent tự ý chỉnh sửa mã nguồn hoặc dữ liệu database**
  - *Mặt tiêu cực / Nguy cơ*: Làm hỏng code hoặc dữ liệu thật trong lúc đang phân tích/tư vấn.
  - *Cơ chế phòng vệ*: Bắt buộc `disallowedTools: [write_file, edit_file]` cho cả 5 subagent và chỉ cho phép lệnh kiểm tra chỉ đọc (`SELECT`/`EXPLAIN`/schema inspect) trong `database-advisor`.
- **Rủi ro 2: Skill tham chiếu không tồn tại ở máy người dùng**
  - *Mặt tiêu cực / Nguy cơ*: `ui-ux-designer` hoặc `database-advisor` bị kẹt nếu skill chưa được cài đặt.
  - *Cơ chế phòng vệ*: Quy định rõ chỉ đọc skill nếu có sẵn trong danh sách skills; nếu không có thì tự fallback về nguyên tắc chuẩn ngành và nêu rõ trong Digest.
- **Rủi ro 3: Subagent `github-analyst` gặp repo chưa đăng nhập GitHub CLI / thiếu MCP**
  - *Mặt tiêu cực / Nguy cơ*: Không lấy được PR/issue từ remote dẫn tới báo cáo trống hoặc đoán mò.
  - *Cơ chế phòng vệ*: Fallback sang `git log` local và ghi rõ phần dữ liệu remote chưa truy cập được, tuyệt đối không bịa số liệu.
