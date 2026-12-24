---
status: fixed
slug: close-out-unrun-tests
created_at: 2026-12-24T23:04:00+07:00
started_at: ~
completed_at: 2026-12-24
reproduction_test: npx vitest run test/skills/aggregateEvidence.test.ts test/skills/applyCloseOutGate.test.ts
pr_url: ~
branch: ~
apply_mode: current-branch
depends_on: []
---

# Debug: `/only-one-apply` báo đã kiểm chứng hết dù còn ca test chưa chạy

> **Phụ thuộc (`depends_on`)**: Không
>
> **Chế độ Apply (`apply_mode`)**: `current-branch` *(Mặc định; đổi nếu cần)*
> - [x] `current-branch` — Apply trực tiếp trên nhánh hiện tại (dùng Baseline Snapshot)
> - [ ] `worktree-auto-merge` — Worktree riêng + tự động merge và dọn khi 100% test PASS
> - [ ] `worktree-no-merge` — Worktree riêng + tự động mở PR tiếng Việt + dọn worktree khi có PR URL
> - [ ] `new-branch` — Tạo nhánh `task/<slug>` ngay tại chỗ

## Section 1. Diagnosis & Directory Structure Changes

### Symptom (Triệu chứng)
- **Thực tế**: Task `202612242246-skill-path-rewrite-scope` thành `fixed` khi `TC-05` còn `[ ]`. File `evidence.md` vẫn ghi `ALL VERIFIED`.
- **Kỳ vọng**: Task không chốt được khi còn ca chưa chạy, trừ khi agent ghi rõ lý do bỏ qua.
- **Phạm vi ảnh hưởng**: Mọi task chốt bằng `close-out.ts`, trên Antigravity và Claude.

### Reproduction (Tái hiện lỗi)
- **Điều kiện kích hoạt**: Tài liệu có bảng test 8 cột theo template hiện tại, và có ca chưa chạy.
- **Red Test**: TC-01 đến TC-05.
- **Lệnh chạy**: `npx vitest run test/skills/aggregateEvidence.test.ts test/skills/applyCloseOutGate.test.ts`
- **Kết quả Red**: 7 failed, 19 passed.

### Evidence (Bằng chứng thực nghiệm)
- **Nhật ký Antigravity lúc 22:58**: Agent chỉ chạy 43 test mục tiêu, ESLint và Prettier. `close-out.ts` trả `ok: true`.
- **Bảng test trong `evidence.md`**: Chỉ có một dòng `Main Suite`, không có Test ID nào.
- **Vị trí lỗi**: `extractPlannedTestsFromPlan`, `generateEvidenceReport` và `runCloseOutGate`.

### Root Cause (Nguyên nhân gốc rễ)
- **Đọc sai bảng**: Regex chỉ nhận `**TC-01**`. Template hiện tại dùng `` `TC-01` ``, nên danh sách ca test luôn rỗng.
- **Gán sẵn kết quả**: Khi đọc được, script gán mọi ca là `PASS`. Câu "Toàn bộ kịch bản… đã được thực thi" là văn bản cố định.
- **Thiếu cổng kiểm tra**: `runCloseOutGate` không hỏi ca nào đã chạy, nên không thể phát hiện ca bị bỏ qua.
- **Ràng buộc bị vi phạm**: `evidence.md` chỉ được ghi kết quả có thật.

### Hypotheses Rejected (Giả thuyết đã bác bỏ)
- **Bản vá trước bị áp dụng sai**: Sai. Diff trong commit `607942f` khớp tài liệu, và Red Test của task đó đạt 17/17.
- **Bốn ca đỏ lúc 22:58:25 là lỗi**: Sai. Đó là bước Red có chủ đích; sau khi vá đạt 43/43.

### Fix Constraints (Ràng buộc khi vá lỗi)
- Bảng 5 cột cũ vẫn phải đọc được.
- Plan không khai báo Test ID vẫn chốt được như trước.
- Script không tự sửa `plan.md` hoặc `debug.md` (WF-015).
- **Giới hạn**: Cổng dựa trên khai báo của agent; script không tự chứng minh được ca nào đã chạy.
- **Ngoài phạm vi**: `close-out.ts` vẫn trả `ok: true` khi `--passed` nhỏ hơn `--total`. Chặn trường hợp này sẽ khoá cả repo đang có test lỗi từ trước.

### Defect Call Trace / State Divergence Flow
```mermaid
sequenceDiagram
    participant Agent as "Agent apply"
    participant Gate as "close-out.ts"
    participant Report as "aggregate-evidence.ts"
    Agent->>Gate: Chốt task, TC-05 chưa chạy
    Gate->>Report: Đọc bảng test 8 cột
    Report-->>Gate: Danh sách rỗng
    Gate->>Report: Ghi evidence.md
    Report-->>Gate: ALL VERIFIED (câu cố định)
    Gate--xAgent: ok true, task thành fixed
```

### Directory Structure Changes
```text
.
├── assets/agents/skills/
│   ├── [MODIFY] index.ts                      # only-one-apply 0.0.22
│   └── only-one-apply/
│       ├── [MODIFY] SKILL.md                  # Hướng dẫn --verified và --skipped
│       └── scripts/
│           ├── [MODIFY] aggregate-evidence.ts # Đọc đúng bảng, ghi đúng trạng thái
│           └── [MODIFY] close-out.ts          # Chặn khi còn ca chưa khai báo
└── test/skills/
    ├── [MODIFY] aggregateEvidence.test.ts     # TC-01, TC-02
    └── [MODIFY] applyCloseOutGate.test.ts     # TC-03, TC-04, TC-05
```

