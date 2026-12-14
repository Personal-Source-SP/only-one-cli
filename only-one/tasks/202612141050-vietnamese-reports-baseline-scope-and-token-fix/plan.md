---
status: in-progress
slug: vietnamese-reports-baseline-scope-and-token-fix
created_at: 2026-12-14T03:59:30.000Z
started_at: 2026-12-14T11:08:14+07:00
completed_at: ~
pr_url: ~
branch: ~
apply_mode: current-branch
---

# Plan: Chuẩn hóa báo cáo tiếng Việt, sửa parser/baseline scope, thu thập token thực tế và chọn chế độ Apply

> **Chế độ Apply (`apply_mode`)**: `current-branch` _(Mặc định)_
>
> - [x] `current-branch` — Apply trực tiếp trên nhánh hiện tại (dùng Baseline Snapshot)
> - [ ] `worktree-auto-merge` — Worktree riêng + tự động merge và dọn khi 100% test PASS
> - [ ] `worktree-no-merge` — Worktree riêng + giữ nguyên nhánh để review / mở PR
> - [ ] `new-branch` — Tạo nhánh `task/<slug>` ngay tại chỗ (không nhân đôi worktree)

## Section 1. Directory Structure Changes

```text
test/skills/
├── [MODIFY] check-scope-alignment.test.ts        # Kiểm thử lọc fenced code block và Baseline Snapshot delta
├── [MODIFY] applyPlanStatusWaves.test.ts         # Kiểm thử bỏ qua heading giả bên trong diff block
├── [MODIFY] applyCloseOutGate.test.ts            # Kiểm thử token top-level, auto-discover workspace + subagent, baseline delta
├── [MODIFY] worktreeRunner.test.ts               # Kiểm thử recommendApplyMode và mergeWorktreeBack an toàn
└── [MODIFY] lint-skill-contracts.test.ts         # Khóa chuẩn báo cáo Tiếng Việt trên 18/18 skill only-one-*

assets/agents/skills/only-one-apply/
├── [MODIFY] SKILL.md                             # Đọc apply_mode, chụp baseline, điều phối auto-merge/keep/new-branch
└── scripts/
    ├── [MODIFY] check-scope-alignment.ts         # Thêm stripFencedCodeBlocks và Baseline Snapshot (file + sha256)
    ├── [MODIFY] worktree-runner.ts               # Thêm ApplyMode, recommendApplyMode, mergeWorktreeBack, createLocalBranch
    ├── [MODIFY] plan-status.ts                   # Tái sử dụng stripFencedCodeBlocks và anchor đầu dòng
    └── [MODIFY] close-out.ts                     # Đọc top-level token, auto-discover workspace + subagent, đối chiếu baseline

assets/agents/skills/only-one-plan/
├── [MODIFY] SKILL.md                             # Bổ sung Smart Apply Mode Picker (4 chế độ) tại Review Gate
└── assets/
    └── [MODIFY] plan-template.md                 # Bổ sung trường apply_mode vào YAML frontmatter

assets/agents/skills/only-one-debug/
├── [MODIFY] SKILL.md                             # Thêm Mandatory Vietnamese Language Invariant cho debug.md & chat
└── assets/
    └── [MODIFY] debug-template.md                # Việt hóa nội dung template debug.md, giữ nguyên 4-section chuẩn

assets/agents/skills/only-one-*/                  # 12 skill còn lại thiếu quy tắc tiếng Việt
└── [MODIFY] SKILL.md                             # Bổ sung quy tắc báo cáo khung chat Tiếng Việt (ASD-STE100)
```

### Patterns to Mirror (Chuẩn tham chiếu từ Codebase)

| Hạng mục                      | Nguồn mẫu (`path:line`)                                            | Quy ước cần bám theo                                                                                |
| :---------------------------- | :----------------------------------------------------------------- | :-------------------------------------------------------------------------------------------------- |
| Session temp persistence      | `assets/agents/hooks/lib/hook-core.mjs:118`                        | Băm SHA-256 làm tên tệp JSON trong `join(tmpdir(), 'only-one-...')`, tạo thư mục `recursive: true`. |
| Pure ESM `.js` import in TS   | `assets/agents/skills/only-one-apply/scripts/close-out.ts:15`      | Luôn dùng đuôi `.js` khi import nội bộ giữa các script TypeScript chạy qua `tsx`.                   |
| Skill Contract & STE-100 Lint | `test/skills/lint-skill-contracts.test.ts:24`                      | Mọi sửa đổi `SKILL.md` bắt buộc vượt qua `validateAllSkills(skillsRoot)` với `allValid === true`.   |
| Debug 4-Section Contract      | `assets/agents/skills/only-one-debug/scripts/validate-debug.ts:28` | Giữ nguyên tiếng Anh cho 4 heading cấp `## Section 1..4.` để không phá vỡ validator hiện có.        |

## Section 2. Story Board (User Journey & Feature Scenarios)

### Story 1: Lọc fenced code block & Kiểm tra phạm vi theo Baseline Snapshot [MODIFY]

- **User Story**: Là nhà phát triển chạy nhiều plan liên tiếp trên cùng repo, tôi muốn trình đếm task không đếm nhầm ví dụ trong diff và cổng đóng task tự trừ các file dirty có sẵn để không phải dùng `--skip-scope-check`.
- **Before**: `plan-status.ts` đếm nhầm `+### 1. [MODIFY]` nằm trong diff thành task pending giả; `close-out.ts` fail khi working tree có sẵn file chưa commit từ plan trước.
- **After**: Cả `plan-status.ts` và `check-scope-alignment.ts` loại bỏ fenced code block trước khi phân tích; `close-out.ts` tự đối chiếu delta dựa trên Baseline Snapshot (file + SHA-256 hash) lưu ngoài repo.
- **Key Scenarios**:
    - _Scenario 1 (Happy Path)_: File dirty từ plan trước không đổi hash trong phiên này được loại trừ khỏi `unexpectedFiles`, đóng task thành công không cần `--skip-scope-check`.
        - _Serving Files_:
            - `[TEST]` `test/skills/check-scope-alignment.test.ts`
            - `[MODIFY]` `assets/agents/skills/only-one-apply/scripts/check-scope-alignment.ts`
    - _Scenario 2 (Boundary / Edge Cases)_: File đã dirty từ trước nhưng bị agent sửa thêm trong phiên này (thay đổi SHA-256 hash) vẫn bị phát hiện là scope drift.
        - _Serving Files_:
            - `[TEST]` `test/skills/check-scope-alignment.test.ts`
            - `[MODIFY]` `assets/agents/skills/only-one-apply/scripts/check-scope-alignment.ts`
    - _Scenario 3 (Failure / Error Handling)_: Plan chứa ví dụ heading trong khối ` ```diff ` không làm tăng tổng số task hoặc sinh item pending giả.
        - _Serving Files_:
            - `[TEST]` `test/skills/applyPlanStatusWaves.test.ts`
            - `[MODIFY]` `assets/agents/skills/only-one-apply/scripts/plan-status.ts`

```mermaid
flowchart LR
    A["Bắt đầu /only-one-apply"] -->|"Chụp Baseline (file + sha256) ngoài repo"| B["Thực thi Waves"]
    B -->|"Đóng task qua close-out.ts"| C["Tính Delta = Current trừ Baseline không đổi hash"]
    C -->|"Khớp plan.md"| D["PASS và xóa Baseline"]
    C -->|"Có file ngoài plan hoặc đổi hash"| E["Fail-Closed chặn status done"]
```

### Story 2: Tự động thu thập Token thực tế (Main Agent + Subagents) [MODIFY]

- **User Story**: Là người dùng theo dõi chi phí chạy task, tôi muốn `close-out.ts` tự tìm đúng nhật ký phiên của workspace hiện tại và cộng gộp cả token subagent để hiển thị số token thực tế thay vì `0`.
- **Before**: `close-out.ts` chỉ đọc `record.usage` và không tự tìm `transcript.jsonl`, khiến token luôn hiển thị `0`.
- **After**: `close-out.ts` đọc cả trường cấp gốc (`input_tokens`, `cache_read_tokens`, `output_tokens`), tự dò transcript mới nhất khớp workspace, cộng gộp transcript của subagent và fallback sang ước lượng khi thiếu log.
- **Key Scenarios**:
    - _Scenario 1 (Happy Path)_: Không truyền `--transcript`, hệ thống tự tìm transcript khớp workspace, trích xuất chính xác `mainAgentTokens` và `subagentTokens` với nhãn `exact`.
        - _Serving Files_:
            - `[TEST]` `test/skills/applyCloseOutGate.test.ts`
            - `[MODIFY]` `assets/agents/skills/only-one-apply/scripts/close-out.ts`
    - _Scenario 2 (Security / Privacy)_: Chuỗi văn bản hội thoại hoặc secret trong JSONL tuyệt đối không xuất hiện trong kết quả đầu ra.
        - _Serving Files_:
            - `[TEST]` `test/skills/applyCloseOutGate.test.ts`
            - `[MODIFY]` `assets/agents/skills/only-one-apply/scripts/close-out.ts`

```mermaid
flowchart LR
    A["close-out.ts chạy"] --> B{"Có cờ --transcript?"}
    B -->|"Có"| C["Đọc trực tiếp JSONL"]
    B -->|"Không"| D["Tự dò transcript.jsonl mới nhất khớp workspace"]
    C --> E["Cộng top-level tokens và lần theo subagent IDs"]
    D --> E
    E -->|"Có dữ liệu"| F["Xuất nhãn exact (Main + Subagents)"]
    E -->|"Không có log"| G["Fallback sang ước lượng (~est)"]
```

### Story 3: Chọn chế độ Apply thông minh tại `/only-one-plan` và Auto-Merge an toàn [MODIFY]

- **User Story**: Là PM duyệt kế hoạch, tôi muốn `/only-one-plan` gợi ý mặc định thông minh và cho tôi chọn nhanh 1 trong 4 chế độ Apply (`current-branch`, `worktree-auto-merge`, `worktree-no-merge`, `new-branch`) ngay khi chốt plan.
- **Before**: `/only-one-plan` chỉ in một lệnh `/only-one-apply` tĩnh; `worktree-runner.ts` chưa có bước merge có kiểm soát về nhánh gốc.
- **After**: `/only-one-plan` hiển thị bảng 4 chế độ kèm Smart Default, lưu `apply_mode` vào frontmatter `plan.md`; `worktree-runner.ts` hỗ trợ `recommendApplyMode`, `createLocalBranch` và `mergeWorktreeBack` an toàn (giữ nguyên worktree nếu nhánh gốc dirty hoặc conflict).
- **Key Scenarios**:
    - _Scenario 1 (Happy Path)_: Mặc định luôn chọn `current-branch`; chuyển `worktree-auto-merge` khi yêu cầu cô lập (`preferWorktree`), và `worktree-no-merge` khi là refactor lớn/breaking.
        - _Serving Files_:
            - `[TEST]` `test/skills/worktreeRunner.test.ts`
            - `[MODIFY]` `assets/agents/skills/only-one-apply/scripts/worktree-runner.ts`
    - _Scenario 2 (Failure / Safety Guard)_: Khi `mergeWorktreeBack` phát hiện nhánh gốc đang dirty hoặc merge conflict, hủy merge ngay lập tức và giữ nguyên toàn vẹn worktree.
        - _Serving Files_:
            - `[TEST]` `test/skills/worktreeRunner.test.ts`
            - `[MODIFY]` `assets/agents/skills/only-one-apply/scripts/worktree-runner.ts`

```mermaid
flowchart LR
    A["Cuối /only-one-plan"] --> B["recommendApplyMode tính Smart Default"]
    B --> C["Hiện bảng 4 chế độ Tiếng Việt và lưu apply_mode"]
    C -->|"worktree-auto-merge"| D["Chạy trong Worktree và test PASS"]
    D --> E{"Nhánh gốc sạch và merge không conflict?"}
    E -->|"Có"| F["Merge thành công và dọn Worktree"]
    E -->|"Không"| G["Hủy merge, giữ Worktree và gọi /only-one-conflict"]
