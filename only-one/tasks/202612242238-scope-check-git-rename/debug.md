---
status: fixed
slug: scope-check-git-rename
created_at: 2026-12-24T22:38:00+07:00
started_at: 2026-12-24 22:40:22
completed_at: 2026-12-24
reproduction_test: npx vitest run test/skills/check-scope-alignment.test.ts test/skills/applyCloseOutGate.test.ts
pr_url: ~
branch: ~
apply_mode: current-branch
depends_on: []
---

# Debug: Báo nhầm scope drift khi đổi tên file bằng `git mv`

> **Phụ thuộc (`depends_on`)**: Không
>
> **Chế độ Apply (`apply_mode`)**: `current-branch` *(Mặc định; đổi nếu cần)*
> - [x] `current-branch` — Apply trực tiếp trên nhánh hiện tại (dùng Baseline Snapshot)
> - [ ] `worktree-auto-merge` — Worktree riêng + tự động merge và dọn khi 100% test PASS
> - [ ] `worktree-no-merge` — Worktree riêng + tự động mở PR tiếng Việt
> - [ ] `new-branch` — Tạo nhánh `task/<slug>` ngay tại chỗ

## Section 1. Diagnosis & Directory Structure Changes

### Symptom (Triệu chứng)
- **Thực tế**: `close-out.ts` báo `scope drift` dù mọi file đổi tên đều có trong `plan.md`.
- **Kỳ vọng**: Block `[RENAME]` khớp với file đã chuyển bằng `git mv`.
- **Phạm vi ảnh hưởng**: Mọi task có đổi tên file, hoặc có đường dẫn chứa dấu tiếng Việt hay khoảng trắng.

### Reproduction (Tái hiện lỗi)
- **Điều kiện kích hoạt**: Chạy `git mv docs/a.md docs/new/a.md`, plan ghi `[RENAME]` `docs/new/a.md`.
- **Red Test**: TC-01, TC-02, TC-03, TC-04 và TC-06.
- **Lệnh chạy**: `npx vitest run test/skills/check-scope-alignment.test.ts test/skills/applyCloseOutGate.test.ts`.
- **Kết quả Red**: 5 failed, 16 passed, với logic đọc git hiện tại.

### Evidence (Bằng chứng thực nghiệm)
- **Task thật**: `cii-tms-fe/only-one/tasks/202612242223-unify-docs-layout` có 14 file đổi tên đã stage.
- **Kết quả hiện tại**: Cả 14 file bị báo ở `unexpectedFiles` và `missingFiles`.
- **Dữ liệu git**: `git status --porcelain` in `R  old -> new` trên cùng một dòng.
- **Đường dẫn có dấu**: Git in `"a/t\303\240i li\341\273\207u.md"` thay cho `a/tài liệu.md`.
- **Lỗ hổng kèm theo**: `runFormatGate` trả về `SKIPPED` với chuỗi `old -> new`. File đổi tên không được kiểm tra định dạng.
- **Vị trí lỗi**: Khối CLI trong `check-scope-alignment.ts` và `getGitChangedFiles` trong `close-out.ts`.

### Root Cause (Nguyên nhân gốc rễ)
- **Nguyên nhân cơ học**: Cả hai nơi dùng `line.slice(3)` và coi phần còn lại là một đường dẫn.
- **Cơ chế kích hoạt**: Dòng đổi tên chứa hai đường dẫn; dòng có ký tự đặc biệt chứa đường dẫn đã mã hoá.
- **Ràng buộc bị vi phạm**: `checkScopeAlignment` cần đường dẫn thật để so với `plan.md`.

### Hypotheses Rejected (Giả thuyết đã bác bỏ)
- **Do `plan.md` ghi sai**: Bác bỏ. Bản vá cho `aligned: true` trên chính plan đó, không sửa gì.
- **Chỉ cần tách phần sau `->`**: Bác bỏ. Cách này bỏ mất file cũ và vẫn sai với đường dẫn có dấu.

