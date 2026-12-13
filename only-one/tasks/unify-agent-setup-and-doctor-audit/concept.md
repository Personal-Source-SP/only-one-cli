---
slug: unify-agent-setup-and-doctor-audit
created_at: 2026-12-13T09:53:36.986Z
status: concept
---

# Concept: Unify Agent-First Setup CLI and Doctor Security Audit

## 1. Problem & Goal

### Problem (Current Bottlenecks & Deficiencies)
- **Context & Trigger**: Người dùng cài đặt, cập nhật, hoặc kiểm tra môi trường AI Agent trên dự án mới/cũ bằng `only-one-cli`.
- **Symptom & Defect**:
  - CLI hiện có **14 lệnh top-level**, trong đó **7 lệnh cài đặt bị phân mảnh và trùng lặp** (`init` với 5 subcommand, `combo`, `skill`, `rule`, `mcp`, `package`, `update`), gây rối trải nghiệm và khó nhớ cờ lệnh.
  - Còn tồn đọng lệnh thừa/lỗi thời (`structure-generate` đã bị thay bởi `only-one/INDEX.md` + `codebase-scout`; `workflow` đã `[DEPRECATED]`).
  - `only-one doctor` chỉ kiểm tra môi trường cơ bản (Node/Git/VS/MCP/Skills), **chưa kiểm tra** 15 Hooks, Sub-agents, Archive Graph Lint, và **chưa có Security Audit** (quét secret lộ, cấu hình hook không an toàn).
  - Nhiều lệnh CLI mặc định bật prompt tương tác (`@inquirer/prompts`), dễ treo TTY khi AI Agent tự động gọi.
- **Root Cause**: CLI tiến hóa theo kiểu "thêm 1 lệnh cho mỗi loại asset" thay vì thiết kế **Agent-First** (1 điểm vào cài đặt + 1 skill điều phối + output `--json` chuẩn cho Agent đọc).
- **Impact / Blast Radius**: Người dùng tốn thời gian tra cứu CLI thay vì giao việc cho Agent; lỗi cấu hình Hook/Sub-agent hoặc rò rỉ secret trong MCP/Rules không được phát hiện sớm.