## Section 2. Defect User Story & Reproduction Scenarios

### Story 1: Chặn chốt task khi còn ca chưa chạy [BUGFIX]
- **User Story**: Là người dùng, tôi muốn task chỉ hoàn tất khi mọi ca test đã có kết quả.
- **Actual Defect Scenario**: Còn `TC-05` chưa chạy, `close-out.ts` vẫn trả `ok: true`.
- **Expected Acceptance Scenario**: Script trả `ok: false` và nêu tên ca còn thiếu.
  - *Test trường hợp: TC-03, TC-04, TC-05*
  - *Serving Files*:
    - `[TEST]` `test/skills/applyCloseOutGate.test.ts`
    - `[MODIFY]` `assets/agents/skills/only-one-apply/scripts/close-out.ts`

```mermaid
flowchart TD
    start["Agent chạy close-out"] --> check{"Mọi Test ID đã có kết quả?"}
    check -->|"Không"| block["ok false, nêu ID còn thiếu"]
    check -->|"Có, không bỏ qua ca nào"| full["ALL VERIFIED"]
    check -->|"Có, kèm lý do bỏ qua"| partial["PARTIALLY VERIFIED"]
```

### Story 2: `evidence.md` ghi đúng những gì đã chạy [BUGFIX]
- **User Story**: Là người đọc báo cáo, tôi muốn thấy từng ca đạt hoặc bị bỏ qua và lý do.
- **Actual Defect Scenario**: Báo cáo luôn ghi mọi kịch bản đã được thực thi.
- **Expected Acceptance Scenario**: Báo cáo liệt kê từng Test ID, số ca đã chạy và ca bị bỏ qua.
  - *Test trường hợp: TC-01, TC-02*
  - *Serving Files*:
    - `[TEST]` `test/skills/aggregateEvidence.test.ts`
    - `[MODIFY]` `assets/agents/skills/only-one-apply/scripts/aggregate-evidence.ts`

```mermaid
flowchart LR
    matrix["Bảng test trong tài liệu"] --> parse["Đọc Test ID"]
    declared["Kết quả agent khai báo"] --> merge["Ghép theo ID"]
    parse --> merge --> report["evidence.md theo từng ca"]
```

## Section 3. Test Cases & Verification Matrix

### 3.1. Defect & Invariant Traceability Matrix
| Tiêu chí Lỗi / Invariant | Mô tả Tái hiện / Ràng buộc | Test Cases / Tasks Đáp ứng | Trạng thái |
| :--- | :--- | :--- | :---: |
| **`DEF-1`** | Không đọc được bảng test 8 cột | `TC-01`, Task 1, 3 | 🟢 100% Phủ |
| **`DEF-2`** | Báo cáo khẳng định sai | `TC-02`, `TC-04`, Task 1, 2, 3 | 🟢 100% Phủ |
| **`DEF-3`** | Chốt được task khi còn ca chưa chạy | `TC-03`, `TC-05`, `TC-07`, Task 2, 4, 5 | 🟢 100% Phủ |
| **`INV-1`** | Bảng 5 cột cũ vẫn đọc được | `TC-06`, Task 3 | 🟢 100% Phủ |

### 3.2. Test Case Specification Matrix
| Test ID | Defect Ref | Story / Module | Tên Test Case (`it / test`) | Điều kiện / Dữ liệu đầu vào | Kết quả kỳ vọng (Assertions) | Loại test | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :---: |
| `TC-01` | `DEF-1` | Story 2 | `reads the 8-column test matrix of the current plan and debug templates` | Bảng 8 cột, có dấu gạch đứng đã escape | Đúng ID, module và tên từng ca | Unit | `[x]` |
| `TC-02` | `DEF-2` | Story 2 | `reports a skipped test instead of claiming full verification` | Một ca đạt, một ca bỏ qua | `PARTIALLY VERIFIED`, có lý do, không còn câu cố định | Unit | `[x]` |
| `TC-03` | `DEF-3` | Story 1 | `blocks close-out when a planned test has …` | Không khai báo; bỏ qua thiếu lý do; khai sai ID | `ok: false`, nêu `TC-01`, không ghi `evidence.md` | Unit | `[x]` |
| `TC-04` | `DEF-2` | Story 1 | `closes out with a skipped test and returns it in planPatch` | Bỏ qua kèm lý do | `ok: true`, `skippedTests` có `TC-01` | Unit | `[x]` |
| `TC-05` | `DEF-3` | Story 1 | `reads --verified and --skipped values, keeping commas and "=" inside a reason` | Chuỗi tham số CLI | Tách đúng ID và lý do | Unit | `[x]` |
| `TC-06` | `INV-1` | Story 2 | `should extract planned tests from plan.md markdown table` (có sẵn) | Bảng 5 cột in đậm | Đọc đủ hai ca | Unit | `[x]` |
| `TC-07` | `DEF-3` | Story 1 | Chạy lệnh thử `[CLI]` bên dưới | Task cũ còn `TC-05` chưa chạy | Exit code 1, `Test Gate` nêu đủ 5 ID, `evidence.md` không đổi | Trial | `[x]` |