```

### Story 4: Chuẩn hóa báo cáo Tiếng Việt 18/18 skills `only-one-*` & Việt hóa `only-one-debug` [MODIFY]

- **User Story**: Là người dùng tiếng Việt, tôi muốn mọi báo cáo khung chat của toàn bộ 18 skill `only-one-*` và tài liệu `debug.md` đều hiển thị tiếng Việt nhất quán.
- **Before**: 13/18 skill `only-one-*` thiếu quy tắc báo cáo tiếng Việt; `only-one-debug` và `debug-template.md` hoàn toàn bằng tiếng Anh.
- **After**: 18/18 skill `only-one-*` có quy tắc báo cáo tiếng Việt chuẩn ASD-STE100 được khóa bởi `lint-skill-contracts.test.ts`; `debug-template.md` được Việt hóa hoàn chỉnh mà vẫn đạt 100% `validate-debug.ts`.
- **Key Scenarios**:
    - _Scenario 1 (Happy Path)_: Test contract quét toàn bộ thư mục `assets/agents/skills/only-one-*/SKILL.md` xác nhận 100% có quy tắc tiếng Việt và vượt qua `lintSkill`.
        - _Serving Files_:
            - `[TEST]` `test/skills/lint-skill-contracts.test.ts`
            - `[MODIFY]` `assets/agents/skills/only-one-debug/SKILL.md`

```mermaid
flowchart LR
    A["Cập nhật Guardrails 13 skill và debug-template.md"] --> B["Chạy lint-skill-contracts.test.ts"]
    B -->|"18/18 có quy tắc Tiếng Việt và pass STE-100"| C["Khóa chuẩn chống thoái hóa"]
```

## Section 3. Test Cases & Verification Matrix

### 3.1. Test Case Specification Matrix

| Test ID | Concept Ref | Story / Module                    | Tên Test Case (`it / test`)                                                                  | Điều kiện / Dữ liệu đầu vào                                                                                                 | Kết quả kỳ vọng (Assertions)                                                                | Loại test   | Status |
| :------ | :---------- | :-------------------------------- | :------------------------------------------------------------------------------------------- | :-------------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------ | :---------- | :----: |
| `TC-01` | `AC-3`      | Story 1 (`check-scope-alignment`) | `it('bỏ qua heading task nằm trong fenced code block khi kiểm tra scope')`                   | Plan có ` ```diff ` chứa dòng heading giả `### 1. [MODIFY] src/fake.ts`                                                     | `plannedFiles` không chứa `src/fake.ts`, `aligned === true`                                 | Unit        | `[ ]`  |
| `TC-02` | `AC-4`      | Story 1 (`check-scope-alignment`) | `it('chỉ giữ delta file mới hoặc đổi SHA-256 hash so với baseline snapshot')`                | Repo tạm có file dirty sẵn `old.ts` (không đổi), `mutated.ts` (đổi nội dung), `new.ts` (mới)                                | `computeSessionDelta` trả về `['mutated.ts', 'new.ts']`, loại trừ `old.ts`                  | Unit        | `[ ]`  |
| `TC-03` | `AC-3`      | Story 1 (`plan-status`)           | `it('ignores example task headings inside fenced diff blocks')`                              | Plan có 1 task thật và 1 khối ` ```diff ` chứa `+### 1. [MODIFY] src/index.ts`                                              | `result.total === 1`, `result.pending === 0`                                                | Unit        | `[ ]`  |
| `TC-04` | `AC-5`      | Story 2 (`close-out`)             | `it('extracts top-level Antigravity token fields and aggregates subagent transcripts')`      | Main `transcript.jsonl` có `input_tokens`, `cache_read_tokens`, `output_tokens` + `invoke_subagent` trỏ sang subagent JSONL | `source === 'exact'`, `mainAgentTokens` và `subagentTokens` cộng đúng, không rò rỉ text     | Unit        | `[ ]`  |
| `TC-05` | `AC-4`      | Story 2 (`close-out`)             | `it('uses baseline snapshot delta inside runCloseOutGate on dirty working tree')`            | Chụp baseline có `dirty-prev.ts`, sửa `src/index.ts`, chạy `runCloseOutGate` không truyền `--skip-scope-check`              | `result.ok === true`, baseline tự xóa sau close-out                                         | Unit        | `[ ]`  |
| `TC-06` | `AC-6`      | Story 3 (`worktree-runner`)       | `it('defaults to current-branch and switches only for preferWorktree or breaking refactor')` | 4 tổ hợp tham số (thường, đa wave/dirty, `preferWorktree: true`, `isBreakingOrLargeRefactor: true`)                         | Trả lần lượt `current-branch`, `current-branch`, `worktree-auto-merge`, `worktree-no-merge` | Unit        | `[ ]`  |
| `TC-07` | `AC-7`      | Story 3 (`worktree-runner`)       | `it('aborts mergeWorktreeBack safely without deleting worktree when root is dirty')`         | Mock/temp git repo có nhánh gốc dirty và worktree đang tồn tại                                                              | `success === false`, `dirtyRoot === true`, thư mục worktree vẫn tồn tại                     | Integration | `[ ]`  |
| `TC-08` | `AC-1`      | Story 4 (`lint-skill-contracts`)  | `it('đảm bảo 18/18 skill only-one-* có quy tắc báo cáo Tiếng Việt')`                         | Quét toàn bộ `assets/agents/skills/only-one-*/SKILL.md`                                                                     | `missingVietnameseRule` rỗng `[]` và `validateAllSkills` đạt `allValid === true`            | Contract    | `[ ]`  |

### 3.2. Runtime Sanity & Trial Execution Steps

#### Trial 1: [CLI] Kiểm thử `plan-status.ts` không đếm dư heading trong diff của chính plan này

- **Lệnh chạy thử**: `npx tsx assets/agents/skills/only-one-apply/scripts/plan-status.ts only-one/tasks/202612141050-vietnamese-reports-baseline-scope-and-token-fix/plan.md`
- **Kết quả kỳ vọng**: Exit code `0`, JSON trả về `total` khớp chính xác số task thật (không đếm nhầm các dòng diff mẫu).

#### Trial 2: [CLI] Kiểm thử `close-out.ts --dry-run` tự dò transcript Antigravity và trả về token thực tế > 0

- **Lệnh chạy thử**: `npx tsx assets/agents/skills/only-one-apply/scripts/close-out.ts only-one/tasks/202612141050-vietnamese-reports-baseline-scope-and-token-fix --test-cmd "npx vitest run" --passed 10 --total 10 --duration "1.0s" --dry-run`
- **Kết quả kỳ vọng**: Exit code `0`, JSON có `tokenUsage.source === "exact"` và `tokenUsage.totalTokens > 0`.

#### Trial 3: [CLI] Kiểm thử `validate-debug.ts` với `debug-template.md` đã Việt hóa

- **Lệnh chạy thử**: `npx tsx assets/agents/skills/only-one-debug/scripts/validate-debug.ts assets/agents/skills/only-one-debug/assets/debug-template.md`
- **Kết quả kỳ vọng**: Exit code `0`, JSON trả về `"valid": true` và `errors: []`.

### Automated Test Execution Commands

- `npx vitest run test/skills/check-scope-alignment.test.ts test/skills/applyPlanStatusWaves.test.ts test/skills/applyCloseOutGate.test.ts test/skills/worktreeRunner.test.ts test/skills/lint-skill-contracts.test.ts test/skills/applyReportTemplate.test.ts test/skills/validate-debug.test.ts`
- `npm run lint && npm run build`

## Section 4. File Changes

### Architectural Interaction Diagram

```mermaid
flowchart TD
    PlanSkill["only-one-plan SKILL.md + plan-template.md"] -->|"Ghi apply_mode"| PlanDoc["plan.md"]
    ApplySkill["only-one-apply SKILL.md"] -->|"Đọc apply_mode"| WTRunner["worktree-runner.ts"]
    ApplySkill -->|"Chụp baseline"| Scope["check-scope-alignment.ts"]
    PlanStatus["plan-status.ts"] -->|"Tái sử dụng stripFencedCodeBlocks"| Scope
    CloseOut["close-out.ts"] -->|"computeSessionDelta + clearBaseline"| Scope
    CloseOut -->|"Tự dò transcript.jsonl + subagents"| Brain["Antigravity Brain Logs"]
    DebugSkill["only-one-debug SKILL.md + debug-template.md"] -->|"Khóa chuẩn Tiếng Việt"| LintTest["lint-skill-contracts.test.ts"]
```

### 1. `[MODIFY]` `test/skills/check-scope-alignment.test.ts`

- **Status**: `[ ]`
- **Task Type**: `code`
- **Wave**: `1 (Track QA)`
- **Depends On**: None.
- **Context**: File test hiện chỉ kiểm tra `checkScopeAlignment` cơ bản, chưa phủ trường hợp fenced code block và Baseline Snapshot delta.
- **Target Symbols / AST Seams**: `describe('only-one-apply Scope Alignment Checker')`.
- **Invariants**: Bảo toàn 2 test case hiện hữu và dọn sạch thư mục tạm sau khi chạy.

> **Action**: Thêm unit test cho `stripFencedCodeBlocks`, `captureBaselineSnapshot` và `computeSessionDelta` trên dirty tree.

**Test checklist**

- [ ] Tái sử dụng fixture `SAMPLE_PLAN` và `tmpdir` chuẩn Node.
- [ ] Không tạo thiết lập trùng lặp, dọn `tempDir` và baseline bằng `clearBaselineSnapshot`.
- [ ] Phủ đủ Happy Path, Boundary (hash thay đổi), và bỏ qua fenced diff block.
- [ ] Dùng Vitest toolchain hiện có.
- **Decision**: Mở rộng trực tiếp file test hiện có của module `check-scope-alignment`.
- **Rejected alternative**: Tạo file test riêng rời rạc làm phân mảnh bộ kiểm thử scope.

