---
status: done
slug: herdr-setup-skill
created_at: 2026-12-23T23:40:00+07:00
started_at: ~
completed_at: 2026-12-23
pr_url: ~
branch: ~
apply_mode: current-branch
depends_on: [herdr-workspace-board]
---

# Plan: Skill only-one-herdr-setup

> **Phụ thuộc (`depends_on`)**: `herdr-workspace-board` (đã `done`, đã commit).
>
> **Chế độ Apply (`apply_mode`)**: `current-branch` *(mặc định)*
> - [x] `current-branch` — Apply trực tiếp trên nhánh hiện tại (dùng Baseline Snapshot)
> - [ ] `worktree-auto-merge` — Worktree riêng + tự động merge và dọn khi 100% test PASS
> - [ ] `worktree-no-merge` — Worktree riêng + giữ nguyên nhánh để review / mở PR
> - [ ] `new-branch` — Tạo nhánh `task/<slug>` ngay tại chỗ (không nhân đôi worktree)

## Section 1. Directory Structure Changes

```text
only-one-cli/
├── test/
│   ├── skills/lint-skill-contracts.test.ts        [MODIFY]
│   └── core/combo.test.ts                         [MODIFY]
├── assets/agents/
│   ├── skills/only-one-herdr-setup/SKILL.md       [NEW]
│   ├── skills/index.ts                            [MODIFY]
│   └── combos/index.ts                            [MODIFY]
├── only-one/rules/core.md                         [MODIFY]
└── README.md                                      [MODIFY]
```

### Patterns to Mirror (Chuẩn tham chiếu từ Codebase)
| Hạng mục | Nguồn mẫu (`path:line`) | Quy ước cần bám theo |
| :--- | :--- | :--- |
| Cấu trúc skill | `assets/agents/skills/only-one-ide-setup/SKILL.md:1` | Overview, Scope Boundary, Protocol, Guardrails |
| Mẫu đề xuất | `test/skills/lint-skill-contracts.test.ts:49` | Nhóm Xóa/Sửa/Thêm, mỗi mục 1 dòng riêng, tiếng Việt |
| Đăng ký skill | `assets/agents/skills/index.ts:407` | `sourceType: 'local'`, version base-10 |
| Cổng duyệt | `only-one/rules/core.md:53` | `CORE-013`: xem trước, đề xuất, chờ duyệt |

### Quyết định thiết kế
- `SKILL.md` viết hướng dẫn bằng tiếng Anh. Chỉ nội dung in ra cho người dùng là tiếng Việt.
- Skill không có script riêng. CLI đã lo ghi file, sao lưu, khôi phục và lockfile.
- Skill truyền `--force` khi cài. CLI giữ nguyên hành vi hiện có.
- Skill chụp ảnh trước rồi mới đọc `status`. Mod chỉ khởi động khi layout hiện lần đầu, nên lỗi có thể đến muộn.
- `AC-8` chỉ xét lỗi của các mục do `only-one` quản lý. Skill báo riêng lỗi của mod khác.
- Khi gỡ, skill yêu cầu cửa sổ Herdr đang mở. Nhờ đó Herdr không giữ một layout đã mất.

## Section 2. Story Board (User Journey & Feature Scenarios)

### Story 1: Cài hoặc cập nhật layout [NEW]
- **User Story**: Là người dùng Herdr, tôi muốn gọi một skill để có layout đã mở và đã kiểm tra.
- **Before**: Người dùng tự chạy lệnh cài, lệnh đổi layout và lệnh đọc lỗi.
- **After**: Người dùng duyệt một lần. Skill chạy các bước còn lại.
- **Key Scenarios**:
  - *Scenario 1 (Happy Path)*: Given Herdr đang mở, When người dùng duyệt, Then layout `only-one` hiện và không có lỗi.
    - *Serving Files*:
      - `[TEST]` `test/skills/lint-skill-contracts.test.ts`
      - `[NEW]` `assets/agents/skills/only-one-herdr-setup/SKILL.md`
  - *Scenario 2 (Edge Case)*: Given layout đã bị sửa trên máy, When cài lại, Then bản gốc ghi đè và bản cũ vào sao lưu.
  - *Scenario 3 (Failure)*: Given thiếu Herdr hoặc CLI cũ, When gọi skill, Then skill hướng dẫn và dừng.
  - *Scenario 4 (Failure)*: Given cửa sổ Herdr đóng, When cài xong, Then skill báo `Đã cài, chưa kiểm tra`.

