---
status: done
slug: eliminate-ide-buffer-write-conflict
created_at: 2026-12-14T04:17:00.000Z
started_at: ~
completed_at: 2026-12-14
pr_url: ~
branch: ~
apply_mode: current-branch
---

# Plan: Loại bỏ triệt để xung đột IDE buffer khi ghi plan.md và tệp hiện hữu

> **Chế độ Apply (`apply_mode`)**: `current-branch` *(Mặc định)*
> - [x] `current-branch` — Apply trực tiếp trên nhánh hiện tại (dùng Baseline Snapshot)
> - [ ] `worktree-auto-merge` — Worktree riêng + tự động merge và dọn khi 100% test PASS
> - [ ] `worktree-no-merge` — Worktree riêng + giữ nguyên nhánh để review / mở PR
> - [ ] `new-branch` — Tạo nhánh `task/<slug>` ngay tại chỗ (không nhân đôi worktree)

## Section 1. Directory Structure Changes

```text
test/skills/
└── [MODIFY] applyCloseOutGate.test.ts                    # Kiểm thử mặc định read-only trên plan.md + trả planPatch và opt-in writePlan

assets/agents/skills/only-one-apply/
├── [MODIFY] SKILL.md                                     # Bỏ ghi status: in-progress đầu phiên; áp dụng planPatch 1 lần qua IDE edit_file
└── scripts/
    └── [MODIFY] close-out.ts                             # Không ghi plan.md mặc định; trả planPatch JSON; giữ cờ --write-plan cho CI

assets/agents/skills/only-one-idea/
└── [MODIFY] SKILL.md                                     # Thu gọn code block bàn giao chỉ còn lệnh /only-one-plan để dễ copy

only-one/rules/
└── [MODIFY] workflow.md                                  # Cập nhật WF-015 & WF-025 khóa quy tắc Single-Channel File Write
```

### Patterns to Mirror (Chuẩn tham chiếu từ Codebase)
| Hạng mục | Nguồn mẫu (`path:line`) | Quy ước cần bám theo |
| :--- | :--- | :--- |
| Close-Out Result Contract | `assets/agents/skills/only-one-apply/scripts/close-out.ts:69` | Trả về JSON có cấu trúc tường minh (`ok`, `planUpdated`, `tokenUsage`) để Orchestrator đọc và xử lý deterministic. |
| Skill STE-100 & Report Contract | `test/skills/applyReportTemplate.test.ts:14` | Mọi thay đổi trong `only-one-apply/SKILL.md` bắt buộc giữ nguyên template báo cáo tiếng Việt và đạt `lintSkill().valid === true`. |
| Workflow Rule Budget | `only-one/rules/workflow.md:26` | Mỗi quy tắc `WF-xxx` viết gọn một dòng, giữ tổng kích thước `rules/workflow.md <= 4 KB`. |

## Section 2. Story Board (User Journey & Feature Scenarios)

### Story 1: Tách kênh ghi `plan.md` để chấm dứt lỗi *"The content of the file is newer"* [MODIFY]
- **User Story**: Là người dùng đang mở `plan.md` trên Antigravity IDE, tôi muốn chạy `/only-one-apply` ở chế độ `current-branch` mà không bao giờ gặp popup xung đột tệp khi lưu.
- **Before**: `only-one-apply` sửa `plan.md` sang `in-progress` qua IDE tool ở đầu phiên, rồi `close-out.ts` gọi `fs.writeFileSync(planPath)` từ terminal ở cuối phiên làm lệch `mtime` với Editor Buffer.
- **After**: `only-one-apply` không chạm `plan.md` lúc đầu phiên; `close-out.ts` chỉ đọc `plan.md`, tạo `evidence.md` mới và trả về `planPatch`; Agent cập nhật `plan.md` **duy nhất 1 lần** qua IDE `edit_file`.
- **Key Scenarios**:
  - *Scenario 1 (Happy Path — Chế độ IDE mặc định)*: `runCloseOutGate` không truyền `writePlan` tạo `evidence.md`, trả về `planPatch` hợp lệ, `planUpdated === false`, và giữ nguyên 100% nội dung `plan.md` trên đĩa.
    - *Serving Files*:
      - `[TEST]` `test/skills/applyCloseOutGate.test.ts`
      - `[MODIFY]` `assets/agents/skills/only-one-apply/scripts/close-out.ts`
  - *Scenario 2 (Opt-in — Chế độ CI/Headless)*: Truyền `writePlan: true` (hoặc cờ CLI `--write-plan`) vẫn cập nhật `plan.md` trực tiếp sang `status: done` và bảo toàn CRLF.
    - *Serving Files*:
      - `[TEST]` `test/skills/applyCloseOutGate.test.ts`
      - `[MODIFY]` `assets/agents/skills/only-one-apply/scripts/close-out.ts`