````diff
@@ -1,5 +1,14 @@
-import { checkScopeAlignment } from '@assets/skills/only-one-apply/scripts/check-scope-alignment.js';
-import { describe, expect, it } from 'vitest';
+import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
+import { tmpdir } from 'node:os';
+import { join } from 'node:path';
+
+import {
+    captureBaselineSnapshot,
+    checkScopeAlignment,
+    clearBaselineSnapshot,
+    computeSessionDelta,
+} from '@assets/skills/only-one-apply/scripts/check-scope-alignment.js';
+import { afterEach, describe, expect, it } from 'vitest';

 const SAMPLE_PLAN = `
 ## Section 4. File Changes
@@ -8,6 +17,13 @@
 `;

 describe('only-one-apply Scope Alignment Checker', () => {
+    const tempDirs: string[] = [];
+
+    afterEach(() => {
+        for (const dir of tempDirs.splice(0)) {
+            rmSync(dir, { recursive: true, force: true });
+        }
+    });
     it('xác nhận aligned khi tập file thực tế khớp plan.md kể cả path Windows', () => {
         const res = checkScopeAlignment(SAMPLE_PLAN, ['src\\a.ts', './src/sub/b.ts']);
         expect(res.aligned).toBe(true);
@@ -21,4 +37,33 @@
         expect(res.unexpectedFiles).toEqual(['src/unplanned.ts']);
         expect(res.missingFiles).toEqual(['src/sub/b.ts']);
     });
+
+    it('bỏ qua heading task nằm trong fenced code block khi kiểm tra scope', () => {
+        const planWithDiff = [
+            '## Section 4. File Changes',
+            '### 1. `[MODIFY]` `src/real.ts`',
+            '```diff',
+            '+### 1. `[MODIFY]` `src/fake-in-diff.ts`',
+            '```',
+        ].join('\n');
+        const res = checkScopeAlignment(planWithDiff, ['src/real.ts']);
+        expect(res.aligned).toBe(true);
+        expect(res.plannedFiles).toEqual(['src/real.ts']);
+    });
+
+    it('chỉ giữ delta file mới hoặc đổi SHA-256 hash so với baseline snapshot', () => {
+        const dir = mkdtempSync(join(tmpdir(), 'only-one-scope-'));
+        tempDirs.push(dir);
+        writeFileSync(join(dir, 'old.ts'), 'v1', 'utf8');
+        writeFileSync(join(dir, 'mutated.ts'), 'before', 'utf8');
+
+        const taskKey = 'test-baseline-delta';
+        captureBaselineSnapshot(dir, taskKey, ['old.ts', 'mutated.ts']);
+        writeFileSync(join(dir, 'mutated.ts'), 'after', 'utf8');
+        writeFileSync(join(dir, 'new.ts'), 'created', 'utf8');
+
+        const delta = computeSessionDelta(dir, taskKey, ['old.ts', 'mutated.ts', 'new.ts']);
+        clearBaselineSnapshot(dir, taskKey);
+        expect(delta.sort()).toEqual(['mutated.ts', 'new.ts']);
+    });
 });
````

### 2. `[MODIFY]` `test/skills/applyPlanStatusWaves.test.ts`

- **Status**: `[ ]`
- **Task Type**: `code`
- **Wave**: `1 (Track QA)`
- **Depends On**: None.
- **Context**: Bộ test `parsePlanTasks` chưa có ca kiểm thử chống đếm nhầm heading ví dụ trong khối `diff`.
- **Target Symbols / AST Seams**: `describe('parsePlanTasks Wave Extraction')`.
- **Invariants**: Giữ nguyên 5 ca kiểm thử Wave hiện hữu.

> **Action**: Bổ sung test case xác nhận `parsePlanTasks` bỏ qua dòng `+### 1. [MODIFY]` trong fenced diff block.

**Test checklist**

- [ ] Tái sử dụng trực tiếp hàm `parsePlanTasks` đang import sẵn.
- [ ] Không tạo fixture thừa.
- [ ] Kiểm thử đúng lỗi hồi quy đếm dư task pending giả.
- [ ] Dùng Vitest toolchain hiện có.
- **Decision**: Thêm 1 test case trực tiếp vào suite `applyPlanStatusWaves.test.ts`.
- **Rejected alternative**: Tạo file test riêng cho mỗi bug nhỏ của `plan-status.ts`.

````diff
@@ -109,4 +109,22 @@
         expect(result.waves[0].qaTasks).toHaveLength(1);
         expect(result.waves[0].qaTasks[0].track).toBe('Track QA');
     });
+
+    it('ignores example task headings inside fenced diff blocks', () => {
+        const planWithDiffExample = [
+            '### 1. `[MODIFY]` `src/real.ts`',
+            '- **Status**: `[x]`',
+            '- **Task Type**: `code`',
+            '- **Wave**: `1 (Track Dev)`',
+            '- **Depends On**: None.',
+            '```diff',
+            '+### 1. [MODIFY] src/index.ts',
+            '```',
+        ].join('\n');
+
+        const result = parsePlanTasks(planWithDiffExample);
+        expect(result.total).toBe(1);
+        expect(result.completed).toBe(1);
+        expect(result.pending).toBe(0);
+    });
 });
````

### 3. `[MODIFY]` `test/skills/applyCloseOutGate.test.ts`

- **Status**: `[ ]`
- **Task Type**: `code`
- **Wave**: `1 (Track QA)`
- **Depends On**: None.
- **Context**: Bộ test `close-out` hiện chỉ kiểm tra schema `record.usage`, chưa kiểm tra trường token cấp gốc của Antigravity, subagent và baseline delta.
- **Target Symbols / AST Seams**: `describe('Apply Atomic Close-Out Gate & Hybrid Token Collector')`.
- **Invariants**: Không làm vỡ 5 ca kiểm thử hiện hữu; không đọc thư mục thật trên máy khi chạy unit test.

> **Action**: Thêm test đọc top-level token + subagent transcript theo `brainRoot` giả lập và baseline delta trong `runCloseOutGate`.

**Test checklist**

- [ ] Tái sử dụng `tempDir` và `beforeEach`/`afterEach` sẵn có.
- [ ] Dùng `brainRoot` tạm để kiểm thử auto-discover độc lập môi trường.
- [ ] Xác nhận không rò rỉ nội dung văn bản nhạy cảm từ transcript.
- [ ] Dùng Vitest toolchain hiện có.
- **Decision**: Mở rộng suite `applyCloseOutGate.test.ts` để giữ toàn bộ contract của `close-out.ts` tại một chỗ.
- **Rejected alternative**: Tách file test riêng cho token collector làm phân tán logic close-out.

```diff
@@ -5,6 +5,7 @@
 import { afterEach, beforeEach, describe, expect, it } from 'vitest';

+import { captureBaselineSnapshot } from '../../assets/agents/skills/only-one-apply/scripts/check-scope-alignment';
 import {
     collectHybridTokenUsage,
     runCloseOutGate,
@@ -130,4 +131,55 @@
         expect(fallback.totalTokens).toBeGreaterThan(0);
         expect(fallback.subagentTokens).toBeGreaterThan(0);
     });
+
+    it('extracts top-level Antigravity token fields and aggregates subagent transcripts by workspace', () => {
+        const brainRoot = join(tempDir, 'brain');
+        const mainConvDir = join(brainRoot, 'conv-main', '.system_generated', 'logs');
+        const subConvDir = join(brainRoot, 'conv-sub-1', '.system_generated', 'logs');
+        mkdirSync(mainConvDir, { recursive: true });
+        mkdirSync(subConvDir, { recursive: true });
+
+        writeFileSync(
+            join(mainConvDir, 'transcript.jsonl'),
+            [
+                JSON.stringify({ content: `Workspace: ${tempDir} SECRET_ABC` }),
+                JSON.stringify({
+                    model: 'gemini',
+                    input_tokens: 1000,
+                    cache_read_tokens: 400,
+                    output_tokens: 200,
+                    tool_calls: [{ name: 'invoke_subagent', result: { conversationId: 'conv-sub-1' } }],
+                }),
+            ].join('\n'),
+            'utf8',
+        );
+        writeFileSync(
+            join(subConvDir, 'transcript.jsonl'),
+            JSON.stringify({ input_tokens: 300, cache_read_tokens: 100, output_tokens: 50 }),
+            'utf8',
+        );
+
+        const usage = collectHybridTokenUsage({ baseDir: tempDir, brainRoot });
+        expect(usage.source).toBe('exact');
+        expect(usage.mainAgentTokens).toBe(1600);
+        expect(usage.subagentTokens).toBe(450);
+        expect(usage.totalTokens).toBe(2050);
+        expect(JSON.stringify(usage)).not.toContain('SECRET_ABC');
+    });
+
+    it('uses baseline snapshot delta inside runCloseOutGate on dirty working tree', () => {
+        writeFileSync(join(tempDir, 'dirty-prev.ts'), 'unchanged', 'utf8');
+        writeFileSync(join(tempDir, 'src-placeholder.ts'), 'x', 'utf8');
+        captureBaselineSnapshot(tempDir, tsFolder, ['dirty-prev.ts']);
+
+        const result = runCloseOutGate({
+            taskRef: tsFolder,
+            baseDir: tempDir,
+            actualChangedFiles: ['dirty-prev.ts', 'src/index.ts'],
+            testSuite: { command: 'npm test', status: 'PASS', passed: 5, failed: 0, total: 5, duration: '0.4s' },
+        });
+
+        expect(result.ok).toBe(true);
+        expect(existsSync(join(taskDir, 'evidence.md'))).toBe(true);
+    });
 });
```

### 4. `[MODIFY]` `test/skills/worktreeRunner.test.ts`

- **Status**: `[ ]`
- **Task Type**: `code`
- **Wave**: `1 (Track QA)`
- **Depends On**: None.
- **Context**: File test `worktreeRunner.test.ts` mới chỉ kiểm tra `resolveWorktreePath`, chưa kiểm tra Smart Default `recommendApplyMode` và bảo vệ `mergeWorktreeBack`.
- **Target Symbols / AST Seams**: `describe('Worktree Runner Invariants')`.
- **Invariants**: Mọi repo Git giả lập phải tạo trong `tmpdir()` và xóa sạch sau test.

> **Action**: Thêm test cho `recommendApplyMode` (4 chế độ) và bảo vệ giữ nguyên worktree khi nhánh gốc dirty trong `mergeWorktreeBack`.

**Test checklist**

- [ ] Tái sử dụng suite `worktreeRunner.test.ts` sẵn có.
- [ ] Cô lập Git repo tạm bằng `mkdtempSync` và dọn sạch bằng `rmSync`.
- [ ] Xác minh worktree không bị xóa khi nhánh gốc đang dirty.
- [ ] Dùng Vitest toolchain hiện có.
- **Decision**: Mở rộng `worktreeRunner.test.ts` thay vì tạo file test mới.
- **Rejected alternative**: Mock toàn bộ `execSync` làm test tautological không kiểm chứng được hành vi Git thật.

```diff
@@ -1,6 +1,14 @@
-import { describe, expect, it } from 'vitest';
+import { execSync } from 'node:child_process';
+import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
+import { tmpdir } from 'node:os';
+import { join } from 'node:path';
+
+import { afterEach, describe, expect, it } from 'vitest';

-import { resolveWorktreePath } from '../../assets/agents/skills/only-one-apply/scripts/worktree-runner.js';
+import {
+    mergeWorktreeBack,
+    recommendApplyMode,
+    resolveWorktreePath,
+} from '../../assets/agents/skills/only-one-apply/scripts/worktree-runner.js';

 describe('Worktree Runner Invariants', () => {
+    const tempDirs: string[] = [];
+
+    afterEach(() => {
+        for (const dir of tempDirs.splice(0)) {
+            rmSync(dir, { recursive: true, force: true });
+        }
+    });
+
     it('tính toán chính xác đường dẫn worktree theo slug', () => {
         const fakeRoot = 'd:/workspace/project';
         const slug = 'feature-auth';
         const expectedPath = resolveWorktreePath(fakeRoot, slug);
         expect(expectedPath.replace(/\\/g, '/')).toContain('.worktrees/feature-auth');
     });
+
+    it('defaults to current-branch and switches only for preferWorktree or breaking refactor', () => {
+        expect(recommendApplyMode({ fileCount: 2, waveCount: 1, isDirtyTree: false })).toBe('current-branch');
+        expect(recommendApplyMode({ fileCount: 8, waveCount: 3, isDirtyTree: true })).toBe('current-branch');
+        expect(recommendApplyMode({ fileCount: 4, waveCount: 2, isDirtyTree: true, preferWorktree: true })).toBe('worktree-auto-merge');
+        expect(
+            recommendApplyMode({ fileCount: 6, waveCount: 3, isDirtyTree: false, isBreakingOrLargeRefactor: true }),
+        ).toBe('worktree-no-merge');
+    });
+
+    it('aborts mergeWorktreeBack safely without deleting worktree when root is dirty', () => {
+        const repoDir = mkdtempSync(join(tmpdir(), 'only-one-wt-'));
+        tempDirs.push(repoDir);
+        execSync('git init', { cwd: repoDir, stdio: 'pipe' });
+        execSync('git config user.email "test@only-one.dev"', { cwd: repoDir, stdio: 'pipe' });
+        execSync('git config user.name "Test"', { cwd: repoDir, stdio: 'pipe' });
+        writeFileSync(join(repoDir, 'README.md'), 'init\n', 'utf8');
+        execSync('git add . && git commit -m "init"', { cwd: repoDir, stdio: 'pipe' });
+
+        const wtPath = resolveWorktreePath(repoDir, 'demo-task');
+        mkdirSync(wtPath, { recursive: true });
+        writeFileSync(join(repoDir, 'dirty.txt'), 'uncommitted', 'utf8');
+
+        const res = mergeWorktreeBack({ projectDir: repoDir, slug: 'demo-task' });
+        expect(res.success).toBe(false);
+        expect(res.dirtyRoot).toBe(true);
+        expect(existsSync(wtPath)).toBe(true);
+    });
 });
```

