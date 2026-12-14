---
status: done
slug: apply-closeout-gate-and-token-metrics
created_at: 2026-12-14T03:23:55.889Z
started_at: 2026-12-14
completed_at: 2026-12-14
pr_url: ~
branch: ~
---

# Plan: Apply Close-Out Gate, Hybrid Token Metrics & Universal IDE Conflict Shield

## Section 1. Directory Structure Changes

```text
assets/agents/
├── hooks/
│   ├── lib/
│   │   └── [MODIFY] hook-core.mjs                         # Bổ sung metrics phiên, chuẩn hóa usage/subagent và helper đọc metrics
│   └── [MODIFY] post-stop-dispatcher.mjs                  # Tích lũy metrics/retry và đổi prettier --write sang --check (read-only)
└── skills/only-one-apply/
    ├── [MODIFY] SKILL.md                                  # Nối close-out.ts, bỏ ép đổi LF, Batch Write plan.md, sửa Guardrail evidence.md
    └── scripts/
        ├── [MODIFY] aggregate-evidence.ts                 # Thêm resolveTaskDir (hỗ trợ YYYYMMDDHHmm-<slug>) và bảng TokenUsageSummary
        ├── [MODIFY] record-improvement.ts                 # Dùng resolveTaskDir để ghi đúng thư mục timestamp
        └── [NEW]    close-out.ts                          # Atomic Close-Out Gate + Hybrid Token Collector + cập nhật plan.md giữ nguyên EOL
test/
├── hooks/
│   └── [MODIFY] post-stop-dispatcher.test.ts              # Kiểm thử tích lũy metrics/retry và bất biến không ghi đè file ở Stop hook
└── skills/
    ├── [MODIFY] aggregateEvidence.test.ts                 # Kiểm thử resolveTaskDir và render TokenUsageSummary (exact / estimated)
    └── [NEW]    applyCloseOutGate.test.ts                 # Kiểm thử Hybrid Token Collector, EOL-safe plan update và Fail-Closed Close-Out Gate
```

### Patterns to Mirror (Chuẩn tham chiếu từ Codebase)
| Hạng mục | Nguồn mẫu (`path:line`) | Quy ước cần bám theo |
| :--- | :--- | :--- |
| Script CLI entrypoint | `assets/agents/skills/only-one-apply/scripts/check-scope-alignment.ts:39-53` | Kiểm tra `process.argv[1]` khớp `import.meta.filename`, in JSON ra stdout và `process.exit(1)` khi fail gate |
| Hook state persistence | `assets/agents/hooks/lib/hook-core.mjs:102-130` | Lưu state không chặn tại `tmpdir()/only-one-hooks/<sha256-16>.json`, fail-open khi lỗi I/O |
| Skill STE-100 & Report test | `test/skills/applyReportTemplate.test.ts:14-36` | Giữ nguyên các `<summary>` tiếng Việt, đường dẫn script và vượt qua `lintSkill(content).valid === true` |
| Timestamp folder tests | `test/skills/task-timestamp-timeline.test.ts:21-58` | Dùng `mkdtempSync` + `afterEach(rmSync)` độc lập, hỗ trợ cả thư mục `YYYYMMDDHHmm-<slug>` lẫn legacy |

---

## Section 2. Story Board (User Journey & Feature Scenarios)

### Story 1: Atomic Close-Out Gate & Conditional Improvements [NEW]
- **User Story**: As a developer running `/only-one-apply`, I want a fail-closed close-out gate so that `evidence.md` is never missing and `improvements.md` is created only when errors or friction occur.
- **Before**: Agent tự chạy rời rạc từng bước, dễ quên `evidence.md`, ghi sai thư mục không có tiền tố `YYYYMMDDHHmm-`, hoặc bỏ sót `improvements.md` sau khi in Walkthrough.
- **After**: Một lệnh `close-out.ts` duy nhất phân giải đúng thư mục timestamp, kiểm tra scope alignment, sinh `evidence.md`, chỉ tạo `improvements.md` khi có retry/ma sát, rồi mới ghi `status: done` vào `plan.md`.
- **Key Scenarios**:
  - *Scenario 1 (Happy Path — Clean Run)*: Scope sạch, 0 retry, 0 ma sát → sinh `evidence.md`, KHÔNG tạo `improvements.md`, cập nhật `plan.md` sang `status: done`.
  - *Scenario 2 (Boundary — Friction / Retries)*: Có `retries > 0` hoặc `--friction` → sinh đủ cả `evidence.md` và `improvements.md` trong đúng thư mục `YYYYMMDDHHmm-<slug>`.
  - *Scenario 3 (Failure — Scope Drift)*: Phát hiện `unexpectedFiles` hoặc `missingFiles` → chặn đóng task (exit code 1), giữ nguyên `plan.md` không đổi sang `status: done`.

```mermaid
flowchart LR
    A["Kết thúc Waves và Tests"] -->|"Chạy close-out.ts"| B["Resolve thư mục timestamp"]
    B --> C{"Scope Alignment sạch?"}
    C -->|"Sai lệch"| D["Exit 1 - Chặn status: done"]
    C -->|"Sạch"| E["Sinh evidence.md + Token"]
    E --> F{"retries > 0 hoặc có ma sát?"}
    F -->|"Có"| G["Tạo improvements.md"]
    F -->|"Không"| H["Bỏ qua improvements.md"]
    G --> I["Ghi 1 lượt plan.md (status: done)"]
    H --> I
```

### Story 2: Hybrid Token Usage Metrics (`exact` / `~est`) [NEW]
- **User Story**: As a developer reviewing task results, I want to see token consumption (Main vs Subagents) in `evidence.md` and chat walkthrough with clear accuracy labels.
- **Before**: `evidence.md` và báo cáo chat chỉ có kết quả test, không có dữ liệu token đã tiêu thụ.
- **After**: `collectHybridTokenUsage` ưu tiên đọc trường số `usage` từ transcript/session log (`exact`), tự động fallback sang metrics tích lũy từ Hook (`~est`), và hiển thị minh bạch trong `evidence.md` lẫn Walkthrough.
- **Key Scenarios**:
  - *Scenario 1 (Happy Path — Exact)*: Transcript/metadata có trường `input_tokens` / `output_tokens` → báo cáo `source: 'exact'` mà không trích xuất nội dung văn bản.
  - *Scenario 2 (Boundary — Fallback Estimated)*: Không có log `exact` → đọc metrics từ Hook session state và quy đổi ra `~est`, tách riêng Main và Subagents.
  - *Scenario 3 (Failure — Corrupted Log)*: File log hỏng hoặc không tồn tại → fail-open về mức ước lượng tối thiểu, không làm sập bước đóng task.

```mermaid
flowchart LR
    A["collectHybridTokenUsage"] --> B{"Có exact usage JSONL / hook?"}
    B -->|"Có"| C["Trả về TokenUsageSummary (exact)"]
    B -->|"Không"| D{"Có Hook session metrics?"}
    D -->|"Có"| E["Quy đổi bytes + toolCalls (~est)"]
    D -->|"Không"| F["Fallback tối thiểu (~est, fail-open)"]
```

### Story 3: Universal IDE File Conflict Shield [MODIFY]
- **User Story**: As a Windows/Antigravity user, I want `/only-one-apply` and background hooks to stop triggering IDE file conflicts on `plan.md` and source files.
- **Before**: Hook `stop:batch-format-typecheck` chạy `prettier --write` ghi đè file ngầm sau lưng IDE; `/only-one-apply` sửa `plan.md` liên tục sau từng task và ép đổi CRLF → LF trên Windows.
- **After**: Hook Stop chỉ chạy `prettier --check` (read-only cảnh báo); `close-out.ts` giữ nguyên line endings gốc (CRLF/LF) và ghi `plan.md` 1 lượt nguyên tử; `SKILL.md` bỏ ép đổi LF và khóa cứng Single-Writer.
- **Key Scenarios**:
  - *Scenario 1 (Happy Path — Read-Only Stop Hook)*: Tệp `.ts` chưa đúng Prettier → Stop hook chỉ cảnh báo, nội dung file trên đĩa không bị sửa ngầm.
  - *Scenario 2 (Boundary — CRLF Preservation)*: `plan.md` dùng CRLF trên Windows → sau khi `updatePlanDocumentAtomically` chạy, 100% dòng vẫn giữ CRLF.
  - *Scenario 3 (Failure — Concurrent Subagent)*: Quy chuẩn `SKILL.md` khóa quyền ghi `plan.md`/`debug.md` và tách tệp độc quyền theo Wave.

```mermaid
flowchart LR
    A["Agent sửa file qua IDE tool"] --> B["Stop Hook chạy prettier --check (Read-Only)"]
    B --> C["Không sửa ngầm file trên đĩa"]
    A --> D["close-out.ts cập nhật plan.md 1 lượt giữ nguyên EOL"]
    C --> E["0 IDE File Conflict trên Antigravity"]
    D --> E
```

---

## Section 3. Test Cases & Verification Matrix