```mermaid
flowchart LR
    Start["Bắt đầu /only-one-apply"] -->|"Không ghi plan.md"| Exec["Thực thi Waves qua IDE edit_file"]
    Exec --> Gate["Chạy close-out.ts (Read-Only trên plan.md)"]
    Gate -->|"Sinh tệp mới"| Ev["evidence.md và conditional improvements.md"]
    Gate -->|"Trả về planPatch JSON"| Edit["Agent cập nhật plan.md 1 lần qua IDE edit_file"]
    Edit --> Done["0 phần trăm xung đột IDE Buffer"]
```

## Section 3. Test Cases & Verification Matrix

- **Verification Evidence**: [evidence.md](file:///D:/Sources/PERSONAL/only-one-cli/only-one/tasks/202612141114-eliminate-ide-buffer-write-conflict/evidence.md)

### 3.1. Test Case Specification Matrix
| Test ID | Concept Ref | Story / Module | Tên Test Case (`it / test`) | Điều kiện / Dữ liệu đầu vào | Kết quả kỳ vọng (Assertions) | Loại test | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :---: |
| `TC-01` | `AC-1` | Story 1 (`close-out`) | `it('creates evidence.md, returns planPatch, and leaves plan.md untouched on disk by default')` | Gọi `runCloseOutGate` không truyền `writePlan` | `result.ok === true`, `result.planUpdated === false`, `result.planPatch` chứa `finalStatus: 'done'` và `evidenceLink`, nội dung `plan.md` trên đĩa giữ nguyên | Unit | `[x]` |
| `TC-02` | `AC-3` | Story 1 (`close-out`) | `it('updates plan.md directly on disk when writePlan opt-in is enabled for CI/headless')` | Gọi `runCloseOutGate` với `writePlan: true` | `result.ok === true`, `result.planUpdated === true`, `plan.md` chứa `status: done` và `- **Status**: [x]` | Unit | `[x]` |
| `TC-03` | `AC-5` | Story 1 (`only-one-apply`) | `applyReportTemplate.test.ts` & `lint-skill-contracts.test.ts` | Đọc `assets/agents/skills/only-one-apply/SKILL.md` sau chỉnh sửa | Toàn bộ kiểm thử báo cáo tiếng Việt và ASD-STE100 đạt PASS | Contract | `[x]` |

### 3.2. Runtime Sanity & Trial Execution Steps

#### Trial 1: [CLI] Xác nhận `close-out.ts` mặc định trả về `planPatch` và không ghi đĩa `plan.md`
- **Lệnh chạy thử**: `npx tsx assets/agents/skills/only-one-apply/scripts/close-out.ts only-one/tasks/202612141114-eliminate-ide-buffer-write-conflict --test-cmd "npx vitest run" --passed 7 --total 7 --duration "0.8s" --dry-run`
- **Kết quả kỳ vọng**: Exit code `0`, JSON có `planUpdated: false` và `tokenUsage.totalTokens > 0`.

#### Trial 2: [CLI] Kiểm tra hook global `post-stop-dispatcher.mjs` không còn `prettier --write` sau khi đồng bộ
- **Lệnh chạy thử**: `node -e "const fs=require('fs'), p=require('os').homedir()+'/.gemini/config/hooks/post-stop-dispatcher.mjs'; console.log('hasWrite:', fs.existsSync(p) && fs.readFileSync(p,'utf8').includes('--write'))"`
- **Kết quả kỳ vọng**: Sau khi người dùng đồng bộ hook global (`only-one setup --hooks`), giá trị in ra là `hasWrite: false`.

### Automated Test Execution Commands
- `npx vitest run test/skills/applyCloseOutGate.test.ts test/skills/applyReportTemplate.test.ts test/skills/lint-skill-contracts.test.ts`
- `npm run lint && npm run build`

## Section 4. File Changes

### Architectural Interaction Diagram

```mermaid
flowchart TD
    ApplySkill["only-one-apply/SKILL.md"] -->|"Bước cuối: chạy CLI"| CloseOut["close-out.ts (writePlan=false mặc định)"]
    CloseOut -->|"Tạo file mới"| Evidence["evidence.md"]
    CloseOut -->|"Trả về planPatch"| ApplySkill
    ApplySkill -->|"Ghi 1 lần duy nhất qua IDE Buffer"| PlanDoc["plan.md"]
    WorkflowRule["only-one/rules/workflow.md"] -.->|"Khóa bất biến WF-015 và WF-025"| ApplySkill
```

### 1. `[MODIFY]` `test/skills/applyCloseOutGate.test.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `1 (Track QA)`
- **Depends On**: None.
- **Context**: Test đầu tiên hiện kỳ vọng `runCloseOutGate` tự ghi đè `plan.md` xuống đĩa mặc định, gây xung đột Antigravity IDE buffer.
- **Target Symbols / AST Seams**: `describe('Apply Atomic Close-Out Gate & Hybrid Token Collector')`.
- **Invariants**: Bảo toàn mọi test token, baseline delta, CRLF preservation và scope drift hiện có.

> **Action**: Cập nhật test mặc định xác minh `plan.md` không bị ghi đè đĩa + trả `planPatch`, và thêm test opt-in `writePlan: true`.

**Test checklist**
- [ ] Tái sử dụng `tempDir` và fixture `planPath` hiện có.
- [ ] Kiểm chứng cả chế độ mặc định IDE (`planUpdated: false`, nội dung đĩa không đổi) lẫn opt-in CI (`writePlan: true`).
- [ ] Không tạo setup thừa hay mock giả tạo.
- [ ] Dùng Vitest toolchain hiện có.
- **Decision**: Mở rộng trực tiếp `applyCloseOutGate.test.ts`.
- **Rejected alternative**: Tách file test riêng làm trùng lặp fixture tạo thư mục task.

```diff
@@ -48,7 +48,26 @@
         rmSync(tempDir, { recursive: true, force: true });
     });
 
-    it('creates evidence.md, skips improvements.md on clean run, and marks plan.md done', () => {
+    it('creates evidence.md, returns planPatch, and leaves plan.md untouched on disk by default', () => {
+        const beforeContent = readFileSync(planPath, 'utf8');
+        const result = runCloseOutGate({
+            taskRef: 'sample-task',
+            baseDir: tempDir,
+            actualChangedFiles: ['src/index.ts'],
+            testSuite: { command: 'npm test', status: 'PASS', passed: 5, failed: 0, total: 5, duration: '0.4s' },
+        });
+
+        expect(result.ok).toBe(true);
+        expect(result.planUpdated).toBe(false);
+        expect(result.planPatch?.finalStatus).toBe('done');
+        expect(result.planPatch?.evidenceLink).toContain('file:///');
+        expect(existsSync(join(taskDir, 'evidence.md'))).toBe(true);
+        expect(existsSync(join(taskDir, 'improvements.md'))).toBe(false);
+        expect(readFileSync(planPath, 'utf8')).toBe(beforeContent);
+    });
+
+    it('updates plan.md directly on disk when writePlan opt-in is enabled for CI/headless', () => {
         const result = runCloseOutGate({
             taskRef: 'sample-task',
             baseDir: tempDir,
+            writePlan: true,
             actualChangedFiles: ['src/index.ts'],
             testSuite: { command: 'npm test', status: 'PASS', passed: 5, failed: 0, total: 5, duration: '0.4s' },
         });
 
         expect(result.ok).toBe(true);
+        expect(result.planUpdated).toBe(true);
         expect(existsSync(join(taskDir, 'evidence.md'))).toBe(true);
         expect(existsSync(join(taskDir, 'improvements.md'))).toBe(false);
```

### 2. `[MODIFY]` `assets/agents/skills/only-one-apply/scripts/close-out.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Depends On**: ### 1.
- **Context**: `runCloseOutGate` luôn gọi `updatePlanDocumentAtomically(planPath)` ghi thẳng xuống đĩa, gây lỗi *"The content of the file is newer"* trên IDE.
- **Target Symbols / AST Seams**: `PlanPatch`, `CloseOutOptions`, `CloseOutResult`, `runCloseOutGate`, CLI entrypoint.
- **Invariants**: Giữ nguyên `updatePlanDocumentAtomically` cho opt-in `writePlan: true` / `--write-plan`; không làm mất baseline cleanup hay Fail-Closed scope gate.

> **Action**: Thêm `PlanPatch`, chuyển mặc định `writePlan = false` trả về `planPatch`, và hỗ trợ cờ CLI `--write-plan`.

**Ponytail checklist**
- [ ] Bắt buộc theo tiêu chí nghiệm thu AC-1 và AC-3.
- [ ] Tái sử dụng `updatePlanDocumentAtomically` hiện có cho chế độ opt-in CI.
- [ ] Không tạo script phụ trợ hay wrapper dư thừa.
- [ ] Diff tối thiểu, an toàn tuyệt đối với IDE Editor Buffer.
- **Decision**: Điều khiển hành vi ghi đĩa bằng 1 boolean opt-in `writePlan` ngay trong `runCloseOutGate`.
- **Rejected alternative**: Dùng AppleScript/IDE CLI để save buffer vì phụ thuộc nền tảng và dễ gãy.

```diff
@@ -63,6 +63,14 @@
     actualChangedFiles?: string[];
     skipScopeCheck?: boolean;
     dryRun?: boolean;
+    writePlan?: boolean;
+}
+
+export interface PlanPatch {
+    planPath: string;
+    finalStatus: 'done' | 'fixed';
+    completedAt: string;
+    evidenceLink: string;
 }
 
 export interface CloseOutResult {
@@ -78,6 +86,7 @@
     wouldCreateImprovements: boolean;
     tokenUsage: TokenUsageSummary;
     planUpdated: boolean;
+    planPatch?: PlanPatch;
 }
 
 function readUsageNumbers(record: Record<string, any>): number {
@@ -385,7 +394,17 @@
         });
     }
 
-    updatePlanDocumentAtomically(planPath, { evidenceLink });
+    const completedAt = new Date().toISOString().slice(0, 10);
+    const finalStatus: 'done' | 'fixed' = planPath.endsWith('debug.md') ? 'fixed' : 'done';
+    const planPatch: PlanPatch = { planPath, finalStatus, completedAt, evidenceLink };
+    let planUpdated = false;
+    if (options.writePlan) {
+        updatePlanDocumentAtomically(planPath, { evidenceLink, completedAt, finalStatus });
+        planUpdated = true;
+    }
     clearBaselineSnapshot(baseDir, resolved.folderName);
 
     return {
@@ -398,7 +417,8 @@
         improvementsPath,
         wouldCreateImprovements: shouldCreateImprovements,
         tokenUsage,
-        planUpdated: true,
+        planUpdated,
+        planPatch,
     };
 }
 
@@ -412,7 +432,7 @@
     const taskRef = args[0];
     if (!taskRef || taskRef.startsWith('--')) {
         console.error(
-            'Usage: npx tsx close-out.ts <task-folder-or-plan> --test-cmd "<cmd>" --passed <n> --total <n> --duration "<d>" [--retries <n>] [--friction "skill|deficiency|cause"] [--transcript <path>] [--dry-run]',
+            'Usage: npx tsx close-out.ts <task-folder-or-plan> --test-cmd "<cmd>" --passed <n> --total <n> --duration "<d>" [--retries <n>] [--friction "skill|deficiency|cause"] [--transcript <path>] [--write-plan] [--dry-run]',
         );
         process.exit(1);
     }
@@ -446,6 +466,7 @@
         sessionId: parseArg(args, '--session-id'),
         skipScopeCheck: args.includes('--skip-scope-check'),
         dryRun: args.includes('--dry-run'),
+        writePlan: args.includes('--write-plan'),
     });
```

### 3. `[MODIFY]` `assets/agents/skills/only-one-apply/SKILL.md`

- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: `3 (Track Doc)`
- **Depends On**: ### 2.
- **Context**: `only-one-apply/SKILL.md` vẫn yêu cầu ghi `status: in-progress` đầu phiên và giao `close-out.ts` ghi đĩa `plan.md` cuối phiên.
- **Target Symbols / AST Seams**: `### Step 2`, `### Step 4b`, `### Step 5`, `## Guardrails`.
- **Invariants**: Giữ nguyên template báo cáo tiếng Việt trong `applyReportTemplate.test.ts` và đạt `lintSkill().valid === true`.

> **Action**: Bỏ bước ghi `status: in-progress` đầu phiên và chỉ định Agent áp dụng `planPatch` 1 lần duy nhất qua IDE `edit_file`.

```diff
@@ -141,10 +141,10 @@
 
 ---
 
-### Step 2 — Validate document & Set status to in-progress
+### Step 2 — Validate document status (Read-Only)
 
 Check the frontmatter `status` field:
-- `planned` / `planning` $\rightarrow$ update frontmatter to `status: in-progress`.
+- `planned` / `planning` $\rightarrow$ proceed without mutating `plan.md` on disk (avoid IDE buffer conflict).
 - `in-progress` $\rightarrow$ proceed immediately, resuming from where work left off.
 - `done` / `fixed` $\rightarrow$ report: "This task is already marked done/fixed." and stop.
 
@@ -216,7 +216,7 @@
 2. **Wave Gatekeeper & Red Feedback Loop**:
    - Ở cuối mỗi Wave, QA Subagent mở terminal chạy test matrix nghiệm thu.
    - Nếu test fail: trích xuất log lỗi tinh gọn chuyển cho Coder Subagent sửa mã nguồn (tối đa 3 lần thử lại).
-3. **Single-Writer Contract**: Cấm Subagent sửa `plan.md`, `debug.md`, hoặc tệp ngoài danh sách riêng; chỉ `close-out.ts` cập nhật `plan.md` cuối phiên.
+3. **Single-Writer Contract**: Cấm Subagent hoặc terminal script ghi đè `plan.md`/`debug.md`; chỉ Main Agent cập nhật một lần qua IDE `edit_file` sau khi `close-out.ts` đạt chuẩn.
 
 ---
 
@@ -233,7 +233,8 @@
    - Bắt và ghi nhận output in ra màn hình thực tế (stdout/stderr và exit code) để đối soát kết quả.
 
 3. **Atomic Close-Out Gate (Fail-Closed)**:
-   - BẮT BUỘC chạy `scripts/close-out.ts` trước khi in Walkthrough để kiểm tra scope, đo token Hybrid (`exact` / `~est`), sinh `evidence.md`, chỉ tạo `improvements.md` khi có retry/ma sát, và ghi một lượt `plan.md` sang `status: done`.
+   - BẮT BUỘC chạy `scripts/close-out.ts` trước khi in Walkthrough để kiểm tra scope, đo token Hybrid (`exact` / `~est`), sinh `evidence.md`, chỉ tạo `improvements.md` khi có retry/ma sát, và trả về `planPatch`.
+   - Sau khi `close-out.ts` trả về `ok: true`, Main Agent dùng IDE `edit_file` cập nhật `plan.md` đúng 1 lần theo `planPatch` (`status: done`, `completed_at`, `[x]`, link `evidence.md`).
    - Cấm tự đánh dấu `status: done` thủ công nếu `close-out.ts` trả về lỗi hoặc thiếu `evidence.md`.
    - Chỉ tạo thư mục `evidence/` khi có tệp ảnh `.png`.
@@ -305,6 +306,7 @@
 - **🛑 Strict Tech Skill & Rule Adherence**: Applied code must strictly adhere to active language/tech skills and repository rules. Agent MUST NOT write arbitrary code based on personal assumptions.
 - **Enforce Reuse-First Verification**: Always inspect target file imports and utilize project shared utilities; never duplicate existing code.
 - **Preserve Original Line Endings**: Keep original CRLF/LF on every file and batch edits per file to prevent IDE file conflicts.
+- **Single-Channel File Write**: Never overwrite existing IDE-opened files from terminal scripts; apply `planPatch` once through IDE `edit_file`.
 - **Verify Code Formatting**: Run repository format check before completing verification to prevent build and CI failures.
```

### 4. `[MODIFY]` `only-one/rules/workflow.md`

- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: `3 (Track Doc)`
- **Depends On**: ### 2.
- **Context**: `WF-015` và `WF-025` đang mô tả `close-out.ts` tự ghi `plan.md` trực tiếp xuống đĩa.
- **Target Symbols / AST Seams**: `WF-015`, `WF-025`.
- **Invariants**: Giữ `only-one/rules/workflow.md <= 4 KB` (theo `CORE-014`).

> **Action**: Cập nhật `WF-015` và `WF-025` phản ánh cơ chế *Single-Channel File Write* (read-only trên `plan.md` mặc định + 1 lần IDE `edit_file`).

```diff
@@ -23,7 +23,7 @@
 - **WF-012 (4-Section Structure)** `[SCRIPT]`: Sections 1–4 (`Directory`, `Story Board`, `Test Matrix 3.1/3.2`, `File Changes`) (`validate-plan.ts`, `validate-debug.ts`).
 - **WF-013 (Improvement Staging)**: Stage `only-one-*` improvements to `~/.only-one/improvements/<repo>/<slug>.md` in `/only-one-clean`.
 - **WF-014 (Builder/Tester Separation)**: Separate `Track QA` (tests) and `Track Dev` (code); Coder never edits tests; max 3 retries.
-- **WF-015 (Single-Writer Plan)**: Only the main Orchestrator writes `plan.md`/`debug.md` via one atomic batch write at close-out.
+- **WF-015 (Single-Channel Plan Write)**: Never mutate `plan.md`/`debug.md` from terminal scripts; only Main Agent updates once via IDE `edit_file` at close-out.
 - **WF-016 (Scout AST Shield)**: Delegate >2-file scans to read-only `codebase-scout` returning Technical Digests (`<= 20`-line snippets).
 - **WF-017 (Zero-Raw-Dump Verification)**: Run CLI/UI/API checks via isolated verification subagents returning structured digests only.
 - **WF-018 (Doubt Cycle Gate)**: Stress-test complex proposals in `/only-one-idea` (`CLAIM->EXTRACT->DOUBT->RECONCILE->STOP`, max 3 cycles).
@@ -33,4 +33,4 @@
 - **WF-022 (Entry Classifier)** `[SCRIPT]`: Route via `/only-one-do` (`classify-size.ts`); force `>= standard` on security/APIs and `/only-one-debug` on unknown-cause bugs.
 - **WF-023 (Hybrid Review & Skeptic)** `[SCRIPT]`: Dedup via `dedup-findings.ts`; downgrade only if `skeptic-verifier` returns `isReal: false` (`confidence >= 0.8`); fail-closed on errors.
 - **WF-024 (Pattern & Scope Gate)** `[SCRIPT]`: Include `Patterns to Mirror` in `plan.md`; verify git diff via `check-scope-alignment.ts`.
-- **WF-025 (Atomic Close-Out & Tokens)** `[SCRIPT]`: Close `/only-one-apply` via `close-out.ts` (scope check, `evidence.md` with `exact`/`~est` tokens, conditional `improvements.md`, EOL-safe `status: done`).
+- **WF-025 (Atomic Close-Out & Tokens)** `[SCRIPT]`: Close `/only-one-apply` via `close-out.ts` (baseline delta scope check, `exact`/`~est` tokens, `evidence.md`, conditional `improvements.md`, returns `planPatch` for 1-shot IDE `edit_file`; `--write-plan` opt-in for CI).
```

### 5. `[MODIFY]` `assets/agents/skills/only-one-idea/SKILL.md`

- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: `3 (Track Doc)`
- **Depends On**: None.
- **Context**: Khối code block bàn giao cuối `/only-one-idea` chứa thêm 2 dòng chữ tiếng Anh khiến người dùng khó bấm nút copy nhanh lệnh `/only-one-plan`.
- **Target Symbols / AST Seams**: `### Step 3 — Author, Save concept.md & Hard Stop (Terminal Gate)`.
- **Invariants**: Giữ nguyên Hard Stop gate và đạt chuẩn `lintSkill` (ASD-STE100).

> **Action**: Thu gọn khối code block bàn giao chỉ còn duy nhất dòng lệnh `/only-one-plan only-one/tasks/<slug>`.

```diff
@@ -139,10 +139,8 @@
 2. **Handoff & Hard Stop (🛑 Mandatory Terminal Gate)**:
    - Print completion message pointing to the newly created `concept.md`.
-   - Recommend the next step to the user:
+   - Emit a single-line copyable handoff code block containing ONLY the next command:
      ```text
-     Concept specification completed at: only-one/tasks/<slug>/concept.md
-     To research codebase and draft an implementation plan, run:
      /only-one-plan only-one/tasks/<slug>
      ```
    - 🛑 **STOP IMMEDIATELY**: Do NOT modify source code, tests, or configs. Do NOT run `/only-one-plan`. Stop here.
```
