---
slug: task-doc-format-hard-gate
created_at: 2026-12-23T04:32:16.495Z
status: concept
depends_on: []
---

# Concept: Hard Gate Validator for Task Docs and Mermaid Diagrams

> **Phụ thuộc (`depends_on`)**: Không

## 1. Problem & Goal

### Problem (Current Bottlenecks & Deficiencies)
- **Context & Trigger**: Khi agent tạo hoặc sửa các tài liệu quy trình (`concept.md`, `plan.md`, `debug.md`, `review.md`) trong `only-one/tasks/`.
- **Symptom & Defect**: Tài liệu sinh ra đôi khi thiếu section bắt buộc, sai metadata, lệch cấu trúc task block, hoặc chứa sơ đồ Mermaid lỗi hiển thị.
- **Root Cause**:
  - Quy chuẩn format chỉ được mô tả bằng văn bản trong `SKILL.md`, không có cổng chặn tự động trước khi ghi đĩa.
  - `only-one-idea` chưa có validator riêng cho `concept.md`.
  - Các validator hiện có phụ thuộc gói ngoài (ví dụ `validate-plan.ts` lỗi thiếu `js-yaml`) nên dễ crash và bị bỏ qua.
- **Impact / Blast Radius**:
  - Người dùng phải kiểm tra và yêu cầu agent sửa lại định dạng nhiều lượt.
  - Sơ đồ Mermaid trong `concept.md` và `plan.md` không render được trên trình xem Markdown.
  - Các skill downstream (`/only-one-plan`, `/only-one-apply`) nhận input sai chuẩn.

