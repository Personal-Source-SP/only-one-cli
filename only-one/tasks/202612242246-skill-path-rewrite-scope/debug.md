---
status: fixed
slug: skill-path-rewrite-scope
created_at: 2026-12-24T22:46:00+07:00
started_at: ~
completed_at: 2026-12-24
reproduction_test: npx vitest run test/core/skill/rewrite-paths.test.ts test/core/skill-registry.test.ts
pr_url: ~
branch: ~
apply_mode: current-branch
depends_on: []
---

# Debug: Giữ `only-one-evolve` trong repo và sửa bước đổi đường dẫn khi cài

> **Phụ thuộc (`depends_on`)**: Không
>
> **Chế độ Apply (`apply_mode`)**: `current-branch` *(Mặc định; đổi nếu cần)*
> - [x] `current-branch` — Apply trực tiếp trên nhánh hiện tại (dùng Baseline Snapshot)
> - [ ] `worktree-auto-merge` — Worktree riêng + tự động merge và dọn khi 100% test PASS
> - [ ] `worktree-no-merge` — Worktree riêng + tự động mở PR tiếng Việt
> - [ ] `new-branch` — Tạo nhánh `task/<slug>` ngay tại chỗ

## Section 1. Diagnosis & Directory Structure Changes

### Symptom (Triệu chứng)
- **`only-one-evolve`**: Bản cài global tìm `~/.claude/skills/index.ts`. File này không có, nên skill có thể dừng ở Step 1.
- **`only-one-agent-setup`**: Bản cài bảo agent so thư mục skill đã cài với chính nó, nên có thể bỏ sót skill cũ.
- **Kỳ vọng 1**: `only-one-evolve` chỉ chạy trong repo `only-one-cli`, không được cài ra ngoài *(quyết định của người dùng)*.
- **Kỳ vọng 2**: Skill đã cài giữ nguyên đường dẫn source.
- **Phạm vi ảnh hưởng**: Mọi máy cài combo `only-one-setup`.

### Reproduction (Tái hiện lỗi)
- **Điều kiện kích hoạt**: Cài combo `only-one-setup`, rồi mở `SKILL.md` của hai skill trên.
- **Red Test**: TC-01, TC-02 và TC-03.
- **Lệnh chạy**: `npx vitest run test/core/skill/rewrite-paths.test.ts test/core/skill-registry.test.ts`.
- **Kết quả Red**: Cả ba ca failed trên code hiện tại.

### Evidence (Bằng chứng thực nghiệm)
- **File đã cài**: Dòng 71 của `only-one-evolve/SKILL.md` và dòng 37 của `only-one-agent-setup/SKILL.md` bị đổi sai.
- **Phân phối thừa**: `only-one-evolve` có trong `SKILLS` và combo `only-one-setup`, dù Step 1 chỉ cho chạy ở repo source.
- **Các tham chiếu còn lại**: Đều có dạng `assets/agents/skills/<skill>/scripts/<file>` và cần được đổi.
- **Vị trí lỗi**: `SOURCE_SKILLS_PREFIX_RE` trong `src/core/skill/rewrite-paths.ts`.

### Root Cause (Nguyên nhân gốc rễ)
- **Nguyên nhân 1**: Skill chỉ dùng trong repo lại nằm trong bộ cài chung.
- **Nguyên nhân 2**: Regex đổi mọi chuỗi `assets/agents/skills/`, không chỉ lệnh gọi script.
- **Cơ chế kích hoạt**: `rewriteInstalledSkillMd` chạy sau mỗi lần chép skill.
- **Ràng buộc bị vi phạm**: CORE-007 yêu cầu công cụ nội bộ không nằm trong phần phân phối cho người dùng.

### Hypotheses Rejected (Giả thuyết đã bác bỏ)
- **Do nội dung `SKILL.md` trong source sai**: Bác bỏ. File `assets/agents/skills/index.ts` có thật trong repo.
- **Chỉ cần gỡ khỏi combo**: Bác bỏ. Lockfile global vẫn giữ skill, nên `--update` có thể cài lại.

### Fix Constraints (Ràng buộc khi vá lỗi)
- Giữ nguyên thư mục `assets/agents/skills/only-one-evolve/`, vì 7 file test dùng script trong đó.
- Mọi lệnh `npx tsx assets/agents/skills/<skill>/scripts/...` vẫn phải được đổi khi cài.
- `/only-one-note` vẫn được cài global và vẫn lưu vào `~/.only-one/notes/`.
- `--update --prune` phải tự dọn bản global cũ, không sửa lockfile bằng tay.

