---
status: done
slug: eslint-skills-custom-folder-and-rule-authoring
created_at: 2026-12-17T11:40:00.000Z
started_at: ~
completed_at: 2026-12-17
pr_url: ~
branch: ~
apply_mode: current-branch
---

# Plan: Standardize ESLint Skills, Custom Folder and Rule Authoring Skill

> **Chế độ Apply (`apply_mode`)**: `current-branch` *(Gợi ý mặc định)*
> - [x] `current-branch` — Apply trực tiếp trên nhánh hiện tại (dùng Baseline Snapshot)
> - [ ] `worktree-auto-merge` — Worktree riêng + tự động merge và dọn khi 100% test PASS
> - [ ] `worktree-no-merge` — Worktree riêng + giữ nguyên nhánh để review / mở PR
> - [ ] `new-branch` — Tạo nhánh `task/eslint-skills-custom-folder-and-rule-authoring` ngay tại chỗ (không nhân đôi worktree)

## Section 1. Directory Structure Changes

```text
src/
└── core/
    └── linter/
        └── sync.ts                                             [MODIFY]
assets/
└── agents/
    ├── combos/
    │   └── index.ts                                            [MODIFY]
    └── skills/
        ├── index.ts                                            [MODIFY]
        ├── only-one-clean/
        │   └── assets/
        │       └── eslint-rule-proposal-template.md            [MODIFY]
        ├── only-one-eslint-rule/
        │   ├── SKILL.md                                        [NEW]
        │   └── assets/
        │       └── rule-template.js                            [NEW]
        ├── only-one-eslint-setup/
        │   └── SKILL.md                                        [MODIFY]
        ├── only-one-evolve/
        │   ├── SKILL.md                                        [MODIFY]
        │   └── scripts/
        │       └── scaffold-linter-rule.ts                     [MODIFY]
        ├── only-one-nestjs-development/
        │   └── SKILL.md                                        [MODIFY]
        └── only-one-nextjs-development/
            └── SKILL.md                                        [MODIFY]
test/
├── core/
│   └── linter/
│       └── sync.test.ts                                        [MODIFY]
└── skills/
    └── eslint-rule-skill.test.ts                               [NEW]
```

### Patterns to Mirror (Chuẩn tham chiếu từ Codebase)
| Hạng mục | Nguồn mẫu (`path:line`) | Quy ước cần bám theo |
| :--- | :--- | :--- |
| Linter Sync Engine | `src/core/linter/sync.ts:139-285` | Trả cấu trúc JSON thuần trong `inspectLinterSync`, không ghi đĩa khi `--dry-run`, dùng `path.posix` / replace `\\` sang `/`. |
| Skill Manifest & Combo | `assets/agents/skills/index.ts:406-411`, `assets/agents/combos/index.ts:80-84` | Đăng ký skill `sourceType: 'local'`, semver hợp lệ (`CORE-004`), gắn vào combo `only-one-setup`. |
| Admin Skill Report | `assets/agents/skills/only-one-eslint-setup/SKILL.md:27-57` | Báo cáo Tiếng Việt gom nhóm `🔴 Xóa`, `🟡 Sửa`, `🟢 Thêm mới`, `⚪ Giữ nguyên`; mỗi rule 1 dòng; luôn chờ xác nhận. |
| Standalone ESM Rule | `assets/devenv/linter/rules/global/async-safety.js:1` | Export cả `export const <camel>Rule = ...` và `export default <camel>Rule;`, zero internal imports. |
| Linter Unit Tests | `test/core/linter/sync.test.ts:12-26` | Tạo temp project trong `os.tmpdir()`, dọn sạch trong `afterEach`, dùng assertions có thể bác bỏ. |

## Section 2. Story Board (User Journey & Feature Scenarios)

### Story 1: Bảo vệ `eslint-rules/custom/` và phát hiện rule địa phương trong CLI [MODIFY]
- **User Story**: As a developer, I want `only-one setup --linter` to protect `eslint-rules/custom/` and report existing untracked local rules so that project-specific business rules are never lost during sync.
- **Before**: CLI chỉ theo dõi rule từ `manifest.json`; không báo các file rule địa phương có sẵn và chưa khởi tạo hay bảo vệ riêng tầng `custom/`.
- **After**: `inspectLinterSync` trả thêm `untrackedLocalRules` và `hasCustomConfig`; `applyLinterSync` khởi tạo `eslint-rules/custom/index.mjs` nếu chưa có và chặn tuyệt đối việc xóa hoặc ghi đè `custom/`.
- **Key Scenarios**:
  - *Scenario 1 (Happy Path — Quét rule địa phương & tạo khung `custom/index.mjs`)*: Dự án có sẵn `eslint-rules/project/bank-layout.js` và `eslint-rules/custom/my-biz.js` → `inspectLinterSync` liệt kê đúng cả 2 file với cờ `inCustomDir`; `applyLinterSync` tạo `custom/index.mjs` rỗng lần đầu.
    - *Serving Files*:
      - `[TEST]` `test/core/linter/sync.test.ts`
      - `[MODIFY]` `src/core/linter/sync.ts`
  - *Scenario 2 (Safety Guard — Chống ghi đè và chống `--prune` xóa nhầm `custom/`)*: Dự án đã có `eslint-rules/custom/index.mjs` tùy chỉnh và bật `--prune` → nội dung `custom/index.mjs` và mọi file trong `custom/` giữ nguyên 100%.
    - *Serving Files*:
      - `[TEST]` `test/core/linter/sync.test.ts`
      - `[MODIFY]` `src/core/linter/sync.ts`

```mermaid
flowchart LR
    A["Du an co eslint-rules/ san co"] -->|"inspectLinterSync"| B["Tra untrackedLocalRules + hasCustomConfig"]
    B -->|"applyLinterSync (--prune)"| C["Ghi only-one.config.mjs + Bao ve tuyet doi custom/"]
```

### Story 2: Nâng cấp `/only-one-eslint-setup` và đồng bộ toàn bộ skill linter [MODIFY]
- **User Story**: As a developer, I want `/only-one-eslint-setup` to classify and normalize existing project rules into `custom/` while syncing the 6 standard CLI rule groups so that all ESLint skills stay consistent.
- **Before**: Các skill linter chỉ liệt kê 5 nhóm cũ, thiếu `tests` và `custom`, đồng thời chưa có luồng phân loại rule địa phương sẵn có.
- **After**: `only-one-eslint-setup` đọc `untrackedLocalRules`, phân loại thành 3 hướng (Thay bằng CLI chuẩn / Chuyển về `custom/` + chuẩn hóa ESM / Đề xuất gom về kho CLI), và tất cả skill liên quan đồng nhất 6 nhóm CLI + `custom`.
- **Key Scenarios**:
  - *Scenario 1 (Migration + Sync Proposal)*: Dự án có rule cũ → báo cáo Tiếng Việt gom cả phần đồng bộ CLI (6 nhóm) và phần phân loại rule địa phương, đợi xác nhận mới thực thi.
    - *Serving Files*:
      - `[MODIFY]` `assets/agents/skills/only-one-eslint-setup/SKILL.md`
  - *Scenario 2 (Cross-Skill Standardization)*: `only-one-clean`, `only-one-evolve`, `scaffold-linter-rule.ts`, `only-one-nestjs-development`, `only-one-nextjs-development` khớp đúng 6 nhóm CLI chuẩn và danh sách rule hiện hành.
    - *Serving Files*:
      - `[MODIFY]` `assets/agents/skills/only-one-evolve/scripts/scaffold-linter-rule.ts`
      - `[MODIFY]` `assets/agents/skills/only-one-clean/assets/eslint-rule-proposal-template.md`
      - `[MODIFY]` `assets/agents/skills/only-one-evolve/SKILL.md`
      - `[MODIFY]` `assets/agents/skills/only-one-nestjs-development/SKILL.md`
      - `[MODIFY]` `assets/agents/skills/only-one-nextjs-development/SKILL.md`

