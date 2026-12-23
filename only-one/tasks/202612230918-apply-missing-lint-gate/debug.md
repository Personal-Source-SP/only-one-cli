---
status: fixed
slug: apply-missing-lint-gate
created_at: 2026-12-23T02:18:56Z
started_at: 2026-12-23 09:18:56
completed_at: 2026-12-23
reproduction_test: npx vitest run test/skills/applyLintGate.test.ts
pr_url: ~
branch: ~
apply_mode: current-branch
depends_on: []
---

# Debug: only-one-apply đóng task khi còn lỗi ESLint

> **Phụ thuộc (`depends_on`)**: Không
>
> **Chế độ Apply (`apply_mode`)**: `current-branch`
> - [x] `current-branch` — Apply trực tiếp trên nhánh hiện tại (dùng Baseline Snapshot)
> - [ ] `worktree-auto-merge` — Worktree riêng + tự động merge và dọn khi 100% test PASS
> - [ ] `worktree-no-merge` — Worktree riêng + tự động mở PR tiếng Việt
> - [ ] `new-branch` — Tạo nhánh `task/<slug>` ngay tại chỗ

## Section 1. Diagnosis & Directory Structure Changes

### Symptom (Triệu chứng)
- **Thực tế**: `/only-one-apply` báo hoàn tất trong khi file vừa sửa còn lỗi ESLint.
- **Kỳ vọng**: Agent tự sửa lỗi lint trên file đã chạm; `close-out.ts` chặn nếu còn lỗi.
- **Phạm vi ảnh hưởng**: Mọi repo có ESLint dùng `/only-one-apply`.

### Reproduction (Tái hiện lỗi)
- **Điều kiện kích hoạt**: File trong plan có lỗi ESLint, test suite được khai báo PASS.
- **Red Test**: `test/skills/applyLintGate.test.ts` (Task 1).
- **Lệnh chạy**: `npx vitest run test/skills/applyLintGate.test.ts`

### Evidence (Bằng chứng thực nghiệm)
Gọi trực tiếp `runCloseOutGate` hiện tại với file `var x = 1;`:

| Kịch bản | ESLint exit code | Kết quả gate |
| :--- | :---: | :--- |
| File trong plan còn lỗi lint | `1` | `ok: true` ❌ |
| Thêm `src/_tests/index.ts` ngoài plan | `1` | `ok: false`, `scope drift: unexpected=[src/_tests/index.ts]` |

- **Red**: Trên code gốc, `TC-01`, `TC-02`, `TC-04`, `TC-05` fail; các ca còn lại khóa hành vi phải giữ.
- **Green**: Trên bản sao đã vá, 8/8 test pass và `tsc --noEmit` exit 0.
- **Vị trí lỗi**: `runCloseOutGate` trong `close-out.ts`, Step 4 và Step 5 trong `SKILL.md`.

### Root Cause (Nguyên nhân gốc rễ)
- **Nguyên nhân cơ học**: `runCloseOutGate` không chạy ESLint và không có trường nào nhận kết quả lint.
- **Cơ chế kích hoạt**: Step 5 có ghi `npm run lint`, nhưng agent bỏ qua lỗi vẫn đóng được task.
- **Thiếu vòng tự sửa**: Step 4 chỉ có Red Loop cho test, không có vòng sửa lint.
- **Xung đột scope**: Rule `missingIndex` đòi thêm `index.ts`, còn gate coi mọi file ngoài plan là scope drift.
- **Ràng buộc bị vi phạm**: `WF-025` yêu cầu close-out Fail-Closed.

### Hypotheses Rejected (Giả thuyết đã bác bỏ)
- **"Skill không có bước lint nào"**: Sai một phần. Step 5 đã yêu cầu `npm run lint`; phần thiếu là cổng cưỡng chế.
- **"Sửa `member-ordering` trong file cũ gây scope drift"**: Sai nếu file đó có trong plan. Scope chỉ so tên file, và rule này có `fixable: 'code'`.

### Fix Constraints (Ràng buộc khi vá lỗi)
- Gate chỉ đọc; việc sửa lint nằm ở Step 4 để không đổi code sau khi test đã Green.
- Trong Antigravity, agent không chạy `--fix` ghi đĩa vì gây xung đột khi lưu. Xem task `antigravity-ide-save-conflicts`.
- Chỉ lint file đã sửa trong phiên. Lỗi ở file khác được báo cáo, không tự sửa.
- Repo không có cấu hình ESLint được bỏ qua. Có cấu hình nhưng ESLint không chạy được thì chặn.
- File ngoài plan chỉ được nhận khi đủ bốn điều kiện: khai báo `--lint-companion`, tên `index.*`, cùng thư mục với file trong plan, chưa có trong `HEAD`.
- Giữ nguyên `checkScopeAlignment` và hành vi `--dry-run`.
- Sau khi apply, bản cài global cần được cập nhật bằng `only-one update -g` từ phiên bản có bản vá.

