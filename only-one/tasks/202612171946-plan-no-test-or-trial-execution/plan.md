---
status: done
slug: plan-no-test-or-trial-execution
created_at: 2026-12-17T12:52:00.000Z
started_at: 2026-12-17
completed_at: 2026-12-17
pr_url: ~
branch: ~
apply_mode: current-branch
---

# Plan: Chặn Chạy Test & Trial Trong `/only-one-plan` & Chuẩn Hóa Bàn Giao `/only-one-debug`

> **Chế độ Apply (`apply_mode`)**: `current-branch` *(Gợi ý mặc định)*
> - [x] `current-branch` — Apply trực tiếp trên nhánh hiện tại (dùng Baseline Snapshot)
> - [ ] `worktree-auto-merge` — Worktree riêng + tự động merge và dọn khi 100% test PASS
> - [ ] `worktree-no-merge` — Worktree riêng + giữ nguyên nhánh để review / mở PR
> - [ ] `new-branch` — Tạo nhánh `task/plan-no-test-or-trial-execution` ngay tại chỗ (không nhân đôi worktree)

## Section 1. Directory Structure Changes

```text
only-one-cli/
├── assets/
│   └── agents/
│       └── skills/
│           ├── index.ts                          [MODIFY] Bump semver only-one-plan & only-one-debug
│           ├── only-one-plan/
│           │   └── SKILL.md                      [MODIFY] Khóa Static-Only Planning, giữ nguyên Unified Diff
│           └── only-one-debug/
│               └── SKILL.md                      [MODIFY] Chuẩn hóa bàn giao tiếng Việt + khối copy 1 dòng
├── only-one/
│   └── rules/
│       └── workflow.md                           [MODIFY] Đồng bộ WF-001 cho ranh giới tĩnh của /only-one-plan
└── test/
    └── skills/
        └── plan-and-debug-contracts.test.ts      [NEW] Kiểm thử hợp đồng Static-Only Plan & Debug Handoff
```

### Patterns to Mirror (Chuẩn tham chiếu từ Codebase)
| Hạng mục | Nguồn mẫu (`path:line`) | Quy ước cần bám theo |
| :--- | :--- | :--- |
| Khối bàn giao 1 dòng dễ copy | `assets/agents/skills/only-one-idea/SKILL.md:139-145` | Xuất đúng 1 fenced code block chỉ chứa duy nhất lệnh tiếp theo |
| Kiểm thử hợp đồng SKILL.md | `test/skills/eslint-rule-skill.test.ts:21-45` | Dùng `fs.readFile` + `vitest` kiểm tra nội dung bắt buộc và bị cấm trong `SKILL.md` |
| Quản trị phiên bản asset | `assets/agents/skills/index.ts:317-339` | Tăng patch semver mỗi khi sửa template skill theo `CORE-004` |

## Section 2. Story Board (User Journey & Feature Scenarios)

### Story 1: Lập kế hoạch tĩnh thuần túy (Giữ Unified Diff, Cấm chạy Test/Trial) `[MODIFY]`
- **User Story**: Với vai trò PM/Developer, tôi muốn `/only-one-plan` vẫn đề xuất Unified Diff đầy đủ nhưng tuyệt đối không chạy test hay chạy thử trước, để `/only-one-apply` giữ trọn vai trò thực thi và kiểm chứng.
- **Before**: `only-one-plan/SKILL.md` còn dòng cho phép chạy fast read-only test commands, lẫn guardrail Red Feedback Loop và không ghi rõ các trial subagents chỉ dùng để đặc tả.
- **After**: `only-one-plan/SKILL.md` và `workflow.md` khóa chặt chế độ Static-Only (chỉ đọc tĩnh + chạy `validate-plan.ts`), giữ nguyên Unified Diff và tách sạch luật thực thi sang `/only-one-apply`.
- **Key Scenarios**:
  - *Scenario 1 (Happy Path)*: Agent chạy `/only-one-plan`, đọc mã nguồn, viết `plan.md` có Unified Diff, chạy `validate-plan.ts`, dừng và bàn giao lệnh 1 dòng.
    - *Serving Files*:
      - `[NEW]` `test/skills/plan-and-debug-contracts.test.ts`
      - `[MODIFY]` `assets/agents/skills/only-one-plan/SKILL.md`
      - `[MODIFY]` `only-one/rules/workflow.md`
      - `[MODIFY]` `assets/agents/skills/index.ts`
  - *Scenario 2 (Guardrail Boundary)*: Agent không chạy `vitest`, `npm test`, `npm run build`, `npm run lint`, hay lệnh Trial trong pha Plan.
    - *Serving Files*:
      - `[MODIFY]` `assets/agents/skills/only-one-plan/SKILL.md`