### 3.1. Test Case Specification Matrix (Ma trận Test Case Chi tiết - Tầng Code BDD)
| Test ID | Module Mục tiêu | Loại Kịch bản | Điều kiện Đầu vào / Thao tác | Kết quả Mong đợi |
| :--- | :--- | :--- | :--- | :--- |
| **TC-HOOK-01** | `post-stop-dispatcher.mjs` | Happy Path | Gọi `handlePostToolUse` cho Main tool và `invoke_subagent`, gọi `handlePostToolUseFailure` 1 lần | `state.metrics` tăng chính xác `toolCalls`, `inputBytes`, `subagentCalls`, `retrySignals` |
| **TC-HOOK-02** | `post-stop-dispatcher.mjs` | Boundary | Tạo tệp `.ts` sai format (thiếu khoảng trắng/dấu phẩy), chạy `evaluateStopBatch` | Nội dung file trên đĩa giữ nguyên byte-for-byte (không bị `prettier --write` ghi đè ngầm) |
| **TC-EV-01** | `aggregate-evidence.ts` | Happy Path | Tạo thư mục `only-one/tasks/202612141023-demo`, gọi `resolveTaskDir('demo')` và `resolveTaskDir('202612141023-demo')` | Trả về đúng đường dẫn thư mục có timestamp, không tạo thư mục trùng không có timestamp |
| **TC-EV-02** | `aggregate-evidence.ts` | Happy Path | Gọi `generateEvidenceReport` kèm `tokenUsage` (`source: 'estimated'` và `source: 'exact'`) | Markdown chứa dòng tổng token, tách `Main` / `Subagents`, gắn đúng nhãn `~est` hoặc `exact` |
| **TC-CLOSE-01** | `close-out.ts` | Happy Path | Chạy `runCloseOutGate` với scope sạch, `retries: 0`, không có `friction` | Tạo `evidence.md`, KHÔNG tạo `improvements.md`, cập nhật `plan.md` sang `status: done` và `[x]` |
| **TC-CLOSE-02** | `close-out.ts` | Boundary | Chạy `runCloseOutGate` với `retries: 2` hoặc `friction` hợp lệ trên thư mục `YYYYMMDDHHmm-<slug>` | Tạo đủ cả `evidence.md` và `improvements.md` trong đúng thư mục timestamp |
| **TC-CLOSE-03** | `close-out.ts` | Failure | Chạy `runCloseOutGate` khi `actualChangedFiles` có file ngoài plan (`unexpectedFiles`) | Trả về `ok: false`, không đổi `status: done` trong `plan.md` |
| **TC-CLOSE-04** | `close-out.ts` | Boundary | Chạy `updatePlanDocumentAtomically` trên `plan.md` có line ending CRLF (`\r\n`) | Toàn bộ file sau khi ghi vẫn giữ nguyên `\r\n`, không bị đổi sang `\n` |
| **TC-CLOSE-05** | `close-out.ts` | Happy Path / Failure | Gọi `collectHybridTokenUsage` với file JSONL chứa `usage` (kèm text bí mật), sau đó gọi với file hỏng | Trích xuất đúng `exact` tokens không rò text; khi file hỏng tự động fail-open về `estimated` |
| **TC-SKILL-01** | `only-one-apply/SKILL.md` | Happy Path | Chạy `test/skills/applyReportTemplate.test.ts` | Vượt qua toàn bộ assertion template tiếng Việt và `lintSkill(content).valid === true` |

### 3.2. Runtime Sanity & Trial Execution Steps (Các bước Chạy thử Nghiệm thu Thực tế - Tầng Runtime BDD)

#### Trial 1: [CLI] Chạy bộ Vitest mục tiêu cho Hooks, Evidence và Close-Out Gate
- **Lệnh thực thi**:
  ```bash
  npx vitest run test/hooks/post-stop-dispatcher.test.ts test/hooks/hooks-integrity.test.ts test/skills/aggregateEvidence.test.ts test/skills/applyCloseOutGate.test.ts test/skills/applyReportTemplate.test.ts
  ```
- **Kết quả mong đợi**: Exit code `0`, toàn bộ test suites PASS, không lỗi TypeScript hay vi phạm ASD-STE100.

#### Trial 2: [CLI] Chạy thử thực tế `close-out.ts` CLI với `--dry-run` trên task hiện tại
- **Lệnh thực thi**:
  ```bash
  npx tsx assets/agents/skills/only-one-apply/scripts/close-out.ts only-one/tasks/202612141023-apply-closeout-gate-and-token-metrics --test-cmd "npx vitest run" --passed 10 --total 10 --duration "1.1s" --dry-run
  ```
- **Kết quả mong đợi**: Exit code `0`, in ra JSON hợp lệ chứa `resolvedTaskDir` đúng tên `202612141023-apply-closeout-gate-and-token-metrics`, `tokenUsage` có nhãn `exact` hoặc `estimated`, và `wouldCreateImprovements: false` khi không có retry/ma sát.

#### Trial 3: [CLI] Kiểm tra Lint và Build toàn dự án
- **Lệnh thực thi**:
  ```bash
  npm run lint && npm run build
  ```
- **Kết quả mong đợi**: Exit code `0`, 0 lỗi ESLint và biên dịch TypeScript thành công.

---

## Section 4. File Changes

### Architectural Interaction Diagram

```mermaid
flowchart LR
    subgraph Hooks ["Tầng Hook (assets/agents/hooks)"]
        Core["hook-core.mjs (Session State + Metrics)"]
        PostStop["post-stop-dispatcher.mjs (Track + Read-Only Check)"]
        PostStop --> Core
    end

    subgraph ApplyScripts ["Tầng Close-Out Scripts (only-one-apply/scripts)"]
        Ev["aggregate-evidence.ts (resolveTaskDir + Token Render)"]
        Imp["record-improvement.ts (Conditional Improvements)"]
        Scope["check-scope-alignment.ts (Scope Gate)"]
        Close["close-out.ts (Atomic Close-Out Gate CLI)"]
        Close --> Core
        Close --> Ev
        Close --> Imp
        Close --> Scope
        Imp --> Ev
    end

    subgraph SkillDoc ["Tầng Quy chuẩn"]
        Skill["only-one-apply/SKILL.md"]
        Skill --> Close
    end
```

---

### 1. `[MODIFY]` `test/hooks/post-stop-dispatcher.test.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `1 (Track QA)`
- **Depends On**: None.
- **Context**: File test hiện kiểm tra `readFiles`, `editedFiles`, `mcpFailures` và `console.log`, chưa kiểm thử metrics token và chế độ read-only của Stop hook.
- **Target Symbols / AST Seams**: `describe('PostToolUse, Failure & Batch Stop Dispatcher (4 Hooks)')`.
- **Invariants**: Giữ nguyên toàn bộ test cũ; assert falsifiable kiểm tra số lượng metrics và bất biến nội dung file không bị ghi đè.

> **Action**: Bổ sung test case kiểm tra tích lũy `metrics` và xác nhận `evaluateStopBatch` không ghi đè tệp trên đĩa.

**Test checklist**
- [ ] Tái sử dụng `mkdtempSync` và `beforeEach`/`afterEach` sẵn có.
- [ ] Không trùng lặp setup; chỉ test hành vi mới thay đổi.
- [ ] Dùng Vitest hiện có trong repo.
- **Decision**: Mở rộng suite test hook hiện có thay vì tách file mới.
- **Rejected alternative**: Tạo file test riêng cho metrics làm phân mảnh test của `post-stop-dispatcher.mjs`.

```diff
@@ -47,4 +47,30 @@
         expect(res.warnings.some((w: string) => w.includes('service.test.ts'))).toBe(false);
         expect(res.nextState.editedFiles).toEqual([]);
     });
+
+    it('tích lũy metrics toolCalls, bytes, subagentCalls và retrySignals trong phiên', () => {
+        let state: Record<string, any> = { readFiles: [], editedFiles: [], mcpFailures: {} };
+        state = handlePostToolUse(
+            normalizeHookPayload({ tool_name: 'Edit', tool_input: { file_path: 'src/a.ts', new_string: 'const x = 1;' } }),
+            state,
+        );
+        state = handlePostToolUse(
+            normalizeHookPayload({ tool_name: 'invoke_subagent', tool_input: { Prompt: 'run tests now' } }),
+            state,
+        );
+        state = handlePostToolUseFailure(normalizeHookPayload({ tool_name: 'Bash', tool_input: { command: 'npm test' } }), state);
+
+        expect(state.metrics.toolCalls).toBe(2);
+        expect(state.metrics.subagentCalls).toBe(1);
+        expect(state.metrics.inputBytes).toBeGreaterThan(0);
+        expect(state.metrics.retrySignals).toBe(1);
+    });
+
+    it('không tự ý ghi đè tệp trên đĩa khi chạy evaluateStopBatch (chế độ chỉ kiểm tra)', () => {
+        const rawContent = 'export const a=1\n';
+        const targetFile = join(tempDir, 'unformatted.ts');
+        writeFileSync(targetFile, rawContent, 'utf8');
+
+        evaluateStopBatch({ readFiles: [], editedFiles: [targetFile], mcpFailures: {} }, { cwd: tempDir, env: {} });
+        expect(readFileSync(targetFile, 'utf8')).toBe(rawContent);
+    });
 });
```

```diff
@@ -1,4 +1,4 @@
-import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
+import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
 import { tmpdir } from 'node:os';
 import { join } from 'node:path';
```

---