### Goal (Target Technical Outcomes)
- **Core Goal**: Chuyển đổi `only-one-cli` sang mô hình **Agent-First** với **1 lệnh cài đặt duy nhất (`only-one setup`)**, **2 skill quản trị chuẩn (`/only-one-agent-setup` và `/only-one-doctor`)**, loại bỏ lệnh thừa (`structure-generate`, `workflow`), và nâng cấp **`only-one doctor`** thành bộ kiểm tra Sức khỏe Agent + Bảo mật có `--json`.
- **Acceptance Criteria**:
  1. Xóa sạch lệnh `structure-generate` (cùng core/tests chỉ phục vụ nó) và lệnh `[DEPRECATED] workflow`. Giữ nguyên `tui`, `extensions-vs`, `setting-vs`, `git`.
  2. Gộp 7 lệnh cài đặt (`init`, `combo`, `skill`, `rule`, `mcp`, `package`, `update`) thành **1 lệnh duy nhất `only-one setup`** hỗ trợ đầy đủ target (`--combo`, `--skill`, `--rule`, `--mcp`, `--package`, `--configs`, `--update`, `--prune`, `--tool`, `--global`, `--force`, `--dry-run`, `--yes`, `--json`).
  3. Đổi tên combo `only-one-flow` → **`only-one-setup`** trong `assets/agents/combos/index.ts` (đồng bộ toàn bộ tên gọi CLI + Combo + Skill + tests).
  4. Tạo 2 skill quản trị Agent-First (đăng ký trong combo `only-one-setup` và `assets/agents/skills/index.ts`) với **Cổng Duyệt Đề Xuất bắt buộc (Proposal-First Approval Gate)**:
     - **`/only-one-agent-setup`**: Luôn quét trạng thái hiện tại trước (hoặc chạy `only-one setup --dry-run --json`), **trình bày Báo cáo Đề xuất** (danh sách thành phần sẽ cài/cập nhật/xóa, target IDE, scope) và **chờ người dùng duyệt** trước khi chạy lệnh ghi thay đổi (`--yes --json`).
     - **`/only-one-doctor`**: Chạy `only-one doctor --security --json` (read-only), trình bày Báo cáo Sức khỏe & Bảo mật kèm **Đề xuất sửa lỗi**, và **chỉ thực thi sửa lỗi sau khi người dùng duyệt**.
  5. Nâng cấp **`only-one doctor`** bổ sung 5 nhóm kiểm tra:
     - **Skills Health**: Kiểm tra đối chiếu `SKILLS` manifest & `only-one/installed.json` (thiếu file, lệch version/drift, frontmatter `SKILL.md` hợp lệ).
     - **Hooks Health**: Kiểm tra đủ 15 Hook IDs chuẩn, `hooks.metadata.json`, `lib/session-memory.mjs`, đăng ký `claude-settings.json`.
     - **Sub-agents Health**: Kiểm tra sự tồn tại của các sub-agent đã cài so với manifest `assets/agents/subagents`.
     - **Archive Graph Lint**: Tái sử dụng `lintArchiveGraph()` báo cáo orphan archives, broken links, file vượt ngân sách dung lượng (`INDEX.md > 2.5 KB`, `archives/*.md > 10 KB`).
     - **Security Audit (`--security` hoặc mặc định trong `doctor`)**: Quét secret/API key/token dạng plaintext trong MCP config, `claude-settings.json`, `.agents/rules/`, `only-one/rules/`; phát hiện đường dẫn symlink/traversal bất thường hoặc hook dispatcher thiếu quyền/cấu hình sai.
  6. Mọi lệnh `setup` và `doctor` khi nhận `--json` hoặc `--yes` **tuyệt đối không gọi interactive TTY prompt** (fail-fast với thông báo rõ nếu thiếu tham số bắt buộc).
  7. Giữ tương thích cho Go TUI (`src/tui/`) — không phá vỡ đường dẫn `assets/` hoặc `only-one/installed.json`.

## 2. Scope Boundaries
- **In-Scope**:
  - Xóa command `structure-generate` (+ `src/core/structure` nếu không còn nơi nào dùng) và `workflow`.
  - Tạo command thống nhất `only-one setup` tái sử dụng toàn bộ installer/core hiện có (`src/core/combo`, `skill`, `rule`, `mcp`, `package`, `hook`, `init`).
  - Gỡ bỏ 7 top-level command rời rạc khỏi `src/cli/index.ts` (hoặc giữ thin deprecation notice chỉ khi cần — **chốt trong giải pháp: thay sạch thành `setup` để CLI gọn hẳn**).
  - Đổi tên combo `only-one-flow` → `only-one-setup` trong `assets/agents/combos/index.ts` và cập nhật toàn bộ references/tests.
  - Thêm 2 skill `assets/agents/skills/only-one-agent-setup/SKILL.md` và `assets/agents/skills/only-one-doctor/SKILL.md` (cả 2 đều bắt buộc **Báo cáo Đề xuất → User duyệt → Mới thực thi**), cập nhật `assets/agents/skills/index.ts` + `assets/agents/combos/index.ts`.
  - Mở rộng `only-one doctor` với Skills Health (version drift + frontmatter), Hooks Health, Sub-agents Health, Archive Graph Lint, Security Audit (`--security`), và chế độ `--json` không treo TTY.
  - Cập nhật unit/integration tests tương ứng (xóa test của `structure-generate`, thêm test cho `setup`, `doctor` health + security + `--json`).