### Automated Test Execution Commands
- `npx vitest run test/skills/aggregateEvidence.test.ts test/skills/applyCloseOutGate.test.ts` — kỳ vọng 26 passed.
- `npx vitest run` — kỳ vọng 684 passed; 15 lỗi có sẵn từ trước không đổi.
- `npx eslint assets/agents/skills/index.ts assets/agents/skills/only-one-apply/scripts/aggregate-evidence.ts assets/agents/skills/only-one-apply/scripts/close-out.ts test/skills/aggregateEvidence.test.ts test/skills/applyCloseOutGate.test.ts`
- `npx prettier --check assets/agents/skills/index.ts assets/agents/skills/only-one-apply/scripts/aggregate-evidence.ts assets/agents/skills/only-one-apply/scripts/close-out.ts test/skills/aggregateEvidence.test.ts test/skills/applyCloseOutGate.test.ts`

### Lệnh chạy thử `[CLI]` (TC-07)
```bash
npx tsx assets/agents/skills/only-one-apply/scripts/close-out.ts only-one/tasks/202612242246-skill-path-rewrite-scope --skip-scope-check --test-cmd "trial" --passed 1 --total 1 --duration 0s
```

### Kết quả thử bản vá trên bản sao repo
- **Test mục tiêu**: Trước khi vá 7 failed; sau khi vá không còn ca lỗi nào.
- **Toàn bộ test**: 684 passed, 15 failed, 4 skipped; đúng 15 ca đã lỗi từ trước.
- **Chạy lại task cũ**: Không khai báo thì bị chặn. Khai bỏ qua `TC-05` thì ghi `PARTIALLY VERIFIED (1 skipped)`.
- **ESLint, Prettier, `tsc`**: Đều sạch.

### Khi apply và sau đó
1. Bản đã cài vẫn là 0.0.21. Khi chốt task này, chạy `assets/agents/skills/only-one-apply/scripts/close-out.ts` trong repo để dùng cổng mới.
2. Build lại CLI, rồi chạy `/only-one-agent-setup` để cập nhật Antigravity và Claude.

## Section 4. File Changes

### 1. `[MODIFY]` `test/skills/aggregateEvidence.test.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `1 (Track QA)`
- **Depends On**: None.
- **Context**: Test hiện tại chỉ có bảng 5 cột in đậm, nên không lộ lỗi đọc bảng 8 cột.
- **Target Symbols / AST Seams**: `describe('Aggregate Evidence Module')`.
- **Invariants**: Ca đọc bảng 5 cột cũ vẫn phải đạt.

> **Action**: Thêm TC-01 và TC-02.

**Test checklist**
- [ ] Đã tái sử dụng fixture có sẵn.
- [ ] Test chỉ bao phủ hành vi lỗi cần vá.
- **Decision**: Dùng lại `testDir` và `ensureEvidenceDirs` có sẵn.
- **Rejected alternative**: Đọc `debug.md` thật của task cũ; test sẽ hỏng khi task được dọn.

```diff
@@ -53,6 +53,46 @@ describe('Aggregate Evidence Module', () => {
         expect(tests[1].id).toBe('TC-API-01');
     });
 
+    it('TC-01: reads the 8-column test matrix of the current plan and debug templates', () => {
+        const planPath = join(testDir, 'plan.md');
+        ensureEvidenceDirs(testSlug, true, process.cwd());
+        writeFileSync(
+            planPath,
+            [
+                '| Test ID | Defect Ref | Story / Module | Tên Test Case | Đầu vào | Kỳ vọng | Loại test | Status |',
+                '| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :---: |',
+                '| `TC-01` | `DEF-1` | Story 2 | `keeps a \\| b` | Câu nhắc | Giữ nguyên | Unit | `[ ]` |',
+                '| `TC-05` | `DEF-2` | Story 1 | Chạy thử `setup` | Lockfile | Biến mất | Trial | `[ ]` |',
+            ].join('\n'),
+            'utf8',
+        );
+
+        expect(extractPlannedTestsFromPlan(planPath)).toEqual([
+            { id: 'TC-01', module: 'Story 2', description: '`keeps a \\| b`' },
+            { id: 'TC-05', module: 'Story 1', description: 'Chạy thử `setup`' },
+        ]);
+    });
+
+    it('TC-02: reports a skipped test instead of claiming full verification', () => {
+        const report = generateEvidenceReport({
+            taskSlug: testSlug,
+            title: 'Skipped Trial Task',
+            testSuite: { total: 3, passed: 3, failed: 0, status: 'PASS', duration: '0.1s', command: 'npm test' },
+            plannedTestCases: [
+                { id: 'TC-01', status: 'PASS', module: 'Story 2', description: 'keeps paths' },
+                { id: 'TC-05', status: 'SKIPPED', module: 'Story 1', reason: 'cần HOME tạm', description: 'Chạy thử setup' },
+            ],
+        });
+
+        expect(report).toContain('status: partial');
+        expect(report).toContain('⚠️ PARTIALLY VERIFIED (1 skipped)');
+        expect(report).toContain('⏭️ SKIPPED: cần HOME tạm');
+        expect(report).toContain('- [ ] Đã chạy 1/2 kịch bản kiểm thử trong kế hoạch; bỏ qua: TC-05.');
+        expect(report).not.toContain('ALL VERIFIED');
+        expect(report).not.toContain('Toàn bộ kịch bản');
+        expect(report).not.toContain('- [x] Lệnh chạy thử thực tế');
+    });
+
     it('should generate well-structured evidence.md with planned tests and runtime sanity output', () => {
         const report = generateEvidenceReport({
             taskSlug: testSlug,
```

### 2. `[MODIFY]` `test/skills/applyCloseOutGate.test.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `1 (Track QA)`
- **Depends On**: None.
- **Context**: Bốn ca có sẵn chốt task mà không khai báo kết quả cho `TC-01` trong plan mẫu.
- **Target Symbols / AST Seams**: `runCloseOutGate`, `parseVerifiedTests`, `parseSkippedTests`.
- **Invariants**: Ca chặn scope drift giữ nguyên.