```mermaid
flowchart LR
    A["Gọi skill"] --> B["Xem trước"]
    B --> C{"Đủ điều kiện?"}
    C -->|"Không"| D["Hướng dẫn rồi dừng"]
    C -->|"Có"| E["Đề xuất và chờ duyệt"]
    E --> F["Cài với --force"]
    F --> G["Mở layout, chụp ảnh, đọc lỗi"]
    G --> H["Báo cáo"]
```

### Story 2: Gỡ layout [NEW]
- **User Story**: Là người dùng Herdr, tôi muốn gỡ layout mà không mất layout riêng.
- **Before**: Người dùng phải tự chuyển layout trước khi gỡ.
- **After**: Skill chuyển về `main`, sau đó CLI chuyển file vào thư mục sao lưu.
- **Key Scenarios**:
  - *Scenario 1 (Happy Path)*: Given layout `only-one` đang hiện, When duyệt gỡ, Then Herdr về `main` rồi CLI gỡ.
    - *Serving Files*:
      - `[TEST]` `test/skills/lint-skill-contracts.test.ts`
      - `[NEW]` `assets/agents/skills/only-one-herdr-setup/SKILL.md`
  - *Scenario 2 (Failure)*: Given cửa sổ Herdr đóng, When duyệt gỡ, Then skill yêu cầu mở Herdr và dừng.

```mermaid
flowchart LR
    A["Duyệt gỡ"] --> B{"Herdr đang mở?"}
    B -->|"Không"| C["Yêu cầu mở Herdr"]
    B -->|"Có"| D["Chuyển về main"]
    D --> E["CLI gỡ và sao lưu"]
```

### Story 3: Nhận skill qua combo [MODIFY]
- **User Story**: Là người dùng `only-one-setup`, tôi muốn skill mới có sẵn sau khi cập nhật.
- **Before**: Combo chưa có skill cho Herdr.
- **After**: Combo `only-one-setup` cài `only-one-herdr-setup`.
- **Key Scenarios**:
  - *Scenario 1 (Happy Path)*: Given registry có skill, When CLI phân giải combo, Then danh sách có `only-one-herdr-setup`.
    - *Serving Files*:
      - `[TEST]` `test/core/combo.test.ts`
      - `[MODIFY]` `assets/agents/skills/index.ts`
      - `[MODIFY]` `assets/agents/combos/index.ts`

```mermaid
flowchart LR
    A["Combo only-one-setup"] --> B["Registry skill"]
    B --> C["only-one-herdr-setup"]
```

## Section 3. Test Cases & Verification Matrix

### 3.1. Test Case Specification Matrix

Mã `AC` theo `concept.md`.

| Test ID | Concept Ref | Story / Module | Tên Test Case (`it / test`) | Điều kiện / Dữ liệu đầu vào | Kết quả kỳ vọng (Assertions) | Loại test | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :---: |
| `TC-01` | `AC-2`, `AC-5` | Story 1 (Happy) | `khóa mẫu báo cáo Tiếng Việt gom nhóm Xóa/Sửa/Thêm (1 dòng/mục) trên 4 skill setup` | `SKILL.md` mới | Có đủ ba nhóm, `<details>` và qua `lintSkill` | Unit | `[ ]` |
| `TC-02` | `AC-3`, `AC-4`, `AC-9` | Story 1, 2 (Failure) | `only-one-herdr-setup chỉ ghi vào Herdr sau bước duyệt và luôn ghi đè khi cài` | `SKILL.md` mới | Không có `--yes` trước bước duyệt; cài có `--force`; về `main` trước khi gỡ | Unit | `[ ]` |
| `TC-03` | In-Scope | Story 3 (Happy) | `only-one-setup resolves all SDLC skills, agent-first setup/doctor skills, and 5 core MCP tools` | Registry và combo thật | Kế hoạch cài có `only-one-herdr-setup` | Unit | `[ ]` |
| `TC-04` | In-Scope | Story 3 (Edge) | `passes production registry preflight` *(có sẵn)* | Combo tham chiếu skill mới | Không báo ID lạ | Unit | `[ ]` |