- **Explicit Out-of-Scope**:
  - **Không xóa** `tui` (Go TUI), `extensions-vs`, `setting-vs`, `git`.
  - Không viết lại logic cài đặt nội bộ trong `src/core/*` (chỉ wrap/điều phối lại qua `only-one setup`).
  - Không xây Brownfield Spec Miner (để dành đợt sau).
  - Không tự động xóa hoặc tự xoay vòng (rotate) API key bị lộ — Security Audit chỉ **báo cáo & che (redact) giá trị secret** trong output, gợi ý biến môi trường thay thế.
  - Không sửa code Go trong `src/tui/`.

## 3. Proposed Solution & Core Mechanism

### Core Mechanism
1. **Bề mặt CLI tối giản (từ 14 lệnh → 6 lệnh rõ vai trò)**:
   - **Lõi Agent (2 lệnh chính)**:
     - `only-one setup`: 1 điểm vào duy nhất cho Bootstrap, Combo, Skill, Rule, MCP, Package, Configs, và Update (`--update`, `--prune`).
     - `only-one doctor`: Kiểm tra môi trường + Sức khỏe Agent (Hooks, Sub-agents, Archive Lint) + Bảo mật (`--security`), xuất human-readable hoặc `--json`.
   - **Tiện ích bổ trợ giữ nguyên (4 lệnh)**: `tui`, `extensions-vs`, `setting-vs`, `git`.
2. **Tầng Agent-First (`/only-one-agent-setup` & `/only-one-doctor`) — Proposal-First Approval Gate**:
   - Người dùng chỉ cần chạy `only-one setup` **1 lần đầu** để cài bộ lõi (combo `only-one-setup`) vào máy/dự án.
   - Mọi thao tác cài/cập nhật về sau thực hiện qua chat với **`/only-one-agent-setup`**:
     1. Quét trạng thái / chạy `only-one setup --dry-run --json` (read-only).
     2. In **Báo cáo Đề xuất** (thêm/cập nhật/xóa gì, target IDE nào, phạm vi project hay global).
     3. **Dừng chờ người dùng duyệt** → chỉ sau khi duyệt mới chạy `only-one setup ... --yes --json`.
   - Mọi thao tác kiểm tra sức khỏe & bảo mật thực hiện qua chat với **`/only-one-doctor`**:
     1. Chạy `only-one doctor --security --json` (read-only).
     2. In Báo cáo lỗi + **Danh sách Đề xuất sửa**.
     3. **Dừng chờ người dùng duyệt** → chỉ sau khi duyệt mới chạy lệnh sửa tương ứng.
3. **Security Audit Engine trong `only-one doctor`**:
   - Chạy bộ regex phát hiện secret (GitHub PAT `ghp_`/`github_pat_`, OpenAI/Anthropic `sk-`, AWS `AKIA`, Bearer/JWT token, Postgres/Mongo URI có password plaintext) trên các tệp cấu hình Agent & MCP.
   - **Zero-Leak Reporting**: Không bao giờ in nguyên văn secret ra terminal hay JSON; luôn redact thành dạng `ghp_****...****` kèm tên file và số dòng.
   - Kiểm tra cấu trúc Hook: xác minh `pre-tool-dispatcher.mjs`, `post-stop-dispatcher.mjs`, `lib/session-memory.mjs`, `hooks.metadata.json` khớp 15 canonical Hook IDs và không có đường dẫn ngoài workspace/home (path traversal).

### Conceptual Flow / Domain Model
```mermaid
flowchart TD
    User["User (Natural Language or Bootstrap)"] --> Entry{"Interaction Mode"}
    Entry -->|"First-time CLI Bootstrap"| CLI_Setup["only-one setup (--combo/--update/--yes/--json)"]
    Entry -->|"Setup & Sync via Chat"| SkillSetup["/only-one-agent-setup Agent Skill"]
    Entry -->|"Health & Security via Chat"| SkillDoc["/only-one-doctor Agent Skill"]
    SkillSetup -->|"Non-interactive --yes --json"| CLI_Setup
    SkillDoc -->|"Health & Security Audit --json"| CLI_Doc["only-one doctor (--security --json)"]
    CLI_Setup --> Core["Existing Core Installers (Combo, Skill, Rule, MCP, Hook, Package)"]
    CLI_Doc --> Health["Agent Health (Skills Drift, 15 Hooks, Sub-agents, Archive Lint)"]
    CLI_Doc --> Sec["Security Audit (Redacted Secret Scan, Hook Integrity)"]
    Health --> Report["Structured JSON / CLI Report"]
    Sec --> Report
    Report -->|"Auto-remediate via Agent"| SkillDoc
```

