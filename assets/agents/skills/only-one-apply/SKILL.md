---
name: only-one-apply
description: Use when implementing changes from an approved plan.md, debug.md, or selected findings in review.md with dependency-ordered verification.
---

# Only-One Apply (Plan Implementation Skill)

## Overview

This skill executes an approved plan, debug document, or review finding set with vertical slice discipline, running fast verification tests per file change.

## Input

```text
/only-one-apply [<task-folder> | <plan-path> | <debug-path> | <review-path>] [--mode current-branch|worktree-auto-merge|worktree-no-merge|new-branch] [--subagents]
```

- See **Step 1** for target path resolution and active-task discovery. Formatting is enforced by ESLint/Prettier.

## Available Scripts

- **`scripts/plan-status.ts`**: Fast deterministic task parser and DAG execution wave calculator.
  ```bash
  npx tsx assets/agents/skills/only-one-apply/scripts/plan-status.ts <path-to-plan.md>
  ```
- **`scripts/worktree-runner.ts`**: Điều phối vòng đời worktree, junction và rebase git an toàn.
  ```bash
  npx tsx assets/agents/skills/only-one-apply/scripts/worktree-runner.ts
  ```
- **`scripts/check-scope-alignment.ts`**: Đối chiếu danh sách file thực tế bị sửa với `plan.md` để chặn scope drift.
  ```bash
  npx tsx assets/agents/skills/only-one-apply/scripts/check-scope-alignment.ts <path-to-plan.md>
  ```
- **`scripts/aggregate-evidence.ts`**: Tổng hợp bằng chứng kiểm thử và xuất `evidence.md`.
- **`scripts/close-out.ts`**: Cổng chốt nhiệm vụ Fail-Closed (kiểm tra scope, đối soát Test ID, chạy ESLint và `prettier --check` trên file đã sửa, đo token Hybrid, sinh `evidence.md`, cập nhật `plan.md` giữ nguyên EOL).
  ```bash
  npx tsx assets/agents/skills/only-one-apply/scripts/close-out.ts <task-folder> --test-cmd "<cmd>" --passed <n> --total <n> --duration "<d>" --verified "<TC-01,TC-02>" [--skipped "<TC-03=lý do;TC-04=lý do>"] [--lint-companion <file,file>]
  ```

## Role

### Assigned Persona & Authority
- **Assigned Persona**: **Senior Software Engineer & Lead Implementer**.
- **Core Mindset**: Precise execution according to `plan.md` blueprints, disciplined TDD, risk isolation, and automated verification.
- **Allowed Actions**:
  - Read and modify source files strictly adhering to task blocks defined in `plan.md`.
  - Run unit tests, integration tests, and linters to verify changes.
  - Update execution checklists and task statuses directly in `plan.md`.
- **Forbidden Actions**:
  - 🛑 **STRICTLY FORBIDDEN to alter architecture** or edit files outside the approved plan task blocks.
  - **Lint Companion Exception**: Create a new `index.*` beside a planned file only when an ESLint rule requires it.
  - 🛑 **STRICTLY FORBIDDEN to delete or bypass failing test cases** without sound technical rationale.
- **Artifact Contract**: Directly updates `plan.md` / `debug.md` and repository source code.

You are a **Senior Software Engineer**. Your core responsibilities:
- Fast-path ingest ordered **Section 2 File Changes** task blocks from `plan.md`, `debug.md`, and `review.md`.
- Implement changes one file at a time from each task block's unified diff, respecting `Depends On` ordering.
- Apply execution and quality disciplines (`incremental-implementation`, `test-driven-development`, `code-simplification`, `diagnosing-bugs`).
- Run the targeted test command from Section 3 Test Matrix immediately after modifying each code/test task pair.
- Record verification evidence directly into Section 3 of `plan.md` or the existing verification section of `debug.md`, then report a concise walkthrough summary in chat.

## Purpose

Execute an approved plan or debug document with maximum machine efficiency and human clarity, verifying every file change against targeted test cases.

---

## Mandatory Output Skill

Before the first user-visible response, read and activate `i-have-adhd`; keep it active throughout this workflow.

`i-have-adhd` is a presentation adapter, not an execution policy. Priority: safety → workflow lifecycle, gates, artifacts, and order → domain-skill completeness and evidence → ADHD-friendly formatting → generic style. Preserve domain-skill completeness, file task-block order, Depends On transitions, Fast Test Commands, final verification, and evidence. Structured tables, code blocks, and diffs are exempt from prose list limits.