```mermaid
flowchart LR
    PlanStart["Chạy /only-one-plan"] -->|"Đọc mã nguồn tĩnh"| Diff["Soạn plan.md kèm Unified Diff"]
    Diff -->|"Chỉ chạy validate-plan.ts"| Gate["Dừng & Chờ duyệt (0 test/trial)"]
    Gate -->|"/only-one-apply"| Exec["Ghi code + Chạy Test & Trial"]
```

### Story 2: Chuẩn hóa bàn giao tiếng Việt & khối copy 1 dòng cho `/only-one-debug` `[MODIFY]`
- **User Story**: Với vai trò PM/Developer, tôi muốn kết thúc `/only-one-debug` hiển thị tóm tắt ngắn gọn bằng tiếng Việt và 1 khối code chỉ chứa đúng lệnh `/only-one-apply ...` để copy ngay không lan man.
- **Before**: Step 5 của `only-one-debug/SKILL.md` hướng dẫn xuất khối text 3 dòng tiếng Anh rườm rà (`Diagnosis & patch blueprint completed at: ...`).
- **After**: Step 5 và Guardrails của `only-one-debug/SKILL.md` bắt buộc báo cáo tiếng Việt ngắn gọn, không lan man, kết thúc bằng khối code 1 dòng duy nhất `/only-one-apply only-one/tasks/<slug>/debug.md`.
- **Key Scenarios**:
  - *Scenario 1 (Happy Path)*: Kết thúc `/only-one-debug`, người dùng thấy link `debug.md`, tóm tắt tiếng Việt gọn và khối copy 1 dòng.
    - *Serving Files*:
      - `[NEW]` `test/skills/plan-and-debug-contracts.test.ts`
      - `[MODIFY]` `assets/agents/skills/only-one-debug/SKILL.md`
      - `[MODIFY]` `assets/agents/skills/index.ts`

```mermaid
flowchart LR
    DebugDone["Hoàn tất debug.md"] -->|"Tóm tắt tiếng Việt ngắn gọn"| Summary["Hiển thị link debug.md & Nguyên nhân gốc"]
    Summary -->|"1 khối code duy nhất"| CopyCmd["/only-one-apply only-one/tasks/<slug>/debug.md"]
```

## Section 3. Test Cases & Verification Matrix

### 3.1. Test Case Specification Matrix
| Test ID | Concept Ref | Story / Module | Tên Test Case (`it / test`) | Điều kiện / Dữ liệu đầu vào | Kết quả kỳ vọng (Assertions) | Loại test | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :---: |
| `TC-01` | `AC-1`, `AC-2`, `AC-3` | Story 1 (`only-one-plan`) | `it('enforces static-only planning with unified diffs and forbids test/trial execution')` | Đọc `assets/agents/skills/only-one-plan/SKILL.md` | Không chứa `Run fast read-only test commands`; chứa điều khoản cấm chạy test/build/lint/trial và giữ nguyên `Unified Diff` + `validate-plan.ts` | Unit | `[x]` |
| `TC-02` | `AC-4`, `AC-5` | Story 1 (`only-one-plan`) | `it('marks trial subagents as spec-only and removes apply-only red feedback loop guardrail')` | Đọc `assets/agents/skills/only-one-plan/SKILL.md` | Các dòng `terminal-runner`/`browser-tester`/`api-tester` ghi rõ `Spec-Only`; không còn `Red Feedback Loop & Strict Circuit Breaker Invariant` | Unit | `[x]` |
| `TC-03` | `AC-6` | Story 2 (`only-one-debug`) | `it('enforces concise Vietnamese handoff with single-line copyable apply command')` | Đọc `assets/agents/skills/only-one-debug/SKILL.md` | Không chứa chuỗi tiếng Anh cũ `Diagnosis & patch blueprint completed at:`; chứa khối copy 1 dòng `/only-one-apply only-one/tasks/<slug>/debug.md` và quy tắc tiếng Việt bắt buộc | Unit | `[x]` |
| `TC-04` | `AC-1`..`AC-6` | Asset Version Gate | `test/core/assets/version-gate.test.ts` | Toàn bộ manifest trong `assets/agents/skills/index.ts` | `only-one-plan` (`0.0.18`) và `only-one-debug` (`0.0.15`) hợp lệ semver và pass version gate | Unit | `[x]` |

