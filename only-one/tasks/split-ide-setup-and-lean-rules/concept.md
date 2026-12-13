---
slug: split-ide-setup-and-lean-rules
created_at: 2026-12-13T14:52:04.000Z
status: concept
---

# Concept: Split IDE Setup Skill and Lean Agent Rules

## 1. Problem & Goal

### Problem (Current Bottlenecks & Deficiencies)
- **Context & Trigger**: Người dùng thiết lập môi trường Agent (skills, rules, hooks, MCPs) và cấu hình IDE cá nhân (VS Code / Cursor / Antigravity settings, extensions, shell profile) trên máy mới hoặc dự án mới.
- **Symptom & Defect**:
  - Việc dồn cấu hình **Agent Workspace** (thay đổi thường xuyên theo từng dự án) chung với cấu hình **IDE / DevEnv** (chỉ chạy 1 lần khi cài máy: `setting-vs`, `extensions-vs`, `git`) gây pha trộn trách nhiệm và dễ sửa nhầm cấu hình máy cá nhân.
  - Bộ 5 Agent Rules trong `assets/agents/rules/` bị trùng lặp nặng:
    - `04-karpathy-ste100-discipline.md` trùng 100% với skill `karpathy-ste100-discipline/SKILL.md` (và còn chứa dòng mâu thuẫn `WF-012`).
    - `02-next-architecture-stack.md` và `02-nest-architecture-stack.md` giống hệt nhau 39/40 dòng.
    - `01-context-and-tools.md` (`always_on`) chứa 3 đoạn dài về Git Nexus đốt token ở mọi turn; `03-execution-terminal.md` (`always_on`) dài 36 dòng có thể nén gọn hơn nhiều.
- **Root Cause**: Chưa tách bạch ranh giới giữa **Agent Workspace Setup** và **IDE/DevEnv Setup**, đồng thời các rule cũ chưa được dọn sau khi chuẩn hóa hệ thống Skills + Hooks.
- **Impact / Blast Radius**: Lãng phí context window ở mọi lượt chat (`always_on` rules) và tăng rủi ro ghi đè nhầm `settings.json` / shell profile khi người dùng chỉ muốn sync skills/MCP cho dự án.

### Goal (Target Technical Outcomes)
- **Core Goal**: Tách riêng skill **`/only-one-ide-setup`** khỏi **`/only-one-agent-setup`** (cả 2 đều có Proposal-First Approval Gate), và tinh gọn bộ Agent Rules theo **Option A (từ 5 file → 3 file cốt lõi)**.
- **Acceptance Criteria**:
  1. Tạo skill mới **`/only-one-ide-setup`** (`assets/agents/skills/only-one-ide-setup/SKILL.md`), đăng ký trong `assets/agents/skills/index.ts` và combo `only-one-setup`:
     - Chỉ phụ trách **VS Code / Cursor / Antigravity `settings.json`** (`only-one setting-vs`), **Extensions** (`only-one extensions-vs`), và **Git/Shell profile** (`only-one git`).
     - Bắt buộc **Proposal-First Approval Gate**: quét trạng thái thiếu/diff trước (read-only), in Báo cáo Đề xuất, **chờ người dùng duyệt** mới chạy lệnh ghi.
  2. Đổi tên skill hiện có `assets/agents/skills/only-one-setup/` → **`assets/agents/skills/only-one-agent-setup/`** (`name: only-one-agent-setup`), tập trung 100% vào **Agent Workspace** (skills, rules, hooks, mcps, subagents, combos, packages) và ghi rõ chuyển hướng sang `/only-one-ide-setup` khi user yêu cầu chỉnh VS Code settings/extensions/shell. Cập nhật đăng ký trong `assets/agents/skills/index.ts` và combo `only-one-setup`.
  3. Tinh gọn `assets/agents/rules/` từ **5 file → 3 file (Option A)**:
     - **`01-context-and-tools.md`** (`context-and-tools`, `always_on`): nén còn ~12 dòng, bỏ đoạn Git Nexus thừa.
     - **`02-typescript-architecture.md`** (`typescript-architecture`, `model_decision`, `**/*.{ts,tsx,jsx,js}`): gộp `02-next-architecture-stack.md` + `02-nest-architecture-stack.md` thành 1 file duy nhất; xóa 2 file cũ.
     - **`03-execution-terminal.md`** (`execution-terminal`, `always_on`): nén từ 36 dòng → ~10 dòng súc tích.
     - **Xóa hẳn `04-karpathy-ste100-discipline.md`** (đã có Skill `karpathy-ste100-discipline`).
  4. Đồng bộ `assets/agents/rules/index.ts`, `assets/agents/combos/index.ts` (`frontend-flow`, `backend-flow`, `only-one-setup`), và toàn bộ test liên quan tới rule IDs.