### Goal (Target Technical Outcomes)
- **Core Goal**: Thiết lập một **Hard Gate (`PreToolUse` fail-closed)** dùng engine validator **zero-dependency** duy nhất để kiểm tra schema và cú pháp Mermaid trước khi ghi mọi task doc xuống đĩa.
- **Acceptance Criteria**:
  - Engine validator thuần Node.js ESM kiểm tra đủ 4 loại tài liệu: `concept.md`, `plan.md`, `debug.md`, `review.md`.
  - Bộ kiểm tra Mermaid tĩnh phát hiện các lỗi render phổ biến: fence chưa đóng, loại diagram không hỗ trợ, label thiếu ngoặc kép khi chứa ký tự đặc biệt, bẫy `[/` hoặc `[\`, ký tự `&`/`<`/`>`, ngoặc vuông lồng nhau, subgraph sai cú pháp.
  - `pre-tool` hook chặn ngay (`deny`) mọi thao tác ghi/sửa sai chuẩn và trả danh sách lỗi cụ thể kèm hướng sửa.
  - Loại bỏ lỗi thiếu `js-yaml` bằng cách dùng chung 1 engine validator cho cả hook và các script `validate-*.ts`.
  - Bổ sung kiểm thử đơn vị phủ đủ happy path, boundary (`Edit` chunk lẻ) và failure cases.

## 2. Scope Boundaries
- **In-Scope**:
  - Xây dựng shared zero-dependency validator cho `concept.md`, `plan.md`, `debug.md`, `review.md` và Mermaid tĩnh.
  - Đăng ký Hard Gate mới (`fail-closed`) vào hook dispatcher tiền công cụ (`PreToolUse`) và metadata cấu hình hook.
  - Tái sử dụng engine chung cho `validate-concept.ts` (mới) và các validator hiện có (`validate-plan.ts`, `validate-debug.ts`, `validate-review.ts`).
  - Xử lý an toàn cho cả thao tác ghi toàn file (`Write`) và sửa từng đoạn (`Edit`).
  - Bổ sung unit tests xác minh chặn đúng lỗi, không chặn nhầm tài liệu hợp lệ hoặc tài liệu ngoài `only-one/tasks/`.
- **Explicit Out-of-Scope**:
  - Không thêm dependency nặng (`mermaid`, `jsdom`, trình duyệt headless) vào hook hoặc validator.
  - Không áp đặt Hard Gate lên file Markdown thông thường ngoài `only-one/tasks/`.
  - Không tự động sửa ngầm nội dung file thay agent (chỉ chặn kèm báo lỗi rõ ràng).
  - Không thay đổi giao diện hay cấu trúc của các skill ngoài phần validator/hook liên quan.

## 3. Proposed Solution & Core Mechanism
- **Selected Option**: Option 1 — Shared Zero-Dep Validator Engine + `pre-tool` Hard Gate (`fail-closed`).
- **Why Option 1**:
  - Thời gian thực thi rất nhanh (< 10ms), không spawn tiến trình phụ `npx tsx`.
  - Zero-dependency, hoạt động ổn định trên mọi dự án đích kể cả khi chưa cài `js-yaml` hay `tsx`.
  - Giữ một nguồn sự thật duy nhất (SSOT) giữa hook tự động và các script kiểm tra thủ công.
- **Core Mechanism**:
  - Khi agent gọi tool ghi hoặc sửa một file khớp `only-one/tasks/*/{concept,plan,debug,review}.md`, `pre-tool` Hard Gate kích hoạt trước khi chạm đĩa.
  - Engine validator bóc tách frontmatter (zero-dep parser), kiểm tra cấu trúc bắt buộc theo từng loại tài liệu, và quét mọi khối mã `mermaid` bằng bộ quy tắc tĩnh.
  - Với thao tác sửa từng đoạn (`Edit`), validator áp dụng kiểm tra cục bộ an toàn (ưu tiên ghép patch trên nội dung gốc nếu đọc được, hoặc chỉ kiểm tra các khối Mermaid trong chunk).
  - Nếu có bất kỳ vi phạm nào, hook trả quyết định `deny` kèm danh sách lỗi ngắn gọn để agent sửa ngay trong lượt kế tiếp.
- **Alternatives Considered**:
  - *Option 2 (Hook gọi `npx tsx validate-*.ts`)*: Chậm mỗi lần ghi file và dễ crash ở repo thiếu `tsx`/`js-yaml`.
  - *Option 3 (Nhúng parser `mermaid` thật vào hook)*: Đòi hỏi dependency lớn và môi trường DOM, trái nguyên tắc hook nhẹ zero-dep.
- **Conceptual Flow / Domain Model**:
```mermaid
flowchart LR
    Agent["Agent Write or Edit task doc"] --> Gate["pre-tool Hard Gate"]
    Gate --> Engine["Shared Zero-Dep Validator"]
    Engine --> DocCheck["Validate frontmatter, sections, diffs"]
    Engine --> MermaidCheck["Validate Mermaid syntax rules"]
    DocCheck --> Verdict{"All checks passed?"}
    MermaidCheck --> Verdict
    Verdict -->|"No"| Deny["Deny write with actionable errors"]
    Deny --> Agent
    Verdict -->|"Yes"| Allow["Write artifact to disk"]
```

## 4. Critical Risks & Edge Cases (Phân tích Rủi ro & Cơ chế Phòng vệ)
- **Rủi ro 1: Chặn nhầm khi agent sửa từng đoạn nhỏ bằng `Edit`**
  - *Mặt tiêu cực / Nguy cơ*: Payload của `Edit` chỉ chứa đoạn văn bản thay thế; kiểm tra đủ toàn bộ heading sẽ gây báo lỗi giả 100%.
  - *Cơ chế phòng vệ*: Phân biệt rõ `Write` (validate toàn file) và `Edit` (mô phỏng áp dụng patch lên file hiện có rồi validate; nếu không xác định được đoạn gốc thì chỉ validate các khối Mermaid trong chunk).
- **Rủi ro 2: Lệch luật kiểm tra (SSOT Drift) giữa hook và script**
  - *Mặt tiêu cực / Nguy cơ*: Cập nhật luật ở script nhưng quên cập nhật ở hook dẫn đến hành vi không nhất quán.
  - *Cơ chế phòng vệ*: Dùng duy nhất 1 module validator zero-dep cho cả hook lẫn script CLI (`validate-*.ts`).
- **Rủi ro 3: False-positive trên các khối Mermaid hợp lệ**
  - *Mặt tiêu cực / Nguy cơ*: Quy tắc tĩnh quá cứng có thể chặn các cú pháp Mermaid hợp lệ (như comment `%%`, arrow có label, subgraph).
  - *Cơ chế phòng vệ*: Kiểm thử bộ quy tắc Mermaid bằng corpus mẫu thực tế từ các `concept.md` và `plan.md` hiện có trong repo để đảm bảo 0% chặn nhầm.
- **Rủi ro 4: Cản trở thao tác tạo file khung từ script scaffold**
  - *Mặt tiêu cực / Nguy cơ*: Template khởi tạo có thể chứa placeholder trước khi agent điền nội dung thật.
  - *Cơ chế phòng vệ*: Chỉ kích hoạt Hard Gate trên tool ghi/sửa trực tiếp của agent; giữ nguyên đường chạy độc lập của script scaffold CLI.
- **Rủi ro 5: Sửa nhầm tài liệu ngoài phạm vi `only-one/tasks/`**
  - *Mặt tiêu cực / Nguy cơ*: Vô tình chặn việc viết `README.md` hoặc `docs/` thông thường.
  - *Cơ chế phòng vệ*: Khoanh vùng nghiêm ngặt theo đường dẫn `only-one/tasks/<task-folder>/{concept,plan,debug,review}.md`.
