---
status: fixed
slug: debug-close-out-ignored-files
created_at: 2026-12-25T22:16:25+07:00
started_at: ~
completed_at: 2026-12-25
reproduction_test: npx vitest run test/skills/applyCloseOutGate.test.ts test/hooks/pre-tool-dispatcher.test.ts
pr_url: ~
branch: ~
apply_mode: current-branch
depends_on: []
---

# Debug: close-out.ts báo thiếu file bị .gitignore và che lỗi lint

> **Phụ thuộc (`depends_on`)**: Không
>
> **Chế độ Apply (`apply_mode`)**: `current-branch`
> - [x] `current-branch` — Apply trực tiếp trên nhánh hiện tại (dùng Baseline Snapshot)
> - [ ] `worktree-auto-merge` — Worktree riêng + tự động merge và dọn khi 100% test PASS
> - [ ] `worktree-no-merge` — Worktree riêng + tự động mở PR
> - [ ] `new-branch` — Tạo nhánh `task/<slug>` ngay tại chỗ

## Section 1. Diagnosis & Directory Structure Changes

### Symptom (Triệu chứng)
- **Thực tế**: `close-out.ts` báo `missing` cho 2 file `scripts/bank-survey/**`, dù cả hai đã được sửa.
- **Kỳ vọng**: Cổng scope công nhận file trong plan đã xử lý, kể cả khi git bỏ qua file đó.
- **Lỗi lint bị che**: Cổng scope fail trước, nên agent không nhận được lỗi lint và dừng sớm.
- **Evidence viết tay**: Agent tự viết `evidence.md`, đổi `status: done`, và hook cho qua.
- **Phạm vi ảnh hưởng**: Mọi plan có file bị `.gitignore`. Agent không thể chốt task hợp lệ.

### Reproduction (Tái hiện lỗi)
- **Điều kiện kích hoạt**: `plan.md` có file nằm trong thư mục bị `.gitignore`.
- **Red Test**: `TC-01`, `TC-02`, `TC-07` trong `test/skills/applyCloseOutGate.test.ts`; `TC-08` trong `test/hooks/pre-tool-dispatcher.test.ts`.
- **Lệnh chạy**: `npx vitest run test/skills/applyCloseOutGate.test.ts test/hooks/pre-tool-dispatcher.test.ts`.

### Evidence (Bằng chứng thực nghiệm)
- **Red**: 3 ca `TC-01`, `TC-02` đỏ với logic hiện tại; 20 ca còn lại xanh.
- **Task thật**: `git check-ignore -v` trả về `.gitignore:43:/scripts/` cho cả 2 file. Hai file có giờ sửa 22:05, sau baseline 22:04.
- **Red bổ sung**: `TC-07` và `TC-08` đỏ với logic hiện tại; 58 ca còn lại xanh.
- **Log Antigravity**: Agent chạy ESLint một lần, sửa một phần, rồi gọi `close-out.ts`. Kết quả chỉ có lỗi scope.
- **Evidence viết tay**: File của task `slim-bank-tables` không có frontmatter của `generateEvidenceReport`.
- **Sau bản vá**: 205 test xanh trong `test/skills` và `test/hooks`. 6 test đỏ còn lại đã đỏ sẵn trên HEAD.
- **Vị trí lỗi**: `readGitChanges` chạy `git status --porcelain -uall`; lệnh này không liệt kê file bị ignore.
- **Bản cài**: Script và hook trong `~/.gemini/config` giống hệt bản nguồn.
- **Thử bản vá**: Trên bản sao, `check-scope-alignment.ts` trả về `aligned: true` cho task `slim-bank-tables`.

### Root Cause (Nguyên nhân gốc rễ)
- **Nguyên nhân cơ học**: `checkScopeAlignment` coi mọi file trong plan vắng mặt ở `git status` là chưa làm.
- **Cơ chế kích hoạt**: Git ẩn file bị ignore, nên file đó luôn rơi vào `missingFiles`.
- **Ràng buộc bị vi phạm**: "Git không thấy thay đổi" không đồng nghĩa với "file chưa được sửa".
- **Che lỗi**: `runCloseOutGate` return ở cổng fail đầu tiên, nên cổng Test, Lint và Format không chạy.
- **Hook lỏng**: `checkStagedTaskCloseOut` chỉ kiểm tra `evidence.md` tồn tại, không kiểm tra nguồn gốc.
- **Lỗi dây chuyền**: Scope fail nên không có `evidence.md`. `plan.md` giữ `planned`. Hook chặn commit đúng thiết kế.

### Hypotheses Rejected (Giả thuyết đã bác bỏ)
- **Bản cài trên Antigravity bị cũ**: `cmp` cho kết quả giống nhau ở 3 script và hook.
- **Hook gây ra lần chặn commit này**: Hook chặn đúng thiết kế. Hook chỉ kiểm tra commit message, `status` và `evidence.md`. Hook không chạy ESLint hay scope.

### Fix Constraints (Ràng buộc khi vá lỗi)
- Vẫn báo `missing` khi file bị ignore chưa được xử lý.
- Không dùng `--skip-scope-check`, vì cờ này tắt toàn bộ cổng scope.
- Baseline cũ chưa có hash của file bị ignore. Với baseline đó, cổng chỉ kiểm tra file tồn tại.
- Không chạy lint trên file `unexpected`, vì file đó có thể thuộc phiên khác.
- Hook nhận diện frontmatter chuẩn. Cách này chặn việc viết tay thông thường, không chống giả mạo cố ý.
- Ngoài phạm vi: lỗi ESLint của `cii-tms-be` là lỗi code riêng, phải sửa tại repo đó.