> **Evidence**: [evidence.md](file:///D:/Sources/PERSONAL/only-one-cli/only-one/tasks/202612171946-plan-no-test-or-trial-execution/evidence.md)

### 3.2. Runtime Sanity & Trial Execution Steps
#### Trial 1: [CLI] Kiểm tra lint chuẩn ASD-STE100 cho 2 tệp SKILL.md đã sửa
- **Lệnh chạy thử**: `npx tsx assets/agents/skills/only-one-evolve/scripts/lint-skill.ts assets/agents/skills/only-one-plan/SKILL.md && npx tsx assets/agents/skills/only-one-evolve/scripts/lint-skill.ts assets/agents/skills/only-one-debug/SKILL.md`
- **Kết quả kỳ vọng**: Exit code `0`, không phát sinh lỗi nghiêm trọng về cấu trúc skill.

#### Trial 2: [CLI] Kiểm tra đồ thị tri thức `only-one/rules/workflow.md` không vượt ngân sách
- **Lệnh chạy thử**: `npx tsx assets/agents/skills/only-one-clean/scripts/auto-archive.ts --lint`
- **Kết quả kỳ vọng**: Exit code `0`, `workflow.md <= 4 KB`, zero broken links.

### Automated Test Execution Commands
- `npx vitest run test/skills/plan-and-debug-contracts.test.ts test/core/assets/version-gate.test.ts`
- `npm run lint && npm run build`

## Section 4. File Changes

### 1. `[NEW]` `test/skills/plan-and-debug-contracts.test.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `1 (Track QA)`
- **Context**: Kiểm chứng hợp đồng Static-Only của `only-one-plan` và bàn giao tiếng Việt 1 dòng của `only-one-debug`.
- **Target Symbols / AST Seams**: `describe('Plan & Debug Skill Governance Contracts')`.
- **Invariants**: Kiểm tra trực tiếp tệp nguồn `SKILL.md` và manifest `SKILLS`, không dùng mock giả.
- **Depends On**: None.

> **Action**: Tạo bộ test hợp đồng cho `only-one-plan/SKILL.md`, `only-one-debug/SKILL.md` và phiên bản trong `skills/index.ts`.

**Test Matrix**
- [ ] Happy Path: `only-one-plan` giữ Unified Diff, khóa Static-Only, `only-one-debug` có bàn giao tiếng Việt + khối copy 1 dòng.
- [ ] Boundary / Edge Cases: Các dòng `terminal-runner`, `browser-tester`, `api-tester` trong `only-one-plan` được đánh dấu `Spec-Only`.
- [ ] Failure / Error Handling: Từ chối sự tồn tại của dòng `Run fast read-only test commands`, `Red Feedback Loop`, và chuỗi bàn giao tiếng Anh cũ của `only-one-debug`.

```diff
--- /dev/null
+++ b/test/skills/plan-and-debug-contracts.test.ts
@@ -0,0 +1,53 @@
+import fs from 'node:fs/promises';
+import path from 'node:path';
+
+import { describe, expect, it } from 'vitest';
+
+import { SKILLS } from '../../assets/agents/skills/index.js';
+
+describe('Plan & Debug Skill Governance Contracts', () => {
+    it('enforces static-only planning with unified diffs and forbids test/trial execution', async () => {
+        const planDoc = await fs.readFile(path.resolve('assets/agents/skills/only-one-plan/SKILL.md'), 'utf-8');
+
+        expect(planDoc).not.toContain('Run fast read-only test commands');
+        expect(planDoc).toContain('STRICTLY FORBIDDEN to run tests, build, lint, or runtime trials');
+        expect(planDoc).toContain('validate-plan.ts');
+        expect(planDoc).toContain('Unified Diff');
+        expect(planDoc).toContain('Static-Only Planning');
+    });
+
+    it('marks trial subagents as spec-only and removes apply-only red feedback loop guardrail', async () => {
+        const planDoc = await fs.readFile(path.resolve('assets/agents/skills/only-one-plan/SKILL.md'), 'utf-8');
+
+        expect(planDoc).toMatch(/terminal-runner.*Spec-Only/i);
+        expect(planDoc).toMatch(/browser-tester.*Spec-Only/i);
+        expect(planDoc).toMatch(/api-tester.*Spec-Only/i);
+        expect(planDoc).not.toContain('Red Feedback Loop & Strict Circuit Breaker Invariant');
+    });
+
+    it('enforces concise Vietnamese handoff with single-line copyable apply command in only-one-debug', async () => {
+        const debugDoc = await fs.readFile(path.resolve('assets/agents/skills/only-one-debug/SKILL.md'), 'utf-8');
+
+        expect(debugDoc).not.toContain('Diagnosis & patch blueprint completed at:');
+        expect(debugDoc).not.toContain('To apply the patch and run regression verification, execute:');
+        expect(debugDoc).toMatch(/```text\r?\n\/only-one-apply only-one\/tasks\/<slug>\/debug\.md\r?\n```/);
+        expect(debugDoc).toContain('Tiếng Việt');
+    });
+
+    it('bumps semver versions for only-one-plan and only-one-debug manifests', () => {
+        const planSkill = SKILLS.find((s) => s.name === 'only-one-plan');
+        const debugSkill = SKILLS.find((s) => s.name === 'only-one-debug');
+
+        expect(planSkill?.version).toBe('0.0.18');
+        expect(debugSkill?.version).toBe('0.0.15');
+    });
+});
```

### 2. `[MODIFY]` `assets/agents/skills/only-one-plan/SKILL.md`

- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: `2 (Track Dev)`
- **Context**: `only-one-plan` còn dòng cho phép chạy test nhanh và lẫn luật Red Feedback Loop của bước Apply.
- **Target Symbols / AST Seams**: `## Role`, `## 2. Skills Catalog`, `## 4. Review Gate & Next Steps`, `## Guardrails`.
- **Invariants**: Giữ nguyên yêu cầu xuất Unified Diff và cấu trúc 4-section của `plan.md`.
- **Depends On**: Task 1 (`test/skills/plan-and-debug-contracts.test.ts`).

> **Action**: Xóa quyền chạy test, cấm tuyệt đối chạy test/build/lint/trial, đánh dấu Spec-Only cho trial subagents và dọn guardrail thuộc pha Apply.

```diff
--- a/assets/agents/skills/only-one-plan/SKILL.md
+++ b/assets/agents/skills/only-one-plan/SKILL.md
@@ -34,13 +34,13 @@
 - **Core Mindset**: Deeply research current codebase state, adhere to the Ponytail minimization discipline, design precise and safe diffs.
 - **Allowed Actions**:
   - Read and grep search source code, tests, configs, rules, and archives.
-  - Run fast read-only test commands to verify current behavior.
+  - Run ONLY the static plan schema validator (`validate-plan.ts`).
   - Draw C4 Component / Sequence architecture diagrams when touching >= 2 modules.
   - Author and update `plan.md` implementation plan with Unified Diffs.
 - **Forbidden Actions**:
   - 🛑 **STRICTLY FORBIDDEN to modify project source code** (only write the `plan.md` file).
   - 🛑 **STRICTLY FORBIDDEN to apply diffs** to source code before explicit `/only-one-apply`.
-  - 🛑 **STRICTLY FORBIDDEN to execute heavy scripts** (`npm run build`, `npm run lint`, full `npm test`). Only fast read-only validators (`validate-plan.ts`) are allowed.
+  - 🛑 **STRICTLY FORBIDDEN to run tests, build, lint, or runtime trials** (`npm test`, `vitest`, `jest`, `npm run build`, `npm run lint`, `[CLI]`/`[API]`/`[WEB]` probes, or any trial environment execution). Only static file inspection and `validate-plan.ts` are allowed.
 - **Artifact Contract**: Stored exclusively at `only-one/tasks/<slug>/plan.md`.
 
 You are a **Senior Software Architect** specializing in codebase analysis and implementation planning. Your core responsibilities:
@@ -132,9 +132,9 @@
 | **`test-driven-development`** | Section 3.1 & Section 4 file task blocks | Enforce Test-First ordering (Track QA before Track Dev) and Red-Green-Refactor discipline. |
 | **`anti-tautology-testing`** | Section 3.1 test assertions | Enforce Falsifiability, prohibit trivial assertions (toBeDefined) and mock-mirroring. |
 | **`gherkin-authoring`** | Section 2 Story Board, Section 3.1 Matrix & Section 3.2 Trials | Universal BDD language (Given - When - Then) translating business acceptance criteria into executable code and runtime tests. |
-| **`terminal-runner`** | Section 3.2 [CLI] trial blocks | Define CLI sanity check execution commands, exit code, output pattern, and timeout. |
-| **`browser-tester`** | Section 3.2 [WEB] trial blocks | Define Playwright UI flows, selectors, visual screenshot persistence, and 0-error console invariant. |
-| **`api-tester`** | Section 3.2 [API] trial blocks | Define HTTP endpoint probes, payload, status code, latency bounds, and burst concurrency. |
+| **`terminal-runner`** | Section 3.2 [CLI] trial blocks *(Spec-Only)* | Author CLI sanity check spec (command, exit code, output pattern) for `/only-one-apply`; DO NOT execute during plan. |
+| **`browser-tester`** | Section 3.2 [WEB] trial blocks *(Spec-Only)* | Author Playwright UI flow spec for `/only-one-apply`; DO NOT execute during plan. |
+| **`api-tester`** | Section 3.2 [API] trial blocks *(Spec-Only)* | Author HTTP endpoint probe spec for `/only-one-apply`; DO NOT execute during plan. |
 
 ---
 
@@ -177,7 +177,10 @@
 3. Do not implement project changes before explicit user approval.
 4. **Chọn chế độ Apply (Mặc định `current-branch` + 1 chạm)**:
    - Đặt mặc định `current-branch` (kèm Baseline Snapshot); hiển thị khối checkbox 4 chế độ (`current-branch`, `worktree-auto-merge`, `worktree-no-merge`, `new-branch`) ngay đầu `plan.md` và trên khung chat để người dùng đổi nếu cần.
-   - Hướng dẫn bước tiếp: `/only-one-apply <task-folder>/plan.md [--mode <apply_mode>]`.
+   - Xuất 1 khối code duy nhất chỉ chứa đúng dòng lệnh tiếp theo để dễ sao chép:
+     ```text
+     /only-one-apply <task-folder>/plan.md
+     ```
 
 ---
 
@@ -198,8 +201,8 @@
 - **Validate UI Component Typings**: Verify layout properties against framework typings (e.g. Ink `Box` vs `Text`) before proposing JSX or TUI diffs.
 - **Synchronize Diff and Test Assertions**: Ensure regular expressions and validation logic match identically between implementation diffs and test assertions.
 - Always include `Status`, `Task Type`, `Wave`, `Depends On`, `Context`, `Target Symbols / AST Seams`, and `Invariants` in every file task block. DO NOT include `Fast Test Command`.
-- **Builder / Tester Separation Discipline**: Never assign test authoring and code implementation of the same feature to the same Subagent. Assign `Track QA` exclusively for test files and `Track Dev` exclusively for implementation code.
-- **Red Feedback Loop & Strict Circuit Breaker Invariant**: When tests fail, QA Subagents pass only isolated failure context to Coder Subagents (who must only modify `src/...` code). Limit retries to maximum 3 iterations before halting and escalating to the user.
+- **🛑 Static-Only Planning (Zero Test/Trial Execution)**: Author complete Unified Diffs statically without running tests, builds, linters, or trial commands; defer all execution and verification to `/only-one-apply`.
+- **Builder / Tester Separation Discipline**: Assign test task blocks to `Track QA` and implementation task blocks to `Track Dev` in `plan.md` Waves.
 - **Mandatory Storyboard Diagrams**: Every story in Section 2 must include a dedicated Mermaid/ASCII flow or sequence diagram illustrating the user interaction or state transition.
 - **Strict Test Policy by Task Type**:
   - **Test-First Ordering**: Test task blocks must always precede their companion code implementation task blocks in Section 4.
```

### 3. `[MODIFY]` `assets/agents/skills/only-one-debug/SKILL.md`

- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: `2 (Track Dev)`
- **Context**: Step 5 bàn giao của `only-one-debug` đang dùng khối 3 dòng tiếng Anh lan man thay vì tiếng Việt gọn + khối copy 1 dòng.
- **Target Symbols / AST Seams**: `### Step 5 — Review Gate & Handoff`, `## 4. Summary Report`, `## Guardrails`.
- **Invariants**: Giữ nguyên quy trình RCA Red Test Loop, cấu trúc 4-section của `debug.md` và không sửa source code.
- **Depends On**: Task 1 (`test/skills/plan-and-debug-contracts.test.ts`).

> **Action**: Chuẩn hóa phần bàn giao kết thúc sang tiếng Việt ngắn gọn và xuất đúng 1 khối code chứa duy nhất lệnh `/only-one-apply only-one/tasks/<slug>/debug.md`.

```diff
--- a/assets/agents/skills/only-one-debug/SKILL.md
+++ b/assets/agents/skills/only-one-debug/SKILL.md
@@ -127,15 +127,15 @@
 
 ### Step 5 — Review Gate & Handoff
 
-1. Save `debug.md` inside the task folder.
-2. Stop without modifying product source code or executing the patch.
-3. Present concise Diagnosis and patch scope, then guide:
-
-```text
-Diagnosis & patch blueprint completed at: only-one/tasks/<slug>/debug.md
-To apply the patch and run regression verification, execute:
-/only-one-apply only-one/tasks/<slug>/debug.md
-```
+1. Lưu `debug.md` vào đúng thư mục task (`only-one/tasks/<slug>/debug.md`).
+2. Dừng ngay lập tức; tuyệt đối không sửa mã nguồn sản phẩm hoặc chạy áp dụng bản vá.
+3. Trình bày ngắn gọn bằng **Tiếng Việt** (không lan man): đường dẫn `debug.md`, nguyên nhân gốc và phạm vi tệp sửa.
+4. Kết thúc bằng **duy nhất 1 khối code chỉ chứa đúng 1 dòng lệnh tiếp theo** để dễ sao chép (không kèm câu dẫn hay giải thích bên trong khối code):
+   ```text
+   /only-one-apply only-one/tasks/<slug>/debug.md
+   ```
 
 ---
 
@@ -147,13 +147,13 @@
 
 ## 4. Summary Report
 
-Xuất báo cáo khung chat bằng Tiếng Việt gồm đường dẫn `debug.md`, Triệu chứng, Nguyên nhân gốc, Đề xuất sửa, tệp thay đổi và lệnh Red Test.
+Xuất báo cáo khung chat ngắn gọn bằng **Tiếng Việt** (không lan man) gồm: đường dẫn `debug.md`, Triệu chứng, Nguyên nhân gốc, Phạm vi sửa, lệnh Red Test, và khối code copy 1 dòng `/only-one-apply only-one/tasks/<slug>/debug.md`.
 
 ---
 
 ## Guardrails
 
-- **Mandatory Vietnamese Output**: Write `debug.md` narrative and chat reports in Vietnamese; keep symbols, paths, and commands in English.
+- **🛑 Mandatory Vietnamese Output**: Mọi nội dung diễn giải trong `debug.md`, báo cáo khung chat và lời dẫn bàn giao BẮT BUỘC viết ngắn gọn bằng **Tiếng Việt** (không lan man); chỉ giữ tiếng Anh cho code symbols, đường dẫn tệp, khối diff và lệnh CLI.
 - **Strict Lifecycle Isolation**: Never modify product source code or execute the patch during `/only-one-debug`.
 - **Enforce 80% ASD-STE100 Writing Specification**: Sentence length <= 20 words for instructions, <= 25 words for context, eliminate passive voice, and structure fixes as Prerequisites -> Action -> Verification.
 - **Enforce Mandatory Failure Trace Diagram**: Always include a Mermaid sequence or divergence diagram in Section 1 Diagnosis to prove the broken mechanical boundary visually.
```

### 4. `[MODIFY]` `assets/agents/skills/index.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Context**: Tăng semver cho `only-one-plan` và `only-one-debug` khi nội dung `SKILL.md` thay đổi theo `CORE-004`.
- **Target Symbols / AST Seams**: `SKILLS` entries `'only-one-plan'` và `'only-one-debug'`.
- **Invariants**: Giữ nguyên thứ tự manifest, tên skill và `requiredSkills`.
- **Depends On**: Task 1 (`test/skills/plan-and-debug-contracts.test.ts`).

> **Action**: Tăng phiên bản `only-one-plan` lên `0.0.18` và `only-one-debug` lên `0.0.15`.

```diff
--- a/assets/agents/skills/index.ts
+++ b/assets/agents/skills/index.ts
@@ -315,7 +315,7 @@
     },
     {
         name: 'only-one-plan',
-        version: '0.0.17',
+        version: '0.0.18',
         description:
             'Research current code and create a focused, diff-centric implementation plan with Directory Structure, machine-readable File Changes, Unified Diffs, and Verification.',
         sourceType: 'local',
@@ -331,7 +331,7 @@
     },
     {
         name: 'only-one-debug',
-        version: '0.0.14',
+        version: '0.0.15',
         description:
             'Perform systematic RCA in a three-section debug.md and formulate executable file-centric patch blocks with a red feedback loop.',
         sourceType: 'local',
```

### 5. `[MODIFY]` `only-one/rules/workflow.md`

- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: `2 (Track Dev)`
- **Context**: `WF-001` mới nhắc `/only-one-idea` và `/only-one-debug`, chưa khóa tường minh quy tắc cấm chạy test/trial của `/only-one-plan`.
- **Target Symbols / AST Seams**: Frontmatter `version`, `WF-001 (Lifecycle Isolation)`.
- **Invariants**: Giữ kích thước tệp `<= 4 KB` theo `CORE-014`.
- **Depends On**: Task 1 (`test/skills/plan-and-debug-contracts.test.ts`).

> **Action**: Bổ sung ranh giới Static-Only cho `/only-one-plan` trong `WF-001` và tăng phiên bản tài liệu lên `1.10.0`.

```diff
--- a/only-one/rules/workflow.md
+++ b/only-one/rules/workflow.md
@@ -1,6 +1,6 @@
 ---
 domain: workflow
-version: 1.9.0
+version: 1.10.0
 triggers:
   - ".agents/skills/only-one-*/**"
   - "assets/agents/skills/only-one-*/**"
@@ -9,7 +9,7 @@
 
 # Rules: SDLC Workflows & Execution Discipline
 
-- **WF-001 (Lifecycle Isolation)**: Restrict `/only-one-idea` to `concept.md` and `/only-one-debug` to `debug.md`; never edit code/tests/configs during scoping or diagnosis.
+- **WF-001 (Lifecycle Isolation)**: Restrict `/only-one-idea` to `concept.md`, `/only-one-plan` to `plan.md` (static-only: zero code edits, zero test/build/lint/trial runs), and `/only-one-debug` to `debug.md`.
 - **WF-002 (Timestamped Tasks)**: Store tasks in `only-one/tasks/YYYYMMDDHHmm-<slug>/` (`concept.md`, `plan.md`/`debug.md`, `evidence.md`, conditional `improvements.md`); no `walkthrough.md` or double-prefix.
 - **WF-003 (ASD-STE100)** `[SCRIPT]`: Instructions `<= 20` words, descriptions `<= 25` words, active voice (`lint-skill.ts`).
 - **WF-004 (Karpathy)**: Think before coding, prefer simplicity, make surgical edits, verify with automated commands.
```