Test chỉ kiểm tra nội dung hướng dẫn. `AC-1`, `AC-6`, `AC-7` và `AC-8` cần Trial 2 đến 4 trên Herdr thật.

### 3.2. Runtime Sanity & Trial Execution Steps

Trial 2, 3 và 4 ghi vào Herdr thật, nên cần người dùng đồng ý trước. Mở cửa sổ Herdr trước khi chạy.

#### Trial 1: [CLI] Xem trước, không ghi file
- **Lệnh chạy thử**: `npx tsx src/index.ts setup --herdr install --dry-run --json`
- **Kết quả kỳ vọng**: Exit code 0; JSON có `appInstalled`, `testedAppVersion` và ba mục trong `items`.

#### Trial 2: [Manual] Cài qua skill
- **Thao tác**: Cho agent làm theo `SKILL.md` với yêu cầu "cài". Dùng `npx tsx src/index.ts` thay cho `only-one`.
- **Kết quả kỳ vọng**: Agent hỏi duyệt đúng một lần. Layout `only-one` hiện, `status` không có lỗi, ảnh nằm ngoài repo.

#### Trial 3: [Manual] Ghi đè bản đã sửa
- **Thao tác**: Thêm một dòng trống vào `~/.config/herdr-app/layouts/only-one.json`. Gọi lại skill và duyệt.
- **Kết quả kỳ vọng**: Đề xuất ghi mục này sẽ bị ghi đè. File khớp bản gốc. Bản cũ nằm trong `backupDir`.

#### Trial 4: [Manual] Gỡ qua skill
- **Thao tác**: Gọi skill với yêu cầu "gỡ" và duyệt.
- **Kết quả kỳ vọng**: Herdr về `main`. Các layout và mod khác còn nguyên.

### Automated Test Execution Commands
- `npx vitest run test/skills/lint-skill-contracts.test.ts test/core/combo.test.ts test/core/skill-registry.test.ts test/core/assets/version-gate.test.ts`
- `npx tsc -p tsconfig.json --noEmit`
- `npm run lint && npm run format:check`
- `npx vitest run` *(`test/commands/setup/linter.test.ts` đã lỗi sẵn trước task này)*

## Section 4. File Changes

```mermaid
flowchart LR
    U["Người dùng"] --> S["only-one-herdr-setup"]
    S -->|"setup --herdr"| C["only-one CLI"]
    S -->|"layout.switch, shot, status"| H["herdr-app"]
    C -->|"ghi và sao lưu"| F["Config Herdr"]
    H --> F
    K["Combo only-one-setup"] --> S
```

| Wave | Track | File |
| :---: | :--- | :--- |
| 1 | Track QA | `lint-skill-contracts.test.ts`, `combo.test.ts` |
| 2 | Track Dev | `SKILL.md`, `core.md`, `README.md` |
| 3 | Track Dev | `skills/index.ts` |
| 4 | Track Dev | `combos/index.ts` |

### 1. `[MODIFY]` `test/skills/lint-skill-contracts.test.ts`

- **Status**: `[ ]`
- **Task Type**: `code`
- **Wave**: `1 (Track QA)`
- **Context**: Test hiện khóa mẫu đề xuất của ba skill setup.
- **Target Symbols / AST Seams**: `describe('only-one-evolve Canonical Skill Contract Linter')`.
- **Invariants**: Các kiểm tra của ba skill cũ giữ nguyên.
- **Depends On**: None.

