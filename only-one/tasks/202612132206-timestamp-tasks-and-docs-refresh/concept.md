---
slug: timestamp-tasks-and-docs-refresh
created_at: 2026-12-13T15:06:00.000Z
status: concept
---

# Concept: Timestamped Task Folders and CLI Docs Refresh

## 1. Problem & Goal

### Problem (Current Bottlenecks & Deficiencies)
- **Context & Trigger**: Người dùng tạo nhiều task trong `only-one/tasks/` qua `/only-one-idea`, `/only-one-plan`, `/only-one-debug` rồi dọn dẹp bằng `/only-one-clean`; đồng thời người dùng mới đọc `README.md`, `CHANGELOG.md`, và chạy `only-one --help`.
- **Symptom & Defect**:
  - `scaffold-concept.ts` tạo folder dạng `only-one/tasks/<slug>` **không có timestamp**, và `auto-archive.ts` duyệt `readdirSync(tasksDir)` theo thứ tự chữ cái/OS — làm lệch thứ tự thời gian thực (timeline) khi archive & tổng hợp tri thức.
  - `README.md` đang lỗi thời nghiêm trọng: vẫn hướng dẫn `only-one init`, `only-one combo only-one-flow`, `only-one workflow`, `only-one tui`, `only-one structure-generate`, `only-one/skills-lock.json`.
  - `CHANGELOG.md` dừng ở bản `1.0.6` (`2026-11-01`), chưa có mục `[Unreleased]` ghi nhận toàn bộ chuỗi nâng cấp lớn (Core SDLC, 15 Hooks, Sub-agents, Session Memory/Instincts/Lint, Unified `setup` & `doctor` Security Audit, Removal of Go TUI, Split Agent/IDE Setup & Lean Rules).
  - Mô tả `--help` trên một số command còn chưa đồng bộ hoàn toàn với 5 lệnh công khai mới (`setup`, `doctor`, `setting-vs`, `extensions-vs`, `git`) và luồng Agent-First.
- **Root Cause**: Định danh thư mục task chưa gắn chuẩn prefix thời gian, và tài liệu công khai (`README.md`, `CHANGELOG.md`, `--help`) chưa được đồng bộ sau 6 đợt nâng cấp kiến trúc liên tiếp.
- **Impact / Blast Radius**: `/only-one-clean` dễ archive sai thứ tự lịch sử (mất mốc tiến hóa mới nhất khi hợp nhất archive); người dùng mới bị bối rối vì `README.md` và `--help` lệch với CLI thực tế.

### Goal (Target Technical Outcomes)
- **Core Goal**: Chuẩn hóa thư mục task theo prefix thời gian **`YYYYMMDDHHmm-<slug>`** (kèm sắp xếp timeline trong `auto-archive.ts`), và đồng bộ 100% tài liệu người dùng (`README.md`, `CHANGELOG.md`, và mô tả `--help` của 5 lệnh công khai).
- **Acceptance Criteria**:
  1. **Timestamped Task Folder Standard (`YYYYMMDDHHmm-<slug>`)**:
     - `scaffold-concept.ts`: Tự động gắn prefix `YYYYMMDDHHmm-` (theo local time hoặc `now` truyền vào để test deterministic) nếu slug chưa có prefix thời gian; giữ `slug` sạch trong YAML frontmatter (`concept.md`).
     - `auto-archive.ts`: Sắp xếp danh sách folder trong `only-one/tasks/` theo **thứ tự thời gian tăng dần (chronological)** dựa trên prefix `YYYYMMDDHHmm-` (fallback sang frontmatter `created_at`/`started_at` rồi `mtimeMs` cho các folder cũ chưa có prefix).
     - Cập nhật `only-one/rules/core.md` và `SKILL.md` của `only-one-idea`, `only-one-plan`, `only-one-debug`, `only-one-clean` thống nhất đường dẫn `only-one/tasks/YYYYMMDDHHmm-<slug>/`.
  2. **`README.md` Refresh**:
     - Viết lại gọn, đúng thực tế 100%: mô hình **Agent-First** (`/only-one-agent-setup`, `/only-one-ide-setup`, `/only-one-doctor`), **5 lệnh CLI công khai** (`setup`, `doctor`, `setting-vs`, `extensions-vs`, `git`), combo `only-one-setup` / `frontend-flow` / `backend-flow`, 3 lean rules, 15 hooks, 6 sub-agents, `only-one/installed.json`.
     - Loại bỏ toàn bộ tham chiếu cũ (`workflow`, `structure-generate`, `tui`, `only-one-flow`, `skills-lock.json`).
  3. **`CHANGELOG.md` Update**:
     - Thêm section `## [Unreleased]` theo chuẩn Keep a Changelog (`Added`, `Changed`, `Removed`) tóm tắt đầy đủ các đợt nâng cấp từ sau `1.0.6`.
  4. **CLI `--help` Polish**:
     - Rà soát và đồng bộ `.description()` + `.addHelpText('after', ...)` cho root `src/cli/index.ts` và 5 lệnh công khai (`setup`, `doctor`, `setting-vs`, `extensions-vs`, `git`) — nhất quán ngôn ngữ, không còn tham chiếu lệnh đã xóa/ẩn.

