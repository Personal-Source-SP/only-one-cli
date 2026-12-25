---
status: done
slug: merge-setup-skills
created_at: 2026-12-25T22:30:00+07:00
started_at: ~
completed_at: 2026-12-25
pr_url: ~
branch: ~
apply_mode: current-branch
depends_on: []
---

# Plan: Gộp các skill setup thành /only-one-setup

> **Phụ thuộc (`depends_on`)**: Không
>
> **Chế độ Apply (`apply_mode`)**: `current-branch` *(Gợi ý mặc định)*
> - [x] `current-branch` — Apply trực tiếp trên nhánh hiện tại (dùng Baseline Snapshot)
> - [ ] `worktree-auto-merge` — Worktree riêng + tự động merge và dọn khi 100% test PASS
> - [ ] `worktree-no-merge` — Worktree riêng + giữ nguyên nhánh để review / mở PR
> - [ ] `new-branch` — Tạo nhánh `task/merge-setup-skills` ngay tại chỗ (không nhân đôi worktree)

## Section 1. Directory Structure Changes

```text
only-one-cli/
├── assets/
│   ├── agents/
│   │   ├── combos/
│   │   │   └── [MODIFY] index.ts
│   │   ├── herdr/
│   │   │   └── [MODIFY] README.md
│   │   └── skills/
│   │       ├── only-one-doctor/
│   │       │   └── [MODIFY] SKILL.md
│   │       ├── only-one-evolve/
│   │       │   └── [MODIFY] SKILL.md
│   │       ├── only-one-nestjs-development/
│   │       │   └── [MODIFY] SKILL.md
│   │       ├── only-one-nextjs-development/
│   │       │   └── [MODIFY] SKILL.md
│   │       ├── only-one-setup/
│   │       │   ├── references/
│   │       │   │   ├── [RENAME] agent-setup.md  # từ only-one-agent-setup/SKILL.md
│   │       │   │   ├── [RENAME] eslint-setup.md  # từ only-one-eslint-setup/SKILL.md
│   │       │   │   ├── [RENAME] herdr-setup.md  # từ only-one-herdr-setup/SKILL.md
│   │       │   │   └── [RENAME] ide-setup.md  # từ only-one-ide-setup/SKILL.md
│   │       │   └── [NEW] SKILL.md
│   │       ├── [MODIFY] README.md
│   │       └── [MODIFY] index.ts
│   └── devenv/
│       ├── editor/
│       │   └── [MODIFY] README.md
│       ├── linter/
│       │   └── [MODIFY] README.md
│       └── shell/
│           └── [MODIFY] README.md
├── only-one/
│   ├── archives/
│   │   ├── [MODIFY] cli-tooling-and-developer-ecosystem.md
│   │   ├── [MODIFY] herdr-workspace-layout.md
│   │   └── [MODIFY] workflow-and-sdlc-systems.md
│   └── rules/
│       └── [MODIFY] core.md
├── src/
│   ├── cli/
│   │   └── [MODIFY] index.ts
│   └── commands/
│       ├── extensions-vs/
│       │   └── [MODIFY] command.ts
│       ├── setting-vs/
│       │   └── [MODIFY] command.ts
│       └── setup/
│           └── [MODIFY] command.ts
├── test/
│   ├── combo/
│   │   └── [MODIFY] smartOverwriteSync.test.ts
│   ├── core/
│   │   ├── assets/
│   │   │   └── [MODIFY] sync.test.ts
│   │   ├── skill/
│   │   │   └── [MODIFY] rewrite-paths.test.ts
│   │   └── [MODIFY] combo.test.ts
│   ├── packages/
│   │   └── [MODIFY] doubtDrivenDevelopmentPackage.test.ts
│   └── skills/
│       ├── [MODIFY] eslint-rule-skill.test.ts
│       └── [MODIFY] lint-skill-contracts.test.ts
├── [MODIFY] CHANGELOG.md
└── [MODIFY] README.md
```

### Patterns to Mirror (Chuẩn tham chiếu từ Codebase)
| Hạng mục | Nguồn mẫu (`path:line`) | Quy ước cần bám theo |
| :--- | :--- | :--- |
| Router + `references/` | `assets/agents/skills/only-one-nestjs-development/SKILL.md:53` | Bảng liên kết tới tài liệu, chỉ nạp tài liệu cần dùng |
| Luật đầu ra | `assets/agents/skills/only-one-eslint-setup/SKILL.md:12` | Kích hoạt `i-have-adhd` trước câu trả lời đầu tiên |
| Manifest | `assets/agents/skills/index.ts:398` | `sourceType: 'local'` và semver `X.Y.Z` |
| Test đồng bộ | `test/core/assets/sync.test.ts:13` | Thư mục tạm và dọn trong `finally` |

### Quyết định Ponytail
- [x] **Tái dùng**: `installSkills` đã sao chép đệ quy, nên `references/` được cài mà không cần code mới.
- [x] **Tái dùng**: `pruneAssetUpdates` đã gỡ skill không còn trong danh mục.
- **Decision**: Đổi tên 4 `SKILL.md` thành tài liệu luồng và thêm 1 router. Không thêm script hoặc logic CLI.
- **Rejected alternative**: Gộp một file khoảng 400 dòng; alias cho lệnh cũ; sửa `--update` (ngoài phạm vi concept).

## Section 2. Story Board (User Journey & Feature Scenarios)

### Story 1: Chọn loại setup từ một lệnh [NEW]
- **User Story**: Là người dùng CLI, tôi muốn một lệnh setup duy nhất để không phải nhớ 4 tên.
- **Before**: Người dùng phải chọn đúng 1 trong 4 lệnh.
- **After**: `/only-one-setup` hỏi loại setup, mặc định Agents, rồi chạy 1 luồng.
- **Key Scenarios**:
  - *Scenario 1 (Happy Path)*: Given lệnh không kèm nội dung, When người dùng nhận mặc định, Then skill chỉ nạp luồng Agents.
    - *Serving Files*:
      - `[TEST]` `test/skills/lint-skill-contracts.test.ts`
      - `[NEW]` `assets/agents/skills/only-one-setup/SKILL.md`
  - *Scenario 2 (Gọi thẳng)*: Given `/only-one-setup eslint`, When skill chạy, Then skill bỏ qua menu.
    - *Serving Files*:
      - `[RENAME]` `assets/agents/skills/only-one-setup/references/eslint-setup.md`
  - *Scenario 3 (Edge Case)*: Given nội dung mơ hồ hoặc nhiều loại, When skill chạy, Then skill hỏi lại và không ghi gì.
    - *Serving Files*:
      - `[NEW]` `assets/agents/skills/only-one-setup/SKILL.md`

```mermaid
flowchart LR
    userCmd["/only-one-setup"] --> router["Router SKILL.md"]
    router -->|"Mặc định"| agentsRef["agent-setup.md"]
    router -->|"ide"| ideRef["ide-setup.md"]
    router -->|"eslint"| eslintRef["eslint-setup.md"]
    router -->|"herdr"| herdrRef["herdr-setup.md"]
    agentsRef --> gate["Đề xuất và chờ duyệt"]
    ideRef --> gate
    eslintRef --> gate
    herdrRef --> gate
```

### Story 2: Chuyển từ 4 skill cũ [MODIFY]
- **User Story**: Là người dùng cũ, tôi muốn nâng cấp mà không mất skill setup.
- **Before**: Máy có 4 skill setup cũ.
- **After**: Máy chỉ có `/only-one-setup` cùng 4 tài liệu luồng.
- **Key Scenarios**:
  - *Scenario 1 (Happy Path)*: Given 4 skill cũ, When cài combo rồi prune, Then skill mới còn và 4 skill cũ bị gỡ.
    - *Serving Files*:
      - `[TEST]` `test/core/assets/sync.test.ts`
      - `[MODIFY]` `assets/agents/combos/index.ts`
  - *Scenario 2 (Sai thứ tự)*: Given người dùng prune trước, When cài lại combo, Then skill mới xuất hiện.
    - *Serving Files*:
      - `[MODIFY]` `CHANGELOG.md`

```mermaid
sequenceDiagram
    participant U as User
    participant C as CLI
    participant F as SkillsFolder
    U->>C: setup --combo only-one-setup --global
    C->>F: Cài only-one-setup và references
    U->>C: setup --update --prune --global
    C->>F: Gỡ 4 skill cũ
```

## Section 3. Test Cases & Verification Matrix

### 3.1. Test Case Specification Matrix
| Test ID | Concept Ref | Story / Module | Tên Test Case (`it / test`) | Điều kiện / Dữ liệu đầu vào | Kết quả kỳ vọng (Assertions) | Loại test | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :---: |
| `TC-01` | `AC-1`, `AC-4`, `AC-5` | Story 1 (Happy) | `it('only-one-setup là skill setup duy nhất, mặc định Agents và trỏ tới đủ 4 luồng')` | Thư mục skill nguồn | 1 thư mục setup, `agents` mặc định, 4 liên kết tồn tại | Unit | `[x]` |
| `TC-02` | `AC-6`, `AC-7` | Story 1 (Contract) | `it('khóa mẫu báo cáo Tiếng Việt ... trên 4 luồng của only-one-setup')` | 4 tài liệu luồng | Đủ nhóm báo cáo, bước chờ duyệt, 0 vi phạm ngoài frontmatter | Unit | `[x]` |
| `TC-03` | `AC-6`, `AC-7` | Story 1 (Herdr) | `it('luồng herdr chỉ ghi vào Herdr sau bước duyệt và luôn ghi đè khi cài')` | `herdr-setup.md` | Không có `--yes` trước bước duyệt | Unit | `[x]` |
| `TC-04` | `AC-6` | Story 1 (ESLint) | `it('enforces deep src filtering ... in the eslint setup flow')` | `eslint-setup.md` | Còn đủ 3 thư mục và mức `error` | Unit | `[x]` |
| `TC-05` | Rủi ro 4 | Story 2 (Boundary) | `it('keeps setup references free of script paths that the installer does not rewrite')` | 4 tài liệu luồng | Nội dung không đổi sau khi đổi đường dẫn | Unit | `[x]` |
| `TC-06` | Rủi ro 1 | Story 2 (Happy) | `it('replaces the 4 legacy setup skills when only-one-setup is installed before prune')` | 4 skill cũ trong thư mục tạm | 4 skill cũ bị gỡ, skill mới và `references/` còn | Integration | `[x]` |
| `TC-07` | `AC-8` | Story 2 (Combo) | `it('only-one-setup resolves all SDLC skills ...')` | Manifest combo | Có `only-one-setup`, không có 4 skill cũ | Unit | `[x]` |
| `TC-08` | `AC-9` | Combo version | `it('should declare core rules ... bump version to 0.0.33')` | Manifest combo | Phiên bản là `0.0.33` | Unit | `[x]` |

### 3.2. Runtime Sanity & Trial Execution Steps
#### Trial 1: [CLI] Không còn tham chiếu tên cũ
- **Lệnh chạy thử**: `git grep -nE 'only-one-(agent|eslint|herdr|ide)-setup' -- . ':!CHANGELOG.md' ':!test' ':!only-one/tasks'`
- **Kết quả kỳ vọng**: Không có kết quả, exit code `1`.

#### Trial 2: [CLI] Cài skill mới vào HOME tạm
- **Lệnh chạy thử**: `T=$(mktemp -d) && HOME=$T ./node_modules/.bin/tsx src/index.ts setup --skill only-one-setup --tool claude --global --yes && find $T/.claude/skills/only-one-setup -type f`
- **Kết quả kỳ vọng**: Liệt kê `SKILL.md` và 4 file trong `references/`. Thư mục home thật không đổi.