> **Action**: Thêm TC-03, TC-04, TC-05; khai báo `verifiedTests` cho bốn ca có sẵn.

**Test checklist**
- [ ] Đã tái sử dụng fixture có sẵn.
- [ ] Test chỉ bao phủ hành vi lỗi cần vá.
- **Decision**: Dùng lại plan mẫu trong `beforeEach`.
- **Rejected alternative**: Bỏ `TC-01` khỏi plan mẫu; sẽ mất phần kiểm tra cổng mới.

```diff
@@ -8,6 +8,8 @@ import { afterEach, beforeEach, describe, expect, it } from 'vitest';
 import { captureBaselineSnapshot } from '../../assets/agents/skills/only-one-apply/scripts/check-scope-alignment';
 import {
     collectHybridTokenUsage,
+    parseSkippedTests,
+    parseVerifiedTests,
     runCloseOutGate,
     updatePlanDocumentAtomically,
 } from '../../assets/agents/skills/only-one-apply/scripts/close-out';
@@ -54,6 +56,7 @@ describe('Apply Atomic Close-Out Gate & Hybrid Token Collector', () => {
         const result = runCloseOutGate({
             baseDir: tempDir,
             taskRef: 'sample-task',
+            verifiedTests: ['TC-01'],
             actualChangedFiles: ['src/index.ts'],
             testSuite: { total: 5, passed: 5, failed: 0, status: 'PASS', duration: '0.4s', command: 'npm test' },
         });
@@ -72,6 +75,7 @@ describe('Apply Atomic Close-Out Gate & Hybrid Token Collector', () => {
             writePlan: true,
             baseDir: tempDir,
             taskRef: 'sample-task',
+            verifiedTests: ['TC-01'],
             actualChangedFiles: ['src/index.ts'],
             testSuite: { total: 5, passed: 5, failed: 0, status: 'PASS', duration: '0.4s', command: 'npm test' },
         });
@@ -113,6 +117,7 @@ describe('Apply Atomic Close-Out Gate & Hybrid Token Collector', () => {
         const result = runCloseOutGate({
             baseDir: tempDir,
             taskRef: tsFolder,
+            verifiedTests: ['TC-01'],
             testSuite: { total: 1, passed: 1, failed: 0, status: 'PASS', duration: '0.1s', command: 'npm test' },
         });
 
@@ -120,6 +125,48 @@ describe('Apply Atomic Close-Out Gate & Hybrid Token Collector', () => {
         expect(result.ok).toBe(true);
     });
 
+    it.each([
+        ['no result', {}],
+        ['a skip without a reason', { skippedTests: { 'TC-01': ' ' } }],
+        ['a result for another ID', { verifiedTests: ['TC-02'] }],
+    ])('TC-03: blocks close-out when a planned test has %s', (_label, declared) => {
+        const result = runCloseOutGate({
+            ...declared,
+            baseDir: tempDir,
+            taskRef: tsFolder,
+            actualChangedFiles: ['src/index.ts'],
+            testSuite: { total: 5, passed: 5, failed: 0, status: 'PASS', duration: '0.4s', command: 'npm test' },
+        });
+
+        expect(result.ok).toBe(false);
+        expect(result.error).toContain('Test Gate');
+        expect(result.error).toContain('TC-01');
+        expect(existsSync(join(taskDir, 'evidence.md'))).toBe(false);
+    });
+
+    it('TC-04: closes out with a skipped test and returns it in planPatch', () => {
+        const result = runCloseOutGate({
+            baseDir: tempDir,
+            taskRef: tsFolder,
+            actualChangedFiles: ['src/index.ts'],
+            skippedTests: { 'TC-01': 'cần HOME tạm' },
+            testSuite: { total: 5, passed: 5, failed: 0, status: 'PASS', duration: '0.4s', command: 'npm test' },
+        });
+
+        expect(result.ok).toBe(true);
+        expect(result.planPatch).toMatchObject({ verifiedTests: [], skippedTests: ['TC-01'] });
+        expect(readFileSync(join(taskDir, 'evidence.md'), 'utf8')).toContain('⏭️ SKIPPED: cần HOME tạm');
+    });
+
+    it('TC-05: reads --verified and --skipped values, keeping commas and "=" inside a reason', () => {
+        expect(parseVerifiedTests('TC-01, TC-02')).toEqual(['TC-01', 'TC-02']);
+        expect(parseVerifiedTests(undefined)).toEqual([]);
+        expect(parseSkippedTests('TC-05=cần HOME=tạm, chưa có; TC-06 = thiếu mạng')).toEqual({
+            'TC-05': 'cần HOME=tạm, chưa có',
+            'TC-06': 'thiếu mạng',
+        });
+    });
+
     it('preserves original CRLF line endings when updating plan.md atomically', () => {
         updatePlanDocumentAtomically(planPath, { completedAt: '2026-12-14', evidenceLink: 'file:///tmp/evidence.md' });
         const updated = readFileSync(planPath, 'utf8');
@@ -281,6 +328,7 @@ describe('Apply Atomic Close-Out Gate & Hybrid Token Collector', () => {
         const result = runCloseOutGate({
             baseDir: tempDir,
             taskRef: tsFolder,
+            verifiedTests: ['TC-01'],
             actualChangedFiles: ['dirty-prev.ts', 'src/index.ts'],
             testSuite: { total: 5, passed: 5, failed: 0, status: 'PASS', duration: '0.4s', command: 'npm test' },
         });
```

