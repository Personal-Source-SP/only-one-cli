---
slug: remove-go-tui-engine
created_at: 2026-12-13T14:37:00.000Z
status: concept
---

# Concept: Remove Go TUI Engine and Toolchain

## 1. Problem & Goal

### Problem (Current Bottlenecks & Deficiencies)
- **Context & Trigger**: Người dùng chuyển sang sử dụng **Herdr Desktop App** (hỗ trợ Web Layouts & Mods tại `herdr.dev/gallery`) để quản lý Kanban, `archives/rules`, code editor, Git và Markdown trực quan hơn.
- **Symptom & Defect**:
  - `only-one tui` (`src/tui/`, 23 file Go Bubble Tea) không thể tái sử dụng làm Layout/Mod của Herdr Desktop App (vốn dùng HTML/CSS/JS).
  - Gói npm phải đính kèm binary biên dịch sẵn (`bin/only-one-ui`, `bin/only-one-ui.exe`) làm phình dung lượng phát hành.
  - Quá trình publish (`scripts/publish.js`) bị ép phụ thuộc Go compiler (`npm run build:go`).
  - Lệnh `init` (`src/core/init/init-command.ts`, `interactive-orchestrator.ts`) vẫn có nhánh phụ thuộc `launchGoInit` từ `@/tui/bridge.js`.
- **Root Cause**: Kiến trúc TUI viết bằng Go Bubble Tea đã trở nên dư thừa khi giao diện điều phối chuyển sang Herdr Desktop App + Agent-First CLI (`only-one setup`, `only-one doctor`).
- **Impact / Blast Radius**: Tăng gánh nặng bảo trì đa ngôn ngữ (Node.js + Go), làm nặng package phát hành, và tạo điểm lỗi khi máy build không có Go toolchain.

### Goal (Target Technical Outcomes)
- **Core Goal**: Loại bỏ hoàn toàn Go TUI Engine, binary `only-one-ui`, lệnh `only-one tui`, và phụ thuộc Go toolchain khỏi `only-one-cli` để repo thuần TypeScript/Node.js 100%.
- **Acceptance Criteria**:
  1. Xóa sạch `src/tui/`, `src/commands/tui/`, `bin/` (`only-one-ui*`), `scripts/build-go.js`, và các test TUI (`test/commands/tui.test.ts`, `test/tui/`).
  2. Gỡ bỏ `createTuiCommand` khỏi `src/commands/index.ts` và `src/cli/index.ts` (bề mặt CLI gọn còn 5 lệnh: `setup`, `doctor`, `extensions-vs`, `setting-vs`, `git`).
  3. Gỡ bỏ nhánh `launchGoInit` / `resolveGoBinaryPath` khỏi `src/core/init/init-command.ts` và `src/core/init/interactive-orchestrator.ts`, giữ nguyên luồng Node interactive/CLI fallback chạy bình thường.
  4. Gỡ `"build:go"` và `"bin"` khỏi `package.json`, gỡ lời gọi `npm run build:go` khỏi `scripts/publish.js`.
  5. Không phá vỡ bất kỳ lệnh nào khác (`setup`, `doctor`, `extensions-vs`, `setting-vs`, `git`); `npm test` và `npm run build` pass 100% không cần cài Go.

## 2. Scope Boundaries
- **In-Scope**:
  - Xóa toàn bộ mã nguồn Go TUI (`src/tui/`), command `tui` (`src/commands/tui/`), binary (`bin/`), script build Go (`scripts/build-go.js`), và test TUI (`test/tui/`, `test/commands/tui.test.ts`).
  - Gỡ tích hợp Go TUI trong `src/cli/index.ts`, `src/commands/index.ts`, `src/core/init/*`, `package.json`, và `scripts/publish.js`.
  - Cập nhật `test/commands/setup/setup.test.ts` (nếu đã apply đợt `unify-agent-setup-and-doctor-audit`) để danh sách visible commands khớp 5 lệnh mới.
  - Xóa `only-one/rules/tui.md` và cập nhật `only-one/INDEX.md` khi hoàn tất.
- **Explicit Out-of-Scope**:
  - Không xây dựng Herdr Desktop App Layout/Mod trong đợt này (làm riêng sau khi cài `herdr-app`).
  - Không xóa `extensions-vs`, `setting-vs`, `git`, `setup`, hoặc `doctor`.
  - Không đụng vào `src/core/templates/agent-workflows.ts` (nếu chứa workflow name `only-one-ui` khác mục đích với binary TUI — cần kiểm tra kỹ ở bước `/only-one-plan` để không xóa nhầm).

## 3. Proposed Solution & Core Mechanism

### Core Mechanism
1. **Phẫu thuật gỡ phụ thuộc từ trong ra ngoài (Clean Deprecation Removal)**:
   - Bước 1: Gỡ import `@/tui/bridge.js` tại `src/core/init/init-command.ts` và `src/core/init/interactive-orchestrator.ts`, chuyển thẳng sang luồng Node CLI sẵn có.
   - Bước 2: Gỡ đăng ký `createTuiCommand` tại `src/commands/index.ts` và `src/cli/index.ts`.
   - Bước 3: Xóa `src/tui/`, `src/commands/tui/`, `bin/`, `scripts/build-go.js`, `test/tui/`, `test/commands/tui.test.ts`.
   - Bước 4: Làm sạch `package.json` (`files`, `scripts`) và `scripts/publish.js`.

### Conceptual Flow / Domain Model
```mermaid
flowchart LR
    Before["Node.js CLI + Go TUI (23 Go files + bin/only-one-ui* + build:go)"] -->|"Surgical Removal"| After["Pure Node.js/TypeScript CLI (setup, doctor, extensions-vs, setting-vs, git)"]
    After -->|"UI delegated to"| Herdr["Herdr Desktop App (Web Layouts & Mods)"]
```

## 4. Critical Risks & Edge Cases (Phân tích Rủi ro & Cơ chế Phòng vệ)
- **Rủi ro 1: Lệnh `init` tương tác bị gãy khi mất `launchGoInit`**
  - *Mặt tiêu cực / Nguy cơ*: Nếu `init-command.ts` hoặc `interactive-orchestrator.ts` gọi thẳng `launchGoInit` mà không có fallback, chạy `only-one init` không cờ sẽ crash.
  - *Cơ chế phòng vệ*: Ở pha `/only-one-plan`, đọc trực tiếp 2 file `src/core/init/init-command.ts` và `src/core/init/interactive-orchestrator.ts` để đảm bảo luồng Node prompt fallback vẫn chạy trọn vẹn và kiểm chứng bằng `test/commands/init/init.test.ts`.
- **Rủi ro 2: Đụng độ thứ tự merge với plan `unify-agent-setup-and-doctor-audit`**
  - *Mặt tiêu cực / Nguy cơ*: Cả 2 task đều sửa `src/cli/index.ts` và `src/commands/index.ts`.
  - *Cơ chế phòng vệ*: Áp dụng tuần tự — chạy `/only-one-apply` cho `unify-agent-setup-and-doctor-audit` trước, rồi lên `/only-one-plan` và apply `remove-go-tui-engine` ngay sau đó để tránh conflict diff.
- **Rủi ro 3: Xóa nhầm `Ui = 'only-one-ui'` trong `src/core/templates/agent-workflows.ts`**
  - *Mặt tiêu cực / Nguy cơ*: Tên `only-one-ui` trong template workflow có thể là tên workflow UI cũ chứ không phải binary Go TUI.
  - *Cơ chế phòng vệ*: Giữ nguyên `agent-workflows.ts` trừ khi kiểm tra xác nhận nó không còn test nào dùng.