### 5. `[MODIFY]` `test/skills/lint-skill-contracts.test.ts`

- **Status**: `[ ]`
- **Task Type**: `code`
- **Wave**: `1 (Track QA)`
- **Depends On**: None.
- **Context**: Bộ test contract hiện chỉ kiểm tra `validateAllSkills`, chưa khóa ràng buộc báo cáo Tiếng Việt trên toàn bộ 18 skill `only-one-*`.
- **Target Symbols / AST Seams**: `describe('only-one-evolve Canonical Skill Contract Linter')`.
- **Invariants**: Mọi thư mục `only-one-*` trong `assets/agents/skills/` phải có quy tắc báo cáo Tiếng Việt.

> **Action**: Thêm test contract xác nhận 100% skill `only-one-*` chứa quy tắc báo cáo Tiếng Việt.

**Test checklist**

- [ ] Tái sử dụng `skillsRoot` và `lint-skill-contracts.test.ts` sẵn có.
- [ ] Đọc trực tiếp danh sách thư mục `only-one-*` động, không hardcode tên skill.
- [ ] Fail rõ danh sách skill bị thiếu quy tắc Tiếng Việt nếu có thoái hóa.
- [ ] Dùng Vitest toolchain hiện có.
- **Decision**: Đặt trực tiếp vào `lint-skill-contracts.test.ts` vì đây là contract chung của toàn bộ SDLC skills.
- **Rejected alternative**: Tạo file test trùng lặp quét lại `assets/agents/skills/`.

```diff
@@ -1,3 +1,4 @@
+import { existsSync, readdirSync, readFileSync } from 'node:fs';
 import path from 'node:path';

 import { lintSkill, validateAllSkills } from '@assets/skills/only-one-evolve/scripts/lint-skill.js';
@@ -28,4 +29,18 @@
         expect(report.failedSkills).toEqual([]);
         expect(report.allValid).toBe(true);
     });
+
+    it('đảm bảo 100% skill only-one-* có quy tắc báo cáo Tiếng Việt', () => {
+        const skillsRoot = path.resolve(process.cwd(), 'assets/agents/skills');
+        const onlyOneDirs = readdirSync(skillsRoot, { withFileTypes: true })
+            .filter((d) => d.isDirectory() && d.name.startsWith('only-one-'))
+            .map((d) => d.name);
+
+        const missingViRule = onlyOneDirs.filter((name) => {
+            const file = path.join(skillsRoot, name, 'SKILL.md');
+            if (!existsSync(file)) return true;
+            return !/(Tiếng Việt|tiếng Việt|Vietnamese)/i.test(readFileSync(file, 'utf8'));
+        });
+        expect(missingViRule).toEqual([]);
+    });
 });
```

### 6. `[MODIFY]` `assets/agents/skills/only-one-apply/scripts/check-scope-alignment.ts`

- **Status**: `[ ]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Depends On**: ### 1.
- **Context**: `check-scope-alignment.ts` không lọc fenced code block và chưa có cơ chế Baseline Snapshot để loại trừ file dirty từ plan trước.
- **Target Symbols / AST Seams**: `stripFencedCodeBlocks`, `captureBaselineSnapshot`, `computeSessionDelta`, `clearBaselineSnapshot`, `checkScopeAlignment`.
- **Invariants**: Tệp baseline chỉ lưu ngoài repo trong `tmpdir()/only-one-baselines/` và vẫn giữ tương thích CLI hiện có.

> **Action**: Thêm `stripFencedCodeBlocks`, Baseline Snapshot (file + SHA-256) và tùy chọn CLI `--capture-baseline` / `--baseline`.

**Ponytail checklist**

- [ ] Bắt buộc theo tiêu chí nghiệm thu AC-3 và AC-4.
- [ ] Dùng `node:crypto` và `node:os` chuẩn, cùng pattern với `hook-core.mjs`.
- [ ] Không tạo file helper rời rạc; export `stripFencedCodeBlocks` để `plan-status.ts` tái sử dụng.
- [ ] Diff tối thiểu, fail-safe khi thiếu baseline.
- **Decision**: Đặt `stripFencedCodeBlocks` và Baseline Snapshot ngay trong `check-scope-alignment.ts` để giữ module sâu, ít mảnh vụn.
- **Rejected alternative**: Lưu baseline vào `only-one/tasks/` sẽ tự làm bẩn `git status`.

```diff
@@ -1,6 +1,8 @@
 import { execFileSync } from 'node:child_process';
-import { existsSync, readFileSync } from 'node:fs';
-import { resolve } from 'node:path';
+import { createHash } from 'node:crypto';
+import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
+import { tmpdir } from 'node:os';
+import { join, resolve } from 'node:path';

 export interface ScopeAlignmentResult {
     aligned: boolean;
@@ -9,12 +11,71 @@
     missingFiles: string[];
 }

