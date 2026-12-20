---
status: done
slug: parallel-task-overlap-worktree-pr
created_at: 2026-12-20T16:15:00+07:00
started_at: 2026-12-20
completed_at: 2026-12-20
evidence: file:///D:/Sources/PERSONAL/only-one-cli/only-one/tasks/202612201615-parallel-task-overlap-worktree-pr/evidence.md
pr_url: ~
branch: ~
apply_mode: current-branch
depends_on: []
---

# Plan: Phát hiện trùng lặp Task, Worktree Branch riêng & Tự động mở PR tiếng Việt

> **Phụ thuộc (`depends_on`)**: Không *(chạy được ở đợt đầu; nếu phụ thuộc task khác, ghi `depends_on: [<slug>]` để chờ đợt teamwork trước xong)*
>
> **Chế độ Apply (`apply_mode`)**: `current-branch` *(Mặc định; người tạo task tự đổi nếu cần)*
> - [x] `current-branch` — Apply trực tiếp trên nhánh hiện tại (dùng Baseline Snapshot)
> - [ ] `worktree-auto-merge` — Worktree riêng + tự động merge và dọn khi 100% test PASS
> - [ ] `worktree-no-merge` — Worktree riêng + tự động mở PR thật tiếng Việt + ghi nhận `task name` + dọn worktree ngay khi có PR URL *(dùng với Antigravity teamwork cho các task chọn hướng này)*
> - [ ] `new-branch` — Tạo nhánh `task/<slug>` ngay tại chỗ (không nhân đôi worktree)

## Section 1. Directory Structure Changes

```text
only-one-cli/
├── assets/agents/skills/
│   ├── index.ts                                      [MODIFY] Đăng ký skill only-one-teamwork
│   ├── only-one-teamwork/
│   │   ├── SKILL.md                                  [NEW]    Điều phối Antigravity /teamwork cho các task worktree-no-merge
│   │   └── scripts/
│   │       └── list-worktree-pr-tasks.ts             [NEW]    Quét các task worktree-no-merge & chia safeParallelBatches
│   ├── only-one-idea/
│   │   └── assets/
│   │       └── concept-template.md                   [MODIFY] Thêm hiển thị depends_on
│   ├── only-one-debug/
│   │   ├── SKILL.md                                  [MODIFY] Quét trùng lặp + hỗ trợ apply_mode & depends_on (tiếng Anh)
│   │   └── assets/
│   │       └── debug-template.md                     [MODIFY] Thêm apply_mode, depends_on, branch, pr_url
│   ├── only-one-plan/
│   │   ├── SKILL.md                                  [MODIFY] Quét trùng lặp + gợi ý 3 hướng xử lý; không chọn cứng apply_mode
│   │   ├── assets/
│   │   │   └── plan-template.md                      [MODIFY] Thêm hiển thị depends_on
│   │   └── scripts/
│   │       └── check-task-overlaps.ts                [NEW]    Quét trùng file & chủ đề giữa các task chưa hoàn tất
│   ├── only-one-apply/
│   │   ├── SKILL.md                                  [MODIFY] Step 5b auto-PR tiếng Việt + ghi task name + dọn worktree sau khi có PR URL
│   │   └── scripts/
│   │       └── worktree-runner.ts                    [MODIFY] Thêm preferPrWorkflow và pushWorktreeBranch an toàn
│   └── only-one-pr-git/
│       ├── SKILL.md                                  [MODIFY] Hỗ trợ --cwd, --task, --auto; quy chuẩn PR tiếng Việt + ghi task name
│       ├── assets/
│       │   └── pr-template.md                        [MODIFY] Chuyển template PR sang tiếng Việt và thêm mục Task bắt buộc
│       └── scripts/
│           └── check-git-status.ts                   [MODIFY] Hỗ trợ --cwd và --base, đếm aheadCommits
└── test/skills/
    ├── checkTaskOverlaps.test.ts                     [NEW]    Unit test cho check-task-overlaps.ts
    ├── checkGitStatusWorktree.test.ts                [NEW]    Unit test cho check-git-status.ts với --cwd/--base
    ├── listWorktreePrTasks.test.ts                   [NEW]    Unit test cho list-worktree-pr-tasks.ts
    └── worktreeRunner.test.ts                        [MODIFY] Bổ sung test preferPrWorkflow & chặn push nhánh bảo vệ
```

### Patterns to Mirror (Chuẩn tham chiếu từ Codebase)
| Hạng mục | Nguồn mẫu (`path:line`) | Quy ước cần bám theo |
| :--- | :--- | :--- |
| Script ESM & CLI guard | `assets/agents/skills/only-one-apply/scripts/check-scope-alignment.ts:118-147` | Export hàm thuần TypeScript + guard `process.argv[1]` xuất JSON |
| Parse file trong `plan.md` | `assets/agents/skills/only-one-apply/scripts/check-scope-alignment.ts:95-100` | Tái sử dụng `stripFencedCodeBlocks` và regex heading `### \d+\.\s*\[...\]` |
| Worktree unit test | `test/skills/worktreeRunner.test.ts:1-57` | Tạo temp repo bằng `mkdtempSync`, dọn trong `afterEach`, dùng Vitest |
| Git preflight guard | `assets/agents/skills/only-one-pr-git/scripts/check-git-status.ts:12-35` | Kiểm tra nhánh khác `main`/`master`, working tree sạch |

## Section 2. Story Board (User Journey & Feature Scenarios)

### Story 1: Cảnh báo trùng lặp giữa các task chưa thực hiện (`AC-1`, `AC-2`) [NEW]
- **User Story**: As a PM/Developer, I want to detect overlapping pending tasks and receive 3 resolution options so that I avoid duplicating work without hard-blocking creation.
- **Before**: Mỗi task nằm độc lập trong `only-one/tasks/*/` và không có bước quét trùng chủ đề hay phạm vi file.
- **After**: `check-task-overlaps.ts` quét trực tiếp task chưa hoàn tất (`draft`, `concept`, `planned`, `planning`, `in-progress`), bỏ qua `done`/`fixed`/`archived`/`cancelled`, xuất JSON gồm `fileOverlaps`, `topicOverlaps`, và `suggestions` (gộp, xếp thứ tự, hoặc tiếp tục tạo mới).
- **Key Scenarios**:
  - *Scenario 1 (Happy Path — Trùng file)*: Hai `plan.md` đang `planned` cùng sửa `src/core/auth.ts` -> trả về `hasOverlap: true`, kèm `fileOverlaps` và `suggestions`.
    - *Serving Files*:
      - `[NEW]` `test/skills/checkTaskOverlaps.test.ts`
      - `[NEW]` `assets/agents/skills/only-one-plan/scripts/check-task-overlaps.ts`
      - `[MODIFY]` `assets/agents/skills/only-one-plan/SKILL.md`
  - *Scenario 2 (Edge Case — Bỏ qua task đã kết thúc)*: Task `done`/`fixed`/`archived`/`cancelled` không gây báo trùng.
    - *Serving Files*:
      - `[NEW]` `assets/agents/skills/only-one-plan/scripts/check-task-overlaps.ts`
  - *Scenario 3 (Topic Overlap — Chưa có diff)*: Hai `concept.md` tương đồng chủ đề (Jaccard ≥ 0.5) -> cảnh báo `topicOverlaps`.
    - *Serving Files*:
      - `[NEW]` `assets/agents/skills/only-one-plan/scripts/check-task-overlaps.ts`

```mermaid
flowchart LR
    A["Tạo concept hoặc plan mới"] --> B["Chạy check-task-overlaps.ts"]
    B --> C{"Có trùng file hoặc chủ đề?"}
    C -->|"Có"| D["Cảnh báo JSON + gợi ý: gộp / xếp thứ tự / tiếp tục"]
    C -->|"Không"| E["Người tạo task tự chọn apply_mode"]
```

### Story 2: Thực thi chọn lọc qua worktree riêng & Antigravity teamwork (`AC-3`, `AC-4`) [MODIFY]
- **User Story**: As a Developer, I want task creators to choose `apply_mode` freely and run Antigravity teamwork only on `worktree-no-merge` tasks so that parallel PR tasks never affect other tasks.
- **Before**: `recommendApplyMode` chưa có cờ `preferPrWorkflow`, và `worktree-runner.ts` chưa có helper push nhánh an toàn.
- **After**: Người tạo task tự chọn `apply_mode` (không chọn cứng); `recommendApplyMode` hỗ trợ `preferPrWorkflow: true` trả về `'worktree-no-merge'`; `pushWorktreeBranch` cấm `--force` và nhánh bảo vệ; hướng dẫn teamwork trong `/only-one-apply` chỉ lọc các task có `apply_mode: worktree-no-merge`.
- **Key Scenarios**:
  - *Scenario 1 (Happy Path)*: `recommendApplyMode` trả về `'worktree-no-merge'` khi bật `preferPrWorkflow: true`, giữ nguyên `'current-branch'` khi không bật.
    - *Serving Files*:
      - `[MODIFY]` `test/skills/worktreeRunner.test.ts`
      - `[MODIFY]` `assets/agents/skills/only-one-apply/scripts/worktree-runner.ts`
      - `[NEW]` `test/skills/listWorktreePrTasks.test.ts`
      - `[NEW]` `assets/agents/skills/only-one-teamwork/scripts/list-worktree-pr-tasks.ts`
      - `[NEW]` `assets/agents/skills/only-one-teamwork/SKILL.md`
      - `[MODIFY]` `assets/agents/skills/index.ts`
  - *Scenario 2 (Security Guard)*: `pushWorktreeBranch` từ chối push khi đứng trên `main`, `master`, hoặc `production`.
    - *Serving Files*:
      - `[MODIFY]` `assets/agents/skills/only-one-apply/scripts/worktree-runner.ts`

```mermaid
flowchart LR
    A["Danh sách task chưa chạy"] --> B{"apply_mode == worktree-no-merge?"}
    B -->|"Không"| C["Bỏ qua teamwork, chạy theo mode đã chọn"]
    B -->|"Có"| D["Antigravity teamwork chạy song song trên worktree riêng"]
    D --> E["Test PASS + rebase + pushWorktreeBranch"]
```