### Defect Call Trace / State Divergence Flow
```mermaid
sequenceDiagram
    participant Setup as only-one setup
    participant Rewriter as rewriteSkillScriptPaths
    participant Installed as SKILL.md đã cài
    participant Agent as only-one-evolve
    Setup->>Rewriter: Cài cả skill chỉ dùng trong repo
    Rewriter->>Installed: Đổi mọi đường dẫn, kể cả đường dẫn source
    Agent->>Installed: Đọc điều kiện ở Step 1
    Installed--xAgent: Trỏ tới index.ts không tồn tại, skill dừng
```

### Directory Structure Changes
```text
.
├── [MODIFY] README.md                       # Ghi rõ evolve chỉ dùng trong repo
├── [MODIFY] package.json                    # Không đóng gói thư mục evolve
├── test/core/
│   ├── [MODIFY] skill-registry.test.ts      # TC-03
│   └── skill/
│       └── [MODIFY] rewrite-paths.test.ts   # TC-01 và TC-02
├── src/core/skill/
│   └── [MODIFY] rewrite-paths.ts            # Chỉ đổi đường dẫn script
└── assets/agents/
    ├── combos/
    │   └── [MODIFY] index.ts                # Gỡ evolve, 0.0.32
    └── skills/
        ├── [MODIFY] README.md               # Gỡ dòng evolve
        └── [MODIFY] index.ts                # Gỡ evolve, agent-setup 0.0.4
```

## Section 2. Defect User Story & Reproduction Scenarios

### Story 1: `only-one-evolve` chỉ ở trong repo [BUGFIX]
- **User Story**: Là người bảo trì `only-one-cli`, tôi muốn `/only-one-evolve` chỉ có trong repo này.
- **Actual Defect Scenario**: Setup cài skill ra global, rồi skill không nhận ra đúng repo.
  - *Test*: TC-03
  - *Serving Files*:
    - `[MODIFY]` `test/core/skill-registry.test.ts`
- **Expected Acceptance Scenario**: Setup không cài skill; `--prune` xoá bản global cũ.
  - *Test*: TC-03, TC-05
  - *Serving Files*:
    - `[MODIFY]` `assets/agents/skills/index.ts`
    - `[MODIFY]` `assets/agents/combos/index.ts`
    - `[MODIFY]` `package.json`

```mermaid
flowchart LR
    note["only-one-note ở mọi dự án"] --> store["Ghi chú trong ~/.only-one/notes"]
    store --> evolve["only-one-evolve trong repo only-one-cli"]
    evolve --> source["Sửa source sau khi duyệt"]
    source --> setup["only-one-agent-setup cài ra global"]
```

### Story 2: Skill đã cài giữ đường dẫn source [BUGFIX]
- **User Story**: Là người dùng `/only-one-agent-setup`, tôi muốn agent so bản cài với source thật.
- **Actual Defect Scenario**: Bản cài so thư mục đã cài với chính nó.
  - *Test*: TC-01, TC-02
  - *Serving Files*:
    - `[MODIFY]` `test/core/skill/rewrite-paths.test.ts`
- **Expected Acceptance Scenario**: Lệnh gọi script trỏ tới bản cài; đường dẫn source giữ nguyên.
  - *Test*: TC-01, TC-02, TC-04
  - *Serving Files*:
    - `[MODIFY]` `src/core/skill/rewrite-paths.ts`

```mermaid
flowchart LR
    ref["Đường dẫn assets/agents/skills"] --> kind{"Có dạng skill/scripts?"}
    kind -->|"Có"| rewrite["Đổi sang thư mục cài"]
    kind -->|"Không"| keep["Giữ nguyên đường dẫn source"]
```

## Section 3. Test Cases & Verification Matrix

### 3.1. Defect & Invariant Traceability Matrix
| Tiêu chí Lỗi / Invariant | Mô tả Tái hiện / Ràng buộc | Test Cases / Tasks Đáp ứng | Trạng thái |
| :--- | :--- | :--- | :---: |
| **`DEF-1`** | Đường dẫn source bị đổi sai | `TC-01`, `TC-02`, Task 1, 3 | 🟢 100% Phủ |
| **`DEF-2`** | `only-one-evolve` bị cài ra ngoài repo | `TC-03`, `TC-05`, Task 2, 4, 5, 6 | 🟢 100% Phủ |
| **`INV-1`** | Lệnh gọi script vẫn được đổi | `TC-02`, `TC-04`, Task 1, 3 | 🟢 100% Phủ |