#### Trial 3: [CLI] Menu và gọi thẳng trong chat (người dùng chạy)
- **Lệnh chạy thử**: `/only-one-setup`, sau đó `/only-one-setup eslint`
- **Kết quả kỳ vọng**: Lệnh đầu hiện menu với Agents đứng đầu. Lệnh sau vào thẳng luồng ESLint và dừng ở bước đề xuất.

### Automated Test Execution Commands
- `npx vitest run test/skills test/core/combo.test.ts test/core/skill test/core/assets test/core/skill-registry.test.ts test/combo/smartOverwriteSync.test.ts test/packages`
- `npx vitest run`
- `npx tsc -p tsconfig.json --noEmit`
- `npx eslint src/cli/index.ts src/commands/setup/command.ts src/commands/setting-vs/command.ts src/commands/extensions-vs/command.ts`
- `npx prettier --check src/cli/index.ts src/commands/setup/command.ts src/commands/setting-vs/command.ts src/commands/extensions-vs/command.ts test/skills/lint-skill-contracts.test.ts test/skills/eslint-rule-skill.test.ts test/core/skill/rewrite-paths.test.ts test/core/assets/sync.test.ts test/core/combo.test.ts test/combo/smartOverwriteSync.test.ts test/packages/doubtDrivenDevelopmentPackage.test.ts`
- `npx tsx assets/agents/skills/only-one-clean/scripts/auto-archive.ts --lint`

## Section 4. File Changes

> Diff hiển thị không kèm ký tự CR. Khi sửa file CRLF, giữ nguyên kiểu xuống dòng của file.

### 1. `[MODIFY]` `test/skills/lint-skill-contracts.test.ts`

- **Status**: `[ ]`
- **Task Type**: `code`
- **Wave**: `1 (Track QA)`
- **Context**: Test đang đọc 4 file `SKILL.md` riêng.
- **Target Symbols / AST Seams**: `describe('only-one-evolve Canonical Skill Contract Linter')`
- **Invariants**: Giữ mọi kiểm tra cũ của 4 luồng; chỉ bỏ yêu cầu frontmatter.
- **Depends On**: None.

> **Action**: Trỏ test sang tài liệu luồng và khóa hợp đồng của router.

**Test Matrix**
- [ ] Happy Path: Router có đúng 4 liên kết, `agents` mặc định.
- [ ] Boundary / Edge Cases: Tài liệu luồng không có frontmatter vẫn đạt các luật còn lại.
- [ ] Failure / Error Handling: Test fail nếu còn thư mục skill setup cũ hoặc thiếu bước duyệt.

````diff
diff --git a/test/skills/lint-skill-contracts.test.ts b/test/skills/lint-skill-contracts.test.ts
index fc4a545..b2f65fa 100644
--- a/test/skills/lint-skill-contracts.test.ts
+++ b/test/skills/lint-skill-contracts.test.ts
@@ -46,22 +46,40 @@ Read only-one/rules.md and run npx tsx assets/skills/only-one-demo/scripts/run.t
         expect(missingViRule).toEqual([]);
     });
 