> **Action**: Thêm skill mới vào danh sách và khóa thứ tự duyệt trước khi ghi.

**Test Matrix**
- [ ] Happy Path: `SKILL.md` có đủ mẫu đề xuất.
- [ ] Boundary / Edge Cases: Lệnh cài luôn có `--force`.
- [ ] Failure / Error Handling: Test đỏ khi lệnh ghi nằm trước bước duyệt.

**Ponytail**: Mở rộng file test sẵn có, không tạo file mới.

```diff
diff --git a/test/skills/lint-skill-contracts.test.ts b/test/skills/lint-skill-contracts.test.ts
--- a/test/skills/lint-skill-contracts.test.ts
+++ b/test/skills/lint-skill-contracts.test.ts
@@ -46,10 +46,10 @@ Read only-one/rules.md and run npx tsx assets/skills/only-one-demo/scripts/run.t
         expect(missingViRule).toEqual([]);
     });
 
-    it('khóa mẫu báo cáo Tiếng Việt gom nhóm Xóa/Sửa/Thêm (1 dòng/mục) trên 3 skill setup', () => {
+    it('khóa mẫu báo cáo Tiếng Việt gom nhóm Xóa/Sửa/Thêm (1 dòng/mục) trên 4 skill setup', () => {
         const skillsRoot = path.resolve(process.cwd(), 'assets/agents/skills');
 
-        for (const name of ['only-one-agent-setup', 'only-one-ide-setup', 'only-one-eslint-setup']) {
+        for (const name of ['only-one-agent-setup', 'only-one-ide-setup', 'only-one-eslint-setup', 'only-one-herdr-setup']) {
             const content = readFileSync(path.join(skillsRoot, name, 'SKILL.md'), 'utf8');
             expect(content).toContain('🔴 Sắp Xóa');
             expect(content).toContain('🟡 Sắp Sửa / Cập nhật');
@@ -60,6 +60,19 @@ Read only-one/rules.md and run npx tsx assets/skills/only-one-demo/scripts/run.t
         }
     });
 
+    it('only-one-herdr-setup chỉ ghi vào Herdr sau bước duyệt và luôn ghi đè khi cài', () => {
+        const skillPath = path.resolve(process.cwd(), 'assets/agents/skills/only-one-herdr-setup/SKILL.md');
+        const content = readFileSync(skillPath, 'utf8');
+        const approval = content.indexOf('STOP and wait for explicit user approval');
+        const switchAway = content.indexOf('layout.switch \'{"name":"main"}\'');
+        const remove = content.indexOf('only-one setup --herdr remove --yes --json');
+        expect(approval).toBeGreaterThan(-1);
+        expect(content.slice(0, approval)).not.toContain('--yes');
+        expect(content.indexOf('only-one setup --herdr install --force --yes --json')).toBeGreaterThan(approval);
+        expect(switchAway).toBeGreaterThan(approval);
+        expect(remove).toBeGreaterThan(switchAway);
+    });
+
     it('khóa mẫu báo cáo Tiếng Việt gom nhóm Lỗi/Cảnh báo trên only-one-doctor', () => {
         const doctorPath = path.resolve(process.cwd(), 'assets/agents/skills/only-one-doctor/SKILL.md');
         const content = readFileSync(doctorPath, 'utf8');
```

### 2. `[MODIFY]` `test/core/combo.test.ts`

- **Status**: `[ ]`
- **Task Type**: `code`
- **Wave**: `1 (Track QA)`
- **Context**: Test hiện kiểm tra các skill quan trọng trong combo `only-one-setup`.
- **Target Symbols / AST Seams**: `it('only-one-setup resolves all SDLC skills, ...')`.
- **Invariants**: Danh sách kỳ vọng cũ giữ nguyên.
- **Depends On**: None.

> **Action**: Thêm `only-one-herdr-setup` vào danh sách kỳ vọng.

