---
status: done
slug: upgrade-eslint-setup-and-rule-skills
created_at: 2026-12-17T17:47:00.000Z
started_at: ~
completed_at: 2026-12-17
pr_url: ~
branch: ~
apply_mode: current-branch
---

# Plan: Upgrade ESLint Setup & Rule Authoring Skills

> **Chế độ Apply (`apply_mode`)**: `current-branch` *(Gợi ý mặc định)*
> - [x] `current-branch` — Apply trực tiếp trên nhánh hiện tại (dùng Baseline Snapshot)
> - [ ] `worktree-auto-merge` — Worktree riêng + tự động merge và dọn khi 100% test PASS
> - [ ] `worktree-no-merge` — Worktree riêng + giữ nguyên nhánh để review / mở PR
> - [ ] `new-branch` — Tạo nhánh `task/upgrade-eslint-setup-and-rule-skills` ngay tại chỗ (không nhân đôi worktree)

## Section 1. Directory Structure Changes

```text
assets/
└── agents/
    └── skills/
        ├── index.ts                                [MODIFY] (bump only-one-eslint-setup & only-one-eslint-rule)
        ├── only-one-eslint-rule/
        │   └── SKILL.md                            [MODIFY] (Config-First Gate, SSOT merge, 100% error, tách presets/ vs rules/)
        └── only-one-eslint-setup/
            └── SKILL.md                            [MODIFY] (lọc sâu src/, 3 thư mục presets/rules/custom, kiểm toán off/warn, import-only)
test/
└── skills/
    └── eslint-rule-skill.test.ts                   [MODIFY] (bổ sung test hợp đồng cho cả 2 skill nâng cấp)
```

### Patterns to Mirror (Chuẩn tham chiếu từ Codebase)
| Hạng mục | Nguồn mẫu (`path:line`) | Quy ước cần bám theo |
| :--- | :--- | :--- |
| Skill Contract Test | `test/skills/eslint-rule-skill.test.ts:21` | Đọc `SKILL.md` trực tiếp và assert các từ khóa/cổng quy trình cốt lõi. |
| Skill Semver Bump | `assets/agents/skills/index.ts:415` | Bump semver base-10 mỗi khi sửa skill (`CORE-004`). |
| Admin Skill Vietnamese Report | `assets/agents/skills/only-one-eslint-setup/SKILL.md:35` | Báo cáo Tiếng Việt gom nhóm rõ ràng, mỗi rule 1 dòng, Proposal-First Approval Gate. |

---

## Section 2. Story Board (User Journey & Feature Scenarios)

### Story 1: Nâng cấp `/only-one-eslint-setup` lọc sâu đúng source cần thiết `[MODIFY]`
- **User Story**: Là kỹ sư setup ESLint cho dự án FE/BE/CLI, tôi muốn `/only-one-eslint-setup` chỉ đề xuất đúng bộ preset & rule khớp với cấu trúc `src/` thực tế, khóa mức `error`, chứng minh mọi dòng `off`/`warn` cũ, và giữ `eslint.config.mjs` chỉ làm nhiệm vụ `import`.
- **Before**: Skill hỏi chọn `--severity <warn|error>`, nạp dàn trải theo stack mà không kiểm tra cấu trúc `src/`, chưa hướng dẫn layout 3 thư mục `eslint-rules/{presets, rules, custom}` và chưa kiểm toán dòng `off`/`warn` cũ.
- **After**: Skill quét Stack + `package.json` + cấu trúc `src/` thực tế, lọc tối giản bộ preset/rule phù hợp nhất (ghi rõ các rule đã lược bỏ), khóa mức `error`, kiểm toán `off`/`warn`, đồng bộ 3 thư mục `eslint-rules/{presets, rules, custom}` và sinh `eslint.config.mjs` chỉ `import`.
- **Key Scenarios**:
  - *Scenario 1 (Deep Filtering & Off/Warn Audit)*: Agent chạy `--dry-run --json`, đọc `src/` và `eslint.config.*`, trình bảng đề xuất Tiếng Việt có mục lọc theo `src/`, `missingPresetPlugins`, và bảng chứng minh `off`/`warn`.
    - *Serving Files*: `[TEST]` `test/skills/eslint-rule-skill.test.ts`, `[MODIFY]` `assets/agents/skills/only-one-eslint-setup/SKILL.md`

```mermaid
flowchart LR
    A["Quét stack + package.json + cấu trúc src/"] -->|"Lọc sát source + kiểm toán off/warn"| B["Bảng đề xuất Tiếng Việt (100% error)"]
    B -->|"Duyệt"| C["Đồng bộ eslint-rules/(presets, rules, custom) + eslint.config.mjs import-only"]
```