## 2. Scope Boundaries
- **In-Scope**:
  - Đổi tên skill `assets/agents/skills/only-one-setup/` → `assets/agents/skills/only-one-agent-setup/` và cập nhật cross-reference rõ ranh giới với `/only-one-ide-setup`.
  - Tạo `assets/agents/skills/only-one-ide-setup/SKILL.md` và cập nhật `assets/agents/skills/index.ts` + combo `only-one-setup` trong `assets/agents/combos/index.ts`.
  - Nén `01-context-and-tools.md`, `03-execution-terminal.md`; tạo `02-typescript-architecture.md`; xóa `02-next-architecture-stack.md`, `02-nest-architecture-stack.md`, `04-karpathy-ste100-discipline.md`.
  - Cập nhật `assets/agents/rules/index.ts`, `assets/agents/combos/index.ts`, và các unit test kiểm tra `RULES` / `COMBOS`.
- **Explicit Out-of-Scope**:
  - Không thay đổi logic nội bộ của lệnh CLI `setting-vs`, `extensions-vs`, `git`.
  - Không xóa skill `karpathy-ste100-discipline`, `only-one-nextjs-development`, hay `only-one-nestjs-development` (vẫn giữ nguyên dạng Skill).
  - Không đụng tới `only-one/rules/` (rules nội bộ của repo này — xử lý bằng `/only-one-clean`).

## 3. Proposed Solution & Core Mechanism

### Core Mechanism
1. **Tách rạch ròi 2 Skill Cài đặt**:
   - **`/only-one-agent-setup`** (tần suất cao — theo dự án): Skills, Rules, Hooks, MCPs, Sub-agents, Combos, Packages.
   - **`/only-one-ide-setup`** (tần suất thấp — theo máy): Editor `settings.json`, VS Code/Cursor/Antigravity Extensions, Git/Shell profile.
   - Cả 2 cùng tuân thủ **Proposal-First Approval Gate** (Scan/Preview → Báo cáo Đề xuất → User duyệt → Thực thi).
2. **Kiến trúc 3 Rules Cốt Lõi (Option A)**:
   - Giảm ~60% lượng token nạp vào mọi lượt chat (`always_on`), loại bỏ 100% nội dung trùng lặp với Skills.

### Conceptual Flow / Domain Model
```mermaid
flowchart TD
    User["User Request"] --> Router{"Setup Scope"}
    Router -->|"Skills / Rules / Hooks / MCPs"| AgentSetup["/only-one-agent-setup (Dry-Run -> Approve -> Execute)"]
    Router -->|"IDE Settings / Extensions / Git Shell"| IdeSetup["/only-one-ide-setup (Scan -> Approve -> Sync)"]
    AgentSetup --> Rules["3 Lean Rules (01-context, 02-ts-arch, 03-terminal)"]
    IdeSetup --> DevEnv["CLI: setting-vs / extensions-vs / git"]
```

## 4. Critical Risks & Edge Cases (Phân tích Rủi ro & Cơ chế Phòng vệ)
- **Rủi ro 1: Đổi ID rule (`next-architecture-stack`, `nest-architecture-stack`, `karpathy-ste100-discipline`) làm fail các test cũ**
  - *Mặt tiêu cực / Nguy cơ*: Các test trong `test/core/combo.test.ts`, `test/core/rule-*.test.ts`, `test/commands/global-commands.test.ts`, `test/combo/smartOverwriteSync.test.ts`, và `test/rules/progressiveDisclosureContracts.test.ts` đang assert cứng tên 3 rule cũ.
  - *Cơ chế phòng vệ*: Ở pha `/only-one-plan`, chạy exact-symbol search toàn bộ `test/` và `src/` cho 3 rule ID cũ để cập nhật đồng bộ sang `typescript-architecture` và 3 rule chuẩn.
- **Rủi ro 2: Người dùng đã cài rule cũ trong `~/.gemini/config/rules/` hoặc `.agents/rules/` bị dư file cũ sau khi nâng cấp**
  - *Mặt tiêu cực / Nguy cơ*: File `04-karpathy-ste100-discipline.md` cũ vẫn nằm lại trên máy user nếu không prune.
  - *Cơ chế phòng vệ*: `/only-one-agent-setup` hướng dẫn chạy `only-one setup --update --prune --global` để tự động dọn rule mồ côi khỏi lockfile và thư mục IDE.