**Test Matrix**
- [ ] Happy Path: Combo phân giải ra skill mới.
- [ ] Boundary / Edge Cases: Preflight có sẵn chấp nhận tham chiếu mới.
- [ ] Failure / Error Handling: Preflight có sẵn báo lỗi khi registry thiếu skill.

**Ponytail**: Thêm một dòng vào test sẵn có.

```diff
diff --git a/test/core/combo.test.ts b/test/core/combo.test.ts
--- a/test/core/combo.test.ts
+++ b/test/core/combo.test.ts
@@ -176,6 +176,7 @@ describe('prebuilt combo completeness', () => {
                 'only-one-plan',
                 'only-one-agent-setup',
                 'only-one-ide-setup',
+                'only-one-herdr-setup',
                 'only-one-doctor',
                 'search-first',
             ]),
```

### 3. `[NEW]` `assets/agents/skills/only-one-herdr-setup/SKILL.md`

- **Status**: `[ ]`
- **Task Type**: `non-code`
- **Wave**: `2 (Track Dev)`
- **Context**: Chưa có quy trình nối bước cài với bước mở và kiểm tra layout.
- **Target Symbols / AST Seams**: Toàn bộ file.
- **Invariants**: Skill không ghi trực tiếp vào config Herdr. Mọi thay đổi file đi qua CLI.
- **Depends On**: `test/skills/lint-skill-contracts.test.ts`.

> **Action**: Tạo skill điều phối `setup --herdr` và `herdr-app`.

**Ponytail**: Dùng lại CLI và lệnh Herdr có sẵn. Không cần script riêng.