### Ngoài phạm vi (đã phát hiện, không sửa)
- `runCloseOutGate` cũng trả `ok: true` khi `testSuite.status` là `FAIL`.
- Ba test fail có sẵn trước bản vá: một ở `plan-and-debug-contracts.test.ts`, hai ở `subagentsVersioning.test.ts`.

### Defect Call Trace / State Divergence Flow
```mermaid
sequenceDiagram
    participant Agent
    participant ESLint
    participant Gate as "close-out.ts"
    Agent->>ESLint: "npm run lint (Step 5)"
    ESLint-->>Agent: "exit 1"
    Agent->>Gate: "test-cmd, passed, total"
    Note over Agent,Gate: "Kết quả lint không được truyền hay kiểm tra"
    Gate--xAgent: "ok: true (kỳ vọng ok: false)"
```

### Directory Structure Changes
```text
.
├── assets/agents/skills/
│   ├── [MODIFY] index.ts                  # Bump only-one-apply 0.0.17
│   └── only-one-apply/
│       ├── [MODIFY] SKILL.md              # Vòng tự sửa lint, ngoại lệ companion
│       └── scripts/
│           ├── [NEW]    lint-gate.ts      # Chạy ESLint, xác thực companion
│           └── [MODIFY] close-out.ts      # Chặn khi lint fail
└── test/skills/
    └── [NEW]    applyLintGate.test.ts     # Red test và khóa hồi quy
```

## Section 2. Defect User Story & Reproduction Scenarios

### Story 1: Chặn đóng task khi còn lỗi ESLint [BUGFIX]
- **User Story**: Là developer, tôi cần task `done` luôn sạch lint trên các file đã sửa.
- **Actual Defect Scenario**: File còn lỗi ESLint, gate vẫn trả `ok: true`.
  - *Test trường hợp: TC-01, TC-04*
- **Expected Acceptance Scenario**: Gate trả `ok: false` kèm output ESLint; lint sạch thì ghi vào `evidence.md`.
  - *Test trường hợp: TC-01, TC-02, TC-03, TC-04*
  - *Serving Files*:
    - `[TEST]` `test/skills/applyLintGate.test.ts`
    - `[NEW]` `assets/agents/skills/only-one-apply/scripts/lint-gate.ts`
    - `[MODIFY]` `assets/agents/skills/only-one-apply/scripts/close-out.ts`
    - `[MODIFY]` `assets/agents/skills/only-one-apply/SKILL.md`

### Story 2: Nhận file index do rule bắt buộc [BUGFIX]
- **User Story**: Là developer, tôi cần agent thêm được `index.ts` mà rule đòi, nhưng scope vẫn được bảo vệ.
- **Actual Defect Scenario**: Mọi `index.ts` ngoài plan đều bị báo scope drift.
- **Expected Acceptance Scenario**: Gate chỉ nhận companion đủ điều kiện; file khác vẫn bị chặn.
  - *Test trường hợp: TC-05, TC-06, TC-07*

## Section 3. Test Cases & Verification Matrix

