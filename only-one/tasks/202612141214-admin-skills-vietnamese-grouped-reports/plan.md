---
status: done
slug: admin-skills-vietnamese-grouped-reports
created_at: 2026-12-14T05:18:00.000Z
started_at: ~
completed_at: 2026-12-14
pr_url: ~
branch: ~
apply_mode: current-branch
---

# Plan: Chuẩn hóa báo cáo Tiếng Việt gom nhóm Xóa/Sửa/Thêm cho 4 Admin Skills

> **Chế độ Apply (`apply_mode`)**: `current-branch` *(Mặc định)*
> - [x] `current-branch` — Apply trực tiếp trên nhánh hiện tại (dùng Baseline Snapshot)
> - [ ] `worktree-auto-merge` — Worktree riêng + tự động merge và dọn khi 100% test PASS
> - [ ] `worktree-no-merge` — Worktree riêng + giữ nguyên nhánh để review / mở PR
> - [ ] `new-branch` — Tạo nhánh `task/<slug>` ngay tại chỗ (không nhân đôi worktree)

## Section 1. Directory Structure Changes

```text
test/skills/
└── [MODIFY] lint-skill-contracts.test.ts                 # Khóa mẫu báo cáo Tiếng Việt gom nhóm + 1 dòng/mục cho 4 Admin Skills

assets/agents/skills/
├── only-one-agent-setup/
│   └── [MODIFY] SKILL.md                                 # Mẫu báo cáo Tiếng Việt gom nhóm Xóa/Sửa/Thêm (1 dòng/mục) + details
├── only-one-ide-setup/
│   └── [MODIFY] SKILL.md                                 # Mẫu báo cáo Tiếng Việt gom nhóm Xóa/Sửa/Thêm (1 dòng/mục) + details
├── only-one-eslint-setup/
│   └── [MODIFY] SKILL.md                                 # Mẫu báo cáo Tiếng Việt gom nhóm Xóa/Sửa/Thêm (1 dòng/mục) + details
└── only-one-doctor/
    └── [MODIFY] SKILL.md                                 # Mẫu báo cáo Tiếng Việt gom nhóm Lỗi/Cảnh báo (1 dòng/mục) + details
```

### Patterns to Mirror (Chuẩn tham chiếu từ Codebase)
| Hạng mục | Nguồn mẫu (`path:line`) | Quy ước cần bám theo |
| :--- | :--- | :--- |
| Collapsible Hybrid Report Schema | `assets/agents/skills/only-one-apply/SKILL.md:262-288` | Đặt mẫu báo cáo Tiếng Việt trong fenced code block + dùng `<details><summary>` thu gọn mục phụ để pass `lintSkill`. |
| Skill Contract Assertions | `test/skills/applyReportTemplate.test.ts:14-35` | Kiểm tra sự hiện diện của các chuỗi tiêu đề Tiếng Việt bắt buộc và gọi `lintSkill(content).valid === true`. |

## Section 2. Story Board (User Journey & Feature Scenarios)