### 3.2. Test Case Specification Matrix
| Test ID | Defect Ref | Story / Module | Tên Test Case (`it / test`) | Điều kiện / Dữ liệu đầu vào | Kết quả kỳ vọng (Assertions) | Loại test | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :---: |
| `TC-01` | `DEF-1` | Story 2 | `keeps source paths that are not skill scripts` | Câu nhắc `skills/` và `skills/index.ts` | Nội dung giữ nguyên | Unit | `[x]` |
| `TC-02` | `DEF-1` | Story 2 | `keeps the source comparison of only-one-agent-setup after install` | `SKILL.md` thật | Giữ câu so với source, không còn lệnh `npx tsx assets/` | Unit | `[x]` |
| `TC-03` | `DEF-2` | Story 1 | `never offers repo-only skills for install` | `SKILLS`, `COMBOS`, `package.json` | Không nơi nào phân phối `only-one-evolve` | Unit | `[x]` |
| `TC-04` | `INV-1` | Story 2 | `rewrites assets/agents/skills/ script references to target IDE folder` (có sẵn) | Lệnh gọi script | Đường dẫn trỏ tới thư mục cài | Unit | `[x]` |
| `TC-05` | `DEF-2` | Story 1 | Chạy thử `setup --update --prune --global` với `HOME` tạm | Lockfile và hai thư mục có `only-one-evolve` | Skill biến mất khỏi đĩa và lockfile | Trial | `[ ]` |

### Automated Test Execution Commands
- `npx vitest run test/core/skill/rewrite-paths.test.ts test/core/skill-registry.test.ts test/core/assets/readme-parity.test.ts` — kỳ vọng 43 passed.
- `npx vitest run` — kỳ vọng 677 passed; 15 lỗi có sẵn từ trước không đổi.
- `npx eslint src/core/skill/rewrite-paths.ts assets/agents/skills/index.ts assets/agents/combos/index.ts test/core/skill-registry.test.ts test/core/skill/rewrite-paths.test.ts`
- `npx prettier --check src/core/skill/rewrite-paths.ts assets/agents/skills/index.ts assets/agents/combos/index.ts test/core/skill-registry.test.ts test/core/skill/rewrite-paths.test.ts package.json`

### Kết quả thử bản vá trên bản sao repo
- **Test mục tiêu**: 43/43 passed.
- **Toàn bộ test**: 677 passed, 15 failed, 4 skipped; đúng 15 ca đã lỗi từ trước.
- **Dọn bản global**: Trong `HOME` tạm, `--prune` xoá skill khỏi Claude, Antigravity và lockfile.
- **Gói npm**: Không còn file nào của `assets/agents/skills/only-one-evolve/`. Vẫn còn 3 file script đã biên dịch trong `dist`, không có `SKILL.md` nên không cài được.
- **ESLint, Prettier, `tsc`**: Đều sạch.

### Sau khi apply
1. Build lại CLI, vì bản vá nằm trong `src/`.
2. Chạy `/only-one-agent-setup` để dọn `only-one-evolve` global và cập nhật `only-one-agent-setup`.
3. Tạo liên kết trong repo để gọi được `/only-one-evolve` (Git bỏ qua cả hai thư mục này):
   ```bash
   mkdir -p .claude/skills .agents/skills
   ln -s ../../assets/agents/skills/only-one-evolve .claude/skills/only-one-evolve
   ln -s ../../assets/agents/skills/only-one-evolve .agents/skills/only-one-evolve
   ```
4. Mở phiên mới và gọi thử. Chưa kiểm chứng Antigravity có đọc skill qua liên kết hay không.

## Section 4. File Changes

### 1. `[MODIFY]` `test/core/skill/rewrite-paths.test.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `1 (Track QA)`
- **Depends On**: None.
- **Context**: Test hiện tại chỉ có đường dẫn script, nên không lộ lỗi đổi quá tay.
- **Target Symbols / AST Seams**: `describe('rewrite-paths')`.
- **Invariants**: Giữ nguyên các ca test đang có.

> **Action**: Thêm TC-01 và TC-02.

**Test checklist**
- [ ] Đã tái sử dụng import có sẵn.
- [ ] Test chỉ bao phủ hành vi lỗi cần vá.
- **Decision**: TC-02 đọc `SKILL.md` thật để khoá đúng skill đã hỏng.
- **Rejected alternative**: Chạy cả lệnh cài; chậm hơn mà không kiểm tra thêm gì.