- **Verification Evidence**: [evidence.md](file:///Users/kiem/Sources/Personal/only-one-cli/only-one/tasks/202612230918-apply-missing-lint-gate/evidence.md)

### 3.1. Defect & Invariant Traceability Matrix
| Tiêu chí Lỗi / Invariant | Mô tả Tái hiện / Ràng buộc | Test Cases / Tasks Đáp ứng | Trạng thái |
| :--- | :--- | :--- | :---: |
| **`DEF-1`** | Gate bỏ qua lỗi ESLint | `TC-01`, `TC-02`, `TC-04`, Task 1-4 | 🟢 100% Phủ |
| **`DEF-2`** | Gate chặn companion mà rule bắt buộc | `TC-05`, Task 1-4 | 🟢 100% Phủ |
| **`INV-1`** | Repo không dùng ESLint không bị ảnh hưởng | `TC-03` | 🟢 100% Phủ |
| **`INV-2`** | Scope drift vẫn bị chặn | `TC-06`, `TC-07` | 🟢 100% Phủ |

### 3.2. Test Case Specification Matrix
| Test ID | Defect Ref | Story / Module | Tên Test Case (`it / test`) | Điều kiện / Dữ liệu đầu vào | Kết quả kỳ vọng (Assertions) | Loại test | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :---: |
| `TC-01` | `DEF-1` | Story 1 | chặn close-out khi còn lỗi ESLint | File có `var`, rule `no-var` | `ok: false`, lỗi chứa `no-var` | Integration | `[x]` |
| `TC-02` | `DEF-1` | Story 1 | đạt khi lint sạch | File hợp lệ | `ok: true`, evidence có lệnh `eslint` | Integration | `[x]` |
| `TC-03` | `INV-1` | Story 1 | bỏ qua khi không có cấu hình | Xóa `eslint.config.mjs` | `ok: true` | Integration | `[x]` |
| `TC-04` | `DEF-1` | Story 1 | chặn khi cấu hình hỏng | Config ném lỗi | `ok: false`, lỗi chứa `broken config` | Integration | `[x]` |
| `TC-05` | `DEF-2` | Story 2 | nhận index mới khi khai báo | `src/index.js` mới | Không khai báo: drift; có khai báo: `ok: true` | Integration | `[x]` |
| `TC-06` | `INV-2` | Story 2 | chặn companion sai điều kiện | Sai tên hoặc sai thư mục | `scope drift` | Integration | `[x]` |
| `TC-07` | `INV-2` | Story 2 | chặn index đã có trong HEAD | Index đã commit | `scope drift` | Integration | `[x]` |

### Automated Test Execution Commands
- `npx vitest run test/skills/applyLintGate.test.ts`
- `npx vitest run test/skills/applyCloseOutGate.test.ts test/skills/check-scope-alignment.test.ts test/skills/applyReportTemplate.test.ts test/skills/applyWorktreeInvariants.test.ts`
- `npx tsc --noEmit -p tsconfig.json`
- `npx eslint assets/agents/skills/index.ts assets/agents/skills/only-one-apply/scripts/close-out.ts assets/agents/skills/only-one-apply/scripts/lint-gate.ts test/skills/applyLintGate.test.ts`

## Section 4. File Changes

### 1. `[NEW]` `test/skills/applyLintGate.test.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `1 (Track QA)`
- **Depends On**: None.
- **Context**: Chưa có test nào kiểm tra kết quả ESLint tại close-out.
- **Target Symbols / AST Seams**: `describe('only-one-apply Lint Gate')`.
- **Invariants**: Test chạy ESLint thật, không mock.

> **Action**: Thêm test tái hiện Red và khóa hồi quy.

**Test checklist**
- [ ] Đã tái sử dụng fixture/helper hiện có.
- [ ] Không lặp lại thiết lập dư thừa.
- [ ] Test chỉ bao phủ hành vi lỗi cần vá.
- [ ] Sử dụng bộ công cụ test sẵn có của dự án.
- **Decision**: Dùng ESLint sẵn có của repo qua symlink `node_modules`.
- **Rejected alternative**: Mock `spawnSync`; cách này không chứng minh được ESLint thực sự chạy.

```diff
diff --git a/test/skills/applyLintGate.test.ts b/test/skills/applyLintGate.test.ts
new file mode 100644
index 0000000..65c502c
--- /dev/null
+++ b/test/skills/applyLintGate.test.ts
@@ -0,0 +1,87 @@
+import { execFileSync } from 'node:child_process';
+import { mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
+import { tmpdir } from 'node:os';
+import { join, resolve } from 'node:path';
+
+import { runCloseOutGate } from '@assets/skills/only-one-apply/scripts/close-out.js';
+import { afterEach, beforeEach, describe, expect, it } from 'vitest';
+
+const TASK = '202612230918-lint-gate';
+const PLANNED = 'src/a.js';
+const COMPANION = 'src/index.js';
+
+describe('only-one-apply Lint Gate', () => {
+    let dir: string;
+
+    const write = (file: string, content: string) => writeFileSync(join(dir, file), content, 'utf8');
+    const closeOut = (files: string[], lintCompanions?: string[]) =>
+        runCloseOutGate({
+            baseDir: dir,
+            taskRef: TASK,
+            lintCompanions,
+            actualChangedFiles: files,
+            testSuite: { total: 1, passed: 1, failed: 0, status: 'PASS', duration: '0s', command: 'npm test' },
+        });
+
+    beforeEach(() => {
+        dir = realpathSync(mkdtempSync(join(tmpdir(), 'only-one-lint-')));
+        mkdirSync(join(dir, 'only-one/tasks', TASK), { recursive: true });
+        mkdirSync(join(dir, 'src/other'), { recursive: true });
+        symlinkSync(resolve('node_modules'), join(dir, 'node_modules'), 'junction');
+        write(`only-one/tasks/${TASK}/plan.md`, `---\nstatus: in-progress\n---\n### 1. \`[MODIFY]\` \`${PLANNED}\`\n`);
+        write('eslint.config.mjs', "export default [{ rules: { 'no-var': 'error' } }];\n");
+        write(PLANNED, 'export const x = 1;\n');
+    });
+
+    afterEach(() => {
+        rmSync(dir, { force: true, recursive: true });
+    });
+
+    it('TC-01: chặn close-out khi file đã sửa còn lỗi ESLint', () => {
+        write(PLANNED, 'var x = 1;\n');
+        const result = closeOut([PLANNED]);
+        expect(result.ok).toBe(false);
+        expect(result.error).toContain('no-var');
+    });
+
+    it('TC-02: đạt khi lint sạch và ghi kết quả lint vào evidence.md', () => {
+        const result = closeOut([PLANNED]);
+        expect(result.ok).toBe(true);
+        expect(readFileSync(result.evidencePath!, 'utf8')).toContain(`eslint ${PLANNED}`);
+    });
+
+    it('TC-03: bỏ qua lint khi repo không có cấu hình ESLint', () => {
+        rmSync(join(dir, 'eslint.config.mjs'));
+        write(PLANNED, 'var x = 1;\n');
+        expect(closeOut([PLANNED]).ok).toBe(true);
+    });
+
+    it('TC-04: chặn khi ESLint không chạy được do cấu hình hỏng', () => {
+        write('eslint.config.mjs', "throw new Error('broken config');\n");
+        const result = closeOut([PLANNED]);
+        expect(result.ok).toBe(false);
+        expect(result.error).toContain('broken config');
+    });
+
+    it('TC-05: chỉ chấp nhận index mới cạnh file trong plan khi được khai báo', () => {
+        write(COMPANION, "export * from './a.js';\n");
+        expect(closeOut([PLANNED, COMPANION]).error).toContain('scope drift');
+        expect(closeOut([PLANNED, COMPANION], [COMPANION]).ok).toBe(true);
+    });
+
+    it.each(['src/extra.js', 'src/other/index.js'])('TC-06: vẫn báo scope drift với companion sai điều kiện %s', (file) => {
+        write(file, 'export const y = 1;\n');
+        const result = closeOut([PLANNED, file], [file]);
+        expect(result.ok).toBe(false);
+        expect(result.error).toContain('scope drift');
+    });
+
+    it('TC-07: vẫn báo scope drift khi companion là index đã có trong HEAD', () => {
+        write(COMPANION, "export * from './a.js';\n");
+        const git = (...args: string[]) => execFileSync('git', args, { cwd: dir, stdio: 'ignore' });
+        git('init');
+        git('add', COMPANION);
+        git('-c', 'user.name=t', '-c', 'user.email=t@example.com', '-c', 'commit.gpgsign=false', 'commit', '--no-verify', '-m', 'base');
+        expect(closeOut([PLANNED, COMPANION], [COMPANION]).error).toContain('scope drift');
+    });
+});
```

### 2. `[NEW]` `assets/agents/skills/only-one-apply/scripts/lint-gate.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Depends On**: ### 1.
- **Context**: Skill chưa có thành phần chạy ESLint trên danh sách file đã sửa.
- **Target Symbols / AST Seams**: `runLintGate`, `isLintCompanion`.
- **Invariants**: Chỉ đọc; dùng ESLint và cấu hình gần nhất của repo đích; không cần shell.