### Defect Call Trace / State Divergence Flow
```mermaid
sequenceDiagram
    participant Agent
    participant CloseOut as "close-out.ts"
    participant Git
    participant Hook as "pre-commit-quality"
    Agent->>CloseOut: Chốt task có file scripts bị ignore
    CloseOut->>Git: git status --porcelain -uall
    Git-->>CloseOut: Danh sách thiếu file bị ignore
    CloseOut--xAgent: missing, không sinh evidence.md
    Agent->>Hook: git commit, plan.md còn planned
    Hook--xAgent: Chặn commit
```

### Directory Structure Changes
```text
.
├── assets/agents/
│   ├── hooks/
│   │   └── [MODIFY] pre-tool-dispatcher.mjs
│   └── skills/only-one-apply/
│       ├── [MODIFY] SKILL.md
│       └── scripts/
│           ├── [MODIFY] check-scope-alignment.ts
│           └── [MODIFY] close-out.ts
└── test/
    ├── hooks/
    │   └── [MODIFY] pre-tool-dispatcher.test.ts
    └── skills/
        └── [MODIFY] applyCloseOutGate.test.ts
```

## Section 2. Defect User Story & Reproduction Scenarios

### Story 1: Chốt task có file bị .gitignore [BUGFIX]
- **User Story**: Là người dùng, tôi không chốt được task khi plan có file bị `.gitignore`.
- **Actual Defect Scenario**: File đã sửa nhưng `close-out.ts` vẫn báo `missing`.
  - *Test trường hợp: Kiểm tra chốt task với file bị ignore (TC-01, TC-02)*
  - *Serving Files*:
    - `[TEST]` `test/skills/applyCloseOutGate.test.ts`
    - `[MODIFY]` `assets/agents/skills/only-one-apply/scripts/check-scope-alignment.ts`
- **Expected Acceptance Scenario**: File đã xử lý thì qua cổng; file chưa xử lý vẫn bị báo.
  - *Test trường hợp: Kiểm tra cổng vẫn chặn file chưa xử lý (TC-03)*
  - *Serving Files*:
    - `[MODIFY]` `assets/agents/skills/only-one-apply/scripts/close-out.ts`

### Story 2: Cổng chốt báo đủ lỗi và chặn evidence viết tay [BUGFIX]
- **User Story**: Là người dùng, tôi thấy agent bỏ dở lỗi lint và tự viết `evidence.md`.
- **Actual Defect Scenario**: `close-out.ts` chỉ báo lỗi scope; hook chấp nhận mọi `evidence.md`.
  - *Test trường hợp: Kiểm tra báo đủ lỗi và chặn evidence viết tay (TC-07, TC-08)*
  - *Serving Files*:
    - `[TEST]` `test/skills/applyCloseOutGate.test.ts`
    - `[TEST]` `test/hooks/pre-tool-dispatcher.test.ts`
- **Expected Acceptance Scenario**: Agent nhận mọi lỗi trong một lần chạy và phải chạy lại cổng.
  - *Test trường hợp: Kiểm tra hành vi đúng sau khi vá (TC-07, TC-08)*
  - *Serving Files*:
    - `[MODIFY]` `assets/agents/skills/only-one-apply/scripts/close-out.ts`
    - `[MODIFY]` `assets/agents/hooks/pre-tool-dispatcher.mjs`
    - `[MODIFY]` `assets/agents/skills/only-one-apply/SKILL.md`

## Section 3. Test Cases & Verification Matrix

### 3.1. Defect & Invariant Traceability Matrix
| Tiêu chí Lỗi / Invariant | Mô tả Tái hiện / Ràng buộc | Test Cases / Tasks Đáp ứng | Trạng thái |
| :--- | :--- | :--- | :---: |
| **`DEF-1`** | File bị ignore đã xử lý vẫn báo `missing` | `TC-01`, `TC-02`, Task 1, 3, 4 | 🟢 100% Phủ |
| **`INV-1`** | File bị ignore chưa xử lý phải bị báo | `TC-03`, Task 1, 3 | 🟢 100% Phủ |
| **`DEF-2`** | Lỗi scope che lỗi test và lint | `TC-07`, Task 1, 4, 6 | 🟢 100% Phủ |
| **`DEF-3`** | Hook nhận `evidence.md` viết tay | `TC-08`, Task 2, 5, 6 | 🟢 100% Phủ |

### 3.2. Test Case Specification Matrix
| Test ID | Defect Ref | Story / Module | Tên Test Case (`it / test`) | Điều kiện / Dữ liệu đầu vào | Kết quả kỳ vọng (Assertions) | Loại test | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :---: |
| `TC-01` | `DEF-1` | Story 1 | `chốt được task khi file bị ignore đã được ghi` | `[NEW]`, `[MODIFY]` | `ok: true`, có `evidence.md` | Integration | `[x]` |
| `TC-02` | `DEF-1` | Story 1 | `chốt được task khi file [DELETE] bị ignore đã được xóa` | `[DELETE]` | `ok: true` | Integration | `[x]` |
| `TC-03` | `INV-1` | Story 1 | `vẫn báo missing khi file bị ignore chưa được xử lý` | Cả 3 action, không đổi file | `error` chứa `missing` | Integration | `[x]` |
| `TC-07` | `DEF-2` | Story 2 | `báo lỗi scope, test và lint trong cùng một lần chạy` | Thừa file, thiếu `--verified`, ESLint fail | `error` chứa cả 3 cổng, không có `evidence.md` | Integration | `[x]` |
| `TC-08` | `DEF-3` | Story 2 | `chặn commit khi evidence.md không do close-out.ts sinh ra` | `evidence.md` viết tay | `decision: deny` | Integration | `[x]` |