### 2. `[MODIFY]` `test/skills/aggregateEvidence.test.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `1 (Track QA)`
- **Depends On**: None.
- **Context**: File test chưa kiểm thử phân giải thư mục `YYYYMMDDHHmm-<slug>` và hiển thị `TokenUsageSummary` trong `evidence.md`.
- **Target Symbols / AST Seams**: `resolveTaskDir`, `generateEvidenceReport`.
- **Invariants**: Tương thích ngược hoàn toàn với thư mục legacy không có timestamp; dọn sạch thư mục tạm sau test.

> **Action**: Thêm test case kiểm tra `resolveTaskDir` với tiền tố timestamp và render `TokenUsageSummary` (`exact` / `estimated`).

**Test checklist**
- [ ] Tái sử dụng Vitest và cấu trúc suite `Aggregate Evidence Module`.
- [ ] Dùng thư mục tạm cô lập cho test `resolveTaskDir` để tránh ảnh hưởng `only-one/tasks/`.
- [ ] Chỉ kiểm thử hành vi mới thay đổi.
- **Decision**: Thêm test trực tiếp vào `aggregateEvidence.test.ts` để giữ trọn bộ contract của module.
- **Rejected alternative**: Viết test ở file khác khiến kiểm thử `aggregate-evidence.ts` bị tách đôi.

```diff
@@ -1,12 +1,14 @@
-import { existsSync, rmSync, writeFileSync } from 'node:fs';
+import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
+import { tmpdir } from 'node:os';
 import { join } from 'node:path';
 
 import { afterAll, describe, expect, it } from 'vitest';
 
 import {
     ensureEvidenceDirs,
     extractPlannedTestsFromPlan,
     generateEvidenceReport,
+    resolveTaskDir,
 } from '../../assets/agents/skills/only-one-apply/scripts/aggregate-evidence';
```

```diff
@@ -98,4 +100,45 @@
         expect(report).toContain('## 2. Concept Traceability & Acceptance Matrix');
         expect(report).toContain('Tự động kiểm tra CLI');
     });
+
+    it('should resolve timestamped YYYYMMDDHHmm-<slug> task folder from clean slug or full folder', () => {
+        const tempRoot = mkdtempSync(join(tmpdir(), 'only-one-resolve-task-'));
+        try {
+            const tsFolder = '202612141023-demo-feature';
+            mkdirSync(join(tempRoot, 'only-one/tasks', tsFolder), { recursive: true });
+
+            const fromSlug = resolveTaskDir('demo-feature', tempRoot);
+            expect(fromSlug.folderName).toBe(tsFolder);
+            expect(fromSlug.slug).toBe('demo-feature');
+
+            const fromPlanPath = resolveTaskDir(join(tempRoot, 'only-one/tasks', tsFolder, 'plan.md'), tempRoot);
+            expect(fromPlanPath.folderName).toBe(tsFolder);
+        } finally {
+            rmSync(tempRoot, { recursive: true, force: true });
+        }
+    });
+
+    it('should render Token Usage Summary with exact or ~est label in Executive Summary', () => {
+        const report = generateEvidenceReport({
+            taskSlug: testSlug,
+            title: 'Token Metrics Task',
+            testSuite: {
+                command: 'npm test',
+                status: 'PASS',
+                passed: 4,
+                failed: 0,
+                total: 4,
+                duration: '0.5s',
+            },
+            tokenUsage: {
+                source: 'estimated',
+                totalTokens: 12400,
+                mainAgentTokens: 9100,
+                subagentTokens: 3300,
+                toolCalls: 18,
+            },
+        });
+
+        expect(report).toContain('~12,400 tokens (~est)');
+        expect(report).toContain('Main: `9,100`');
+        expect(report).toContain('Subagents: `3,300`');
+    });
 });
```

---

### 3. `[NEW]` `test/skills/applyCloseOutGate.test.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `1 (Track QA)`
- **Depends On**: None.
- **Context**: Chưa có bộ test kiểm chứng Atomic Close-Out Gate, Hybrid Token Collector và bảo toàn EOL cho `plan.md`.
- **Target Symbols / AST Seams**: `collectHybridTokenUsage`, `updatePlanDocumentAtomically`, `runCloseOutGate`.
- **Invariants**: Mọi test chạy offline trên thư mục tạm `mkdtempSync`, kiểm thử đủ Happy Path, Boundary và Fail-Closed.

> **Action**: Tạo bộ test độc lập kiểm chứng toàn bộ hành vi của `close-out.ts`.

**Test checklist**
- [ ] Dùng `mkdtempSync` + `afterEach(rmSync)` chuẩn như `task-timestamp-timeline.test.ts`.
- [ ] Kiểm thử đầy đủ: clean run không sinh `improvements.md`, friction run sinh đủ 2 file, scope drift bị chặn, CRLF giữ nguyên, JSONL exact không rò text.
- [ ] Không tạo mock thừa, kiểm chứng trên file thực trên đĩa tạm.
- **Decision**: Tạo file test riêng cho module mới `close-out.ts`.
- **Rejected alternative**: Nhồi toàn bộ test vào `aggregateEvidence.test.ts` làm mờ ranh giới trách nhiệm module.

```diff
--- /dev/null
+++ b/test/skills/applyCloseOutGate.test.ts
@@ -0,0 +1,115 @@
+import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
+import { tmpdir } from 'node:os';
+import { join } from 'node:path';
+
+import { afterEach, beforeEach, describe, expect, it } from 'vitest';
+
+import {
+    collectHybridTokenUsage,
+    runCloseOutGate,
+    updatePlanDocumentAtomically,
+} from '../../assets/agents/skills/only-one-apply/scripts/close-out';
+
+describe('Apply Atomic Close-Out Gate & Hybrid Token Collector', () => {
+    let tempDir: string;
+    const tsFolder = '202612141023-sample-task';
+    let taskDir: string;
+    let planPath: string;
+
+    beforeEach(() => {
+        tempDir = mkdtempSync(join(tmpdir(), 'only-one-closeout-'));
+        taskDir = join(tempDir, 'only-one/tasks', tsFolder);
+        mkdirSync(taskDir, { recursive: true });
+        planPath = join(taskDir, 'plan.md');
+        const planContent = [
+            '---',
+            'status: in-progress',
+            'slug: sample-task',
+            'completed_at: ~',
+            '---',
+            '',
+            '# Plan: Sample Task',
+            '',
+            '## Section 3. Test Cases & Verification Matrix',
+            '| Test ID | Module Mục tiêu | Loại Kịch bản | Điều kiện | Kết quả |',
+            '| :--- | :--- | :--- | :--- | :--- |',
+            '| **TC-01** | `core` | Happy Path | Run test | Pass |',
+            '',
+            '## Section 4. File Changes',
+            '### 1. `[MODIFY]` `src/index.ts`',
+            '- **Status**: `[ ]`',
+            '',
+        ].join('\r\n');
+        writeFileSync(planPath, planContent, 'utf8');
+    });
+
+    afterEach(() => {
+        rmSync(tempDir, { recursive: true, force: true });
+    });
+
+    it('creates evidence.md, skips improvements.md on clean run, and marks plan.md done', () => {
+        const result = runCloseOutGate({
+            taskRef: 'sample-task',
+            baseDir: tempDir,
+            actualChangedFiles: ['src/index.ts'],
+            testSuite: { command: 'npm test', status: 'PASS', passed: 5, failed: 0, total: 5, duration: '0.4s' },
+        });
+
+        expect(result.ok).toBe(true);
+        expect(existsSync(join(taskDir, 'evidence.md'))).toBe(true);
+        expect(existsSync(join(taskDir, 'improvements.md'))).toBe(false);
+
+        const updatedPlan = readFileSync(planPath, 'utf8');
+        expect(updatedPlan).toContain('status: done');
+        expect(updatedPlan).toContain('- **Status**: `[x]`');
+        expect(updatedPlan).toContain('[evidence.md](file:///');
+    });
+
+    it('creates improvements.md inside timestamped folder when retries > 0 or friction provided', () => {
+        const result = runCloseOutGate({
+            taskRef: 'sample-task',
+            baseDir: tempDir,
+            actualChangedFiles: ['src/index.ts'],
+            retries: 2,
+            friction: {
+                skill: 'only-one-apply',
+                deficiency: 'Test retry occurred on wave 2',
+                cause: 'Missing mock export',
+            },
+            testSuite: { command: 'npm test', status: 'PASS', passed: 5, failed: 0, total: 5, duration: '0.4s' },
+        });
+
+        expect(result.ok).toBe(true);
+        expect(existsSync(join(taskDir, 'improvements.md'))).toBe(true);
+        expect(existsSync(join(tempDir, 'only-one/tasks/sample-task'))).toBe(false);
+    });
+
+    it('blocks status: done (fail-closed) when scope drift is detected', () => {
+        const result = runCloseOutGate({
+            taskRef: tsFolder,
+            baseDir: tempDir,
+            actualChangedFiles: ['src/index.ts', 'src/unplanned.ts'],
+            testSuite: { command: 'npm test', status: 'PASS', passed: 5, failed: 0, total: 5, duration: '0.4s' },
+        });
+
+        expect(result.ok).toBe(false);
+        expect(result.error).toContain('scope');
+        expect(readFileSync(planPath, 'utf8')).toContain('status: in-progress');
+    });
+
+    it('preserves original CRLF line endings when updating plan.md atomically', () => {
+        updatePlanDocumentAtomically(planPath, { evidenceLink: 'file:///tmp/evidence.md', completedAt: '2026-12-14' });
+        const updated = readFileSync(planPath, 'utf8');
+        expect(updated).toContain('\r\n');
+        expect(updated.replace(/\r\n/g, '')).not.toContain('\n');
+    });
+
+    it('extracts exact tokens from JSONL transcript without leaking text and falls back to estimated on error', () => {
+        const transcriptPath = join(tempDir, 'transcript.jsonl');
+        writeFileSync(
+            transcriptPath,
+            [
+                JSON.stringify({ text: 'SECRET_TOKEN_XYZ', usage: { input_tokens: 1200, output_tokens: 300 } }),
+                JSON.stringify({ subagent: true, usage: { input_tokens: 500, output_tokens: 200 } }),
+            ].join('\n'),
+            'utf8',
+        );
+
+        const exact = collectHybridTokenUsage({ transcriptPath });
+        expect(exact.source).toBe('exact');
+        expect(exact.totalTokens).toBe(2200);
+        expect(exact.mainAgentTokens).toBe(1500);
+        expect(exact.subagentTokens).toBe(700);
+        expect(JSON.stringify(exact)).not.toContain('SECRET_TOKEN_XYZ');
+
+        const fallback = collectHybridTokenUsage({
+            transcriptPath: join(tempDir, 'missing.jsonl'),
+            hookMetrics: { toolCalls: 10, inputBytes: 4000, subagentCalls: 2, subagentBytes: 1200, retrySignals: 0 },
+        });
+        expect(fallback.source).toBe('estimated');
+        expect(fallback.totalTokens).toBeGreaterThan(0);
+        expect(fallback.subagentTokens).toBeGreaterThan(0);
+    });
+});
```