### 3. `[MODIFY]` `assets/agents/skills/only-one-apply/scripts/aggregate-evidence.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Depends On**: ### 1.
- **Context**: Regex chỉ khớp mã in đậm, và phần cuối báo cáo là câu cố định.
- **Target Symbols / AST Seams**: `extractPlannedTestsFromPlan`, `generateEvidenceReport`, `PlannedTestCase`.
- **Invariants**: Bảng 5 cột cũ vẫn đọc được; bố cục các section không đổi.

> **Action**: Đọc cả hai dạng bảng và viết trạng thái theo dữ liệu thật.

**Ponytail checklist**
- [ ] Bắt buộc theo nguyên nhân gốc đã chứng minh.
- [ ] Diff tối thiểu, không thêm phụ thuộc.
- **Decision**: Tách `PlannedTest` không có trạng thái, để không ca nào tự động thành `PASS`.
- **Rejected alternative**: Chỉ nới regex; mọi ca vẫn bị gán `PASS`. File chưa đạt Prettier từ trước, nên diff có vài dòng chỉ đổi định dạng để qua Format Gate.

```diff
@@ -1,11 +1,15 @@
 import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
 import { basename, dirname, join, resolve } from 'node:path';
 
-export interface PlannedTestCase {
+export interface PlannedTest {
     id: string;
     module: string;
     description: string;
-    status: 'PASS' | 'FAIL';
+}
+
+export interface PlannedTestCase extends PlannedTest {
+    status: 'PASS' | 'FAIL' | 'SKIPPED';
+    reason?: string;
 }
 
 export interface RuntimeSanityCheck {
@@ -100,23 +104,45 @@ export function resolveTaskDir(taskRef: string, baseDir = process.cwd()): Resolv
     return { taskDir: join(tasksRoot, fallbackName), folderName: fallbackName, slug: fallbackSlug };
 }
 
-export function extractPlannedTestsFromPlan(planPath: string): PlannedTestCase[] {
+const PLANNED_TEST_ID_RE = /^[*`]*(TC-[A-Z0-9_-]+)[*`]*$/i;
+const CURRENT_MATRIX_COLUMNS = 8;
+
+export function extractPlannedTestsFromPlan(planPath: string): PlannedTest[] {
     if (!existsSync(planPath)) return [];
-    const content = readFileSync(planPath, 'utf8');
-    const tableRegex = /\|\s*\*\*(TC-[A-Z0-9_-]+)\*\*\s*\|\s*`?([^|]+?)`?\s*\|\s*[^|]+\|\s*([^|]+?)\s*\|/gi;
-    const testCases: PlannedTestCase[] = [];
-    let match: RegExpExecArray | null;
-
-    while ((match = tableRegex.exec(content)) !== null) {
-        testCases.push({
-            id: match[1].trim(),
-            module: match[2].trim(),
-            description: match[3].trim(),
-            status: 'PASS',
-        });
+    const tests: PlannedTest[] = [];
+
+    for (const line of readFileSync(planPath, 'utf8').split(/\r?\n/)) {
+        if (!line.startsWith('|')) continue;
+        const cells = line
+            .split(/(?<!\\)\|/)
+            .slice(1, -1)
+            .map((cell) => cell.trim());
+        const id = PLANNED_TEST_ID_RE.exec(cells[0] ?? '')?.[1];
+        if (!id) continue;
+        // The current matrix has a "Defect Ref" column before the module; the older 5-column one does not.
+        const module = (cells.length >= CURRENT_MATRIX_COLUMNS ? cells[2] : cells[1]) ?? '';
+        tests.push({ id, module: module.replace(/^`|`$/g, ''), description: cells[3] ?? '' });
     }
 
-    return testCases;
+    return tests;
+}
+
+function formatPlannedTestStatus({ status, reason }: PlannedTestCase): string {
+    if (status === 'SKIPPED') return `⏭️ SKIPPED: ${reason}`;
+    return status === 'PASS' ? '✅ PASS' : '❌ FAIL';
+}
+
+function formatOverallStatus(suiteStatus: 'PASS' | 'FAIL', skippedCount: number): string {
+    if (suiteStatus === 'FAIL') return '❌ VERIFICATION FAILED';
+    return skippedCount > 0 ? `⚠️ PARTIALLY VERIFIED (${skippedCount} skipped)` : '✅ ALL VERIFIED';
+}
+
+function formatPlannedTestSummary(tests: PlannedTestCase[]): string {
+    if (tests.length === 0) return '- Kế hoạch không khai báo Test ID; chỉ có kết quả test suite ở trên.';
+    const skippedIds = tests.filter((test) => test.status === 'SKIPPED').map((test) => test.id);
+    if (skippedIds.length === 0) return `- [x] Đã chạy ${tests.length}/${tests.length} kịch bản kiểm thử trong kế hoạch.`;
+    const executed = tests.length - skippedIds.length;
+    return `- [ ] Đã chạy ${executed}/${tests.length} kịch bản kiểm thử trong kế hoạch; bỏ qua: ${skippedIds.join(', ')}.`;
 }
 
 export function ensureEvidenceDirs(taskSlug: string, hasImages = false, baseDir = process.cwd()) {
@@ -133,10 +159,12 @@ export function ensureEvidenceDirs(taskSlug: string, hasImages = false, baseDir
 
 export function generateEvidenceReport(data: EvidenceReportData): string {
     const now = new Date().toISOString();
+    const plannedTests = data.plannedTestCases ?? [];
+    const skippedCount = plannedTests.filter((test) => test.status === 'SKIPPED').length;
 
-    const conceptRows = (data.conceptCriteria || []).map((cc) =>
-        `| ${cc.criterion} | ${cc.trials} | ${cc.evidence} | ${cc.status === 'PASS' ? '✅ PASS' : '❌ FAIL'} |`
-    ).join('\n');
+    const conceptRows = (data.conceptCriteria || [])
+        .map((cc) => `| ${cc.criterion} | ${cc.trials} | ${cc.evidence} | ${cc.status === 'PASS' ? '✅ PASS' : '❌ FAIL'} |`)
+        .join('\n');
 
     const conceptSection = conceptRows
         ? `
@@ -152,27 +180,32 @@ ${conceptRows}
     const visualSectionNum = conceptSection ? '5' : '4';
     const summarySectionNum = conceptSection ? '6' : '5';
 
-    const plannedTestRows = (data.plannedTestCases || []).map((tc) =>
-        `| **${tc.id}** | \`${tc.module}\` | ${tc.description} | ${tc.status === 'PASS' ? '✅ PASS' : '❌ FAIL'} |`
-    ).join('\n');
+    const plannedTestRows = plannedTests
+        .map((tc) => `| **${tc.id}** | \`${tc.module}\` | ${tc.description} | ${formatPlannedTestStatus(tc)} |`)
+        .join('\n');
 
-    const sanityRows = (data.runtimeSanityChecks || []).map((sc) => `
+    const sanityRows = (data.runtimeSanityChecks || [])
+        .map(
+            (sc) => `
 #### Lệnh chạy thử: \`${sc.command}\`
 - **Mã thoát (Exit Code)**: \`${sc.exitCode}\` (${sc.status === 'PASS' ? '✅ Thành công' : '❌ Thất bại'})
 - **Kết quả in ra thực tế (Stdout/Stderr)**:
 \`\`\`text
 ${sc.outputSnippet.trim()}
 \`\`\`
-`).join('\n');
+`,
+        )
+        .join('\n');
 
-    const imageSection = data.imageArtifacts && data.imageArtifacts.length > 0
-        ? `
+    const imageSection =
+        data.imageArtifacts && data.imageArtifacts.length > 0
+            ? `
 ## ${visualSectionNum}. Visual Evidence (Ảnh chụp màn hình)
 | Tên ảnh | Trạng thái | Đường dẫn | Mô tả |
 | :--- | :--- | :--- | :--- |
 ${data.imageArtifacts.map((img) => `| ${img.name} | ${img.status} | [Xem ảnh](${img.link}) | ${img.summary} |`).join('\n')}
 `
-        : '';
+            : '';
 
     const tokenLine = data.tokenUsage
         ? (() => {
@@ -186,32 +219,33 @@ ${data.imageArtifacts.map((img) => `| ${img.name} | ${img.status} | [Xem ảnh](
 
     return `---
 task_slug: ${data.taskSlug}
-status: verified
+status: ${skippedCount > 0 ? 'partial' : 'verified'}
 verified_at: ${now}
 ---
 
 # Runtime Verification Report: ${data.title}
 
 ## 1. Executive Summary
-- **Overall Status**: ${data.testSuite.status === 'PASS' ? '✅ ALL VERIFIED' : '❌ VERIFICATION FAILED'}
+- **Overall Status**: ${formatOverallStatus(data.testSuite.status, skippedCount)}
 - **Test Suite**: \`${data.testSuite.command}\` (${data.testSuite.passed}/${data.testSuite.total} passed in ${data.testSuite.duration})
 - **Verified At**: ${now}${tokenLine}
 ${conceptSection}
 ## ${testSectionNum}. Test Execution Details (Theo Kế hoạch Plan)
-${plannedTestRows
-    ? `| Test ID | Module Mục tiêu | Kịch bản / Mô tả Kiểm thử | Trạng thái |
+${
+    plannedTestRows
+        ? `| Test ID | Module Mục tiêu | Kịch bản / Mô tả Kiểm thử | Trạng thái |
 | :--- | :--- | :--- | :--- |
 ${plannedTestRows}`
-    : `| Suite | Lệnh kiểm thử | Kết quả | Thời gian |
+        : `| Suite | Lệnh kiểm thử | Kết quả | Thời gian |
 | :--- | :--- | :--- | :--- |
-| Main Suite | \`${data.testSuite.command}\` | ${data.testSuite.passed}/${data.testSuite.total} passed | ${data.testSuite.duration} |`}
+| Main Suite | \`${data.testSuite.command}\` | ${data.testSuite.passed}/${data.testSuite.total} passed | ${data.testSuite.duration} |`
+}
 
 ## ${sanitySectionNum}. Runtime Sanity & Trial Execution Output (Chạy thử Thực tế)
 ${sanityRows || '_Không có bước chạy thử CLI/Web độc lập; toàn bộ đã được kiểm tra qua test suite tự động._'}
 ${imageSection}
 ## ${summarySectionNum}. Acceptance Criteria Traceability
-- [x] Toàn bộ kịch bản kiểm thử trong kế hoạch (Plan) đã được thực thi và thẩm định.
-- [x] Lệnh chạy thử thực tế (Runtime Sanity Check) được thực thi và in kết quả chính xác.
+${formatPlannedTestSummary(plannedTests)}
 `;
 }
 
```

### 4. `[MODIFY]` `assets/agents/skills/only-one-apply/scripts/close-out.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Depends On**: ### 2, ### 3.
- **Context**: Cổng chốt không đối soát Test ID trước khi trả `ok: true`.
- **Target Symbols / AST Seams**: `runCloseOutGate`, `PlanPatch`, `parseVerifiedTests`, `parseSkippedTests`.
- **Invariants**: Thứ tự cổng scope, lint, format không đổi; plan không có Test ID vẫn chốt được.

> **Action**: Từ chối chốt khi còn Test ID chưa khai báo kết quả.

**Ponytail checklist**
- [ ] Bắt buộc theo nguyên nhân gốc đã chứng minh.
- [ ] Diff tối thiểu, không thêm phụ thuộc.
- **Decision**: Agent khai báo qua `--verified` và `--skipped`; cổng chạy trước khi ghi `evidence.md`.
- **Rejected alternative**: Đọc cột Status `[ ]`; cột này chỉ được cập nhật sau khi chốt nên cổng sẽ luôn chặn.

```diff
@@ -4,7 +4,7 @@ import { dirname, join, resolve } from 'node:path';
 
 // @ts-expect-error -- pure ESM .mjs hook library has no .d.ts declaration file
 import { loadLatestSessionMetrics } from '../../../hooks/lib/hook-core.mjs';
-import type { ConceptCriterion, ImageArtifact, RuntimeSanityCheck, TokenUsageSummary } from './aggregate-evidence.js';
+import type { ConceptCriterion, ImageArtifact, PlannedTestCase, RuntimeSanityCheck, TokenUsageSummary } from './aggregate-evidence.js';
 import { extractPlannedTestsFromPlan, resolveTaskDir, saveEvidenceDoc } from './aggregate-evidence.js';
 import type { GitChanges } from './check-scope-alignment.js';
 import {
@@ -56,6 +56,8 @@ export interface CloseOutOptions {
     sessionId?: string;
     actualChangedFiles?: string[];
     lintCompanions?: string[];
+    verifiedTests?: string[];
+    skippedTests?: Record<string, string>;
     skipScopeCheck?: boolean;
     dryRun?: boolean;
     writePlan?: boolean;
@@ -66,6 +68,8 @@ export interface PlanPatch {
     finalStatus: 'done' | 'fixed';
     completedAt: string;
     evidenceLink: string;
+    verifiedTests: string[];
+    skippedTests: string[];
 }
 
 export interface CloseOutResult {
@@ -360,6 +364,25 @@ export function runCloseOutGate(options: CloseOutOptions): CloseOutResult {
         };
     }
 
+    const plannedTests = extractPlannedTestsFromPlan(planPath);
+    const skippedReasons = options.skippedTests ?? {};
+    const isSkipped = (id: string) => Boolean(skippedReasons[id]?.trim());
+    const undeclaredIds = plannedTests.map(({ id }) => id).filter((id) => !isSkipped(id) && !options.verifiedTests?.includes(id));
+    if (undeclaredIds.length > 0) {
+        return {
+            ok: false,
+            error: `Test Gate: chưa có kết quả cho ${undeclaredIds.join(', ')}. Chạy test rồi truyền --verified "TC-01,TC-02", hoặc --skipped "TC-03=lý do".`,
+            resolvedTaskDir: resolved.taskDir,
+            folderName: resolved.folderName,
+            slug: resolved.slug,
+            tokenUsage,
+            planUpdated: false,
+        };
+    }
+    const plannedTestCases: PlannedTestCase[] = plannedTests.map((test) =>
+        isSkipped(test.id) ? { ...test, status: 'SKIPPED', reason: skippedReasons[test.id].trim() } : { ...test, status: 'PASS' },
+    );
+
     const lint = runLintGate(baseDir, changedFiles);
     const format = runFormatGate(baseDir, changedFiles);
     if (lint.status === 'FAIL' || format.status === 'FAIL') {
@@ -390,7 +413,6 @@ export function runCloseOutGate(options: CloseOutOptions): CloseOutResult {
         });
     }
 
-    const plannedTestCases = extractPlannedTestsFromPlan(planPath);
     const evidenceLink = saveEvidenceDoc(
         {
             taskSlug: resolved.folderName,
@@ -420,7 +442,14 @@ export function runCloseOutGate(options: CloseOutOptions): CloseOutResult {
 
     const completedAt = new Date().toISOString().slice(0, 10);
     const finalStatus: 'done' | 'fixed' = planPath.endsWith('debug.md') ? 'fixed' : 'done';
-    const planPatch: PlanPatch = { planPath, finalStatus, completedAt, evidenceLink };
+    const planPatch: PlanPatch = {
+        planPath,
+        finalStatus,
+        completedAt,
+        evidenceLink,
+        verifiedTests: plannedTestCases.filter(({ status }) => status === 'PASS').map(({ id }) => id),
+        skippedTests: plannedTestCases.filter(({ status }) => status === 'SKIPPED').map(({ id }) => id),
+    };
     let planUpdated = false;
     if (options.writePlan) {
         updatePlanDocumentAtomically(planPath, { evidenceLink, completedAt, finalStatus });
@@ -446,12 +475,28 @@ function parseArg(args: string[], flag: string): string | undefined {
     return idx !== -1 && idx + 1 < args.length ? args[idx + 1] : undefined;
 }
 
+export function parseVerifiedTests(value?: string): string[] {
+    return (value ?? '')
+        .split(',')
+        .map((id) => id.trim())
+        .filter(Boolean);
+}
+
+/** Parses `TC-05=reason; TC-06=reason`; an entry without a reason stays empty so the gate rejects it. */
+export function parseSkippedTests(value?: string): Record<string, string> {
+    const entries = (value ?? '').split(';').map((entry): [string, string] => {
+        const [id, ...reason] = entry.split('=');
+        return [id.trim(), reason.join('=').trim()];
+    });
+    return Object.fromEntries(entries.filter(([id]) => id));
+}
+
 if (process.argv[1] && resolve(process.argv[1]) === resolve(import.meta.filename || '')) {
     const args = process.argv.slice(2);
     const taskRef = args[0];
     if (!taskRef || taskRef.startsWith('--')) {
         console.error(
-            'Usage: npx tsx close-out.ts <task-folder-or-plan> --test-cmd "<cmd>" --passed <n> --total <n> --duration "<d>" [--lint-companion <file,file>] [--transcript <path>] [--write-plan] [--dry-run]',
+            'Usage: npx tsx close-out.ts <task-folder-or-plan> --test-cmd "<cmd>" --passed <n> --total <n> --duration "<d>" [--verified "<TC,TC>"] [--skipped "<TC=reason;TC=reason>"] [--lint-companion <file,file>] [--transcript <path>] [--write-plan] [--dry-run]',
         );
         process.exit(1);
     }
@@ -470,6 +515,8 @@ if (process.argv[1] && resolve(process.argv[1]) === resolve(import.meta.filename
             total,
             duration: parseArg(args, '--duration') || '0s',
         },
+        verifiedTests: parseVerifiedTests(parseArg(args, '--verified')),
+        skippedTests: parseSkippedTests(parseArg(args, '--skipped')),
         lintCompanions: parseArg(args, '--lint-companion')?.split(','),
         transcriptPath: parseArg(args, '--transcript'),
         sessionId: parseArg(args, '--session-id'),
```

### 5. `[MODIFY]` `assets/agents/skills/only-one-apply/SKILL.md`

- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: `2 (Track Dev)`
- **Depends On**: ### 4.
- **Context**: Skill chưa hướng dẫn khai báo ca đã chạy và ca bỏ qua.
- **Target Symbols / AST Seams**: `Available Scripts`, `Step 5`.
- **Invariants**: Mỗi câu hướng dẫn không quá 20 từ.

> **Action**: Thêm hai cờ mới và quy tắc báo cáo phần bị bỏ qua.

**Ponytail checklist**
- [ ] Bắt buộc theo nguyên nhân gốc đã chứng minh.
- [ ] Diff tối thiểu, không thêm phụ thuộc.
- **Decision**: Bổ sung vào Step 5 có sẵn.
- **Rejected alternative**: Thêm một step riêng; làm skill dài hơn mà không thêm ý.

```diff
@@ -35 +35 @@ This skill executes an approved plan, debug document, or review finding set with
-- **`scripts/close-out.ts`**: Cổng chốt nhiệm vụ Fail-Closed (kiểm tra scope, chạy ESLint và `prettier --check` trên file đã sửa, đo token Hybrid, sinh `evidence.md`, cập nhật `plan.md` giữ nguyên EOL).
+- **`scripts/close-out.ts`**: Cổng chốt nhiệm vụ Fail-Closed (kiểm tra scope, đối soát Test ID, chạy ESLint và `prettier --check` trên file đã sửa, đo token Hybrid, sinh `evidence.md`, cập nhật `plan.md` giữ nguyên EOL).
@@ -37 +37 @@ This skill executes an approved plan, debug document, or review finding set with
-  npx tsx assets/agents/skills/only-one-apply/scripts/close-out.ts <task-folder> --test-cmd "<cmd>" --passed <n> --total <n> --duration "<d>" [--lint-companion <file,file>]
+  npx tsx assets/agents/skills/only-one-apply/scripts/close-out.ts <task-folder> --test-cmd "<cmd>" --passed <n> --total <n> --duration "<d>" --verified "<TC-01,TC-02>" [--skipped "<TC-03=lý do;TC-04=lý do>"] [--lint-companion <file,file>]
@@ -243,0 +244 @@ Main Agent directly executes task blocks in sequence adhering strictly to `Depen
+   - Nếu bỏ qua lệnh nào: ghi rõ lệnh và lý do trong walkthrough.
@@ -249,0 +251,3 @@ Main Agent directly executes task blocks in sequence adhering strictly to `Depen
+   - Truyền `--verified` cho Test ID đã chạy và đạt trong phiên này; truyền `--skipped` kèm lý do cho ID chưa chạy.
+   - Cấm khai `--verified` cho ca chưa chạy. Nếu ca chạy được, hãy chạy thay vì bỏ qua.
+   - Trong bảng Section 3, chỉ đánh dấu `[x]` cho `planPatch.verifiedTests`; giữ `[ ]` cho `planPatch.skippedTests`.
```

### 6. `[MODIFY]` `assets/agents/skills/index.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Depends On**: ### 5.
- **Context**: `setup --update` chỉ cập nhật skill khi version tăng.
- **Target Symbols / AST Seams**: `SKILLS`.
- **Invariants**: Không đổi skill khác.

> **Action**: Tăng `only-one-apply` từ 0.0.21 lên 0.0.22.

**Ponytail checklist**
- [ ] Bắt buộc theo nguyên nhân gốc đã chứng minh.
- [ ] Diff tối thiểu, không thêm phụ thuộc.
- **Decision**: Theo CORE-004.
- **Rejected alternative**: Dùng `--force` khi cài; máy khác sẽ không nhận bản vá.

```diff
@@ -323,7 +323,7 @@ export const SKILLS: SkillManifest[] = [
     },
     {
         name: 'only-one-apply',
-        version: '0.0.21',
+        version: '0.0.22',
         description:
             'Implement tasks from an approved plan.md, debug.md, or selected findings in review.md with dependency-ordered verification.',
         sourceType: 'local',
```