-    it('khóa mẫu báo cáo Tiếng Việt gom nhóm Xóa/Sửa/Thêm (1 dòng/mục) trên 4 skill setup', () => {
+    it('khóa mẫu báo cáo Tiếng Việt gom nhóm Xóa/Sửa/Thêm (1 dòng/mục) trên 4 luồng của only-one-setup', () => {
         const skillsRoot = path.resolve(process.cwd(), 'assets/agents/skills');
 
-        for (const name of ['only-one-agent-setup', 'only-one-ide-setup', 'only-one-eslint-setup', 'only-one-herdr-setup']) {
-            const content = readFileSync(path.join(skillsRoot, name, 'SKILL.md'), 'utf8');
+        for (const flow of ['agent', 'ide', 'eslint', 'herdr']) {
+            const content = readFileSync(path.join(skillsRoot, 'only-one-setup/references', `${flow}-setup.md`), 'utf8');
             expect(content).toContain('🔴 Sắp Xóa');
             expect(content).toContain('🟡 Sắp Sửa / Cập nhật');
             expect(content).toContain('🟢 Sắp Thêm mới');
             expect(content).toContain('<details>');
             expect(content).toMatch(/1 dòng riêng/i);
-            expect(lintSkill(content).valid).toBe(true);
+            expect(content).toMatch(/(STOP|Stop) and wait for explicit/);
+            // Reference files carry no frontmatter; every other skill check still applies.
+            expect(lintSkill(content).violations.filter((v) => v.type !== 'frontmatter')).toEqual([]);
         }
     });
 
-    it('only-one-herdr-setup chỉ ghi vào Herdr sau bước duyệt và luôn ghi đè khi cài', () => {
-        const skillPath = path.resolve(process.cwd(), 'assets/agents/skills/only-one-herdr-setup/SKILL.md');
+    it('only-one-setup là skill setup duy nhất, mặc định Agents và trỏ tới đủ 4 luồng', () => {
+        const skillsRoot = path.resolve(process.cwd(), 'assets/agents/skills');
+        const setupDirs = readdirSync(skillsRoot).filter((name) => /^only-one-(.+-)?setup$/.test(name));
+        expect(setupDirs).toEqual(['only-one-setup']);
+
+        const content = readFileSync(path.join(skillsRoot, 'only-one-setup/SKILL.md'), 'utf8');
+        expect(content).toContain('| 1 | `agents` (default) |');
+        expect(content).toContain('1. Agents (mặc định)');
+        expect(content).toContain('Never guess the target of an ambiguous request.');
+        expect(content).toContain('Never change files or settings before the user approves the Proposal Report.');
+
+        const links = [...content.matchAll(/\]\((references\/[^)]+)\)/g)].map(([, target]) => target);
+        expect(links).toEqual(['agent', 'ide', 'eslint', 'herdr'].map((flow) => `references/${flow}-setup.md`));
+        expect(links.filter((target) => !existsSync(path.join(skillsRoot, 'only-one-setup', target)))).toEqual([]);
+    });
+
+    it('luồng herdr chỉ ghi vào Herdr sau bước duyệt và luôn ghi đè khi cài', () => {
+        const skillPath = path.resolve(process.cwd(), 'assets/agents/skills/only-one-setup/references/herdr-setup.md');
         const content = readFileSync(skillPath, 'utf8');
         const approval = content.indexOf('STOP and wait for explicit user approval');
         const switchAway = content.indexOf('layout.switch \'{"name":"main"}\'');
````

### 2. `[MODIFY]` `test/skills/eslint-rule-skill.test.ts`

- **Status**: `[ ]`
- **Task Type**: `code`
- **Wave**: `1 (Track QA)`
- **Context**: Hai test đọc nội dung của `only-one-eslint-setup`.
- **Target Symbols / AST Seams**: `describe('ESLint Skills & Rule Authoring Contract')`
- **Invariants**: Giữ nguyên các assertion về nội dung luồng ESLint.
- **Depends On**: None.

> **Action**: Đổi đường dẫn và bỏ assertion phiên bản của skill đã xóa.

**Test Matrix**
- [ ] Happy Path: Luồng ESLint còn đủ `presets/`, `rules/`, `custom/`.
- [ ] Boundary / Edge Cases: `untrackedLocalRules` và nhóm `tests` vẫn có mặt.
- [ ] Failure / Error Handling: Không xuất hiện lại mức `warn`.

````diff
diff --git a/test/skills/eslint-rule-skill.test.ts b/test/skills/eslint-rule-skill.test.ts
index eb0bef4..70d32d8 100644
--- a/test/skills/eslint-rule-skill.test.ts
+++ b/test/skills/eslint-rule-skill.test.ts
@@ -37,8 +37,8 @@ describe('ESLint Skills & Rule Authoring Contract', () => {
         expect(template).toContain('export default ');
     });
 
-    it('aligns only-one-eslint-setup, proposal template, and scaffold-linter-rule with 6 CLI groups and custom', async () => {
-        const setupDoc = await fs.readFile(path.resolve('assets/agents/skills/only-one-eslint-setup/SKILL.md'), 'utf-8');
+    it('aligns the eslint setup flow, proposal template, and scaffold-linter-rule with 6 CLI groups and custom', async () => {
+        const setupDoc = await fs.readFile(path.resolve('assets/agents/skills/only-one-setup/references/eslint-setup.md'), 'utf-8');
         expect(setupDoc).toContain('tests');
         expect(setupDoc).toContain('custom');
         expect(setupDoc).toContain('untrackedLocalRules');
@@ -63,8 +63,8 @@ describe('ESLint Skills & Rule Authoring Contract', () => {
         await expect(fs.access(outPath)).resolves.toBeUndefined();
     });
 
-    it('enforces deep src filtering, 3-folder layout, import-only config, and 100% error audit in only-one-eslint-setup', async () => {
-        const setupDoc = await fs.readFile(path.resolve('assets/agents/skills/only-one-eslint-setup/SKILL.md'), 'utf-8');
+    it('enforces deep src filtering, 3-folder layout, import-only config, and 100% error audit in the eslint setup flow', async () => {
+        const setupDoc = await fs.readFile(path.resolve('assets/agents/skills/only-one-setup/references/eslint-setup.md'), 'utf-8');
         expect(setupDoc).toContain('eslint-rules/presets/');
         expect(setupDoc).toContain('eslint-rules/rules/');
         expect(setupDoc).toContain('eslint-rules/custom/');
@@ -73,9 +73,6 @@ describe('ESLint Skills & Rule Authoring Contract', () => {
         expect(setupDoc).toContain('src/');
         expect(setupDoc).not.toContain('<warn|error>');
         expect(setupDoc).not.toContain('--severity <warn|error>');
-
-        const setupSkill = SKILLS.find((s) => s.name === 'only-one-eslint-setup');
-        expect(setupSkill?.version).not.toBe('0.0.2');
     });
 
     it('enforces Config-First Gate, SSOT merge, zero warn, and separated presets vs rules in only-one-eslint-rule', async () => {
````

### 3. `[MODIFY]` `test/core/skill/rewrite-paths.test.ts`

- **Status**: `[ ]`
- **Task Type**: `code`
- **Wave**: `1 (Track QA)`
- **Context**: Trình cài đặt chỉ đổi đường dẫn script trong `SKILL.md`.
- **Target Symbols / AST Seams**: `describe('rewrite-paths')`
- **Invariants**: Không đổi hàm `rewriteSkillScriptPaths`.
- **Depends On**: None.

> **Action**: Chặn đường dẫn script nguồn trong 4 tài liệu luồng.

**Test Matrix**
- [ ] Happy Path: Luồng Agents giữ phần so sánh nguồn sau khi cài.
- [ ] Boundary / Edge Cases: Thư mục `references/` có đúng 4 tài liệu.
- [ ] Failure / Error Handling: Test fail nếu tài liệu chứa đường dẫn script cần đổi.

````diff
diff --git a/test/core/skill/rewrite-paths.test.ts b/test/core/skill/rewrite-paths.test.ts
index d6da5c0..b983ced 100644
--- a/test/core/skill/rewrite-paths.test.ts
+++ b/test/core/skill/rewrite-paths.test.ts
@@ -1,4 +1,4 @@
-import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
+import { mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
 import { homedir, tmpdir } from 'node:os';
 import { join } from 'node:path';
 
@@ -44,14 +44,25 @@ describe('rewrite-paths', () => {
         expect(rewriteSkillScriptPaths(input, '~/.claude/skills')).toBe(input);
     });
 
-    it('TC-02: keeps the source comparison of only-one-agent-setup after install', async () => {
-        const content = await readFile('assets/agents/skills/only-one-agent-setup/SKILL.md', 'utf-8');
+    it('TC-02: keeps the source comparison of the agents setup flow after install', async () => {
+        const content = await readFile('assets/agents/skills/only-one-setup/references/agent-setup.md', 'utf-8');
 
         const result = rewriteSkillScriptPaths(content, '~/.claude/skills');
         expect(result).toContain('every file under `assets/agents/skills/`');
         expect(result).not.toContain('npx tsx assets/agents/skills/');
     });
 
+    it('keeps setup references free of script paths that the installer does not rewrite', async () => {
+        const dir = 'assets/agents/skills/only-one-setup/references';
+        const files = await readdir(dir);
+        expect(files.sort()).toEqual(['agent-setup.md', 'eslint-setup.md', 'herdr-setup.md', 'ide-setup.md']);
+
+        for (const file of files) {
+            const content = await readFile(join(dir, file), 'utf-8');
+            expect(rewriteSkillScriptPaths(content, '~/.claude/skills')).toBe(content);
+        }
+    });
+
     it('updates installed SKILL.md on disk and skips when unchanged', async () => {
         const dir = await mkdtemp(join(tmpdir(), 'only-one-rewrite-'));
         tempDirs.push(dir);
````

### 4. `[MODIFY]` `test/core/assets/sync.test.ts`

- **Status**: `[ ]`
- **Task Type**: `code`
- **Wave**: `1 (Track QA)`
- **Context**: Chưa có test cho thứ tự cài skill mới rồi prune.
- **Target Symbols / AST Seams**: `describe('Asset Synchronization & Reconciliation')`
- **Invariants**: Chỉ ghi trong thư mục tạm; giữ kiểu xuống dòng CRLF.
- **Depends On**: None.

> **Action**: Thêm test chuyển đổi từ 4 skill cũ sang skill mới.

**Test Matrix**
- [ ] Happy Path: Sau prune chỉ còn `only-one-setup`.
- [ ] Boundary / Edge Cases: Tài liệu trong `references/` được cài đầy đủ.
- [ ] Failure / Error Handling: `pruneAssetUpdates` trả về `failed` rỗng.

````diff
diff --git a/test/core/assets/sync.test.ts b/test/core/assets/sync.test.ts
index 1047075..fe8e97d 100644
--- a/test/core/assets/sync.test.ts
+++ b/test/core/assets/sync.test.ts
@@ -6,8 +6,10 @@ import { join } from 'node:path';
 import { SKILLS } from '@assets/skills/index.js';
 import { describe, expect, it } from 'vitest';
 
+import type { ProgramDeps } from '@/cli/deps.js';
 import { recordInstalledAssetsBatch } from '@/core/assets/lockfile.js';
 import { applyAssetUpdates, inspectAssetUpdates, pruneAssetUpdates } from '@/core/assets/sync.js';
+import { installSkills } from '@/core/skill/index.js';
 
 describe('Asset Synchronization & Reconciliation', () => {
     it('identifies up-to-date and outdated assets in target project', async () => {
@@ -165,4 +167,42 @@ describe('Asset Synchronization & Reconciliation', () => {
             await rm(fakeHome, { force: true, recursive: true });
         }
     });
+
+    it('replaces the 4 legacy setup skills when only-one-setup is installed before prune', async () => {
+        const cwd = await mkdtemp(join(tmpdir(), 'sync-test-setup-migration-'));
+        const legacyIds = ['only-one-agent-setup', 'only-one-ide-setup', 'only-one-eslint-setup', 'only-one-herdr-setup'];
+        const skillsRoot = join(cwd, '.claude/skills');
+
+        try {
+            for (const id of legacyIds) {
+                await mkdir(join(skillsRoot, id), { recursive: true });
+                await writeFile(join(skillsRoot, id, 'SKILL.md'), `# ${id}`);
+            }
+
+            await recordInstalledAssetsBatch(
+                cwd,
+                legacyIds.map((id) => ({ id, type: 'skills' as const, version: '0.0.1' })),
+            );
+
+            await installSkills({
+                projectDir: cwd,
+                skillNames: ['only-one-setup'],
+                deps: { cwd, stdout: () => {} } as unknown as ProgramDeps,
+                selectedTools: [{ value: 'claude', name: 'Claude Code', skillsDir: '.claude' }],
+            });
+
+            const inspect = await inspectAssetUpdates(cwd);
+            expect(inspect.removed.map(({ id }) => id).sort()).toEqual([...legacyIds].sort());
+
+            const result = await pruneAssetUpdates(cwd, inspect.removed);
+            expect(result.failed).toEqual([]);
+            expect(legacyIds.filter((id) => existsSync(join(skillsRoot, id)))).toEqual([]);
+
+            for (const file of ['SKILL.md', 'references/agent-setup.md', 'references/ide-setup.md']) {
+                expect(existsSync(join(skillsRoot, 'only-one-setup', file))).toBe(true);
+            }
+        } finally {
+            await rm(cwd, { force: true, recursive: true });
+        }
+    });
 });
````

### 5. `[MODIFY]` `test/core/combo.test.ts`

- **Status**: `[ ]`
- **Task Type**: `code`
- **Wave**: `1 (Track QA)`
- **Context**: Test đang yêu cầu 3 skill setup cũ trong combo.
- **Target Symbols / AST Seams**: `describe('prebuilt combo completeness')`
- **Invariants**: Giữ kiểm tra MCP và các skill SDLC khác.
- **Depends On**: None.

> **Action**: Yêu cầu skill mới và cấm 4 skill cũ trong combo.

**Test Matrix**
- [ ] Happy Path: Combo có `only-one-setup`.
- [ ] Boundary / Edge Cases: Kế hoạch phụ thuộc vẫn hợp lệ.
- [ ] Failure / Error Handling: Test fail nếu combo còn skill cũ.

````diff
diff --git a/test/core/combo.test.ts b/test/core/combo.test.ts
index 2e1fa91..74af003 100644
--- a/test/core/combo.test.ts
+++ b/test/core/combo.test.ts
@@ -174,14 +174,16 @@ describe('prebuilt combo completeness', () => {
                 'only-one-pr-git',
                 'only-one-idea',
                 'only-one-plan',
-                'only-one-agent-setup',
-                'only-one-ide-setup',
-                'only-one-herdr-setup',
+                'only-one-setup',
                 'only-one-note',
                 'only-one-doctor',
                 'search-first',
             ]),
         );
+
+        for (const legacy of ['only-one-agent-setup', 'only-one-ide-setup', 'only-one-eslint-setup', 'only-one-herdr-setup']) {
+            expect(plan.skills).not.toContain(legacy);
+        }
     });
 
     it('contains no removed generic IDs', () => {
````

### 6. `[MODIFY]` `test/combo/smartOverwriteSync.test.ts`

- **Status**: `[ ]`
- **Task Type**: `code`
- **Wave**: `1 (Track QA)`
- **Context**: Test chờ `0.0.26`, nhưng manifest hiện là `0.0.32`; lệch này có từ trước.
- **Target Symbols / AST Seams**: `it('should declare core rules in only-one-setup combo manifest ...')`
- **Invariants**: Không đổi assertion về rule.
- **Depends On**: None.

> **Action**: Cập nhật phiên bản combo chờ thành `0.0.33`.

**Test Matrix**
- [ ] Happy Path: Combo có phiên bản `0.0.33`.
- [ ] Boundary / Edge Cases: Danh sách rule không đổi.
- [ ] Failure / Error Handling: Test fail khi phiên bản lệch.

````diff
diff --git a/test/combo/smartOverwriteSync.test.ts b/test/combo/smartOverwriteSync.test.ts
index ec59009..33f0e5e 100644
--- a/test/combo/smartOverwriteSync.test.ts
+++ b/test/combo/smartOverwriteSync.test.ts
@@ -123,11 +123,11 @@ describe('Combo Smart Overwrite & Force Sync Engine', () => {
         });
     });
 
-    it('should declare core rules in only-one-setup combo manifest and bump version to 0.0.26', () => {
+    it('should declare core rules in only-one-setup combo manifest and bump version to 0.0.33', () => {
         const combo = COMBOS.find((c) => c.id === 'only-one-setup');
 
         expect(combo).toBeDefined();
-        expect(combo?.version).toBe('0.0.26');
+        expect(combo?.version).toBe('0.0.33');
         expect(combo?.rules).toBeDefined();
         expect(combo?.rules).toContain('context-and-tools');
         expect(combo?.rules).toContain('execution-terminal');
````

### 7. `[MODIFY]` `test/packages/doubtDrivenDevelopmentPackage.test.ts`

- **Status**: `[ ]`
- **Task Type**: `code`
- **Wave**: `1 (Track QA)`
- **Context**: Test chờ `0.0.26`, nhưng manifest hiện là `0.0.32`; lệch này có từ trước.
- **Target Symbols / AST Seams**: `it('should include doubt-driven-development in only-one-setup combo packages')`
- **Invariants**: Không đổi assertion về package.
- **Depends On**: None.

> **Action**: Cập nhật phiên bản combo chờ thành `0.0.33`.

**Test Matrix**
- [ ] Happy Path: Combo có phiên bản `0.0.33`.
- [ ] Boundary / Edge Cases: Package `doubt-driven-development` còn trong combo.
- [ ] Failure / Error Handling: Test fail khi phiên bản lệch.

````diff
diff --git a/test/packages/doubtDrivenDevelopmentPackage.test.ts b/test/packages/doubtDrivenDevelopmentPackage.test.ts
index 98f88d4..ecce85c 100644
--- a/test/packages/doubtDrivenDevelopmentPackage.test.ts
+++ b/test/packages/doubtDrivenDevelopmentPackage.test.ts
@@ -24,7 +24,7 @@ describe('Doubt-Driven Development External Package Contract', () => {
         const combo = COMBOS.find((c) => c.id === 'only-one-setup');
 
         expect(combo).toBeDefined();
-        expect(combo?.version).toBe('0.0.26');
+        expect(combo?.version).toBe('0.0.33');
         expect(combo?.packages).toContain('doubt-driven-development');
     });
 
````

### 8. `[RENAME]` `assets/agents/skills/only-one-setup/references/agent-setup.md`

- **Status**: `[ ]`
- **Task Type**: `non-code`
- **Wave**: `2 (Track Dev)`
- **Context**: Nguồn: `assets/agents/skills/only-one-agent-setup/SKILL.md`.
- **Target Symbols / AST Seams**: Frontmatter; các dòng chuyển hướng sang skill khác.
- **Invariants**: Giữ nguyên quy trình, mẫu đề xuất và guardrail của luồng Agents.
- **Depends On**: ### 1.

> **Action**: Chạy `git mv` từ file nguồn, rồi áp dụng diff. `git mv` giúp `check-scope-alignment.ts` nhận ra đổi tên.

````diff
diff --git a/assets/agents/skills/only-one-agent-setup/SKILL.md b/assets/agents/skills/only-one-setup/references/agent-setup.md
similarity index 94%
rename from assets/agents/skills/only-one-agent-setup/SKILL.md
rename to assets/agents/skills/only-one-setup/references/agent-setup.md
index 5f629dd..5465ce3 100644
--- a/assets/agents/skills/only-one-agent-setup/SKILL.md
+++ b/assets/agents/skills/only-one-setup/references/agent-setup.md
@@ -1,8 +1,3 @@
----
-name: only-one-agent-setup
-description: Agent-First setup skill for managing AI agent assets (skills, rules, hooks, MCPs, subagents, combos, packages) with a mandatory proposal approval gate.
----
-
 # Only-One Agent Setup (Agent Workspace Manager)
 
 ## Overview
@@ -10,7 +5,7 @@ Manages AI agent workspace and global assets (`skills`, `rules`, `hooks`, `mcps`
 
 ## Scope Boundary
 - **In-Scope**: Skills, Rules, Hooks, MCP servers, Sub-agents, Combos, and Packages (`only-one setup`).
-- **Out-of-Scope**: VS Code / Cursor / Antigravity `settings.json`, editor extensions, or Git/shell profiles → redirect the user to **`/only-one-ide-setup`**.
+- **Out-of-Scope**: VS Code / Cursor / Antigravity `settings.json`, editor extensions, or Git/shell profiles → suggest **`/only-one-setup ide`**.
 
 ## Core Rule — Proposal-First Approval Gate (MANDATORY)
 - **NEVER** mutate workspace or global IDE agent files before presenting a Proposal Report and receiving explicit user approval.
@@ -83,6 +78,6 @@ STOP and wait for explicit user approval before running any command.
 
 ## Guardrails
 - Never pass `--yes` before explicit user approval of the dry-run proposal.
-- Keep IDE settings, extensions, and shell profiles out of scope and redirect those requests to `/only-one-ide-setup`.
+- Keep IDE settings, extensions, and shell profiles out of scope and suggest `/only-one-setup ide`.
 - Never bypass `only-one setup --dry-run --json` or mutate lockfiles manually.
 - **Mandatory Vietnamese Output**: Write chat proposals and reports in Vietnamese; keep symbols, paths, and commands in English.
````

### 9. `[RENAME]` `assets/agents/skills/only-one-setup/references/ide-setup.md`

- **Status**: `[ ]`
- **Task Type**: `non-code`
- **Wave**: `2 (Track Dev)`
- **Context**: Nguồn: `assets/agents/skills/only-one-ide-setup/SKILL.md`.
- **Target Symbols / AST Seams**: Frontmatter; các dòng chuyển hướng sang skill khác.
- **Invariants**: Giữ nguyên quy trình, mẫu đề xuất và guardrail của luồng IDE.
- **Depends On**: ### 1.

> **Action**: Chạy `git mv` từ file nguồn, rồi áp dụng diff. `git mv` giúp `check-scope-alignment.ts` nhận ra đổi tên.

````diff
diff --git a/assets/agents/skills/only-one-ide-setup/SKILL.md b/assets/agents/skills/only-one-setup/references/ide-setup.md
similarity index 90%
rename from assets/agents/skills/only-one-ide-setup/SKILL.md
rename to assets/agents/skills/only-one-setup/references/ide-setup.md
index 5721179..b69ccda 100644
--- a/assets/agents/skills/only-one-ide-setup/SKILL.md
+++ b/assets/agents/skills/only-one-setup/references/ide-setup.md
@@ -1,8 +1,3 @@
----
-name: only-one-ide-setup
-description: Agent-First DevEnv setup skill for syncing VS Code, Cursor, and Antigravity editor settings, extensions, and Git/shell profiles with a mandatory proposal approval gate.
----
-
 # Only-One IDE Setup (Editor & DevEnv Manager)
 
 ## Overview
@@ -10,7 +5,7 @@ Inspects and syncs editor `settings.json`, IDE extensions, and Git/shell profile
 
 ## Scope Boundary
 - **In-Scope**: Editor `settings.json` (`only-one setting-vs`), IDE extensions (`only-one extensions-vs`), and Git Bash / `.bashrc` / `.zshrc` profiles (`only-one git`).
-- **Out-of-Scope**: AI Agent skills, rules, hooks, MCPs, subagents, or combos → redirect the user to **`/only-one-agent-setup`**.
+- **Out-of-Scope**: AI Agent skills, rules, hooks, MCPs, subagents, or combos → suggest **`/only-one-setup agents`**.
 
 ## Core Rule — Proposal-First Approval Gate (MANDATORY)
 - **NEVER** modify user editor `settings.json`, install extensions, or overwrite `.bashrc`/`.zshrc` without presenting a Proposal Report and receiving explicit user approval.
@@ -66,6 +61,6 @@ STOP and wait for explicit user approval before running any command.
 ## Guardrails
 - Never mutate `settings.json`, install/prune extensions, or overwrite shell profiles before explicit user approval.
 - Never pass `--prune` to `extensions-vs` without explicit user opt-in (risk of removing user-installed personal extensions).
-- Keep AI agent assets (skills, rules, hooks, MCPs, subagents, combos) out of scope and redirect those requests to `/only-one-agent-setup`.
+- Keep AI agent assets (skills, rules, hooks, MCPs, subagents, combos) out of scope and suggest `/only-one-setup agents`.
 - Never execute unapproved commands or silently swallow CLI errors.
 - **Mandatory Vietnamese Output**: Write IDE sync proposals and chat reports in Vietnamese; keep symbols, paths, and commands in English.
````

### 10. `[RENAME]` `assets/agents/skills/only-one-setup/references/eslint-setup.md`

- **Status**: `[ ]`
- **Task Type**: `non-code`
- **Wave**: `2 (Track Dev)`
- **Context**: Nguồn: `assets/agents/skills/only-one-eslint-setup/SKILL.md`.
- **Target Symbols / AST Seams**: Frontmatter; các dòng chuyển hướng sang skill khác.
- **Invariants**: Giữ nguyên quy trình, mẫu đề xuất và guardrail của luồng ESLint.
- **Depends On**: ### 1.

> **Action**: Chạy `git mv` từ file nguồn, rồi áp dụng diff. `git mv` giúp `check-scope-alignment.ts` nhận ra đổi tên.

````diff
diff --git a/assets/agents/skills/only-one-eslint-setup/SKILL.md b/assets/agents/skills/only-one-setup/references/eslint-setup.md
similarity index 95%
rename from assets/agents/skills/only-one-eslint-setup/SKILL.md
rename to assets/agents/skills/only-one-setup/references/eslint-setup.md
index 8010cdb..de7ede5 100644
--- a/assets/agents/skills/only-one-eslint-setup/SKILL.md
+++ b/assets/agents/skills/only-one-setup/references/eslint-setup.md
@@ -1,17 +1,9 @@
----
-name: only-one-eslint-setup
-description: Agent-First ESLint v9 setup skill profiling stack, package.json, and src/ structure to sync minimal presets/ + rules/ + protected custom/ with import-only eslint.config.mjs.
----
-
 # Only-One ESLint Setup (Deterministic Linter Governance Skill)
 
 ## Overview
 
 This skill profiles the target repository (`package.json`, `src/` structure, existing `eslint.config.*`), selects only the necessary `presets/` and `rules/` for that codebase at strict `error` severity, protects `eslint-rules/custom/`, and wires an import-only `eslint.config.mjs` after explicit user approval.
 
-## Mandatory Output Skill
-Before the first user-visible response, read and activate `i-have-adhd`. Keep it active throughout this workflow.
-
 ## Core Invariant: Proposal-First Approval Gate
 NEVER copy ESLint rules or edit `eslint.config.*` before presenting a `[ADD]`/`[UPDATE]`/`[DELETE]` proposal and receiving explicit user approval.
 
````

### 11. `[RENAME]` `assets/agents/skills/only-one-setup/references/herdr-setup.md`

- **Status**: `[ ]`
- **Task Type**: `non-code`
- **Wave**: `2 (Track Dev)`
- **Context**: Nguồn: `assets/agents/skills/only-one-herdr-setup/SKILL.md`.
- **Target Symbols / AST Seams**: Frontmatter; các dòng chuyển hướng sang skill khác.
- **Invariants**: Giữ nguyên quy trình, mẫu đề xuất và guardrail của luồng Herdr.
- **Depends On**: ### 1.

> **Action**: Chạy `git mv` từ file nguồn, rồi áp dụng diff. `git mv` giúp `check-scope-alignment.ts` nhận ra đổi tên.

````diff
diff --git a/assets/agents/skills/only-one-herdr-setup/SKILL.md b/assets/agents/skills/only-one-setup/references/herdr-setup.md
similarity index 91%
rename from assets/agents/skills/only-one-herdr-setup/SKILL.md
rename to assets/agents/skills/only-one-setup/references/herdr-setup.md
index 7469f79..b722971 100644
--- a/assets/agents/skills/only-one-herdr-setup/SKILL.md
+++ b/assets/agents/skills/only-one-setup/references/herdr-setup.md
@@ -1,8 +1,3 @@
----
-name: only-one-herdr-setup
-description: Agent-First setup skill for installing, updating, or removing the only-one workspace layout in Herdr Desktop, then opening and checking it, with a mandatory proposal approval gate.
----
-
 # Only-One Herdr Setup (Herdr Desktop Workspace Manager)
 
 ## Overview
@@ -11,10 +6,7 @@ Installs, updates, or removes the `only-one` layout and its mods in Herdr Deskto
 ## Scope Boundary
 - **In-Scope**: The items that `only-one setup --herdr` manages: the `only-one` layout, the `only-one-workspace` mod, and the `better-changes` mod.
 - **Out-of-Scope**: Installing Herdr Desktop, customizing the layout, and the user's own layouts, mods, or `keys.json`.
-- AI agent assets → redirect the user to **`/only-one-agent-setup`**. Editor settings → redirect the user to **`/only-one-ide-setup`**.
-
-## Mandatory Output Skill
-Before the first user-visible response, read and activate `i-have-adhd`. Keep it active throughout this workflow.
+- AI agent assets → suggest **`/only-one-setup agents`**. Editor settings → suggest **`/only-one-setup ide`**.
 
 ## Core Rules
 - **Proposal-First Approval Gate**: Never write to Herdr before the user approves the Proposal Report. Ask once, then run to the end.
````

### 12. `[NEW]` `assets/agents/skills/only-one-setup/SKILL.md`

- **Status**: `[ ]`
- **Task Type**: `non-code`
- **Wave**: `2 (Track Dev)`
- **Context**: Chưa có điểm vào chung cho 4 loại setup.
- **Target Symbols / AST Seams**: `## Setup Targets`; `### Step 1`; `### Step 2`; `## Guardrails`.
- **Invariants**: Menu không thay cho bước duyệt đề xuất; chỉ nạp 1 tài liệu.
- **Depends On**: ### 1, ### 8, ### 9, ### 10, ### 11.

> **Action**: Tạo router với menu, bảng định tuyến và luật duyệt chung.

````diff
diff --git a/assets/agents/skills/only-one-setup/SKILL.md b/assets/agents/skills/only-one-setup/SKILL.md
new file mode 100644
index 0000000..3c2f6bf
--- /dev/null
+++ b/assets/agents/skills/only-one-setup/SKILL.md
@@ -0,0 +1,52 @@
+---
+name: only-one-setup
+description: Single Agent-First setup skill for AI agent assets (default), IDE settings, ESLint v9, and Herdr Desktop. Asks what to set up, loads one flow, and requires approval of a proposal before any change.
+---
+
+# Only-One Setup (Unified Setup Router)
+
+## Overview
+Selects one setup flow, loads only its reference document, and runs it behind a Proposal-First Approval Gate.
+
+## Input
+```text
+/only-one-setup [agents | ide | eslint | herdr] [request]
+```
+
+## Mandatory Output Skill
+Before the first user-visible response, read and activate `i-have-adhd`. Keep it active throughout this workflow.
+
+## Setup Targets
+
+| # | Target | Covers | Reference |
+| :-: | :--- | :--- | :--- |
+| 1 | `agents` (default) | Skills, rules, hooks, MCP servers, subagents, combos, packages | [agent-setup.md](references/agent-setup.md) |
+| 2 | `ide` | Editor `settings.json`, extensions, Git/shell profiles | [ide-setup.md](references/ide-setup.md) |
+| 3 | `eslint` | ESLint v9 presets, rules, and flat config | [eslint-setup.md](references/eslint-setup.md) |
+| 4 | `herdr` | The `only-one` layout in Herdr Desktop | [herdr-setup.md](references/herdr-setup.md) |
+
+## Step-by-Step Protocol
+
+### Step 1 — Resolve One Target
+1. If the request clearly names one target, skip the menu and go to Step 2.
+2. Otherwise, show this menu and wait for the answer. Use the IDE choice dialog when available, with `Agents` first.
+   ```text
+   Bạn muốn setup gì?
+   1. Agents (mặc định): skills, rules, hooks, MCP, subagents
+   2. IDE: settings, extensions, Git/shell
+   3. ESLint: presets và rules ESLint v9
+   4. Herdr: layout only-one trong Herdr Desktop
+   ```
+3. If the user accepts the default, select `agents`.
+4. If the answer is invalid or names several targets, ask the user to choose one.
+
+### Step 2 — Load One Flow
+1. Read only the reference document of the selected target.
+2. Follow every step and guardrail in that document, in order.
+
+## Guardrails
+- **Proposal-First Approval Gate**: Never change files or settings before the user approves the Proposal Report.
+- The menu answer selects a flow. It never approves changes.
+- Never guess the target of an ambiguous request.
+- Run one target per call. For another target, suggest `/only-one-setup <target>`.
+- **Mandatory Vietnamese Output**: Write menus, proposals, and reports in Vietnamese; keep symbols, paths, and commands in English.
````

### 13. `[MODIFY]` `assets/agents/skills/index.ts`

- **Status**: `[ ]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Context**: Danh mục đang khai báo 4 skill setup.
- **Target Symbols / AST Seams**: `SKILLS`.
- **Invariants**: Tên skill khớp thư mục; tăng phiên bản 3 skill được sửa nội dung.
- **Depends On**: ### 5, ### 12.

> **Action**: Thay 4 mục cũ bằng `only-one-setup` phiên bản `0.0.1`.

````diff
diff --git a/assets/agents/skills/index.ts b/assets/agents/skills/index.ts
index 9e8b8a4..5bc6c50 100644
--- a/assets/agents/skills/index.ts
+++ b/assets/agents/skills/index.ts
@@ -286,13 +286,13 @@ export const SKILLS: SkillManifest[] = [
     },
     {
         name: 'only-one-nestjs-development',
-        version: '0.0.6',
+        version: '0.0.7',
         description: 'Use for NestJS development with selectively loaded architecture references.',
         sourceType: 'local',
     },
     {
         name: 'only-one-nextjs-development',
-        version: '0.0.6',
+        version: '0.0.7',
         description: 'Use for Next.js and React development with selectively loaded references.',
         sourceType: 'local',
     },
@@ -395,45 +395,21 @@ export const SKILLS: SkillManifest[] = [
         requiredSkills: ['i-have-adhd', 'karpathy-ste100-discipline'],
     },
     {
-        name: 'only-one-agent-setup',
-        version: '0.0.4',
-        description:
-            'Agent-First setup skill for managing AI agent assets (skills, rules, hooks, MCPs, subagents, combos) with a mandatory proposal approval gate.',
-        sourceType: 'local',
-        requiredSkills: ['i-have-adhd'],
-    },
-    {
-        name: 'only-one-ide-setup',
-        version: '0.0.2',
-        description:
-            'Agent-First DevEnv setup skill for syncing editor settings, extensions, and Git/shell profiles with a mandatory proposal approval gate.',
-        sourceType: 'local',
-        requiredSkills: ['i-have-adhd'],
-    },
-    {
-        name: 'only-one-herdr-setup',
+        name: 'only-one-setup',
         version: '0.0.1',
         description:
-            'Agent-First setup skill for installing, updating, or removing the only-one workspace layout in Herdr Desktop with a mandatory proposal approval gate.',
+            'Single Agent-First setup skill for AI agent assets (default), IDE settings, ESLint v9, and Herdr Desktop with a mandatory proposal approval gate.',
         sourceType: 'local',
         requiredSkills: ['i-have-adhd'],
     },
     {
         name: 'only-one-doctor',
-        version: '0.0.2',
+        version: '0.0.3',
         description:
             'Agent-First health and security auditor checking skills drift, hooks, MCP servers, subagents, archive lint, and redacted secret leaks.',
         sourceType: 'local',
         requiredSkills: ['i-have-adhd'],
     },
-    {
-        name: 'only-one-eslint-setup',
-        version: '0.0.5',
-        description:
-            'Agent-First ESLint v9 setup skill profiling stack, package.json, and src/ structure to sync minimal presets/ + rules/ + protected custom/ with import-only eslint.config.mjs.',
-        sourceType: 'local',
-        requiredSkills: ['i-have-adhd'],
-    },
     {
         name: 'only-one-eslint-rule',
         version: '0.0.4',
````

### 14. `[MODIFY]` `assets/agents/combos/index.ts`

- **Status**: `[ ]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Context**: Combo `only-one-setup` liệt kê 4 skill cũ.
- **Target Symbols / AST Seams**: `COMBOS` (`only-one-setup`).
- **Invariants**: Không đổi ID combo, rule, hook, MCP hoặc subagent.
- **Depends On**: ### 5, ### 6, ### 7, ### 13.

> **Action**: Thay 4 skill bằng 1 skill và tăng phiên bản lên `0.0.33`.

````diff
diff --git a/assets/agents/combos/index.ts b/assets/agents/combos/index.ts
index 2a438c9..b31000b 100644
--- a/assets/agents/combos/index.ts
+++ b/assets/agents/combos/index.ts
@@ -26,7 +26,7 @@ export const COMBOS: ComboManifest[] = [
     },
     {
         id: 'only-one-setup',
-        version: '0.0.32',
+        version: '0.0.33',
         name: 'Only One Universal Setup',
         description:
             'Stack-agnostic end-to-end SDLC and MCP toolkit: Ideation, dual-layer planning, quality gates, security, testing, review, and PR automation',
@@ -89,10 +89,7 @@ export const COMBOS: ComboManifest[] = [
             'only-one-note',
             'only-one-pr-git',
             'only-one-publish',
-            'only-one-agent-setup',
-            'only-one-ide-setup',
-            'only-one-herdr-setup',
-            'only-one-eslint-setup',
+            'only-one-setup',
             'only-one-eslint-rule',
             'only-one-doctor',
         ],
````

### 15. `[MODIFY]` `src/cli/index.ts`

- **Status**: `[ ]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Context**: Trợ giúp CLI gợi ý 2 lệnh setup cũ.
- **Target Symbols / AST Seams**: `addHelpText`.
- **Invariants**: Chỉ đổi chuỗi trợ giúp. File dùng CRLF; giữ nguyên.
- **Depends On**: ### 12.

> **Action**: Đổi gợi ý sang `/only-one-setup`.

````diff
diff --git a/src/cli/index.ts b/src/cli/index.ts
index 11f5990..6ad357d 100644
--- a/src/cli/index.ts
+++ b/src/cli/index.ts
@@ -64,7 +64,7 @@ export function createProgram(deps: ProgramDeps) {
                 `  ${COLORS.cli.command('$ only-one extensions-vs --editors cursor')}          # Sync IDE extensions\n` +
                 `  ${COLORS.cli.command('$ only-one git --snippets nvm,git-alias')}            # Sync shell profiles (.bashrc/.zshrc)\n\n` +
                 `${COLORS.cli.header('Notes:')}\n` +
-                `  - After bootstrap, manage daily workflows directly in chat via /only-one-agent-setup, /only-one-ide-setup, and /only-one-doctor.\n` +
+                `  - After bootstrap, manage daily workflows directly in chat via /only-one-setup and /only-one-doctor.\n` +
                 `  - Run ${COLORS.cli.command('only-one <command> --help')} for detailed options on each command.`,
         );
 
````

### 16. `[MODIFY]` `src/commands/setup/command.ts`

- **Status**: `[ ]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Context**: Trợ giúp gợi ý `/only-one-agent-setup`.
- **Target Symbols / AST Seams**: `createSetupCommand`.
- **Invariants**: Không đổi option hoặc hành vi lệnh.
- **Depends On**: ### 12.

> **Action**: Đổi gợi ý sang `/only-one-setup`.

````diff
diff --git a/src/commands/setup/command.ts b/src/commands/setup/command.ts
index 74de94b..0cf0537 100644
--- a/src/commands/setup/command.ts
+++ b/src/commands/setup/command.ts
@@ -98,7 +98,7 @@ export function createSetupCommand(deps: ProgramDeps): Command {
                 `  ${COLORS.cli.command('$ only-one setup --update --prune --global')}\n\n` +
                 `${COLORS.cli.header('Notes:')}\n` +
                 `  - ${COLORS.dim('Use --dry-run --json to preview exact changes before applying with --yes --json.')}\n` +
-                `  - ${COLORS.dim('For chat-driven management with approval gates, invoke /only-one-agent-setup.')}`,
+                `  - ${COLORS.dim('For chat-driven management with approval gates, invoke /only-one-setup.')}`,
         )
         .action(async (pathArg: string | undefined, options: SetupCommandOptions) => {
             if (options.herdr) {
````

### 17. `[MODIFY]` `src/commands/setting-vs/command.ts`

- **Status**: `[ ]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Context**: Trợ giúp gợi ý `/only-one-ide-setup`.
- **Target Symbols / AST Seams**: `addHelpText`.
- **Invariants**: Chỉ đổi chuỗi trợ giúp. File dùng CRLF; giữ nguyên.
- **Depends On**: ### 12.

> **Action**: Đổi gợi ý sang `/only-one-setup ide`.

````diff
diff --git a/src/commands/setting-vs/command.ts b/src/commands/setting-vs/command.ts
index a09ba2f..f96a65d 100644
--- a/src/commands/setting-vs/command.ts
+++ b/src/commands/setting-vs/command.ts
@@ -31,7 +31,7 @@ export function createSettingVsCommand(deps: ProgramDeps): Command {
                 `${COLORS.cli.header('Notes:')}\n` +
                 `  - ${COLORS.dim('If no --editors option is provided, an interactive prompt will allow you to select which editors to sync (if supported by terminal).')}\n` +
                 `  - ${COLORS.dim('Modifies the global user settings.json of the selected editor applications on your OS.')}\n` +
-                `  - ${COLORS.dim('For chat-driven IDE setup with approval gates, invoke /only-one-ide-setup.')}`,
+                `  - ${COLORS.dim('For chat-driven IDE setup with approval gates, invoke /only-one-setup ide.')}`,
         );
     cmd.action(async (settingsArg?: string | SettingVsCommandOptions, rawOptions?: SettingVsCommandOptions) => {
         const options: SettingVsCommandOptions = typeof settingsArg === 'object' && settingsArg !== null ? settingsArg : (rawOptions ?? {});
````

### 18. `[MODIFY]` `src/commands/extensions-vs/command.ts`

- **Status**: `[ ]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Context**: Trợ giúp gợi ý `/only-one-ide-setup`.
- **Target Symbols / AST Seams**: `addHelpText`.
- **Invariants**: Chỉ đổi chuỗi trợ giúp. File dùng CRLF; giữ nguyên.
- **Depends On**: ### 12.

> **Action**: Đổi gợi ý sang `/only-one-setup ide`.

````diff
diff --git a/src/commands/extensions-vs/command.ts b/src/commands/extensions-vs/command.ts
index 2cad6e5..34cbd4f 100644
--- a/src/commands/extensions-vs/command.ts
+++ b/src/commands/extensions-vs/command.ts
@@ -31,7 +31,7 @@ export function createExtensionsVsCommand(deps: ProgramDeps): Command {
                 `${COLORS.cli.header('Notes:')}\n` +
                 `  - ${COLORS.dim('If no --editors option is provided, an interactive prompt will allow you to select which editors to sync (if supported by terminal).')}\n` +
                 `  - ${COLORS.dim('Requires the corresponding editor CLI tool (e.g. `code` or `cursor`) to be installed and available in the system PATH.')}\n` +
-                `  - ${COLORS.dim('For chat-driven IDE setup with approval gates, invoke /only-one-ide-setup.')}`,
+                `  - ${COLORS.dim('For chat-driven IDE setup with approval gates, invoke /only-one-setup ide.')}`,
         );
     cmd.action(async (extensionsArg?: string | ExtensionsVsCommandOptions, rawOptions?: ExtensionsVsCommandOptions) => {
         const options: ExtensionsVsCommandOptions =
````

### 19. `[MODIFY]` `assets/agents/skills/README.md`

- **Status**: `[ ]`
- **Task Type**: `non-code`
- **Wave**: `3 (Track Dev)`
- **Context**: Bảng skill liệt kê 4 skill setup.
- **Target Symbols / AST Seams**: Dòng nhắc tên lệnh cũ.
- **Invariants**: Chỉ đổi phần nhắc tới lệnh setup.
- **Depends On**: ### 12.

> **Action**: Đổi tham chiếu sang `/only-one-setup`.

````diff
diff --git a/assets/agents/skills/README.md b/assets/agents/skills/README.md
index 92b03e4..6dd8cc9 100644
--- a/assets/agents/skills/README.md
+++ b/assets/agents/skills/README.md
@@ -53,10 +53,7 @@ assets/agents/skills/
 
 | Skill | Vai trò |
 | :--- | :--- |
-| [`only-one-agent-setup`](only-one-agent-setup/SKILL.md) | Cài và đồng bộ skill, rule, hook, MCP, subagent |
-| [`only-one-ide-setup`](only-one-ide-setup/SKILL.md) | Đồng bộ cấu hình editor, extension và shell |
-| [`only-one-herdr-setup`](only-one-herdr-setup/SKILL.md) | Cài layout `only-one` cho Herdr Desktop |
-| [`only-one-eslint-setup`](only-one-eslint-setup/SKILL.md) | Cài bộ ESLint theo stack của dự án |
+| [`only-one-setup`](only-one-setup/SKILL.md) | Chọn và cài một loại: Agents (mặc định), IDE, ESLint hoặc Herdr |
 | [`only-one-eslint-rule`](only-one-eslint-rule/SKILL.md) | Viết mới hoặc nâng cấp ESLint rule |
 | [`only-one-doctor`](only-one-doctor/SKILL.md) | Kiểm tra sức khỏe và bảo mật của môi trường agent |
 
@@ -138,7 +135,7 @@ only-one setup --skill only-one-note --tool claude --global --yes
 ```
 
 - Skill đã cài sẽ được giữ nguyên. Thêm `--force` để ghi đè bằng bản mới.
-- Muốn agent đề xuất và chờ duyệt trước khi cài, dùng `/only-one-agent-setup`.
+- Muốn agent đề xuất và chờ duyệt trước khi cài, dùng skill `/only-one-setup`.
 
 ---
 
````

### 20. `[MODIFY]` `assets/agents/skills/only-one-nestjs-development/SKILL.md`

- **Status**: `[ ]`
- **Task Type**: `non-code`
- **Wave**: `3 (Track Dev)`
- **Context**: Skill NestJS trỏ tới lệnh ESLint cũ.
- **Target Symbols / AST Seams**: Dòng nhắc tên lệnh cũ.
- **Invariants**: Chỉ đổi phần nhắc tới lệnh setup.
- **Depends On**: ### 12.

> **Action**: Đổi tham chiếu sang `/only-one-setup`.

````diff
diff --git a/assets/agents/skills/only-one-nestjs-development/SKILL.md b/assets/agents/skills/only-one-nestjs-development/SKILL.md
index ab8df88..483a2b6 100644
--- a/assets/agents/skills/only-one-nestjs-development/SKILL.md
+++ b/assets/agents/skills/only-one-nestjs-development/SKILL.md
@@ -10,7 +10,7 @@ description: MUST use when creating, modifying, reviewing, or refactoring NestJS
 This skill enforces enterprise architectural standards, patterns, and reuse-first principles across NestJS backend services.
 
 ## Deterministic ESLint Enforcement (`assets/devenv/linter/combos.json` — `nestjs-api`)
-- `[ENFORCED BY ESLINT]`: `architecture/architectural-boundaries`, `typescript/member-ordering`, `clean-code/async-safety`, `architecture/nestjs-structure`, `nestjs/layer-boundaries`, `nestjs/controller-conventions`, `nestjs/class-member-ordering`, `nestjs/dto-layout`, `nestjs/enum-conventions`, `nestjs/profile-conventions`, `nestjs/blueprint-base-classes`, `nestjs/no-types-in-service`, `nestjs/no-hardcoded-exception-string`, `tests/tests-folder-layout`. Run `/only-one-eslint-setup` to enable them.
+- `[ENFORCED BY ESLINT]`: `architecture/architectural-boundaries`, `typescript/member-ordering`, `clean-code/async-safety`, `architecture/nestjs-structure`, `nestjs/layer-boundaries`, `nestjs/controller-conventions`, `nestjs/class-member-ordering`, `nestjs/dto-layout`, `nestjs/enum-conventions`, `nestjs/profile-conventions`, `nestjs/blueprint-base-classes`, `nestjs/no-types-in-service`, `nestjs/no-hardcoded-exception-string`, `tests/tests-folder-layout`. Run `/only-one-setup eslint` to enable them.
 - `[REPO STRUCTURE GATE]`: Run `npx tsx scripts/check-structure.ts` before reporting completion. Stop and ask the user before creating any directory outside the Strict Blueprint allowlist.
 - **Placement Map (Edit in place, never place elsewhere)**:
   - Foundation (`src/`): `common/`, `constant/`, `database/`, `decorators/`, `exceptions/`, `filters/`, `guards/`, `interceptors/`, `interfaces/`, `shared/`, `types/` (exclude `migrations/` from the common catalog).
````

### 21. `[MODIFY]` `assets/agents/skills/only-one-nextjs-development/SKILL.md`

- **Status**: `[ ]`
- **Task Type**: `non-code`
- **Wave**: `3 (Track Dev)`
- **Context**: Skill Next.js trỏ tới lệnh ESLint cũ.
- **Target Symbols / AST Seams**: Dòng nhắc tên lệnh cũ.
- **Invariants**: Chỉ đổi phần nhắc tới lệnh setup.
- **Depends On**: ### 12.

> **Action**: Đổi tham chiếu sang `/only-one-setup`.

````diff
diff --git a/assets/agents/skills/only-one-nextjs-development/SKILL.md b/assets/agents/skills/only-one-nextjs-development/SKILL.md
index 2430e67..3144dae 100644
--- a/assets/agents/skills/only-one-nextjs-development/SKILL.md
+++ b/assets/agents/skills/only-one-nextjs-development/SKILL.md
@@ -10,7 +10,7 @@ description: MUST use when creating, modifying, reviewing, or refactoring Fronte
 This skill enforces strict frontend engineering standards, App Router colocation, and reuse-first principles grounded in `cii-tms-fe`.
 
 ## Deterministic ESLint Enforcement (`assets/devenv/linter/combos.json` — `nextjs-app` / `reactjs-spa`)
-- `[ENFORCED BY ESLINT]`: `architecture/architectural-boundaries`, `typescript/member-ordering`, `typescript/no-inline-object-type`, `typescript/no-type-alias`, `clean-code/async-safety`, `architecture/nextjs-structure`, `nextjs/app-router-conventions`, `nextjs/client-boundary`, `nextjs/no-default-export-in-components`, `nextjs/barrel-imports`, `nextjs/types-per-entity`, `design-system/strict-design-tokens`, `tests/tests-folder-layout`. Run `/only-one-eslint-setup` to enable them.
+- `[ENFORCED BY ESLINT]`: `architecture/architectural-boundaries`, `typescript/member-ordering`, `typescript/no-inline-object-type`, `typescript/no-type-alias`, `clean-code/async-safety`, `architecture/nextjs-structure`, `nextjs/app-router-conventions`, `nextjs/client-boundary`, `nextjs/no-default-export-in-components`, `nextjs/barrel-imports`, `nextjs/types-per-entity`, `design-system/strict-design-tokens`, `tests/tests-folder-layout`. Run `/only-one-setup eslint` to enable them.
 - `[REPO STRUCTURE GATE]`: Run `npx tsx scripts/check-structure.ts` before reporting completion. Stop and ask the user before creating any directory outside the Strict Blueprint allowlist.
 - **Placement Map (Edit in place, never place elsewhere)**:
   - `src/` (14 canonical folders): `app/`, `components/` (excluded from common catalog details), `config/`, `constants/`, `contexts/main/`, `enums/`, `hooks/{api,common}/`, `interfaces/`, `providers/{app,refine}/`, `services/`, `stores/`, `styles/`, `types/`, `utils/{api,auth,data,form,format,logger,navigation,notification,server,theme}/`.
````

### 22. `[MODIFY]` `assets/agents/skills/only-one-doctor/SKILL.md`

- **Status**: `[ ]`
- **Task Type**: `non-code`
- **Wave**: `3 (Track Dev)`
- **Context**: Mẫu báo cáo gợi ý lệnh Agents cũ.
- **Target Symbols / AST Seams**: Dòng nhắc tên lệnh cũ.
- **Invariants**: Chỉ đổi phần nhắc tới lệnh setup.
- **Depends On**: ### 12.

> **Action**: Đổi tham chiếu sang `/only-one-setup`.

````diff
diff --git a/assets/agents/skills/only-one-doctor/SKILL.md b/assets/agents/skills/only-one-doctor/SKILL.md
index fb81af2..7599e4d 100644
--- a/assets/agents/skills/only-one-doctor/SKILL.md
+++ b/assets/agents/skills/only-one-doctor/SKILL.md
@@ -48,7 +48,7 @@ Present the Vietnamese grouped health report below. Put every finding on 1 dòng
 #### ⚠️ Cảnh báo / Cần cập nhật (`Y` mục)
 | # | Hạng mục | Nhóm | Chi tiết | Đề xuất khắc phục |
 | :-: | :--- | :--- | :--- | :--- |
-| 2 | `<name>` | `Skills / Hooks / Subagents / Archives / IDE` | `<Thiếu hoặc lệch phiên bản>` | `<Gợi ý /only-one-agent-setup hoặc /only-one-clean>` |
+| 2 | `<name>` | `Skills / Hooks / Subagents / Archives / IDE` | `<Thiếu hoặc lệch phiên bản>` | `<Gợi ý /only-one-setup agents hoặc /only-one-clean>` |
 
 <details>
 <summary>✅ Đã đạt (X mục — bấm để xem)</summary>
````

### 23. `[MODIFY]` `assets/agents/skills/only-one-evolve/SKILL.md`

- **Status**: `[ ]`
- **Task Type**: `non-code`
- **Wave**: `3 (Track Dev)`
- **Context**: Bước cuối nhắc lệnh Agents cũ.
- **Target Symbols / AST Seams**: Dòng nhắc tên lệnh cũ.
- **Invariants**: Chỉ đổi phần nhắc tới lệnh setup.
- **Depends On**: ### 12.

> **Action**: Đổi tham chiếu sang `/only-one-setup`.

````diff
diff --git a/assets/agents/skills/only-one-evolve/SKILL.md b/assets/agents/skills/only-one-evolve/SKILL.md
index c168509..6860c36 100644
--- a/assets/agents/skills/only-one-evolve/SKILL.md
+++ b/assets/agents/skills/only-one-evolve/SKILL.md
@@ -114,7 +114,7 @@ Hand off with a ready-to-copy command, and keep the note pending, when an item n
    - `applied`: The change is in the source and its checks pass. Put the asset and version in `--reason`.
    - `rejected`: The user agreed to `⚪ Đã có` or `🔴 Bỏ qua`. Put the reason in `--reason`.
 2. Leave every other note pending.
-3. Report in Vietnamese: applied, rejected, and still pending. Remind the user to run `/only-one-agent-setup` to update the installed skills.
+3. Report in Vietnamese: applied, rejected, and still pending. Remind the user to run `/only-one-setup agents` to update the installed skills.
 
 ---
 
````

### 24. `[MODIFY]` `assets/devenv/linter/README.md`

- **Status**: `[ ]`
- **Task Type**: `non-code`
- **Wave**: `3 (Track Dev)`
- **Context**: Tài liệu nhắc lệnh ESLint cũ.
- **Target Symbols / AST Seams**: Dòng nhắc tên lệnh cũ.
- **Invariants**: Chỉ đổi phần nhắc tới lệnh setup.
- **Depends On**: ### 12.

> **Action**: Đổi tham chiếu sang `/only-one-setup`.

````diff
diff --git a/assets/devenv/linter/README.md b/assets/devenv/linter/README.md
index 63531fb..d92a421 100644
--- a/assets/devenv/linter/README.md
+++ b/assets/devenv/linter/README.md
@@ -47,7 +47,7 @@ assets/devenv/linter/
     └── i18n/                      # 1 rule
 ```
 
-Khi chạy `/only-one-eslint-setup` trên project đích:
+Khi chạy `/only-one-setup eslint` trên project đích:
 - `eslint-rules/only-one-rule/ignores/` — chứa global ignore profiles được chọn theo combo (`global` luôn bật).
 - `eslint-rules/presets/` — chứa preset được chọn theo combo.
 - `eslint-rules/rules/` — chứa custom rule mặc định từ `only-one-cli`.
````

### 25. `[MODIFY]` `assets/devenv/shell/README.md`

- **Status**: `[ ]`
- **Task Type**: `non-code`
- **Wave**: `3 (Track Dev)`
- **Context**: Tài liệu nhắc lệnh IDE cũ.
- **Target Symbols / AST Seams**: Dòng nhắc tên lệnh cũ.
- **Invariants**: Chỉ đổi phần nhắc tới lệnh setup.
- **Depends On**: ### 12.

> **Action**: Đổi tham chiếu sang `/only-one-setup`.

````diff
diff --git a/assets/devenv/shell/README.md b/assets/devenv/shell/README.md
index 2d26641..3f87c5c 100644
--- a/assets/devenv/shell/README.md
+++ b/assets/devenv/shell/README.md
@@ -51,7 +51,7 @@ only-one git bash --all
 ```
 
 - CLI ghi nội dung vào khối `ONLY-ONE-GIT` trong file profile. Phần bên ngoài khối được giữ nguyên.
-- Lệnh này không có `--dry-run`. Muốn xem đề xuất trước, dùng `/only-one-ide-setup`.
+- Lệnh này không có `--dry-run`. Muốn xem đề xuất trước, dùng `/only-one-setup ide`.
 
 ---
 
````

### 26. `[MODIFY]` `assets/devenv/editor/README.md`

- **Status**: `[ ]`
- **Task Type**: `non-code`
- **Wave**: `3 (Track Dev)`
- **Context**: Tài liệu nhắc lệnh IDE cũ.
- **Target Symbols / AST Seams**: Dòng nhắc tên lệnh cũ.
- **Invariants**: Chỉ đổi phần nhắc tới lệnh setup.
- **Depends On**: ### 12.

> **Action**: Đổi tham chiếu sang `/only-one-setup`.

````diff
diff --git a/assets/devenv/editor/README.md b/assets/devenv/editor/README.md
index c9d532b..3c149d1 100644
--- a/assets/devenv/editor/README.md
+++ b/assets/devenv/editor/README.md
@@ -56,7 +56,7 @@ only-one extensions-vs --editors cursor
 
 - Khi trùng key, giá trị trong repo được ưu tiên. Key chỉ có trên máy bạn được giữ lại.
 - `extensions-vs --prune` gỡ mọi extension không có trong danh sách. Hãy kiểm tra trước khi dùng.
-- Hai lệnh này không có `--dry-run`. Muốn xem đề xuất trước, dùng `/only-one-ide-setup`.
+- Hai lệnh này không có `--dry-run`. Muốn xem đề xuất trước, dùng `/only-one-setup ide`.
 
 ---
 
````

### 27. `[MODIFY]` `assets/agents/herdr/README.md`

- **Status**: `[ ]`
- **Task Type**: `non-code`
- **Wave**: `3 (Track Dev)`
- **Context**: Tài liệu nhắc lệnh Herdr cũ.
- **Target Symbols / AST Seams**: Dòng nhắc tên lệnh cũ.
- **Invariants**: Chỉ đổi phần nhắc tới lệnh setup.
- **Depends On**: ### 12.

> **Action**: Đổi tham chiếu sang `/only-one-setup`.

````diff
diff --git a/assets/agents/herdr/README.md b/assets/agents/herdr/README.md
index 1522662..0999b62 100644
--- a/assets/agents/herdr/README.md
+++ b/assets/agents/herdr/README.md
@@ -50,7 +50,7 @@ herdr-app do layout.switch '{"name":"only-one"}'
 ```
 
 - File bị thay thế được lưu trong `~/.config/herdr-app/only-one-backups/`.
-- Muốn agent hướng dẫn từng bước, dùng `/only-one-herdr-setup`.
+- Muốn agent hướng dẫn từng bước, dùng `/only-one-setup herdr`.
 
 ---
 
````

### 28. `[MODIFY]` `README.md`

- **Status**: `[ ]`
- **Task Type**: `non-code`
- **Wave**: `3 (Track Dev)`
- **Context**: README mô tả 3 lệnh setup riêng.
- **Target Symbols / AST Seams**: Dòng nhắc tên lệnh cũ.
- **Invariants**: Chỉ đổi phần nhắc tới lệnh setup.
- **Depends On**: ### 12.

> **Action**: Đổi tham chiếu sang `/only-one-setup`.

````diff
diff --git a/README.md b/README.md
index 476cfd6..474c232 100644
--- a/README.md
+++ b/README.md
@@ -30,9 +30,11 @@ only-one doctor --security --json
 
 After bootstrapping once with `only-one setup`, manage your workspace directly in chat with mandatory **Proposal-First Approval Gates** (preview → approve → execute):
 
-- **`/only-one-agent-setup`**: Install, sync, update, or prune skills, rules, hooks, MCPs, sub-agents, and combos.
-- **`/only-one-ide-setup`**: Sync VS Code / Cursor / Antigravity `settings.json`, extensions, and Git/shell profiles.
-- **`/only-one-herdr-setup`**: Install, update, or remove the `only-one` layout in Herdr Desktop, then open and check it. Each install replaces local edits to that layout and keeps a backup.
+- **`/only-one-setup`**: Ask what to set up, then run one flow. Name a target to skip the menu, for example `/only-one-setup eslint`.
+  - `agents` (default): Install, sync, update, or prune skills, rules, hooks, MCPs, sub-agents, and combos.
+  - `ide`: Sync VS Code / Cursor / Antigravity `settings.json`, extensions, and Git/shell profiles.
+  - `eslint`: Sync ESLint v9 presets and rules that match the project stack.
+  - `herdr`: Install, update, or remove the `only-one` layout in Herdr Desktop, then open and check it. Each install replaces local edits to that layout and keeps a backup.
 - **`/only-one-doctor`**: Run read-only health & security audits (redacted secret scan, skills drift, 15 hooks, archive lint) and apply approved fixes.
 - **SDLC Workflow Skills**: `/only-one-idea`, `/only-one-plan`, `/only-one-apply`, `/only-one-debug`, `/only-one-review`, `/only-one-flash`, `/only-one-clean`, `/only-one-pr-git`, `/only-one-publish`.
 - **`/only-one-note`**: Save a skill bug, improvement, ESLint rule idea, or trending skill from any project to `~/.only-one/notes/`.
````

### 29. `[MODIFY]` `CHANGELOG.md`

- **Status**: `[ ]`
- **Task Type**: `non-code`
- **Wave**: `3 (Track Dev)`
- **Context**: Người dùng cũ cần biết thứ tự chuyển đổi.
- **Target Symbols / AST Seams**: Đầu file, trước `[1.1.1]`.
- **Invariants**: Không sửa lịch sử. File trộn CRLF và LF; chỉ chèn dòng mới.
- **Depends On**: ### 12.

> **Action**: Ghi thay đổi phá vỡ tương thích và thứ tự cài combo trước, prune sau.

````diff
diff --git a/CHANGELOG.md b/CHANGELOG.md
index 50ddcd7..8e31c94 100644
--- a/CHANGELOG.md
+++ b/CHANGELOG.md
@@ -1,5 +1,17 @@
 # Changelog
 
+### [Unreleased]
+
+#### Changed
+- **Breaking**: the `/only-one-setup` skill replaces `/only-one-agent-setup`, `/only-one-ide-setup`, `/only-one-eslint-setup`, and `/only-one-herdr-setup`.
+
+#### Migration
+`--update` does not install new skills. Reinstall the `only-one-setup` combo first, then prune the old skills:
+```bash
+only-one setup --combo only-one-setup --global
+only-one setup --update --prune --global
+```
+
 ### [1.1.1] - 2026-12-20
 
 #### Added
````

### 30. `[MODIFY]` `only-one/rules/core.md`

- **Status**: `[ ]`
- **Task Type**: `non-code`
- **Wave**: `3 (Track Dev)`
- **Context**: `CORE-013` liệt kê 4 lệnh cũ.
- **Target Symbols / AST Seams**: `CORE-013`.
- **Invariants**: Giữ yêu cầu duyệt đề xuất; file ≤ 4 KB.
- **Depends On**: ### 12.

> **Action**: Đổi danh sách lệnh trong `CORE-013`.

````diff
diff --git a/only-one/rules/core.md b/only-one/rules/core.md
index f18b7ef..246492d 100644
--- a/only-one/rules/core.md
+++ b/only-one/rules/core.md
@@ -1,6 +1,6 @@
 ---
 domain: core
-version: 1.5.0
+version: 1.5.1
 triggers:
   - "*"
   - "only-one/archives/**"
@@ -52,7 +52,7 @@ triggers:
 - Ship only `dist` + `assets`; never reintroduce Go TUI, `bin/`, or `build:go` (`test/commands/no-tui-surface.test.ts`).
 
 ### CORE-013: Proposal-First Approval Gate for Admin Skills
-- **MUST_DO**: `/only-one-agent-setup`, `/only-one-ide-setup`, `/only-one-eslint-setup`, `/only-one-herdr-setup`, `/only-one-doctor` must run read-only preview (`--dry-run --json`), show a proposal table, and await explicit user approval before mutating files.
+- **MUST_DO**: skill `/only-one-setup` (all 4 flows) and `/only-one-doctor` must run read-only preview (`--dry-run --json`), show a proposal table, and await explicit user approval before mutating files.
 
 ### CORE-014: Knowledge Graph Budgets & Inverse Pyramid Gate `[ENFORCED BY SCRIPT]`
 - **MUST_DO**: Route AST-checkable coding rules to ESLint v9 (`assets/devenv/linter/rules/<stack>/`) instead of Markdown; keep `INDEX.md <= 2.5 KB`, `rules/*.md <= 4 KB`, `archives/*.md <= 10 KB` (`auto-archive.ts --lint`).
````

### 31. `[MODIFY]` `only-one/archives/herdr-workspace-layout.md`

- **Status**: `[ ]`
- **Task Type**: `non-code`
- **Wave**: `3 (Track Dev)`
- **Context**: Archive trỏ tới đường dẫn hoặc lệnh sẽ bị xóa.
- **Target Symbols / AST Seams**: Frontmatter và các dòng nhắc lệnh cũ.
- **Invariants**: Không đổi quyết định kiến trúc; file ≤ 10 KB.
- **Depends On**: ### 12.

> **Action**: Đổi đường dẫn và tên lệnh sang skill mới.

````diff
diff --git a/only-one/archives/herdr-workspace-layout.md b/only-one/archives/herdr-workspace-layout.md
index d2b908b..c51aae4 100644
--- a/only-one/archives/herdr-workspace-layout.md
+++ b/only-one/archives/herdr-workspace-layout.md
@@ -8,3 +8,3 @@ triggers:
   - "src/commands/setup/herdr.ts"
-  - "assets/agents/skills/only-one-herdr-setup/**"
+  - "assets/agents/skills/only-one-setup/references/herdr-setup.md"
 archived_at: 2026-12-24T23:11:55+07:00
@@ -18,3 +18,3 @@ affected_modules:
   - src/commands/setup/herdr.ts
-  - assets/agents/skills/only-one-herdr-setup
+  - assets/agents/skills/only-one-setup
 ---
@@ -26,3 +26,3 @@ affected_modules:
 - The `only-one` folder is the only source of state; the board derives task status from its documents.
-- `/only-one-herdr-setup` installs, updates, removes, opens, and checks the layout after one approval (`CORE-013`).
+- `/only-one-setup herdr` installs, updates, removes, opens, and checks the layout after one approval (`CORE-013`).
 
@@ -41,3 +41,3 @@ affected_modules:
 flowchart LR
-    Skill["/only-one-herdr-setup"] --> Preview["setup --herdr --dry-run --json"]
+    Skill["/only-one-setup herdr"] --> Preview["setup --herdr --dry-run --json"]
     Preview --> Approve{"User approves?"}
````

### 32. `[MODIFY]` `only-one/archives/cli-tooling-and-developer-ecosystem.md`

- **Status**: `[ ]`
- **Task Type**: `non-code`
- **Wave**: `3 (Track Dev)`
- **Context**: Archive trỏ tới đường dẫn hoặc lệnh sẽ bị xóa.
- **Target Symbols / AST Seams**: Frontmatter và các dòng nhắc lệnh cũ.
- **Invariants**: Không đổi quyết định kiến trúc; file ≤ 10 KB.
- **Depends On**: ### 12.

> **Action**: Đổi đường dẫn và tên lệnh sang skill mới.

````diff
diff --git a/only-one/archives/cli-tooling-and-developer-ecosystem.md b/only-one/archives/cli-tooling-and-developer-ecosystem.md
index eb8d726..91b9b51 100644
--- a/only-one/archives/cli-tooling-and-developer-ecosystem.md
+++ b/only-one/archives/cli-tooling-and-developer-ecosystem.md
@@ -45,7 +45,7 @@ affected_modules:
     - Structure rules `architecture/nextjs-structure` and `architecture/nestjs-structure` live in `rules/architecture/` but belong to the `nextjs` and `nestjs` groups.
   - [src/core/linter/sync.ts](../../src/core/linter/sync.ts) syncs 3-folder layout `eslint-rules/{presets,rules,custom}`, modular global ignore profiles (`assets/devenv/linter/ignores/{global,index,nestjs,nextjs,reactjs}.js` + `combos.json`), tracks both `rules/*` and `presets/*` in `only-one/installed.json` (`ADD`/`UPDATE`/`KEEP`/`DELETE`, `installedVersion`, `contentChanged` without leaking orphaned presets into `items`), auto-detects stacks (incl. `tests`), reports `missingPresetPlugins` & `untrackedLocalRules`, scaffolds `custom/index.mjs` once, and never overwrites/prunes `custom/`.
   - Recent verified linter parity updates (`0e8ee0d`, `21a6a13`, `ca3e2f9`, `3a41ed0`): `func-style` in `presets/clean-code.js`, app-router test ignores in `rules/nextjs/app-router-conventions.js`, multiline `const` separation & declaration-to-logic transitions in `rules/clean-code/statement-spacing.js`, and agent-readability preset rules across `presets/{clean-code,typescript}.js`.
-  - Repo root [eslint.config.mjs](../../eslint.config.mjs) is import-only (delegating to `eslint-rules/custom/index.mjs`); managed in chat via `/only-one-eslint-setup` (deep `src/` filter + `off`/`warn` audit) and `/only-one-eslint-rule` (Config-First Gate + SSOT merge).
+  - Repo root [eslint.config.mjs](../../eslint.config.mjs) is import-only (delegating to `eslint-rules/custom/index.mjs`); managed in chat via `/only-one-setup eslint` (deep `src/` filter + `off`/`warn` audit) and `/only-one-eslint-rule` (Config-First Gate + SSOT merge).
 - **Doctor Health & Zero-Leak Security Audit (`CLI-015`)**: [src/core/doctor/security-audit.ts](../../src/core/doctor/security-audit.ts) audits Skills Health, 17 Hooks Health, 11 Sub-agents Health (resolving `~/.gemini/config/agents`, `~/.claude/agents`, `~/.cursor/agents`, `.agents/agents`), Archive Graph Lint, and redacted plaintext secret scanning (`prefix + '***'`). Supports comma-separated `--editor` filtering (defaulting to `antigravity,claude` on `--json`/non-interactive) and bypasses prompts on `--json`.
 - **Doctor Multi-Tool & MCP Health**: Doctor checks every selected tool, not only the first. [mcp-health.ts](../../src/core/doctor/mcp-health.ts) checks MCP configs without network calls. Plaintext tokens in home configs are warnings, because Antigravity has no documented `${VAR}` support.
 - **Version SSOT**: [src/constants/version.ts](../../src/constants/version.ts) reads the version from `package.json`; never hardcode it.
````

### 33. `[MODIFY]` `only-one/archives/workflow-and-sdlc-systems.md`

- **Status**: `[ ]`
- **Task Type**: `non-code`
- **Wave**: `3 (Track Dev)`
- **Context**: Archive trỏ tới đường dẫn hoặc lệnh sẽ bị xóa.
- **Target Symbols / AST Seams**: Frontmatter và các dòng nhắc lệnh cũ.
- **Invariants**: Không đổi quyết định kiến trúc; file ≤ 10 KB.
- **Depends On**: ### 12.

> **Action**: Đổi đường dẫn và tên lệnh sang skill mới.

````diff
diff --git a/only-one/archives/workflow-and-sdlc-systems.md b/only-one/archives/workflow-and-sdlc-systems.md
index a988b01..6481ade 100644
--- a/only-one/archives/workflow-and-sdlc-systems.md
+++ b/only-one/archives/workflow-and-sdlc-systems.md
@@ -25,9 +25,7 @@ affected_modules:
   - assets/agents/skills/only-one-evolve
   - assets/agents/skills/only-one-note
   - assets/agents/skills/only-one-debug
-  - assets/agents/skills/only-one-agent-setup
-  - assets/agents/skills/only-one-ide-setup
-  - assets/agents/skills/only-one-eslint-setup
+  - assets/agents/skills/only-one-setup
   - assets/agents/skills/only-one-eslint-rule
   - assets/agents/skills/only-one-doctor
   - assets/agents/skills/only-one-publish
@@ -37,7 +35,7 @@ affected_modules:
 
 ## 1. Core Value & Active Invariants
 - **Unified Entry & Size Classifier (`WF-022`)**: `/only-one-do` ([classify-size.ts](../../assets/agents/skills/only-one-do/scripts/classify-size.ts)) routes across fast (`/only-one-flash`), debug (`/only-one-debug` for unknown-cause bugfixes), and full SDLC lanes (forced `>= standard` on security/public APIs).
-- **6 Agent-First Admin & Authoring Skills (`CORE-013`)**: `/only-one-herdr-setup`, `/only-one-agent-setup`, `/only-one-ide-setup`, `/only-one-eslint-setup` (deep `src/` filter, `presets/rules/custom`, `off`/`warn` audit, import-only `eslint.config.mjs`, 100% `error`), `/only-one-eslint-rule` (Config-First Gate, SSOT merge, 100% `error`, Before/After preview), and `/only-one-doctor` (Step 0 IDE picker defaulting to `antigravity,claude`) — all enforce Proposal-First Approval Gates and Vietnamese grouped reports (`lint-skill-contracts.test.ts`, `eslint-rule-skill.test.ts`).
+- **3 Agent-First Admin & Authoring Skills (`CORE-013`)**: `/only-one-setup` (menu defaulting to `agents`, plus `ide`, `herdr`, and `eslint`; one lazy-loaded reference per run; ESLint flow: deep `src/` filter, `presets/rules/custom`, `off`/`warn` audit, import-only `eslint.config.mjs`, 100% `error`), `/only-one-eslint-rule` (Config-First Gate, SSOT merge, 100% `error`, Before/After preview), and `/only-one-doctor` (Step 0 IDE picker defaulting to `antigravity,claude`) — all enforce Proposal-First Approval Gates and Vietnamese grouped reports (`lint-skill-contracts.test.ts`, `eslint-rule-skill.test.ts`).
 - **NestJS & Next.js Dev Skills Parity (`CORE-016`)**: Migrated prose rules to ESLint, standardized `only-one-nestjs-development` (TypeORM-only, 11/11 references aligned to `cii-tms-be` real code) and `only-one-nextjs-development` (`only-one-fe` strict blueprint + a11y/client ESLint parity).
 - **Specialist Subagents & Contract Cleanup (`CORE-017`)**: Removed orphan subagent contract scripts from skills and added 5 specialist read-only subagents (11 in total).
 - **Planning & Execution (`WF-009`..`WF-025`)**:
````