### Story 3: Tự động mở PR tiếng Việt có ghi `task name` & dọn worktree ngay (`AC-5`, `AC-6`, `AC-7`) [MODIFY]
- **User Story**: As a Reviewer, I want completed `worktree-no-merge` tasks to auto-open a Vietnamese PR containing the task name and clean up the local worktree immediately after getting the PR URL so that reviews happen cleanly on GitHub.
- **Before**: `check-git-status.ts` chỉ kiểm tra `process.cwd()`, `pr-template.md` ép tiếng Anh toàn bộ, và Step 5b dừng lại không tự mở PR hay dọn worktree.
- **After**: `check-git-status.ts` nhận `--cwd` và `--base` và đếm `aheadCommits`; `pr-template.md` và `only-one-pr-git/SKILL.md` dùng **tiếng Việt** cho title summary/body và bắt buộc ghi `task name`; Step 5b handoff với cờ `--auto` để mở PR thật, lưu `branch`/`pr_url` vào `plan.md`, rồi gọi `cleanupWorktree` chỉ sau khi có PR URL hợp lệ.
- **Key Scenarios**:
  - *Scenario 1 (Happy Path)*: `checkGitReadiness(worktreeDir, 'main')` trả về `readyForPr: true` khi sạch và `aheadCommits > 0`.
    - *Serving Files*:
      - `[NEW]` `test/skills/checkGitStatusWorktree.test.ts`
      - `[MODIFY]` `assets/agents/skills/only-one-pr-git/scripts/check-git-status.ts`
  - *Scenario 2 (Auto-PR & Cleanup)*: Có `pr_url` hợp lệ -> ghi `plan.md` và gọi `cleanupWorktree`; nếu lỗi tạo PR -> giữ nguyên worktree và báo rõ lý do.
    - *Serving Files*:
      - `[MODIFY]` `assets/agents/skills/only-one-apply/SKILL.md`
      - `[MODIFY]` `assets/agents/skills/only-one-pr-git/SKILL.md`
      - `[MODIFY]` `assets/agents/skills/only-one-pr-git/assets/pr-template.md`

```mermaid
sequenceDiagram
    participant Apply as "/only-one-apply (Step 5b)"
    participant WT as "worktree-runner.ts"
    participant GitChk as "check-git-status.ts"
    participant PR as "/only-one-pr-git (--auto)"
    participant GH as "GitHub PR"
    Apply->>WT: commit + rebaseMain + pushWorktreeBranch
    Apply->>GitChk: --cwd .worktrees/slug --base main
    GitChk-->>Apply: readyForPr true
    Apply->>PR: Handoff --task slug --auto
    PR->>GH: Tạo PR thật tiếng Việt (có Task Name)
    GH-->>Apply: pr_url hợp lệ
    Apply->>WT: Lưu branch/pr_url và cleanupWorktree ngay
```

## Section 3. Test Cases & Verification Matrix

### 3.1. Test Case Specification Matrix
| Test ID | Concept Ref | Story / Module | Tên Test Case (`it / test`) | Điều kiện / Dữ liệu đầu vào | Kết quả kỳ vọng (Assertions) | Loại test | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :---: |
| `TC-01` | `AC-1` | `check-task-overlaps` | `it('detects file overlaps between two planned tasks and ignores fenced diffs')` | 2 task `planned` cùng `[MODIFY] src/core/auth.ts`, 1 task có fenced diff giả | `hasOverlap === true`, `fileOverlaps[0].file === 'src/core/auth.ts'` | Unit | `[x]` |
| `TC-02` | `AC-1` | `check-task-overlaps` | `it('ignores done, fixed, archived, and cancelled tasks')` | 1 task `done` và 1 task `planned` cùng sửa `src/core/auth.ts` | `checkedTasks === 1`, `fileOverlaps` rỗng | Unit | `[x]` |
| `TC-03` | `AC-1` | `check-task-overlaps` | `it('detects topic overlap between two draft concepts without file diffs')` | 2 `concept.md` có slug tương đồng (Jaccard ≥ 0.5) | `topicOverlaps.length === 1` | Unit | `[x]` |
| `TC-04` | `AC-2` | `check-task-overlaps` | `it('returns 3 resolution suggestions when overlap is detected')` | Kết quả có ít nhất 1 overlap | `suggestions` chứa `merge`, `sequence`, `continue` | Unit | `[x]` |
| `TC-05` | `AC-3` | `worktree-runner` | `it('supports preferPrWorkflow without changing default current-branch')` | `preferPrWorkflow: true` và không truyền | Trả về `'worktree-no-merge'` khi bật, `'current-branch'` khi không bật | Unit | `[x]` |
| `TC-06` | `AC-5` | `worktree-runner` | `it('blocks pushWorktreeBranch on protected branch')` | Nhánh `main`, `master`, hoặc `production` | `success === false`, `error` chứa `'protected branch'` | Unit | `[x]` |
| `TC-07` | `AC-5` | `check-git-status` | `it('returns readyForPr true for clean feature branch ahead of base branch')` | Temp repo ở nhánh `task/demo`, sạch, ahead 1 commit | `readyForPr === true`, `aheadCommits === 1`, `isClean === true` | Unit | `[x]` |
| `TC-08` | `AC-5` | `check-git-status` | `it('returns readyForPr false when feature branch has zero commits ahead of base')` | Temp repo ở nhánh `task/empty` trùng commit `main` | `readyForPr === false`, `aheadCommits === 0` | Unit | `[x]` |
| `TC-09` | `AC-4` | `list-worktree-pr-tasks` | `it('filters only active worktree-no-merge tasks and groups disjoint batches')` | 2 task `worktree-no-merge` không trùng file, 1 task trùng file, 1 task `current-branch`, 1 task `done` | Chỉ trả về 3 task `worktree-no-merge` chưa xong, chia thành 2 `safeParallelBatches` | Unit | `[x]` |
| `TC-10` | `AC-8` | `list-worktree-pr-tasks` | `it('holds tasks with unfinished depends_on in blockedTasks')` | Task B có `depends_on: [task-a]` khi `task-a` chưa `done` | Task B nằm trong `blockedTasks` với `waitingFor: ['task-a']`, không nằm trong `safeParallelBatches` | Unit | `[x]` |
| `TC-11` | `AC-1`, `AC-4` | `check-task-overlaps` & `list-worktree-pr-tasks` | `it('includes debug.md tasks in overlap and teamwork scans')` | Task chứa `debug.md` với `apply_mode: worktree-no-merge` | Cả 2 script đều nhận diện `debug.md` giống `plan.md` | Unit | `[x]` |

### 3.2. Runtime Sanity & Trial Execution Steps
#### Trial 1: [CLI] Chạy kiểm tra trùng lặp task trên thư mục repo
- **Lệnh chạy thử**: `npx tsx assets/agents/skills/only-one-plan/scripts/check-task-overlaps.ts`
- **Kết quả kỳ vọng**: Exit code `0`, output JSON chứa `{ hasOverlap, checkedTasks, fileOverlaps, topicOverlaps, suggestions }`.

#### Trial 2: [CLI] Quét danh sách task `worktree-no-merge` cho `only-one-teamwork`
- **Lệnh chạy thử**: `npx tsx assets/agents/skills/only-one-teamwork/scripts/list-worktree-pr-tasks.ts`
- **Kết quả kỳ vọng**: Exit code `0`, output JSON chứa `{ total, tasks, blockedTasks, overlappingPairs, safeParallelBatches }`.

#### Trial 3: [CLI] Kiểm tra Git preflight của `only-one-pr-git`
- **Lệnh chạy thử**: `npx tsx assets/agents/skills/only-one-pr-git/scripts/check-git-status.ts --cwd . --base main`
- **Kết quả kỳ vọng**: Output JSON có đủ các trường `branch`, `baseBranch`, `isClean`, `aheadCommits`, `unpushedCommits`, `readyForPr`.

### Automated Test Execution Commands
- `npx vitest run test/skills/checkTaskOverlaps.test.ts test/skills/checkGitStatusWorktree.test.ts test/skills/listWorktreePrTasks.test.ts test/skills/worktreeRunner.test.ts`
- `npx eslint "assets/agents/skills/only-one-plan/scripts/check-task-overlaps.ts" "assets/agents/skills/only-one-teamwork/scripts/list-worktree-pr-tasks.ts" "assets/agents/skills/only-one-pr-git/scripts/check-git-status.ts" "assets/agents/skills/only-one-apply/scripts/worktree-runner.ts"`

## Section 4. File Changes

### 1. `[NEW]` `test/skills/checkTaskOverlaps.test.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `1 (Track QA)`
- **Context**: Viết bộ unit test cho script phát hiện trùng lặp file, chủ đề và gợi ý 3 hướng xử lý.
- **Target Symbols / AST Seams**: `describe('only-one-plan Task Overlap Checker')`.
- **Invariants**: Mọi temp directory tạo bằng `mkdtempSync` phải được xóa trong `afterEach`.
- **Depends On**: None.

> **Action**: Thêm các test case kiểm tra trùng file, bỏ qua task đã kết thúc, bỏ qua fenced diff, trùng chủ đề và `suggestions`.

**Test Matrix**
- [ ] Happy Path: Phát hiện chính xác file chung giữa 2 task `planned` và trả về 3 `suggestions`.
- [ ] Boundary / Edge Cases: Bỏ qua task `done`/`fixed`/`archived`/`cancelled` và heading trong fenced diff; phát hiện trùng chủ đề giữa 2 `concept.md`.
- [ ] Failure / Error Handling: Thư mục `only-one/tasks/` chưa tồn tại trả về `hasOverlap: false`, `checkedTasks: 0`, `suggestions: []`.