### Story 1: Báo cáo đề xuất gom nhóm Xóa / Sửa / Thêm (1 dòng mỗi mục) cho 3 Setup Admin Skills [MODIFY]
- **User Story**: Là người dùng chạy `/only-one-agent-setup`, `/only-one-ide-setup`, hoặc `/only-one-eslint-setup`, tôi muốn thấy báo cáo 100% Tiếng Việt tách riêng 3 nhóm `🔴 Sắp Xóa`, `🟡 Sắp Sửa / Cập nhật`, `🟢 Sắp Thêm mới` và mỗi skill/rule/extension nằm trên đúng 1 dòng để dễ rà soát trước khi duyệt.
- **Before**: 3 skill chỉ liệt kê các gạch đầu dòng tiếng Anh chung chung, không tách nhóm hành động và hay gộp nhiều tên vào 1 dòng.
- **After**: Cả 3 skill dùng chung khuôn mẫu báo cáo Tiếng Việt 4 tầng (Tổng quan đếm nhanh → 3 nhóm tách biệt ẩn khi = 0 → thu gọn `⚪ Giữ nguyên` trong `<details>` → câu hỏi xác nhận Tiếng Việt), khóa bằng contract test.
- **Key Scenarios**:
  - *Scenario 1 (Happy Path)*: Báo cáo hiển thị riêng bảng `🔴 Sắp Xóa`, `🟡 Sắp Sửa / Cập nhật`, `🟢 Sắp Thêm mới`, mỗi hạng mục 1 dòng, thu gọn mục giữ nguyên vào `<details>`.
    - *Serving Files*:
      - `[TEST]` `test/skills/lint-skill-contracts.test.ts`
      - `[MODIFY]` `assets/agents/skills/only-one-agent-setup/SKILL.md`
      - `[MODIFY]` `assets/agents/skills/only-one-ide-setup/SKILL.md`
      - `[MODIFY]` `assets/agents/skills/only-one-eslint-setup/SKILL.md`

```mermaid
flowchart LR
    DryRun["Chạy --dry-run --json"] --> Group["Tách nhóm 🔴 Xóa, 🟡 Sửa, 🟢 Thêm (1 dòng mỗi mục)"]
    Group --> Hide["Ẩn nhóm có 0 mục và gom ⚪ Giữ nguyên vào details"]
    Hide --> Gate["Trình bày Tiếng Việt và chờ người dùng duyệt"]
```

### Story 2: Báo cáo kiểm toán gom nhóm Lỗi / Cảnh báo cho `/only-one-doctor` [MODIFY]
- **User Story**: Là người dùng chạy `/only-one-doctor`, tôi muốn thấy ngay dòng tổng quan và 2 nhóm `❌ Lỗi cần xử lý` và `⚠️ Cảnh báo / Cần cập nhật` (mỗi phát hiện 1 dòng riêng kèm đề xuất sửa), còn các mục `✅ Đã đạt` được thu gọn gọn gàng.
- **Before**: `only-one-doctor/SKILL.md` chưa có khung mẫu báo cáo Tiếng Việt cụ thể.
- **After**: `only-one-doctor/SKILL.md` quy định rõ mẫu báo cáo Tiếng Việt gom nhóm mức độ ưu tiên + `<details>` thu gọn cho mục đạt và được khóa bởi contract test.
- **Key Scenarios**:
  - *Scenario 1 (Happy Path)*: Lỗi bảo mật/nghiêm trọng nổi lên đầu ở bảng `❌ Lỗi cần xử lý`, cảnh báo ở bảng `⚠️ Cảnh báo / Cần cập nhật`, mỗi mục 1 dòng; mục `✅ Đã đạt` nằm trong `<details>`.
    - *Serving Files*:
      - `[TEST]` `test/skills/lint-skill-contracts.test.ts`
      - `[MODIFY]` `assets/agents/skills/only-one-doctor/SKILL.md`

```mermaid
flowchart LR
    Audit["Chạy doctor --editor <selected> --security --json"] --> Split["Tách ❌ Lỗi và ⚠️ Cảnh báo (1 dòng mỗi mục)"]
    Split --> Fold["Gom ✅ Đã đạt vào details"]
    Fold --> Ask["Đánh số đề xuất sửa bằng Tiếng Việt và chờ duyệt"]
```

## Section 3. Test Cases & Verification Matrix