```diff
@@ -38,6 +38,20 @@ describe('rewrite-paths', () => {
         expect(result).not.toContain('assets/agents/skills/');
     });
 
+    it('TC-01: keeps source paths that are not skill scripts', () => {
+        const input = 'Compare `assets/agents/skills/` and check that `assets/agents/skills/index.ts` exists.';
+
+        expect(rewriteSkillScriptPaths(input, '~/.claude/skills')).toBe(input);
+    });
+
+    it('TC-02: keeps the source comparison of only-one-agent-setup after install', async () => {
+        const content = await readFile('assets/agents/skills/only-one-agent-setup/SKILL.md', 'utf-8');
+
+        const result = rewriteSkillScriptPaths(content, '~/.claude/skills');
+        expect(result).toContain('every file under `assets/agents/skills/`');
+        expect(result).not.toContain('npx tsx assets/agents/skills/');
+    });
+
     it('updates installed SKILL.md on disk and skips when unchanged', async () => {
         const dir = await mkdtemp(join(tmpdir(), 'only-one-rewrite-'));
         tempDirs.push(dir);
```

### 2. `[MODIFY]` `test/core/skill-registry.test.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `1 (Track QA)`
- **Depends On**: None.
- **Context**: Test hiện tại bắt mọi thư mục skill phải có trong danh sách cài.
- **Target Symbols / AST Seams**: `REPO_ONLY_SKILLS`, `describe('skill registry integrity')`.
- **Invariants**: Skill mới quên đăng ký vẫn phải làm test lỗi.

> **Action**: Khai báo `only-one-evolve` là skill nội bộ và thêm TC-03.

**Test checklist**
- [ ] Test khoá cả danh sách skill, combo và gói npm.
- **Decision**: Dùng danh sách ngoại lệ có tên trong file test.
- **Rejected alternative**: Bỏ hẳn phép so thư mục với danh sách; sẽ lọt skill quên đăng ký.

```diff
@@ -1,6 +1,7 @@
 import { existsSync, readdirSync, readFileSync } from 'node:fs';
 import { join } from 'node:path';
 
+import { COMBOS } from '@assets/combos/index.js';
 import { SKILLS } from '@assets/skills/index.js';
 import { describe, expect, it } from 'vitest';
 
@@ -16,15 +17,18 @@ const SDLC_SKILLS = [
     'only-one-pr-git',
     'only-one-clean',
     'only-one-note',
-    'only-one-evolve',
     'only-one-flash',
 ];
 
+// Repo-only skills: kept in the source tree, never listed for install.
+const REPO_ONLY_SKILLS = ['only-one-evolve'];
+
 const packageRoot = resolvePackageRoot(import.meta.url);
 const skillsDir = join(packageRoot, 'assets/agents/skills');
 const shippedLocalSkillNames = readdirSync(skillsDir, { withFileTypes: true })
     .filter((entry) => entry.isDirectory() && existsSync(join(skillsDir, entry.name, 'SKILL.md')))
     .map((entry) => entry.name)
+    .filter((name) => !REPO_ONLY_SKILLS.includes(name))
     .sort();
 
 const readFrontmatterName = (skillName: string): string | undefined => {
@@ -43,6 +47,17 @@ describe('skill registry integrity', () => {
         expect([...localSkills].sort()).toEqual(shippedLocalSkillNames);
     });
 
+    it('TC-03: never offers repo-only skills for install', () => {
+        const comboSkills = COMBOS.flatMap(({ skills }) => skills ?? []);
+        const { files } = JSON.parse(readFileSync(join(packageRoot, 'package.json'), 'utf8')) as { files: string[] };
+
+        for (const name of REPO_ONLY_SKILLS) {
+            expect(SKILLS.some((skill) => skill.name === name)).toBe(false);
+            expect(comboSkills).not.toContain(name);
+            expect(files).toContain(`!assets/agents/skills/${name}`);
+        }
+    });
+
     it('registers i-have-adhd from latest GitHub main without a local copy', () => {
         const skill = SKILLS.find(({ name }) => name === 'i-have-adhd');
 
```

### 3. `[MODIFY]` `src/core/skill/rewrite-paths.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Depends On**: ### 1.
- **Context**: Regex hiện tại khớp mọi đường dẫn bắt đầu bằng `assets/agents/skills/`.
- **Target Symbols / AST Seams**: `SOURCE_SCRIPT_PREFIX_RE`, `rewriteSkillScriptPaths`.
- **Invariants**: Chữ ký hàm không đổi; mọi lệnh gọi script vẫn được đổi.