```diff
--- /dev/null
+++ b/test/skills/checkTaskOverlaps.test.ts
@@ -0,0 +1,93 @@
+import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
+import { tmpdir } from 'node:os';
+import { join } from 'node:path';
+
+import { checkTaskOverlaps } from '@assets/skills/only-one-plan/scripts/check-task-overlaps.js';
+import { afterEach, describe, expect, it } from 'vitest';
+
+function writeTaskFile(tasksRoot: string, folder: string, fileName: string, content: string): void {
+    const dir = join(tasksRoot, folder);
+    mkdirSync(dir, { recursive: true });
+    writeFileSync(join(dir, fileName), content, 'utf8');
+}
+
+describe('only-one-plan Task Overlap Checker', () => {
+    const tempDirs: string[] = [];
+
+    afterEach(() => {
+        for (const dir of tempDirs.splice(0)) {
+            rmSync(dir, { force: true, recursive: true });
+        }
+    });
+
+    it('returns empty result when tasks directory does not exist', () => {
+        const root = mkdtempSync(join(tmpdir(), 'only-one-overlap-'));
+        tempDirs.push(root);
+
+        const res = checkTaskOverlaps(join(root, 'missing-tasks'));
+        expect(res.hasOverlap).toBe(false);
+        expect(res.checkedTasks).toBe(0);
+        expect(res.fileOverlaps).toEqual([]);
+        expect(res.topicOverlaps).toEqual([]);
+        expect(res.suggestions).toEqual([]);
+    });
+
+    it('detects file overlaps between two planned tasks and ignores fenced diffs', () => {
+        const root = mkdtempSync(join(tmpdir(), 'only-one-overlap-'));
+        tempDirs.push(root);
+
+        writeTaskFile(
+            root,
+            '202612201000-auth-refresh',
+            'plan.md',
+            [
+                '---',
+                'status: planned',
+                'slug: auth-refresh',
+                '---',
+                '## Section 4. File Changes',
+                '### 1. `[MODIFY]` `src/core/auth.ts`',
+                '```diff',
+                '+### 2. `[MODIFY]` `src/core/fake-in-diff.ts`',
+                '```',
+            ].join('\n'),
+        );
+        writeTaskFile(
+            root,
+            '202612201100-auth-logout',
+            'plan.md',
+            [
+                '---',
+                'status: planned',
+                'slug: auth-logout',
+                '---',
+                '## Section 4. File Changes',
+                '### 1. `[MODIFY]` `src/core/auth.ts`',
+                '### 2. `[MODIFY]` `src/core/fake-in-diff.ts`',
+            ].join('\n'),
+        );
+        writeTaskFile(
+            root,
+            '202612191000-old-auth',
+            'plan.md',
+            ['---', 'status: done', 'slug: old-auth', '---', '### 1. `[MODIFY]` `src/core/auth.ts`'].join('\n'),
+        );
+
+        const res = checkTaskOverlaps(root);
+        expect(res.hasOverlap).toBe(true);
+        expect(res.checkedTasks).toBe(2);
+        expect(res.fileOverlaps).toEqual([
+            { file: 'src/core/auth.ts', tasks: ['202612201000-auth-refresh', '202612201100-auth-logout'] },
+        ]);
+        expect(res.suggestions).toEqual(['merge', 'sequence', 'continue']);
+    });
+
+    it('detects topic overlap between two draft concepts without file diffs', () => {
+        const root = mkdtempSync(join(tmpdir(), 'only-one-overlap-'));
+        tempDirs.push(root);
+
+        writeTaskFile(root, '202612201000-jwt-refresh-token', 'concept.md', '# JWT Refresh Token\n');
+        writeTaskFile(root, '202612201100-refresh-jwt-token', 'concept.md', '# Refresh JWT Token\n');
+
+        const res = checkTaskOverlaps(root);
+        expect(res.hasOverlap).toBe(true);
+        expect(res.topicOverlaps).toHaveLength(1);
+        expect(res.topicOverlaps[0].tasks).toEqual(['202612201000-jwt-refresh-token', '202612201100-refresh-jwt-token']);
+        expect(res.suggestions).toEqual(['merge', 'sequence', 'continue']);
+    });
+});
```

### 2. `[NEW]` `test/skills/checkGitStatusWorktree.test.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `1 (Track QA)`
- **Context**: Viết unit test kiểm tra `checkGitReadiness` trên nhánh `task/<slug>` với `baseBranch`.
- **Target Symbols / AST Seams**: `describe('only-one-pr-git checkGitReadiness')`.
- **Invariants**: Mọi temp git repo tạo trong `tmpdir()` và xóa trong `afterEach`.
- **Depends On**: None.

> **Action**: Thêm test kiểm tra nhánh `task/demo` có commit mới và không có commit mới so với `main`.

**Test Matrix**
- [ ] Happy Path: Nhánh `task/demo` sạch và ahead 1 commit so với `main` -> `readyForPr: true`.
- [ ] Boundary / Edge Cases: Nhánh `task/demo` chưa có commit khác biệt so với `main` -> `readyForPr: false`, `aheadCommits: 0`.
- [ ] Failure / Error Handling: Working tree dirty hoặc đang đứng trên `main` -> `readyForPr: false`.

```diff
--- /dev/null
+++ b/test/skills/checkGitStatusWorktree.test.ts
@@ -0,0 +1,53 @@
+import { execSync } from 'node:child_process';
+import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
+import { tmpdir } from 'node:os';
+import { join } from 'node:path';
+
+import { checkGitReadiness } from '@assets/skills/only-one-pr-git/scripts/check-git-status.js';
+import { afterEach, describe, expect, it } from 'vitest';
+
+function initRepo(): string {
+    const dir = mkdtempSync(join(tmpdir(), 'only-one-pr-git-'));
+    execSync('git init -b main', { cwd: dir, stdio: 'pipe' });
+    execSync('git config user.email "test@only-one.dev"', { cwd: dir, stdio: 'pipe' });
+    execSync('git config user.name "Test"', { cwd: dir, stdio: 'pipe' });
+    writeFileSync(join(dir, 'README.md'), 'init\n', 'utf8');
+    execSync('git add . && git commit -m "init"', { cwd: dir, stdio: 'pipe' });
+    return dir;
+}
+
+describe('only-one-pr-git checkGitReadiness', () => {
+    const tempDirs: string[] = [];
+
+    afterEach(() => {
+        for (const dir of tempDirs.splice(0)) {
+            rmSync(dir, { force: true, recursive: true });
+        }
+    });
+
+    it('returns readyForPr true for clean feature branch ahead of base branch', () => {
+        const dir = initRepo();
+        tempDirs.push(dir);
+        execSync('git checkout -b task/demo', { cwd: dir, stdio: 'pipe' });
+        writeFileSync(join(dir, 'feat.ts'), 'export const a = 1;\n', 'utf8');
+        execSync('git add . && git commit -m "feat: add a"', { cwd: dir, stdio: 'pipe' });
+
+        const res = checkGitReadiness(dir, 'main');
+        expect(res.branch).toBe('task/demo');
+        expect(res.baseBranch).toBe('main');
+        expect(res.isClean).toBe(true);
+        expect(res.aheadCommits).toBe(1);
+        expect(res.readyForPr).toBe(true);
+    });
+
+    it('returns readyForPr false when feature branch has zero commits ahead of base', () => {
+        const dir = initRepo();
+        tempDirs.push(dir);
+        execSync('git checkout -b task/empty', { cwd: dir, stdio: 'pipe' });
+
+        const res = checkGitReadiness(dir, 'main');
+        expect(res.isClean).toBe(true);
+        expect(res.aheadCommits).toBe(0);
+        expect(res.readyForPr).toBe(false);
+    });
+});
```

### 3. `[MODIFY]` `test/skills/worktreeRunner.test.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `1 (Track QA)`
- **Context**: Bổ sung test cho `preferPrWorkflow` và chặn `pushWorktreeBranch` trên nhánh bảo vệ.
- **Target Symbols / AST Seams**: `describe('Worktree Runner Invariants')`.
- **Invariants**: Giữ nguyên toàn bộ test hiện có để đảm bảo tương thích ngược.
- **Depends On**: None.

> **Action**: Thêm assertions cho `preferPrWorkflow` và guard nhánh bảo vệ trong `pushWorktreeBranch`.

**Test Matrix**
- [ ] Happy Path: `preferPrWorkflow: true` trả về `'worktree-no-merge'`.
- [ ] Boundary / Edge Cases: Không truyền `preferPrWorkflow` vẫn trả về `'current-branch'`.
- [ ] Failure / Error Handling: `pushWorktreeBranch` trên nhánh `main` trả về `success: false`.

```diff
--- a/test/skills/worktreeRunner.test.ts
+++ b/test/skills/worktreeRunner.test.ts
@@ -7,6 +7,7 @@ import { afterEach, describe, expect, it } from 'vitest';
 
 import {
     mergeWorktreeBack,
+    pushWorktreeBranch,
     recommendApplyMode,
     resolveWorktreePath,
 } from '../../assets/agents/skills/only-one-apply/scripts/worktree-runner.js';
@@ -34,6 +35,24 @@ describe('Worktree Runner Invariants', () => {
         expect(recommendApplyMode({ fileCount: 6, waveCount: 3, isDirtyTree: false, isBreakingOrLargeRefactor: true })).toBe(
             'worktree-no-merge',
         );
+        expect(recommendApplyMode({ fileCount: 2, waveCount: 1, isDirtyTree: false, preferPrWorkflow: true })).toBe('worktree-no-merge');
+    });
+
+    it('blocks pushWorktreeBranch on protected branch', () => {
+        const repoDir = mkdtempSync(join(tmpdir(), 'only-one-wt-push-'));
+        tempDirs.push(repoDir);
+        execSync('git init -b main', { cwd: repoDir, stdio: 'pipe' });
+        execSync('git config user.email "test@only-one.dev"', { cwd: repoDir, stdio: 'pipe' });
+        execSync('git config user.name "Test"', { cwd: repoDir, stdio: 'pipe' });
+        writeFileSync(join(repoDir, 'README.md'), 'init\n', 'utf8');
+        execSync('git add . && git commit -m "init"', { cwd: repoDir, stdio: 'pipe' });
+
+        const res = pushWorktreeBranch({
+            projectDir: repoDir,
+            slug: 'demo-task',
+            worktreePath: repoDir,
+        });
+        expect(res.success).toBe(false);
+        expect(res.error).toContain('protected branch');
     });
 
     it('aborts mergeWorktreeBack safely without deleting worktree when root is dirty', () => {
```

### 4. `[NEW]` `test/skills/listWorktreePrTasks.test.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `1 (Track QA)`
- **Context**: Viết unit test kiểm tra quét lọc chỉ các task `worktree-no-merge` chưa xong và chia batch song song không trùng file.
- **Target Symbols / AST Seams**: `describe('only-one-apply listWorktreePrTasks')`.
- **Invariants**: Mọi temp directory tạo bằng `mkdtempSync` phải được xóa trong `afterEach`.
- **Depends On**: None.

> **Action**: Thêm test kiểm tra lọc đúng `apply_mode: worktree-no-merge`, bỏ qua `current-branch`/`done`, và tách batch cho các task trùng file.

**Test Matrix**
- [ ] Happy Path: Chỉ trả về các task `worktree-no-merge` ở trạng thái chưa xong.
- [ ] Boundary / Edge Cases: Hai task trùng file bị tách sang 2 batch khác nhau trong `safeParallelBatches`.
- [ ] Failure / Error Handling: Thư mục `only-one/tasks/` không tồn tại trả về `total: 0`, `tasks: []`, `safeParallelBatches: []`.