### Automated Test Execution Commands
- `npx vitest run test/skills/applyCloseOutGate.test.ts test/hooks/pre-tool-dispatcher.test.ts test/skills/check-scope-alignment.test.ts`
- `npx tsc --noEmit`
- `npx eslint test/skills/applyCloseOutGate.test.ts test/hooks/pre-tool-dispatcher.test.ts`
- `npx prettier --check test/skills/applyCloseOutGate.test.ts test/hooks/pre-tool-dispatcher.test.ts assets/agents/skills/only-one-apply/scripts/check-scope-alignment.ts assets/agents/skills/only-one-apply/scripts/close-out.ts assets/agents/hooks/pre-tool-dispatcher.mjs`

## Section 4. File Changes

### 1. `[MODIFY]` `test/skills/applyCloseOutGate.test.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `1 (Track QA)`
- **Depends On**: None.
- **Context**: Chưa có test chốt task với file bị ignore hoặc khi nhiều cổng cùng fail.
- **Target Symbols / AST Seams**: `TC-07`, `describe('file trong plan bị .gitignore')`.
- **Invariants**: Cổng phải fail khi file chưa được xử lý.

> **Action**: Thêm test tái hiện lỗi và khóa hồi quy.

**Test checklist**
- [x] Đã tái sử dụng fixture/helper hiện có.
- [x] Không lặp lại thiết lập dư thừa.
- [x] Test chỉ bao phủ hành vi lỗi cần vá.
- [x] Sử dụng bộ công cụ test sẵn có của dự án.
- **Decision**: Dùng lại `tempDir`, `planPath` và `runCloseOutGate` có sẵn.
- **Rejected alternative**: Mock git, vì mock không chứng minh được hành vi ignore thật.

```diff
diff --git a/test/skills/applyCloseOutGate.test.ts b/test/skills/applyCloseOutGate.test.ts
index 2e5587a..0e1a246 100644
--- a/test/skills/applyCloseOutGate.test.ts
+++ b/test/skills/applyCloseOutGate.test.ts
@@ -5,7 +5,7 @@ import { join } from 'node:path';
 
 import { afterEach, beforeEach, describe, expect, it } from 'vitest';
 
-import { captureBaselineSnapshot } from '../../assets/agents/skills/only-one-apply/scripts/check-scope-alignment';
+import { captureBaselineSnapshot, readScopeChanges } from '../../assets/agents/skills/only-one-apply/scripts/check-scope-alignment';
 import {
     collectHybridTokenUsage,
     parseSkippedTests,
@@ -104,6 +104,25 @@ describe('Apply Atomic Close-Out Gate & Hybrid Token Collector', () => {
         expect(readFileSync(planPath, 'utf8')).toContain('status: in-progress');
     });
 
+    it('TC-07: báo lỗi scope, test và lint trong cùng một lần chạy', () => {
+        mkdirSync(join(tempDir, 'src'));
+        writeFileSync(join(tempDir, 'eslint.config.js'), 'export default [];\n', 'utf8');
+        writeFileSync(join(tempDir, 'src/index.ts'), 'export const value = 1;\n', 'utf8');
+        const result = runCloseOutGate({
+            baseDir: tempDir,
+            taskRef: tsFolder,
+            actualChangedFiles: ['src/index.ts', 'src/unplanned.ts'],
+            testSuite: { total: 1, passed: 1, failed: 0, status: 'PASS', duration: '0.1s', command: 'npm test' },
+        });
+
+        expect(result.ok).toBe(false);
+        expect(result.error).toContain('unexpected=[src/unplanned.ts]');
+        expect(result.error).toContain('Test Gate');
+        expect(result.error).toContain('Lint Gate');
+        expect(result.error).toContain('chạy lại close-out.ts');
+        expect(existsSync(join(taskDir, 'evidence.md'))).toBe(false);
+    });
+
     it('TC-06: closes out a [RENAME] task moved with git mv', () => {
         const git = (...args: string[]) => execFileSync('git', args, { cwd: tempDir, stdio: 'ignore' });
         writeFileSync(planPath, readFileSync(planPath, 'utf8').replace('`[MODIFY]` `src/index.ts`', '`[RENAME]` `src/new.ts`'), 'utf8');
@@ -336,4 +355,49 @@ describe('Apply Atomic Close-Out Gate & Hybrid Token Collector', () => {
         expect(result.ok).toBe(true);
         expect(existsSync(join(taskDir, 'evidence.md'))).toBe(true);
     });
+
+    describe('file trong plan bị .gitignore', () => {
+        const ignoredFile = 'scripts/local.ts';
+
+        const createIgnoredRepo = (action: 'NEW' | 'MODIFY' | 'DELETE') => {
+            mkdirSync(join(tempDir, 'scripts'), { recursive: true });
+            writeFileSync(join(tempDir, '.gitignore'), '/scripts/\n', 'utf8');
+            writeFileSync(
+                planPath,
+                readFileSync(planPath, 'utf8').replace('[MODIFY]` `src/index.ts', `[${action}]\` \`${ignoredFile}`),
+                'utf8',
+            );
+            if (action !== 'NEW') writeFileSync(join(tempDir, ignoredFile), 'before', 'utf8');
+            const git = (...args: string[]) => execFileSync('git', args, { cwd: tempDir, stdio: 'ignore' });
+            git('init');
+            git('add', '.');
+            git('-c', 'user.name=t', '-c', 'user.email=t@example.com', '-c', 'commit.gpgsign=false', 'commit', '--no-verify', '-m', 'base');
+            captureBaselineSnapshot(tempDir, tsFolder, readScopeChanges(tempDir, readFileSync(planPath, 'utf8')).files);
+        };
+        const closeOut = () =>
+            runCloseOutGate({
+                baseDir: tempDir,
+                taskRef: 'sample-task',
+                verifiedTests: ['TC-01'],
+                testSuite: { total: 1, passed: 1, failed: 0, status: 'PASS', duration: '0.1s', command: 'npm test' },
+            });
+
+        it.each(['NEW', 'MODIFY'] as const)('TC-01: chốt được task khi file [%s] bị ignore đã được ghi', (action) => {
+            createIgnoredRepo(action);
+            writeFileSync(join(tempDir, ignoredFile), 'after', 'utf8');
+            expect(closeOut()).toMatchObject({ ok: true });
+            expect(existsSync(join(taskDir, 'evidence.md'))).toBe(true);
+        });
+
+        it('TC-02: chốt được task khi file [DELETE] bị ignore đã được xóa', () => {
+            createIgnoredRepo('DELETE');
+            rmSync(join(tempDir, ignoredFile));
+            expect(closeOut()).toMatchObject({ ok: true });
+        });
+
+        it.each(['NEW', 'MODIFY', 'DELETE'] as const)('TC-03: vẫn báo missing khi file [%s] bị ignore chưa được xử lý', (action) => {
+            createIgnoredRepo(action);
+            expect(closeOut().error).toContain(`missing=[${ignoredFile}]`);
+        });
+    });
 });