---

### 4. `[MODIFY]` `assets/agents/hooks/lib/hook-core.mjs`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Depends On**: Task 1.
- **Context**: `hook-core.mjs` hiện chỉ lưu `readFiles`, `editedFiles`, `mcpFailures`, chưa lưu bộ đếm metrics phiên hoặc đọc lại metrics từ `tmpdir`.
- **Target Symbols / AST Seams**: `normalizeHookPayload`, `loadSessionState`, `loadLatestSessionMetrics`.
- **Invariants**: Giữ nguyên chữ ký cũ của mọi export hiện có; không ném lỗi khi tệp state thiếu hoặc hỏng (fail-open).

> **Action**: Bổ sung trường `metrics` vào session state, chuẩn hóa `payloadBytes`/`isSubagent`/`usage`, và xuất helper `loadLatestSessionMetrics`.

**Ponytail checklist**
- [ ] Bắt buộc theo tiêu chí đo token Hybrid trong `concept.md`.
- [ ] Mở rộng trực tiếp `hook-core.mjs` hiện có thay vì tạo file state mới.
- [ ] Không tạo abstraction thừa; giữ fail-open hoàn toàn.
- [ ] Diff nhỏ, tương thích ngược 100% với 15 hooks hiện tại.
- **Decision**: Tận dụng cơ chế lưu state theo `sessionId` sẵn có trong `hook-core.mjs`.
- **Rejected alternative**: Ghi thêm file telemetry riêng trong repo gây bẩn `git status` và làm sai `check-scope-alignment.ts`.

```diff
@@ -1,5 +1,5 @@
 import { createHash } from 'node:crypto';
-import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
+import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
 import { tmpdir } from 'node:os';
 import { join } from 'node:path';
```

```diff
@@ -58,7 +58,19 @@
         : String(payload.cwd || process.cwd());
     const sessionId = String(payload.session_id || payload.conversationId || 'default');
 
-    return { ide, rawTool, tool, filePath, content, command, mcpServer, cwd, sessionId };
+    const isSubagent = Boolean(payload.subagent || payload.parentConversationId || lower === 'invoke_subagent');
+    const rawUsage = payload.usage && typeof payload.usage === 'object' ? payload.usage : null;
+    const usage = rawUsage
+        ? {
+              inputTokens: Number(rawUsage.input_tokens ?? rawUsage.inputTokens ?? 0) || 0,
+              outputTokens: Number(rawUsage.output_tokens ?? rawUsage.outputTokens ?? 0) || 0,
+              totalTokens: Number(rawUsage.total_tokens ?? rawUsage.totalTokens ?? 0) || 0,
+          }
+        : null;
+    let payloadBytes = 0;
+    try {
+        payloadBytes = Buffer.byteLength(JSON.stringify(args), 'utf8');
+    } catch {
+        payloadBytes = Buffer.byteLength(content + command + filePath, 'utf8');
+    }
+
+    return { ide, rawTool, tool, filePath, content, command, mcpServer, cwd, sessionId, isSubagent, usage, payloadBytes };
 }
```

```diff
@@ -106,18 +118,52 @@
     return join(dir, `${hash}.json`);
 }
 
+const DEFAULT_METRICS = () => ({
+    toolCalls: 0,
+    inputBytes: 0,
+    subagentCalls: 0,
+    subagentBytes: 0,
+    retrySignals: 0,
+    exactMainTokens: 0,
+    exactSubagentTokens: 0,
+});
+
 export function loadSessionState(sessionId) {
     const file = sessionStatePath(sessionId);
-    if (!existsSync(file)) return { readFiles: [], editedFiles: [], mcpFailures: {} };
+    if (!existsSync(file)) return { readFiles: [], editedFiles: [], mcpFailures: {}, metrics: DEFAULT_METRICS() };
     try {
         const parsed = JSON.parse(readFileSync(file, 'utf8'));
         return {
             readFiles: Array.isArray(parsed.readFiles) ? parsed.readFiles : [],
             editedFiles: Array.isArray(parsed.editedFiles) ? parsed.editedFiles : [],
             mcpFailures: parsed.mcpFailures && typeof parsed.mcpFailures === 'object' ? parsed.mcpFailures : {},
+            metrics: parsed.metrics && typeof parsed.metrics === 'object' ? { ...DEFAULT_METRICS(), ...parsed.metrics } : DEFAULT_METRICS(),
         };
     } catch {
-        return { readFiles: [], editedFiles: [], mcpFailures: {} };
+        return { readFiles: [], editedFiles: [], mcpFailures: {}, metrics: DEFAULT_METRICS() };
     }
 }
 
+export function loadLatestSessionMetrics(sessionId) {
+    if (sessionId) {
+        return loadSessionState(sessionId).metrics;
+    }
+    try {
+        const dir = join(tmpdir(), 'only-one-hooks');
+        if (!existsSync(dir)) return null;
+        const files = readdirSync(dir)
+            .filter((f) => f.endsWith('.json'))
+            .map((f) => ({ path: join(dir, f), mtimeMs: statSync(join(dir, f)).mtimeMs }))
+            .sort((a, b) => b.mtimeMs - a.mtimeMs);
+        if (files.length === 0) return null;
+        const parsed = JSON.parse(readFileSync(files[0].path, 'utf8'));
+        return parsed.metrics && typeof parsed.metrics === 'object' ? { ...DEFAULT_METRICS(), ...parsed.metrics } : null;
+    } catch {
+        return null;
+    }
+}
+
 export function saveSessionState(sessionId, state) {
```

---

### 5. `[MODIFY]` `assets/agents/skills/only-one-apply/scripts/aggregate-evidence.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Depends On**: Task 2.
- **Context**: `aggregate-evidence.ts` nối thẳng `only-one/tasks/<taskSlug>` nên lệch với thư mục `YYYYMMDDHHmm-<slug>` và chưa render thống kê token.
- **Target Symbols / AST Seams**: `TokenUsageSummary`, `resolveTaskDir`, `ensureEvidenceDirs`, `generateEvidenceReport`, `saveEvidenceDoc`.
- **Invariants**: Giữ tương thích ngược cho `ensureEvidenceDirs` và `generateEvidenceReport` khi `tokenUsage` không được truyền.

> **Action**: Thêm helper `resolveTaskDir`, kiểu `TokenUsageSummary` và render thống kê token vào `Executive Summary` của `evidence.md`.

**Ponytail checklist**
- [ ] Bắt buộc theo tiêu chí phân giải timestamp và hiển thị token trong `concept.md`.
- [ ] Đặt `resolveTaskDir` tại `aggregate-evidence.ts` để `record-improvement.ts` và `close-out.ts` cùng tái sử dụng.
- [ ] Không tạo module tiện ích lắt nhắt không cần thiết.
- [ ] Bảo toàn 100% test cũ trong `aggregateEvidence.test.ts`.
- **Decision**: Gom `resolveTaskDir` và `TokenUsageSummary` trực tiếp vào `aggregate-evidence.ts`.
- **Rejected alternative**: Tách thêm file `task-path-resolver.ts` riêng chỉ cho 1 hàm 25 dòng.