```diff
--- /dev/null
+++ b/test/skills/listWorktreePrTasks.test.ts
@@ -0,0 +1,73 @@
+import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
+import { tmpdir } from 'node:os';
+import { join } from 'node:path';
+
+import { listWorktreePrTasks } from '@assets/skills/only-one-teamwork/scripts/list-worktree-pr-tasks.js';
+import { afterEach, describe, expect, it } from 'vitest';
+
+function writePlan(
+    tasksRoot: string,
+    folder: string,
+    status: string,
+    applyMode: string,
+    files: string[],
+    dependsOn: string[] = [],
+): void {
+    const dir = join(tasksRoot, folder);
+    mkdirSync(dir, { recursive: true });
+    const fileBlocks = files.map((file, idx) => `### ${idx + 1}. \`[MODIFY]\` \`${file}\``);
+    writeFileSync(
+        join(dir, 'plan.md'),
+        [
+            '---',
+            `status: ${status}`,
+            `slug: ${folder.replace(/^\d{12}-/, '')}`,
+            `apply_mode: ${applyMode}`,
+            `depends_on: [${dependsOn.join(', ')}]`,
+            '---',
+            ...fileBlocks,
+        ].join('\n'),
+        'utf8',
+    );
+}
+
+describe('only-one-apply listWorktreePrTasks', () => {
+    const tempDirs: string[] = [];
+
+    afterEach(() => {
+        for (const dir of tempDirs.splice(0)) {
+            rmSync(dir, { force: true, recursive: true });
+        }
+    });
+
+    it('returns empty result when tasks directory does not exist', () => {
+        const root = mkdtempSync(join(tmpdir(), 'only-one-wt-list-'));
+        tempDirs.push(root);
+
+        const res = listWorktreePrTasks(join(root, 'missing-tasks'));
+        expect(res.total).toBe(0);
+        expect(res.tasks).toEqual([]);
+        expect(res.overlappingPairs).toEqual([]);
+        expect(res.safeParallelBatches).toEqual([]);
+    });
+
+    it('filters only active worktree-no-merge tasks and separates overlapping files into sequential batches', () => {
+        const root = mkdtempSync(join(tmpdir(), 'only-one-wt-list-'));
+        tempDirs.push(root);
+
+        writePlan(root, '202612201000-auth-api', 'planned', 'worktree-no-merge', ['src/auth.ts']);
+        writePlan(root, '202612201100-billing-ui', 'planned', 'worktree-no-merge', ['src/billing.ts']);
+        writePlan(root, '202612201200-auth-guard', 'in-progress', 'worktree-no-merge', ['src/auth.ts']);
+        writePlan(root, '202612201300-local-fix', 'planned', 'current-branch', ['src/local.ts']);
+        writePlan(root, '202612191000-old-pr', 'done', 'worktree-no-merge', ['src/old.ts']);
+
+        const res = listWorktreePrTasks(root);
+        expect(res.total).toBe(3);
+        expect(res.tasks.map((t) => t.folder)).toEqual([
+            '202612201000-auth-api',
+            '202612201100-billing-ui',
+            '202612201200-auth-guard',
+        ]);
+        expect(res.overlappingPairs).toEqual([
+            { file: 'src/auth.ts', tasks: ['202612201000-auth-api', '202612201200-auth-guard'] },
+        ]);
+        expect(res.safeParallelBatches).toEqual([
+            ['202612201000-auth-api', '202612201100-billing-ui'],
+            ['202612201200-auth-guard'],
+        ]);
+        expect(res.blockedTasks).toEqual([]);
+    });
+
+    it('holds tasks with unfinished depends_on in blockedTasks', () => {
+        const root = mkdtempSync(join(tmpdir(), 'only-one-wt-list-'));
+        tempDirs.push(root);
+
+        writePlan(root, '202612201000-auth-api', 'planned', 'worktree-no-merge', ['src/auth.ts']);
+        writePlan(root, '202612201100-auth-middleware', 'planned', 'worktree-no-merge', ['src/mw.ts'], ['auth-api']);
+        writePlan(root, '202612191000-base-config', 'done', 'worktree-no-merge', ['src/cfg.ts']);
+        writePlan(root, '202612201200-feature-x', 'planned', 'worktree-no-merge', ['src/x.ts'], ['base-config']);
+
+        const res = listWorktreePrTasks(root);
+        expect(res.blockedTasks).toEqual([{ folder: '202612201100-auth-middleware', waitingFor: ['auth-api'] }]);
+        expect(res.safeParallelBatches).toEqual([['202612201000-auth-api', '202612201200-feature-x']]);
+    });
+});
```

### 5. `[NEW]` `assets/agents/skills/only-one-plan/scripts/check-task-overlaps.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Context**: Chưa có script quét trùng lặp file hoặc chủ đề giữa các task đang chờ trong `only-one/tasks/`.
- **Target Symbols / AST Seams**: `checkTaskOverlaps`, `OverlapCheckResult`, `extractPlannedFiles`.
- **Invariants**: Tái sử dụng `stripFencedCodeBlocks` từ `check-scope-alignment.ts`; chỉ kiểm tra task chưa hoàn tất.
- **Depends On**: Task 1 (`test/skills/checkTaskOverlaps.test.ts`).

> **Action**: Tạo script quét trùng lặp file (`fileOverlaps`), chủ đề (`topicOverlaps`), và gợi ý 3 hướng (`suggestions`).