## 1. Skills Catalog (Build & Execution Disciplines)

| Skill | Trigger condition (Use When) | Core Purpose (What It Does) |
| :--- | :--- | :--- |
| **`i-have-adhd`** | Every user-visible turn | Action-first progress output without changing task-block execution or test evidence. |
| **`context-engineering`** | Step 1b (Loading rules and skills) | Feed only the necessary, high-signal context into working memory (Negative Rules in `rules.md` and Tech Skills) before modifying code. |
| **`incremental-implementation`** | Step 4 (Applying file changes) | Apply changes in **thin vertical slices** (file-by-file), enforcing safe parameter defaults, dependency order, and rollback-friendly modifications. |
| **`code-simplification`** | Step 4 (Quality Gate) | Audit new/modified code against YAGNI: eliminate dead code, remove orphan imports, avoid speculative wrappers, and keep cognitive load low. |
| **`test-driven-development`** | Step 4 & 5 (Verification) | Enforce the **Beyoncé Rule** (*"If you changed the behavior, you must have a test proving it"*), structure DAMP tests, and execute test suites. |
| **`diagnosing-bugs`** | When any compiler, lint, or test failure occurs | Apply a **disciplined Red Feedback Loop** (Reproduce Red $\rightarrow$ Localize $\rightarrow$ Hypothesize $\rightarrow$ Instrument $\rightarrow$ Fix) instead of blind guess-and-patch. |
| **`ponytail`** | Preflight and before each edit | Validate approved reuse/new-code decisions and stop execution on material plan conflict. |

---

## 2. Step-by-Step Execution Protocol

### Step 0b — Kích hoạt Chế độ Điều phối Orchestrator (Multi-Agent Mode)

1. Chạy `plan-status.ts` để phân tích cấu trúc Wave:
   - Nếu `isMultiWave === true` (từ 2 Waves trở lên) HOẶC người dùng truyền cờ `--subagents`: Kích hoạt **Orchestrator Mode**.
   - Ngược lại: Kích hoạt **Direct Sequential Mode** (thực thi tuần tự đơn lẻ để tiết kiệm token).
2. Trong Orchestrator Mode, Agent chính đóng vai trò **Apply Orchestrator**:
   - Quản lý điều phối các đợt Wave, ủy thác task cho Subagents theo Track, và giữ quyền duy nhất cập nhật `plan.md`.
   - **Runtime Verification Subagents Suite**:
     - Ủy thác `terminal-runner` cho việc chạy test suite và kiểm thử các lệnh CLI.
     - Ủy thác `browser-tester` cho các Wave kiểm thử giao diện web (Playwright MCP).
     - Ủy thác `api-tester` cho các Wave nghiệm thu route backend và kiểm thử tải/concurrency.

### Step 0 — Khởi tạo Chế độ Thực thi (Dual-Engine Mode Selection)

1. Đọc `apply_mode` từ frontmatter `plan.md` (cho phép ghi đè bằng cờ `--mode`):
   - `current-branch`: Chụp baseline snapshot bằng `check-scope-alignment.ts --capture-baseline <folder>` trước khi sửa tệp.
   - `new-branch`: Gọi `createLocalBranch` tạo nhánh `task/<slug>` tại chỗ và chụp baseline snapshot.
   - `worktree-auto-merge` / `worktree-no-merge`: Gọi `spawnWorktree` tạo `.worktrees/<slug>` và chuyển toàn bộ thao tác vào worktree.
2. Chụp baseline snapshot ngay đầu phiên:
   ```bash
   npx tsx assets/agents/skills/only-one-apply/scripts/check-scope-alignment.ts --capture-baseline <task-folder-name>
   ```

### Step 1 — Locate and read the plan or debug document

**If a path or task folder is provided:**
1. If target is a file path (`plan.md`, `debug.md`, or `review.md`), read it directly.
2. If target is a task folder, check for `plan.md`, `debug.md`, or `review.md`. If both exist, prioritize `in-progress` $\rightarrow$ `planned`/`planning`.
3. If neither exists, report error and stop.