```mermaid
flowchart LR
    A["Chay /only-one-eslint-setup"] -->|"Doc --dry-run --json"| B["Phan loai CLI rules (6 nhom) + Local rules"]
    B -->|"Nguoi dung duyet"| C["Sync CLI + Chuan hoa ESM vao custom/ + Wire eslint.config.*"]
```

### Story 3: Xây dựng mới skill `/only-one-eslint-rule` [NEW]
- **User Story**: As a developer, I want a dedicated skill `/only-one-eslint-rule` that checks conflicts, evaluates upgrading existing rules, recommends the right folder, and previews Before/After code before writing so that every new rule is clean and conflict-free.
- **Before**: Người dùng tự viết rule thủ công, dễ trùng lặp hoặc xung đột với 38 rule chuẩn hiện có.
- **After**: Skill `only-one-eslint-rule` chạy quy trình 5 bước có cổng xác nhận, hỗ trợ cả dự án thường lẫn `only-one-cli`, đi kèm template Standalone ESM chuẩn và được đăng ký đầy đủ trong manifest + combo.
- **Key Scenarios**:
  - *Scenario 1 (Authoring in Project or CLI Repo)*: Người dùng mô tả yêu cầu rule → skill kiểm tra mâu thuẫn, kiểm tra nâng cấp rule cũ, gợi ý đúng folder (`global|nextjs|nestjs|tests|design-system|i18n|custom`), hiển thị ví dụ Trước/Sau → đợi xác nhận rồi tạo theo `assets/rule-template.js`.
    - *Serving Files*:
      - `[TEST]` `test/skills/eslint-rule-skill.test.ts`
      - `[MODIFY]` `assets/agents/skills/index.ts`
      - `[MODIFY]` `assets/agents/combos/index.ts`
      - `[NEW]` `assets/agents/skills/only-one-eslint-rule/SKILL.md`
      - `[NEW]` `assets/agents/skills/only-one-eslint-rule/assets/rule-template.js`

```mermaid
flowchart LR
    A["Yeu cau rule moi"] -->|"Kiem tra mau thuan va nang cap"| B["Phan loai thu muc + Bao cao Truoc/Sau"]
    B -->|"Nguoi dung xac nhan"| C["Sinh rule Standalone ESM + Cap nhat config/manifest/test"]
```

## Section 3. Test Cases & Verification Matrix

### 3.1. Test Case Specification Matrix
| Test ID | Concept Ref | Story / Module | Tên Test Case (`it / test`) | Điều kiện / Dữ liệu đầu vào | Kết quả kỳ vọng (Assertions) | Loại test | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :---: |
| `TC-01` | `AC-2` | Story 1 (`sync.ts`) | `it('reports untracked local rules in eslint-rules/ and flags custom/ membership')` | Temp project có `eslint-rules/project/foo.js` và `eslint-rules/custom/bar.js` | `proposal.untrackedLocalRules` chứa cả 2 file với `inCustomDir: false` và `true`; `hasCustomConfig: false` | Unit | `[x]` |
| `TC-02` | `AC-1` | Story 1 (`sync.ts`) | `it('scaffolds empty custom/index.mjs once and never overwrites existing custom config')` | Chạy `applyLinterSync` lần 1, sửa nội dung `custom/index.mjs`, chạy lại lần 2 | Lần 1 `customConfigCreated: true`; lần 2 `customConfigCreated: false` và giữ nguyên nội dung tùy chỉnh | Unit | `[x]` |
| `TC-03` | `AC-1` | Story 1 (`sync.ts`) | `it('never prunes files or lockfile entries inside eslint-rules/custom/ when prune is enabled')` | Temp project có `eslint-rules/custom/biz.js` + entry `custom/biz` giả trong lockfile, chạy `prune: true` | `prunedIds` không chứa `custom/biz`; file `eslint-rules/custom/biz.js` vẫn tồn tại trên đĩa | Unit | `[x]` |
| `TC-04` | `AC-4, AC-5` | Story 3 (Skills) | `it('registers only-one-eslint-rule in SKILLS and only-one-setup combo with valid assets')` | Import `SKILLS`, `COMBOS`, đọc `only-one-eslint-rule/SKILL.md` và `rule-template.js` | Skill tồn tại trong `SKILLS` & `COMBOS`, `rule-template.js` có named + default export | Unit | `[x]` |
| `TC-05` | `AC-3, AC-4` | Story 2 (Skills) | `it('aligns only-one-eslint-setup and scaffold-linter-rule with 6 CLI groups and custom/')` | Đọc `only-one-eslint-setup/SKILL.md`, `eslint-rule-proposal-template.md`, gọi `scaffoldLinterRule` với `stack: 'tests'` | Có đủ 6 nhóm + `custom`; `scaffoldLinterRule` tạo đúng file trong `tests/` | Unit | `[x]` |