```diff
@@ -1,5 +1,5 @@
-import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
-import { join, resolve } from 'node:path';
+import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
+import { basename, dirname, join, resolve } from 'node:path';
 
 export interface PlannedTestCase {
     id: string;
@@ -29,6 +29,15 @@
     status: 'PASS' | 'FAIL';
 }
 
+export interface TokenUsageSummary {
+    source: 'exact' | 'estimated';
+    totalTokens: number;
+    mainAgentTokens: number;
+    subagentTokens: number;
+    toolCalls?: number;
+    note?: string;
+}
+
 export interface EvidenceReportData {
     taskSlug: string;
     title: string;
@@ -44,6 +53,45 @@
     plannedTestCases?: PlannedTestCase[];
     runtimeSanityChecks?: RuntimeSanityCheck[];
     imageArtifacts?: ImageArtifact[];
+    tokenUsage?: TokenUsageSummary;
+}
+
+export interface ResolvedTaskDir {
+    taskDir: string;
+    folderName: string;
+    slug: string;
+}
+
+const TIMESTAMP_PREFIX_RE = /^\d{12}-/;
+
+export function resolveTaskDir(taskRef: string, baseDir = process.cwd()): ResolvedTaskDir {
+    const cleaned = taskRef.trim().replace(/[\\/]+$/, '');
+    const candidatePath = resolve(baseDir, cleaned);
+    if (existsSync(candidatePath)) {
+        const isFile = statSync(candidatePath).isFile();
+        const taskDir = isFile ? dirname(candidatePath) : candidatePath;
+        const folderName = basename(taskDir);
+        return { taskDir, folderName, slug: folderName.replace(TIMESTAMP_PREFIX_RE, '') };
+    }
+
+    const tasksRoot = join(baseDir, 'only-one/tasks');
+    const directDir = join(tasksRoot, cleaned);
+    if (existsSync(directDir) && statSync(directDir).isDirectory()) {
+        return { taskDir: directDir, folderName: cleaned, slug: cleaned.replace(TIMESTAMP_PREFIX_RE, '') };
+    }
+
+    if (existsSync(tasksRoot)) {
+        const cleanSlug = cleaned.replace(TIMESTAMP_PREFIX_RE, '');
+        const matches = readdirSync(tasksRoot)
+            .filter((entry) => {
+                const full = join(tasksRoot, entry);
+                return statSync(full).isDirectory() && (entry === cleanSlug || entry.endsWith(`-${cleanSlug}`));
+            })
+            .sort();
+        if (matches.length > 0) {
+            const matched = matches[matches.length - 1];
+            return { taskDir: join(tasksRoot, matched), folderName: matched, slug: matched.replace(TIMESTAMP_PREFIX_RE, '') };
+        }
+    }
+
+    const fallbackSlug = basename(cleaned).replace(TIMESTAMP_PREFIX_RE, '');
+    return { taskDir: directDir, folderName: basename(cleaned), slug: fallbackSlug };
 }
```

```diff
@@ -66,7 +114,7 @@
 }
 
 export function ensureEvidenceDirs(taskSlug: string, hasImages = false, baseDir = process.cwd()) {
-    const taskDir = join(baseDir, 'only-one/tasks', taskSlug);
+    const { taskDir } = resolveTaskDir(taskSlug, baseDir);
     const evidenceDir = join(taskDir, 'evidence');
 
     if (hasImages) {
@@ -120,6 +168,14 @@
 `
         : '';
 
+    const tokenLine = data.tokenUsage
+        ? (() => {
+              const tu = data.tokenUsage;
+              const prefix = tu.source === 'estimated' ? '~' : '';
+              const tag = tu.source === 'exact' ? 'exact' : '~est';
+              const callsPart = typeof tu.toolCalls === 'number' ? `, ${tu.toolCalls} tool calls` : '';
+              return `\n- **Token Usage**: \`${prefix}${tu.totalTokens.toLocaleString('en-US')} tokens (${tag})\` — Main: \`${tu.mainAgentTokens.toLocaleString('en-US')}\`, Subagents: \`${tu.subagentTokens.toLocaleString('en-US')}\`${callsPart}`;
+          })()
+        : '';
+
     return `---
 task_slug: ${data.taskSlug}
 status: verified
@@ -131,7 +187,7 @@
 ## 1. Executive Summary
 - **Overall Status**: ${data.testSuite.status === 'PASS' ? '✅ ALL VERIFIED' : '❌ VERIFICATION FAILED'}
 - **Test Suite**: \`${data.testSuite.command}\` (${data.testSuite.passed}/${data.testSuite.total} passed in ${data.testSuite.duration})
-- **Verified At**: ${now}
+- **Verified At**: ${now}${tokenLine}
 ${conceptSection}
```

```diff
@@ -153,7 +209,8 @@
 export function saveEvidenceDoc(data: EvidenceReportData, baseDir = process.cwd()): string {
     const hasImages = (data.imageArtifacts && data.imageArtifacts.length > 0) || false;
     ensureEvidenceDirs(data.taskSlug, hasImages, baseDir);
-    const docPath = join(baseDir, 'only-one/tasks', data.taskSlug, 'evidence.md');
+    const { taskDir } = resolveTaskDir(data.taskSlug, baseDir);
+    mkdirSync(taskDir, { recursive: true });
+    const docPath = join(taskDir, 'evidence.md');
     writeFileSync(docPath, generateEvidenceReport(data), 'utf8');
     const normalizedPath = resolve(docPath).replace(/\\/g, '/');
     return `file:///${normalizedPath.replace(/^\//, '')}`;