### Trade-off Decision (Đã áp dụng Ponytail & Sparring-Partner)
- **Phương án chọn (Unified Direct)**: Thay trực tiếp 7 lệnh cài đặt bằng `only-one setup` + skill `/only-one-agent-setup` + nâng cấp `only-one doctor` trong **1 đợt**, tái sử dụng 100% core engine hiện có.
- *Tại sao không giữ song song cả 7 lệnh cũ + `setup`?* Giữ song song gây trùng lặp tài liệu, tăng bề mặt test, và không giải quyết gốc rễ sự rối rắm cho người dùng mới.

## 4. Critical Risks & Edge Cases (Phân tích Rủi ro & Cơ chế Phòng vệ)
- **Rủi ro 1: Agent gọi CLI bị treo vô hạn do prompt tương tác (`@inquirer/prompts`)**
  - *Mặt tiêu cực / Nguy cơ*: Khi `/only-one-agent-setup` chạy `only-one setup` hoặc `only-one doctor` trong subshell không có TTY, prompt chờ input sẽ gây timeout/treo phiên làm việc.
  - *Cơ chế phòng vệ*: Khi có `--yes`, `--json`, hoặc `!process.stdout.isTTY`, bắt buộc bypass mọi interactive prompt; dùng giá trị mặc định hợp lý (vd: `--editor all` cho `doctor`) hoặc trả JSON error rõ ràng với exit code != 0.
- **Rủi ro 2: Security Audit làm lộ chính secret khi in báo cáo hoặc log JSON**
  - *Mặt tiêu cực / Nguy cơ*: Nếu `doctor --security --json` in nguyên dòng khớp regex, secret bị ghi vào transcript/log của Agent.
  - *Cơ chế phòng vệ*: Áp dụng hàm redaction bắt buộc ở tầng scanner trước khi tạo `CheckResult` (chỉ giữ 4 ký tự đầu + `***` + vị trí `file:line`), tuyệt đối không truyền raw secret ra ngoài scanner.
- **Rủi ro 3: False-positive secret scan trên tài liệu mẫu / ví dụ trong Rules**
  - *Mặt tiêu cực / Nguy cơ*: Các chuỗi ví dụ như `sk-your-api-key-here`, `ghp_xxxx`, `${GITHUB_TOKEN}`, `<API_KEY>` gây cảnh báo giả khiến người dùng bỏ qua cảnh báo thật.
  - *Cơ chế phòng vệ*: Lọc bỏ các placeholder phổ biến (`xxxx`, `example`, `your_`, `placeholder`, `${...}`, `<...>`) và yêu cầu độ dài/entropy tối thiểu cho token thật.
- **Rủi ro 4: Xóa 7 lệnh cũ và `structure-generate` làm gãy các script/test hoặc tài liệu nội bộ đang tham chiếu**
  - *Mặt tiêu cực / Nguy cơ*: Build/test fail hoặc các skill khác gọi nhầm lệnh cũ (vd: `only-one rule`, `only-one combo`).
  - *Cơ chế phòng vệ*: Trong pha `/only-one-plan`, chạy exact-symbol search toàn repo cho 9 tên lệnh bị xóa/gộp (`structure-generate`, `workflow`, `init`, `combo`, `skill`, `rule`, `mcp`, `package`, `update`) để cập nhật đồng bộ toàn bộ tests, remediation strings trong `doctor`, và `SKILL.md` liên quan.