### Story 2: Nâng cấp `/only-one-eslint-rule` với Config-First Decision Gate `[MODIFY]`
- **User Story**: Là kỹ sư bổ sung quy tắc lint mới, tôi muốn `/only-one-eslint-rule` ưu tiên set rule config có sẵn nếu đủ đáp ứng và chỉ đề xuất tạo/nâng cấp custom AST rule khi thật sự cần thiết.
- **Before**: Skill luôn mặc định viết custom AST rule, cho chọn `<error|warn>`, và còn ghi nhầm bước đăng ký custom rule vào `presets/index.js`.
- **After**: Skill chạy Config-First Gate trước (set vào `presets/<stack>.js` hoặc `custom/index.mjs` nếu config làm được), chỉ viết/nâng cấp custom AST rule (`rules/<group>/` hoặc `custom/`) khi cần AST sâu/autofix, luôn đặt mức `error`, và bắt buộc xóa rule cũ khi gộp SSOT.
- **Key Scenarios**:
  - *Scenario 1 (Config-First vs Custom AST Gate)*: Yêu cầu cấm import hoặc giới hạn dòng được định tuyến sang Rule Config (`presets/` hoặc `custom/index.mjs`); yêu cầu phân tích AST/autofix được định tuyến sang nâng cấp/tạo Custom AST Rule (`rules/` hoặc `custom/`).
    - *Serving Files*: `[TEST]` `test/skills/eslint-rule-skill.test.ts`, `[MODIFY]` `assets/agents/skills/only-one-eslint-rule/SKILL.md`

```mermaid
flowchart LR
    A["Yêu cầu rule mới"] -->|"Rule Config đủ sức?"| B["Set Rule Config (presets/ hoặc custom/index.mjs) mức error"]
    A -->|"Cần AST sâu hoặc autofix?"| C["Nâng cấp SSOT hoặc tạo Custom AST Rule (rules/ hoặc custom/)"]
```

---

## Section 3. Test Cases & Verification Matrix

### 3.1. Test Case Specification Matrix
| Test ID | Concept Ref | Story / Module | Tên Test Case (`it / test`) | Điều kiện / Dữ liệu đầu vào | Kết quả kỳ vọng (Assertions) | Loại test | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :---: |
| `TC-01` | `AC-1`, `AC-2`, `AC-3` | Story 1 (Happy) | `it('enforces deep src filtering, 3-folder layout, import-only config, and 100% error audit in only-one-eslint-setup')` | Đọc `only-one-eslint-setup/SKILL.md` | Chứa lọc cấu trúc `src/`, `eslint-rules/presets/`, `eslint-rules/rules/`, `eslint-rules/custom/`, `missingPresetPlugins`, `eslint.config.mjs` import-only, kiểm toán `off`/`warn`; không còn `<warn\|error>` | Unit | `[x]` |
| `TC-02` | `AC-4`, `AC-5` | Story 2 (Happy) | `it('enforces Config-First Gate, SSOT merge, zero warn, and separated presets vs rules in only-one-eslint-rule')` | Đọc `only-one-eslint-rule/SKILL.md` | Chứa `Config-First`, phân nhánh Rule Config (`presets/` / `custom/index.mjs`) vs Custom AST Rule (`rules/` / `custom/`), xóa rule cũ khi gộp SSOT; không còn `<error\|warn>` và không đăng ký custom rule vào `presets/index.js` | Unit | `[x]` |
| `TC-03` | `AC-6` | Story 1 & 2 | `it('bumps skill versions in SKILLS manifest for version-gate compliance')` | Kiểm tra `SKILLS` | `only-one-eslint-setup` ≥ `0.0.3`, `only-one-eslint-rule` ≥ `0.0.2` | Unit | `[x]` |