+export interface BaselineSnapshot {
+    createdAt: string;
+    files: Record<string, string>;
+}
+
 const normalizePath = (p: string): string => p.replace(/\\/g, '/').replace(/^\.\//, '').trim();

+export function stripFencedCodeBlocks(content: string): string {
+    const lines = content.split(/\r?\n/);
+    const output: string[] = [];
+    let activeFence: string | null = null;
+    for (const line of lines) {
+        const fenceMatch = line.match(/^\s*(`{3,}|~{3,})/);
+        if (fenceMatch) {
+            const marker = fenceMatch[1][0];
+            if (!activeFence) {
+                activeFence = marker;
+                continue;
+            }
+            if (activeFence === marker) {
+                activeFence = null;
+                continue;
+            }
+        }
+        if (!activeFence) output.push(line);
+    }
+    return output.join('\n');
+}
+
+function hashFile(baseDir: string, relPath: string): string {
+    const abs = join(baseDir, relPath);
+    if (!existsSync(abs)) return 'DELETED';
+    try {
+        return createHash('sha256').update(readFileSync(abs)).digest('hex');
+    } catch {
+        return 'UNREADABLE';
+    }
+}
+
+function baselinePath(baseDir: string, taskKey: string): string {
+    const key = createHash('sha256').update(`${resolve(baseDir)}::${taskKey}`).digest('hex').slice(0, 16);
+    const dir = join(tmpdir(), 'only-one-baselines');
+    mkdirSync(dir, { recursive: true });
+    return join(dir, `${key}.json`);
+}
+
+export function captureBaselineSnapshot(baseDir: string, taskKey: string, changedFiles: string[]): BaselineSnapshot {
+    const files: Record<string, string> = {};
+    for (const raw of changedFiles) {
+        const norm = normalizePath(raw);
+        if (norm) files[norm] = hashFile(baseDir, norm);
+    }
+    const snapshot: BaselineSnapshot = { createdAt: new Date().toISOString(), files };
+    writeFileSync(baselinePath(baseDir, taskKey), JSON.stringify(snapshot, null, 2), 'utf8');
+    return snapshot;
+}
+
+export function computeSessionDelta(baseDir: string, taskKey: string, currentChangedFiles: string[]): string[] {
+    const file = baselinePath(baseDir, taskKey);
+    if (!existsSync(file)) return currentChangedFiles;
+    try {
+        const parsed = JSON.parse(readFileSync(file, 'utf8')) as BaselineSnapshot;
+        const baseFiles = parsed.files || {};
+        return currentChangedFiles.filter((raw) => {
+            const norm = normalizePath(raw);
+            if (!norm) return false;
+            if (!(norm in baseFiles)) return true;
+            return hashFile(baseDir, norm) !== baseFiles[norm];
+        });
+    } catch {
+        return currentChangedFiles;
+    }
+}
+
+export function clearBaselineSnapshot(baseDir: string, taskKey: string): void {
+    const file = baselinePath(baseDir, taskKey);
+    if (existsSync(file)) rmSync(file, { force: true });
+}
+
 export function checkScopeAlignment(planContent: string, actualChangedFiles: string[]): ScopeAlignmentResult {
     const taskBlockRegex = /^### \d+\.\s*`?\[(NEW|MODIFY|DELETE|RENAME)\]`?\s*`?([^`\r\n]+)`?/gm;
+    const cleanContent = stripFencedCodeBlocks(planContent);
     const plannedSet = new Set<string>();
-    for (const match of planContent.matchAll(taskBlockRegex)) {
+    for (const match of cleanContent.matchAll(taskBlockRegex)) {
         plannedSet.add(normalizePath(match[2]));
     }

@@ -37,17 +98,27 @@
 }

 if (process.argv[1] && resolve(process.argv[1]) === resolve(import.meta.filename || '')) {
-    const planPath = process.argv[2];
-    if (!planPath || !existsSync(planPath)) {
-        console.error('Usage: npx tsx check-scope-alignment.ts <path-to-plan.md>');
-        process.exit(1);
-    }
+    const args = process.argv.slice(2);
     const rawDiff = execFileSync('git', ['status', '--porcelain', '-uall'], { encoding: 'utf8' });
     const changed = rawDiff
         .split(/\r?\n/)
         .map((line) => line.slice(3).trim())
         .filter(Boolean);
-    const result = checkScopeAlignment(readFileSync(planPath, 'utf8'), changed);
+
+    const capIdx = args.indexOf('--capture-baseline');
+    if (capIdx !== -1 && args[capIdx + 1]) {
+        const snap = captureBaselineSnapshot(process.cwd(), args[capIdx + 1], changed);
+        console.log(JSON.stringify({ captured: Object.keys(snap.files).length, createdAt: snap.createdAt }, null, 2));
+        process.exit(0);
+    }
+
+    const planPath = args[0];
+    if (!planPath || !existsSync(planPath)) {
+        console.error('Usage: npx tsx check-scope-alignment.ts <path-to-plan.md> [--baseline <taskKey>] | --capture-baseline <taskKey>');
+        process.exit(1);
+    }
+    const baseIdx = args.indexOf('--baseline');
+    const effectiveChanged = baseIdx !== -1 && args[baseIdx + 1] ? computeSessionDelta(process.cwd(), args[baseIdx + 1], changed) : changed;
+    const result = checkScopeAlignment(readFileSync(planPath, 'utf8'), effectiveChanged);
     console.log(JSON.stringify(result, null, 2));
     if (!result.aligned) process.exit(1);
 }
```

### 7. `[MODIFY]` `assets/agents/skills/only-one-apply/scripts/worktree-runner.ts`

- **Status**: `[ ]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Depends On**: ### 4.
- **Context**: `worktree-runner.ts` đã có spawn/rebase/cleanup nhưng thiếu kiểu `ApplyMode`, gợi ý mặc định `recommendApplyMode`, tạo nhánh tại chỗ và merge an toàn.
- **Target Symbols / AST Seams**: `ApplyMode`, `recommendApplyMode`, `createLocalBranch`, `mergeWorktreeBack`.
- **Invariants**: Tuyệt đối không xóa worktree nếu nhánh gốc dirty hoặc merge gặp conflict.

> **Action**: Bổ sung `ApplyMode`, `recommendApplyMode`, `createLocalBranch` và `mergeWorktreeBack` có kiểm tra nhánh gốc sạch.

**Ponytail checklist**

- [ ] Bắt buộc theo tiêu chí AC-6 và AC-7 (Hướng 3).
- [ ] Tái sử dụng `resolveWorktreePath` và `cleanupWorktree` sẵn có.
- [ ] Không tự ý giải quyết conflict hay xóa nhánh khi merge lỗi.
- [ ] Diff tối thiểu, trả về kết quả có cấu trúc rõ ràng.
- **Decision**: Mở rộng trực tiếp `worktree-runner.ts` làm nguồn duy nhất điều phối chế độ Apply.
- **Rejected alternative**: Tách thêm script `merge-runner.ts` gây dư thừa file quản lý Git.

```diff
@@ -11,6 +11,40 @@
     baseBranch?: string;
 }

+export type ApplyMode = 'current-branch' | 'worktree-auto-merge' | 'worktree-no-merge' | 'new-branch';
+
+export interface RecommendApplyModeInput {
+    fileCount: number;
+    waveCount: number;
+    isDirtyTree: boolean;
+    preferWorktree?: boolean;
+    isBreakingOrLargeRefactor?: boolean;
+}
+
+export interface MergeWorktreeResult {
+    success: boolean;
+    conflict: boolean;
+    dirtyRoot: boolean;
+    error?: string;
+}
+
+export function recommendApplyMode(input: RecommendApplyModeInput): ApplyMode {
+    if (input.isBreakingOrLargeRefactor) {
+        return 'worktree-no-merge';
+    }
+    if (input.preferWorktree) {
+        return 'worktree-auto-merge';
+    }
+    return 'current-branch';
+}
+
+export function createLocalBranch(projectDir: string, slug: string): string {
+    const branchName = `task/${slug}`;
+    execSync(`git checkout -B "${branchName}"`, { cwd: projectDir, stdio: 'pipe' });
+    return branchName;
+}
+
 export function resolveWorktreePath(projectDir: string, slug: string): string {
     return join(projectDir, '.worktrees', slug);
 }
@@ -89,6 +123,35 @@
     }
 }

+export function mergeWorktreeBack(options: WorktreeOptions & { strategy?: 'no-ff' | 'squash' }): MergeWorktreeResult {
+    const { projectDir, slug, strategy = 'no-ff' } = options;
+    const branchName = `task/${slug}`;
+
+    const rootStatus = execSync('git status --porcelain', { cwd: projectDir, encoding: 'utf8' }).trim();
+    if (rootStatus.length > 0) {
+        return {
+            success: false,
+            conflict: false,
+            dirtyRoot: true,
+            error: 'Nhánh gốc đang có thay đổi chưa commit; giữ nguyên worktree để đảm bảo an toàn.',
+        };
+    }
+
+    try {
+        const flag = strategy === 'squash' ? '--squash' : '--no-ff';
+        execSync(`git merge ${flag} "${branchName}"`, { cwd: projectDir, stdio: 'pipe' });
+        cleanupWorktree(options);
+        return { success: true, conflict: false, dirtyRoot: false };
+    } catch (err: any) {
+        try {
+            execSync('git merge --abort', { cwd: projectDir, stdio: 'pipe' });
+        } catch {
+            // Ignore when no merge state was left open
+        }
+        const output = String(err.stderr || err.stdout || err.message || '');
+        return { success: false, conflict: true, dirtyRoot: false, error: output };
+    }
+}
+
 export function cleanupWorktree(options: WorktreeOptions): void {
```

### 8. `[MODIFY]` `assets/agents/skills/only-one-apply/scripts/plan-status.ts`

- **Status**: `[ ]`
- **Task Type**: `code`
- **Wave**: `3 (Track Dev)`
- **Depends On**: ### 2, ### 6.
- **Context**: `plan-status.ts` dùng regex không có anchor `^` và không lọc fenced code block nên đếm nhầm ví dụ trong diff thành task thật.
- **Target Symbols / AST Seams**: `parsePlanTasks`.
- **Invariants**: Giữ nguyên kiểu trả về `PlanStatusResult` và logic tính Wave/Track.

> **Action**: Import `stripFencedCodeBlocks` từ `check-scope-alignment.js` và gắn anchor `^` vào `taskBlockRegex`.

**Ponytail checklist**

- [ ] Bắt buộc theo tiêu chí nghiệm thu AC-3.
- [ ] Tái sử dụng trực tiếp `stripFencedCodeBlocks` từ Task 6, không viết trùng lặp.
- [ ] Không thay đổi chữ ký hay hành vi với các plan hợp lệ cũ.
- [ ] Diff tối thiểu 5 dòng.
- **Decision**: Tái sử dụng `stripFencedCodeBlocks` của `check-scope-alignment.ts`.
- **Rejected alternative**: Tự viết lại bộ đếm fence riêng trong `plan-status.ts`.

```diff
@@ -1,6 +1,8 @@
 import { existsSync, readFileSync } from 'node:fs';
 import { resolve } from 'node:path';

+import { stripFencedCodeBlocks } from './check-scope-alignment.js';
+
 export interface ParsedTask {
     order: number;
     action: 'NEW' | 'MODIFY' | 'DELETE' | 'RENAME';
@@ -33,15 +35,16 @@

 export function parsePlanTasks(content: string): PlanStatusResult {
     const tasks: ParsedTask[] = [];
-    const taskBlockRegex = /### (\d+)\.\s*`?\[(NEW|MODIFY|DELETE|RENAME)\]`?\s*`?([^`\r\n]+)`?/g;
-    const matches = [...content.matchAll(taskBlockRegex)];
+    const cleanContent = stripFencedCodeBlocks(content);
+    const taskBlockRegex = /^### (\d+)\.\s*`?\[(NEW|MODIFY|DELETE|RENAME)\]`?\s*`?([^`\r\n]+)`?/gm;
+    const matches = [...cleanContent.matchAll(taskBlockRegex)];
     const testFileRegex = /(\.test\.|\.spec\.|_test\.)/;

     matches.forEach((match) => {
         const order = parseInt(match[1], 10);
         const action = match[2] as any;
         const filePath = match[3].trim();
-        const blockContent = content.slice(match.index);
+        const blockContent = cleanContent.slice(match.index);
```

### 9. `[MODIFY]` `assets/agents/skills/only-one-apply/scripts/close-out.ts`

- **Status**: `[ ]`
- **Task Type**: `code`
- **Wave**: `3 (Track Dev)`
- **Depends On**: ### 3, ### 6.
- **Context**: `close-out.ts` bỏ qua trường token top-level của Antigravity, chưa tự dò transcript khớp workspace và chưa trừ baseline snapshot khi kiểm tra scope.
- **Target Symbols / AST Seams**: `extractNumericUsageFromJsonl`, `discoverWorkspaceTranscript`, `collectHybridTokenUsage`, `runCloseOutGate`.
- **Invariants**: Tuyệt đối chỉ trích xuất trường số học và subagent ID, không rò rỉ nội dung văn bản; dọn baseline sau khi close-out thành công.

> **Action**: Hỗ trợ top-level token, tự dò transcript khớp workspace + cộng gộp subagent và tích hợp `computeSessionDelta` vào `runCloseOutGate`.

**Ponytail checklist**

- [ ] Bắt buộc theo tiêu chí AC-4 và AC-5.
- [ ] Tái sử dụng `computeSessionDelta` và `clearBaselineSnapshot` từ `check-scope-alignment.ts`.
- [ ] Không rò rỉ văn bản hội thoại; giữ nguyên fallback `~est` khi không có log.
- [ ] Tương thích ngược 100% với CLI flags và test hiện hữu.
- **Decision**: Mở rộng trực tiếp `extractNumericUsageFromJsonl` và `collectHybridTokenUsage` trong `close-out.ts`.
- **Rejected alternative**: Gọi API bên ngoài hoặc đọc thêm `transcript_full.jsonl` gây nặng I/O.

```diff
@@ -1,6 +1,7 @@
 import { execFileSync } from 'node:child_process';
-import { existsSync, readFileSync, writeFileSync } from 'node:fs';
-import { join, resolve } from 'node:path';
+import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
+import { homedir } from 'node:os';
+import { dirname, join, resolve } from 'node:path';

 // @ts-expect-error -- pure ESM .mjs hook library has no .d.ts declaration file
 import { loadLatestSessionMetrics } from '../../../hooks/lib/hook-core.mjs';
@@ -13,7 +14,7 @@
     saveEvidenceDoc,
     TokenUsageSummary,
 } from './aggregate-evidence.js';
-import { checkScopeAlignment } from './check-scope-alignment.js';
+import { checkScopeAlignment, clearBaselineSnapshot, computeSessionDelta } from './check-scope-alignment.js';
 import { recordTaskImprovement } from './record-improvement.js';

 export interface HookSessionMetrics {
@@ -28,6 +29,8 @@

 export interface CollectTokenOptions {
     transcriptPath?: string;
+    baseDir?: string;
+    brainRoot?: string;
     sessionId?: string;
     hookMetrics?: HookSessionMetrics | null;
 }
@@ -77,12 +80,68 @@
     planUpdated: boolean;
 }

-function extractNumericUsageFromJsonl(transcriptPath: string): TokenUsageSummary | null {
+function readUsageNumbers(record: Record<string, any>): number {
+    const usage = record.usage || record.tokenUsage || record.metadata?.usage;
+    const source = usage && typeof usage === 'object' ? usage : record;
+    const input = Number(source.input_tokens ?? source.inputTokens ?? 0) || 0;
+    const output = Number(source.output_tokens ?? source.outputTokens ?? 0) || 0;
+    const cache = Number(source.cache_read_input_tokens ?? source.cache_read_tokens ?? source.cacheReadInputTokens ?? 0) || 0;
+    return Number(source.total_tokens ?? source.totalTokens ?? 0) || input + output + cache;
+}
+
+function extractSubagentIds(record: Record<string, any>): string[] {
+    const ids: string[] = [];
+    const calls = Array.isArray(record.tool_calls) ? record.tool_calls : [];
+    for (const call of calls) {
+        const cid = call?.result?.conversationId || call?.output?.conversationId;
+        if (typeof cid === 'string' && cid.length > 0) ids.push(cid);
+    }
+    return ids;
+}
+
+function discoverWorkspaceTranscript(baseDir?: string, brainRoot?: string): string | null {
+    const root = brainRoot || join(homedir(), '.gemini', 'antigravity', 'brain');
+    if (!existsSync(root)) return null;
+    try {
+        const normBase = baseDir ? resolve(baseDir).replace(/\\/g, '/').toLowerCase() : '';
+        const candidates = readdirSync(root, { withFileTypes: true })
+            .filter((entry) => entry.isDirectory())
+            .map((entry) => join(root, entry.name, '.system_generated', 'logs', 'transcript.jsonl'))
+            .filter((file) => existsSync(file))
+            .map((file) => ({ file, mtimeMs: statSync(file).mtimeMs }))
+            .sort((a, b) => b.mtimeMs - a.mtimeMs);
+
+        if (candidates.length === 0) return null;
+        if (normBase) {
+            for (const candidate of candidates.slice(0, 12)) {
+                const head = readFileSync(candidate.file, 'utf8').slice(0, 65536).replace(/\\/g, '/').toLowerCase();
+                if (head.includes(normBase)) return candidate.file;
+            }
+        }
+        return candidates[0].file;
+    } catch {
+        return null;
+    }
+}
+
+function sumJsonlTokens(transcriptPath: string): { mainTokens: number; subagentTokens: number; found: boolean; subIds: Set<string> } {
+    const subIds = new Set<string>();
+    if (!existsSync(transcriptPath)) return { mainTokens: 0, subagentTokens: 0, found: false, subIds };
+    const lines = readFileSync(transcriptPath, 'utf8').split(/\r?\n/).filter(Boolean);
+    let mainTokens = 0;
+    let subagentTokens = 0;
+    let found = false;
+    for (const line of lines) {
+        let record: Record<string, any>;
+        try {
+            record = JSON.parse(line);
+        } catch {
+            continue;
+        }
+        for (const id of extractSubagentIds(record)) subIds.add(id);
+        const total = readUsageNumbers(record);
+        if (total <= 0) continue;
+        found = true;
+        if (record.subagent || record.parentConversationId || record.role === 'subagent') {
+            subagentTokens += total;
+        } else {
+            mainTokens += total;
+        }
+    }
+    return { mainTokens, subagentTokens, found, subIds };
+}
+
+function extractNumericUsageFromJsonl(transcriptPath: string, brainRoot?: string): TokenUsageSummary | null {
     if (!existsSync(transcriptPath)) return null;
     try {
-        const lines = readFileSync(transcriptPath, 'utf8').split(/\r?\n/).filter(Boolean);
-        let mainTokens = 0;
-        let subagentTokens = 0;
-        let found = false;
-
-        for (const line of lines) {
-            let record: Record<string, any>;
-            try {
-                record = JSON.parse(line);
-            } catch {
-                continue;
-            }
-            const usage = record.usage || record.tokenUsage || record.metadata?.usage;
-            if (!usage || typeof usage !== 'object') continue;
-            const input = Number(usage.input_tokens ?? usage.inputTokens ?? 0) || 0;
-            const output = Number(usage.output_tokens ?? usage.outputTokens ?? 0) || 0;
-            const cache = Number(usage.cache_read_input_tokens ?? usage.cacheReadInputTokens ?? 0) || 0;
-            const total = Number(usage.total_tokens ?? usage.totalTokens ?? 0) || input + output + cache;
-            if (total <= 0) continue;
-
-            found = true;
-            if (record.subagent || record.parentConversationId || record.role === 'subagent') {
-                subagentTokens += total;
-            } else {
-                mainTokens += total;
-            }
-        }
-
-        if (!found) return null;
+        const main = sumJsonlTokens(transcriptPath);
+        let subTokens = main.subagentTokens;
+        let found = main.found;
+        const resolvedBrain = brainRoot || resolve(dirname(transcriptPath), '../../..');
+        for (const subId of main.subIds) {
+            const subPath = join(resolvedBrain, subId, '.system_generated', 'logs', 'transcript.jsonl');
+            const sub = sumJsonlTokens(subPath);
+            if (sub.found) {
+                found = true;
+                subTokens += sub.mainTokens + sub.subagentTokens;
+            }
+        }
+        if (!found) return null;
         return {
             source: 'exact',
-            totalTokens: mainTokens + subagentTokens,
-            mainAgentTokens: mainTokens,
-            subagentTokens,
+            totalTokens: main.mainTokens + subTokens,
+            mainAgentTokens: main.mainTokens,
+            subagentTokens: subTokens,
         };
     } catch {
         return null;
@@ -121,8 +180,9 @@
 }

 export function collectHybridTokenUsage(options: CollectTokenOptions = {}): TokenUsageSummary {
-    if (options.transcriptPath) {
-        const exact = extractNumericUsageFromJsonl(options.transcriptPath);
+    const transcriptPath = options.transcriptPath || discoverWorkspaceTranscript(options.baseDir, options.brainRoot);
+    if (transcriptPath) {
+        const exact = extractNumericUsageFromJsonl(transcriptPath, options.brainRoot);
         if (exact) return exact;
     }

@@ -217,6 +277,7 @@

     const tokenUsage = collectHybridTokenUsage({
         transcriptPath: options.transcriptPath,
+        baseDir,
         sessionId: options.sessionId,
     });
     const retries = Number(options.retries || 0);
@@ -237,7 +298,8 @@
     }

     if (!options.skipScopeCheck && !options.dryRun) {
-        const changedFiles = options.actualChangedFiles ?? getGitChangedFiles(baseDir);
+        const rawChangedFiles = options.actualChangedFiles ?? getGitChangedFiles(baseDir);
+        const changedFiles = computeSessionDelta(baseDir, resolved.folderName, rawChangedFiles);
         const scope = checkScopeAlignment(readFileSync(planPath, 'utf8'), changedFiles);
         if (!scope.aligned) {
             return {
@@ -315,6 +377,7 @@
     }

     updatePlanDocumentAtomically(planPath, { evidenceLink });
+    clearBaselineSnapshot(baseDir, resolved.folderName);

     return {
         ok: true,
```

### 10. `[MODIFY]` `assets/agents/skills/only-one-plan/assets/plan-template.md`

- **Status**: `[ ]`
- **Task Type**: `non-code`
- **Wave**: `4 (Track Doc)`
- **Depends On**: ### 7.
- **Context**: Frontmatter mẫu của `plan-template.md` chưa có trường `apply_mode`.
- **Target Symbols / AST Seams**: YAML Frontmatter.
- **Invariants**: Giữ nguyên toàn bộ các trường frontmatter hiện có (`status`, `slug`, `created_at`...).

> **Action**: Bổ sung trường `apply_mode` vào frontmatter của `plan-template.md`.

```diff
@@ -6,8 +6,15 @@
 completed_at: ~
 pr_url: ~
 branch: ~
+apply_mode: current-branch | worktree-auto-merge | worktree-no-merge | new-branch
 ---

 # Plan: {{title}}
+
+> **Chế độ Apply (`apply_mode`)**: `{{apply_mode}}` *(Gợi ý mặc định)*
+> - [ ] `current-branch` — Apply trực tiếp trên nhánh hiện tại (dùng Baseline Snapshot)
+> - [ ] `worktree-auto-merge` — Worktree riêng + tự động merge và dọn khi 100% test PASS
+> - [ ] `worktree-no-merge` — Worktree riêng + giữ nguyên nhánh để review / mở PR
+> - [ ] `new-branch` — Tạo nhánh `task/<slug>` ngay tại chỗ (không nhân đôi worktree)
```

### 11. `[MODIFY]` `assets/agents/skills/only-one-plan/SKILL.md`

- **Status**: `[ ]`
- **Task Type**: `non-code`
- **Wave**: `4 (Track Doc)`
- **Depends On**: ### 7.
- **Context**: Review Gate của `only-one-plan/SKILL.md` chưa hiển thị Smart Default và bảng chọn 4 chế độ Apply tiếng Việt.
- **Target Symbols / AST Seams**: `### Frontmatter of plan.md`, `## 4. Review Gate & Next Steps`.
- **Invariants**: Đạt chuẩn ASD-STE100 qua `lintSkill` và giữ nguyên Single Plan Document Authority.

> **Action**: Bổ sung `apply_mode` vào frontmatter mẫu và bảng chọn 4 chế độ Apply thông minh tại Review Gate.

```diff
@@ -157,6 +157,7 @@
 completed_at: ~
 pr_url: ~
 branch: ~
+apply_mode: current-branch | worktree-auto-merge | worktree-no-merge | new-branch
 ---
```

@@ -175,7 +176,12 @@ - ❌ **Strict No-Duplicate Artifacts**: Do NOT create secondary IDE-specific planning artifacts (such as `implementation_plan.md` in IDE brain/artifact directories). Present `plan.md` directly to the user. 2. Stop after presenting the plan. 3. Do not implement project changes before explicit user approval.
-4. Once approved, the user proceeds to `/only-one-apply <task-folder>/plan.md` to execute the plan.
+4. **Chọn chế độ Apply (Mặc định `current-branch` + 1 chạm)**:

-   - Đặt mặc định `current-branch` (kèm Baseline Snapshot); hiển thị khối checkbox 4 chế độ (`current-branch`, `worktree-auto-merge`, `worktree-no-merge`, `new-branch`) ngay đầu `plan.md` và trên khung chat để người dùng đổi nếu cần.
-   - Hướng dẫn bước tiếp: `/only-one-apply <task-folder>/plan.md [--mode <apply_mode>]`.

````

### 12. `[MODIFY]` `assets/agents/skills/only-one-apply/SKILL.md`

- **Status**: `[ ]`
- **Task Type**: `non-code`
- **Wave**: `4 (Track Doc)`
- **Depends On**: ### 6, ### 7, ### 9.
- **Context**: `only-one-apply/SKILL.md` chưa hướng dẫn đọc `apply_mode`, chụp baseline snapshot và thực thi 4 chế độ Apply + auto-merge an toàn.
- **Target Symbols / AST Seams**: `## Input`, `### Step 0`, `### Step 5b`.
- **Invariants**: Bảo toàn 100% contract của `applyReportTemplate.test.ts` và chuẩn `lintSkill`.

> **Action**: Cập nhật Step 0 (đọc `apply_mode`, chụp baseline) và Step 5b (xử lý `worktree-auto-merge` an toàn vs `worktree-no-merge`).

```diff
@@ -12,7 +12,7 @@
 ## Input

 ```text
-/only-one-apply [<task-folder> | <plan-path> | <debug-path> | <review-path>] [--worktree | --direct] [--subagents]
+/only-one-apply [<task-folder> | <plan-path> | <debug-path> | <review-path>] [--mode current-branch|worktree-auto-merge|worktree-no-merge|new-branch] [--subagents]
````

- See **Step 1** for target path resolution and active-task discovery. Formatting is enforced by ESLint/Prettier.
  @@ -104,16 +104,15 @@

### Step 0 — Khởi tạo Chế độ Thực thi (Dual-Engine Mode Selection)

-1. Kiểm tra tham số đầu vào:

-   - Nếu người dùng truyền cờ `--worktree`: Kích hoạt chế độ **Worktree Mode**.
-   - Nếu người dùng truyền cờ `--direct`: Kích hoạt chế độ **Direct Mode**.
-   - Nếu không truyền cờ và working tree có tệp uncommitted: Đề xuất kích hoạt **Worktree Mode**.
      -2. Khởi tạo không gian làm việc Worktree:
-   - Chạy hàm khởi tạo worktree từ runner nội bộ:
-     ```bash
-     npx tsx -e "import { spawnWorktree } from './assets/agents/skills/only-one-apply/scripts/worktree-runner.js'; spawnWorktree({ projectDir: process.cwd(), slug: '<slug>' });"
-     ```
-   - Chuyển ngữ cảnh thao tác tệp và lệnh kiểm thử sang thư mục `.worktrees/<slug>`.
      +1. Đọc `apply_mode` từ frontmatter `plan.md` (cho phép ghi đè bằng cờ `--mode`):

*   - `current-branch`: Chụp baseline snapshot bằng `check-scope-alignment.ts --capture-baseline <folder>` trước khi sửa tệp.
*   - `new-branch`: Gọi `createLocalBranch` tạo nhánh `task/<slug>` tại chỗ và chụp baseline snapshot.
*   - `worktree-auto-merge` / `worktree-no-merge`: Gọi `spawnWorktree` tạo `.worktrees/<slug>` và chuyển toàn bộ thao tác vào worktree.
      +2. Chụp baseline snapshot ngay đầu phiên:
* ```bash

  ```

* npx tsx assets/agents/skills/only-one-apply/scripts/check-scope-alignment.ts --capture-baseline <task-folder-name>
* ```

  ```

### Step 1 — Locate and read the plan or debug document

@@ -249,9 +248,10 @@
git -C .worktrees/<slug> pull --rebase origin main
```    - Nếu xảy ra xung đột: Kích hoạt`/only-one-conflict` giải quyết ngay trong worktree.
-2. Hiển thị lựa chọn bàn giao cho người dùng:

-   - **Lựa chọn 1 (Chuẩn PR)**: Kích hoạt `/only-one-pr-git` đẩy nhánh và tạo Pull Request.
-   - **Lựa chọn 2 (Local Merge)**: Merge nhánh task vào root và dọn dẹp worktree.
      +2. Hoàn tất theo `apply_mode`:

*   - `worktree-auto-merge`: Gọi `mergeWorktreeBack` (mặc định `--no-ff`); nếu nhánh gốc dirty hoặc conflict, giữ nguyên worktree và báo bàn giao `/only-one-conflict`.
*   - `worktree-no-merge`: Giữ nguyên nhánh `task/<slug>` và worktree để người dùng review hoặc chạy `/only-one-pr-git`.
*   - `current-branch` / `new-branch`: Giữ nguyên thay đổi tại nhánh hiện tại; baseline đã tự động dọn bởi `close-out.ts`.

````

### 13. `[MODIFY]` `assets/agents/skills/only-one-debug/SKILL.md`

- **Status**: `[ ]`
- **Task Type**: `non-code`
- **Wave**: `4 (Track Doc)`
- **Depends On**: ### 5.
- **Context**: `only-one-debug/SKILL.md` thiếu ràng buộc ngôn ngữ Tiếng Việt cho `debug.md` và báo cáo khung chat.
- **Target Symbols / AST Seams**: `## 4. Summary Report`, `## Guardrails`.
- **Invariants**: Đạt chuẩn `lintSkill` (ASD-STE100) và giữ nguyên quy tắc lifecycle isolation.

> **Action**: Bổ sung quy tắc bắt buộc viết `debug.md` và báo cáo khung chat bằng Tiếng Việt vào `only-one-debug/SKILL.md`.

```diff
@@ -147,12 +147,13 @@

 ## 4. Summary Report

-Report `debug.md` path, Symptom, Mechanical Root Cause, Proposed Fix, changed files, and Red Test command. Keep narrative concise and preserve technical terms.
+Xuất báo cáo khung chat bằng Tiếng Việt gồm đường dẫn `debug.md`, Triệu chứng, Nguyên nhân gốc, Đề xuất sửa, tệp thay đổi và lệnh Red Test.

 ---

 ## Guardrails

+- **Mandatory Vietnamese Output**: Write `debug.md` narrative and chat reports in Vietnamese; keep symbols, paths, and commands in English.
 - **Strict Lifecycle Isolation**: Never modify product source code or execute the patch during `/only-one-debug`.
````

### 14. `[MODIFY]` `assets/agents/skills/only-one-debug/assets/debug-template.md`

- **Status**: `[ ]`
- **Task Type**: `non-code`
- **Wave**: `4 (Track Doc)`
- **Depends On**: ### 5.
- **Context**: `debug-template.md` đang viết toàn bộ nội dung mô tả bằng tiếng Anh, lệch chuẩn với `concept.md` và `plan.md`.
- **Target Symbols / AST Seams**: Sections 1–4 placeholders.
- **Invariants**: Giữ nguyên tên 4 heading chính `## Section 1..4.` và bảng `| Test ID |` để `validate-debug.ts` luôn đạt `valid: true`.

> **Action**: Việt hóa toàn bộ nhãn mô tả và checklist trong `debug-template.md` trong khi giữ nguyên cấu trúc kiểm định.

````diff
@@ -11,34 +11,34 @@

 ## Section 1. Diagnosis & Directory Structure Changes

-### Symptom
-- **Actual**: <Observed behavior or stack trace>.
-- **Expected**: <Expected behavior>.
-- **Blast Radius**: <Affected users, modules, or data>.
+### Symptom (Triệu chứng)
+- **Thực tế**: <Hành vi lỗi quan sát được hoặc stack trace>.
+- **Kỳ vọng**: <Hành vi đúng theo hợp đồng>.
+- **Phạm vi ảnh hưởng**: <Người dùng, module hoặc dữ liệu chịu tác động>.

-### Reproduction
-- **Trigger**: <Minimal triggering conditions>.
-- **Red Test**: <Automated reproduction case>.
-- **Command**: `<Exact reproduction command>`.
+### Reproduction (Tái hiện lỗi)
+- **Điều kiện kích hoạt**: <Điều kiện tối thiểu gây ra lỗi>.
+- **Red Test**: <Ca kiểm thử tự động tái hiện lỗi>.
+- **Lệnh chạy**: `<Lệnh tái hiện chính xác>`.

-### Evidence
-- **Observed Facts**: <Runtime evidence, logs, state, or call path>.
-- **Fault Location**: <Confirmed module or boundary>.
+### Evidence (Bằng chứng thực nghiệm)
+- **Dữ kiện quan sát**: <Log runtime, trạng thái hoặc luồng gọi hàm>.
+- **Vị trí lỗi**: <Module hoặc ranh giới đã xác nhận>.

-### Root Cause
-- **Mechanical Cause**: <Why code creates failure>.
-- **Trigger Mechanism**: <Condition converting defect into failure>.
-- **Violated Invariant**: <Broken contract or assumption>.
+### Root Cause (Nguyên nhân gốc rễ)
+- **Nguyên nhân cơ học**: <Lý do mã nguồn tạo ra lỗi>.
+- **Cơ chế kích hoạt**: <Điều kiện chuyển khuyết tật thành sự cố>.
+- **Ràng buộc bị vi phạm**: <Hợp đồng hoặc giả định bị phá vỡ>.

-### Hypotheses Rejected
-- <Optional: hypothesis and evidence disproving it>.
+### Hypotheses Rejected (Giả thuyết đã bác bỏ)
+- <Tùy chọn: giả thuyết và bằng chứng thực nghiệm bác bỏ>.

-### Fix Constraints
-- <Behavior and contracts that must remain unchanged>.
-- <Security, data, rollback, and explicit out-of-scope boundaries>.
+### Fix Constraints (Ràng buộc khi vá lỗi)
+- <Hành vi và hợp đồng bắt buộc phải giữ nguyên>.
+- <Ranh giới bảo mật, dữ liệu, rollback và ngoài phạm vi>.

 ### Defect Call Trace / State Divergence Flow
 ```mermaid
@@ -91,20 +91,20 @@
 - **Task Type**: `code`
 - **Wave**: `1 (Track QA)`
 - **Depends On**: None.
-- **Context**: <Current failure mechanism in one sentence>.
+- **Context**: <Mô tả cơ chế lỗi hiện tại trong một câu tiếng Việt>.
 - **Target Symbols / AST Seams**: `describe('reproduction')`.
-- **Invariants**: <Regression constraint in one sentence>.
+- **Invariants**: <Ràng buộc chống hồi quy trong một câu tiếng Việt>.

-> **Action**: Add a deterministic Red reproduction and regression guard.
+> **Action**: Thêm bài test tái hiện Red và khóa hồi quy cho lỗi đã chứng minh.

 **Test checklist**
-- [ ] Existing fixtures/helpers reused.
-- [ ] No duplicate setup.
-- [ ] Test covers changed behavior only.
-- [ ] Existing test toolchain used.
-- **Decision**: <Reuse or new-test evidence>.
-- **Rejected alternative**: <Larger test approach rejected and reason>.
+- [ ] Đã tái sử dụng fixture/helper hiện có.
+- [ ] Không lặp lại thiết lập dư thừa.
+- [ ] Test chỉ bao phủ hành vi lỗi cần vá.
+- [ ] Sử dụng bộ công cụ test sẵn có của dự án.
+- **Decision**: <Bằng chứng tái sử dụng hoặc lý do tạo test mới>.
+- **Rejected alternative**: <Phương án kiểm thử cồng kềnh bị từ chối và lý do>.

 ```diff
 @@ line N @@
@@ -118,19 +118,19 @@
 - **Task Type**: `code`
 - **Wave**: `2 (Track Dev)`
 - **Depends On**: ### 1.
-- **Context**: <Current mechanism causing the defect>.
+- **Context**: <Cơ chế hiện tại gây ra lỗi bằng tiếng Việt>.
 - **Target Symbols / AST Seams**: `TargetClass.targetMethod`.
-- **Invariants**: <Must-not-break behavior>.
+- **Invariants**: <Hành vi cốt lõi bắt buộc không được phá vỡ>.

-> **Action**: Apply the surgical root-cause fix.
+> **Action**: Áp dụng bản vá tối thiểu xử lý triệt để nguyên nhân gốc.

 **Ponytail checklist**
-- [ ] Required by proven root cause.
-- [ ] Existing implementation and dependencies searched.
-- [ ] No duplicate logic or speculative extension point.
-- [ ] Minimum diff preserves correctness and safety.
-- **Decision**: <Reuse target or evidence-backed reason for new code>.
-- **Rejected alternative**: <Larger solution rejected and reason>.
+- [ ] Bắt buộc theo nguyên nhân gốc đã chứng minh.
+- [ ] Đã rà soát mã nguồn và phụ thuộc sẵn có.
+- [ ] Không tạo logic trùng lặp hay mở rộng suy đoán.
+- [ ] Diff tối thiểu đảm bảo tính đúng đắn và an toàn.
+- **Decision**: <Mục tiêu tái sử dụng hoặc lý do viết mã mới>.
+- **Rejected alternative**: <Giải pháp phức tạp hơn bị từ chối và lý do>.
````

### 15. `[MODIFY]` `assets/agents/skills/only-one-agent-setup/SKILL.md`

- **Status**: `[ ]`
- **Task Type**: `non-code`
- **Wave**: `5 (Track Doc)`
- **Depends On**: ### 5.
- **Context**: `only-one-agent-setup` chưa có quy tắc báo cáo khung chat Tiếng Việt.
- **Target Symbols / AST Seams**: `## Guardrails`.
- **Invariants**: Đạt chuẩn `lintSkill` (ASD-STE100).

> **Action**: Bổ sung quy tắc báo cáo khung chat Tiếng Việt vào mục Guardrails.

```diff
@@ -54,3 +54,4 @@
 - Never pass `--yes` before explicit user approval of the dry-run proposal.
 - Keep IDE settings, extensions, and shell profiles out of scope and redirect those requests to `/only-one-ide-setup`.
 - Never bypass `only-one setup --dry-run --json` or mutate lockfiles manually.
+- **Mandatory Vietnamese Output**: Write chat proposals and reports in Vietnamese; keep symbols, paths, and commands in English.
```

### 16. `[MODIFY]` `assets/agents/skills/only-one-clean/SKILL.md`

- **Status**: `[ ]`
- **Task Type**: `non-code`
- **Wave**: `5 (Track Doc)`
- **Depends On**: ### 5.
- **Context**: `only-one-clean` chưa có quy tắc báo cáo khung chat Tiếng Việt.
- **Target Symbols / AST Seams**: `## Guardrails`.
- **Invariants**: Đạt chuẩn `lintSkill` (ASD-STE100).

> **Action**: Bổ sung quy tắc báo cáo khung chat Tiếng Việt vào mục Guardrails.

```diff
@@ -219,3 +219,4 @@
 - Always keep `only-one/INDEX.md` synchronized when distilling rules or authoring/consolidating archives.
 - Keep `only-one/archives/` and `only-one/rules/` flat (no nested domain subfolders); enforce size budgets via `--lint`.
 - **Inverse Pyramid Invariant**: Never store AST-enforceable coding style rules as prose in `only-one/rules/*.md`; route them to ESLint rule proposals.
+- **Mandatory Vietnamese Output**: Write chat summaries and ESLint proposals in Vietnamese; keep symbols, paths, and commands in English.
```

### 17. `[MODIFY]` `assets/agents/skills/only-one-conflict/SKILL.md`

- **Status**: `[ ]`
- **Task Type**: `non-code`
- **Wave**: `5 (Track Doc)`
- **Depends On**: ### 5.
- **Context**: `only-one-conflict` chưa có quy tắc báo cáo khung chat Tiếng Việt.
- **Target Symbols / AST Seams**: `## Guardrails`.
- **Invariants**: Đạt chuẩn `lintSkill` (ASD-STE100).

> **Action**: Bổ sung quy tắc báo cáo khung chat Tiếng Việt vào mục Guardrails.

```diff
@@ -109,3 +109,4 @@
 - Never execute `git merge --abort` or `git rebase --abort` unless explicitly instructed by the user.
 - Never arbitrarily discard one side of a conflict without verifying its intent.
 - Always execute test suites before finalizing the merge commit.
+- **Mandatory Vietnamese Output**: Write conflict analysis and chat reports in Vietnamese; keep symbols, paths, and commands in English.
```

### 18. `[MODIFY]` `assets/agents/skills/only-one-do/SKILL.md`

- **Status**: `[ ]`
- **Task Type**: `non-code`
- **Wave**: `5 (Track Doc)`
- **Depends On**: ### 5.
- **Context**: `only-one-do` viết tiếng Việt nhưng chưa ghi rõ từ khóa quy tắc báo cáo Tiếng Việt trong Guardrails.
- **Target Symbols / AST Seams**: `## Guardrails`.
- **Invariants**: Đạt chuẩn `lintSkill` (ASD-STE100).

> **Action**: Bổ sung dòng ràng buộc báo cáo Tiếng Việt rõ ràng vào cuối Guardrails.

```diff
@@ -51,3 +51,4 @@
 - 🛑 Mọi thay đổi chạm auth, token, SQL, secret hoặc public API bắt buộc tối thiểu tier `standard`.
 - 🛑 Không viết mã nguồn trước khi người dùng duyệt kế hoạch/patch blueprint ở Gate 1.
 - 🛑 Giữ nguyên quyền gọi trực tiếp mọi lệnh lẻ `only-one-*` của người dùng.
+- 🛑 Mọi báo cáo phân loại và bàn giao trên khung chat bắt buộc hiển thị bằng Tiếng Việt.
```

### 19. `[MODIFY]` `assets/agents/skills/only-one-doctor/SKILL.md`

- **Status**: `[ ]`
- **Task Type**: `non-code`
- **Wave**: `5 (Track Doc)`
- **Depends On**: ### 5.
- **Context**: `only-one-doctor` chưa có quy tắc báo cáo khung chat Tiếng Việt.
- **Target Symbols / AST Seams**: `## Guardrails`.
- **Invariants**: Đạt chuẩn `lintSkill` (ASD-STE100).

> **Action**: Bổ sung quy tắc báo cáo khung chat Tiếng Việt vào mục Guardrails.

```diff
@@ -43,3 +43,4 @@
 ## Guardrails
 - **Read-Only First**: Never modify files, reinstall assets, or edit configs before explicit user approval of the remediation proposal.
 - **Zero Raw Secret Exposure**: Never print unredacted tokens or credentials; use redacted output from `only-one doctor --security --json`.
+- **Mandatory Vietnamese Output**: Write health audit reports and proposals in Vietnamese; keep symbols, paths, and commands in English.
```

### 20. `[MODIFY]` `assets/agents/skills/only-one-eslint-setup/SKILL.md`

- **Status**: `[ ]`
- **Task Type**: `non-code`
- **Wave**: `5 (Track Doc)`
- **Depends On**: ### 5.
- **Context**: `only-one-eslint-setup` chưa có quy tắc báo cáo khung chat Tiếng Việt.
- **Target Symbols / AST Seams**: `## Guardrails`.
- **Invariants**: Đạt chuẩn `lintSkill` (ASD-STE100).

> **Action**: Bổ sung quy tắc báo cáo khung chat Tiếng Việt vào mục Guardrails.

```diff
@@ -46,3 +46,4 @@
 - Support ESLint v9+ Flat Config only; never generate legacy `.eslintrc.*` files.
 - Never overwrite existing `eslint.config.*` destructively.
 - Always track installed rules in `only-one/installed.json`.
+- **Mandatory Vietnamese Output**: Write ESLint rule proposals and chat reports in Vietnamese; keep symbols, paths, and commands in English.
```

### 21. `[MODIFY]` `assets/agents/skills/only-one-evolve/SKILL.md`

- **Status**: `[ ]`
- **Task Type**: `non-code`
- **Wave**: `5 (Track Doc)`
- **Depends On**: ### 5.
- **Context**: `only-one-evolve` chưa có quy tắc báo cáo khung chat Tiếng Việt.
- **Target Symbols / AST Seams**: `## Guardrails`.
- **Invariants**: Đạt chuẩn `lintSkill` (ASD-STE100).

> **Action**: Bổ sung quy tắc báo cáo khung chat Tiếng Việt vào mục Guardrails.

```diff
@@ -149,3 +149,4 @@
 - **🛑 Strict Scope Isolation**: Do NOT touch application source code in `src/` or `test/`.
 - **🛑 Mandatory Inverse Pyramid Gate**: Reject prose additions to `SKILL.md` whenever an ESLint rule or deterministic script can enforce the invariant.
 - **Anti-Regression Principle**: Ensure proposed changes do not weaken or contradict existing guardrails in the target skill.
+- **Mandatory Vietnamese Output**: Write evolution summaries and proposals in Vietnamese; keep symbols, paths, and commands in English.
```

### 22. `[MODIFY]` `assets/agents/skills/only-one-flash/SKILL.md`

- **Status**: `[ ]`
- **Task Type**: `non-code`
- **Wave**: `5 (Track Doc)`
- **Depends On**: ### 5.
- **Context**: `only-one-flash` chưa có quy tắc báo cáo khung chat Tiếng Việt.
- **Target Symbols / AST Seams**: `## Guardrails`.
- **Invariants**: Đạt chuẩn `lintSkill` (ASD-STE100).

> **Action**: Bổ sung quy tắc báo cáo khung chat Tiếng Việt vào mục Guardrails.

```diff
@@ -167,3 +167,4 @@
 - **Compact File Changes Contract**: Each block contains exactly `Target`, `Change`, `Preserve`, and `Fast Test`; heading order is execution order.
 - **Flash Scope Boundary**: If work needs a dependency graph, full Unified Diffs, or complex architecture decisions, stop and hand off to `/only-one-idea` and `/only-one-plan`.
+- **Mandatory Vietnamese Output**: Write in-chat plans and completion reports in Vietnamese; keep symbols, paths, and commands in English.
```

### 23. `[MODIFY]` `assets/agents/skills/only-one-ide-setup/SKILL.md`

- **Status**: `[ ]`
- **Task Type**: `non-code`
- **Wave**: `5 (Track Doc)`
- **Depends On**: ### 5.
- **Context**: `only-one-ide-setup` chưa có quy tắc báo cáo khung chat Tiếng Việt.
- **Target Symbols / AST Seams**: `## Guardrails`.
- **Invariants**: Đạt chuẩn `lintSkill` (ASD-STE100).

> **Action**: Bổ sung quy tắc báo cáo khung chat Tiếng Việt vào mục Guardrails.

```diff
@@ -42,3 +42,4 @@
 - Never pass `--prune` to `extensions-vs` without explicit user opt-in (risk of removing user-installed personal extensions).
 - Keep AI agent assets (skills, rules, hooks, MCPs, subagents, combos) out of scope and redirect those requests to `/only-one-agent-setup`.
 - Never execute unapproved commands or silently swallow CLI errors.
+- **Mandatory Vietnamese Output**: Write IDE sync proposals and chat reports in Vietnamese; keep symbols, paths, and commands in English.
```

### 24. `[MODIFY]` `assets/agents/skills/only-one-nestjs-development/SKILL.md`

- **Status**: `[ ]`
- **Task Type**: `non-code`
- **Wave**: `5 (Track Doc)`
- **Depends On**: ### 5.
- **Context**: `only-one-nestjs-development` chưa có mục quy tắc báo cáo khung chat Tiếng Việt.
- **Target Symbols / AST Seams**: Cuối tệp `SKILL.md`.
- **Invariants**: Đạt chuẩn `lintSkill` (ASD-STE100).

> **Action**: Bổ sung quy tắc báo cáo khung chat Tiếng Việt vào cuối `SKILL.md`.

```diff
@@ -78,3 +78,4 @@
 3. **Execution**:
    - Write and modify code only after resolving architectural ambiguities or confirming the proposed approach with the user.
+   - **Mandatory Vietnamese Output**: Write design explanations and chat reports in Vietnamese; keep symbols, paths, and commands in English.
```

### 25. `[MODIFY]` `assets/agents/skills/only-one-nextjs-development/SKILL.md`

- **Status**: `[ ]`
- **Task Type**: `non-code`
- **Wave**: `5 (Track Doc)`
- **Depends On**: ### 5.
- **Context**: `only-one-nextjs-development` chưa có mục quy tắc báo cáo khung chat Tiếng Việt.
- **Target Symbols / AST Seams**: Cuối tệp `SKILL.md`.
- **Invariants**: Đạt chuẩn `lintSkill` (ASD-STE100).

> **Action**: Bổ sung quy tắc báo cáo khung chat Tiếng Việt vào cuối `SKILL.md`.

```diff
@@ -72,3 +72,4 @@
 3. **Proactive Reflection & Constructive Challenge**:
    - After inspecting the reference file, if the Agent discovers a superior solution or detects a conflict between skill guidelines and the active codebase, the Agent is **ENCOURAGED TO CHALLENGE ASSUMPTIONS** and align with the user via [grill-me](../grill-me/SKILL.md).
+   - **Mandatory Vietnamese Output**: Write UI analysis and chat reports in Vietnamese; keep symbols, paths, and commands in English.
```

### 26. `[MODIFY]` `assets/agents/skills/only-one-publish/SKILL.md`

- **Status**: `[ ]`
- **Task Type**: `non-code`
- **Wave**: `5 (Track Doc)`
- **Depends On**: ### 5.
- **Context**: `only-one-publish` chưa có quy tắc báo cáo khung chat Tiếng Việt.
- **Target Symbols / AST Seams**: `## Guardrails`.
- **Invariants**: Đạt chuẩn `lintSkill` (ASD-STE100).

> **Action**: Bổ sung quy tắc báo cáo khung chat Tiếng Việt vào cuối `SKILL.md`.

````diff
@@ -58,3 +58,6 @@
 ```bash
 only-one --version
````

- +## Output Language Guardrail
  +- **Mandatory Vietnamese Output**: Write release checklists and chat reports in Vietnamese; keep symbols, paths, and commands in English.

```

```