```

### 2. `[MODIFY]` `test/hooks/pre-tool-dispatcher.test.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `1 (Track QA)`
- **Depends On**: None.
- **Context**: Test hiện tại chấp nhận `evidence.md` có nội dung bất kỳ.
- **Target Symbols / AST Seams**: `TC-08`, fixture `evidence`.
- **Invariants**: Evidence do `generateEvidenceReport` sinh ra phải được cho qua.

> **Action**: Thêm ca chặn evidence viết tay và dùng evidence thật cho ca cho qua.

**Test checklist**
- [x] Đã tái sử dụng fixture/helper hiện có.
- [x] Không lặp lại thiết lập dư thừa.
- [x] Test chỉ bao phủ hành vi lỗi cần vá.
- [x] Sử dụng bộ công cụ test sẵn có của dự án.
- **Decision**: Gọi `generateEvidenceReport` để test hỏng ngay khi định dạng lệch với hook.
- **Rejected alternative**: Chép cứng frontmatter, vì test sẽ không phát hiện lệch định dạng.

```diff
diff --git a/test/hooks/pre-tool-dispatcher.test.ts b/test/hooks/pre-tool-dispatcher.test.ts
index 9923621..82b738f 100644
--- a/test/hooks/pre-tool-dispatcher.test.ts
+++ b/test/hooks/pre-tool-dispatcher.test.ts
@@ -7,6 +7,8 @@ import { afterEach, beforeEach, describe, expect, it } from 'vitest';
 
 import { normalizeHookPayload } from '../../assets/agents/hooks/lib/hook-core.mjs';
 import { evaluatePreToolUse } from '../../assets/agents/hooks/pre-tool-dispatcher.mjs';
+import type { EvidenceReportData } from '../../assets/agents/skills/only-one-apply/scripts/aggregate-evidence';
+import { generateEvidenceReport } from '../../assets/agents/skills/only-one-apply/scripts/aggregate-evidence';
 
 describe('PreToolUse Single-Process Dispatcher (8 Hooks)', () => {
     let tempDir: string;
@@ -177,6 +179,12 @@ describe('PreToolUse Single-Process Dispatcher (8 Hooks)', () => {
                 env: {},
             });
 
+        const evidence: EvidenceReportData = {
+            taskSlug: '20261223-demo',
+            title: 'demo',
+            testSuite: { total: 1, passed: 1, failed: 0, status: 'PASS', duration: '0.1s', command: 'npm test' },
+        };
+
         beforeEach(() => {
             git('init');
             mkdirSync(join(tempDir, 'only-one/tasks/20261223-demo'), { recursive: true });
@@ -212,10 +220,21 @@ describe('PreToolUse Single-Process Dispatcher (8 Hooks)', () => {
             expect(res.reason).toContain('evidence.md');
         });
 
+        it('TC-08: chặn commit khi evidence.md không do close-out.ts sinh ra', () => {
+            writeFileSync(join(tempDir, 'src/a.ts'), 'export const a = 1;\n');
+            writeFileSync(join(tempDir, 'only-one/tasks/20261223-demo/plan.md'), '---\nstatus: done\n---\n');
+            writeFileSync(join(tempDir, 'only-one/tasks/20261223-demo/evidence.md'), '# Verification Evidence\n\n- **Status**: `DONE`\n');
+            git('add', '.');
+
+            const res = runCommit();
+            expect(res.decision).toBe('deny');
+            expect(res.reason).toContain('không do close-out.ts sinh ra');
+        });
+
         it('cho qua commit khi plan.md ghi status: done và có evidence.md', () => {
             writeFileSync(join(tempDir, 'src/a.ts'), 'export const a = 1;\n');
             writeFileSync(join(tempDir, 'only-one/tasks/20261223-demo/plan.md'), '---\nstatus: done\n---\n');
-            writeFileSync(join(tempDir, 'only-one/tasks/20261223-demo/evidence.md'), '# Evidence\n');
+            writeFileSync(join(tempDir, 'only-one/tasks/20261223-demo/evidence.md'), generateEvidenceReport(evidence));
             git('add', '.');
 
             expect(runCommit().decision).toBe('allow');
```