> **Evidence**: [evidence.md](file:///D:/Sources/PERSONAL/only-one-cli/only-one/tasks/202612171836-eslint-skills-custom-folder-and-rule-authoring/evidence.md)

### 3.2. Runtime Sanity & Trial Execution Steps

#### Trial 1: [CLI] Chạy thử `setup --linter --dry-run --json` kiểm tra trường mới
- **Lệnh chạy thử**: `node dist/index.js setup --linter global,tests --dry-run --json`
- **Kết quả kỳ vọng**: Exit code `0`, JSON output chứa `detectedStacks`, `untrackedLocalRules` (mảng), và `hasCustomConfig` (boolean).

#### Trial 2: [CLI] Kiểm tra anti-bloat và ASD-STE100 cho các `SKILL.md` mới và sửa đổi
- **Lệnh chạy thử**: `npx tsx assets/agents/skills/only-one-evolve/scripts/lint-skill.ts assets/agents/skills/only-one-eslint-rule/SKILL.md && npx tsx assets/agents/skills/only-one-evolve/scripts/lint-skill.ts assets/agents/skills/only-one-eslint-setup/SKILL.md`
- **Kết quả kỳ vọng**: Exit code `0`, không có lỗi frontmatter hoặc vi phạm độ dài nghiêm trọng.

### Automated Test Execution Commands
- `npx vitest run test/core/linter/sync.test.ts test/commands/setup/linter.test.ts test/skills/eslint-rule-skill.test.ts test/core/assets/version-gate.test.ts`
- `npm run lint && npm run build`

## Section 4. File Changes

```mermaid
flowchart TD
    W1["Wave 1: Track QA (sync.test.ts, eslint-rule-skill.test.ts)"] --> W2["Wave 2: Track Dev (sync.ts, scaffold-linter-rule.ts, skills/index.ts, combos/index.ts)"]
    W2 --> W3["Wave 3: Track Dev Docs (only-one-eslint-rule, only-one-eslint-setup, clean, evolve, nestjs, nextjs)"]
```

### 1. `[MODIFY]` `test/core/linter/sync.test.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: 1
- **Context**: Bổ sung unit test xác minh phát hiện rule địa phương chưa quản lý, khởi tạo `custom/index.mjs` không ghi đè, và bảo vệ `custom/` khi `--prune`.
- **Target Symbols / AST Seams**: `describe('Linter Sync Engine')`.
- **Invariants**: Không phá vỡ 5 test case hiện có; dọn sạch thư mục tạm trong `afterEach`.
- **Depends On**: None.

> **Action**: Thêm 3 test case kiểm tra `untrackedLocalRules`, `custom/index.mjs`, và rào chắn `--prune` cho `custom/`.

**Test Matrix**
- [ ] Happy Path: `inspectLinterSync` báo đúng `untrackedLocalRules` và `applyLinterSync` tạo `custom/index.mjs` lần đầu.
- [ ] Boundary / Edge Cases: Chạy `applyLinterSync` lần 2 không ghi đè nội dung `custom/index.mjs` đã chỉnh sửa.
- [ ] Failure / Error Handling: Bật `prune: true` không xóa file hoặc lockfile entry thuộc tiền tố `custom/`.

```diff
--- a/test/core/linter/sync.test.ts
+++ b/test/core/linter/sync.test.ts
@@ -4,7 +4,7 @@ import path from 'node:path';
 
 import { afterEach, describe, expect, it } from 'vitest';
 
-import { readInstalledLockfile } from '@/core/assets/lockfile.js';
+import { readInstalledLockfile, recordInstalledAssetsBatch } from '@/core/assets/lockfile.js';
 import { applyLinterSync, detectProjectStacks, inspectLinterSync } from '@/core/linter/sync.js';
 
 const tempDirs: string[] = [];
@@ -94,4 +94,55 @@ describe('Linter Sync Engine', () => {
         const result = await applyLinterSync(dir, { stacks: ['global', 'tests'] });
         expect(result.copiedFiles.some((f) => f.includes('tests/no-trivial-assertions.js'))).toBe(true);
         expect(result.copiedFiles.some((f) => f.includes('tests/tests-folder-layout.js'))).toBe(true);
     });
+
+    it('reports untracked local rules in eslint-rules/ and flags custom/ membership', async () => {
+        const dir = await createTempProject({ dependencies: { next: '^15.0.0' } });
+        await fs.mkdir(path.join(dir, 'eslint-rules', 'project'), { recursive: true });
+        await fs.mkdir(path.join(dir, 'eslint-rules', 'custom'), { recursive: true });
+        await fs.writeFile(path.join(dir, 'eslint-rules', 'project', 'legacy-rule.js'), 'export default {};', 'utf-8');
+        await fs.writeFile(path.join(dir, 'eslint-rules', 'custom', 'biz-rule.js'), 'export default {};', 'utf-8');
+
+        const proposal = await inspectLinterSync(dir);
+        expect(proposal.hasCustomConfig).toBe(false);
+        expect(proposal.untrackedLocalRules).toEqual([
+            { relativePath: 'eslint-rules/custom/biz-rule.js', inCustomDir: true, basename: 'biz-rule.js' },
+            { relativePath: 'eslint-rules/project/legacy-rule.js', inCustomDir: false, basename: 'legacy-rule.js' },
+        ]);
+    });
+
+    it('scaffolds empty custom/index.mjs once and never overwrites existing custom config', async () => {
+        const dir = await createTempProject({ devDependencies: { typescript: '^5.0.0' } });
+
+        const first = await applyLinterSync(dir, { stacks: ['global'] });
+        expect(first.customConfigCreated).toBe(true);
+        expect(first.customConfigPath).toContain(path.join('eslint-rules', 'custom', 'index.mjs'));
+
+        const customMarker = '// user-owned custom rules config\nexport default [];\n';
+        await fs.writeFile(first.customConfigPath, customMarker, 'utf-8');
+
+        const second = await applyLinterSync(dir, { stacks: ['global'] });
+        expect(second.customConfigCreated).toBe(false);
+        const preserved = await fs.readFile(first.customConfigPath, 'utf-8');
+        expect(preserved).toBe(customMarker);
+    });
+
+    it('never prunes files or lockfile entries inside eslint-rules/custom/ when prune is enabled', async () => {
+        const dir = await createTempProject({ devDependencies: { typescript: '^5.0.0' } });
+        const customRulePath = path.join(dir, 'eslint-rules', 'custom', 'biz-only.js');
+        await fs.mkdir(path.dirname(customRulePath), { recursive: true });
+        await fs.writeFile(customRulePath, 'export default {};', 'utf-8');
+        await recordInstalledAssetsBatch(
+            dir,
+            [{ type: 'linter', id: 'custom/biz-only', version: '1.0.0', files: ['eslint-rules/custom/biz-only.js'] }],
+            false,
+        );
+
+        const res = await applyLinterSync(dir, { stacks: ['global'], prune: true });
+        expect(res.prunedIds).not.toContain('custom/biz-only');
+        await expect(fs.access(customRulePath)).resolves.toBeUndefined();
+    });
 });
```

### 2. `[NEW]` `test/skills/eslint-rule-skill.test.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: 1
- **Context**: Kiểm chứng đăng ký skill mới `only-one-eslint-rule`, template Standalone ESM, đồng bộ 6 nhóm + `custom` trên các skill và `scaffold-linter-rule.ts`.
- **Target Symbols / AST Seams**: `describe('ESLint Skills & Rule Authoring Contract')`.
- **Invariants**: Kiểm tra trên file thực tế trong `assets/agents/skills/` và temp directory cho `scaffoldLinterRule`.
- **Depends On**: None.

> **Action**: Tạo file test kiểm chứng contract của `only-one-eslint-rule`, `only-one-eslint-setup`, và `scaffold-linter-rule.ts`.

**Test Matrix**
- [ ] Happy Path: `only-one-eslint-rule` có trong `SKILLS` và `only-one-setup` combo; `SKILL.md` và `assets/rule-template.js` hợp lệ.
- [ ] Boundary / Edge Cases: `scaffoldLinterRule` chạy thành công với `stack: 'tests'` vào thư mục tạm.
- [ ] Failure / Error Handling: `only-one-eslint-setup/SKILL.md` và `eslint-rule-proposal-template.md` không thiếu nhóm `tests` hoặc `custom`.

```diff
--- /dev/null
+++ b/test/skills/eslint-rule-skill.test.ts
@@ -0,0 +1,53 @@
+import fs from 'node:fs/promises';
+import os from 'node:os';
+import path from 'node:path';
+
+import { afterEach, describe, expect, it } from 'vitest';
+
+import { COMBOS } from '../../assets/agents/combos/index.js';
+import { SKILLS } from '../../assets/agents/skills/index.js';
+import { scaffoldLinterRule } from '../../assets/agents/skills/only-one-evolve/scripts/scaffold-linter-rule.js';
+
+const tempDirs: string[] = [];
+
+afterEach(async () => {
+    while (tempDirs.length > 0) {
+        const dir = tempDirs.pop();
+
+        if (dir) await fs.rm(dir, { recursive: true, force: true });
+    }
+});
+
+describe('ESLint Skills & Rule Authoring Contract', () => {
+    it('registers only-one-eslint-rule in SKILLS and only-one-setup combo with standalone ESM template', async () => {
+        const skill = SKILLS.find((s) => s.name === 'only-one-eslint-rule');
+        expect(skill).toBeDefined();
+        expect(skill?.sourceType).toBe('local');
+
+        const setupCombo = COMBOS.find((c) => c.id === 'only-one-setup');
+        expect(setupCombo?.skills).toContain('only-one-eslint-rule');
+
+        const skillDoc = await fs.readFile(path.resolve('assets/agents/skills/only-one-eslint-rule/SKILL.md'), 'utf-8');
+        expect(skillDoc).toContain('name: only-one-eslint-rule');
+        expect(skillDoc).toContain('custom');
+        expect(skillDoc).toContain('tests');
+
+        const template = await fs.readFile(
+            path.resolve('assets/agents/skills/only-one-eslint-rule/assets/rule-template.js'),
+            'utf-8',
+        );
+        expect(template).toContain('export const ');
+        expect(template).toContain('export default ');
+    });
+
+    it('aligns only-one-eslint-setup, proposal template, and scaffold-linter-rule with 6 CLI groups and custom', async () => {
+        const setupDoc = await fs.readFile(path.resolve('assets/agents/skills/only-one-eslint-setup/SKILL.md'), 'utf-8');
+        expect(setupDoc).toContain('tests');
+        expect(setupDoc).toContain('custom');
+        expect(setupDoc).toContain('untrackedLocalRules');
+
+        const proposalTpl = await fs.readFile(
+            path.resolve('assets/agents/skills/only-one-clean/assets/eslint-rule-proposal-template.md'),
+            'utf-8',
+        );
+        expect(proposalTpl).toContain('tests');
+        expect(proposalTpl).toContain('custom');
+
+        const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'only-one-scaffold-rule-'));
+        tempDirs.push(tmpDir);
+        const outPath = await scaffoldLinterRule({
+            ruleSlug: 'sample-test-rule',
+            description: 'Sample test stack rule',
+            astNode: 'CallExpression',
+            stack: 'tests',
+            targetDir: tmpDir,
+        });
+        expect(outPath.replace(/\\/g, '/')).toContain('/tests/sample-test-rule.js');
+        await expect(fs.access(outPath)).resolves.toBeUndefined();
+    });
+});
```

### 3. `[MODIFY]` `src/core/linter/sync.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: 2
- **Context**: Mở rộng engine đồng bộ linter để quét rule địa phương chưa quản lý, khởi tạo `custom/index.mjs` rỗng lần đầu và bảo vệ tuyệt đối `custom/` khi `--prune`.
- **Target Symbols / AST Seams**: `UntrackedLocalRule`, `LinterSyncProposal`, `LinterSyncResult`, `inspectLinterSync`, `applyLinterSync`.
- **Invariants**: Không ghi file khi chỉ gọi `inspectLinterSync`; không bao giờ ghi đè `custom/index.mjs` sẵn có hoặc xóa file thuộc `custom/`.
- **Depends On**: `test/core/linter/sync.test.ts`.

> **Action**: Thêm bộ quét `untrackedLocalRules`, khởi tạo `custom/index.mjs` an toàn, và chặn xóa `custom/` trong nhánh `--prune`.

```diff
--- a/src/core/linter/sync.ts
+++ b/src/core/linter/sync.ts
@@ -55,6 +55,12 @@ export interface LinterSyncOptions {
     prune?: boolean;
 }
 
+export interface UntrackedLocalRule {
+    relativePath: string;
+    inCustomDir: boolean;
+    basename: string;
+}
+
 export interface LinterSyncProposal {
     projectDir: string;
     targetDir: string;
@@ -66,14 +72,63 @@ export interface LinterSyncProposal {
     hasTypeScriptParser: boolean;
     eslintConfigFile?: string;
     parserWarning?: string;
     items: LinterSyncItem[];
+    untrackedLocalRules: UntrackedLocalRule[];
+    hasCustomConfig: boolean;
 }
 
 export interface LinterSyncResult {
     proposal: LinterSyncProposal;
     copiedFiles: string[];
     prunedIds: string[];
     configPath: string;
+    customConfigPath: string;
+    customConfigCreated: boolean;
+}
+
+const CUSTOM_DIR_NAME = 'custom';
+const CUSTOM_CONFIG_FILENAME = 'index.mjs';
+
+function isCustomRuleIdOrPath(value: string): boolean {
+    const normalized = value.replace(/\\/g, '/').replace(/^\.\//, '');
+
+    return normalized.startsWith(`${CUSTOM_DIR_NAME}/`) || normalized.includes(`/${CUSTOM_DIR_NAME}/`);
+}
+
+function generateEmptyCustomConfig(): string {
+    return [
+        '// Project-specific business ESLint rules (managed by this repository, never overwritten by only-one CLI).',
+        'export const customPlugin = {',
+        '    rules: {},',
+        '};',
+        '',
+        'export default [',
+        '    {',
+        "        plugins: { 'project-custom': customPlugin },",
+        '    },',
+        '];',
+        '',
+    ].join('\n');
+}
+
+async function scanUntrackedLocalRules(
+    projectDir: string,
+    targetDir: string,
+    managedRelPaths: Set<string>,
+): Promise<{ untrackedLocalRules: UntrackedLocalRule[]; hasCustomConfig: boolean }> {
+    const rootDir = path.join(projectDir, targetDir);
+    const untrackedLocalRules: UntrackedLocalRule[] = [];
+    let hasCustomConfig = false;
+
+    async function walk(currentDir: string): Promise<void> {
+        let entries;
+
+        try {
+            entries = await fs.readdir(currentDir, { withFileTypes: true });
+        } catch {
+            return;
+        }
+
+        for (const entry of entries) {
+            const fullPath = path.join(currentDir, entry.name);
+
+            if (entry.isDirectory()) {
+                await walk(fullPath);
+                continue;
+            }
+
+            if (!/\.(?:js|mjs|cjs)$/.test(entry.name)) continue;
+
+            const relFromProject = path.relative(projectDir, fullPath).replace(/\\/g, '/');
+            const relFromTarget = path.relative(rootDir, fullPath).replace(/\\/g, '/');
+
+            if (relFromTarget === 'only-one.config.mjs') continue;
+
+            if (relFromTarget === `${CUSTOM_DIR_NAME}/${CUSTOM_CONFIG_FILENAME}`) {
+                hasCustomConfig = true;
+                continue;
+            }
+
+            if (managedRelPaths.has(relFromProject)) continue;
+
+            untrackedLocalRules.push({
+                relativePath: relFromProject,
+                inCustomDir: relFromTarget.startsWith(`${CUSTOM_DIR_NAME}/`),
+                basename: entry.name,
+            });
+        }
+    }
+
+    await walk(rootDir);
+    untrackedLocalRules.sort((a, b) => a.relativePath.localeCompare(b.relativePath));
+
+    return { untrackedLocalRules, hasCustomConfig };
 }
 
 async function loadLinterManifest(): Promise<{ assetsDir: string; manifest: LinterManifest }> {
@@ -147,12 +202,15 @@ export async function inspectLinterSync(projectDir: string, options: LinterSyncO
 
     const items: LinterSyncItem[] = [];
     const activeIds = new Set<string>();
+    const managedRelPaths = new Set<string>();
 
     for (const rule of manifest.rules) {
         if (!selectedSet.has(rule.group)) continue;
 
         activeIds.add(rule.id);
+        managedRelPaths.add(path.join(targetDir, rule.file).replace(/\\/g, '/'));
         const current = installed[rule.id];
         const severity = options.severity ?? rule.defaultSeverity;
 
@@ -188,6 +246,8 @@ export async function inspectLinterSync(projectDir: string, options: LinterSyncO
     }
 
     for (const [installedId, rec] of Object.entries(installed)) {
+        if (isCustomRuleIdOrPath(installedId)) continue;
+
         if (!activeIds.has(installedId)) {
             const group = (installedId.split('/')[0] ?? 'global') as LinterGroup;
             items.push({
@@ -201,6 +261,8 @@ export async function inspectLinterSync(projectDir: string, options: LinterSyncO
         }
     }
 
+    const { untrackedLocalRules, hasCustomConfig } = await scanUntrackedLocalRules(projectDir, targetDir, managedRelPaths);
+
     return {
         projectDir,
         targetDir,
@@ -213,6 +275,8 @@ export async function inspectLinterSync(projectDir: string, options: LinterSyncO
         eslintConfigFile: detected.eslintConfigFile,
         parserWarning: detected.parserWarning,
         items,
+        untrackedLocalRules,
+        hasCustomConfig,
     };
 }
 
@@ -262,19 +326,34 @@ export async function applyLinterSync(projectDir: string, options: LinterSyncOpt
     await fs.writeFile(configPath, generateStandaloneConfig(manifest.pluginName, activeRules), 'utf-8');
     await recordInstalledAssetsBatch(projectDir, lockEntries, false);
 
+    const customDir = path.join(destRoot, CUSTOM_DIR_NAME);
+    const customConfigPath = path.join(customDir, CUSTOM_CONFIG_FILENAME);
+    let customConfigCreated = false;
+
+    try {
+        await fs.access(customConfigPath);
+    } catch {
+        await fs.mkdir(customDir, { recursive: true });
+        await fs.writeFile(customConfigPath, generateEmptyCustomConfig(), 'utf-8');
+        customConfigCreated = true;
+    }
+
     const prunedIds: string[] = [];
 
     if (options.prune) {
         const lockfile = await readInstalledLockfile(projectDir);
 
         for (const item of proposal.items) {
             if (item.action !== 'DELETE') continue;
+            if (isCustomRuleIdOrPath(item.id)) continue;
 
             const rec = lockfile.installed.linter?.[item.id];
 
             for (const f of rec?.files ?? []) {
+                if (isCustomRuleIdOrPath(f)) continue;
+
                 await fs.rm(path.join(projectDir, f), { force: true });
             }
 
@@ -283,5 +362,5 @@ export async function applyLinterSync(projectDir: string, options: LinterSyncOpt
         }
     }
 
-    return { proposal, copiedFiles, prunedIds, configPath };
+    return { proposal, copiedFiles, prunedIds, configPath, customConfigPath, customConfigCreated };
 }
```

### 4. `[MODIFY]` `assets/agents/skills/only-one-evolve/scripts/scaffold-linter-rule.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: 2
- **Context**: Script sinh/thu thập ESLint rule chưa hỗ trợ nhóm `tests` trong union type `--stack` và thông báo `--help`.
- **Target Symbols / AST Seams**: `ScaffoldOptions`, CLI `--help` output.
- **Invariants**: Giữ nguyên default `'global'` và tương thích ngược với 5 nhóm hiện có.
- **Depends On**: `test/skills/eslint-rule-skill.test.ts`.

> **Action**: Bổ sung `'tests'` vào kiểu `ScaffoldOptions.stack` và chuỗi hướng dẫn `--help`.

```diff
--- a/assets/agents/skills/only-one-evolve/scripts/scaffold-linter-rule.ts
+++ b/assets/agents/skills/only-one-evolve/scripts/scaffold-linter-rule.ts
@@ -5,7 +5,7 @@ export interface ScaffoldOptions {
     ruleSlug: string;
     description: string;
     astNode: string; // e.g. 'ImportDeclaration', 'CallExpression'
-    stack?: 'global' | 'nextjs' | 'nestjs' | 'design-system' | 'i18n';
+    stack?: 'global' | 'nextjs' | 'nestjs' | 'tests' | 'design-system' | 'i18n';
     fromFile?: string; // Optional path to harvest an existing project-local rule back into source assets
     registerManifest?: boolean; // Automatically register entry in assets/devenv/linter/manifest.json
     targetDir?: string;
@@ -79,7 +79,7 @@ export async function scaffoldLinterRule(options: ScaffoldOptions): Promise<stri
 if (process.argv[1] && process.argv[1].endsWith('scaffold-linter-rule.ts')) {
     if (process.argv.includes('--help') || process.argv.includes('-h')) {
         console.log(
-            'Usage: npx tsx scaffold-linter-rule.ts <rule-slug> "<description>" <ASTNode> [--stack global|nextjs|nestjs|design-system|i18n] [--from <project-rule.js>] [--register]',
+            'Usage: npx tsx scaffold-linter-rule.ts <rule-slug> "<description>" <ASTNode> [--stack global|nextjs|nestjs|tests|design-system|i18n] [--from <project-rule.js>] [--register]',
         );
         process.exit(0);
     }
```

### 5. `[MODIFY]` `assets/agents/skills/index.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: 2
- **Context**: Đăng ký skill mới `only-one-eslint-rule` và tăng patch version cho các skill được cập nhật theo `CORE-004`.
- **Target Symbols / AST Seams**: `SKILLS`.
- **Invariants**: Mọi entry trong `SKILLS` phải có semver hợp lệ (`test/core/assets/version-gate.test.ts`).
- **Depends On**: `test/skills/eslint-rule-skill.test.ts`.

> **Action**: Thêm `only-one-eslint-rule` vào `SKILLS` và bump version cho 5 skill liên quan.

```diff
--- a/assets/agents/skills/index.ts
+++ b/assets/agents/skills/index.ts
@@ -285,12 +285,12 @@ export const SKILLS: SkillManifest[] = [
     },
     {
         name: 'only-one-nestjs-development',
-        version: '0.0.2',
+        version: '0.0.3',
         description: 'Use for NestJS development with selectively loaded architecture references.',
         sourceType: 'local',
     },
     {
         name: 'only-one-nextjs-development',
-        version: '0.0.2',
+        version: '0.0.3',
         description: 'Use for Next.js and React development with selectively loaded references.',
         sourceType: 'local',
     },
@@ -355,13 +355,13 @@ export const SKILLS: SkillManifest[] = [
     },
     {
         name: 'only-one-clean',
-        version: '0.1.0',
+        version: '0.1.1',
         description: 'Consolidate related archives, verify deep logic against codebase, and purge stale documents.',
         sourceType: 'local',
         requiredSkills: ['i-have-adhd', 'ponytail', 'karpathy-ste100-discipline'],
     },
     {
         name: 'only-one-evolve',
-        version: '0.0.4',
+        version: '0.0.5',
         description: 'Consolidate pending task improvements and apply lean, verified upgrades to target only-one-* skills.',
         sourceType: 'local',
         requiredSkills: ['i-have-adhd', 'karpathy-ste100-discipline'],
@@ -404,9 +404,17 @@ export const SKILLS: SkillManifest[] = [
     },
     {
         name: 'only-one-eslint-setup',
-        version: '0.0.1',
-        description: 'Agent-First ESLint v9 setup skill syncing standalone stack-grouped rules (global, nextjs, nestjs) with a mandatory proposal approval gate.',
+        version: '0.0.2',
+        description:
+            'Agent-First ESLint v9 setup skill syncing 6 stack-grouped CLI rules and normalizing project rules into custom/ with a proposal approval gate.',
         sourceType: 'local',
         requiredSkills: ['i-have-adhd'],
     },
+    {
+        name: 'only-one-eslint-rule',
+        version: '0.0.1',
+        description:
+            'Author or upgrade standalone ESM ESLint v9 rules with conflict analysis, folder classification, and Before/After approval gate.',
+        sourceType: 'local',
+        requiredSkills: ['i-have-adhd'],
+    },
 ];
```

### 6. `[MODIFY]` `assets/agents/combos/index.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: 2
- **Context**: Gắn `only-one-eslint-rule` vào combo `only-one-setup` để đồng bộ qua `/only-one-agent-setup` và tránh báo lệch ở `only-one doctor`.
- **Target Symbols / AST Seams**: `COMBOS` (`only-one-setup`).
- **Invariants**: Tăng version của combo `only-one-setup` theo `CORE-004`.
- **Depends On**: `test/skills/eslint-rule-skill.test.ts`.

> **Action**: Thêm `'only-one-eslint-rule'` vào danh sách `skills` của combo `only-one-setup` và tăng version lên `0.0.27`.

```diff
--- a/assets/agents/combos/index.ts
+++ b/assets/agents/combos/index.ts
@@ -26,7 +26,7 @@ export const COMBOS: ComboManifest[] = [
     },
     {
         id: 'only-one-setup',
-        version: '0.0.26',
+        version: '0.0.27',
         name: 'Only One Universal Setup',
         description:
             'Stack-agnostic end-to-end SDLC and MCP toolkit: Ideation, dual-layer planning, quality gates, security, testing, review, and PR automation',
@@ -80,6 +80,7 @@ export const COMBOS: ComboManifest[] = [
             'only-one-agent-setup',
             'only-one-ide-setup',
             'only-one-eslint-setup',
+            'only-one-eslint-rule',
             'only-one-doctor',
         ],
         rules: ['context-and-tools', 'execution-terminal'],
```

### 7. `[NEW]` `assets/agents/skills/only-one-eslint-rule/SKILL.md`

- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: 3
- **Context**: Tạo skill mới hỗ trợ thiết kế, kiểm tra mâu thuẫn, kiểm tra nâng cấp rule cũ, phân loại thư mục và sinh ESLint v9 rule theo chuẩn Standalone ESM.
- **Target Symbols / AST Seams**: `only-one-eslint-rule` frontmatter & 5-step protocol.
- **Invariants**: Tuân thủ ASD-STE100, xuất báo cáo Tiếng Việt có ví dụ Trước/Sau và bắt buộc dừng chờ xác nhận trước khi tạo/sửa file.
- **Depends On**: `assets/agents/skills/index.ts`.

> **Action**: Tạo tài liệu `SKILL.md` cho skill `only-one-eslint-rule` hỗ trợ cả dự án thường và repo `only-one-cli`.

```diff
--- /dev/null
+++ b/assets/agents/skills/only-one-eslint-rule/SKILL.md
@@ -0,0 +1,91 @@
+---
+name: only-one-eslint-rule
+description: Author or upgrade standalone ESM ESLint v9 rules with conflict analysis, folder classification, and Before/After approval gate.
+---
+
+# Only-One ESLint Rule (Rule Authoring & Upgrade Skill)
+
+## Overview
+
+This skill analyzes a requested ESLint v9 rule against existing rules, recommends upgrades or target folders, previews Before/After code, and writes standalone ESM rules after approval.
+
+## Mandatory Output Skill
+Before the first user-visible response, read and activate `i-have-adhd`. Keep it active throughout this workflow.
+
+## Core Invariant: Proposal-First Approval Gate
+NEVER create or edit any ESLint rule, config, manifest, or test file before presenting the Vietnamese analysis report with Before/After examples and receiving explicit user approval.
+
+## Step-by-Step Protocol
+
+### Step 1 — Detect Repository Context & Inventory Active Rules (Read-Only)
+1. Detect repository mode:
+   - **CLI Source Repo (`only-one-cli`)**: `assets/devenv/linter/manifest.json` exists.
+   - **Target Project Repo**: `eslint-rules/` or `eslint.config.*` exists.
+2. Read active rule catalogs:
+   - Read `assets/devenv/linter/manifest.json` (in CLI repo) or `eslint-rules/only-one.config.mjs` (in target project).
+   - Inspect `eslint-rules/custom/` and `eslint.config.*` to list active core, plugin, and project-specific rules.
+
+### Step 2 — Conflict Check & Upgrade Evaluation
+1. **Conflict Check**: Compare the requested behavior against active rules (ordering, blank-line spacing, naming, imports, `return await`, autofix loops). Flag any direct conflict or autofix oscillation risk.
+2. **Upgrade vs New Check**: Check if an existing rule already inspects the same AST node or concern. Prefer extending an existing rule (via option or logic refinement) over creating a duplicate rule.
+
+### Step 3 — Folder Classification
+Classify the rule into exactly 1 target folder:
+- `global`: General TypeScript/JavaScript code quality, async, ordering, types, or architectural boundaries.
+- `nextjs`: Next.js App Router, React components, hooks, JSX, or client/server boundaries.
+- `nestjs`: NestJS controllers, services, DTOs, entities, DI, or exception conventions.
+- `tests`: Unit/integration test quality or test folder layout.
+- `design-system`: Design tokens, colors, or UI styling constraints.
+- `i18n`: Localization and hardcoded user-facing strings.
+- `custom`: Project-specific business domain rules not reusable across other repos.
+
+*(In a Target Project Repo, if the rule belongs to a reusable CLI group like `global`/`nextjs`/`nestjs`/`tests`, inform the user of 2 options: place temporarily in `eslint-rules/custom/` + stage for `/only-one-evolve`, OR author directly in `only-one-cli`.)*
+
+### Step 4 — Present Proposal Report & Wait for Approval
+Present the Vietnamese report below and STOP until the user confirms:
+
+```markdown
+### 🧩 Đề xuất ESLint Rule (`<Tạo mới | Nâng cấp rule cũ>`)
+- **Rule ID**: `<group>/<kebab-case-rule>`
+- **Hành động**: `<Tạo mới | Nâng cấp <rule-id>>`
+- **Thư mục đích**: `<global | nextjs | nestjs | tests | design-system | i18n | custom>` *(kèm lý do)*
+- **Phạm vi file (`files`)**: `["..."]` | **Mức độ**: `<error|warn>` | **Autofix**: `<Có|Không>`
+- **Kiểm tra mâu thuẫn**: `<Không phát hiện mâu thuẫn | Cảnh báo xung đột với ...>`
+- **Đánh giá nâng cấp**: `<Không có rule tương tự | Đề xuất mở rộng từ ...>`
+- **Mô tả chức năng**: <Mô tả ngắn gọn Tiếng Việt>
+
+#### ❌ Code Trước sửa (Vi phạm)
+```ts
+<Đoạn code minh họa vi phạm>
+```
+
+#### ✅ Code Sau sửa (Hợp lệ)
+```ts
+<Đoạn code đúng chuẩn sau khi sửa>
+```
+
+**Xác nhận**: Bạn đồng ý tạo/nâng cấp rule theo đề xuất trên không?
+```
+
+### Step 5 — Author Rule from Template & Verify
+1. Follow `assets/rule-template.js` strictly:
+   - Standalone ESM: 1 file per rule, zero internal file imports.
+   - Export both `export const <camelName>Rule = ...` and `export default <camelName>Rule;`.
+2. Write files based on repository context:
+   - **CLI Source Repo**: Create/update `assets/devenv/linter/rules/<group>/<slug>.js`, register in `manifest.json`, `index.js`, `presets/index.js`, document in `assets/devenv/linter/README.md`, and add unit tests in `test/core/linter/rules/`.
+   - **Target Project Repo**: Create/update `eslint-rules/custom/<slug>.js` (or approved target) and register it in `eslint-rules/custom/index.mjs`.
+3. Verify with `npx vitest run test/core/linter/` (in CLI repo) or `npx eslint` on a targeted sample (in target project) and report results in Vietnamese.
+
+## Guardrails
+- Support ESLint v9+ Flat Config Standalone ESM only; never write CommonJS `module.exports` or shared helper imports inside rule files.
+- Never skip Conflict Check or Upgrade Evaluation.
+- Never write or modify rule files before explicit user approval.
+- **Mandatory Vietnamese Output**: Write analysis, descriptions, and reports in Vietnamese; keep code, paths, and commands in English.
```

### 8. `[NEW]` `assets/agents/skills/only-one-eslint-rule/assets/rule-template.js`

- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: 3
- **Context**: Cung cấp template chuẩn Standalone ESM cho skill `only-one-eslint-rule`.
- **Target Symbols / AST Seams**: `templateRule`, `default`.
- **Invariants**: Có đủ `export const` và `export default`, `meta.type`, `meta.docs`, `meta.schema`, `meta.messages`, không import file nội bộ.
- **Depends On**: `assets/agents/skills/index.ts`.

> **Action**: Tạo file template `rule-template.js` theo chuẩn Standalone ESM của `assets/devenv/linter/rules/`.

```diff
--- /dev/null
+++ b/assets/agents/skills/only-one-eslint-rule/assets/rule-template.js
@@ -0,0 +1,27 @@
+export const sampleCustomRule = {
+    meta: {
+        type: 'problem',
+        docs: {
+            description: 'Describe what this rule enforces in one concise sentence.',
+        },
+        fixable: undefined,
+        schema: [],
+        messages: {
+            violation: 'Describe why this pattern is disallowed and how to fix it.',
+        },
+    },
+    create(context) {
+        return {
+            // Replace with target AST selector (e.g. CallExpression, ImportDeclaration)
+            CallExpression(node) {
+                const isViolated = false;
+
+                if (isViolated) {
+                    context.report({ node, messageId: 'violation' });
+                }
+            },
+        };
+    },
+};
+
+export default sampleCustomRule;
```

### 9. `[MODIFY]` `assets/agents/skills/only-one-eslint-setup/SKILL.md`

- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: 3
- **Context**: Nâng cấp `only-one-eslint-setup` lên 6 nhóm CLI chuẩn + tầng `custom/`, đồng thời bổ sung quy trình phân loại và chuẩn hóa rule sẵn có của dự án.
- **Target Symbols / AST Seams**: `Step 1`, `Step 2`, `Step 3`, `Guardrails`.
- **Invariants**: Giữ nguyên Proposal-First Approval Gate, báo cáo Tiếng Việt gom nhóm, mỗi rule 1 dòng, không bao giờ xóa hoặc ghi đè `custom/`.
- **Depends On**: `src/core/linter/sync.ts`.

> **Action**: Cập nhật `only-one-eslint-setup/SKILL.md` với 6 nhóm CLI, kiểm kê `untrackedLocalRules`, phân loại về `custom/` và chuẩn hóa ESM.

```diff
--- a/assets/agents/skills/only-one-eslint-setup/SKILL.md
+++ b/assets/agents/skills/only-one-eslint-setup/SKILL.md
@@ -1,13 +1,13 @@
 ---
 name: only-one-eslint-setup
-description: Agent-First ESLint v9 setup skill syncing standalone stack-grouped rules (global, nextjs, nestjs) with a mandatory proposal approval gate.
+description: Agent-First ESLint v9 setup skill syncing 6 stack-grouped CLI rules and normalizing project rules into custom/ with a proposal approval gate.
 ---
 
 # Only-One ESLint Setup (Deterministic Linter Governance Skill)
 
 ## Overview
 
-This skill detects the target repository's tech stack and syncs standalone ESLint v9 Flat Config rule groups (`global`, `nextjs`, `nestjs`, `design-system`, `i18n`) with a mandatory proposal approval gate.
+This skill detects the target repository's tech stack, syncs 6 CLI rule groups (`global`, `nextjs`, `nestjs`, `tests`, `design-system`, `i18n`), and classifies/normalizes existing project rules into `eslint-rules/custom/` with a mandatory proposal approval gate.
 
 ## Mandatory Output Skill
 Before the first user-visible response, read and activate `i-have-adhd`. Keep it active throughout this workflow.
@@ -22,10 +22,17 @@ NEVER copy ESLint rules or edit `eslint.config.*` before presenting a `[ADD]`/`[
    ```bash
    only-one setup --linter --dry-run --json
    ```
-2. Read `detectedStacks`, `hasEslint`, `eslintVersion`, `eslintWarning`, `hasTypeScriptParser`, `parserWarning`, `eslintConfigFile`, and `items`.
+2. Read `detectedStacks`, `hasEslint`, `eslintVersion`, `eslintWarning`, `hasTypeScriptParser`, `parserWarning`, `eslintConfigFile`, `items`, `untrackedLocalRules`, and `hasCustomConfig`.
+3. **Audit & Classify Existing Local Rules** (when `untrackedLocalRules` is non-empty):
+   - Inspect each file in `untrackedLocalRules` and classify into 1 of 3 actions:
+     - `🔄 Thay bằng rule CLI chuẩn`: Rule duplicates a standard CLI rule in `items`.
+     - `📦 Chuyển về custom/ & chuẩn hóa ESM`: Project-specific business rule; move to `eslint-rules/custom/`, convert to Standalone ESM (`export const <camel>Rule` + `export default`), and register in `eslint-rules/custom/index.mjs`.
+     - `🌱 Đề xuất gom về kho CLI`: Reusable rule not yet in CLI; keep in `custom/` now and suggest harvesting via `/only-one-evolve`.
 
 ### Step 2 — Present Proposal Report Table & Wait for Approval
 Present the Vietnamese grouped proposal report below. Put every ESLint rule on 1 dòng riêng (never comma-join). Hide empty groups (`0` mục).
@@ -47,6 +54,12 @@ Present the Vietnamese grouped proposal report below. Put every ESLint rule on 1
 | :--- | :--- | :--- | :--- |
 | `<group>/<rule>` | `<group>` | `<warn\|error>` | `<Mô tả ngắn Tiếng Việt>` |
 
+#### 📦 Chuẩn hóa & Phân loại Rule địa phương hiện có (`M` mục — ẩn nếu `0`)
+| File hiện tại | Hướng xử lý | Đích đến | Lý do |
+| :--- | :--- | :--- | :--- |
+| `<relativePath>` | `<🔄 Thay bằng CLI \| 📦 Về custom/ & ESM \| 🌱 Đề xuất gom CLI>` | `<cli-rule \| eslint-rules/custom/...>` | `<Lý do ngắn Tiếng Việt>` |
+
 <details>
 <summary>⚪ Giữ nguyên (W rule — bấm để xem)</summary>
 
@@ -64,11 +77,14 @@ Present the Vietnamese grouped proposal report below. Put every ESLint rule on 1
    ```bash
    only-one setup --linter <stacks> --severity <warn|error> [--prune] --yes --json
    ```
-2. If the project's `eslint.config.*` does not yet spread `./eslint-rules/only-one.config.mjs`, show a 1-line import/spread diff and apply only after confirmation.
-3. Verify with `npx eslint` on a targeted sample và xuất báo cáo kết quả bằng Tiếng Việt (số rule đã xóa/sửa/thêm, mỗi mục 1 dòng riêng).
+2. Execute approved local rule migrations:
+   - Move approved business rules into `eslint-rules/custom/`, normalize to Standalone ESM (zero internal file imports), and register in `eslint-rules/custom/index.mjs`.
+   - Remove legacy duplicate local rule files only when explicitly approved as replaced by CLI rules.
+3. If `eslint.config.*` does not yet spread `./eslint-rules/only-one.config.mjs` and `./eslint-rules/custom/index.mjs`, show a minimal import/spread diff and apply after confirmation.
+4. Verify with `npx eslint` on a targeted sample và xuất báo cáo kết quả bằng Tiếng Việt (số rule CLI đã xóa/sửa/thêm và số rule địa phương đã chuẩn hóa, mỗi mục 1 dòng riêng).
 
 ## Guardrails
 - Support ESLint v9+ Flat Config only; never generate legacy `.eslintrc.*` files.
-- Never overwrite existing `eslint.config.*` destructively.
+- Never overwrite existing `eslint.config.*` or `eslint-rules/custom/index.mjs` destructively, and never prune `eslint-rules/custom/`.
 - Always track installed rules in `only-one/installed.json`.
 - **Mandatory Vietnamese Output**: Write ESLint rule proposals and chat reports in Vietnamese; keep symbols, paths, and commands in English.
```

### 10. `[MODIFY]` `assets/agents/skills/only-one-clean/assets/eslint-rule-proposal-template.md`

- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: 3
- **Context**: Cập nhật template đề xuất rule trong `only-one-clean` bổ sung nhóm `tests` và `custom`.
- **Target Symbols / AST Seams**: `Target Stack Group`.
- **Invariants**: Giữ nguyên format Markdown ngắn gọn hiện có.
- **Depends On**: None.

> **Action**: Thêm `tests` và `custom` vào dòng `Target Stack Group` của template đề xuất rule.

```diff
--- a/assets/agents/skills/only-one-clean/assets/eslint-rule-proposal-template.md
+++ b/assets/agents/skills/only-one-clean/assets/eslint-rule-proposal-template.md
@@ -1,7 +1,7 @@
 ## Đề xuất ESLint Rule mới (Chờ xác nhận)
 
 - **Rule ID**: `<stack>/<kebab-case-rule>` (VD: `nestjs/no-db-in-controller`)
-- **Target Stack Group**: `global` | `nextjs` | `nestjs` | `design-system` | `i18n`
+- **Target Stack Group**: `global` | `nextjs` | `nestjs` | `tests` | `design-system` | `i18n` | `custom`
 - **Default Severity**: `warn` | `error`
 - **Target Files Glob**: `["**/*.ts"]`
 - **Chức năng (Description)**: <Mô tả ngắn gọn 1 câu rule chặn lỗi gì>
```

### 11. `[MODIFY]` `assets/agents/skills/only-one-evolve/SKILL.md`

- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: 3
- **Context**: Đồng bộ danh sách `--stack` (thêm `tests`) và làm rõ ranh giới giữ rule nghiệp vụ riêng tại `custom/` thay vì harvest bừa bãi.
- **Target Symbols / AST Seams**: `Available Scripts`, `Step 2 — 3-Tier Inverse Pyramid Gate`.
- **Invariants**: Giữ nguyên quy tắc STE-100 và Inverse Pyramid Gate.
- **Depends On**: `assets/agents/skills/only-one-evolve/scripts/scaffold-linter-rule.ts`.

> **Action**: Cập nhật `--stack` trong `only-one-evolve/SKILL.md` bổ sung `tests` và ghi chú giữ rule đặc thù dự án tại `custom/`.

```diff
--- a/assets/agents/skills/only-one-evolve/SKILL.md
+++ b/assets/agents/skills/only-one-evolve/SKILL.md
@@ -32,7 +32,7 @@ This skill bundles deterministic helper scripts to avoid manual token-heavy file
   ```
 - **`scripts/scaffold-linter-rule.ts`**: Sinh hoặc thu thập (harvest) ESLint v9 AST rule từ dự án về kho nguồn `assets/devenv/linter/rules/<stack>/` và đăng ký vào `manifest.json`.
   ```bash
-  npx tsx assets/agents/skills/only-one-evolve/scripts/scaffold-linter-rule.ts <rule-slug> "<description>" <ASTNode> --stack <global|nextjs|nestjs> [--from <project-rule.js>] --register
+  npx tsx assets/agents/skills/only-one-evolve/scripts/scaffold-linter-rule.ts <rule-slug> "<description>" <ASTNode> --stack <global|nextjs|nestjs|tests|design-system|i18n> [--from <project-rule.js>] --register
   ```
 
 ## Role
@@ -90,7 +90,7 @@ Before the first user-visible response, read and activate `i-have-adhd`; keep it
 1. For each target skill group in the JSON output:
    - Deduplicate identical failure patterns reported across multiple tasks.
    - **3-Tier Inverse Pyramid Gate & Upstream Rule Harvesting**:
-     - **Tier 1 (AST/Syntax/Import/Type)**: Route to `scripts/scaffold-linter-rule.ts --stack <global|nextjs|nestjs> --register`. If a project already authored a local rule in `<project>/eslint-rules/<stack>/*.js`, propose harvesting it back into `assets/devenv/linter/rules/<stack>/` via `--from <path> --register` so the central rule library evolves across projects. Do NOT add prose to `SKILL.md`.
+     - **Tier 1 (AST/Syntax/Import/Type)**: Route reusable rules to `scripts/scaffold-linter-rule.ts --stack <global|nextjs|nestjs|tests|design-system|i18n> --register` (or harvest via `--from <path> --register`). Keep project-specific business rules in `<project>/eslint-rules/custom/`. Do NOT add prose to `SKILL.md`.
      - **Tier 2 (Deterministic Workflow Check)**: Patch the skill's `scripts/*.ts` validator instead of adding prose reminders.
      - **Tier 3 (Pure Business/Process Judgment)**: Draft <= 20-word STE-100 bullet in `SKILL.md`.
    - Classify failure modes (Refer to `references/failure-taxonomy.md`):
```

### 12. `[MODIFY]` `assets/agents/skills/only-one-nestjs-development/SKILL.md`

- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: 3
- **Context**: Đồng bộ danh sách rule `[ENFORCED BY ESLINT]` với cấu trúc 38 rule mới (`nestjs`, `global`, `tests`).
- **Target Symbols / AST Seams**: `Deterministic ESLint Enforcement`.
- **Invariants**: Không sửa nội dung các phần kiến trúc NestJS bên dưới.
- **Depends On**: None.

> **Action**: Cập nhật dòng `[ENFORCED BY ESLINT]` khớp đúng tên rule chuẩn trong `manifest.json`.

```diff
--- a/assets/agents/skills/only-one-nestjs-development/SKILL.md
+++ b/assets/agents/skills/only-one-nestjs-development/SKILL.md
@@ -9,8 +9,8 @@
 
 This skill enforces enterprise architectural standards, patterns, and reuse-first principles across NestJS backend services.
 
-## Deterministic ESLint Enforcement (`nestjs` & `global` groups)
-- `[ENFORCED BY ESLINT]`: `no-db-in-controller`, `no-http-in-service`, `no-types-in-service`, `no-db-coupling-in-dto`, `no-hardcoded-exception-string`, `no-entity-in-shared`, `no-direct-return-await`. Run `/only-one-eslint-setup` to enable them; keep Markdown focused on domain logic and architecture trade-offs.
+## Deterministic ESLint Enforcement (`nestjs`, `global`, `tests` groups)
+- `[ENFORCED BY ESLINT]`: `nestjs/*` (`no-db-in-controller`, `no-http-in-service`, `no-types-in-service`, `no-db-coupling-in-dto`, `no-hardcoded-exception-string`, `no-entity-in-shared`, `class-member-ordering`, `controller-response`, `controller-structure`, `dto-layout`), `global/async-safety`, `tests/*`. Run `/only-one-eslint-setup` to enable them and `/only-one-eslint-rule` for custom rules.
 
 ## 0. Mandatory Reuse-First Invariant (Anti-Reinvention Rules)
```

### 13. `[MODIFY]` `assets/agents/skills/only-one-nextjs-development/SKILL.md`

- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: 3
- **Context**: Đồng bộ danh sách rule `[ENFORCED BY ESLINT]` thay thế tên rule cũ (`react-hooks-order`, `props-must-be-type-alias`, `no-direct-return-await`) bằng tên chuẩn mới.
- **Target Symbols / AST Seams**: `Deterministic ESLint Enforcement`.
- **Invariants**: Không sửa nội dung các phần kiến trúc Next.js bên dưới.
- **Depends On**: None.

> **Action**: Cập nhật dòng `[ENFORCED BY ESLINT]` khớp đúng tên rule chuẩn trong `manifest.json`.

```diff
--- a/assets/agents/skills/only-one-nextjs-development/SKILL.md
+++ b/assets/agents/skills/only-one-nextjs-development/SKILL.md
@@ -9,8 +9,8 @@
 
 This skill provides comprehensive frontend engineering guidelines, React patterns, and reuse-first principles for Next.js applications.
 
-## Deterministic ESLint Enforcement (`nextjs` & `global` groups)
-- `[ENFORCED BY ESLINT]`: `page-file-isolation`, `react-hooks-order`, `props-must-be-type-alias`, `no-raw-fetch-in-ui`, `no-nested-inline-object-type`, `no-domain-types-in-tsx`, `no-server-import-in-client`, `no-direct-return-await`. Run `/only-one-eslint-setup` to enable them; keep Markdown focused on UX/state trade-offs.
+## Deterministic ESLint Enforcement (`nextjs`, `global`, `tests` groups)
+- `[ENFORCED BY ESLINT]`: `nextjs/*` (`page-file-isolation`, `declaration-order`, `type-conventions`, `no-raw-fetch-in-ui`, `no-server-import-in-client`, `app-colocation`, `app-parts`, `barrel-imports`, `jsx-spacing`, `no-manual-memo`, `no-wrapper-page`, `types-per-entity`), `global/*` (`async-safety`, `no-inline-object-type`, `no-type-alias`), `tests/*`. Run `/only-one-eslint-setup` to enable them and `/only-one-eslint-rule` for custom rules.
 
 ## 0. Mandatory Reuse-First Invariant (Anti-Reinvention Rules)
```