> **Action**: Tạo module chạy ESLint và xác thực companion.

**Ponytail checklist**
- [ ] Bắt buộc theo nguyên nhân gốc đã chứng minh.
- [ ] Đã rà soát mã nguồn và phụ thuộc sẵn có.
- [ ] Không tạo logic trùng lặp hay mở rộng suy đoán.
- [ ] Diff tối thiểu đảm bảo tính đúng đắn và an toàn.
- **Decision**: Tách file riêng vì `close-out.ts` đã dài hơn 470 dòng.
- **Rejected alternative**: Nhận cờ `--lint-passed` từ agent; agent vẫn có thể khai báo sai.

```diff
diff --git a/assets/agents/skills/only-one-apply/scripts/lint-gate.ts b/assets/agents/skills/only-one-apply/scripts/lint-gate.ts
new file mode 100644
index 0000000..171ec97
--- /dev/null
+++ b/assets/agents/skills/only-one-apply/scripts/lint-gate.ts
@@ -0,0 +1,70 @@
+import { execFileSync, spawnSync } from 'node:child_process';
+import { existsSync, readdirSync } from 'node:fs';
+import { basename, dirname, join, relative, resolve } from 'node:path';
+import { createRequire } from 'node:module';
+
+export interface LintGateResult {
+    status: 'PASS' | 'FAIL' | 'SKIPPED';
+    files: string[];
+    output: string;
+}
+
+const LINTABLE_FILE = /\.[cm]?[jt]sx?$/;
+const INDEX_FILE = /^index\.[jt]sx?$/;
+const ESLINT_CONFIG = /^(eslint\.config\.[cm]?[jt]s|\.eslintrc(\..+)?)$/;
+
+function findConfigDir(baseDir: string, file: string): string | null {
+    const root = resolve(baseDir);
+    let dir = dirname(resolve(root, file));
+    while (true) {
+        if (readdirSync(dir).some((entry) => ESLINT_CONFIG.test(entry))) return dir;
+        const parent = dirname(dir);
+        if (dir === root || parent === dir) return null;
+        dir = parent;
+    }
+}
+
+function existsInHead(baseDir: string, file: string): boolean {
+    try {
+        execFileSync('git', ['cat-file', '-e', `HEAD:./${file}`], { cwd: baseDir, stdio: 'ignore' });
+        return true;
+    } catch {
+        return false;
+    }
+}
+
+export function isLintCompanion(baseDir: string, file: string, plannedFiles: string[]): boolean {
+    return (
+        INDEX_FILE.test(basename(file)) &&
+        plannedFiles.some((planned) => dirname(planned) === dirname(file)) &&
+        !existsInHead(baseDir, file)
+    );
+}
+
+export function runLintGate(baseDir: string, changedFiles: string[]): LintGateResult {
+    const filesByConfig = new Map<string, string[]>();
+    for (const file of changedFiles) {
+        if (!LINTABLE_FILE.test(file) || !existsSync(resolve(baseDir, file))) continue;
+        const configDir = findConfigDir(baseDir, file);
+        if (configDir) filesByConfig.set(configDir, [...(filesByConfig.get(configDir) ?? []), file]);
+    }
+
+    const files = [...filesByConfig.values()].flat();
+    if (files.length === 0) return { status: 'SKIPPED', files, output: '' };
+
+    const failures: string[] = [];
+    for (const [configDir, group] of filesByConfig) {
+        try {
+            const eslintPackage = createRequire(join(configDir, 'package.json')).resolve('eslint/package.json');
+            const targets = group.map((file) => relative(configDir, resolve(baseDir, file)));
+            const run = spawnSync(process.execPath, [join(dirname(eslintPackage), 'bin/eslint.js'), ...targets], {
+                cwd: configDir,
+                encoding: 'utf8',
+            });
+            if (run.status !== 0) failures.push(`${run.stdout ?? ''}${run.stderr ?? ''}${run.error?.message ?? ''}`.trim());
+        } catch (error) {
+            failures.push(error instanceof Error ? error.message : String(error));
+        }
+    }
+    return { status: failures.length === 0 ? 'PASS' : 'FAIL', files, output: failures.join('\n') };
+}
```