```

---

### 6. `[MODIFY]` `assets/agents/hooks/post-stop-dispatcher.mjs`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `3 (Track Dev)`
- **Depends On**: Task 1, Task 4.
- **Context**: Hook Stop hiện chạy `prettier --write` ghi đè ngầm trên đĩa gây IDE conflict và chưa tích lũy metrics/retry.
- **Target Symbols / AST Seams**: `handlePostToolUse`, `handlePostToolUseFailure`, `evaluateStopBatch`.
- **Invariants**: Giữ nguyên 15 hook ID trong `hooks.metadata.json`; tuyệt đối không ghi đè tệp mã nguồn trong Stop hook.

> **Action**: Tích lũy `metrics` trong `handlePostToolUse`/`handlePostToolUseFailure` và đổi `prettier --write` thành `prettier --check` chỉ cảnh báo.

**Ponytail checklist**
- [ ] Bắt buộc để triệt tiêu IDE file conflict và cấp dữ liệu ước lượng token `~est`.
- [ ] Tái sử dụng đúng 2 hook sẵn có (`post:session-state-tracker`, `stop:batch-format-typecheck`).
- [ ] Không thêm hook ID mới, giữ nguyên `hooks-integrity.test.ts` (15 hooks).
- [ ] Diff tối thiểu, fail-open hoàn toàn.
- **Decision**: Sửa trực tiếp `evaluateStopBatch` sang `prettier --check` thay vì tắt luôn hook.
- **Rejected alternative**: Xóa hook `stop:batch-format-typecheck` sẽ mất luôn kiểm tra `tsc --noEmit` và vi phạm test 15 hooks.

```diff
@@ -20,10 +20,17 @@
 export function handlePostToolUse(event, state, env = process.env) {
     if (!isHookEnabled('post:session-state-tracker', 'standard', env)) return state;
+    const prevMetrics = state.metrics || {
+        toolCalls: 0,
+        inputBytes: 0,
+        subagentCalls: 0,
+        subagentBytes: 0,
+        retrySignals: 0,
+        exactMainTokens: 0,
+        exactSubagentTokens: 0,
+    };
     const next = {
         readFiles: [...(state.readFiles || [])],
         editedFiles: [...(state.editedFiles || [])],
         mcpFailures: { ...(state.mcpFailures || {}) },
+        metrics: { ...prevMetrics },
     };
 
+    const bytes = Number(event.payloadBytes || 0);
+    next.metrics.toolCalls += 1;
+    next.metrics.inputBytes += bytes;
+    if (event.isSubagent) {
+        next.metrics.subagentCalls += 1;
+        next.metrics.subagentBytes += bytes;
+    }
+    if (event.usage) {
+        const total = event.usage.totalTokens || event.usage.inputTokens + event.usage.outputTokens;
+        if (event.isSubagent) next.metrics.exactSubagentTokens += total;
+        else next.metrics.exactMainTokens += total;
+    }
+
     if ((event.tool === 'Read' || event.tool === 'Search') && event.filePath) {
```

```diff
@@ -43,14 +50,24 @@
 export function handlePostToolUseFailure(event, state, env = process.env) {
     if (!isHookEnabled('post:mcp-failure-tracker', 'standard', env)) return state;
+    const prevMetrics = state.metrics || {
+        toolCalls: 0,
+        inputBytes: 0,
+        subagentCalls: 0,
+        subagentBytes: 0,
+        retrySignals: 0,
+        exactMainTokens: 0,
+        exactSubagentTokens: 0,
+    };
     const next = {
         readFiles: [...(state.readFiles || [])],
         editedFiles: [...(state.editedFiles || [])],
         mcpFailures: { ...(state.mcpFailures || {}) },
+        metrics: { ...prevMetrics, retrySignals: Number(prevMetrics.retrySignals || 0) + 1 },
     };
     if (event.tool === 'MCP' && event.mcpServer) {
         next.mcpFailures[event.mcpServer] = Number(next.mcpFailures[event.mcpServer] || 0) + 1;
     }
     return next;
 }
```

```diff
@@ -64,9 +81,12 @@
     if (!options.skipExternalTools && jsTsFiles.length > 0 && isHookEnabled('stop:batch-format-typecheck', 'standard', env)) {
         const isWin = process.platform === 'win32';
-        spawnSync(isWin ? 'npx.cmd' : 'npx', ['--no-install', 'prettier', '--write', ...jsTsFiles], {
-            cwd, timeout: 15000, stdio: 'ignore', shell: isWin,
+        const fmt = spawnSync(isWin ? 'npx.cmd' : 'npx', ['--no-install', 'prettier', '--check', ...jsTsFiles], {
+            cwd, timeout: 15000, encoding: 'utf8', shell: isWin,
         });
+        if (fmt.status && fmt.status !== 0) {
+            warnings.push('⚠️ [stop:batch-format-typecheck] Phát hiện tệp chưa đúng chuẩn Prettier (chạy `npm run format` để định dạng).');
+        }
         if (existsSync(resolve(cwd, 'tsconfig.json'))) {
```

---

### 7. `[MODIFY]` `assets/agents/skills/only-one-apply/scripts/record-improvement.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `3 (Track Dev)`
- **Depends On**: Task 5.
- **Context**: `record-improvement.ts` đang nối thẳng `only-one/tasks/${options.slug}`, gây lệch với thư mục mang tiền tố `YYYYMMDDHHmm-`.
- **Target Symbols / AST Seams**: `recordTaskImprovement`.
- **Invariants**: Giữ nguyên giao diện CLI và cấu trúc frontmatter của `improvements.md`.

> **Action**: Dùng `resolveTaskDir` từ `aggregate-evidence.js` để ghi `improvements.md` vào đúng thư mục task có timestamp.

**Ponytail checklist**
- [ ] Bắt buộc để chống tạo trùng thư mục task không có timestamp.
- [ ] Tái sử dụng `resolveTaskDir` thay vì tự lặp lại logic quét `only-one/tasks/`.
- [ ] Không thay đổi chữ ký CLI hiện tại.
- [ ] Diff tối giản 4 dòng.
- **Decision**: Nhập `resolveTaskDir` trực tiếp từ `./aggregate-evidence.js`.
- **Rejected alternative**: Tự nối chuỗi timestamp riêng trong `record-improvement.ts` gây lệch chuẩn.

```diff
@@ -1,6 +1,8 @@
 import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
 import { dirname, join, resolve } from 'node:path';
 
+import { resolveTaskDir } from './aggregate-evidence.js';
+
 export interface RecordImprovementOptions {
     slug: string;
     targetSkills: string[];
@@ -12,10 +14,10 @@
 
 export function recordTaskImprovement(options: RecordImprovementOptions): string {
     const baseDir = options.baseDir || process.cwd();
-    const targetDir = join(baseDir, 'only-one/tasks', options.slug);
+    const { taskDir: targetDir, slug: cleanSlug } = resolveTaskDir(options.slug, baseDir);
     mkdirSync(targetDir, { recursive: true });
     const filePath = join(targetDir, 'improvements.md');
 
@@ -22,7 +24,7 @@
         if (existsSync(templatePath)) {
             content = readFileSync(templatePath, 'utf8')
-                .replace(/\{\{slug\}\}/g, options.slug)
+                .replace(/\{\{slug\}\}/g, cleanSlug)
                 .replace(/\{\{created_at\}\}/g, new Date().toISOString())
```

---

### 8. `[NEW]` `assets/agents/skills/only-one-apply/scripts/close-out.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `4 (Track Dev)`
- **Depends On**: Task 3, Task 4, Task 5, Task 7.
- **Context**: Chưa có cổng chốt tập trung (Fail-Closed) để gộp kiểm tra scope, đo token Hybrid, sinh `evidence.md`, ghi có điều kiện `improvements.md`, và cập nhật `plan.md` nguyên tử giữ nguyên EOL.
- **Target Symbols / AST Seams**: `collectHybridTokenUsage`, `updatePlanDocumentAtomically`, `runCloseOutGate`.
- **Invariants**: Fail-Closed khi scope drift hoặc thiếu `evidence.md`; không tạo `improvements.md` khi sạch; bảo toàn tuyệt đối EOL gốc của `plan.md`; không trích xuất nội dung văn bản nhạy cảm từ transcript.

> **Action**: Tạo script `close-out.ts` thực thi Atomic Close-Out Gate và Hybrid Token Collector với CLI đầy đủ.

**Ponytail checklist**
- [ ] Đáp ứng đầy đủ 3 trụ cột trong `concept.md` (Close-Out Gate, Hybrid Token, EOL-Safe Plan Update).
- [ ] Tái sử dụng `checkScopeAlignment`, `resolveTaskDir`, `extractPlannedTestsFromPlan`, `saveEvidenceDoc`, `recordTaskImprovement` và `loadLatestSessionMetrics`.
- [ ] Không viết lại parser plan hay logic scope alignment.
- [ ] Có `--dry-run` an toàn cho chạy thử nghiệm thu.
- **Decision**: Một entrypoint `close-out.ts` duy nhất điều phối các helper sẵn có.
- **Rejected alternative**: Bắt Agent tự gọi 4 lệnh riêng lẻ và tự sửa tay `plan.md` rất dễ quên hoặc gây IDE conflict.

```diff
--- /dev/null
+++ b/assets/agents/skills/only-one-apply/scripts/close-out.ts
@@ -0,0 +1,275 @@
+import { execFileSync } from 'node:child_process';
+import { existsSync, readFileSync, writeFileSync } from 'node:fs';
+import { join, resolve } from 'node:path';
+
+import { loadLatestSessionMetrics } from '../../../hooks/lib/hook-core.mjs';
+import {
+    ConceptCriterion,
+    extractPlannedTestsFromPlan,
+    ImageArtifact,
+    resolveTaskDir,
+    RuntimeSanityCheck,
+    saveEvidenceDoc,
+    TokenUsageSummary,
+} from './aggregate-evidence.js';
+import { checkScopeAlignment } from './check-scope-alignment.js';
+import { recordTaskImprovement } from './record-improvement.js';
+
+export interface HookSessionMetrics {
+    toolCalls?: number;
+    inputBytes?: number;
+    subagentCalls?: number;
+    subagentBytes?: number;
+    retrySignals?: number;
+    exactMainTokens?: number;
+    exactSubagentTokens?: number;
+}
+
+export interface CollectTokenOptions {
+    transcriptPath?: string;
+    sessionId?: string;
+    hookMetrics?: HookSessionMetrics | null;
+}
+
+export interface FrictionPayload {
+    skill: string;
+    deficiency: string;
+    cause: string;
+    suggestion?: string;
+}
+
+export interface CloseOutOptions {
+    taskRef: string;
+    baseDir?: string;
+    title?: string;
+    testSuite: {
+        command: string;
+        status: 'PASS' | 'FAIL';
+        passed: number;
+        failed: number;
+        total: number;
+        duration: string;
+    };
+    conceptCriteria?: ConceptCriterion[];
+    runtimeSanityChecks?: RuntimeSanityCheck[];
+    imageArtifacts?: ImageArtifact[];
+    retries?: number;
+    friction?: FrictionPayload;
+    transcriptPath?: string;
+    sessionId?: string;
+    actualChangedFiles?: string[];
+    skipScopeCheck?: boolean;
+    dryRun?: boolean;
+}
+
+export interface CloseOutResult {
+    ok: boolean;
+    error?: string;
+    resolvedTaskDir: string;
+    folderName: string;
+    slug: string;
+    evidencePath?: string;
+    evidenceLink?: string;
+    improvementsPath: string | null;
+    wouldCreateImprovements: boolean;
+    tokenUsage: TokenUsageSummary;
+    planUpdated: boolean;
+}
+
+function extractNumericUsageFromJsonl(transcriptPath: string): TokenUsageSummary | null {
+    if (!existsSync(transcriptPath)) return null;
+    try {
+        const lines = readFileSync(transcriptPath, 'utf8').split(/\r?\n/).filter(Boolean);
+        let mainTokens = 0;
+        let subagentTokens = 0;
+        let found = false;
+
+        for (const line of lines) {
+            let record: Record<string, any>;
+            try {
+                record = JSON.parse(line);
+            } catch {
+                continue;
+            }
+            const usage = record.usage || record.tokenUsage || record.metadata?.usage;
+            if (!usage || typeof usage !== 'object') continue;
+            const input = Number(usage.input_tokens ?? usage.inputTokens ?? 0) || 0;
+            const output = Number(usage.output_tokens ?? usage.outputTokens ?? 0) || 0;
+            const cache = Number(usage.cache_read_input_tokens ?? usage.cacheReadInputTokens ?? 0) || 0;
+            const total = Number(usage.total_tokens ?? usage.totalTokens ?? 0) || input + output + cache;
+            if (total <= 0) continue;
+
+            found = true;
+            if (record.subagent || record.parentConversationId || record.role === 'subagent') {
+                subagentTokens += total;
+            } else {
+                mainTokens += total;
+            }
+        }
+
+        if (!found) return null;
+        return {
+            source: 'exact',
+            totalTokens: mainTokens + subagentTokens,
+            mainAgentTokens: mainTokens,
+            subagentTokens,
+        };
+    } catch {
+        return null;
+    }
+}
+
+export function collectHybridTokenUsage(options: CollectTokenOptions = {}): TokenUsageSummary {
+    if (options.transcriptPath) {
+        const exact = extractNumericUsageFromJsonl(options.transcriptPath);
+        if (exact) return exact;
+    }
+
+    const metrics = options.hookMetrics !== undefined ? options.hookMetrics : loadLatestSessionMetrics(options.sessionId);
+    if (metrics) {
+        const exactMain = Number(metrics.exactMainTokens || 0);
+        const exactSub = Number(metrics.exactSubagentTokens || 0);
+        if (exactMain + exactSub > 0) {
+            return {
+                source: 'exact',
+                totalTokens: exactMain + exactSub,
+                mainAgentTokens: exactMain,
+                subagentTokens: exactSub,
+                toolCalls: Number(metrics.toolCalls || 0),
+            };
+        }
+
+        const totalBytes = Number(metrics.inputBytes || 0);
+        const subBytes = Number(metrics.subagentBytes || 0);
+        const mainBytes = Math.max(0, totalBytes - subBytes);
+        const toolCalls = Number(metrics.toolCalls || 0);
+        const subCalls = Number(metrics.subagentCalls || 0);
+        const mainCalls = Math.max(0, toolCalls - subCalls);
+
+        const mainTokens = Math.ceil(mainBytes / 4) + mainCalls * 180;
+        const subagentTokens = Math.ceil(subBytes / 4) + subCalls * 180;
+        return {
+            source: 'estimated',
+            totalTokens: mainTokens + subagentTokens,
+            mainAgentTokens: mainTokens,
+            subagentTokens,
+            toolCalls,
+            note: 'Estimated from hook session bytes and tool calls (~est)',
+        };
+    }
+
+    return {
+        source: 'estimated',
+        totalTokens: 0,
+        mainAgentTokens: 0,
+        subagentTokens: 0,
+        note: 'No exact transcript usage or hook session metrics available',
+    };
+}
+
+export function updatePlanDocumentAtomically(
+    planPath: string,
+    options: { evidenceLink: string; completedAt?: string; finalStatus?: 'done' | 'fixed' },
+): void {
+    const raw = readFileSync(planPath, 'utf8');
+    const eol = raw.includes('\r\n') ? '\r\n' : '\n';
+    const normalized = raw.replace(/\r\n/g, '\n');
+    const completedAt = options.completedAt || new Date().toISOString().slice(0, 10);
+    const finalStatus = options.finalStatus || (planPath.endsWith('debug.md') ? 'fixed' : 'done');
+
+    let updated = normalized
+        .replace(/^status:\s*(planned|planning|in-progress|open)\s*$/m, `status: ${finalStatus}`)
+        .replace(/^completed_at:\s*.*$/m, `completed_at: ${completedAt}`)
+        .replace(/^(- \*\*Status\*\*:\s*`)\[[\s/]\]`$/gm, '$1[x]`');
+
+    const linkLine = `- **Verification Evidence**: [evidence.md](${options.evidenceLink})`;
+    if (!updated.includes('[evidence.md](')) {
+        if (/^## Section 3\./m.test(updated)) {
+            updated = updated.replace(/(^## Section 3\.[^\n]*\n)/m, `$1\n${linkLine}\n`);
+        } else {
+            updated = `${updated.trimEnd()}\n\n${linkLine}\n`;
+        }
+    }
+
+    const finalContent = eol === '\r\n' ? updated.replace(/\n/g, '\r\n') : updated;
+    writeFileSync(planPath, finalContent, 'utf8');
+}
+
+function getGitChangedFiles(cwd: string): string[] {
+    try {
+        const rawDiff = execFileSync('git', ['status', '--porcelain', '-uall'], { cwd, encoding: 'utf8' });
+        return rawDiff
+            .split(/\r?\n/)
+            .map((line) => line.slice(3).trim())
+            .filter(Boolean);
+    } catch {
+        return [];
+    }
+}
+
+export function runCloseOutGate(options: CloseOutOptions): CloseOutResult {
+    const baseDir = options.baseDir || process.cwd();
+    const resolved = resolveTaskDir(options.taskRef, baseDir);
+    const planPath = existsSync(join(resolved.taskDir, 'plan.md'))
+        ? join(resolved.taskDir, 'plan.md')
+        : join(resolved.taskDir, 'debug.md');
+
+    const tokenUsage = collectHybridTokenUsage({
+        transcriptPath: options.transcriptPath,
+        sessionId: options.sessionId,
+    });
+    const retries = Number(options.retries || 0);
+    const shouldCreateImprovements = Boolean(options.friction || retries > 0);
+
+    if (!existsSync(planPath)) {
+        return {
+            ok: false,
+            error: `Không tìm thấy plan.md hoặc debug.md trong ${resolved.taskDir}`,
+            resolvedTaskDir: resolved.taskDir,
+            folderName: resolved.folderName,
+            slug: resolved.slug,
+            improvementsPath: null,
+            wouldCreateImprovements: shouldCreateImprovements,
+            tokenUsage,
+            planUpdated: false,
+        };
+    }
+
+    if (!options.skipScopeCheck && !options.dryRun) {
+        const changedFiles = options.actualChangedFiles ?? getGitChangedFiles(baseDir);
+        const scope = checkScopeAlignment(readFileSync(planPath, 'utf8'), changedFiles);
+        if (!scope.aligned) {
+            return {
+                ok: false,
+                error: `Phát hiện lệch phạm vi (scope drift): unexpected=[${scope.unexpectedFiles.join(', ')}], missing=[${scope.missingFiles.join(', ')}]`,
+                resolvedTaskDir: resolved.taskDir,
+                folderName: resolved.folderName,
+                slug: resolved.slug,
+                improvementsPath: null,
+                wouldCreateImprovements: shouldCreateImprovements,
+                tokenUsage,
+                planUpdated: false,
+            };
+        }
+    }
+
+    if (options.dryRun) {
+        return {
+            ok: true,
+            resolvedTaskDir: resolved.taskDir,
+            folderName: resolved.folderName,
+            slug: resolved.slug,
+            improvementsPath: null,
+            wouldCreateImprovements: shouldCreateImprovements,
+            tokenUsage,
+            planUpdated: false,
+        };
+    }
+
+    const plannedTestCases = extractPlannedTestsFromPlan(planPath);
+    const evidenceLink = saveEvidenceDoc(
+        {
+            taskSlug: resolved.folderName,
+            title: options.title || resolved.slug,
+            testSuite: options.testSuite,
+            conceptCriteria: options.conceptCriteria,
+            plannedTestCases,
+            runtimeSanityChecks: options.runtimeSanityChecks,
+            imageArtifacts: options.imageArtifacts,
+            tokenUsage,
+        },
+        baseDir,
+    );
+
+    const evidencePath = join(resolved.taskDir, 'evidence.md');
+    if (!existsSync(evidencePath)) {
+        return {
+            ok: false,
+            error: 'Fail-Closed Gate: Không thể xác nhận evidence.md trên đĩa.',
+            resolvedTaskDir: resolved.taskDir,
+            folderName: resolved.folderName,
+            slug: resolved.slug,
+            improvementsPath: null,
+            wouldCreateImprovements: shouldCreateImprovements,
+            tokenUsage,
+            planUpdated: false,
+        };
+    }
+
+    let improvementsPath: string | null = null;
+    if (shouldCreateImprovements) {
+        const friction = options.friction || {
+            skill: 'only-one-apply',
+            deficiency: `Task required ${retries} retry iteration(s) during execution.`,
+            cause: 'Automated Red Feedback Loop detected test/runtime failure before passing.',
+        };
+        improvementsPath = recordTaskImprovement({
+            slug: resolved.folderName,
+            targetSkills: [friction.skill],
+            deficiency: friction.deficiency,
+            cause: friction.cause,
+            suggestion: friction.suggestion,
+            baseDir,
+        });
+    }
+
+    updatePlanDocumentAtomically(planPath, { evidenceLink });
+
+    return {
+        ok: true,
+        resolvedTaskDir: resolved.taskDir,
+        folderName: resolved.folderName,
+        slug: resolved.slug,
+        evidencePath,
+        evidenceLink,
+        improvementsPath,
+        wouldCreateImprovements: shouldCreateImprovements,
+        tokenUsage,
+        planUpdated: true,
+    };
+}
+
+function parseArg(args: string[], flag: string): string | undefined {
+    const idx = args.indexOf(flag);
+    return idx !== -1 && idx + 1 < args.length ? args[idx + 1] : undefined;
+}
+
+if (process.argv[1] && resolve(process.argv[1]) === resolve(import.meta.filename || '')) {
+    const args = process.argv.slice(2);
+    const taskRef = args[0];
+    if (!taskRef || taskRef.startsWith('--')) {
+        console.error('Usage: npx tsx close-out.ts <task-folder-or-plan> --test-cmd "<cmd>" --passed <n> --total <n> --duration "<d>" [--retries <n>] [--friction "skill|deficiency|cause"] [--transcript <path>] [--dry-run]');
+        process.exit(1);
+    }
+
+    const passed = Number(parseArg(args, '--passed') ?? 0);
+    const total = Number(parseArg(args, '--total') ?? passed);
+    const failed = Math.max(0, total - passed);
+    const frictionRaw = parseArg(args, '--friction');
+    let friction: FrictionPayload | undefined;
+    if (frictionRaw) {
+        const [skill, deficiency, cause, suggestion] = frictionRaw.split('|');
+        if (skill && deficiency && cause) {
+            friction = { skill: skill.trim(), deficiency: deficiency.trim(), cause: cause.trim(), suggestion: suggestion?.trim() };
+        }
+    }
+
+    const result = runCloseOutGate({
+        taskRef,
+        title: parseArg(args, '--title'),
+        testSuite: {
+            command: parseArg(args, '--test-cmd') || 'npm test',
+            status: failed === 0 ? 'PASS' : 'FAIL',
+            passed,
+            failed,
+            total,
+            duration: parseArg(args, '--duration') || '0s',
+        },
+        retries: Number(parseArg(args, '--retries') ?? 0),
+        friction,
+        transcriptPath: parseArg(args, '--transcript'),
+        sessionId: parseArg(args, '--session-id'),
+        skipScopeCheck: args.includes('--skip-scope-check'),
+        dryRun: args.includes('--dry-run'),
+    });
+
+    console.log(JSON.stringify(result, null, 2));
+    if (!result.ok) process.exit(1);
+}
```

---

### 9. `[MODIFY]` `assets/agents/skills/only-one-apply/SKILL.md`

- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: `5 (Track Doc)`
- **Depends On**: Task 8.
- **Context**: `SKILL.md` hiện ép đổi LF trên Windows, sửa `plan.md` liên tục từng task, quên `evidence.md` ở Guardrails, và chưa gọi `close-out.ts`.
- **Target Symbols / AST Seams**: `Available Scripts`, `Step 4`, `Step 4b`, `Step 5`, `Guardrails`.
- **Invariants**: Vượt qua `test/skills/applyReportTemplate.test.ts` (giữ các `<summary>` tiếng Việt và đạt `lintSkill(content).valid === true` theo ASD-STE100).

> **Action**: Nối `close-out.ts` vào Step 5, thêm dòng Token vào Walkthrough, bỏ ép đổi LF, bật Batch Write `plan.md` và sửa Guardrails.

**Ponytail checklist**
- [ ] Bắt buộc để đồng bộ quy trình vận hành với `close-out.ts` và Universal IDE Conflict Shield.
- [ ] Giữ nguyên toàn bộ câu kiểm tra trong `applyReportTemplate.test.ts`.
- [ ] Câu chỉ dẫn ngắn gọn chuẩn ASD-STE100 (≤ 20 từ).
- [ ] Diff phẫu thuật, không làm phình kích thước skill.
- **Decision**: Cập nhật đúng 5 điểm mấu chốt trong `only-one-apply/SKILL.md`.
- **Rejected alternative**: Viết lại toàn bộ `SKILL.md` dễ làm gãy các test contract hiện có.

```diff
@@ -35,7 +35,11 @@
   ```bash
   npx tsx assets/agents/skills/only-one-apply/scripts/check-scope-alignment.ts <path-to-plan.md>
   ```
 - **`scripts/aggregate-evidence.ts`**: Tổng hợp bằng chứng kiểm thử và xuất `evidence.md`.
+- **`scripts/close-out.ts`**: Cổng chốt nhiệm vụ Fail-Closed (kiểm tra scope, đo token Hybrid, sinh `evidence.md`, ghi có điều kiện `improvements.md`, cập nhật `plan.md` giữ nguyên EOL).
+  ```bash
+  npx tsx assets/agents/skills/only-one-apply/scripts/close-out.ts <task-folder> --test-cmd "<cmd>" --passed <n> --total <n> --duration "<d>" [--retries <n>]
+  ```
```

```diff
@@ -190,11 +194,11 @@
 1. **Test-First Application**:
    - Đối với các task code có test đi kèm: luôn áp dụng task block test trước, sau đó áp dụng task block code logic.
-   - Chuẩn hóa line endings sang LF trước khi sửa file trên Windows.
-   - Đánh dấu trạng thái task đang xử lý là `Status: [/]`.
+   - Giữ nguyên line endings gốc (CRLF/LF) trên mọi tệp và gom các sửa đổi cùng tệp vào một lượt ghi.
+   - Theo dõi tiến độ qua checklist chat; không sửa lặt vặt `plan.md` sau từng tệp để tránh IDE conflict.
 2. **Execute Section 3 Test Command**:
    - Chạy lệnh kiểm thử tương ứng được chỉ định trong Section 3 cho module/file đang thực thi.
-   - Nếu test **PASS (Green)**: Đánh dấu `Status: [x]` cho cả task test và task code, chuyển sang task block tiếp theo.
+   - Nếu test **PASS (Green)**: Ghi nhận hoàn tất trong bộ nhớ phiên và chuyển sang task block tiếp theo.
```

```diff
@@ -214,7 +218,7 @@
 2. **Wave Gatekeeper & Red Feedback Loop**:
    - Ở cuối mỗi Wave, QA Subagent mở terminal chạy test matrix nghiệm thu.
    - Nếu test fail: trích xuất log lỗi tinh gọn chuyển cho Coder Subagent sửa mã nguồn (tối đa 3 lần thử lại).
-3. **Single-Writer Contract**: Chỉ Orchestrator được đánh dấu `[x]` vào `plan.md` sau khi Wave Gatekeeper phê duyệt.
+3. **Single-Writer Contract**: Cấm Subagent sửa `plan.md`, `debug.md`, hoặc tệp ngoài danh sách riêng; chỉ `close-out.ts` cập nhật `plan.md` cuối phiên.
```

```diff
@@ -233,19 +237,11 @@
-2b. **Post-Apply Scope Alignment Gate**:
-   - Chạy `npx tsx assets/agents/skills/only-one-apply/scripts/check-scope-alignment.ts <path-to-plan.md>`.
-   - Nếu phát hiện `unexpectedFiles` (scope drift), báo cáo ngay cho PM trước khi xuất `evidence.md`.
-
-3. **Thu thập Bằng chứng & Xuất bản Báo cáo `evidence.md`**:
-   - Kích hoạt `aggregate-evidence.ts` để sinh báo cáo `only-one/tasks/<slug>/evidence.md`.
-   - **Quy tắc Thư mục `evidence/`**: CHỈ khởi tạo thư mục `evidence/` NẾU có tệp hình ảnh (ảnh chụp màn hình `.png`). Nếu không có ảnh, TUYỆT ĐỐI KHÔNG tạo thư mục `evidence/` trên đĩa. Toàn bộ log lệnh và payload được nhúng trực tiếp vào `evidence.md`.
-   - **Trung tâm Nghiệm thu Concept**: Báo cáo `evidence.md` tự động xuất bản Mục 2 (Concept Traceability & Acceptance Matrix) đối soát từng tiêu chí của Concept, cùng chi tiết danh sách Test Cases (Mục 3) và kết quả Chạy thử Runtime (Mục 4).
-   - Đính kèm liên kết `[evidence.md](file:///...)` vào Section 3 của `plan.md`.
-   - Update document frontmatter:
-   ```yaml
-   status: done   # review.md only when no executable OPEN/SELECTED/IN_PROGRESS/FAILED findings remain; debug.md uses fixed
-   completed_at: <YYYY-MM-DD>
-   ```
+3. **Atomic Close-Out Gate (Fail-Closed)**:
+   - BẮT BUỘC chạy `scripts/close-out.ts` trước khi in Walkthrough để kiểm tra scope, đo token Hybrid (`exact` / `~est`), sinh `evidence.md`, chỉ tạo `improvements.md` khi có retry/ma sát, và ghi một lượt `plan.md` sang `status: done`.
+   - Cấm tự đánh dấu `status: done` thủ công nếu `close-out.ts` trả về lỗi hoặc thiếu `evidence.md`.
+   - Chỉ tạo thư mục `evidence/` khi có tệp ảnh `.png`.
```

```diff
@@ -271,6 +267,7 @@
 # 🏁 Hoàn tất: `<slug>` (`status: done` / `fixed`)
 
 - **Trạng thái**: `DONE` ✅ (X files changed, Y tests passed)
+- **Token**: `~Z tokens` (`exact` hoặc `~est` — Main: `M`, Subagents: `S`)
 - **Điểm mấu chốt**: <1-2 câu tóm tắt giá trị kỹ thuật đã hoàn thành>
```

```diff
@@ -307,10 +304,10 @@
 ## Guardrails
 
-- **🛑 Strict Task Document Invariant (Zero walkthrough.md Creation)**: Each task folder must contain ONLY `concept.md`, `plan.md` (or `debug.md`), and optional `improvements.md`. Never generate a separate `walkthrough.md` file on disk. Present walkthrough results directly in the conversation response.
+- **🛑 Strict Task Document Invariant**: Each task folder contains only `concept.md`, `plan.md` (or `debug.md`), `evidence.md`, and optional `improvements.md` when friction occurs. Never create `walkthrough.md`.
 - **🛑 Strict Tech Skill & Rule Adherence**: Applied code must strictly adhere to active language/tech skills and repository rules. Agent MUST NOT write arbitrary code based on personal assumptions.
 - **Enforce Reuse-First Verification**: Always inspect target file imports and utilize project shared utilities; never duplicate existing code.
-- **Normalize Line Endings**: Convert target file line endings to LF before applying edits when running on Windows.
+- **Preserve Original Line Endings**: Keep original CRLF/LF on every file and batch edits per file to prevent IDE file conflicts.
 - **Verify Code Formatting**: Run repository format check before completing verification to prevent build and CI failures.
```