### Fix Constraints (Ràng buộc khi vá lỗi)
- Giữ Fail-Closed: chỉ bỏ qua file cũ khi file đích có block `[RENAME]`.
- Vẫn báo drift khi đổi tên một file ngoài plan.
- Giữ hợp lệ plan ghi thành cặp `[DELETE]` và `[NEW]`.
- Không phụ thuộc cấu hình `status.renames` của người dùng.
- Ngoài phạm vi: `mv` thường không stage. Git không ghép cặp được, nên file cũ vẫn bị báo drift.

### Defect Call Trace / State Divergence Flow
```mermaid
sequenceDiagram
    participant Apply as only-one-apply
    participant CloseOut as close-out.ts
    participant Git as git status
    participant Scope as checkScopeAlignment
    Apply->>CloseOut: Chốt task có RENAME
    CloseOut->>Git: Đọc file đã đổi
    Git-->>CloseOut: Một dòng chứa file cũ và file mới
    CloseOut->>Scope: Truyền nguyên chuỗi như một đường dẫn
    Scope--xCloseOut: Không khớp plan, báo scope drift
```

### Directory Structure Changes
```text
.
├── test/skills/
│   ├── [MODIFY] check-scope-alignment.test.ts      # TC-01 đến TC-05
│   └── [MODIFY] applyCloseOutGate.test.ts          # TC-06
└── assets/agents/skills/
    ├── [MODIFY] index.ts                           # only-one-apply 0.0.21
    └── only-one-apply/scripts/
        ├── [MODIFY] check-scope-alignment.ts       # Đọc git đúng cách, hiểu đổi tên
        └── [MODIFY] close-out.ts                   # Dùng chung readGitChanges
```

## Section 2. Defect User Story & Reproduction Scenarios

### Story 1: Chốt được task có đổi tên file [BUGFIX]
- **User Story**: Là người dùng `/only-one-apply`, tôi muốn chốt task có `git mv` mà không bị báo nhầm.
- **Actual Defect Scenario**: Agent chạy `git mv`, `close-out.ts` báo drift và task dừng ở bước cuối.
  - *Test*: TC-01, TC-02, TC-03, TC-06
  - *Serving Files*:
    - `[MODIFY]` `test/skills/check-scope-alignment.test.ts`
    - `[MODIFY]` `test/skills/applyCloseOutGate.test.ts`
- **Expected Acceptance Scenario**: Task đúng plan thì chốt được. File ngoài plan vẫn bị chặn.
  - *Test*: TC-04, TC-05
  - *Serving Files*:
    - `[MODIFY]` `assets/agents/skills/only-one-apply/scripts/check-scope-alignment.ts`
    - `[MODIFY]` `assets/agents/skills/only-one-apply/scripts/close-out.ts`

```mermaid
flowchart LR
    renamed["Git báo cặp file cũ và mới"] --> planned{"File đích có block RENAME?"}
    planned -->|"Có"| pass["Khớp plan"]
    planned -->|"Không"| drift["Báo scope drift"]
```

## Section 3. Test Cases & Verification Matrix

### 3.1. Defect & Invariant Traceability Matrix
| Tiêu chí Lỗi / Invariant | Mô tả Tái hiện / Ràng buộc | Test Cases / Tasks Đáp ứng | Trạng thái |
| :--- | :--- | :--- | :---: |
| **`DEF-1`** | `git mv` bị báo drift | `TC-01`, `TC-03`, `TC-06`, Task 1–4 | 🟢 100% Phủ |
| **`DEF-2`** | Đường dẫn có dấu hoặc khoảng trắng bị báo drift | `TC-02`, Task 1, 3 | 🟢 100% Phủ |
| **`INV-1`** | Đổi tên ngoài plan vẫn bị chặn | `TC-04`, `TC-05`, Task 1, 3 | 🟢 100% Phủ |