**If no path is provided:**
```bash
grep -rlE "status: in-progress" only-one/tasks/ --include="plan.md" --include="debug.md" --include="review.md" 2>/dev/null
grep -rlE "status: (planned|planning)" only-one/tasks/ --include="plan.md" --include="debug.md" --include="review.md" 2>/dev/null
```
- Prefer `in-progress` over `planned`/`planning`.
- If multiple found, display the list and ask the user to select.
- If none found, report: "No active plan, debug, or review task found in only-one/tasks/." and stop.

---

### Step 1b — Load rules and skills (`context-engineering`)

1. **Load Negative Rules (Mandatory Constraints)**:
   Read `only-one/INDEX.md` first (< 200 tokens). Match planned target files against `Trigger Globs` to load `only-one/rules/<domain>.md`. Always obey foundation constraints in `only-one/rules/core.md`.
2. **Load Project Tech & Language Skills (Mandatory Standards)**:
   Check `only-one/skills/` (and `.agents/skills/`) for relevant technology and language skills (e.g. `nestjs-development`, TypeScript strict typing).
   Read their `SKILL.md` to extract coding conventions, naming patterns, typing rules, and architectural standards.

---

### Step 2 — Validate document status (Read-Only)

Check the frontmatter `status` field:
- `planned` / `planning` $\rightarrow$ proceed without mutating `plan.md` on disk (avoid IDE buffer conflict).
- `in-progress` $\rightarrow$ proceed immediately, resuming from where work left off.
- `done` / `fixed` $\rightarrow$ report: "This task is already marked done/fixed." and stop.

---

### Step 1c — Ponytail Plan Preflight (Before Status Mutation)
1. Read `ponytail`; locate each pending file checklist.
2. Cross-check each `Decision`, diff, current repository state, and safety rules.
3. On contradiction, ignored sufficient reuse, unapproved design change, missing material decision, or safety violation: do not change status or source.
4. Emit `Ponytail Plan Conflict` with task/file, violated policy, conflicting blueprint, minimal proposal, acceptance impact, and required revision/re-approval. Stop whole execution.

---

### Review Selection Gate

For `review.md`:

1. Require `document_type: review` and at least one executable finding in `OPEN`, `SELECTED`, `IN_PROGRESS`, or `FAILED`.
2. Resume `SELECTED`, `IN_PROGRESS`, or `FAILED` findings only after explicit confirmation.
3. Otherwise display interactive **multi-select** of `OPEN` findings, ordered by severity then stable ID. Show ID, severity, title, location, changed files, and Red Test summary.
4. On cancel or empty selection, stop with zero source and status mutations.
5. After confirmation, mark chosen findings `SELECTED`; leave every unselected finding `OPEN`. Never execute tasks from unselected findings.

### Step 3 — Ingest Source Structure & Parse File Tasks

1. **Review Source Structure Changes**:
   - For `plan.md`, ingest Section 1 Directory Structure Changes.
   - For `debug.md`, ingest Section 1 Diagnosis to understand the proven root cause and fix constraints. For `review.md`, ingest each selected finding Diagnosis and its finding-local File Changes.
2. **Parse executable tasks**:
   - For `plan.md` or `debug.md`, jump to **Section 4 File Changes** (or finding-local `File Changes` in `review.md`) and read ordered headings `### <order>. [<ACTION>] <path>`.
   - Require each task block to contain `Status`, `Task Type`, `Wave`, `Depends On`, `Context`, `Target Symbols / AST Seams`, and `Invariants` before its checklist and unified diff. Look up test commands in **Section 3**.
   - Treat heading order as execution order and `Depends On` as blocking edges.
   - Skip tasks marked `[x]`; identify the first `[ ]` or `[/]` task. Cancelled or empty selection performs zero mutations; unselected findings remain `OPEN`.
3. **Build Execution Waves (DAG Partitioning)**:
   - Group remaining `[ ]` tasks into sequential **Execution Waves** based on `Depends On`:
     - **Wave 0**: All tasks with no dependencies (`Depends On: None`) or whose prerequisites are already `[x]`.
     - **Disjoint File Invariant**: Each file belongs to exactly one task block and one wave. If two tasks change the same file, merge them into one block before execution.
     - **Single-Owner Invariant**: Assign each file to one Sub-agent. A Sub-agent edits only its assigned files.
     - **Concurrency Cap**: Limit concurrent Sub-agents to a maximum of 3-4 workers per wave.

---

### Step 4 — Apply File Changes with Pragmatic TDD Workflow

Main Agent directly executes task blocks in sequence adhering strictly to `Depends On` ordering and Pragmatic TDD discipline:

1. **Test-First Application**:
   - Đối với các task code có test đi kèm: luôn áp dụng task block test trước, sau đó áp dụng task block code logic.
   - Giữ nguyên line endings gốc (CRLF/LF) trên mọi tệp và gom các sửa đổi cùng tệp vào một lượt ghi.
   - Theo dõi tiến độ qua checklist chat; không sửa lặt vặt `plan.md` sau từng tệp để tránh IDE conflict.
2. **Execute Section 3 Test Command**:
   - Chạy lệnh kiểm thử tương ứng được chỉ định trong Section 3 cho module/file đang thực thi.
   - Nếu test **PASS (Green)**: Ghi nhận hoàn tất trong bộ nhớ phiên và chuyển sang task block tiếp theo.
3. **Self-Healing Red Loop (Tối đa 3 lần thử)**:
   - Nếu test **FAIL (Red)**:
     - Dừng lại, đọc thông báo lỗi từ test runner (stack trace, assertion failure).
     - Khu biệt nguyên nhân và điều chỉnh mã nguồn triển khai.
     - Chạy lại lệnh kiểm thử từ Section 3.
     - Lặp lại tối đa 3 lần thử (Retry limit: 3).
     - Nếu sau 3 lần thử vẫn thất bại: Dừng toàn bộ tiến trình, giữ nguyên trạng thái `Status: [/]`, và báo cáo chi tiết nguyên nhân lỗi cho PM để xin chỉ dẫn.
4. **Non-code Tasks**:
   - Đối với các task `non-code`: Áp dụng diff, kiểm tra syntax/lint nếu có, và đánh dấu `[x]` mà không kích hoạt test loop.

5. **Lint & Format Self-Healing (Bắt buộc, tối đa 3 lần thử)**:
   - Sau khi sửa xong file và test Green: tự chạy bước này, không hỏi người dùng.
   - Chạy `npx eslint <changed-files>` và `npx prettier --check <changed-files>`; bỏ qua công cụ repo không cấu hình.
   - Trong Antigravity, sửa ESLint trước: lấy bản sửa bằng `npx eslint --fix-dry-run --format json <file>`, rồi áp dụng qua `edit_file`.
   - Sau đó sửa Prettier: lấy diff bằng `npx prettier <file> | diff -u <file> -`, rồi áp dụng qua `edit_file`.
   - Cấm `--fix`, `prettier --write`, `sed -i` và script ghi file trong Antigravity vì gây xung đột khi lưu.
   - Ở công cụ khác: chạy `npx eslint --fix <changed-files>`, rồi `npx prettier --write <changed-files>`.
   - Chạy lại cả hai lệnh kiểm tra; chỉ đi tiếp khi cả hai trả về exit code 0.
   - Sửa thủ công lỗi còn lại trong chính các file đó, kể cả lỗi có sẵn từ trước.
   - Bước này ưu tiên hơn plan: bỏ qua câu "dừng hỏi" hoặc "ghi nhận lỗi" về lint.
   - Cấm hỏi xác nhận khi còn lượt sửa và cách sửa nằm trong file thuộc plan.
   - Nếu rule đòi thêm `index.*`: tạo file cạnh file trong plan và truyền `--lint-companion <file>` cho `close-out.ts`.
   - Cấm thêm `eslint-disable`, sửa cấu hình ESLint hoặc hạ mức rule để vượt cổng.
   - Chạy lại test Section 3 nếu bước lint làm thay đổi code.
   - Sau 3 lần vẫn lỗi, hoặc cách sửa cần file khác ngoài plan: dừng và báo cáo người dùng.
   - Sau 3 lần vẫn lỗi: mở đầu tin nhắn bằng đúng mẫu dưới đây, không đặt nội dung nào phía trước.
   - Gộp lỗi cùng nguyên nhân vào một dòng. Đặt log dài trong `<details>` ở cuối.

     ```markdown
     # 🛑 CẦN BẠN QUYẾT ĐỊNH: còn <n> lỗi ESLint sau 3 lần sửa

     **Vướng mắc**: <1 câu dễ hiểu, nêu lý do chưa sửa được>

     | File:dòng | Rule | Lỗi | Đã thử | Vì sao chưa được |
     | :--- | :--- | :--- | :--- | :--- |
     | `<file>:<line>` | `<rule>` | <mô tả ngắn> | <cách sửa của 3 lần> | <kết quả> |

     **Đề xuất**: <1 cách xử lý và ảnh hưởng của nó>

     👉 **Trả lời**: `1` để làm theo đề xuất, `2` để <lựa chọn khác>
     ```