## 2. Scope Boundaries
- **In-Scope**:
  - Nâng cấp `assets/agents/skills/only-one-idea/scripts/scaffold-concept.ts` (prefix `YYYYMMDDHHmm-`, idempotent nếu đã có prefix, hỗ trợ tham số `now?: Date`).
  - Nâng cấp `assets/agents/skills/only-one-clean/scripts/auto-archive.ts` (hàm `sortTaskFoldersChronologically()`).
  - Thêm unit tests kiểm chứng timestamp prefix & chronological sorting.
  - Cập nhật quy ước đường dẫn trong `only-one/rules/core.md` và `SKILL.md` (`only-one-idea`, `only-one-plan`, `only-one-debug`, `only-one-clean`).
  - Cập nhật `README.md`, `CHANGELOG.md`, và `--help` text trong `src/cli/index.ts` + 5 commands công khai (`setup`, `doctor`, `setting-vs`, `extensions-vs`, `git`).
- **Explicit Out-of-Scope**:
  - Không đổi tên thủ công các folder task cũ đã tồn tại trên đĩa (`auto-archive.ts` sẽ tự tương thích ngược qua fallback `created_at`/`mtimeMs`).
  - Không thay đổi logic nghiệp vụ cài đặt hay cờ chức năng mới ngoài phần text mô tả `--help`.
  - Không tự bump version phát hành trong `package.json` (để dành cho `/only-one-publish`).

## 3. Proposed Solution & Core Mechanism

### Core Mechanism
1. **Deterministic Timestamp Formatting (`YYYYMMDDHHmm-<slug>`)**:
   - Khi gọi `scaffoldConcept('my-feature')`, script sinh folder `only-one/tasks/202612132206-my-feature/concept.md`.
   - Nếu caller đã truyền sẵn prefix `^\d{12}-`, giữ nguyên folder và tách `cleanSlug` cho trường `slug:` trong frontmatter.
2. **Timeline-Ordered Auto-Archive**:
   - `sortTaskFoldersChronologically(tasksDir, folders)` trích xuất mốc thời gian theo thứ tự ưu tiên:
     1. Prefix `YYYYMMDDHHmm-` trong tên folder (nhanh, chuẩn xác nhất).
     2. Frontmatter `created_at` / `started_at` trong `concept.md` / `plan.md` / `debug.md`.
     3. `statSync(taskPath).mtimeMs` (fallback cuối).
   - Sắp xếp tăng dần (cũ nhất → mới nhất) để khi `/only-one-clean` chạy, bản cập nhật kiến trúc sau cùng luôn đè đúng thứ tự lịch sử.
3. **Single-Source Documentation Sync**:
   - Đồng bộ đồng loạt `README.md` + `CHANGELOG.md` + `--help` theo đúng 5 lệnh hiện hành trong `src/cli/index.ts`.

### Conceptual Flow / Domain Model
```mermaid
flowchart LR
    Idea["/only-one-idea"] -->|"scaffoldConcept()"| Dir["only-one/tasks/YYYYMMDDHHmm-slug/"]
    Dir --> Plan["plan.md / debug.md (status: done)"]
    Plan --> Clean["auto-archive.ts (sortTaskFoldersChronologically)"]
    Clean -->|"Oldest -> Newest"| Archive["only-one/archives/ (Accurate Timeline)"]
```

## 4. Critical Risks & Edge Cases (Phân tích Rủi ro & Cơ chế Phòng vệ)
- **Rủi ro 1: Double-prefix nếu user hoặc script đã truyền sẵn timestamp (`202612132206-foo`)**
  - *Mặt tiêu cực / Nguy cơ*: Tạo folder xấu dạng `202612132206-202612132206-foo`.
  - *Cơ chế phòng vệ*: Kiểm tra regex `/^(\d{12})-(.+)$/` trước khi gắn prefix; nếu khớp thì giữ nguyên tên folder và trích `group[2]` làm `slug` trong frontmatter.
- **Rủi ro 2: Gãy các test hiện có đang gọi `scaffoldConcept('my-slug')` và mong đợi path `only-one/tasks/my-slug`**
  - *Mặt tiêu cực / Nguy cơ*: Unit test cũ bị fail do đường dẫn mới có prefix thời gian.
  - *Cơ chế phòng vệ*: Ở pha `/only-one-plan`, grep toàn repo tìm mọi lời gọi `scaffoldConcept` và `scaffold-concept.ts` để cập nhật test tương ứng.
- **Rủi ro 3: Mâu thuẫn với luật `clean slugs` cũ trong `only-one/rules/core.md`**
  - *Mặt tiêu cực / Nguy cơ*: Agent đọc `core.md` thấy cấm timestamp trong slug sẽ tạo sai format.
  - *Cơ chế phòng vệ*: Cập nhật trực tiếp quy tắc đặt tên task trong `only-one/rules/core.md` và `only-one/INDEX.md` trong cùng đợt plan.