### 3.2. Test Case Specification Matrix
| Test ID | Defect Ref | Story / Module | Tên Test Case (`it / test`) | Điều kiện / Dữ liệu đầu vào | Kết quả kỳ vọng (Assertions) | Loại test | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :---: |
| `TC-01` | `DEF-1` | Story 1 | `khớp plan khi git mv file có block [RENAME]` | `git mv`, plan chỉ ghi file mới | `aligned: true` | Integration | `[x]` |
| `TC-02` | `DEF-2` | Story 1 | `khớp plan khi file có dấu tiếng Việt và khoảng trắng` | Sửa `docs/tài liệu.md` | `aligned: true` | Integration | `[x]` |
| `TC-03` | `DEF-1` | Story 1 | `khớp plan khi ghi thành cặp [DELETE] và [NEW]` | `git mv`, plan ghi cả hai file | `aligned: true` | Integration | `[x]` |
| `TC-04` | `INV-1` | Story 1 | `vẫn báo drift khi plan không ghi [RENAME] cho file đích` | Đổi tên thêm file ngoài plan | `unexpectedFiles` chứa file ngoài plan | Integration | `[x]` |
| `TC-05` | `INV-1` | Story 1 | `vẫn báo drift file cũ khi đổi tên bằng mv thường` | `mv` không stage | `unexpectedFiles` là file cũ | Integration | `[x]` |
| `TC-06` | `DEF-1` | Story 1 | `closes out a [RENAME] task moved with git mv` | Chạy cả cổng `runCloseOutGate` | `ok: true` | Integration | `[x]` |

### Automated Test Execution Commands
- `npx vitest run test/skills/check-scope-alignment.test.ts test/skills/applyCloseOutGate.test.ts test/skills/applyLintGate.test.ts` — kỳ vọng 33 passed.
- `npx vitest run test/skills test/core/assets test/core/skill-registry.test.ts test/core/skill-sdlc-scripts.test.ts` — kỳ vọng 218 passed; 8 lỗi có sẵn từ trước không đổi.
- `npx eslint assets/agents/skills/index.ts assets/agents/skills/only-one-apply/scripts/check-scope-alignment.ts assets/agents/skills/only-one-apply/scripts/close-out.ts test/skills/applyCloseOutGate.test.ts test/skills/check-scope-alignment.test.ts`
- `npx prettier --check assets/agents/skills/index.ts assets/agents/skills/only-one-apply/scripts/check-scope-alignment.ts assets/agents/skills/only-one-apply/scripts/close-out.ts test/skills/applyCloseOutGate.test.ts test/skills/check-scope-alignment.test.ts`

### Kết quả sau khi apply
- **Bằng chứng**: [evidence.md](evidence.md)
- **Test mục tiêu**: 6 ca Red trước khi vá, 33/33 passed sau khi vá.
- **Toàn bộ test**: 674 passed, 15 failed, 4 skipped; cả 15 ca đều có sẵn từ trước.
- **Task thật dựng lại**: Script cũ báo nhầm 14 file, script mới báo `aligned: true`.

### Kết quả thử bản vá trên bản sao repo
- **Test mục tiêu**: 33/33 passed.
- **Bộ test liên quan**: Trước vá 212 passed, 8 failed. Sau vá 218 passed, cùng 8 ca failed.
- **Task thật**: Script đã vá trả về `aligned: true` trên `cii-tms-fe`.
- **ESLint, Prettier, `tsc`**: Đều sạch.

## Section 4. File Changes

### 1. `[MODIFY]` `test/skills/check-scope-alignment.test.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `1 (Track QA)`
- **Depends On**: None.
- **Context**: Test hiện tại tự truyền danh sách file nên không chạy qua phần đọc git.
- **Target Symbols / AST Seams**: `describe('đọc thay đổi từ git')`.
- **Invariants**: Giữ nguyên các ca test đang có.

> **Action**: Thêm TC-01 đến TC-05 chạy trên repo git tạm.

**Test checklist**
- [x] Đã tái sử dụng `tempDirs` có sẵn.
- [x] Test chỉ bao phủ hành vi lỗi cần vá.
- **Decision**: Dùng git thật để khoá đúng định dạng đầu ra.
- **Rejected alternative**: Giả lập chuỗi `git status`; test sẽ lặp lại giả định sai của code.