```diff
diff --git a/assets/agents/skills/only-one-herdr-setup/SKILL.md b/assets/agents/skills/only-one-herdr-setup/SKILL.md
new file mode 100644
--- /dev/null
+++ b/assets/agents/skills/only-one-herdr-setup/SKILL.md
@@ -0,0 +1,123 @@
+---
+name: only-one-herdr-setup
+description: Agent-First setup skill for installing, updating, or removing the only-one workspace layout in Herdr Desktop, then opening and checking it, with a mandatory proposal approval gate.
+---
+
+# Only-One Herdr Setup (Herdr Desktop Workspace Manager)
+
+## Overview
+Installs, updates, or removes the `only-one` layout and its mods in Herdr Desktop. After one approval, it opens the layout, reads Herdr errors, and takes a screenshot.
+
+## Scope Boundary
+- **In-Scope**: The items that `only-one setup --herdr` manages: the `only-one` layout, the `only-one-workspace` mod, and the `better-changes` mod.
+- **Out-of-Scope**: Installing Herdr Desktop, customizing the layout, and the user's own layouts, mods, or `keys.json`.
+- AI agent assets → redirect the user to **`/only-one-agent-setup`**. Editor settings → redirect the user to **`/only-one-ide-setup`**.
+
+## Mandatory Output Skill
+Before the first user-visible response, read and activate `i-have-adhd`. Keep it active throughout this workflow.
+
+## Core Rules
+- **Proposal-First Approval Gate**: Never write to Herdr before the user approves the Proposal Report. Ask once, then run to the end.
+- **`only-one-cli` is the source**: Every install replaces the local `only-one` layout and mod. Never merge or keep local edits. The CLI keeps the old files in a backup folder.
+
+## Step-by-Step Protocol
+
+### Step 1 — Inspect (Read-Only)
+1. Choose the action from the request: `install` (also for updates) or `remove`. Default to `install`.
+2. Run the preview:
+   ```bash
+   only-one setup --herdr <install|remove> --dry-run --json
+   ```
+3. Stop and guide the user when a prerequisite is missing:
+   - `only-one` is not found, or `--herdr` is an unknown option → ask the user to install or update the `only-one` CLI.
+   - `appInstalled` is `false` → ask the user to install Herdr Desktop and open it once.
+4. Run `herdr-app --version`. If the command is not found, use `~/.local/bin/herdr-app` for every `herdr-app` command.
+5. If the version differs from `testedAppVersion`, add a warning to the proposal.
+
+### Step 2 — Present Proposal Report & Wait for Approval
+Map each entry in `items` to one group:
+
+| Action | Preview result | Group |
+| :--- | :--- | :--- |
+| `install` | `ADD` | `🟢 Sắp Thêm mới` |
+| `install` | `UPDATE` | `🟡 Sắp Sửa / Cập nhật`: a new version replaces the old one, including local edits |
+| `install` | `CONFLICT` | `🟡 Sắp Sửa / Cập nhật`: differs from the `only-one-cli` copy and will be overwritten |
+| `install` | `KEEP` | `⚪ Giữ nguyên` |
+| `install` | `EXTERNAL` | `⚪ Giữ nguyên`: a mod that the user installed |
+| `remove` | Has `installedVersion` | `🔴 Sắp Xóa` |
+| `remove` | No `installedVersion` | `⚪ Giữ nguyên` |
+
+Print the Vietnamese report below. Put every item on its own line (`1 dòng riêng`), never comma-join. Hide groups with zero items.
+
+```markdown
+### 🖥️ Đề xuất <cài / gỡ> layout Herdr (`<appHome>`)
+**Tổng quan**: `🔴 Xóa: Z` | `🟡 Sửa: Y` | `🟢 Thêm mới: X` | `⚪ Giữ nguyên: W`
+<Vietnamese version warning, only when Herdr differs from `testedAppVersion`>
+
+#### 🔴 Sắp Xóa (`Z` mục — chuyển vào thư mục sao lưu)
+| Hạng mục | Phiên bản |
+| :--- | :--- |
+| `<id>` | `<installedVersion>` |
+
+#### 🟡 Sắp Sửa / Cập nhật (`Y` mục — bản cũ được sao lưu)
+| Hạng mục | Phiên bản | Lý do |
+| :--- | :--- | :--- |
+| `<id>` | `<installedVersion → version>` | `<Có bản mới / Khác bản only-one-cli, sẽ bị ghi đè>` |
+
+#### 🟢 Sắp Thêm mới (`X` mục)
+| Hạng mục | Phiên bản | Nguồn |
+| :--- | :--- | :--- |
+| `<id>` | `<version>` | `<source>` |
+
+<details>
+<summary>⚪ Giữ nguyên (W mục — bấm để xem)</summary>
+
+- `<id>`
+</details>
+
+**Sau khi cài**: mở layout `only-one`, đọc lỗi và chụp cửa sổ Herdr. Ảnh có thể chứa nội dung terminal đang mở.
+
+**Xác nhận**: Bạn duyệt thực hiện không?
+```
+
+STOP and wait for explicit user approval before running any command below.
+
+### Step 3A — Install or Update
+1. Run the install. `--force` applies the overwrite rule:
+   ```bash
+   only-one setup --herdr install --force --yes --json
+   ```
+2. If the command fails, report the exact error and stop. The CLI restores the previous files.
+3. Open the layout, take the screenshot, then read the status, in this order:
+   ```bash
+   herdr-app do layout.switch '{"name":"only-one"}'
+   herdr-app shot "$(mktemp -d)/herdr-only-one.png"
+   herdr-app status
+   ```
+4. If Herdr has no open window, report `Đã cài, chưa kiểm tra`. Ask the user to open Herdr and call this skill again.
+5. View the screenshot. Confirm that it shows the agent counts, the Git bar, the board, and the source tree.
+6. Report success only when `status` shows the `only-one` layout without errors from the managed items.
+7. If a managed item has an error, quote it and offer the `remove` action. Report errors from other mods separately.
+
+### Step 3B — Remove
+1. Run `herdr-app status`. If Herdr has no open window, ask the user to open it, then stop.
+2. If the `only-one` layout is on screen, switch away first:
+   ```bash
+   herdr-app do layout.switch '{"name":"main"}'
+   ```
+3. Remove the managed items:
+   ```bash
+   only-one setup --herdr remove --yes --json
+   ```
+4. Run `herdr-app status` again and report any error.
+
+### Step 4 — Report
+Report the result in Vietnamese, grouped as `🔴 Đã Xóa`, `🟡 Đã Cập nhật`, and `🟢 Đã Thêm mới`, with one item per line. Include `backupDir`, every entry in `warnings`, and the screenshot path.
+
+## Guardrails
+- Never write to Herdr before explicit user approval, and never ask again for each conflict.
+- Never edit, copy, or delete files in the Herdr config folder directly. Use the `only-one` CLI.
+- Never save the screenshot inside a repository, because it can show terminal content.
+- Never report success when the window is closed or `status` was not read.
+- Never install Herdr Desktop or open its window for the user.
+- **Mandatory Vietnamese Output**: Write proposals and chat reports in Vietnamese; keep symbols, paths, and commands in English.
```