> **Action**: Chỉ khớp khi theo sau là `<skill>/scripts/`.

**Ponytail checklist**
- [ ] Bắt buộc theo nguyên nhân gốc đã chứng minh.
- [ ] Diff tối thiểu, chỉ thu hẹp regex.
- **Decision**: Sửa ở bước cài, một chỗ dùng chung cho mọi skill và công cụ.
- **Rejected alternative**: Viết lại câu trong `SKILL.md`; skill sau có thể mắc lại lỗi.

```diff
@@ -3,7 +3,8 @@ import { readFile, writeFile } from 'node:fs/promises';
 import { homedir } from 'node:os';
 import { join, relative, sep } from 'node:path';
 
-const SOURCE_SKILLS_PREFIX_RE = /assets\/agents\/skills\//g;
+// Matches only script references; other source paths must stay valid inside the only-one-cli repo.
+const SOURCE_SCRIPT_PREFIX_RE = /assets\/agents\/skills\/(?=[\w-]+\/scripts\/)/g;
 
 /**
  * Formats the installed skills root directory relative to project root (local)
@@ -26,11 +27,11 @@ export function formatSkillsRootForIde(toolSkillsDir: string, projectDir: string
  */
 export function rewriteSkillScriptPaths(content: string, skillsRoot: string): string {
     const normalized = skillsRoot.split(sep).join('/').replace(/\/+$/, '');
-    return content.replace(SOURCE_SKILLS_PREFIX_RE, `${normalized}/`);
+    return content.replace(SOURCE_SCRIPT_PREFIX_RE, `${normalized}/`);
 }
 
 /**
- * Rewrites `assets/agents/skills/` references in an installed `SKILL.md` file in place.
+ * Rewrites `assets/agents/skills/` script references in an installed `SKILL.md` file in place.
  */
 export async function rewriteInstalledSkillMd(skillDestDir: string, skillsRoot: string): Promise<boolean> {
     const skillMdPath = join(skillDestDir, 'SKILL.md');
```

### 4. `[MODIFY]` `assets/agents/skills/index.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Depends On**: ### 2, ### 3.
- **Context**: `--prune` chỉ dọn skill không còn trong `SKILLS`; `--update` chỉ làm mới khi phiên bản tăng.
- **Target Symbols / AST Seams**: `SKILLS`, mục `only-one-evolve` và `only-one-agent-setup`.
- **Invariants**: Giữ `only-one-note` và phiên bản các skill khác.

> **Action**: Gỡ `only-one-evolve` và nâng `only-one-agent-setup` lên `0.0.4`.

**Ponytail checklist**
- [ ] Dùng cơ chế `--prune` có sẵn, không viết thêm code dọn dẹp.
- **Decision**: Gỡ khỏi danh sách để CLI tự xoá bản global cũ.
- **Rejected alternative**: Thêm trường `repoOnly` vào manifest; một skill chưa cần cơ chế mới.

```diff
@@ -379,13 +379,6 @@ export const SKILLS: SkillManifest[] = [
         description: 'Save skill bugs, improvements, ESLint rule ideas, and trending skills from any project for /only-one-evolve.',
         sourceType: 'local',
     },
-    {
-        name: 'only-one-evolve',
-        version: '0.0.6',
-        description: 'Review notes saved by /only-one-note against the current source and apply the upgrades the user selects.',
-        sourceType: 'local',
-        requiredSkills: ['i-have-adhd', 'sparring-partner', 'karpathy-ste100-discipline', 'only-one-note'],
-    },
     {
         name: 'only-one-flash',
         version: '0.0.4',
@@ -403,7 +396,7 @@ export const SKILLS: SkillManifest[] = [
     },
     {
         name: 'only-one-agent-setup',
-        version: '0.0.3',
+        version: '0.0.4',
         description:
             'Agent-First setup skill for managing AI agent assets (skills, rules, hooks, MCPs, subagents, combos) with a mandatory proposal approval gate.',
         sourceType: 'local',
```

### 5. `[MODIFY]` `assets/agents/combos/index.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Depends On**: ### 2, ### 4.
- **Context**: Combo `only-one-setup` đang cài `only-one-evolve` cho mọi máy.
- **Target Symbols / AST Seams**: `COMBOS`, mục `only-one-setup`.
- **Invariants**: Giữ nguyên các skill, rule và hook khác trong combo.

> **Action**: Gỡ `only-one-evolve` và nâng combo lên `0.0.32`.