```diff
@@ -1,4 +1,5 @@
-import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
+import { execFileSync } from 'node:child_process';
+import { mkdirSync, mkdtempSync, renameSync, rmSync, writeFileSync } from 'node:fs';
 import { tmpdir } from 'node:os';
 import { join } from 'node:path';
 
@@ -7,6 +8,7 @@ import {
     checkScopeAlignment,
     clearBaselineSnapshot,
     computeSessionDelta,
+    readGitChanges,
 } from '@assets/skills/only-one-apply/scripts/check-scope-alignment.js';
 import { afterEach, describe, expect, it } from 'vitest';
 
@@ -67,4 +69,56 @@ describe('only-one-apply Scope Alignment Checker', () => {
         clearBaselineSnapshot(dir, taskKey);
         expect(delta.sort()).toEqual(['mutated.ts', 'new.ts']);
     });
+
+    describe('đọc thay đổi từ git', () => {
+        const RENAME_PLAN = '### 1. `[RENAME]` `docs/new/a.md`';
+
+        const createRepo = (files: string[]) => {
+            const dir = mkdtempSync(join(tmpdir(), 'only-one-scope-git-'));
+            tempDirs.push(dir);
+            const git = (...args: string[]) => execFileSync('git', args, { cwd: dir, stdio: 'ignore' });
+            mkdirSync(join(dir, 'docs/new'), { recursive: true });
+            for (const file of files) writeFileSync(join(dir, file), `${file}\n`.repeat(20), 'utf8');
+            git('init');
+            git('add', '.');
+            git('-c', 'user.name=t', '-c', 'user.email=t@example.com', '-c', 'commit.gpgsign=false', 'commit', '--no-verify', '-m', 'base');
+            return { dir, git };
+        };
+        const check = (plan: string, dir: string) => {
+            const { files, renames } = readGitChanges(dir);
+            return checkScopeAlignment(plan, files, renames);
+        };
+
+        it('TC-01: khớp plan khi git mv file có block [RENAME]', () => {
+            const { dir, git } = createRepo(['docs/a.md']);
+            git('mv', 'docs/a.md', 'docs/new/a.md');
+            expect(check(RENAME_PLAN, dir)).toMatchObject({ aligned: true, unexpectedFiles: [], missingFiles: [] });
+        });
+
+        it('TC-02: khớp plan khi file có dấu tiếng Việt và khoảng trắng', () => {
+            const { dir } = createRepo(['docs/tài liệu.md']);
+            writeFileSync(join(dir, 'docs/tài liệu.md'), 'changed', 'utf8');
+            expect(check('### 1. `[MODIFY]` `docs/tài liệu.md`', dir).aligned).toBe(true);
+        });
+
+        it('TC-03: khớp plan khi ghi thành cặp [DELETE] và [NEW]', () => {
+            const { dir, git } = createRepo(['docs/a.md']);
+            git('mv', 'docs/a.md', 'docs/new/a.md');
+            expect(check('### 1. `[DELETE]` `docs/a.md`\n### 2. `[NEW]` `docs/new/a.md`', dir).aligned).toBe(true);
+        });
+
+        it('TC-04: vẫn báo drift khi plan không ghi [RENAME] cho file đích', () => {
+            const { dir, git } = createRepo(['docs/a.md', 'docs/b.md']);
+            git('mv', 'docs/a.md', 'docs/new/a.md');
+            git('mv', 'docs/b.md', 'docs/new/b.md');
+            expect(check(RENAME_PLAN, dir).unexpectedFiles.sort()).toEqual(['docs/b.md', 'docs/new/b.md']);
+            expect(check('### 1. `[NEW]` `docs/new/a.md`', dir).unexpectedFiles).toContain('docs/a.md');
+        });
+
+        it('TC-05: vẫn báo drift file cũ khi đổi tên bằng mv thường', () => {
+            const { dir } = createRepo(['docs/a.md']);
+            renameSync(join(dir, 'docs/a.md'), join(dir, 'docs/new/a.md'));
+            expect(check(RENAME_PLAN, dir)).toMatchObject({ unexpectedFiles: ['docs/a.md'], missingFiles: [] });
+        });
+    });
 });
```

### 2. `[MODIFY]` `test/skills/applyCloseOutGate.test.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `1 (Track QA)`
- **Depends On**: None.
- **Context**: Chưa có test nào để `runCloseOutGate` tự đọc thay đổi từ git.
- **Target Symbols / AST Seams**: `it('TC-06: closes out a [RENAME] task moved with git mv')`.
- **Invariants**: Giữ nguyên các ca test đang có.

> **Action**: Thêm TC-06 cho toàn bộ cổng chốt.