### 4. `[MODIFY]` `only-one/rules/core.md`

- **Status**: `[ ]`
- **Task Type**: `non-code`
- **Wave**: `2 (Track Dev)`
- **Context**: `CORE-013` liệt kê các skill bắt buộc có cổng duyệt.
- **Target Symbols / AST Seams**: `CORE-013`.
- **Invariants**: File không vượt 4 KB.
- **Depends On**: None.

> **Action**: Thêm `/only-one-herdr-setup` vào `CORE-013`.

**Ponytail**: Sửa một dòng luật và số phiên bản.

```diff
diff --git a/only-one/rules/core.md b/only-one/rules/core.md
--- a/only-one/rules/core.md
+++ b/only-one/rules/core.md
@@ -1,6 +1,6 @@
 ---
 domain: core
-version: 1.4.0
+version: 1.4.1
 triggers:
   - "*"
   - "only-one/archives/**"
@@ -51,7 +51,7 @@ triggers:
 - Ship only `dist` + `assets`; never reintroduce Go TUI, `bin/`, or `build:go` (`test/commands/no-tui-surface.test.ts`).
 
 ### CORE-013: Proposal-First Approval Gate for Admin Skills
-- **MUST_DO**: `/only-one-agent-setup`, `/only-one-ide-setup`, `/only-one-eslint-setup`, `/only-one-doctor` must run read-only preview (`--dry-run --json`), show a proposal table, and await explicit user approval before mutating files.
+- **MUST_DO**: `/only-one-agent-setup`, `/only-one-ide-setup`, `/only-one-eslint-setup`, `/only-one-herdr-setup`, `/only-one-doctor` must run read-only preview (`--dry-run --json`), show a proposal table, and await explicit user approval before mutating files.
 
 ### CORE-014: Knowledge Graph Budgets & Inverse Pyramid Gate `[ENFORCED BY SCRIPT]`
 - **MUST_DO**: Route AST-checkable coding rules to ESLint v9 (`assets/devenv/linter/rules/<stack>/`) instead of Markdown; keep `INDEX.md <= 2.5 KB`, `rules/*.md <= 4 KB`, `archives/*.md <= 10 KB` (`auto-archive.ts --lint`).
```

### 5. `[MODIFY]` `README.md`

- **Status**: `[ ]`
- **Task Type**: `non-code`
- **Wave**: `2 (Track Dev)`
- **Context**: README liệt kê các skill quản lý qua chat.
- **Target Symbols / AST Seams**: `## Agent-First Skills (Chat-Driven Management)`.
- **Invariants**: Phần `Herdr Desktop workspace` giữ nguyên.
- **Depends On**: None.

> **Action**: Thêm một dòng giới thiệu skill và cách ghi đè.

**Ponytail**: Thêm một dòng, không lặp hướng dẫn CLI.

```diff
diff --git a/README.md b/README.md
--- a/README.md
+++ b/README.md
@@ -32,6 +32,7 @@ After bootstrapping once with `only-one setup`, manage your workspace directly i
 
 - **`/only-one-agent-setup`**: Install, sync, update, or prune skills, rules, hooks, MCPs, sub-agents, and combos.
 - **`/only-one-ide-setup`**: Sync VS Code / Cursor / Antigravity `settings.json`, extensions, and Git/shell profiles.
+- **`/only-one-herdr-setup`**: Install, update, or remove the `only-one` layout in Herdr Desktop, then open and check it. Each install replaces local edits to that layout and keeps a backup.
 - **`/only-one-doctor`**: Run read-only health & security audits (redacted secret scan, skills drift, 15 hooks, archive lint) and apply approved fixes.
 - **SDLC Workflow Skills**: `/only-one-idea`, `/only-one-plan`, `/only-one-apply`, `/only-one-debug`, `/only-one-review`, `/only-one-flash`, `/only-one-clean`, `/only-one-evolve`, `/only-one-pr-git`, `/only-one-publish`.
 
```

### 6. `[MODIFY]` `assets/agents/skills/index.ts`

- **Status**: `[ ]`
- **Task Type**: `code`
- **Wave**: `3 (Track Dev)`
- **Context**: CLI chỉ cài skill có trong `SKILLS`.
- **Target Symbols / AST Seams**: `SKILLS`.
- **Invariants**: Version theo base-10 semver (`CORE-004`).
- **Depends On**: `test/core/combo.test.ts`, `assets/agents/skills/only-one-herdr-setup/SKILL.md`.

> **Action**: Đăng ký `only-one-herdr-setup` phiên bản `0.0.1`.

**Ponytail**: Theo đúng dạng mục `only-one-ide-setup`.

```diff
diff --git a/assets/agents/skills/index.ts b/assets/agents/skills/index.ts
--- a/assets/agents/skills/index.ts
+++ b/assets/agents/skills/index.ts
@@ -411,6 +411,14 @@ export const SKILLS: SkillManifest[] = [
         sourceType: 'local',
         requiredSkills: ['i-have-adhd'],
     },
+    {
+        name: 'only-one-herdr-setup',
+        version: '0.0.1',
+        description:
+            'Agent-First setup skill for installing, updating, or removing the only-one workspace layout in Herdr Desktop with a mandatory proposal approval gate.',
+        sourceType: 'local',
+        requiredSkills: ['i-have-adhd'],
+    },
     {
         name: 'only-one-doctor',
         version: '0.0.1',
```

### 7. `[MODIFY]` `assets/agents/combos/index.ts`

- **Status**: `[ ]`
- **Task Type**: `code`
- **Wave**: `4 (Track Dev)`
- **Context**: Combo `only-one-setup` phân phối các skill `only-one-*`.
- **Target Symbols / AST Seams**: `COMBOS`.
- **Invariants**: Vẫn có đúng ba combo.
- **Depends On**: `test/core/combo.test.ts`, `assets/agents/skills/index.ts`.

> **Action**: Thêm skill vào combo và tăng phiên bản lên `0.0.29`.

**Ponytail**: Thêm một ID vào danh sách sẵn có.

```diff
diff --git a/assets/agents/combos/index.ts b/assets/agents/combos/index.ts
--- a/assets/agents/combos/index.ts
+++ b/assets/agents/combos/index.ts
@@ -26,7 +26,7 @@ export const COMBOS: ComboManifest[] = [
     },
     {
         id: 'only-one-setup',
-        version: '0.0.28',
+        version: '0.0.29',
         name: 'Only One Universal Setup',
         description:
             'Stack-agnostic end-to-end SDLC and MCP toolkit: Ideation, dual-layer planning, quality gates, security, testing, review, and PR automation',
@@ -91,6 +91,7 @@ export const COMBOS: ComboManifest[] = [
             'only-one-publish',
             'only-one-agent-setup',
             'only-one-ide-setup',
+            'only-one-herdr-setup',
             'only-one-eslint-setup',
             'only-one-eslint-rule',
             'only-one-doctor',
```