### 3. `[MODIFY]` `assets/agents/skills/only-one-apply/scripts/check-scope-alignment.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Depends On**: ### 1.
- **Context**: `git status` không liệt kê file bị ignore, nên file luôn bị coi là thiếu.
- **Target Symbols / AST Seams**: `readScopeChanges`, `TASK_BLOCK_REGEX`, khối CLI.
- **Invariants**: Giữ nguyên `readGitChanges` và `checkScopeAlignment`; baseline vẫn lọc theo hash.

> **Action**: Bổ sung file trong plan bị ignore vào danh sách thay đổi và baseline.

**Ponytail checklist**
- [x] Bắt buộc theo nguyên nhân gốc đã chứng minh.
- [x] Đã rà soát mã nguồn và phụ thuộc sẵn có.
- [x] Không tạo logic trùng lặp hay mở rộng suy đoán.
- [x] Diff tối thiểu đảm bảo tính đúng đắn và an toàn.
- **Decision**: Dùng `git check-ignore` và cơ chế hash của baseline có sẵn.
- **Rejected alternative**: `git status --ignored`, vì lệnh này quét cả `node_modules` và `dist`.

```diff
diff --git a/assets/agents/skills/only-one-apply/scripts/check-scope-alignment.ts b/assets/agents/skills/only-one-apply/scripts/check-scope-alignment.ts
index e15786e..52cc8ff 100644
--- a/assets/agents/skills/only-one-apply/scripts/check-scope-alignment.ts
+++ b/assets/agents/skills/only-one-apply/scripts/check-scope-alignment.ts
@@ -1,4 +1,4 @@
-import { execFileSync } from 'node:child_process';
+import { execFileSync, spawnSync } from 'node:child_process';
 import { createHash } from 'node:crypto';
 import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
 import { tmpdir } from 'node:os';
@@ -22,6 +22,8 @@ export interface BaselineSnapshot {
     files: Record<string, string>;
 }
 
+const TASK_BLOCK_REGEX = /^### \d+\.\s*`?\[(NEW|MODIFY|DELETE|RENAME)\]`?\s*`?([^`\r\n]+)`?/gm;
+
 const normalizePath = (p: string): string => p.replace(/\\/g, '/').replace(/^\.\//, '').trim();
 
 export function stripFencedCodeBlocks(content: string): string {
@@ -65,6 +67,19 @@ export function readGitChanges(cwd: string): GitChanges {
     return { files, renames };
 }
 
+/** Adds planned files hidden by .gitignore, which git status never lists. */
+export function readScopeChanges(cwd: string, planContent: string): GitChanges {
+    const { files, renames } = readGitChanges(cwd);
+    const blocks = [...stripFencedCodeBlocks(planContent).matchAll(TASK_BLOCK_REGEX)];
+    // A finished block leaves its file on disk, except [DELETE].
+    const finished = blocks
+        .map(([, action, path]) => ({ action, file: normalizePath(path) }))
+        .filter(({ action, file }) => existsSync(join(cwd, file)) === (action !== 'DELETE'))
+        .map(({ file }) => file);
+    const ignored = spawnSync('git', ['check-ignore', '-z', '--stdin'], { cwd, encoding: 'utf8', input: finished.join('\0') });
+    return { files: [...new Set([...files, ...(ignored.stdout ?? '').split('\0').filter(Boolean)])], renames };
+}
+
 function hashFile(baseDir: string, relPath: string): string {
     const abs = join(baseDir, relPath);
     if (!existsSync(abs)) return 'DELETED';
@@ -131,11 +146,10 @@ export function checkScopeAlignment(
     actualChangedFiles: string[],
     renames: Record<string, string> = {},
 ): ScopeAlignmentResult {
-    const taskBlockRegex = /^### \d+\.\s*`?\[(NEW|MODIFY|DELETE|RENAME)\]`?\s*`?([^`\r\n]+)`?/gm;
     const cleanContent = stripFencedCodeBlocks(planContent);
     const plannedSet = new Set<string>();
     const renameTargets = new Set<string>();
-    for (const match of cleanContent.matchAll(taskBlockRegex)) {
+    for (const match of cleanContent.matchAll(TASK_BLOCK_REGEX)) {
         plannedSet.add(normalizePath(match[2]));
         if (match[1] === 'RENAME') renameTargets.add(normalizePath(match[2]));
     }
@@ -156,11 +170,12 @@ export function checkScopeAlignment(
 
 if (process.argv[1] && resolve(process.argv[1]) === resolve(import.meta.filename || '')) {
     const args = process.argv.slice(2);
-    const { files: changed, renames } = readGitChanges(process.cwd());
-
     const capIdx = args.indexOf('--capture-baseline');
     if (capIdx !== -1 && args[capIdx + 1]) {
-        const snap = captureBaselineSnapshot(process.cwd(), args[capIdx + 1], changed);
+        const taskDir = join(process.cwd(), 'only-one/tasks', args[capIdx + 1]);
+        const taskDoc = ['plan.md', 'debug.md'].map((name) => join(taskDir, name)).find((file) => existsSync(file));
+        const { files } = readScopeChanges(process.cwd(), taskDoc ? readFileSync(taskDoc, 'utf8') : '');
+        const snap = captureBaselineSnapshot(process.cwd(), args[capIdx + 1], files);
         console.log(JSON.stringify({ captured: Object.keys(snap.files).length, createdAt: snap.createdAt }, null, 2));
         process.exit(0);
     }
@@ -170,9 +185,11 @@ if (process.argv[1] && resolve(process.argv[1]) === resolve(import.meta.filename
         console.error('Usage: npx tsx check-scope-alignment.ts <path-to-plan.md> [--baseline <taskKey>] | --capture-baseline <taskKey>');
         process.exit(1);
     }
+    const planContent = readFileSync(planPath, 'utf8');
+    const { files: changed, renames } = readScopeChanges(process.cwd(), planContent);
     const baseIdx = args.indexOf('--baseline');
     const effectiveChanged = baseIdx !== -1 && args[baseIdx + 1] ? computeSessionDelta(process.cwd(), args[baseIdx + 1], changed) : changed;
-    const result = checkScopeAlignment(readFileSync(planPath, 'utf8'), effectiveChanged, renames);
+    const result = checkScopeAlignment(planContent, effectiveChanged, renames);
     console.log(JSON.stringify(result, null, 2));
     if (!result.aligned) process.exit(1);
 }
```

### 4. `[MODIFY]` `assets/agents/skills/only-one-apply/scripts/close-out.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Depends On**: ### 1, ### 3.
- **Context**: Hàm return ở cổng fail đầu tiên và không thấy file bị ignore.
- **Target Symbols / AST Seams**: `getScopeChanges`, `runCloseOutGate`.
- **Invariants**: Mọi cổng vẫn fail-closed; giữ nguyên cờ dòng lệnh và nội dung lỗi cũ.

> **Action**: Gom lỗi của mọi cổng, rồi trả về một lần kèm yêu cầu chạy lại.

**Ponytail checklist**
- [x] Bắt buộc theo nguyên nhân gốc đã chứng minh.
- [x] Đã rà soát mã nguồn và phụ thuộc sẵn có.
- [x] Không tạo logic trùng lặp hay mở rộng suy đoán.
- [x] Diff tối thiểu đảm bảo tính đúng đắn và an toàn.
- **Decision**: Dùng một mảng `errors` thay cho ba khối return lặp lại.
- **Rejected alternative**: Đổi thứ tự lint lên trước scope, vì lỗi scope lại bị che.

```diff
diff --git a/assets/agents/skills/only-one-apply/scripts/close-out.ts b/assets/agents/skills/only-one-apply/scripts/close-out.ts
index ad37f28..7031598 100644
--- a/assets/agents/skills/only-one-apply/scripts/close-out.ts
+++ b/assets/agents/skills/only-one-apply/scripts/close-out.ts
@@ -12,7 +12,7 @@ import {
     clearBaselineSnapshot,
     computeSessionDelta,
     readBaselineCreatedAt,
-    readGitChanges,
+    readScopeChanges,
 } from './check-scope-alignment.js';
 import { isLintCompanion, runFormatGate, runLintGate } from './lint-gate.js';
 
@@ -298,9 +298,9 @@ export function updatePlanDocumentAtomically(
     writeFileSync(planPath, finalContent, 'utf8');
 }
 
-function getGitChanges(cwd: string): GitChanges {
+function getScopeChanges(cwd: string, planContent: string): GitChanges {
     try {
-        return readGitChanges(cwd);
+        return readScopeChanges(cwd, planContent);
     } catch {
         return { files: [], renames: {} };
     }
@@ -331,28 +331,10 @@ export function runCloseOutGate(options: CloseOutOptions): CloseOutResult {
         };
     }
 
-    const changes = options.actualChangedFiles ? { files: options.actualChangedFiles, renames: {} } : getGitChanges(baseDir);
+    const planContent = readFileSync(planPath, 'utf8');
+    const changes = options.actualChangedFiles ? { files: options.actualChangedFiles, renames: {} } : getScopeChanges(baseDir, planContent);
     const changedFiles = options.dryRun ? [] : computeSessionDelta(baseDir, resolved.folderName, changes.files);
 
-    if (!options.skipScopeCheck && !options.dryRun) {
-        const scope = checkScopeAlignment(readFileSync(planPath, 'utf8'), changedFiles, changes.renames);
-        const companions = new Set((options.lintCompanions ?? []).map((file) => file.replace(/\\/g, '/').replace(/^\.\//, '').trim()));
-        const unexpectedFiles = scope.unexpectedFiles.filter(
-            (file) => !companions.has(file) || !isLintCompanion(baseDir, file, scope.plannedFiles),
-        );
-        if (unexpectedFiles.length > 0 || scope.missingFiles.length > 0) {
-            return {
-                ok: false,
-                error: `Phát hiện lệch phạm vi (scope drift): unexpected=[${unexpectedFiles.join(', ')}], missing=[${scope.missingFiles.join(', ')}]`,
-                resolvedTaskDir: resolved.taskDir,
-                folderName: resolved.folderName,
-                slug: resolved.slug,
-                tokenUsage,
-                planUpdated: false,
-            };
-        }
-    }
-
     if (options.dryRun) {
         return {
             ok: true,
@@ -364,35 +346,43 @@ export function runCloseOutGate(options: CloseOutOptions): CloseOutResult {
         };
     }
 
+    const errors: string[] = [];
+    let lintTargets = changedFiles;
+    if (!options.skipScopeCheck) {
+        const scope = checkScopeAlignment(planContent, changedFiles, changes.renames);
+        const companions = new Set((options.lintCompanions ?? []).map((file) => file.replace(/\\/g, '/').replace(/^\.\//, '').trim()));
+        const unexpectedFiles = scope.unexpectedFiles.filter(
+            (file) => !companions.has(file) || !isLintCompanion(baseDir, file, scope.plannedFiles),
+        );
+        lintTargets = changedFiles.filter((file) => !unexpectedFiles.includes(file));
+        if (unexpectedFiles.length > 0 || scope.missingFiles.length > 0) {
+            errors.push(
+                `Phát hiện lệch phạm vi (scope drift): unexpected=[${unexpectedFiles.join(', ')}], missing=[${scope.missingFiles.join(', ')}]`,
+            );
+        }
+    }
+
     const plannedTests = extractPlannedTestsFromPlan(planPath);
     const skippedReasons = options.skippedTests ?? {};
     const isSkipped = (id: string) => Boolean(skippedReasons[id]?.trim());
     const undeclaredIds = plannedTests.map(({ id }) => id).filter((id) => !isSkipped(id) && !options.verifiedTests?.includes(id));
     if (undeclaredIds.length > 0) {
-        return {
-            ok: false,
-            error: `Test Gate: chưa có kết quả cho ${undeclaredIds.join(', ')}. Chạy test rồi truyền --verified "TC-01,TC-02", hoặc --skipped "TC-03=lý do".`,
-            resolvedTaskDir: resolved.taskDir,
-            folderName: resolved.folderName,
-            slug: resolved.slug,
-            tokenUsage,
-            planUpdated: false,
-        };
+        errors.push(
+            `Test Gate: chưa có kết quả cho ${undeclaredIds.join(', ')}. Chạy test rồi truyền --verified "TC-01,TC-02", hoặc --skipped "TC-03=lý do".`,
+        );
     }
     const plannedTestCases: PlannedTestCase[] = plannedTests.map((test) =>
         isSkipped(test.id) ? { ...test, status: 'SKIPPED', reason: skippedReasons[test.id].trim() } : { ...test, status: 'PASS' },
     );
 
-    const lint = runLintGate(baseDir, changedFiles);
-    const format = runFormatGate(baseDir, changedFiles);
-    if (lint.status === 'FAIL' || format.status === 'FAIL') {
-        const errors = [
-            lint.status === 'FAIL' ? `Lint Gate: ESLint chưa đạt trên file đã sửa:\n${lint.output}` : '',
-            format.status === 'FAIL' ? `Format Gate: Prettier chưa đạt trên file đã sửa:\n${format.output}` : '',
-        ];
+    const lint = runLintGate(baseDir, lintTargets);
+    const format = runFormatGate(baseDir, lintTargets);
+    if (lint.status === 'FAIL') errors.push(`Lint Gate: ESLint chưa đạt trên file đã sửa:\n${lint.output}`);
+    if (format.status === 'FAIL') errors.push(`Format Gate: Prettier chưa đạt trên file đã sửa:\n${format.output}`);
+    if (errors.length > 0) {
         return {
             ok: false,
-            error: errors.filter(Boolean).join('\n'),
+            error: [...errors, 'Sửa hết các lỗi trên rồi chạy lại close-out.ts. Cấm tự viết evidence.md.'].join('\n'),
             resolvedTaskDir: resolved.taskDir,
             folderName: resolved.folderName,
             slug: resolved.slug,
```

### 5. `[MODIFY]` `assets/agents/hooks/pre-tool-dispatcher.mjs`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Depends On**: ### 2.
- **Context**: Hook chỉ kiểm tra `evidence.md` tồn tại.
- **Target Symbols / AST Seams**: `GENERATED_EVIDENCE_REGEX`, `checkStagedTaskCloseOut`.
- **Invariants**: Vẫn cho qua evidence `verified` và `partial` do script sinh ra.

> **Action**: Chặn commit khi `evidence.md` thiếu frontmatter chuẩn.

**Ponytail checklist**
- [x] Bắt buộc theo nguyên nhân gốc đã chứng minh.
- [x] Đã rà soát mã nguồn và phụ thuộc sẵn có.
- [x] Không tạo logic trùng lặp hay mở rộng suy đoán.
- [x] Diff tối thiểu đảm bảo tính đúng đắn và an toàn.
- **Decision**: Dùng frontmatter mà generator đã ghi sẵn.
- **Rejected alternative**: Thêm chữ ký hash, vì phức tạp hơn mà agent vẫn có thể tự tính.

```diff
diff --git a/assets/agents/hooks/pre-tool-dispatcher.mjs b/assets/agents/hooks/pre-tool-dispatcher.mjs
index 7dbf307..ae7a378 100644
--- a/assets/agents/hooks/pre-tool-dispatcher.mjs
+++ b/assets/agents/hooks/pre-tool-dispatcher.mjs
@@ -74,6 +74,9 @@ function isInPlanningPhase(cwd) {
     return false;
 }
 
+// Frontmatter written by generateEvidenceReport in only-one-apply/scripts/aggregate-evidence.ts.
+const GENERATED_EVIDENCE_REGEX = /^---\r?\ntask_slug: \S+\r?\nstatus: (verified|partial)\r?\nverified_at: \S+\r?\n---/;
+
 function checkStagedTaskCloseOut(cwd) {
     let stagedFiles = [];
     try {
@@ -104,9 +107,14 @@ function checkStagedTaskCloseOut(cwd) {
         if (hasCodeChanges && status === 'planned') {
             return `🛑 [pre:pre-commit-quality] Task '${slug}' đang stage cùng code nhưng ${docType}.md vẫn ở 'status: planned'. Hãy chạy close-out.ts và cập nhật ${docType}.md trước khi commit.`;
         }
-        if ((status === 'done' || status === 'fixed') && !existsSync(join(cwd, 'only-one', 'tasks', slug, 'evidence.md'))) {
+        if (status !== 'done' && status !== 'fixed') continue;
+        const evidencePath = join(cwd, 'only-one', 'tasks', slug, 'evidence.md');
+        if (!existsSync(evidencePath)) {
             return `🛑 [pre:pre-commit-quality] Task '${slug}' có 'status: ${status}' nhưng thiếu evidence.md. Hãy chạy close-out.ts để sinh evidence.md trước khi commit.`;
         }
+        if (!GENERATED_EVIDENCE_REGEX.test(readFileSync(evidencePath, 'utf8'))) {
+            return `🛑 [pre:pre-commit-quality] evidence.md của task '${slug}' không do close-out.ts sinh ra. Hãy chạy lại close-out.ts, không tự viết evidence.md.`;
+        }
     }
     return null;
 }
```

### 6. `[MODIFY]` `assets/agents/skills/only-one-apply/SKILL.md`

- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: `2 (Track Dev)`
- **Depends On**: ### 4, ### 5.
- **Context**: Skill chưa cấm rõ việc tự viết `evidence.md`.
- **Target Symbols / AST Seams**: Step 5, mục Atomic Close-Out Gate.
- **Invariants**: Giữ nguyên các chỉ dẫn hiện có.

> **Action**: Thêm hai chỉ dẫn khớp với hành vi mới của cổng và hook.

**Ponytail checklist**
- [x] Bắt buộc theo nguyên nhân gốc đã chứng minh.
- [x] Đã rà soát mã nguồn và phụ thuộc sẵn có.
- [x] Không tạo logic trùng lặp hay mở rộng suy đoán.
- [x] Diff tối thiểu đảm bảo tính đúng đắn và an toàn.
- **Decision**: Chỉ thêm hai dòng vào mục có sẵn.
- **Rejected alternative**: Viết lại Step 4 về lint, vì bước đó đã ghi bắt buộc.

```diff
diff --git a/assets/agents/skills/only-one-apply/SKILL.md b/assets/agents/skills/only-one-apply/SKILL.md
index 43f49e1..45587f1 100644
--- a/assets/agents/skills/only-one-apply/SKILL.md
+++ b/assets/agents/skills/only-one-apply/SKILL.md
@@ -249,6 +249,8 @@ Main Agent directly executes task blocks in sequence adhering strictly to `Depen
 3. **Atomic Close-Out Gate (Fail-Closed)**:
    - BẮT BUỘC chạy `scripts/close-out.ts` trước khi in Walkthrough để kiểm tra scope, chạy ESLint và Prettier, đo token Hybrid (`exact` / `~est`), sinh `evidence.md`, và trả về `planPatch`.
    - Sau khi `close-out.ts` trả về `ok: true`, Main Agent dùng IDE `edit_file` cập nhật `plan.md` đúng 1 lần theo `planPatch` (`status: done`, `completed_at`, `[x]`, link `evidence.md`).
+   - `close-out.ts` báo lỗi scope, test, lint và format trong một lần. Sửa hết lỗi, rồi chạy lại cho đến khi `ok: true`.
+   - Cấm tự viết hoặc sửa `evidence.md`; `pre:pre-commit-quality` chặn file không do `close-out.ts` sinh ra.
    - Cấm tự đánh dấu `status: done` thủ công nếu `close-out.ts` trả về lỗi hoặc thiếu `evidence.md` (`pre:pre-commit-quality` sẽ chặn `git commit` nếu stage code kèm `plan.md` còn `status: planned` hoặc `status: done` thiếu `evidence.md`).
    - Chỉ tạo thư mục `evidence/` khi có tệp ảnh `.png`.
    - Truyền `--verified` cho Test ID đã chạy và đạt trong phiên này; truyền `--skipped` kèm lý do cho ID chưa chạy.
```