**Test checklist**
- [x] Đã tái sử dụng `planPath` và `tempDir` có sẵn.
- **Decision**: Mở rộng file test hiện có của cổng chốt.
- **Rejected alternative**: Chỉ test hàm đọc git; sẽ bỏ sót chỗ nối trong `close-out.ts`.

```diff
@@ -1,3 +1,4 @@
+import { execFileSync } from 'node:child_process';
 import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
 import { tmpdir } from 'node:os';
 import { join } from 'node:path';
@@ -99,6 +100,26 @@ describe('Apply Atomic Close-Out Gate & Hybrid Token Collector', () => {
         expect(readFileSync(planPath, 'utf8')).toContain('status: in-progress');
     });
 
+    it('TC-06: closes out a [RENAME] task moved with git mv', () => {
+        const git = (...args: string[]) => execFileSync('git', args, { cwd: tempDir, stdio: 'ignore' });
+        writeFileSync(planPath, readFileSync(planPath, 'utf8').replace('`[MODIFY]` `src/index.ts`', '`[RENAME]` `src/new.ts`'), 'utf8');
+        mkdirSync(join(tempDir, 'src'));
+        writeFileSync(join(tempDir, 'src/old.ts'), 'export const value = 1;\n', 'utf8');
+        git('init');
+        git('add', '.');
+        git('-c', 'user.name=t', '-c', 'user.email=t@example.com', '-c', 'commit.gpgsign=false', 'commit', '--no-verify', '-m', 'base');
+        git('mv', 'src/old.ts', 'src/new.ts');
+
+        const result = runCloseOutGate({
+            baseDir: tempDir,
+            taskRef: tsFolder,
+            testSuite: { total: 1, passed: 1, failed: 0, status: 'PASS', duration: '0.1s', command: 'npm test' },
+        });
+
+        expect(result.error).toBeUndefined();
+        expect(result.ok).toBe(true);
+    });
+
     it('preserves original CRLF line endings when updating plan.md atomically', () => {
         updatePlanDocumentAtomically(planPath, { completedAt: '2026-12-14', evidenceLink: 'file:///tmp/evidence.md' });
         const updated = readFileSync(planPath, 'utf8');
```

### 3. `[MODIFY]` `assets/agents/skills/only-one-apply/scripts/check-scope-alignment.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Depends On**: ### 1.
- **Context**: Khối CLI cắt dòng `git status` và coi `old -> new` là một đường dẫn.
- **Target Symbols / AST Seams**: `readGitChanges`, `checkScopeAlignment`.
- **Invariants**: Tham số `renames` là tuỳ chọn; lời gọi hai tham số giữ nguyên hành vi.

> **Action**: Đọc `git status -z --renames`, rồi chấp nhận file cũ khi file đích có block `[RENAME]`.

**Ponytail checklist**
- [x] Bắt buộc theo nguyên nhân gốc đã chứng minh.
- [x] Diff tối thiểu, không thêm phụ thuộc.
- **Decision**: Dùng `-z` của git, xử lý cả đổi tên lẫn ký tự đặc biệt.
- **Rejected alternative**: Tách chuỗi theo ` -> `; vẫn sai với đường dẫn bị git mã hoá.