### 3. `[MODIFY]` `assets/agents/skills/only-one-apply/scripts/close-out.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `3 (Track Dev)`
- **Depends On**: ### 2.
- **Context**: Gate chỉ kiểm tra scope trước khi sinh `evidence.md`.
- **Target Symbols / AST Seams**: `runCloseOutGate`, `CloseOutOptions`.
- **Invariants**: Giữ nguyên kiểm tra scope, `--dry-run` và `planPatch`.

> **Action**: Gọi lint gate trước khi sinh evidence và nhận `--lint-companion`.

**Ponytail checklist**
- [ ] Bắt buộc theo nguyên nhân gốc đã chứng minh.
- [ ] Đã rà soát mã nguồn và phụ thuộc sẵn có.
- [ ] Không tạo logic trùng lặp hay mở rộng suy đoán.
- [ ] Diff tối thiểu đảm bảo tính đúng đắn và an toàn.
- **Decision**: Tái sử dụng `runtimeSanityChecks` để ghi kết quả lint. Diff gồm cả lỗi lint có sẵn do `eslint --fix` sửa.
- **Rejected alternative**: Tự động nhận mọi file ngoài plan; cách này vô hiệu hóa scope gate.

```diff
diff --git a/assets/agents/skills/only-one-apply/scripts/close-out.ts b/assets/agents/skills/only-one-apply/scripts/close-out.ts
index b7b21c7..705cd11 100644
--- a/assets/agents/skills/only-one-apply/scripts/close-out.ts
+++ b/assets/agents/skills/only-one-apply/scripts/close-out.ts
@@ -6,14 +6,8 @@ import { dirname, join, resolve } from 'node:path';
 // @ts-expect-error -- pure ESM .mjs hook library has no .d.ts declaration file
 import { loadLatestSessionMetrics } from '../../../hooks/lib/hook-core.mjs';
-import {
-    ConceptCriterion,
-    extractPlannedTestsFromPlan,
-    ImageArtifact,
-    resolveTaskDir,
-    RuntimeSanityCheck,
-    saveEvidenceDoc,
-    TokenUsageSummary,
-} from './aggregate-evidence.js';
+import type { ConceptCriterion, ImageArtifact, RuntimeSanityCheck, TokenUsageSummary } from './aggregate-evidence.js';
+import { extractPlannedTestsFromPlan, resolveTaskDir, saveEvidenceDoc } from './aggregate-evidence.js';
 import { checkScopeAlignment, clearBaselineSnapshot, computeSessionDelta } from './check-scope-alignment.js';
+import { isLintCompanion, runLintGate } from './lint-gate.js';
 import { recordTaskImprovement } from './record-improvement.js';
 
@@ -63,4 +57,5 @@ export interface CloseOutOptions {
     sessionId?: string;
     actualChangedFiles?: string[];
+    lintCompanions?: string[];
     skipScopeCheck?: boolean;
     dryRun?: boolean;
@@ -95,6 +90,5 @@ function readUsageNumbers(record: Record<string, any>): number {
     const input = Number(source.input_tokens ?? source.inputTokens ?? 0) || 0;
     const output = Number(source.output_tokens ?? source.outputTokens ?? 0) || 0;
-    const cache =
-        Number(source.cache_read_input_tokens ?? source.cache_read_tokens ?? source.cacheReadInputTokens ?? 0) || 0;
+    const cache = Number(source.cache_read_input_tokens ?? source.cache_read_tokens ?? source.cacheReadInputTokens ?? 0) || 0;
     return Number(source.total_tokens ?? source.totalTokens ?? 0) || input + output + cache;
 }
@@ -125,9 +119,5 @@ function discoverWorkspaceTranscript(baseDir?: string, brainRoot?: string): stri
         if (normBase) {
             for (const candidate of candidates.slice(0, 12)) {
-                const head = readFileSync(candidate.file, 'utf8')
-                    .slice(0, 65536)
-                    .replace(/\\\\/g, '/')
-                    .replace(/\\/g, '/')
-                    .toLowerCase();
+                const head = readFileSync(candidate.file, 'utf8').slice(0, 65536).replace(/\\\\/g, '/').replace(/\\/g, '/').toLowerCase();
                 if (head.includes(normBase)) return candidate.file;
             }
@@ -290,7 +280,5 @@ export function runCloseOutGate(options: CloseOutOptions): CloseOutResult {
     const baseDir = options.baseDir || process.cwd();
     const resolved = resolveTaskDir(options.taskRef, baseDir);
-    const planPath = existsSync(join(resolved.taskDir, 'plan.md'))
-        ? join(resolved.taskDir, 'plan.md')
-        : join(resolved.taskDir, 'debug.md');
+    const planPath = existsSync(join(resolved.taskDir, 'plan.md')) ? join(resolved.taskDir, 'plan.md') : join(resolved.taskDir, 'debug.md');
 
     const tokenUsage = collectHybridTokenUsage({
@@ -316,12 +304,18 @@ export function runCloseOutGate(options: CloseOutOptions): CloseOutResult {
     }
 
+    const changedFiles = options.dryRun
+        ? []
+        : computeSessionDelta(baseDir, resolved.folderName, options.actualChangedFiles ?? getGitChangedFiles(baseDir));
+
     if (!options.skipScopeCheck && !options.dryRun) {
-        const rawChangedFiles = options.actualChangedFiles ?? getGitChangedFiles(baseDir);
-        const changedFiles = computeSessionDelta(baseDir, resolved.folderName, rawChangedFiles);
         const scope = checkScopeAlignment(readFileSync(planPath, 'utf8'), changedFiles);
-        if (!scope.aligned) {
+        const companions = new Set((options.lintCompanions ?? []).map((file) => file.replace(/\\/g, '/').replace(/^\.\//, '').trim()));
+        const unexpectedFiles = scope.unexpectedFiles.filter(
+            (file) => !companions.has(file) || !isLintCompanion(baseDir, file, scope.plannedFiles),
+        );
+        if (unexpectedFiles.length > 0 || scope.missingFiles.length > 0) {
             return {
                 ok: false,
-                error: `Phát hiện lệch phạm vi (scope drift): unexpected=[${scope.unexpectedFiles.join(', ')}], missing=[${scope.missingFiles.join(', ')}]`,
+                error: `Phát hiện lệch phạm vi (scope drift): unexpected=[${unexpectedFiles.join(', ')}], missing=[${scope.missingFiles.join(', ')}]`,
                 resolvedTaskDir: resolved.taskDir,
                 folderName: resolved.folderName,
@@ -348,4 +342,23 @@ export function runCloseOutGate(options: CloseOutOptions): CloseOutResult {
     }
 
+    const lint = runLintGate(baseDir, changedFiles);
+    if (lint.status === 'FAIL') {
+        return {
+            ok: false,
+            error: `Lint Gate: ESLint chưa đạt trên file đã sửa:\n${lint.output}`,
+            resolvedTaskDir: resolved.taskDir,
+            folderName: resolved.folderName,
+            slug: resolved.slug,
+            improvementsPath: null,
+            wouldCreateImprovements: shouldCreateImprovements,
+            tokenUsage,
+            planUpdated: false,
+        };
+    }
+    const lintChecks: RuntimeSanityCheck[] =
+        lint.status === 'PASS'
+            ? [{ command: `eslint ${lint.files.join(' ')}`, exitCode: 0, outputSnippet: 'No ESLint errors', status: 'PASS' }]
+            : [];
+
     const plannedTestCases = extractPlannedTestsFromPlan(planPath);
     const evidenceLink = saveEvidenceDoc(
@@ -356,5 +369,5 @@ export function runCloseOutGate(options: CloseOutOptions): CloseOutResult {
             conceptCriteria: options.conceptCriteria,
             plannedTestCases,
-            runtimeSanityChecks: options.runtimeSanityChecks,
+            runtimeSanityChecks: [...(options.runtimeSanityChecks ?? []), ...lintChecks],
             imageArtifacts: options.imageArtifacts,
             tokenUsage,
@@ -430,5 +443,5 @@ if (process.argv[1] && resolve(process.argv[1]) === resolve(import.meta.filename
     if (!taskRef || taskRef.startsWith('--')) {
         console.error(
-            'Usage: npx tsx close-out.ts <task-folder-or-plan> --test-cmd "<cmd>" --passed <n> --total <n> --duration "<d>" [--retries <n>] [--friction "skill|deficiency|cause"] [--transcript <path>] [--write-plan] [--dry-run]',
+            'Usage: npx tsx close-out.ts <task-folder-or-plan> --test-cmd "<cmd>" --passed <n> --total <n> --duration "<d>" [--retries <n>] [--friction "skill|deficiency|cause"] [--lint-companion <file,file>] [--transcript <path>] [--write-plan] [--dry-run]',
         );
         process.exit(1);
@@ -460,4 +473,5 @@ if (process.argv[1] && resolve(process.argv[1]) === resolve(import.meta.filename
         retries: Number(parseArg(args, '--retries') ?? 0),
         friction,
+        lintCompanions: parseArg(args, '--lint-companion')?.split(','),
         transcriptPath: parseArg(args, '--transcript'),
         sessionId: parseArg(args, '--session-id'),
```