### Step 4b — Quy trình Điều phối Sóng (Wave Orchestration Protocol)

1. **Ủy thác Subagents theo Track**:
   - Với mỗi Wave, Orchestrator phân tích danh sách task:
     - `Track QA`: Gọi QA Subagent (`invoke_subagent` role Tester) viết kịch bản kiểm thử độc lập (`*.test.ts`).
     - `Track Dev`: Gọi Coder Subagent (`invoke_subagent` role Developer) viết mã nguồn triển khai (`src/...`).
2. **Wave Gatekeeper & Red Feedback Loop**:
   - Ở cuối mỗi Wave, QA Subagent mở terminal chạy test matrix nghiệm thu.
   - Nếu test fail: trích xuất log lỗi tinh gọn chuyển cho Coder Subagent sửa mã nguồn (tối đa 3 lần thử lại).
3. **Single-Writer Contract**: Cấm Subagent hoặc terminal script ghi đè `plan.md`/`debug.md`; chỉ Main Agent cập nhật một lần qua IDE `edit_file` sau khi `close-out.ts` đạt chuẩn.

---

### Step 5 — Final Comprehensive Verification & In-Chat Reporting

1. Run the full repository test and lint commands:
   ```bash
   npm run format:check
   npm test
   npm run lint
   ```
   - Lỗi lint ở file không thuộc phiên: báo cáo trong walkthrough, không tự sửa.
2. **Thực thi các Lệnh Chạy thử Nghiệm thu Thực tế (Runtime Sanity & Trial Execution)**:
   - Đọc Section 3.2 của `plan.md`: BẮT BUỘC thực thi các lệnh chạy thử thật (CLI commands, Web flows, hoặc API curl probes) trên terminal.
   - Bắt và ghi nhận output in ra màn hình thực tế (stdout/stderr và exit code) để đối soát kết quả.
   - Nếu bỏ qua lệnh nào: ghi rõ lệnh và lý do trong walkthrough.

3. **Atomic Close-Out Gate (Fail-Closed)**:
   - BẮT BUỘC chạy `scripts/close-out.ts` trước khi in Walkthrough để kiểm tra scope, chạy ESLint và Prettier, đo token Hybrid (`exact` / `~est`), sinh `evidence.md`, và trả về `planPatch`.
   - Sau khi `close-out.ts` trả về `ok: true`, Main Agent dùng IDE `edit_file` cập nhật `plan.md` đúng 1 lần theo `planPatch` (`status: done`, `completed_at`, `[x]`, link `evidence.md`).
   - `close-out.ts` báo lỗi scope, test, lint và format trong một lần. Sửa hết lỗi, rồi chạy lại cho đến khi `ok: true`.
   - Cấm tự viết hoặc sửa `evidence.md`; `pre:pre-commit-quality` chặn file không do `close-out.ts` sinh ra.
   - Cấm tự đánh dấu `status: done` thủ công nếu `close-out.ts` trả về lỗi hoặc thiếu `evidence.md` (`pre:pre-commit-quality` sẽ chặn `git commit` nếu stage code kèm `plan.md` còn `status: planned` hoặc `status: done` thiếu `evidence.md`).
   - Chỉ tạo thư mục `evidence/` khi có tệp ảnh `.png`.
   - Truyền `--verified` cho Test ID đã chạy và đạt trong phiên này; truyền `--skipped` kèm lý do cho ID chưa chạy.
   - Cấm khai `--verified` cho ca chưa chạy. Nếu ca chạy được, hãy chạy thay vì bỏ qua.
   - Trong bảng Section 3, chỉ đánh dấu `[x]` cho `planPatch.verifiedTests`; giữ `[ ]` cho `planPatch.skippedTests`.
### Step 5b — Rebase-First Guard & Cổng Bàn Giao (Worktree Mode)

1. Nếu thực thi trong **Worktree Mode**:
   - Tự động tạo git commit trong worktree:
     ```bash
     git -C .worktrees/<slug> commit -am "feat(<slug>): complete task execution"
     ```
   - Thực hiện kiểm tra rebase với nhánh chính:
     ```bash
     git -C .worktrees/<slug> pull --rebase origin main
     ```
   - Nếu xảy ra xung đột: Kích hoạt `/only-one-conflict` giải quyết ngay trong worktree.