```diff
--- /dev/null
+++ b/assets/agents/skills/only-one-plan/scripts/check-task-overlaps.ts
@@ -0,0 +1,152 @@
+import { existsSync, readdirSync, readFileSync } from 'node:fs';
+import { join, resolve } from 'node:path';
+
+import { stripFencedCodeBlocks } from '../../only-one-apply/scripts/check-scope-alignment.js';
+
+const INACTIVE_STATUSES = new Set(['done', 'fixed', 'archived', 'cancelled']);
+const STOP_WORDS = new Set(['the', 'and', 'for', 'with', 'add', 'fix', 'update', 'task', 'plan', 'concept']);
+const TASK_BLOCK_REGEX = /^### \d+\.\s*`?\[(NEW|MODIFY|DELETE|RENAME)\]`?\s*`?([^`\r\n]+)`?/gm;
+const TOPIC_JACCARD_THRESHOLD = 0.5;
+
+export type OverlapSuggestion = 'merge' | 'sequence' | 'continue';
+
+export interface TaskSummary {
+    folder: string;
+    slug: string;
+    status: string;
+    files: string[];
+    tokens: string[];
+}
+
+export interface FileOverlap {
+    file: string;
+    tasks: string[];
+}
+
+export interface TopicOverlap {
+    tasks: [string, string];
+    similarity: number;
+    sharedTokens: string[];
+}
+
+export interface OverlapCheckResult {
+    hasOverlap: boolean;
+    checkedTasks: number;
+    fileOverlaps: FileOverlap[];
+    topicOverlaps: TopicOverlap[];
+    suggestions: OverlapSuggestion[];
+}
+
+function normalizePath(rawPath: string): string {
+    return rawPath.trim().replace(/\\/g, '/').replace(/^\.\//, '');
+}
+
+export function parseStatus(content: string): string {
+    const match = content.match(/^---\s*[\r\n]+([\s\S]*?)[\r\n]+---/);
+    if (!match) return 'concept';
+    const statusMatch = match[1].match(/^status:\s*([^\r\n#]+)/m);
+    return statusMatch ? statusMatch[1].trim().toLowerCase() : 'planned';
+}
+
+export function parseSlug(folder: string, content: string): string {
+    const match = content.match(/^---\s*[\r\n]+([\s\S]*?)[\r\n]+---/);
+    if (match) {
+        const slugMatch = match[1].match(/^slug:\s*([^\r\n#]+)/m);
+        if (slugMatch) return slugMatch[1].trim().toLowerCase();
+    }
+    return folder.replace(/^\d{12}-/, '').toLowerCase();
+}
+
+function tokenize(text: string): string[] {
+    const raw = text
+        .toLowerCase()
+        .split(/[^a-z0-9]+/)
+        .filter((t) => t.length >= 2 && !STOP_WORDS.has(t));
+    return [...new Set(raw)];
+}
+
+export function extractPlannedFiles(planContent: string): string[] {
+    const clean = stripFencedCodeBlocks(planContent);
+    const files = new Set<string>();
+    for (const match of clean.matchAll(TASK_BLOCK_REGEX)) {
+        files.add(normalizePath(match[2]));
+    }
+    return [...files];
+}
+
+export function checkTaskOverlaps(tasksDir = join(process.cwd(), 'only-one/tasks')): OverlapCheckResult {
+    if (!existsSync(tasksDir)) {
+        return { hasOverlap: false, checkedTasks: 0, fileOverlaps: [], topicOverlaps: [], suggestions: [] };
+    }
+
+    const entries = readdirSync(tasksDir, { withFileTypes: true })
+        .filter((entry) => entry.isDirectory())
+        .map((entry) => entry.name)
+        .sort();
+
+    const activeTasks: TaskSummary[] = [];
+    for (const folder of entries) {
+        const planPath = join(tasksDir, folder, 'plan.md');
+        const debugPath = join(tasksDir, folder, 'debug.md');
+        const conceptPath = join(tasksDir, folder, 'concept.md');
+        const execDocPath = existsSync(planPath) ? planPath : existsSync(debugPath) ? debugPath : null;
+        if (!execDocPath && !existsSync(conceptPath)) continue;
+
+        const primaryContent = readFileSync(execDocPath ?? conceptPath, 'utf8');
+        const status = parseStatus(primaryContent);
+        if (INACTIVE_STATUSES.has(status)) continue;
+
+        const slug = parseSlug(folder, primaryContent);
+        const files = execDocPath ? extractPlannedFiles(primaryContent) : [];
+        const tokens = tokenize(slug);
+        activeTasks.push({ folder, slug, status, files, tokens });
+    }
+
+    const fileMap = new Map<string, string[]>();
+    for (const task of activeTasks) {
+        for (const file of task.files) {
+            const list = fileMap.get(file) ?? [];
+            list.push(task.folder);
+            fileMap.set(file, list);
+        }
+    }
+
+    const fileOverlaps: FileOverlap[] = [...fileMap.entries()]
+        .filter(([, tasks]) => tasks.length >= 2)
+        .map(([file, tasks]) => ({ file, tasks: tasks.sort() }))
+        .sort((a, b) => a.file.localeCompare(b.file));
+
+    const topicOverlaps: TopicOverlap[] = [];
+    for (let i = 0; i < activeTasks.length; i++) {
+        for (let j = i + 1; j < activeTasks.length; j++) {
+            const a = activeTasks[i];
+            const b = activeTasks[j];
+            if (a.tokens.length === 0 || b.tokens.length === 0) continue;
+
+            const setB = new Set(b.tokens);
+            const sharedTokens = a.tokens.filter((t) => setB.has(t)).sort();
+            const unionSize = new Set([...a.tokens, ...b.tokens]).size;
+            const similarity = Number((sharedTokens.length / unionSize).toFixed(2));
+            if (similarity >= TOPIC_JACCARD_THRESHOLD) {
+                topicOverlaps.push({ tasks: [a.folder, b.folder], similarity, sharedTokens });
+            }
+        }
+    }
+
+    const hasOverlap = fileOverlaps.length > 0 || topicOverlaps.length > 0;
+    return {
+        hasOverlap,
+        checkedTasks: activeTasks.length,
+        fileOverlaps,
+        topicOverlaps,
+        suggestions: hasOverlap ? ['merge', 'sequence', 'continue'] : [],
+    };
+}
+
+if (process.argv[1] && resolve(process.argv[1]) === resolve(import.meta.filename || '')) {
+    const args = process.argv.slice(2);
+    const strict = args.includes('--strict');
+    const dirArg = args.find((arg) => !arg.startsWith('--'));
+    const result = checkTaskOverlaps(dirArg ? resolve(dirArg) : undefined);
+    console.log(JSON.stringify(result, null, 2));
+    if (strict && result.hasOverlap) process.exit(1);
+}
```

### 6. `[MODIFY]` `assets/agents/skills/only-one-pr-git/scripts/check-git-status.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Context**: `check-git-status.ts` chỉ kiểm tra `process.cwd()` và chưa đối chiếu commit ahead với `baseBranch`.
- **Target Symbols / AST Seams**: `GitPreflightResult`, `checkGitReadiness`.
- **Invariants**: `readyForPr` chỉ `true` khi khác `baseBranch`/`main`/`master`, sạch, và `aheadCommits > 0`.
- **Depends On**: Task 2 (`test/skills/checkGitStatusWorktree.test.ts`).

> **Action**: Bổ sung tham số `baseBranch`, đếm `aheadCommits`, và hỗ trợ CLI `--cwd` / `--base`.

```diff
--- a/assets/agents/skills/only-one-pr-git/scripts/check-git-status.ts
+++ b/assets/agents/skills/only-one-pr-git/scripts/check-git-status.ts
@@ -3,18 +3,27 @@ import { resolve } from 'node:path';
 
 export interface GitPreflightResult {
     branch: string;
+    baseBranch: string;
     isClean: boolean;
     uncommittedFiles: string[];
+    aheadCommits: number;
     unpushedCommits: number;
     readyForPr: boolean;
 }
 
-export function checkGitReadiness(cwd = process.cwd()): GitPreflightResult {
+export function checkGitReadiness(cwd = process.cwd(), baseBranch = 'main'): GitPreflightResult {
     try {
         const branch = execSync('git rev-parse --abbrev-ref HEAD', { cwd, encoding: 'utf8' }).trim();
         const statusOut = execSync('git status --porcelain', { cwd, encoding: 'utf8' }).trim();
         const uncommittedFiles = statusOut ? statusOut.split('\n').map((l) => l.trim()) : [];
 
+        let aheadCommits = 0;
+        try {
+            const baseCountOut = execSync(`git rev-list --count "${baseBranch}..HEAD"`, { cwd, encoding: 'utf8' }).trim();
+            aheadCommits = parseInt(baseCountOut, 10) || 0;
+        } catch {
+            aheadCommits = 0;
+        }
+
         let unpushedCommits = 0;
         try {
             const aheadOut = execSync(`git rev-list --count @{u}..HEAD`, { cwd, encoding: 'utf8' }).trim();
@@ -25,15 +34,19 @@ export function checkGitReadiness(cwd = process.cwd()): GitPreflightResult {
 
         return {
             branch,
+            baseBranch,
             isClean: uncommittedFiles.length === 0,
             uncommittedFiles,
+            aheadCommits,
             unpushedCommits,
-            readyForPr: branch !== 'main' && branch !== 'master' && uncommittedFiles.length === 0,
+            readyForPr:
+                branch !== baseBranch && branch !== 'main' && branch !== 'master' && uncommittedFiles.length === 0 && aheadCommits > 0,
         };
     } catch {
         return {
             branch: 'unknown',
+            baseBranch,
             isClean: false,
             uncommittedFiles: [],
+            aheadCommits: 0,
             unpushedCommits: 0,
             readyForPr: false,
         };
@@ -41,7 +54,13 @@ export function checkGitReadiness(cwd = process.cwd()): GitPreflightResult {
 }
 
 if (process.argv[1] && resolve(process.argv[1]) === resolve(import.meta.filename || '')) {
-    const result = checkGitReadiness(process.cwd());
+    const args = process.argv.slice(2);
+    const cwdIdx = args.indexOf('--cwd');
+    const baseIdx = args.indexOf('--base');
+    const cwd = cwdIdx !== -1 && args[cwdIdx + 1] ? resolve(args[cwdIdx + 1]) : process.cwd();
+    const baseBranch = baseIdx !== -1 && args[baseIdx + 1] ? args[baseIdx + 1] : 'main';
+
+    const result = checkGitReadiness(cwd, baseBranch);
     console.log(JSON.stringify(result, null, 2));
     if (!result.readyForPr) process.exit(1);
 }
```

### 7. `[MODIFY]` `assets/agents/skills/only-one-apply/scripts/worktree-runner.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Context**: `worktree-runner.ts` chưa có cờ `preferPrWorkflow` và chưa có hàm push nhánh worktree an toàn.
- **Target Symbols / AST Seams**: `RecommendApplyModeInput`, `recommendApplyMode`, `pushWorktreeBranch`.
- **Invariants**: Không bao giờ `--force` push; cấm push trực tiếp từ `main`, `master`, `production`.
- **Depends On**: Task 3 (`test/skills/worktreeRunner.test.ts`).

> **Action**: Bổ sung `preferPrWorkflow` trả về `'worktree-no-merge'` và thêm `pushWorktreeBranch`.

```diff
--- a/assets/agents/skills/only-one-apply/scripts/worktree-runner.ts
+++ b/assets/agents/skills/only-one-apply/scripts/worktree-runner.ts
@@ -18,6 +18,7 @@ export interface RecommendApplyModeInput {
     isDirtyTree: boolean;
     preferWorktree?: boolean;
     isBreakingOrLargeRefactor?: boolean;
+    preferPrWorkflow?: boolean;
 }
 
 export interface MergeWorktreeResult {
@@ -27,8 +28,15 @@ export interface MergeWorktreeResult {
     error?: string;
 }
 
+export interface PushWorktreeResult {
+    success: boolean;
+    branch: string;
+    error?: string;
+}
+
+const PROTECTED_BRANCHES = new Set(['main', 'master', 'production']);
+
 export function recommendApplyMode(input: RecommendApplyModeInput): ApplyMode {
-    if (input.isBreakingOrLargeRefactor) {
+    if (input.isBreakingOrLargeRefactor || input.preferPrWorkflow) {
         return 'worktree-no-merge';
     }
     if (input.preferWorktree) {
@@ -149,6 +157,26 @@ export function mergeWorktreeBack(options: WorktreeOptions & { strategy?: 'no-ff
     }
 }
 
+export function pushWorktreeBranch(
+    options: WorktreeOptions & { remote?: string; worktreePath?: string },
+): PushWorktreeResult {
+    const { projectDir, slug, remote = 'origin', worktreePath = resolveWorktreePath(projectDir, slug) } = options;
+    try {
+        const branch = execSync('git rev-parse --abbrev-ref HEAD', { cwd: worktreePath, encoding: 'utf8' }).trim();
+        if (PROTECTED_BRANCHES.has(branch)) {
+            return {
+                success: false,
+                branch,
+                error: `Refusing to push protected branch '${branch}' from worktree helper.`,
+            };
+        }
+        execSync(`git push -u "${remote}" "${branch}"`, { cwd: worktreePath, stdio: 'pipe' });
+        return { success: true, branch };
+    } catch (err: any) {
+        return { success: false, branch: `task/${slug}`, error: String(err.stderr || err.stdout || err.message || '') };
+    }
+}
+
 export function cleanupWorktree(options: WorktreeOptions): void {
     const { projectDir, slug } = options;
     const worktreePath = resolveWorktreePath(projectDir, slug);
```

### 8. `[MODIFY]` `assets/agents/skills/index.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Context**: `only-one-teamwork` là skill mới nên cần đăng ký vào registry `SKILLS`, đồng thời tăng patch version cho các skill có chỉnh sửa để CLI sync đúng bản mới.
- **Target Symbols / AST Seams**: `SKILLS`.
- **Invariants**: Giữ nguyên thứ tự và metadata khác của toàn bộ skill hiện có.
- **Depends On**: None.

> **Action**: Đăng ký `only-one-teamwork` (`0.0.1`) và tăng patch version cho 5 skill bị chỉnh sửa (`only-one-idea`, `only-one-plan`, `only-one-apply`, `only-one-debug`, `only-one-pr-git`).

```diff
--- a/assets/agents/skills/index.ts
+++ b/assets/agents/skills/index.ts
@@ -295,7 +295,7 @@ export const SKILLS: SkillManifest[] = [
     },
     {
         name: 'only-one-idea',
-        version: '0.0.15',
+        version: '0.0.16',
         description:
             'Clarify business problems, define strict scope boundaries, build domain models, update CONTEXT.md & ADRs, and produce a lean concept.md specification.',
         sourceType: 'local',
@@ -303,7 +303,7 @@ export const SKILLS: SkillManifest[] = [
     },
     {
         name: 'only-one-plan',
-        version: '0.0.18',
+        version: '0.0.19',
         description:
             'Research current code and create a focused, diff-centric implementation plan with Directory Structure, machine-readable File Changes, Unified Diffs, and Verification.',
         sourceType: 'local',
@@ -311,16 +311,24 @@ export const SKILLS: SkillManifest[] = [
     },
     {
         name: 'only-one-apply',
-        version: '0.0.15',
+        version: '0.0.16',
         description:
             'Implement tasks from an approved plan.md, debug.md, or selected findings in review.md with dependency-ordered verification.',
         sourceType: 'local',
         requiredSkills: ['i-have-adhd', 'test-driven-development', 'ponytail'],
     },
+    {
+        name: 'only-one-teamwork',
+        version: '0.0.1',
+        description:
+            'Scan active worktree-no-merge plans, partition disjoint parallel batches, and dispatch Antigravity teamwork workers to run /only-one-apply and auto-open Vietnamese PRs.',
+        sourceType: 'local',
+        requiredSkills: ['only-one-apply', 'only-one-pr-git'],
+    },
     {
         name: 'only-one-debug',
-        version: '0.0.15',
+        version: '0.0.16',
         description:
             'Perform systematic RCA in a three-section debug.md and formulate executable file-centric patch blocks with a red feedback loop.',
         sourceType: 'local',
@@ -340,7 +348,7 @@ export const SKILLS: SkillManifest[] = [
     },
     {
         name: 'only-one-pr-git',
-        version: '0.0.6',
+        version: '0.0.7',
         description: 'Create or update a GitHub PR from the current branch using validated Git state and GitHub MCP.',
         sourceType: 'local',
         requiredMcps: ['github'],
```

### 9. `[NEW]` `assets/agents/skills/only-one-teamwork/scripts/list-worktree-pr-tasks.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `3 (Track Dev)`
- **Context**: Cần script riêng cho `only-one-teamwork` quét lọc task `worktree-no-merge` và chia batch không trùng file.
- **Target Symbols / AST Seams**: `listWorktreePrTasks`, `WorktreePrTaskItem`, `WorktreePrTaskScanResult`.
- **Invariants**: Tái sử dụng `parseStatus`, `parseSlug`, `extractPlannedFiles` từ `check-task-overlaps.ts`; chỉ lấy `apply_mode: worktree-no-merge` chưa hoàn tất.
- **Depends On**: Task 4 (`test/skills/listWorktreePrTasks.test.ts`), Task 5 (`assets/agents/skills/only-one-plan/scripts/check-task-overlaps.ts`).

> **Action**: Tạo script quét lọc `worktree-no-merge`, báo cặp file trùng, và chia `safeParallelBatches`.

```diff
--- /dev/null
+++ b/assets/agents/skills/only-one-teamwork/scripts/list-worktree-pr-tasks.ts
@@ -0,0 +1,105 @@
+import { existsSync, readdirSync, readFileSync } from 'node:fs';
+import { join, resolve } from 'node:path';
+
+import {
+    extractPlannedFiles,
+    type FileOverlap,
+    parseSlug,
+    parseStatus,
+} from '../../only-one-plan/scripts/check-task-overlaps.js';
+
+const ACTIVE_PLAN_STATUSES = new Set(['planned', 'planning', 'in-progress']);
+const TARGET_APPLY_MODE = 'worktree-no-merge';
+
+export interface BlockedTaskItem {
+    folder: string;
+    waitingFor: string[];
+}
+
+export interface WorktreePrTaskItem {
+    folder: string;
+    slug: string;
+    status: string;
+    applyMode: string;
+    planPath: string;
+    dependsOn: string[];
+    files: string[];
+}
+
+export interface WorktreePrTaskScanResult {
+    total: number;
+    tasks: WorktreePrTaskItem[];
+    blockedTasks: BlockedTaskItem[];
+    overlappingPairs: FileOverlap[];
+    safeParallelBatches: string[][];
+}
+
+function parseApplyMode(content: string): string {
+    const match = content.match(/^---\s*[\r\n]+([\s\S]*?)[\r\n]+---/);
+    if (!match) return 'current-branch';
+    const modeMatch = match[1].match(/^apply_mode:\s*([^\r\n#]+)/m);
+    return modeMatch ? modeMatch[1].trim().toLowerCase() : 'current-branch';
+}
+
+function parseDependsOn(content: string): string[] {
+    const match = content.match(/^---\s*[\r\n]+([\s\S]*?)[\r\n]+---/);
+    if (!match) return [];
+    const inlineMatch = match[1].match(/^depends_on:\s*\[([^\]]*)\]/m);
+    if (!inlineMatch) return [];
+    return inlineMatch[1]
+        .split(',')
+        .map((item) => item.trim().replace(/^['"]|['"]$/g, '').toLowerCase())
+        .filter(Boolean);
+}
+
+function buildDisjointBatches(tasks: WorktreePrTaskItem[]): string[][] {
+    const batches: Array<{ folders: string[]; usedFiles: Set<string> }> = [];
+
+    for (const task of tasks) {
+        const targetBatch = batches.find((batch) => task.files.every((file) => !batch.usedFiles.has(file)));
+        if (targetBatch) {
+            targetBatch.folders.push(task.folder);
+            for (const file of task.files) targetBatch.usedFiles.add(file);
+        } else {
+            batches.push({ folders: [task.folder], usedFiles: new Set(task.files) });
+        }
+    }
+
+    return batches.map((batch) => batch.folders);
+}
+
+export function listWorktreePrTasks(tasksDir = join(process.cwd(), 'only-one/tasks')): WorktreePrTaskScanResult {
+    if (!existsSync(tasksDir)) {
+        return { total: 0, tasks: [], blockedTasks: [], overlappingPairs: [], safeParallelBatches: [] };
+    }
+
+    const entries = readdirSync(tasksDir, { withFileTypes: true })
+        .filter((entry) => entry.isDirectory())
+        .map((entry) => entry.name)
+        .sort();
+
+    const statusBySlug = new Map<string, string>();
+    const tasks: WorktreePrTaskItem[] = [];
+    for (const folder of entries) {
+        const planPath = join(tasksDir, folder, 'plan.md');
+        const debugPath = join(tasksDir, folder, 'debug.md');
+        const docFile = existsSync(planPath) ? 'plan.md' : existsSync(debugPath) ? 'debug.md' : null;
+        if (!docFile) continue;
+
+        const content = readFileSync(join(tasksDir, folder, docFile), 'utf8');
+        const status = parseStatus(content);
+        const slug = parseSlug(folder, content);
+        statusBySlug.set(slug, status);
+        statusBySlug.set(folder.toLowerCase(), status);
+
+        const applyMode = parseApplyMode(content);
+        if (!ACTIVE_PLAN_STATUSES.has(status) || applyMode !== TARGET_APPLY_MODE) continue;
+
+        tasks.push({
+            folder,
+            slug,
+            status,
+            applyMode,
+            planPath: `only-one/tasks/${folder}/${docFile}`,
+            dependsOn: parseDependsOn(content),
+            files: extractPlannedFiles(content),
+        });
+    }
+
+    const blockedTasks: BlockedTaskItem[] = [];
+    const readyTasks: WorktreePrTaskItem[] = [];
+    for (const task of tasks) {
+        const waitingFor = task.dependsOn.filter((dep) => {
+            const depStatus = statusBySlug.get(dep);
+            return depStatus !== 'done' && depStatus !== 'fixed';
+        });
+        if (waitingFor.length > 0) {
+            blockedTasks.push({ folder: task.folder, waitingFor });
+        } else {
+            readyTasks.push(task);
+        }
+    }
+
+    const fileMap = new Map<string, string[]>();
+    for (const task of readyTasks) {
+        for (const file of task.files) {
+            const list = fileMap.get(file) ?? [];
+            list.push(task.folder);
+            fileMap.set(file, list);
+        }
+    }
+
+    const overlappingPairs: FileOverlap[] = [...fileMap.entries()]
+        .filter(([, list]) => list.length >= 2)
+        .map(([file, list]) => ({ file, tasks: list.sort() }))
+        .sort((a, b) => a.file.localeCompare(b.file));
+
+    return {
+        total: tasks.length,
+        tasks,
+        blockedTasks,
+        overlappingPairs,
+        safeParallelBatches: buildDisjointBatches(readyTasks),
+    };
+}
+
+if (process.argv[1] && resolve(process.argv[1]) === resolve(import.meta.filename || '')) {
+    const dirArg = process.argv[2];
+    const result = listWorktreePrTasks(dirArg ? resolve(dirArg) : undefined);
+    console.log(JSON.stringify(result, null, 2));
+}
```

### 10. `[NEW]` `assets/agents/skills/only-one-teamwork/SKILL.md`

- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: `4 (Track Dev)`
- **Context**: Tách riêng quy trình điều phối Antigravity `/teamwork` cho các task `worktree-no-merge` để tránh làm phình `only-one-apply`.
- **Target Symbols / AST Seams**: `# Only-One Teamwork`.
- **Invariants**: Chỉ thực thi các task có `apply_mode: worktree-no-merge`; không chạy song song 2 task trùng file; không sửa mã nguồn trên nhánh gốc.
- **Depends On**: Task 8 (`assets/agents/skills/index.ts`), Task 9 (`assets/agents/skills/only-one-teamwork/scripts/list-worktree-pr-tasks.ts`).

> **Action**: Tạo skill `only-one-teamwork` quét `list-worktree-pr-tasks.ts`, chia batch cho Antigravity `/teamwork`, và giao mỗi worker chạy `/only-one-apply` trong worktree riêng.

```diff
--- /dev/null
+++ b/assets/agents/skills/only-one-teamwork/SKILL.md
@@ -0,0 +1,54 @@
+---
+name: only-one-teamwork
+description: Use when scanning active worktree-no-merge plans and dispatching Antigravity teamwork workers in disjoint parallel batches that open Vietnamese PRs.
+---
+
+# Only-One Teamwork (Parallel Worktree & PR Orchestrator)
+
+## Overview
+
+Scan pending tasks configured with `apply_mode: worktree-no-merge`, partition disjoint parallel batches, and dispatch Antigravity `/teamwork` workers to run `/only-one-apply` inside isolated worktree branches.
+
+## Input
+
+```text
+/only-one-teamwork [<tasks-dir>]
+```
+
+## Available Scripts
+
+- **`scripts/list-worktree-pr-tasks.ts`**: Filter active `worktree-no-merge` tasks and compute `safeParallelBatches`.
+  ```bash
+  npx tsx assets/agents/skills/only-one-teamwork/scripts/list-worktree-pr-tasks.ts [<tasks-dir>]
+  ```
+
+## Role
+
+- **Assigned Persona**: **Parallel Release Coordinator**.
+- **Allowed Actions**: Run `list-worktree-pr-tasks.ts`, display batches, dispatch workers to run `/only-one-apply` in isolated worktrees, and summarize `branch` and `pr_url`.
+- **Forbidden Actions**:
+  - 🛑 Never include tasks whose `apply_mode` is not `worktree-no-merge`.
+  - 🛑 Never run two overlapping tasks in parallel (follow `safeParallelBatches` order).
+  - 🛑 Never modify source code directly on the base branch.
+
+## Step-by-Step Protocol
+
+### Step 1 — Scan and Partition Batches
+1. Run `scripts/list-worktree-pr-tasks.ts`.
+2. If `total === 0`: report that no pending `worktree-no-merge` tasks exist and stop.
+3. Display `tasks`, `blockedTasks` (tasks waiting for prior teamwork runs / unfinished `depends_on`), `overlappingPairs` (if any), and `safeParallelBatches`.
+
+### Step 2 — Dispatch Batches via Antigravity `/teamwork`
+1. With each batch in `safeParallelBatches` (run sequentially between batches, in parallel inside a batch):
+   - Assign each task to an isolated worker running `/only-one-apply <planPath> --mode worktree-no-merge` (supports both `plan.md` and `debug.md`).
+   - Each worker operates inside `.worktrees/<slug>`, runs tests until PASS, rebases, pushes safely, invokes `/only-one-pr-git --cwd .worktrees/<slug> --branch main --task <slug> --auto` (Vietnamese PR with `Task Name`), records `branch`/`pr_url`, and removes the local worktree once a valid `pr_url` is returned.
+2. If any worker fails tests, hits a rebase conflict, or fails to open a PR: keep that task's worktree intact and report the error without blocking sibling workers.
+
+### Step 3 — Summary Report
+Output a concise summary table with: `Task Folder`, `Branch`, `PR URL`, and `Worktree Status` (`cleaned` / `kept`).
```

### 11. `[MODIFY]` `assets/agents/skills/only-one-plan/SKILL.md`

- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: `4 (Track Dev)`
- **Context**: `/only-one-plan` chưa bắt buộc quét trùng lặp và chưa nhắc rõ chế độ thực thi do người tạo task tự chọn.
- **Target Symbols / AST Seams**: `## Available Scripts`, `## 4. Review Gate & Next Steps`.
- **Invariants**: Không ép cứng `worktree-no-merge`; giữ nguyên toàn bộ guardrails hiện có.
- **Depends On**: Task 5 (`assets/agents/skills/only-one-plan/scripts/check-task-overlaps.ts`).

> **Action**: Khai báo `check-task-overlaps.ts`, 3 gợi ý xử lý trùng lặp, và quyền tự chọn `apply_mode`.

~~~~diff
--- a/assets/agents/skills/only-one-plan/SKILL.md
+++ b/assets/agents/skills/only-one-plan/SKILL.md
@@ -26,6 +26,10 @@ This skill researches current codebase implementations, evaluates architectural
 - **`scripts/validate-plan.ts`**: Deterministically verifies plan.md sections, diff syntax, and DAG dependencies.
   ```bash
   npx tsx ~/.gemini/config/skills/only-one-plan/scripts/validate-plan.ts <path-to-plan.md>
+  ```
+- **`scripts/check-task-overlaps.ts`**: Scan pending tasks in `only-one/tasks/` and warn about file or topic overlaps without hard-blocking.
+  ```bash
+  npx tsx ~/.gemini/config/skills/only-one-plan/scripts/check-task-overlaps.ts
   ```
 
 ## Role
@@ -174,6 +178,8 @@ Use the canonical 4-section template in `assets/plan-template.md` and verify out
 2. Stop after presenting the plan.
 3. Do not implement project changes before explicit user approval.
 4. **Chọn chế độ Apply (Mặc định `current-branch` + 1 chạm)**:
+   - Run `check-task-overlaps.ts` before finalizing; if overlaps exist, warn with 3 options (`merge`, `sequence`, `continue`) and let the user decide.
+   - Do not hardcode `apply_mode`: keep `current-branch` as the default and let the task creator switch to any of the 4 modes (`worktree-no-merge` opts the task into `/only-one-teamwork` and auto-PR).
    - Đặt mặc định `current-branch` (kèm Baseline Snapshot); hiển thị khối checkbox 4 chế độ (`current-branch`, `worktree-auto-merge`, `worktree-no-merge`, `new-branch`) ngay đầu `plan.md` và trên khung chat để người dùng đổi nếu cần.
    - Xuất 1 khối code duy nhất chỉ chứa đúng dòng lệnh tiếp theo để dễ sao chép:
      ```text
~~~~

### 12. `[MODIFY]` `assets/agents/skills/only-one-apply/SKILL.md`

- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: `4 (Track Dev)`
- **Context**: Step 5b của `/only-one-apply` chưa tự push, chưa handoff `--auto` sang `/only-one-pr-git`, và chưa dọn worktree sau khi có PR URL.
- **Target Symbols / AST Seams**: `### Step 5b — Rebase-First Guard & Cổng Bàn Giao (Worktree Mode)`.
- **Invariants**: Giữ `only-one-apply` gọn nhẹ (việc quét batch teamwork nằm ở `only-one-teamwork`); chỉ dọn worktree sau khi đã nhận được `pr_url` hợp lệ.
- **Depends On**: Task 7 (`assets/agents/skills/only-one-apply/scripts/worktree-runner.ts`).

> **Action**: Cập nhật Step 5b để tự push, handoff `/only-one-pr-git --auto --task <slug>`, lưu `branch`/`pr_url`, rồi dọn worktree ngay.

```diff
--- a/assets/agents/skills/only-one-apply/SKILL.md
+++ b/assets/agents/skills/only-one-apply/SKILL.md
@@ -249,7 +249,12 @@ Main Agent directly executes task blocks in sequence adhering strictly to `Depen
    - Nếu xảy ra xung đột: Kích hoạt `/only-one-conflict` giải quyết ngay trong worktree.
 2. Hoàn tất theo `apply_mode`:
    - `worktree-auto-merge`: Gọi `mergeWorktreeBack` (mặc định `--no-ff`); nếu nhánh gốc dirty hoặc conflict, giữ nguyên worktree và báo bàn giao `/only-one-conflict`.
-   - `worktree-no-merge`: Giữ nguyên nhánh `task/<slug>` và worktree để người dùng review hoặc chạy `/only-one-pr-git`.
+   - `worktree-no-merge`:
+     1. Call `pushWorktreeBranch` to push `task/<slug>` safely (no `--force`, protected branches blocked).
+     2. Automatically hand off to `/only-one-pr-git --cwd .worktrees/<slug> --branch main --task <slug> --auto` to open a real Vietnamese PR containing `Task Name` (skip confirmation only during this automated handoff).
+     3. Record `branch` and `pr_url` in `plan.md` frontmatter via a single `edit_file` call at close-out.
+     4. Call `cleanupWorktree` only after receiving a valid `pr_url` (keep the remote branch); on failure, keep the local worktree and report the reason.
    - `current-branch` / `new-branch`: Giữ nguyên thay đổi tại nhánh hiện tại; baseline đã tự động dọn bởi `close-out.ts`.
 
 3. **In-Chat Walkthrough Presentation (Zero walkthrough.md File Creation)**:
```

### 13. `[MODIFY]` `assets/agents/skills/only-one-pr-git/SKILL.md`

- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: `4 (Track Dev)`
- **Context**: `/only-one-pr-git` đang ép PR body tiếng Anh, chưa hỗ trợ `--cwd`/`--task`/`--auto`, và chưa bắt buộc ghi task name.
- **Target Symbols / AST Seams**: `## Input`, `## Available Scripts`, `### Step 1`, `### Step 2`, `### Step 3`, `## Guardrails`.
- **Invariants**: Giữ cổng xác nhận khi chạy độc lập; chỉ bỏ qua hỏi xác nhận khi có `--auto` từ handoff `/only-one-apply`.
- **Depends On**: Task 6 (`assets/agents/skills/only-one-pr-git/scripts/check-git-status.ts`).

> **Action**: Thêm `--cwd`, `--task`, `--auto`, đổi PR sang tiếng Việt và bắt buộc ghi `task name` trên PR.

```diff
--- a/assets/agents/skills/only-one-pr-git/SKILL.md
+++ b/assets/agents/skills/only-one-pr-git/SKILL.md
@@ -12,17 +12,20 @@ This skill prepares, validates, and publishes GitHub pull requests from local br
 ## Input
 
 ```text
-/only-one-pr-git [--branch <base-branch>] [--tag <conventional-type>]
+/only-one-pr-git [--branch <base-branch>] [--tag <conventional-type>] [--cwd <worktree-path>] [--task <task-name>] [--auto]
 ```
 
 - `--branch`: Base branch. Default: `main`.
 - `--tag`: Conventional Commit type. Default: `feat`.
+- `--cwd`: Target repository or `.worktrees/<slug>` path. Default: current working directory.
+- `--task`: Task name (`<slug>` or task folder) recorded in the PR body for traceability.
+- `--auto`: Used when handed off from `/only-one-apply` (`worktree-no-merge`) to create/update the PR immediately after tests and preflight checks pass.
 - Supported tags: `feat`, `fix`, `refactor`, `style`, `chore`, `docs`, `test`, `perf`, `ci`, `build`.
 
 ## Available Scripts
 
 - **`scripts/check-git-status.ts`**: Deterministically checks branch readiness, uncommitted files, and unpushed commits.
   ```bash
-  npx tsx assets/agents/skills/only-one-pr-git/scripts/check-git-status.ts
+  npx tsx assets/agents/skills/only-one-pr-git/scripts/check-git-status.ts [--cwd <path>] [--base <base-branch>]
   ```
 
 ## Role
@@ -52,21 +55,21 @@ Validate Git state via `scripts/check-git-status.ts` and create or update a GitH
 
 ### Step 1 — Git Preflight Checks
 
-1. Run `scripts/check-git-status.ts` to deterministically verify git readiness.
+1. Run `scripts/check-git-status.ts --cwd <cwd> --base <base-branch>` to deterministically verify git readiness.
 2. Verify current branch differs from `<base-branch>`.
 3. Check working tree state has no uncommitted files.
 4. Ensure source branch has commits or diff against `<base-branch>`.
 
 ### Step 2 — Draft PR Title and Description
 
-1. Title: `<tag>: <imperative summary in English>`.
-2. English PR body MUST use the exact Markdown structure from `assets/pr-template.md`.
-3. Display title, base branch, body, and concise Vietnamese summary for user review in chat.
+1. Title: `<tag>: <imperative summary in Vietnamese>`.
+2. PR body MUST be written in **Vietnamese** following the exact Markdown structure from `assets/pr-template.md` (keep code symbols, commands, and file paths in English).
+3. Always record **Task Name** (`--task` or inferred from branch `task/<slug>`) in the PR `Task` section.
 
 ### Step 3 — Confirmation & GitHub Mutation
 
-1. Request explicit confirmation before GitHub MCP mutation.
+1. When invoked standalone (without `--auto`), request explicit confirmation before GitHub MCP mutation. When invoked with `--auto` from `/only-one-apply` and `readyForPr: true`, create or update the real PR immediately.
 2. Check existing open PR for branch.
 3. Update existing PR or create new PR through GitHub MCP.
 4. Output final PR URL and status.
@@ -84,8 +87,8 @@ Validate Git state via `scripts/check-git-status.ts` and create or update a GitH
 
 ## Guardrails
 
-- Never call GitHub mutation tools before explicit user confirmation.
-- Never write Vietnamese into GitHub PR body.
+- When invoked standalone without `--auto`, never call GitHub mutation tools before explicit user confirmation.
+- Always write PR title summary and PR body in Vietnamese, keeping Conventional Commit tags, symbols, commands, and paths in English.
 - Do not commit, push, or delete branches during this workflow.
 - If GitHub MCP is unavailable, stop and instruct the user to run `only-one init mcp github`.
```

### 14. `[MODIFY]` `assets/agents/skills/only-one-pr-git/assets/pr-template.md`

- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: `4 (Track Dev)`
- **Context**: `pr-template.md` đang cấm tiếng Việt và chưa có mục `Task` để ghi nhận `task name`.
- **Target Symbols / AST Seams**: `# Pull Request Template`.
- **Invariants**: Mọi PR tạo qua `/only-one-pr-git` phải có `Task Name` rõ ràng để truy vết hai chiều với `only-one/tasks/`.
- **Depends On**: Task 6 (`assets/agents/skills/only-one-pr-git/scripts/check-git-status.ts`).

> **Action**: Chuyển template PR sang tiếng Việt và bổ sung mục `📌 Task` bắt buộc.

```diff
--- a/assets/agents/skills/only-one-pr-git/assets/pr-template.md
+++ b/assets/agents/skills/only-one-pr-git/assets/pr-template.md
@@ -1,33 +1,33 @@
 # Pull Request Template
 
-The GitHub PR body MUST be English only and MUST use this exact Markdown structure. Write `N/A` for items that do not apply.
+Nội dung PR trên GitHub PHẢI viết bằng **tiếng Việt** (giữ nguyên tên code symbol, command, và file path bằng tiếng Anh) và PHẢI tuân thủ đúng cấu trúc Markdown dưới đây. Ghi `N/A` cho mục không áp dụng.
 
-## 🎯 Objective
-- (Briefly summarize the new feature, bug fix, or purpose)
-- (Explain WHY this change is necessary)
+## 📌 Task
+- **Task Name:** `<slug hoặc tên thư mục task>`
+- **Branch:** `<tên nhánh nguồn>`
 
-## 🔗 Related Issues
-- Closes # (Extract Issue/Ticket ID from current branch if possible, otherwise `N/A`)
+## 🎯 Mục tiêu
+- (Tóm tắt ngắn gọn tính năng mới, lỗi cần sửa, hoặc mục đích thay đổi)
+- (Giải thích TẠI SAO thay đổi này là cần thiết)
 
-## 🛠️ Technical Changes
-- (List the main changes in logic, components, or file structure)
-- (Briefly explain complex code or important design decisions)
+## 🛠️ Thay đổi kỹ thuật
+- (Liệt kê các thay đổi chính về logic, component, hoặc cấu trúc file)
+- (Giải thích ngắn gọn các đoạn phức tạp hoặc quyết định thiết kế quan trọng)
 
-## ⚠️ Impact & Environment
-- **New Dependencies:** (List packages added to package manifests, or `None`)
-- **Environment Variables:** (List `.env` changes, or `None`)
-- **Database Changes:** (List schema/migration changes, or `None`)
+## ⚠️ Ảnh hưởng & Môi trường
+- **Dependencies mới:** (Liệt kê package mới thêm, hoặc `Không`)
+- **Biến môi trường:** (Liệt kê thay đổi `.env`, hoặc `Không`)
+- **Thay đổi Database:** (Liệt kê schema/migration, hoặc `Không`)
 
-## 📋 Test Cases Coverage
-- **Happy Paths:** (List scenarios where everything works perfectly)
-- **Edge/Negative Cases:** (List validation, error handling, or boundary cases)
+## 📋 Phạm vi kiểm thử
+- **Happy Paths:** (Liệt kê các kịch bản chính chạy đúng)
+- **Edge / Negative Cases:** (Liệt kê kịch bản biên, validate, hoặc xử lý lỗi)
 
-## 🧪 How to test
-- (Provide step-by-step local testing instructions)
+## 🧪 Cách kiểm thử
+- (Hướng dẫn các bước kiểm thử local)
 
 ## 📸 Screenshots
-- *Please drag and drop screenshots or video recordings here if there are UI changes.*
+- *Kéo thả ảnh chụp màn hình hoặc video vào đây nếu có thay đổi UI.*
```

### 15. `[MODIFY]` `assets/agents/skills/only-one-idea/assets/concept-template.md`

- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: `4 (Track Dev)`
- **Context**: `concept-template.md` chưa có trường hiển thị phụ thuộc `depends_on` giữa các task.
- **Target Symbols / AST Seams**: YAML frontmatter & header.
- **Invariants**: Giữ nguyên toàn bộ 4 section hiện có của template.
- **Depends On**: None.

> **Action**: Thêm `depends_on: []` trong frontmatter và dòng hiển thị phụ thuộc ngay dưới tiêu đề.

```diff
--- a/assets/agents/skills/only-one-idea/assets/concept-template.md
+++ b/assets/agents/skills/only-one-idea/assets/concept-template.md
@@ -2,9 +2,12 @@
 slug: {{slug}}
 created_at: {{created_at}}
 status: concept
+depends_on: []
 ---
 
 # Concept: {{title}}
+
+> **Phụ thuộc (`depends_on`)**: Không *(nếu phụ thuộc task khác, ghi `depends_on: [<slug>]` để đợi đợt teamwork trước xong)*
 
 ## 1. Problem & Goal
```

### 16. `[MODIFY]` `assets/agents/skills/only-one-plan/assets/plan-template.md`

- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: `4 (Track Dev)`
- **Context**: `plan-template.md` chưa có trường hiển thị phụ thuộc `depends_on` giữa các task.
- **Target Symbols / AST Seams**: YAML frontmatter & header.
- **Invariants**: Giữ nguyên toàn bộ 4 section và checkbox 4 chế độ `apply_mode`.
- **Depends On**: None.

> **Action**: Thêm `depends_on: []` trong frontmatter và dòng hiển thị phụ thuộc ngay cạnh `apply_mode`.

```diff
--- a/assets/agents/skills/only-one-plan/assets/plan-template.md
+++ b/assets/agents/skills/only-one-plan/assets/plan-template.md
@@ -7,10 +7,13 @@ completed_at: ~
 pr_url: ~
 branch: ~
 apply_mode: current-branch | worktree-auto-merge | worktree-no-merge | new-branch
+depends_on: []
 ---
 
 # Plan: {{title}}
 
+> **Phụ thuộc (`depends_on`)**: Không *(nếu phụ thuộc task khác, ghi `depends_on: [<slug>]` để đợi đợt teamwork trước xong)*
+>
 > **Chế độ Apply (`apply_mode`)**: `{{apply_mode}}` *(Gợi ý mặc định)*
 > - [ ] `current-branch` — Apply trực tiếp trên nhánh hiện tại (dùng Baseline Snapshot)
 > - [ ] `worktree-auto-merge` — Worktree riêng + tự động merge và dọn khi 100% test PASS
```

### 17. `[MODIFY]` `assets/agents/skills/only-one-debug/assets/debug-template.md`

- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: `4 (Track Dev)`
- **Context**: `debug-template.md` chưa có `apply_mode`, `depends_on`, `branch`, `pr_url` để đồng bộ với luồng worktree, teamwork, và PR.
- **Target Symbols / AST Seams**: YAML frontmatter & header.
- **Invariants**: Giữ nguyên toàn bộ 4 section chẩn đoán hiện có của `debug.md`.
- **Depends On**: None.

> **Action**: Thêm `pr_url`, `branch`, `apply_mode`, `depends_on` và khối hiển thị phụ thuộc / chế độ Apply.

```diff
--- a/assets/agents/skills/only-one-debug/assets/debug-template.md
+++ b/assets/agents/skills/only-one-debug/assets/debug-template.md
@@ -5,10 +5,22 @@ created_at: <ISO-8601>
 started_at: <YYYY-MM-DD HH:mm:ss>
 completed_at: ~
 reproduction_test: <Command or test path>
+pr_url: ~
+branch: ~
+apply_mode: current-branch | worktree-auto-merge | worktree-no-merge | new-branch
+depends_on: []
 ---
 
 # Debug: <Defect / Issue Name>
 
+> **Phụ thuộc (`depends_on`)**: Không *(nếu phụ thuộc task khác, ghi `depends_on: [<slug>]` để đợi đợt teamwork trước xong)*
+>
+> **Chế độ Apply (`apply_mode`)**: `current-branch` *(Mặc định; người tạo task tự đổi nếu cần)*
+> - [x] `current-branch` — Apply trực tiếp trên nhánh hiện tại (dùng Baseline Snapshot)
+> - [ ] `worktree-auto-merge` — Worktree riêng + tự động merge và dọn khi 100% test PASS
+> - [ ] `worktree-no-merge` — Worktree riêng + tự động mở PR tiếng Việt + ghi `task name` + dọn worktree khi có PR URL
+> - [ ] `new-branch` — Tạo nhánh `task/<slug>` ngay tại chỗ (không nhân đôi worktree)
+
 ## Section 1. Diagnosis & Directory Structure Changes
```

### 18. `[MODIFY]` `assets/agents/skills/only-one-debug/SKILL.md`

- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: `4 (Track Dev)`
- **Context**: `only-one-debug/SKILL.md` chưa nhắc chạy `check-task-overlaps.ts` và chưa mô tả tùy chọn `apply_mode` / `depends_on` cho `debug.md`.
- **Target Symbols / AST Seams**: `## Available Scripts`, `### Step 0 — Initialize debug.md`.
- **Invariants**: Nội dung `SKILL.md` viết 100% tiếng Anh; mặc định `apply_mode` vẫn là `current-branch`.
- **Depends On**: Task 5 (`assets/agents/skills/only-one-plan/scripts/check-task-overlaps.ts`).

> **Action**: Bổ sung tham chiếu `check-task-overlaps.ts` và metadata `apply_mode`/`depends_on` bằng tiếng Anh.

```diff
--- a/assets/agents/skills/only-one-debug/SKILL.md
+++ b/assets/agents/skills/only-one-debug/SKILL.md
@@ -26,6 +26,10 @@ This skill isolates bug triggers, reproduces failures via red feedback loops, an
 - **`scripts/validate-debug.ts`**: Kiểm định cấu trúc 4-section và khối diff trong `debug.md`.
   ```bash
   npx tsx assets/agents/skills/only-one-debug/scripts/validate-debug.ts <path-to-debug.md>
+  ```
+- **`../only-one-plan/scripts/check-task-overlaps.ts`**: Scan pending `plan.md` and `debug.md` tasks for file or topic overlaps without hard-blocking.
+  ```bash
+  npx tsx assets/agents/skills/only-one-plan/scripts/check-task-overlaps.ts
   ```
 
 ## Role
@@ -85,6 +89,7 @@ Reproduce failure, prove mechanical root cause, design the smallest safe patch,
 ### Step 0 — Initialize `debug.md`
 
 1. Create or locate the task folder (`only-one/tasks/<slug>/`).
-2. Initialize frontmatter with `status: diagnosing` and `created_at: <ISO-8601>`.
+2. Initialize frontmatter with `status: diagnosing`, `created_at: <ISO-8601>`, `apply_mode: current-branch` (user may switch to `worktree-no-merge` for `/only-one-teamwork` and auto-PR), and `depends_on: []`.
 3. Read `only-one/INDEX.md` first (< 200 tokens). Match diagnosed subsystem files against `Trigger Globs` to load `only-one/rules/<domain>.md` and referenced `archives/`. Always enforce `only-one/rules/core.md` and `only-one/rules/workflow.md`.
```