### 4. `[MODIFY]` `assets/agents/skills/only-one-apply/SKILL.md`

- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: `3 (Track Dev)`
- **Depends On**: ### 2.
- **Context**: Skill thiếu vòng tự sửa lint và cấm tuyệt đối file ngoài plan.
- **Target Symbols / AST Seams**: `Forbidden Actions`, `Step 4`, `Step 5`.
- **Invariants**: Vẫn cấm sửa file ngoài plan, trừ companion hẹp đã định nghĩa.

> **Action**: Thêm Lint Self-Healing và ngoại lệ companion.

**Ponytail checklist**
- [ ] Bắt buộc theo nguyên nhân gốc đã chứng minh.
- [ ] Đã rà soát mã nguồn và phụ thuộc sẵn có.
- [ ] Không tạo logic trùng lặp hay mở rộng suy đoán.
- [ ] Diff tối thiểu đảm bảo tính đúng đắn và an toàn.
- **Decision**: Bổ sung một mục vào Step 4, theo mẫu Red Loop sẵn có.
- **Rejected alternative**: Lint `--fix` toàn repo; cách này sửa cả file ngoài plan.

```diff
diff --git a/assets/agents/skills/only-one-apply/SKILL.md b/assets/agents/skills/only-one-apply/SKILL.md
index 2ccb7c2..7936ced 100644
--- a/assets/agents/skills/only-one-apply/SKILL.md
+++ b/assets/agents/skills/only-one-apply/SKILL.md
@@ -39 +39 @@ This skill executes an approved plan, debug document, or review finding set with
-- **`scripts/close-out.ts`**: Cổng chốt nhiệm vụ Fail-Closed (kiểm tra scope, đo token Hybrid, sinh `evidence.md`, ghi có điều kiện `improvements.md`, cập nhật `plan.md` giữ nguyên EOL).
+- **`scripts/close-out.ts`**: Cổng chốt nhiệm vụ Fail-Closed (kiểm tra scope, chạy ESLint trên file đã sửa, đo token Hybrid, sinh `evidence.md`, ghi có điều kiện `improvements.md`, cập nhật `plan.md` giữ nguyên EOL).
@@ -41 +41 @@ This skill executes an approved plan, debug document, or review finding set with
-  npx tsx assets/agents/skills/only-one-apply/scripts/close-out.ts <task-folder> --test-cmd "<cmd>" --passed <n> --total <n> --duration "<d>" [--retries <n>]
+  npx tsx assets/agents/skills/only-one-apply/scripts/close-out.ts <task-folder> --test-cmd "<cmd>" --passed <n> --total <n> --duration "<d>" [--retries <n>] [--lint-companion <file,file>]
@@ -54,0 +55 @@ This skill executes an approved plan, debug document, or review finding set with
+  - **Lint Companion Exception**: Create a new `index.*` beside a planned file only when an ESLint rule requires it.
@@ -209,0 +211,11 @@ Main Agent directly executes task blocks in sequence adhering strictly to `Depen
+5. **Lint Self-Healing (Tối đa 3 lần thử)**:
+   - Sau khi test Green, nếu repo có cấu hình ESLint: chạy `npx eslint <changed-files>` trên các file đã sửa trong phiên.
+   - Trong Antigravity: lấy bản sửa bằng `npx eslint --fix-dry-run --format json <file>`, rồi áp dụng qua `edit_file`.
+   - Cấm `--fix`, `prettier --write`, `sed -i` và script ghi file trong Antigravity vì gây xung đột khi lưu.
+   - Ở công cụ khác: được chạy `npx eslint --fix <changed-files>`.
+   - Sửa thủ công lỗi còn lại trong chính các file đó, kể cả lỗi có sẵn từ trước.
+   - Nếu rule đòi thêm `index.*`: tạo file cạnh file trong plan và truyền `--lint-companion <file>` cho `close-out.ts`.
+   - Cấm thêm `eslint-disable`, sửa cấu hình ESLint hoặc hạ mức rule để vượt cổng.
+   - Chạy lại test Section 3 nếu bước lint làm thay đổi code.
+   - Sau 3 lần vẫn lỗi, hoặc cách sửa cần file khác ngoài plan: dừng và báo cáo người dùng.
+
@@ -230,0 +243 @@ Main Agent directly executes task blocks in sequence adhering strictly to `Depen
+   - Lỗi lint ở file không thuộc phiên: báo cáo trong walkthrough, không tự sửa.
@@ -236 +249 @@ Main Agent directly executes task blocks in sequence adhering strictly to `Depen
-   - BẮT BUỘC chạy `scripts/close-out.ts` trước khi in Walkthrough để kiểm tra scope, đo token Hybrid (`exact` / `~est`), sinh `evidence.md`, chỉ tạo `improvements.md` khi có retry/ma sát, và trả về `planPatch`.
+   - BẮT BUỘC chạy `scripts/close-out.ts` trước khi in Walkthrough để kiểm tra scope, chạy ESLint, đo token Hybrid (`exact` / `~est`), sinh `evidence.md`, chỉ tạo `improvements.md` khi có retry/ma sát, và trả về `planPatch`.
```

### 5. `[MODIFY]` `assets/agents/skills/index.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `3 (Track Dev)`
- **Depends On**: ### 2.
- **Context**: `CORE-004` yêu cầu bump version khi template thay đổi.
- **Target Symbols / AST Seams**: `SKILLS` entry `only-one-apply`.
- **Invariants**: Chỉ đổi version của `only-one-apply`.

> **Action**: Bump `0.0.16` lên `0.0.17`.

**Ponytail checklist**
- [ ] Bắt buộc theo nguyên nhân gốc đã chứng minh.
- [ ] Đã rà soát mã nguồn và phụ thuộc sẵn có.
- [ ] Không tạo logic trùng lặp hay mở rộng suy đoán.
- [ ] Diff tối thiểu đảm bảo tính đúng đắn và an toàn.
- **Decision**: Bắt buộc để `only-one update` nhận ra phiên bản mới.
- **Rejected alternative**: Không bump; người dùng sẽ không nhận được bản vá.

```diff
diff --git a/assets/agents/skills/index.ts b/assets/agents/skills/index.ts
index b6e1bd2..e6a241e 100644
--- a/assets/agents/skills/index.ts
+++ b/assets/agents/skills/index.ts
@@ -324,5 +324,5 @@ export const SKILLS: SkillManifest[] = [
     {
         name: 'only-one-apply',
-        version: '0.0.16',
+        version: '0.0.17',
         description:
             'Implement tasks from an approved plan.md, debug.md, or selected findings in review.md with dependency-ordered verification.',
```