```diff
@@ -11,6 +11,12 @@ export interface ScopeAlignmentResult {
     missingFiles: string[];
 }
 
+export interface GitChanges {
+    files: string[];
+    /** Maps each rename source to its destination. */
+    renames: Record<string, string>;
+}
+
 export interface BaselineSnapshot {
     createdAt: string;
     files: Record<string, string>;
@@ -41,6 +47,24 @@ export function stripFencedCodeBlocks(content: string): string {
     return output.join('\n');
 }
 
+export function readGitChanges(cwd: string): GitChanges {
+    // -z keeps paths unquoted and puts a rename source in its own entry after the destination.
+    const args = ['status', '--porcelain', '-z', '--renames', '-uall'];
+    const entries = execFileSync('git', args, { cwd, encoding: 'utf8' }).split('\0').filter(Boolean);
+    const files: string[] = [];
+    const renames: Record<string, string> = {};
+    for (let i = 0; i < entries.length; i++) {
+        const file = entries[i].slice(3);
+        files.push(file);
+        if (entries[i].slice(0, 2).includes('R')) {
+            const source = entries[++i];
+            files.push(source);
+            renames[source] = file;
+        }
+    }
+    return { files, renames };
+}
+
 function hashFile(baseDir: string, relPath: string): string {
     const abs = join(baseDir, relPath);
     if (!existsSync(abs)) return 'DELETED';
@@ -102,18 +126,24 @@ export function clearBaselineSnapshot(baseDir: string, taskKey: string): void {
     if (existsSync(file)) rmSync(file, { force: true });
 }
 
-export function checkScopeAlignment(planContent: string, actualChangedFiles: string[]): ScopeAlignmentResult {
+export function checkScopeAlignment(
+    planContent: string,
+    actualChangedFiles: string[],
+    renames: Record<string, string> = {},
+): ScopeAlignmentResult {
     const taskBlockRegex = /^### \d+\.\s*`?\[(NEW|MODIFY|DELETE|RENAME)\]`?\s*`?([^`\r\n]+)`?/gm;
     const cleanContent = stripFencedCodeBlocks(planContent);
     const plannedSet = new Set<string>();
+    const renameTargets = new Set<string>();
     for (const match of cleanContent.matchAll(taskBlockRegex)) {
         plannedSet.add(normalizePath(match[2]));
+        if (match[1] === 'RENAME') renameTargets.add(normalizePath(match[2]));
     }
 
     const actualSet = new Set(actualChangedFiles.map(normalizePath).filter((p) => Boolean(p) && !p.startsWith('only-one/tasks/')));
 
     const plannedFiles = [...plannedSet];
-    const unexpectedFiles = [...actualSet].filter((file) => !plannedSet.has(file));
+    const unexpectedFiles = [...actualSet].filter((file) => !plannedSet.has(file) && !renameTargets.has(renames[file]));
     const missingFiles = plannedFiles.filter((file) => !actualSet.has(file));
 
     return {
@@ -126,11 +156,7 @@ export function checkScopeAlignment(planContent: string, actualChangedFiles: str
 
 if (process.argv[1] && resolve(process.argv[1]) === resolve(import.meta.filename || '')) {
     const args = process.argv.slice(2);
-    const rawDiff = execFileSync('git', ['status', '--porcelain', '-uall'], { encoding: 'utf8' });
-    const changed = rawDiff
-        .split(/\r?\n/)
-        .map((line) => line.slice(3).trim())
-        .filter(Boolean);
+    const { files: changed, renames } = readGitChanges(process.cwd());
 
     const capIdx = args.indexOf('--capture-baseline');
     if (capIdx !== -1 && args[capIdx + 1]) {
@@ -146,7 +172,7 @@ if (process.argv[1] && resolve(process.argv[1]) === resolve(import.meta.filename
     }
     const baseIdx = args.indexOf('--baseline');
     const effectiveChanged = baseIdx !== -1 && args[baseIdx + 1] ? computeSessionDelta(process.cwd(), args[baseIdx + 1], changed) : changed;
-    const result = checkScopeAlignment(readFileSync(planPath, 'utf8'), effectiveChanged);
+    const result = checkScopeAlignment(readFileSync(planPath, 'utf8'), effectiveChanged, renames);
     console.log(JSON.stringify(result, null, 2));
     if (!result.aligned) process.exit(1);
 }
```

### 4. `[MODIFY]` `assets/agents/skills/only-one-apply/scripts/close-out.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Depends On**: ### 2, ### 3.
- **Context**: `getGitChangedFiles` lặp lại đúng cách cắt dòng bị lỗi.
- **Target Symbols / AST Seams**: `getGitChanges`, `runCloseOutGate`.
- **Invariants**: Khi git lỗi, danh sách rỗng và cổng vẫn chặn vì thiếu file trong plan.

> **Action**: Dùng chung `readGitChanges` và truyền `renames` vào bước kiểm tra scope.

**Ponytail checklist**
- [x] Xoá logic trùng lặp thay vì vá hai nơi.
- **Decision**: Tái sử dụng `readGitChanges` từ Task 3.
- **Rejected alternative**: Vá riêng từng bản sao; hai nơi có thể lệch nhau lần nữa.

```diff
@@ -1,4 +1,3 @@
-import { execFileSync } from 'node:child_process';
 import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
 import { homedir } from 'node:os';
 import { dirname, join, resolve } from 'node:path';
@@ -7,7 +6,14 @@ import { dirname, join, resolve } from 'node:path';
 import { loadLatestSessionMetrics } from '../../../hooks/lib/hook-core.mjs';
 import type { ConceptCriterion, ImageArtifact, RuntimeSanityCheck, TokenUsageSummary } from './aggregate-evidence.js';
 import { extractPlannedTestsFromPlan, resolveTaskDir, saveEvidenceDoc } from './aggregate-evidence.js';
-import { checkScopeAlignment, clearBaselineSnapshot, computeSessionDelta, readBaselineCreatedAt } from './check-scope-alignment.js';
+import type { GitChanges } from './check-scope-alignment.js';
+import {
+    checkScopeAlignment,
+    clearBaselineSnapshot,
+    computeSessionDelta,
+    readBaselineCreatedAt,
+    readGitChanges,
+} from './check-scope-alignment.js';
 import { isLintCompanion, runFormatGate, runLintGate } from './lint-gate.js';
 
 export interface HookSessionMetrics {
@@ -288,15 +294,11 @@ export function updatePlanDocumentAtomically(
     writeFileSync(planPath, finalContent, 'utf8');
 }
 
-function getGitChangedFiles(cwd: string): string[] {
+function getGitChanges(cwd: string): GitChanges {
     try {
-        const rawDiff = execFileSync('git', ['status', '--porcelain', '-uall'], { cwd, encoding: 'utf8' });
-        return rawDiff
-            .split(/\r?\n/)
-            .map((line) => line.slice(3).trim())
-            .filter(Boolean);
+        return readGitChanges(cwd);
     } catch {
-        return [];
+        return { files: [], renames: {} };
     }
 }
 
@@ -325,12 +327,11 @@ export function runCloseOutGate(options: CloseOutOptions): CloseOutResult {
         };
     }
 
-    const changedFiles = options.dryRun
-        ? []
-        : computeSessionDelta(baseDir, resolved.folderName, options.actualChangedFiles ?? getGitChangedFiles(baseDir));
+    const changes = options.actualChangedFiles ? { files: options.actualChangedFiles, renames: {} } : getGitChanges(baseDir);
+    const changedFiles = options.dryRun ? [] : computeSessionDelta(baseDir, resolved.folderName, changes.files);
 
     if (!options.skipScopeCheck && !options.dryRun) {
-        const scope = checkScopeAlignment(readFileSync(planPath, 'utf8'), changedFiles);
+        const scope = checkScopeAlignment(readFileSync(planPath, 'utf8'), changedFiles, changes.renames);
         const companions = new Set((options.lintCompanions ?? []).map((file) => file.replace(/\\/g, '/').replace(/^\.\//, '').trim()));
         const unexpectedFiles = scope.unexpectedFiles.filter(
             (file) => !companions.has(file) || !isLintCompanion(baseDir, file, scope.plannedFiles),
```

### 5. `[MODIFY]` `assets/agents/skills/index.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Depends On**: ### 3, ### 4.
- **Context**: `only-one-apply` đổi nội dung nên cần phiên bản mới.
- **Target Symbols / AST Seams**: `SKILLS`, mục `only-one-apply`.
- **Invariants**: Không đổi phiên bản skill khác.

> **Action**: Nâng `only-one-apply` lên `0.0.21`.

**Ponytail checklist**
- [x] Chỉ đổi một dòng phiên bản.
- **Decision**: Theo luật CORE-004, đổi nội dung asset thì nâng phiên bản.
- **Rejected alternative**: Giữ phiên bản cũ; máy đã cài sẽ không nhận ra bản mới.

```diff
@@ -323,7 +323,7 @@ export const SKILLS: SkillManifest[] = [
     },
     {
         name: 'only-one-apply',
-        version: '0.0.20',
+        version: '0.0.21',
         description:
             'Implement tasks from an approved plan.md, debug.md, or selected findings in review.md with dependency-ordered verification.',
         sourceType: 'local',
```