**Ponytail checklist**
- [ ] Chỉ gỡ một dòng và đổi phiên bản.
- **Decision**: Theo luật CORE-004, đổi nội dung combo thì nâng phiên bản.
- **Rejected alternative**: Giữ trong combo; combo sẽ trỏ tới skill không còn trong danh sách.

```diff
@@ -26,7 +26,7 @@ export const COMBOS: ComboManifest[] = [
     },
     {
         id: 'only-one-setup',
-        version: '0.0.31',
+        version: '0.0.32',
         name: 'Only One Universal Setup',
         description:
             'Stack-agnostic end-to-end SDLC and MCP toolkit: Ideation, dual-layer planning, quality gates, security, testing, review, and PR automation',
@@ -87,7 +87,6 @@ export const COMBOS: ComboManifest[] = [
             'only-one-conflict',
             'only-one-clean',
             'only-one-note',
-            'only-one-evolve',
             'only-one-pr-git',
             'only-one-publish',
             'only-one-agent-setup',
```

### 6. `[MODIFY]` `package.json`

- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: `2 (Track Dev)`
- **Depends On**: ### 2.
- **Context**: Gói npm đóng cả thư mục `assets`, gồm skill nội bộ.
- **Target Symbols / AST Seams**: `files`.
- **Invariants**: Vẫn đóng gói mọi asset khác.

> **Action**: Loại `assets/agents/skills/only-one-evolve` khỏi gói npm.

```diff
@@ -11,7 +11,8 @@
     },
     "files": [
         "dist",
-        "assets"
+        "assets",
+        "!assets/agents/skills/only-one-evolve"
     ],
     "scripts": {
         "build": "npm run format:check && npm run lint && node -e \"require('node:fs').rmSync('dist', { recursive: true, force: true })\" && tsc -p tsconfig.json && node scripts/postbuild-paths.cjs && node -e \"if (process.platform !== 'win32') require('node:fs').chmodSync('dist/src/index.js', 0o755)\"",
```

### 7. `[MODIFY]` `assets/agents/skills/README.md`

- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: `2 (Track Dev)`
- **Depends On**: ### 4.
- **Context**: Test `readme-parity` yêu cầu README khớp với `SKILLS`.
- **Target Symbols / AST Seams**: Bảng `2.2 Bảo trì tri thức`.
- **Invariants**: Giữ nguyên các dòng khác.

> **Action**: Gỡ dòng `only-one-evolve`.

```diff
@@ -48,7 +48,6 @@ assets/agents/skills/
 | :--- | :--- |
 | [`only-one-clean`](only-one-clean/SKILL.md) | Gộp tài liệu task đã xong vào archives và dọn task cũ |
 | [`only-one-note`](only-one-note/SKILL.md) | Lưu ý tưởng hoặc lỗi skill vào `~/.only-one/notes` |
-| [`only-one-evolve`](only-one-evolve/SKILL.md) | Xem lại ghi chú và nâng cấp `only-one-cli` |
 
 ### 2.3 Cài đặt và kiểm tra môi trường
 
```

### 8. `[MODIFY]` `README.md`

- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: `2 (Track Dev)`
- **Depends On**: ### 4.
- **Context**: README đang giới thiệu `/only-one-evolve` như một skill được cài sẵn.
- **Target Symbols / AST Seams**: Danh sách skill sau bước bootstrap.
- **Invariants**: Giữ nguyên các dòng khác.

> **Action**: Ghi rõ skill chỉ dùng trong repo này.

```diff
@@ -36,7 +36,7 @@ After bootstrapping once with `only-one setup`, manage your workspace directly i
 - **`/only-one-doctor`**: Run read-only health & security audits (redacted secret scan, skills drift, 15 hooks, archive lint) and apply approved fixes.
 - **SDLC Workflow Skills**: `/only-one-idea`, `/only-one-plan`, `/only-one-apply`, `/only-one-debug`, `/only-one-review`, `/only-one-flash`, `/only-one-clean`, `/only-one-pr-git`, `/only-one-publish`.
 - **`/only-one-note`**: Save a skill bug, improvement, ESLint rule idea, or trending skill from any project to `~/.only-one/notes/`.
-- **`/only-one-evolve`**: Review those notes against the `only-one-cli` source and apply the upgrades you select.
+- **`/only-one-evolve`** *(this repository only, not installed by `setup`)*: Review those notes against the `only-one-cli` source and apply the upgrades you select.
 
 ## Public CLI Commands (5 Commands)
 
```