> **Evidence**: [evidence.md](file:///D:/Sources/PERSONAL/only-one-cli/only-one/tasks/202612180044-upgrade-eslint-setup-and-rule-skills/evidence.md)

### 3.2. Runtime Sanity & Trial Execution Steps

#### Trial 1: [CLI] Kiểm tra lint-skill.ts cho cả 2 skill
- **Lệnh chạy thử**: `npx tsx assets/agents/skills/only-one-evolve/scripts/lint-skill.ts assets/agents/skills/only-one-eslint-setup/SKILL.md && npx tsx assets/agents/skills/only-one-evolve/scripts/lint-skill.ts assets/agents/skills/only-one-eslint-rule/SKILL.md`
- **Kết quả kỳ vọng**: Exit code `0`; cả 2 skill vượt qua kiểm tra schema và độ dài.

#### Trial 2: [CLI] Kiểm tra version-gate & lint/build toàn repo
- **Lệnh chạy thử**: `npx vitest run test/skills/eslint-rule-skill.test.ts test/core/assets/version-gate.test.ts && npm run lint && npm run build`
- **Kết quả kỳ vọng**: Exit code `0`; 100% test pass, 0 lỗi lint/build.

### Automated Test Execution Commands
- `npx vitest run test/skills/eslint-rule-skill.test.ts test/core/assets/version-gate.test.ts`
- `npm run lint && npm run build`

---

## Section 4. File Changes

```mermaid
flowchart TD
    T1["Wave 1 (Track QA): test/skills/eslint-rule-skill.test.ts"] --> T2["Wave 2 (Track Dev): only-one-eslint-setup/SKILL.md"]
    T1 --> T3["Wave 2 (Track Dev): only-one-eslint-rule/SKILL.md"]
    T2 --> T4["Wave 2 (Track Dev): assets/agents/skills/index.ts"]
    T3 --> T4
```

### 1. `[MODIFY]` `test/skills/eslint-rule-skill.test.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `1 (Track QA)`
- **Context**: Bổ sung assertion xác minh deep filtering `src/`, layout 3 thư mục, kiểm toán `off`/`warn` trong `only-one-eslint-setup` và Config-First Gate + SSOT trong `only-one-eslint-rule`.
- **Target Symbols / AST Seams**: `describe('ESLint Skills & Rule Authoring Contract')`.
- **Invariants**: Giữ nguyên toàn bộ test hiện có về `SKILLS`, `COMBOS`, `rule-template.js`, và `scaffoldLinterRule`.
- **Depends On**: None.

> **Action**: Thêm 2 test case hợp đồng cho `only-one-eslint-setup/SKILL.md`, `only-one-eslint-rule/SKILL.md`, và version bump trong `SKILLS`.

**Test Matrix**
- [ ] Happy Path: Cả 2 skill chứa đầy đủ cổng quyết định mới (deep `src/` filter, 3 thư mục, import-only config, Config-First Gate, SSOT merge, 100% `error`).
- [ ] Boundary / Edge Cases: Không còn chuỗi `<warn|error>` hay `<error|warn>` và không còn chỉ dẫn đăng ký custom rule vào `presets/index.js`.
- [ ] Failure / Error Handling: Fail ngay nếu version trong `SKILLS` chưa được bump hoặc thiếu Proposal-First Gate.

```diff
--- a/test/skills/eslint-rule-skill.test.ts
+++ b/test/skills/eslint-rule-skill.test.ts
@@ -62,4 +62,38 @@ describe('ESLint Skills & Rule Authoring Contract', () => {
         expect(outPath.replace(/\\/g, '/')).toContain('/tests/sample-test-rule.js');
         await expect(fs.access(outPath)).resolves.toBeUndefined();
     });
+
+    it('enforces deep src filtering, 3-folder layout, import-only config, and 100% error audit in only-one-eslint-setup', async () => {
+        const setupDoc = await fs.readFile(path.resolve('assets/agents/skills/only-one-eslint-setup/SKILL.md'), 'utf-8');
+        expect(setupDoc).toContain('eslint-rules/presets/');
+        expect(setupDoc).toContain('eslint-rules/rules/');
+        expect(setupDoc).toContain('eslint-rules/custom/');
+        expect(setupDoc).toContain('missingPresetPlugins');
+        expect(setupDoc).toContain('import-only');
+        expect(setupDoc).toContain('src/');
+        expect(setupDoc).not.toContain('<warn|error>');
+        expect(setupDoc).not.toContain('--severity <warn|error>');
+
+        const setupSkill = SKILLS.find((s) => s.name === 'only-one-eslint-setup');
+        expect(setupSkill?.version).not.toBe('0.0.2');
+    });
+
+    it('enforces Config-First Gate, SSOT merge, zero warn, and separated presets vs rules in only-one-eslint-rule', async () => {
+        const ruleDoc = await fs.readFile(path.resolve('assets/agents/skills/only-one-eslint-rule/SKILL.md'), 'utf-8');
+        expect(ruleDoc).toContain('Config-First');
+        expect(ruleDoc).toContain('presets/<stack>.js');
+        expect(ruleDoc).toContain('eslint-rules/custom/index.mjs');
+        expect(ruleDoc).toContain('SSOT');
+        expect(ruleDoc).not.toContain('<error|warn>');
+        expect(ruleDoc).not.toContain('register in `manifest.json`, `index.js`, `presets/index.js`');
+
+        const ruleSkill = SKILLS.find((s) => s.name === 'only-one-eslint-rule');
+        expect(ruleSkill?.version).not.toBe('0.0.1');
+    });
 });
```

### 2. `[MODIFY]` `assets/agents/skills/only-one-eslint-setup/SKILL.md`

- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: `2 (Track Dev)`
- **Context**: Nâng cấp skill setup ESLint v9 sang quy trình lọc sâu theo Stack + `package.json` + cấu trúc `src/` thực tế, đồng bộ 3 thư mục `eslint-rules/{presets, rules, custom}`, khóa 100% `'error'` kèm bảng chứng minh `'off'`/`'warn'`, và sinh `eslint.config.mjs` import-only.
- **Target Symbols / AST Seams**: `Step 1`, `Step 2`, `Step 3`, `Guardrails`.
- **Invariants**: Giữ nguyên Proposal-First Approval Gate, báo cáo Tiếng Việt gom nhóm mỗi rule 1 dòng, và bảo vệ bất biến `eslint-rules/custom/`.
- **Depends On**: `test/skills/eslint-rule-skill.test.ts`.

> **Action**: Cập nhật toàn bộ 3 bước và guardrails trong `only-one-eslint-setup/SKILL.md` theo chuẩn mới.

```diff
--- a/assets/agents/skills/only-one-eslint-setup/SKILL.md
+++ b/assets/agents/skills/only-one-eslint-setup/SKILL.md
@@ -1,16 +1,16 @@
 ---
 name: only-one-eslint-setup
-description: Agent-First ESLint v9 setup skill syncing 6 stack-grouped CLI rules and normalizing project rules into custom/ with a proposal approval gate.
+description: Agent-First ESLint v9 setup skill profiling stack, package.json, and src/ structure to sync minimal presets/ + rules/ + protected custom/ with import-only eslint.config.mjs.
 ---
 
 # Only-One ESLint Setup (Deterministic Linter Governance Skill)
 
 ## Overview
 
-This skill detects the target repository's tech stack, syncs 6 CLI rule groups (`global`, `nextjs`, `nestjs`, `tests`, `design-system`, `i18n`), and classifies/normalizes existing project rules into `eslint-rules/custom/` with a mandatory proposal approval gate.
+This skill profiles the target repository (`package.json`, `src/` structure, existing `eslint.config.*`), selects only the necessary `presets/` and `rules/` for that codebase at strict `error` severity, protects `eslint-rules/custom/`, and wires an import-only `eslint.config.mjs` after explicit user approval.
 
 ## Mandatory Output Skill
 Before the first user-visible response, read and activate `i-have-adhd`. Keep it active throughout this workflow.
@@ -20,24 +20,38 @@ NEVER copy ESLint rules or edit `eslint.config.*` before presenting a `[ADD]`/`[
 
 ## Step-by-Step Protocol
 
-### Step 1 — Inspect Environment, Stack & Preview Changes (Read-Only)
+### Step 1 — Deep Repository Profiling & Read-Only Preview
 1. Run:
    ```bash
    only-one setup --linter --dry-run --json
    ```
-2. Read `detectedStacks`, `hasEslint`, `eslintVersion`, `eslintWarning`, `hasTypeScriptParser`, `parserWarning`, `eslintConfigFile`, `items`, `untrackedLocalRules`, and `hasCustomConfig`.
-3. **Audit & Classify Existing Local Rules** (when `untrackedLocalRules` is non-empty):
+2. Read `detectedStacks`, `hasEslint`, `eslintVersion`, `eslintWarning`, `hasTypeScriptParser`, `parserWarning`, `eslintConfigFile`, `presetItems`, `missingPresetPlugins`, `items`, `untrackedLocalRules`, and `hasCustomConfig`.
+3. **Filter to Essential Rules for Target `src/`**:
+   - Inspect top-level `src/` structure (distinguish greenfield vs brownfield repos).
+   - Enable opt-in groups (`no-manual-memo`, `strict-design-tokens`, `strict-i18n`) ONLY when corresponding packages exist (`eslint-plugin-react-compiler`, `next-intl`/`i18next`, design tokens).
+   - Exclude rules tied to directory conventions the target brownfield repo does not adopt (e.g., `src/app/` App Router rules on Pages Router repos; `dtos/requests` or `_tests/` rules when unused), and list excluded rules with reasons in the proposal.
+4. **Audit Existing `eslint.config.*` for `'off'` / `'warn'`**:
+   - Every active rule in `presets/` and `rules/` MUST be `'error'`.
+   - For every existing `'off'` or `'warn'` entry in the project's `eslint.config.*`: prove a concrete technical reason (e.g., ambient `*.d.ts` scope exclusion or dead v4 rule) OR propose upgrading it to `'error'`.
+5. **Audit & Classify Existing Local Rules** (when `untrackedLocalRules` is non-empty):
    - Inspect each file in `untrackedLocalRules` and classify into 1 of 3 actions:
-     - `🔄 Thay bằng rule CLI chuẩn`: Rule duplicates a standard CLI rule in `items`.
+     - `🗑️ Xóa (trùng hoặc không dùng)`: Rule duplicates a CLI preset/rule or is unused.
      - `📦 Chuyển về custom/ & chuẩn hóa ESM`: Project-specific business rule; move to `eslint-rules/custom/`, convert to Standalone ESM (`export const <camel>Rule` + `export default`), and register in `eslint-rules/custom/index.mjs`.
      - `🌱 Đề xuất gom về kho CLI`: Reusable rule not yet in CLI; keep in `custom/` now and suggest harvesting via `/only-one-evolve`.
 
 ### Step 2 — Present Proposal Report Table & Wait for Approval
 Present the Vietnamese grouped proposal report below. Put every ESLint rule on 1 dòng riêng (never comma-join). Hide empty groups (`0` mục).
 
 ```markdown
-### 🛡️ Đề xuất đồng bộ ESLint v9 (`<detectedStacks>`)
+### 🛡️ Đề xuất đồng bộ ESLint v9 (`<detectedStacks>` — chuẩn 100% `error`)
 **Tổng quan**: `🔴 Xóa: Z` | `🟡 Sửa: Y` | `🟢 Thêm mới: X` | `⚪ Giữ nguyên: W` | `⏭️ Lược bỏ không phù hợp src/: K`
 *(Cảnh báo môi trường nếu có `eslintWarning` / `parserWarning`)*
+
+#### 🧩 Presets (`eslint-rules/presets/`) & Plugin phụ thuộc
+| Tệp preset | Nhóm | Trạng thái plugin trong `package.json` |
+| :--- | :--- | :--- |
+| `eslint-rules/presets/<file>` | `<group>` | `<✅ Đủ plugin \| ⚠️ Thiếu: pkg-a, pkg-b>` |
 
 #### 🔴 Sắp Xóa (`Z` mục — cần bật `--prune`)
 | Rule ID | Nhóm | Lý do xóa |
@@ -46,27 +60,37 @@ Present the Vietnamese grouped proposal report below. Put every ESLint rule on 1
 #### 🟡 Sắp Sửa / Cập nhật (`Y` mục)
 | Rule ID | Nhóm | Mức độ | Chức năng |
 | :--- | :--- | :--- | :--- |
-| `<group>/<rule>` | `<group>` | `<warn\|error>` | `<Mô tả ngắn Tiếng Việt>` |
+| `<group>/<rule>` | `<group>` | `error` | `<Mô tả ngắn Tiếng Việt>` |
 
 #### 🟢 Sắp Thêm mới (`X` mục — đồng bộ vào `eslint-rules/rules/`)
 | Rule ID | Nhóm | Mức độ | Chức năng |
 | :--- | :--- | :--- | :--- |
-| `<group>/<rule>` | `<group>` | `<warn\|error>` | `<Mô tả ngắn Tiếng Việt>` |
+| `<group>/<rule>` | `<group>` | `error` | `<Mô tả ngắn Tiếng Việt>` |
+
+#### ⏭️ Đã lược bỏ vì không phù hợp cấu trúc `src/` (`K` mục — ẩn nếu `0`)
+| Rule ID | Lý do lược bỏ |
+| :--- | :--- |
+| `<group>/<rule>` | `<Lý do ngắn gọn theo cấu trúc src/ thực tế>` |
+
+#### 🔎 Kiểm toán rule `'off'` / `'warn'` trong `eslint.config.*` cũ (ẩn nếu `0`)
+| Rule cũ | Mức cũ | Chứng minh kỹ thuật | Đề xuất xử lý |
+| :--- | :--- | :--- | :--- |
+| `<rule>` | `<off\|warn>` | `<Lý do kỹ thuật hoặc Không chứng minh được>` | `<Nâng error \| Xóa bỏ \| Tách scope>` |
 
 #### 📦 Chuẩn hóa & Phân loại Rule địa phương hiện có (`M` mục — ẩn nếu `0`)
 | File hiện tại | Hướng xử lý | Đích đến | Lý do |
 | :--- | :--- | :--- | :--- |
-| `<relativePath>` | `<🔄 Thay bằng CLI \| 📦 Về custom/ & ESM \| 🌱 Đề xuất gom CLI>` | `<cli-rule \| eslint-rules/custom/...>` | `<Lý do ngắn Tiếng Việt>` |
+| `<relativePath>` | `<🗑️ Xóa (trùng/thừa) \| 📦 Về custom/ & ESM \| 🌱 Đề xuất gom CLI>` | `<xóa \| eslint-rules/custom/...>` | `<Lý do ngắn Tiếng Việt>` |
 
 <details>
 <summary>⚪ Giữ nguyên (W rule — bấm để xem)</summary>
 
-- `<group>/<rule>` (`<warn|error>`)
+- `<group>/<rule>` (`error`)
 </details>
 
-**Xác nhận**: Xác nhận stack, mức độ (`warn` cho dự án cũ / `error` cho dự án mới) và bật `--prune` nếu có mục xóa?
+**Xác nhận**: Bạn xác nhận áp dụng bộ preset/rule (100% `error`), bật `--prune` (nếu có mục xóa), và chuyển `eslint.config.mjs` sang dạng import-only không?
 ```
 
 - Highlight `eslintWarning` (propose `npm i -D eslint@^9 typescript-eslint`) and `parserWarning` when present.
@@ -75,16 +99,18 @@ Present the Vietnamese grouped proposal report below. Put every ESLint rule on 1
 ### Step 3 — Apply Approved Sync & Wire Flat Config
 1. Run the approved command:
    ```bash
-   only-one setup --linter <stacks> --severity <warn|error> [--prune] --yes --json
+   only-one setup --linter <stacks> --severity error [--prune] --yes --json
    ```
-2. Execute approved local rule migrations:
+2. Verify the 3-folder target layout inside `eslint-rules/`:
+   - `eslint-rules/presets/` (synced CLI config presets)
+   - `eslint-rules/rules/` (synced CLI custom AST rules)
+   - `eslint-rules/custom/` (protected project business rules & overrides — NEVER overwritten or pruned)
+3. Execute approved local rule migrations:
    - Move approved business rules into `eslint-rules/custom/`, normalize to Standalone ESM (zero internal file imports), and register in `eslint-rules/custom/index.mjs`.
-   - Remove legacy duplicate local rule files only when explicitly approved as replaced by CLI rules.
-3. If `eslint.config.*` does not yet spread `./eslint-rules/only-one.config.mjs` and `./eslint-rules/custom/index.mjs`, show a minimal import/spread diff and apply after confirmation.
+   - Delete legacy duplicate or unused local rule files when explicitly approved.
+4. Wire an **import-only** `eslint.config.mjs` (importing only from `./eslint-rules/presets/index.js`, `./eslint-rules/only-one.config.mjs`, and `./eslint-rules/custom/index.mjs` without inline rule definitions) after confirmation.
 5. Verify with `npx eslint` on a targeted sample và xuất báo cáo kết quả bằng Tiếng Việt (số rule CLI đã xóa/sửa/thêm và số rule địa phương đã chuẩn hóa, mỗi mục 1 dòng riêng).
 
 ## Guardrails
 - Support ESLint v9+ Flat Config only; never generate legacy `.eslintrc.*` files.
+- Enforce strict `error` severity (zero unproved `'off'` and zero `'warn'`).
 - Never overwrite existing `eslint.config.*` or `eslint-rules/custom/index.mjs` destructively, and never prune `eslint-rules/custom/`.
 - Always track installed rules in `only-one/installed.json`.
 - **Mandatory Vietnamese Output**: Write ESLint rule proposals and chat reports in Vietnamese; keep symbols, paths, and commands in English.
```

### 3. `[MODIFY]` `assets/agents/skills/only-one-eslint-rule/SKILL.md`

- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: `2 (Track Dev)`
- **Context**: Nâng cấp skill tạo/nâng cấp ESLint rule với **Config-First Decision Gate** (ưu tiên set rule config trong `presets/<stack>.js` hoặc `eslint-rules/custom/index.mjs` trước khi đề xuất custom AST rule), khóa mức `error`, gộp SSOT và xóa rule cũ khi trùng.
- **Target Symbols / AST Seams**: `Step 1`, `Step 2 (Config-First Gate)`, `Step 3`, `Step 4`, `Step 5`, `Guardrails`.
- **Invariants**: Không tạo custom AST rule khi rule config làm được; không đăng ký custom rule vào `presets/index.js`; luôn đề xuất Before/After trước khi ghi file.
- **Depends On**: `test/skills/eslint-rule-skill.test.ts`.

> **Action**: Cập nhật toàn bộ quy trình 5 bước trong `only-one-eslint-rule/SKILL.md` với Config-First Gate và SSOT consolidation.

```diff
--- a/assets/agents/skills/only-one-eslint-rule/SKILL.md
+++ b/assets/agents/skills/only-one-eslint-rule/SKILL.md
@@ -1,16 +1,16 @@
 ---
 name: only-one-eslint-rule
-description: Author or upgrade standalone ESM ESLint v9 rules with conflict analysis, folder classification, and Before/After approval gate.
+description: Author or upgrade ESLint v9 rules with Config-First Decision Gate (config preset vs standalone ESM custom rule), SSOT conflict check, and Before/After approval gate.
 ---
 
 # Only-One ESLint Rule (Rule Authoring & Upgrade Skill)
 
 ## Overview
 
-This skill analyzes a requested ESLint v9 rule against existing rules, recommends upgrades or target folders, previews Before/After code, and writes standalone ESM rules after approval.
+This skill evaluates every requested ESLint v9 rule through a **Config-First Decision Gate** (preferring built-in/ecosystem config rules over custom AST rules), checks SSOT conflicts, previews Before/After code, and writes changes strictly at `error` severity after approval.
 
 ## Mandatory Output Skill
 Before the first user-visible response, read and activate `i-have-adhd`. Keep it active throughout this workflow.
@@ -23,41 +23,55 @@ NEVER create or edit any ESLint rule, config, manifest, or test file before pres
 1. Detect repository mode:
    - **CLI Source Repo (`only-one-cli`)**: `assets/devenv/linter/manifest.json` exists.
    - **Target Project Repo**: `eslint-rules/` or `eslint.config.*` exists.
-2. Read active rule catalogs:
-   - Read `assets/devenv/linter/manifest.json` (in CLI repo) or `eslint-rules/only-one.config.mjs` (in target project).
-   - Inspect `eslint-rules/custom/` and `eslint.config.*` to list active core, plugin, and project-specific rules.
+2. Read BOTH active catalogs:
+   - **Config Presets**: `assets/devenv/linter/presets/{global,nestjs,nextjs}.js` (in CLI repo) or `eslint-rules/presets/` (in target project).
+   - **Custom AST Rules**: `assets/devenv/linter/manifest.json` (in CLI repo) or `eslint-rules/only-one.config.mjs` + `eslint-rules/custom/index.mjs` (in target project).
 
-### Step 2 — Conflict Check & Upgrade Evaluation
-1. **Conflict Check**: Compare the requested behavior against active rules (ordering, blank-line spacing, naming, imports, `return await`, autofix loops). Flag any direct conflict or autofix oscillation risk.
-2. **Upgrade vs New Check**: Check if an existing rule already inspects the same AST node or concern. Prefer extending an existing rule (via option or logic refinement) over creating a duplicate rule.
+### Step 2 — Config-First Decision Gate & SSOT Conflict Analysis
+1. **Config-First Gate (Mandatory First Check)**:
+   - Check if the requirement can be solved cleanly via an existing **Rule Config** (`no-restricted-imports`, `no-restricted-syntax`, `@typescript-eslint/*`, `max-lines`, `max-depth`, `simple-import-sort/*`, `perfectionist/*`, `react/*`).
+   - **If YES → Choose `Rule Config`**: Configure at `'error'` in `assets/devenv/linter/presets/<stack>.js` (reusable) or `eslint-rules/custom/index.mjs` (project-specific). Do NOT create a redundant custom AST rule.
+   - **If NO** (requires cross-statement semantics, variable scope tracking, filesystem conventions, or custom autofix) → Proceed to **Custom AST Rule** evaluation.
+2. **Conflict & SSOT Merge Check**:
+   - Compare against active presets and custom rules (ordering, `statement-spacing`, `declaration-order`, `interface-member-ordering`, `object-key-order`, `return await`, autofix loops).
+   - If an existing rule covers the same concern, propose **upgrading / merging into 1 SSOT rule** and **deleting the replaced old rule** (never leave dead or duplicate rules).
 
-### Step 3 — Folder Classification
-Classify the rule into exactly 1 target folder:
-- `global`: General TypeScript/JavaScript code quality, async, ordering, types, or architectural boundaries.
-- `nextjs`: Next.js App Router, React components, hooks, JSX, or client/server boundaries.
-- `nestjs`: NestJS controllers, services, DTOs, entities, DI, or exception conventions.
-- `tests`: Unit/integration test quality or test folder layout.
-- `design-system`: Design tokens, colors, or UI styling constraints.
-- `i18n`: Localization and hardcoded user-facing strings.
-- `custom`: Project-specific business domain rules not reusable across other repos.
+### Step 3 — Target Classification (`presets/` vs `rules/` vs `custom/`)
+- **When `Rule Config`**:
+  - Reusable across repos → `assets/devenv/linter/presets/<stack>.js` (`global.js`, `nestjs.js`, or `nextjs.js`).
+  - Project-specific business config → `eslint-rules/custom/index.mjs`.
+- **When `Custom AST Rule`**:
+  - Reusable across repos → `assets/devenv/linter/rules/<group>/<slug>.js` (`global`, `nextjs`, `nestjs`, `tests`, `design-system`, `i18n`).
+  - Project-specific business AST rule → `eslint-rules/custom/<slug>.js` + register in `eslint-rules/custom/index.mjs`.
 
 *(In a Target Project Repo, if the rule belongs to a reusable CLI group like `global`/`nextjs`/`nestjs`/`tests`, inform the user of 2 options: place temporarily in `eslint-rules/custom/` + stage for `/only-one-evolve`, OR author directly in `only-one-cli`.)*
 
 ### Step 4 — Present Proposal Report & Wait for Approval
 Present the Vietnamese report below and STOP until the user confirms:
 
 ```markdown
-### 🧩 Đề xuất ESLint Rule (`<Tạo mới | Nâng cấp rule cũ>`)
-- **Rule ID**: `<group>/<kebab-case-rule>`
-- **Hành động**: `<Tạo mới | Nâng cấp <rule-id>>`
-- **Thư mục đích**: `<global | nextjs | nestjs | tests | design-system | i18n | custom>` *(kèm lý do)*
-- **Phạm vi file (`files`)**: `["..."]` | **Mức độ**: `<error|warn>` | **Autofix**: `<Có|Không>`
+### 🧩 Đề xuất ESLint Rule (`<Rule Config | Custom AST Rule>`)
+- **Loại giải pháp**: `<Rule Config (dùng sẵn) | Custom AST Rule (Tạo mới / Nâng cấp SSOT)>`
+- **Rule ID / Key**: `<rule-key hoặc group/kebab-case-rule>`
+- **Tệp đích**: `<presets/<stack>.js | rules/<group>/<slug>.js | eslint-rules/custom/...>` *(kèm lý do)*
+- **Phạm vi file (`files`)**: `["..."]` | **Mức độ**: `error` | **Autofix**: `<Có|Không>`
 - **Kiểm tra mâu thuẫn**: `<Không phát hiện mâu thuẫn | Cảnh báo xung đột với ...>`
-- **Đánh giá nâng cấp**: `<Không có rule tương tự | Đề xuất mở rộng từ ...>`
+- **Đánh giá gộp SSOT / Xóa rule cũ**: `<Không trùng | Gộp vào <rule> và xóa <old-rule>>`
 - **Mô tả chức năng**: <Mô tả ngắn gọn Tiếng Việt>
@@ -67,19 +81,23 @@ Present the Vietnamese report below and STOP until the user confirms:
 **Xác nhận**: Bạn đồng ý tạo/nâng cấp rule theo đề xuất trên không?
 ```
 
-### Step 5 — Author Rule from Template & Verify
-1. Follow `assets/rule-template.js` strictly:
-   - Standalone ESM: 1 file per rule, zero internal file imports.
-   - Export both `export const <camelName>Rule = ...` and `export default <camelName>Rule;`.
-2. Write files based on repository context:
-   - **CLI Source Repo**: Create/update `assets/devenv/linter/rules/<group>/<slug>.js`, register in `manifest.json`, `index.js`, `presets/index.js`, document in `assets/devenv/linter/README.md`, and add unit tests in `test/core/linter/rules/`.
-   - **Target Project Repo**: Create/update `eslint-rules/custom/<slug>.js` (or approved target) and register it in `eslint-rules/custom/index.mjs`.
+### Step 5 — Apply Approved Rule & Verify
+1. **If `Rule Config`**:
+   - Add the rule at `'error'` (never `'off'` or `'warn'`) to `assets/devenv/linter/presets/<stack>.js` (and list any new external plugin in `requiredPlugins` inside `manifest.json`) OR to `eslint-rules/custom/index.mjs` in a target repo.
+   - Delete any obsolete/duplicate custom rule replaced by this config.
+2. **If `Custom AST Rule`**:
+   - Follow `assets/rule-template.js` strictly: Standalone ESM, zero internal file imports, export both `export const <camelName>Rule` and `export default <camelName>Rule;`.
+   - **CLI Source Repo**: Create/update `assets/devenv/linter/rules/<group>/<slug>.js`, register in `manifest.json` and `assets/devenv/linter/index.js` (NEVER in `presets/index.js`), document in `assets/devenv/linter/README.md`, delete any replaced rule, and add unit tests in `test/core/linter/rules/`.
+   - **Target Project Repo**: Create/update `eslint-rules/custom/<slug>.js` and register it in `eslint-rules/custom/index.mjs`.
 3. Verify with `npx vitest run test/core/linter/` (in CLI repo) or `npx eslint` on a targeted sample (in target project) and report results in Vietnamese.
 
 ## Guardrails
 - Support ESLint v9+ Flat Config Standalone ESM only; never write CommonJS `module.exports` or shared helper imports inside rule files.
-- Never skip Conflict Check or Upgrade Evaluation.
+- Never skip the **Config-First Decision Gate**, Conflict Check, or SSOT Merge Check.
+- Always use strict `'error'` severity (zero `'off'` and zero `'warn'`); delete replaced or unused custom rules.
 - Never write or modify rule files before explicit user approval.
 - **Mandatory Vietnamese Output**: Write analysis, descriptions, and reports in Vietnamese; keep code, paths, and commands in English.
```

### 4. `[MODIFY]` `assets/agents/skills/index.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Context**: Bump semver cho `only-one-eslint-setup` và `only-one-eslint-rule` trong manifest để tuân thủ `CORE-004`.
- **Target Symbols / AST Seams**: `SKILLS` (`only-one-eslint-setup`, `only-one-eslint-rule`).
- **Invariants**: Tuân thủ `test/core/assets/version-gate.test.ts`.
- **Depends On**: `assets/agents/skills/only-one-eslint-setup/SKILL.md`, `assets/agents/skills/only-one-eslint-rule/SKILL.md`.

> **Action**: Nâng version `only-one-eslint-setup` lên `0.0.3` và `only-one-eslint-rule` lên `0.0.2`.

```diff
--- a/assets/agents/skills/index.ts
+++ b/assets/agents/skills/index.ts
@@ -413,15 +413,15 @@ export const SKILLS: SkillManifest[] = [
     },
     {
         name: 'only-one-eslint-setup',
-        version: '0.0.2',
+        version: '0.0.3',
         description:
-            'Agent-First ESLint v9 setup skill syncing 6 stack-grouped CLI rules and normalizing project rules into custom/ with a proposal approval gate.',
+            'Agent-First ESLint v9 setup skill profiling stack, package.json, and src/ structure to sync minimal presets/ + rules/ + protected custom/ with import-only eslint.config.mjs.',
         sourceType: 'local',
         requiredSkills: ['i-have-adhd'],
     },
     {
         name: 'only-one-eslint-rule',
-        version: '0.0.1',
+        version: '0.0.2',
         description:
-            'Author or upgrade standalone ESM ESLint v9 rules with conflict analysis, folder classification, and Before/After approval gate.',
+            'Author or upgrade ESLint v9 rules with Config-First Decision Gate (config preset vs standalone ESM custom rule), SSOT conflict check, and Before/After approval gate.',
         sourceType: 'local',
         requiredSkills: ['i-have-adhd'],
     },
```