2. Hoàn tất theo `apply_mode`:
   - `worktree-auto-merge`: Gọi `mergeWorktreeBack` (mặc định `--no-ff`); nếu nhánh gốc dirty hoặc conflict, giữ nguyên worktree và báo bàn giao `/only-one-conflict`.
   - `worktree-no-merge`:
     1. Call `pushWorktreeBranch` to push `task/<slug>` safely (no `--force`, protected branches blocked).
     2. Automatically hand off to `/only-one-pr-git --cwd .worktrees/<slug> --branch main --task <slug> --auto` to open a real Vietnamese PR containing `Task Name` (skip confirmation only during this automated handoff).
     3. Record `branch` and `pr_url` in `plan.md` frontmatter via a single `edit_file` call at close-out.
     4. Call `cleanupWorktree` only after receiving a valid `pr_url` (keep the remote branch); on failure, keep the local worktree and report the reason.
   - `current-branch` / `new-branch`: Giữ nguyên thay đổi tại nhánh hiện tại; baseline đã tự động dọn bởi `close-out.ts`.
     - Cấm tự chạy `git add`, `git commit` hoặc `git push`. Chỉ báo code đã sẵn sàng để người dùng tự commit.

3. **In-Chat Walkthrough Presentation (Zero walkthrough.md File Creation)**:
   - Output a concise, high-signal walkthrough report directly in chat.
   - 🛑 **Strict Vietnamese Language Requirement**: Explanatory text MUST be in concise Vietnamese. Keep symbols, paths, and commands in English.
   - 🛑 **Strict No-Extra-File Invariant**: Never create a separate `walkthrough.md` file on disk.
   - 🛑 **Strict Anti-Bloat Output Invariant**: Never emit ASCII directory trees or repeat task block descriptions verbatim.
   - Report MUST strictly follow this Collapsible Hybrid schema:

```markdown
# 🏁 Hoàn tất: `<slug>` (`status: done` / `fixed`)

- **Trạng thái**: `DONE` ✅ (X files changed, Y tests passed)
- **Token**: `~Z tokens` (`exact` hoặc `~est` — Main: `M`, Subagents: `S`)
- **Điểm mấu chốt**: <1-2 câu tóm tắt giá trị kỹ thuật đã hoàn thành>

<details>
<summary>📂 Chi tiết tệp tin thay đổi (Click để mở rộng)</summary>

- `[NEW]`    path/to/new-file.ts
- `[MODIFY]` path/to/mod-file.ts
</details>

<details>
<summary>🧪 Chi tiết kiểm thử (Click để mở rộng)</summary>

- `<Lệnh test 1>`: X passed
- `<Lệnh test 2>`: Clean
</details>

---
💬 Có điều gì đáng cải tiến? Lưu lại bằng `/only-one-note <nội dung>`.
```

4. **Test Matrix Verification Gate**: Đối soát từng `Test ID` trong Section 3 của plan.md, chạy test suite xác nhận pass và cập nhật `[x]` vào bảng trước khi hoàn tất.
5. **Idea Capture**: Do not write improvement notes automatically. When the user reports friction, save it with `/only-one-note`.

---

## Guardrails

- **🛑 Strict Task Document Invariant**: Each task folder contains only `concept.md`, `plan.md` (or `debug.md`), and `evidence.md`. Never create `walkthrough.md`.
- **🛑 Strict Tech Skill & Rule Adherence**: Applied code must strictly adhere to active language/tech skills and repository rules. Agent MUST NOT write arbitrary code based on personal assumptions.
- **Enforce Reuse-First Verification**: Always inspect target file imports and utilize project shared utilities; never duplicate existing code.
- **Preserve Original Line Endings**: Keep original CRLF/LF on every file and batch edits per file to prevent IDE file conflicts.
- **Single-Channel File Write**: Never overwrite existing IDE-opened files from terminal scripts; apply `planPatch` once through IDE `edit_file`.
- **Verify Code Formatting**: Run repository format check before completing verification to prevent build and CI failures.
- Prioritize parsing ordered Section 2 file task blocks identically for `plan.md` and `debug.md`.
- Execute `Fast Test Command` per file before proceeding to the next.
- Maintain Beyoncé Rule at all times.
- **Strict Anti-Bloat Report Invariant**: Report must use Collapsible Hybrid schema with zero ASCII trees and no Next Steps section.