- **Verification Evidence**: [evidence.md](file:///D:/Sources/PERSONAL/only-one-cli/only-one/tasks/202612141214-admin-skills-vietnamese-grouped-reports/evidence.md)

### 3.1. Test Case Specification Matrix
| Test ID | Concept Ref | Story / Module | Tên Test Case (`it / test`) | Điều kiện / Dữ liệu đầu vào | Kết quả kỳ vọng (Assertions) | Loại test | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :---: |
| `TC-01` | `AC-1, AC-2, AC-3, AC-4` | Story 1 (3 setup skills) | `it('khóa mẫu báo cáo Tiếng Việt gom nhóm Xóa/Sửa/Thêm (1 dòng/mục) trên 3 skill setup')` | Đọc `only-one-agent-setup`, `only-one-ide-setup`, `only-one-eslint-setup` | Chứa `🔴 Sắp Xóa`, `🟡 Sắp Sửa / Cập nhật`, `🟢 Sắp Thêm mới`, `<details>`, quy tắc 1 dòng/mục và pass `lintSkill` | Contract | `[x]` |
| `TC-02` | `AC-1, AC-5` | Story 2 (`only-one-doctor`) | `it('khóa mẫu báo cáo Tiếng Việt gom nhóm Lỗi/Cảnh báo trên only-one-doctor')` | Đọc `assets/agents/skills/only-one-doctor/SKILL.md` | Chứa `❌ Lỗi cần xử lý`, `⚠️ Cảnh báo / Cần cập nhật`, `<details>`, quy tắc 1 dòng/mục và pass `lintSkill` | Contract | `[x]` |

### 3.2. Runtime Sanity & Trial Execution Steps

#### Trial 1: [CLI] Kiểm chứng toàn bộ 18 SDLC skills vẫn đạt 100% ASD-STE100 và contract mới
- **Lệnh chạy thử**: `npx vitest run test/skills/lint-skill-contracts.test.ts test/skills/applyReportTemplate.test.ts`
- **Kết quả kỳ vọng**: Exit code `0`, toàn bộ test PASS (0 lỗi `lintSkill`, 4/4 Admin Skills khớp chuẩn báo cáo Tiếng Việt gom nhóm).

### Automated Test Execution Commands
- `npx vitest run test/skills/lint-skill-contracts.test.ts test/skills/applyReportTemplate.test.ts`
- `npm run lint && npm run build`

## Section 4. File Changes

### Architectural Interaction Diagram

```mermaid
flowchart TD
    ContractTest["test/skills/lint-skill-contracts.test.ts"] -->|"Khóa mẫu gom nhóm + STE-100"| AgentSetup["only-one-agent-setup/SKILL.md"]
    ContractTest -->|"Khóa mẫu gom nhóm + STE-100"| IdeSetup["only-one-ide-setup/SKILL.md"]
    ContractTest -->|"Khóa mẫu gom nhóm + STE-100"| EslintSetup["only-one-eslint-setup/SKILL.md"]
    ContractTest -->|"Khóa mẫu Lỗi/Cảnh báo + STE-100"| Doctor["only-one-doctor/SKILL.md"]
```

### 1. `[MODIFY]` `test/skills/lint-skill-contracts.test.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `1 (Track QA)`
- **Depends On**: None.
- **Context**: `lint-skill-contracts.test.ts` mới kiểm tra sự tồn tại từ khóa Tiếng Việt, chưa khóa cấu trúc báo cáo gom nhóm Xóa/Sửa/Thêm + 1 dòng/mục cho 4 Admin Skills.
- **Target Symbols / AST Seams**: `describe('only-one-evolve Canonical Skill Contract Linter')`.
- **Invariants**: Giữ nguyên 3 test case hiện có; kiểm tra chặt cả 4 Admin Skills.

> **Action**: Thêm 2 test contract khóa mẫu báo cáo Tiếng Việt gom nhóm + `<details>` + quy tắc 1 dòng/mục cho 4 Admin Skills.

**Test checklist**
- [ ] Tái sử dụng `skillsRoot` và `lintSkill` đã import sẵn.
- [ ] Không lặp setup dư thừa.
- [ ] Khóa đúng 4 Admin Skills: `only-one-agent-setup`, `only-one-ide-setup`, `only-one-eslint-setup`, `only-one-doctor`.
- [ ] Dùng Vitest toolchain hiện có.
- **Decision**: Mở rộng trực tiếp `lint-skill-contracts.test.ts`.
- **Rejected alternative**: Tạo file test riêng nhỏ lẻ cho từng Admin Skill.

```diff
@@ -45,4 +45,27 @@
         });
         expect(missingViRule).toEqual([]);
     });
+
+    it('khóa mẫu báo cáo Tiếng Việt gom nhóm Xóa/Sửa/Thêm (1 dòng/mục) trên 3 skill setup', () => {
+        const skillsRoot = path.resolve(process.cwd(), 'assets/agents/skills');
+        for (const name of ['only-one-agent-setup', 'only-one-ide-setup', 'only-one-eslint-setup']) {
+            const content = readFileSync(path.join(skillsRoot, name, 'SKILL.md'), 'utf8');
+            expect(content).toContain('🔴 Sắp Xóa');
+            expect(content).toContain('🟡 Sắp Sửa / Cập nhật');
+            expect(content).toContain('🟢 Sắp Thêm mới');
+            expect(content).toContain('<details>');
+            expect(content).toMatch(/1 dòng riêng/i);
+            expect(lintSkill(content).valid).toBe(true);
+        }
+    });
+
+    it('khóa mẫu báo cáo Tiếng Việt gom nhóm Lỗi/Cảnh báo trên only-one-doctor', () => {
+        const doctorPath = path.resolve(process.cwd(), 'assets/agents/skills/only-one-doctor/SKILL.md');
+        const content = readFileSync(doctorPath, 'utf8');
+        expect(content).toContain('❌ Lỗi cần xử lý');
+        expect(content).toContain('⚠️ Cảnh báo / Cần cập nhật');
+        expect(content).toContain('<details>');
+        expect(content).toMatch(/1 dòng riêng/i);
+        expect(lintSkill(content).valid).toBe(true);
+    });
 });
```

### 2. `[MODIFY]` `assets/agents/skills/only-one-agent-setup/SKILL.md`

- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: `2 (Track Doc)`
- **Depends On**: ### 1.
- **Context**: Step 2 và Step 3 của `only-one-agent-setup/SKILL.md` chưa có khuôn mẫu báo cáo Tiếng Việt gom nhóm Xóa/Sửa/Thêm theo từng dòng riêng.
- **Target Symbols / AST Seams**: `### Step 2`, `### Step 3`.
- **Invariants**: Giữ nguyên Proposal-First Approval Gate và đạt `lintSkill().valid === true`.

> **Action**: Thay thế Step 2 và Step 3 bằng mẫu báo cáo Tiếng Việt gom nhóm Xóa/Sửa/Thêm (1 dòng/mục, ẩn nhóm 0 mục, thu gọn mục giữ nguyên).

````diff
@@ -33,22 +33,47 @@
    - Inspect installed global/workspace `rules/`, `skills/`, `subagents/`, and `hooks/` directories to flag any stale files no longer in source (such as removed rules, renamed skills, or legacy `*.sh` hooks) while preserving third-party skills (e.g., `ui-ux-pro-max-cli`).
 
 ### Step 2 — Present Proposal Report & Wait for Approval
-Present a concise table to the user containing:
-- **Action / Mode** (`combo`, `skill`, `rule`, `mcp`, `package`, `update`)
-- **Targets to Install / Update** (exact IDs)
-- **Orphans / Stale Files to Prune** (removed upstream rules, skills, combos, or legacy `*.sh` hooks)
-- **Target IDEs & Scope** (`project` vs `global`)
-- **Exact Command(s)** to be executed
+Present the Vietnamese grouped proposal report below. Put every skill, rule, hook, subagent, or MCP on 1 dòng riêng (never comma-join). Hide empty groups (`0` mục).
 
-STOP and wait for explicit user approval before running any mutating command.
+```markdown
+### 📋 Đề xuất đồng bộ AI Agent (`<IDE>` — `<global|project>`)
+**Tổng quan**: `🔴 Xóa: Z` | `🟡 Sửa: Y` | `🟢 Thêm mới: X` | `⚪ Giữ nguyên: W`
+
+#### 🔴 Sắp Xóa (`Z` mục)
+| Hạng mục | Loại | Lý do / Ảnh hưởng |
+| :--- | :--- | :--- |
+| `<id>` | `Skill / Rule / Hook / Subagent` | `<Mô tả ngắn Tiếng Việt>` |
+
+#### 🟡 Sắp Sửa / Cập nhật (`Y` mục)
+| Hạng mục | Loại | Thay đổi (`Cũ → Mới`) |
+| :--- | :--- | :--- |
+| `<id>` | `Skill / Rule / Hook / Subagent` | `<v0.0.1 → v0.0.2>` |
+
+#### 🟢 Sắp Thêm mới (`X` mục)
+| Hạng mục | Loại | Mô tả chức năng |
+| :--- | :--- | :--- |
+| `<id>` | `Skill / Rule / Hook / Subagent / MCP` | `<Mô tả ngắn Tiếng Việt>` |
+
+<details>
+<summary>⚪ Giữ nguyên (W mục — bấm để xem)</summary>
+
+- `<id>` (`Loại`)
+</details>
+
+**Lệnh dự kiến**: `<exact command>`
+**Xác nhận**: Bạn duyệt thực hiện các thay đổi trên không? (Gõ `Duyệt` hoặc ghi rõ mục muốn bỏ qua.)
+```
+
+STOP and wait for explicit user approval before running any command.
 
 ### Step 3 — Execute After Explicit User Approval
 1. Run the approved sync and prune command(s) non-interactively:
    ```bash
    npx only-one setup --update --prune [--global] --yes --json
    npx only-one setup <approved-flags> --yes --json
    ```
-2. Report the structured JSON outcome (installed, updated, and pruned items) and recommend `/only-one-doctor` to verify health & security.
+2. Xuất báo cáo kết quả bằng Tiếng Việt theo cùng cấu trúc gom nhóm (`🔴 Đã Xóa`, `🟡 Đã Cập nhật`, `🟢 Đã Thêm mới`, mỗi mục 1 dòng riêng) và gợi ý chạy `/only-one-doctor` để kiểm tra lại.
````

### 3. `[MODIFY]` `assets/agents/skills/only-one-ide-setup/SKILL.md`

- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: `2 (Track Doc)`
- **Depends On**: ### 1.
- **Context**: Step 2 và Step 3 của `only-one-ide-setup/SKILL.md` chưa có mẫu báo cáo Tiếng Việt gom nhóm Xóa/Sửa/Thêm cho extension, setting và shell profile.
- **Target Symbols / AST Seams**: `### Step 2`, `### Step 3`.
- **Invariants**: Giữ nguyên quy tắc xác nhận riêng trước khi bật `--prune` và đạt `lintSkill().valid === true`.

> **Action**: Bổ sung mẫu báo cáo Tiếng Việt gom nhóm Xóa/Sửa/Thêm (1 dòng/mục, ẩn nhóm 0 mục, thu gọn mục giữ nguyên) vào Step 2 và Step 3.

````diff
@@ -22,20 +22,45 @@
 2. Run `npx only-one doctor --editor <target> --json` (read-only) to inspect missing `settings.json` or missing extensions.
 
 ### Step 2 — Present Proposal Report & Wait for Approval
-Present a concise table to the user containing:
-- **Target Editor(s) / Shell Profile**
-- **Planned Additions / Updates** (settings keys to merge, missing extension IDs to install, or shell snippets to sync)
-- **Planned Removals / Prune Impact** (extra extensions removed if `--prune` is enabled; managed shell snippet blocks replaced on sync; note that `setting-vs` never auto-deletes user keys from `settings.json`)
-- **Exact Command(s)** to be executed (include `--force` only after approval to avoid TTY hangs):
-  - Settings: `npx only-one setting-vs --editors <ids> [--settings <keys>] --force`
-  - Extensions: `npx only-one extensions-vs --editors <ids> [--extensions <ids>] [--prune] --force`
-  - Git/Shell: `npx only-one git --profile <bash|zsh|all> (--all | --snippets <ids>) --force`
+Present the Vietnamese grouped proposal report below. Put every extension, setting key, or shell snippet on 1 dòng riêng (never comma-join). Hide empty groups (`0` mục).
 
-STOP and wait for explicit user approval (require separate explicit confirmation before enabling `--prune` on `extensions-vs` since it removes extensions outside the manifest).
+```markdown
+### 🛠️ Đề xuất đồng bộ IDE & Môi trường (`<IDE / Shell>`)
+**Tổng quan**: `🔴 Xóa: Z` | `🟡 Sửa: Y` | `🟢 Thêm mới: X` | `⚪ Giữ nguyên: W`
+
+#### 🔴 Sắp Xóa (`Z` mục — yêu cầu xác nhận `--prune`)
+| Hạng mục | Loại | Ảnh hưởng |
+| :--- | :--- | :--- |
+| `<extension-id>` | `Extension` | `<Xóa khỏi IDE khi bật --prune>` |
+
+#### 🟡 Sắp Sửa / Cập nhật (`Y` mục)
+| Hạng mục | Loại | Thay đổi |
+| :--- | :--- | :--- |
+| `<setting-key / snippet>` | `Setting / Shell` | `<Giá trị cũ → Giá trị mới>` |
+
+#### 🟢 Sắp Thêm mới (`X` mục)
+| Hạng mục | Loại | Mô tả |
+| :--- | :--- | :--- |
+| `<extension-id / setting-key>` | `Extension / Setting / Shell` | `<Cài mới hoặc thêm vào settings.json>` |
+
+<details>
+<summary>⚪ Giữ nguyên (W mục — bấm để xem)</summary>
+
+- `<item>` (`Loại`)
+</details>
+
+**Lệnh dự kiến**:
+- Settings: `npx only-one setting-vs --editors <ids> [--settings <keys>] --force`
+- Extensions: `npx only-one extensions-vs --editors <ids> [--extensions <ids>] [--prune] --force`
+- Git/Shell: `npx only-one git --profile <bash|zsh|all> (--all | --snippets <ids>) --force`
+
+**Xác nhận**: Bạn duyệt thực hiện không? (Xác nhận riêng nếu muốn bật `--prune` để xóa extension ngoài danh sách.)
+```
+
+STOP and wait for explicit user approval before running any command.
 
 ### Step 3 — Execute Approved Sync & Verify
 1. Run ONLY the approved command(s).
-2. Re-run `npx only-one doctor --editor <target> --json` to confirm IDE settings and extensions status.
+2. Re-run `npx only-one doctor --editor <target> --json` và báo cáo kết quả Tiếng Việt gom nhóm (`🔴 Đã Xóa`, `🟡 Đã Cập nhật`, `🟢 Đã Thêm mới`, mỗi mục 1 dòng riêng).
````

### 4. `[MODIFY]` `assets/agents/skills/only-one-eslint-setup/SKILL.md`

- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: `2 (Track Doc)`
- **Depends On**: ### 1.
- **Context**: Step 2 của `only-one-eslint-setup/SKILL.md` đang gộp chung `[ADD]/[UPDATE]/[DELETE]/[KEEP]` vào 1 bảng pha tiếng Anh và không thu gọn `[KEEP]`.
- **Target Symbols / AST Seams**: `### Step 2`, `### Step 3`.
- **Invariants**: Giữ nguyên cảnh báo `eslintWarning`/`parserWarning`, Flat Config ESLint v9 và đạt `lintSkill().valid === true`.

> **Action**: Chuyển bảng đề xuất sang mẫu Tiếng Việt gom nhóm Xóa/Sửa/Thêm (mỗi rule 1 dòng riêng + thu gọn `⚪ Giữ nguyên` trong `<details>`).

````diff
@@ -25,14 +25,40 @@
 2. Read `detectedStacks`, `hasEslint`, `eslintVersion`, `eslintWarning`, `hasTypeScriptParser`, `parserWarning`, `eslintConfigFile`, and `items`.
 
 ### Step 2 — Present Proposal Report Table & Wait for Approval
-Display a concise Markdown table listing EVERY rule with its functional description so the user can review before installing:
-| Action | Rule ID | Group | Severity | Chức năng (Description) |
-| :--- | :--- | :--- | :--- | :--- |
-| `[ADD]` / `[UPDATE]` / `[DELETE]` / `[KEEP]` | `<group>/<rule>` | `<group>` | `<warn\|error>` | `<description>` |
-- Highlight `eslintWarning` if ESLint is missing or `< v9` (propose `npm i -D eslint@^9 typescript-eslint`).
-- Highlight `parserWarning` if TypeScript parser is missing.
-- Ask user to confirm stacks, severity (`warn` recommended for legacy repos, `error` for greenfield), and `--prune` if `[DELETE]` items exist.
-- Stop and wait for explicit approval.
+Present the Vietnamese grouped proposal report below. Put every ESLint rule on 1 dòng riêng (never comma-join). Hide empty groups (`0` mục).
+
+```markdown
+### 🛡️ Đề xuất đồng bộ ESLint v9 (`<detectedStacks>`)
+**Tổng quan**: `🔴 Xóa: Z` | `🟡 Sửa: Y` | `🟢 Thêm mới: X` | `⚪ Giữ nguyên: W`
+*(Cảnh báo môi trường nếu có `eslintWarning` / `parserWarning`)*
+
+#### 🔴 Sắp Xóa (`Z` mục — cần bật `--prune`)
+| Rule ID | Nhóm | Lý do xóa |
+| :--- | :--- | :--- |
+| `<group>/<rule>` | `<group>` | `<Rule không còn trong nguồn chuẩn>` |
+
+#### 🟡 Sắp Sửa / Cập nhật (`Y` mục)
+| Rule ID | Nhóm | Mức độ | Chức năng |
+| :--- | :--- | :--- | :--- |
+| `<group>/<rule>` | `<group>` | `<warn\|error>` | `<Mô tả ngắn Tiếng Việt>` |
+
+#### 🟢 Sắp Thêm mới (`X` mục)
+| Rule ID | Nhóm | Mức độ | Chức năng |
+| :--- | :--- | :--- | :--- |
+| `<group>/<rule>` | `<group>` | `<warn\|error>` | `<Mô tả ngắn Tiếng Việt>` |
+
+<details>
+<summary>⚪ Giữ nguyên (W rule — bấm để xem)</summary>
+
+- `<group>/<rule>` (`<warn|error>`)
+</details>
+
+**Xác nhận**: Xác nhận stack, mức độ (`warn` cho dự án cũ / `error` cho dự án mới) và bật `--prune` nếu có mục xóa?
+```
+
+- Highlight `eslintWarning` (propose `npm i -D eslint@^9 typescript-eslint`) and `parserWarning` when present.
+- Stop and wait for explicit approval.
 
 ### Step 3 — Apply Approved Sync & Wire Flat Config
 1. Run the approved command:
@@ -40,7 +66,7 @@
    only-one setup --linter <stacks> --severity <warn|error> [--prune] --yes --json
    ```
 2. If the project's `eslint.config.*` does not yet spread `./eslint-rules/only-one.config.mjs`, show a 1-line import/spread diff and apply only after confirmation.
-3. Verify with `npx eslint` on a targeted sample and report results concisely.
+3. Verify with `npx eslint` on a targeted sample và xuất báo cáo kết quả bằng Tiếng Việt (số rule đã xóa/sửa/thêm, mỗi mục 1 dòng riêng).
````

### 5. `[MODIFY]` `assets/agents/skills/only-one-doctor/SKILL.md`

- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: `2 (Track Doc)`
- **Depends On**: ### 1.
- **Context**: Step 2 và Step 3 của `only-one-doctor/SKILL.md` chưa có mẫu báo cáo Tiếng Việt gom nhóm Lỗi/Cảnh báo và thu gọn mục Đã đạt.
- **Target Symbols / AST Seams**: `### Step 2`, `### Step 3`.
- **Invariants**: Giữ nguyên Step 0 chọn IDE mặc định `antigravity,claude`, Proposal-First Approval Gate và đạt `lintSkill().valid === true`.

> **Action**: Bổ sung mẫu báo cáo Tiếng Việt gom nhóm `❌ Lỗi cần xử lý` / `⚠️ Cảnh báo / Cần cập nhật` (1 dòng/mục) và thu gọn `✅ Đã đạt` trong `<details>`.

````diff
@@ -33,16 +33,39 @@
 - **Archive Graph Lint**: Orphan archives, broken links, oversized `INDEX.md` (> 2.5 KB) or `archives/*.md` (> 10 KB).
 
 ### Step 2 — Present Report & Remediation Proposal (STOP & WAIT)
-Summarize passed/failed counts and list each failing check with its proposed fix:
-- Missing/drifted skills, hooks, or subagents → `only-one setup --update --force --yes` (or targeted `--combo`/`--skill`)
-- Oversized or broken archive docs → `/only-one-clean`
-- Plaintext secret leaks → Manual rotation + replace with `${ENV_VAR}` placeholder (never auto-delete credentials without confirmation)
+Present the Vietnamese grouped health report below. Put every finding on 1 dòng riêng (never comma-join). Hide empty groups (`0` mục).
+
+```markdown
+### 🩺 Báo cáo sức khỏe hệ thống (`<selected IDEs>`)
+**Tổng quan**: `❌ Lỗi: Z` | `⚠️ Cảnh báo: Y` | `✅ Đạt: X`
+
+#### ❌ Lỗi cần xử lý (`Z` mục — ưu tiên bảo mật)
+| # | Hạng mục | Nhóm | Chi tiết | Đề xuất khắc phục |
+| :-: | :--- | :--- | :--- | :--- |
+| 1 | `<name>` | `Security / Environment` | `<Chi tiết đã ẩn secret>` | `<Lệnh hoặc bước sửa Tiếng Việt>` |
+
+#### ⚠️ Cảnh báo / Cần cập nhật (`Y` mục)
+| # | Hạng mục | Nhóm | Chi tiết | Đề xuất khắc phục |
+| :-: | :--- | :--- | :--- | :--- |
+| 2 | `<name>` | `Skills / Hooks / Subagents / Archives / IDE` | `<Thiếu hoặc lệch phiên bản>` | `<Gợi ý /only-one-agent-setup hoặc /only-one-clean>` |
+
+<details>
+<summary>✅ Đã đạt (X mục — bấm để xem)</summary>
+
+- `<name>` (`Nhóm`) — `<Chi tiết ngắn>`
+</details>
+
+**Xác nhận**: Bạn muốn xử lý mục nào (gõ số `1, 2`, `Tất cả`, hoặc `Bỏ qua`)?
+```
+
+- Plaintext secret leaks require manual rotation + `${ENV_VAR}` replacement (never auto-delete credentials).
 
 STOP and ask the user which proposed fixes to apply.
 
 ### Step 3 — Apply Approved Fixes & Re-Verify
 1. Execute ONLY the fixes approved by the user.
-2. Re-run `npx only-one doctor --editor <selected> --security --json` and report the updated pass/fail summary.
+2. Re-run `npx only-one doctor --editor <selected> --security --json` và báo cáo kết quả trước/sau bằng Tiếng Việt (số Lỗi/Cảnh báo/Đạt sau khi sửa).
````
