---
status: done
slug: herdr-workspace-board
created_at: 2026-12-23T23:06:02+07:00
started_at: ~
completed_at: 2026-12-23
pr_url: ~
branch: ~
apply_mode: current-branch
depends_on: []
---

# Plan: Herdr Workspace Layout và Only-One Board

> **Phụ thuộc (`depends_on`)**: Không.
>
> **Chế độ Apply (`apply_mode`)**: `current-branch` *(mặc định)*
> - [x] `current-branch` — Apply trực tiếp trên nhánh hiện tại (dùng Baseline Snapshot)
> - [ ] `worktree-auto-merge` — Worktree riêng + tự động merge và dọn khi 100% test PASS
> - [ ] `worktree-no-merge` — Worktree riêng + giữ nguyên nhánh để review / mở PR
> - [ ] `new-branch` — Tạo nhánh `task/<slug>` ngay tại chỗ (không nhân đôi worktree)

## Section 1. Directory Structure Changes

```text
only-one-cli/
├── README.md                                   [MODIFY]
├── assets/agents/herdr/
│   ├── manifest.json                           [NEW]
│   ├── layouts/only-one.json                   [NEW]
│   └── mods/only-one-workspace/
│       ├── mod.json                            [NEW]
│       ├── main.js                             [NEW]
│       ├── model.js                            [NEW]
│       ├── repo.js                             [NEW]
│       └── views/{agents,bar,board,editor,files}.js  [NEW]
├── src/
│   ├── commands/setup/{command.ts [MODIFY], herdr.ts [NEW]}
│   └── core/
│       ├── assets/types.ts                     [MODIFY]
│       └── herdr/{types.ts, sync.ts}           [NEW]
└── test/
    ├── commands/setup/herdr.test.ts            [NEW]
    └── core/herdr/{model.test.ts, sync.test.ts} [NEW]
```

### Patterns to Mirror (Chuẩn tham chiếu từ Codebase)
| Hạng mục | Nguồn mẫu (`path:line`) | Quy ước cần bám theo |
| :--- | :--- | :--- |
| Đồng bộ asset | `src/core/linter/sync.ts:1` | Tách `inspect` (chỉ đọc) và `apply` (ghi) |
| Lockfile | `src/core/assets/lockfile.ts:1` | Ghi version qua `recordInstalledAssetsBatch` với `isGlobal` |
| Lệnh setup | `src/commands/setup/command.ts:1` | Hỗ trợ `--dry-run`, `--json`, `--yes` |
| Test lệnh | `test/commands/setup/linter.test.ts:1` | Dùng thư mục tạm và `deps.stdout` |
| Mod Herdr | `~/.config/herdr-app/mods/files/main.js` | Chỉ dùng màu từ `theme()`; đọc Git với `--no-optional-locks` |

### Quyết định cụ thể hoá từ concept
- **Vị trí asset**: Bộ Herdr nằm trong `assets/agents/herdr/`, đúng ba nhóm asset của CORE-006.
- **Nút File và Git**: Thanh tab của Herdr đã có hai nút này. Thanh Git chỉ vẽ thêm khi người dùng đã tắt chúng.
- **Trạng thái File**: Herdr ghi nhớ panel File theo từng space. Board ghi nhớ chung cho layout.
- **Xoá file**: Nút Xoá nằm trong tab file. Bản này không xoá cả folder.
- **Trạng thái "Đang làm"**: Board đọc `status: in-progress` do `/only-one-apply` ghi.
- **Xung đột khi lưu**: Người dùng chuyển qua lại giữa bản của mình và bản trên đĩa, rồi chọn một bản.

## Section 2. Story Board (User Journey & Feature Scenarios)

### Story 1: Cài bộ Herdr qua CLI [NEW]
- **User Story**: As a người dùng CLI, I want cài layout bằng một lệnh so that tôi không phải sửa cấu hình Herdr.
- **Before**: CLI không biết Herdr.
- **After**: CLI hiện đề xuất, chờ duyệt, cài, kiểm tra và ghi lockfile.
- **Key Scenarios**:
  - *Scenario 1 (Happy Path)*: Given Herdr đã cài, When người dùng duyệt, Then CLI ghi hai mod và một layout.
    - *Serving Files*:
      - `[TEST]` `test/core/herdr/sync.test.ts`
      - `[TEST]` `test/commands/setup/herdr.test.ts`
      - `[NEW]` `src/core/herdr/sync.ts`
      - `[NEW]` `src/commands/setup/herdr.ts`
  - *Scenario 2 (Failure)*: Given mod lỗi khi kiểm tra, When CLI đang cài, Then CLI khôi phục file cũ.
    - *Serving Files*:
      - `[NEW]` `src/core/herdr/sync.ts`

```mermaid
flowchart TD
    Cmd["setup --herdr"] --> Inspect["Đọc cấu hình và lockfile"]
    Inspect --> Approve{"Người dùng duyệt?"}
    Approve -->|"không"| Stop["Dừng, không ghi"]
    Approve -->|"có"| Conflict{"File bị sửa ngoài CLI?"}
    Conflict -->|"có, không có --force"| Stop
    Conflict -->|"không"| Fetch["Tải Better Changes theo commit"]
    Fetch --> Backup["Sao lưu rồi ghi file"]
    Backup --> Check["herdr-app check"]
    Check -->|"lỗi"| Undo["Khôi phục file cũ"]
    Check -->|"đạt"| Lock["Ghi installed.json"]
```

### Story 2: Xem board và trạng thái agent [NEW]
- **User Story**: As a người điều phối, I want thấy task và agent cùng lúc so that tôi biết việc nào đang chờ.
- **Before**: Herdr chỉ hiện agent.
- **After**: Board nhóm task theo trạng thái; sidebar đếm agent theo bốn trạng thái.
- **Key Scenarios**:
  - *Scenario 1 (Happy Path)*: Given dự án có `only-one`, When file đổi, Then board cập nhật trong 2 giây.
    - *Serving Files*:
      - `[TEST]` `test/core/herdr/model.test.ts`
      - `[NEW]` `assets/agents/herdr/mods/only-one-workspace/views/board.js`
      - `[NEW]` `assets/agents/herdr/mods/only-one-workspace/views/agents.js`
  - *Scenario 2 (Edge Case)*: Given dự án chưa có task, When mở board, Then board gợi ý `/only-one-idea`.
    - *Serving Files*:
      - `[NEW]` `assets/agents/herdr/mods/only-one-workspace/views/board.js`

```mermaid
sequenceDiagram
    participant Agent as Agent
    participant Disk as Folder only-one
    participant Board as Board
    actor User as Người dùng
    Agent->>Disk: Ghi plan.md
    Disk-->>Board: watchFolder báo thay đổi
    Board->>Disk: Đọc lại danh sách và status
    Board-->>User: Nhóm task theo trạng thái
```

### Story 3: Duyệt source, sửa và xoá file [NEW]
- **User Story**: As a người dùng Herdr, I want sửa nhanh một file so that tôi không phải mở IDE.
- **Before**: Panel File của Herdr chỉ đọc.
- **After**: Cây source mở file trong tab có Xem, Sửa, Lưu và Xoá.
- **Key Scenarios**:
  - *Scenario 1 (Happy Path)*: Given một file text, When người dùng sửa và lưu, Then file trên đĩa đổi.
    - *Serving Files*:
      - `[TEST]` `test/core/herdr/model.test.ts`
      - `[NEW]` `assets/agents/herdr/mods/only-one-workspace/views/files.js`
      - `[NEW]` `assets/agents/herdr/mods/only-one-workspace/views/editor.js`
  - *Scenario 2 (Failure)*: Given agent vừa đổi cùng file, When người dùng lưu, Then editor dừng và hỏi bản cần giữ.
    - *Serving Files*:
      - `[NEW]` `assets/agents/herdr/mods/only-one-workspace/views/editor.js`

```mermaid
stateDiagram-v2
    [*] --> Saved
    Saved --> Dirty: Sửa nội dung
    Dirty --> Saved: Lưu
    Dirty --> Conflict: File đổi trên đĩa
    Conflict --> Dirty: Giữ bản của tôi
    Conflict --> Saved: Lấy bản trên đĩa
    Saved --> Trashed: Xác nhận xoá
    Dirty --> Trashed: Xác nhận xoá
```

### Story 4: Theo dõi nhánh, pull, push và ẩn/hiện panel [NEW]
- **User Story**: As a người dùng Herdr, I want pull và push bằng một nút so that nhánh luôn đồng bộ an toàn.
- **Before**: Người dùng gõ lệnh Git trong terminal.
- **After**: Thanh Git hiện nhánh, số commit và nút; Herdr tự fetch mỗi 5 phút.
- **Key Scenarios**:
  - *Scenario 1 (Happy Path)*: Given nhánh chậm 2 commit, When người dùng bấm Pull, Then nhánh fast-forward.
    - *Serving Files*:
      - `[TEST]` `test/core/herdr/model.test.ts`
      - `[NEW]` `assets/agents/herdr/mods/only-one-workspace/views/bar.js`
  - *Scenario 2 (Edge Case)*: Given upstream là `main`, When người dùng bấm Push, Then Herdr hỏi xác nhận.
    - *Serving Files*:
      - `[NEW]` `assets/agents/herdr/mods/only-one-workspace/views/bar.js`

```mermaid
flowchart LR
    Click["Bấm Pull hoặc Push"] --> Block{"Có lý do chặn?"}
    Block -->|"có"| Reason["Hiện lý do"]
    Block -->|"không"| Risk{"Agent đang chạy hoặc nhánh chính?"}
    Risk -->|"có"| Ask["Hỏi xác nhận"]
    Risk -->|"không"| Verify["Kiểm tra lại nhánh"]
    Ask -->|"đồng ý"| Verify
    Verify --> Git["pull --ff-only hoặc push không force"]
```

## Section 3. Test Cases & Verification Matrix

### 3.1. Test Case Specification Matrix

Mã `AC` theo thứ tự Acceptance Criteria trong `concept.md`.

| Test ID | Concept Ref | Story / Module | Tên Test Case (`it / test`) | Điều kiện / Dữ liệu đầu vào | Kết quả kỳ vọng (Assertions) | Loại test | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :---: |
| `TC-01` | `AC-9` | Story 4 (Happy) | `parses branch, commit counts and file marks from git status` | Output porcelain v2 có tên file chứa dấu cách | Đúng nhánh, ahead 1, behind 2 và năm dấu file | Unit | `[ ]` |
| `TC-02` | `AC-9` | Story 4 (Edge) | `reports a detached HEAD as no branch` | `(detached)` | `branch` là `null` | Unit | `[ ]` |
| `TC-03` | `AC-9` | Story 4 (Failure) | `allows pull only when a fast-forward is possible` | Phân kỳ, thiếu upstream, không có commit mới | Trả về đúng lý do chặn | Unit | `[ ]` |
| `TC-04` | `AC-9` | Story 4 (Failure) | `allows push only when the branch is ahead and not behind` | Nhánh chậm hoặc không có commit | Trả về đúng lý do chặn | Unit | `[ ]` |
| `TC-05` | `AC-9` | Story 4 (Edge) | `recognizes only main and master as main branches` | `feature/main` | Không coi là nhánh chính | Unit | `[ ]` |
| `TC-06` | `AC-3` | Story 3 (Failure) | `rejects unsafe path` | `../secret`, đường dẫn tuyệt đối | `false` | Unit | `[ ]` |
| `TC-07` | `AC-8` | Story 3 (Happy) | `lists folders first and only expands open folders` | Folder thường và folder bị ignore | Đúng thứ tự; folder bị ignore không mở | Unit | `[ ]` |
| `TC-08` | `AC-8` | Story 3 (Edge) | `opens matching folders for a search and reports a cut list` | Từ khoá, giới hạn 1 dòng | Mở folder khớp; `truncated: true` | Unit | `[ ]` |
| `TC-09` | `AC-1` | Story 2 (Happy) | `derives each task state from its documents` | Sáu folder task khác nhau | Đúng trạng thái từng task, archives, rules, index | Unit | `[ ]` |
| `TC-10` | `AC-5` | Story 2 (Happy) | `counts agents for all four states` | Bốn agent | Đếm đúng, trạng thái trống bằng 0 | Unit | `[ ]` |
| `TC-11` | `AC-6` | Story 4 (Edge) | `syncs the side column` | Các tổ hợp ẩn/hiện | Ẩn cột phải khi cả hai panel ẩn | Unit | `[ ]` |
| `TC-12` | `AC-10` | Story 1 (Happy) | `installs, checks both mods and records the lockfile` | Home tạm | Ghi ba mục; layout riêng còn nguyên | Integration | `[ ]` |
| `TC-13` | `AC-10` | Story 1 (Failure) | `refuses to replace a changed file, then backs it up with force` | Layout bị sửa tay | Từ chối; `--force` tạo bản sao lưu | Integration | `[ ]` |
| `TC-14` | `AC-10` | Story 1 (Failure) | `restores the previous files when the Herdr check fails` | `herdr-app check` lỗi | Khôi phục file cũ, lockfile trống | Integration | `[ ]` |
| `TC-15` | `AC-10` | Story 1 (Failure) | `writes nothing when the fetched commit is wrong` | Commit khác manifest | Báo lỗi, không ghi file | Integration | `[ ]` |
| `TC-16` | `AC-10` | Story 1 (Edge) | `removes only recorded items and keeps them in a backup` | Có layout riêng | Giữ layout riêng; bản cũ nằm trong backup | Integration | `[ ]` |
| `TC-17` | `AC-10` | Story 1 (Failure) | `requires --yes when it cannot ask` | Không có prompt | Báo lỗi, không ghi file | Integration | `[ ]` |

`AC-2`, `AC-4`, `AC-7` và phần giao diện của `AC-3` cần Herdr thật. Trial 4, 5 và 6 kiểm tra các mục này.

### 3.2. Runtime Sanity & Trial Execution Steps

Các bước ghi vào Herdr thật cần người dùng đồng ý trước. Dùng repo Git tạm cho Trial 5 và 6.

#### Trial 1: [CLI] Xem trước, không ghi file
- **Lệnh chạy thử**: `npx tsx src/index.ts setup --herdr --dry-run --json`
- **Kết quả kỳ vọng**: Exit code 0; ba mục `ADD`; `~/.config/herdr-app/mods/only-one-workspace` chưa tồn tại.

#### Trial 2: [CLI] Cài thật và kiểm tra mod
- **Lệnh chạy thử**: `npx tsx src/index.ts setup --herdr --yes && herdr-app check ~/.config/herdr-app/mods/only-one-workspace && herdr-app do layout.switch '{"name":"only-one"}' && herdr-app status`
- **Kết quả kỳ vọng**: Exit code 0; `status` không có lỗi layout hoặc mod.

#### Trial 3: [CLI] Chụp màn hình layout
- **Lệnh chạy thử**: `herdr-app shot only-one/tasks/202612232249-herdr-workspace-board/herdr-layout.png`
- **Kết quả kỳ vọng**: Ảnh có tổng số agent, thanh Git, Board và cây source.

#### Trial 4: [Manual] Board và ẩn/hiện
- **Thao tác**: Đổi `status` của một `plan.md` sang `in-progress`. Bấm nút Board, Files. Mở lại Herdr.
- **Kết quả kỳ vọng**: Task sang nhóm "Đang làm" trong 2 giây. Terminal mở rộng khi cả hai panel ẩn. Trạng thái còn nguyên sau khi mở lại.

#### Trial 5: [Manual] Sửa, xung đột và xoá
- **Thao tác**: Sửa một file nhưng chưa lưu. Đổi file đó từ terminal. Bấm Lưu. Sau đó xoá một file nháp.
- **Kết quả kỳ vọng**: Editor báo xung đột và không ghi đè. File nháp nằm trong Thùng rác. File CRLF mở ở chế độ chỉ đọc hoặc giữ nguyên CRLF.

#### Trial 6: [Manual] Pull, push và commit
- **Thao tác**: Dùng một bare repo tạm làm remote. Pull khi chậm commit, push nhánh phụ, push `main`, commit qua panel Git.
- **Kết quả kỳ vọng**: Pull fast-forward. Push `main` hỏi xác nhận. Nhánh phân kỳ hiện lý do và không đổi.

### Automated Test Execution Commands
- `npx vitest run test/core/herdr test/commands/setup`
- `npx tsc -p tsconfig.json --noEmit`
- `npm run lint && npm run format:check` *(sửa lỗi định dạng của file trong plan bằng ESLint và Prettier trước)*
- `npx vitest run`

## Section 4. File Changes

```mermaid
flowchart TB
    subgraph CLI ["only-one-cli"]
        Command["commands/setup/command.ts"] --> Handler["commands/setup/herdr.ts"]
        Handler --> Sync["core/herdr/sync.ts"]
        Sync --> Lockfile["core/assets/lockfile.ts"]
        Sync --> Assets["assets/agents/herdr"]
    end
    subgraph Desktop ["Herdr Desktop"]
        Layout["layouts/only-one.json"] --> Main["only-one-workspace/main.js"]
        Layout --> Changes["better-changes"]
        Main --> Views["views: agents, bar, board, files, editor"]
        Views --> Repo["repo.js"]
        Views --> Model["model.js"]
        Repo --> Model
    end
    Sync -->|"cài sau khi duyệt"| Layout
    Sync -->|"tải theo commit"| Changes
```

### 1. `[NEW]` `test/core/herdr/model.test.ts`

- **Status**: `[ ]`
- **Task Type**: `code`
- **Wave**: `1 (Track QA)`
- **Context**: Test mô tả cách đọc Git, cây thư mục, board và ẩn/hiện panel.
- **Target Symbols / AST Seams**: `describe('Herdr workspace model')`.
- **Invariants**: Test chỉ gọi hàm thuần, không mock Herdr.
- **Depends On**: None.

> **Action**: Thêm test cho các hàm trong `model.js`.

**Test Matrix**
- [ ] Happy Path: Đọc nhánh, số commit, trạng thái task và số agent.
- [ ] Boundary / Edge Cases: Detached HEAD, folder bị ignore, danh sách quá dài.
- [ ] Failure / Error Handling: Nhánh phân kỳ, thiếu upstream, đường dẫn thoát khỏi dự án.

```diff
--- /dev/null
+++ b/test/core/herdr/model.test.ts
@@ -0,0 +1,182 @@
+import { describe, expect, it } from 'vitest';
+
+import {
+    buildBoard,
+    buildTree,
+    changedFolders,
+    countAgents,
+    frontmatterStatus,
+    isMainRef,
+    isSafePath,
+    markdownBody,
+    parseStatus,
+    pullBlock,
+    pushBlock,
+    sideCommand,
+    treeRows,
+} from '../../../assets/agents/herdr/mods/only-one-workspace/model.js';
+
+const HASH = 'a'.repeat(40);
+const changed = (xy: string, path: string) => `1 ${xy} N... 100644 100644 100644 ${HASH} ${HASH} ${path}`;
+const status = (values = {}) => ({ branch: 'dev', upstream: 'origin/dev', ahead: 0, behind: 0, marks: {}, ...values });
+
+describe('Herdr workspace model', () => {
+    it('parses branch, commit counts and file marks from git status', () => {
+        const conflict = `u UU N... 100644 100644 100644 100644 ${HASH} ${HASH} ${HASH} src/both.ts`;
+        const raw = [
+            '# branch.oid ' + HASH,
+            '# branch.head feature/board',
+            '# branch.upstream origin/feature/board',
+            '# branch.ab +1 -2',
+            changed('.M', 'src/a b.ts'),
+            changed('A.', 'src/new.ts'),
+            changed('.D', 'old.ts'),
+            conflict,
+            '? notes.md',
+            '',
+        ].join('\0');
+
+        expect(parseStatus(raw)).toEqual({
+            branch: 'feature/board',
+            upstream: 'origin/feature/board',
+            ahead: 1,
+            behind: 2,
+            marks: { 'src/a b.ts': 'M', 'src/new.ts': 'A', 'old.ts': 'D', 'src/both.ts': 'U', 'notes.md': 'A' },
+        });
+    });
+
+    it('reports a detached HEAD as no branch', () => {
+        expect(parseStatus('# branch.head (detached)\0').branch).toBeNull();
+    });
+
+    it('allows pull only when a fast-forward is possible', () => {
+        expect(pullBlock(status({ behind: 2 }))).toBeNull();
+        expect(pullBlock(status({ ahead: 1, behind: 2 }))).toContain('phân kỳ');
+        expect(pullBlock(status({ upstream: null }))).toContain('upstream');
+        expect(pullBlock(status({ branch: null }))).toContain('detached');
+        expect(pullBlock(status())).toContain('Không có commit mới');
+    });
+
+    it('allows push only when the branch is ahead and not behind', () => {
+        expect(pushBlock(status({ ahead: 1 }))).toBeNull();
+        expect(pushBlock(status({ ahead: 1, behind: 1 }))).toContain('pull trước');
+        expect(pushBlock(status())).toContain('Không có commit');
+    });
+
+    it('recognizes only main and master as main branches', () => {
+        expect(isMainRef('refs/heads/main')).toBe(true);
+        expect(isMainRef('refs/heads/master')).toBe(true);
+        expect(isMainRef('refs/heads/feature/main')).toBe(false);
+    });
+
+    it.each(['', '/etc/passwd', '../secret', 'src/../../secret', 'C:\\x', 'a//b', 'src\\..\\..\\x'])('rejects unsafe path %j', (path) => {
+        expect(isSafePath(path)).toBe(false);
+    });
+
+    it('accepts a nested project path with dots in the name', () => {
+        expect(isSafePath('src/..config/[id].test.ts')).toBe(true);
+    });
+
+    it('lists folders first and only expands open folders', () => {
+        const tree = buildTree(['z.ts', 'src/core/a.ts', 'src/b.ts', 'node_modules/']);
+        expect(treeRows(tree, new Set()).rows.map((row) => row.path)).toEqual(['node_modules', 'src', 'z.ts']);
+        expect(treeRows(tree, new Set(['src'])).rows.map((row) => [row.path, row.depth])).toEqual([
+            ['node_modules', 0],
+            ['src', 0],
+            ['src/core', 1],
+            ['src/b.ts', 1],
+            ['z.ts', 0],
+        ]);
+        expect(treeRows(tree, new Set(['node_modules'])).rows[0]).toMatchObject({ closed: true, expanded: false });
+    });
+
+    it('opens matching folders for a search and reports a cut list', () => {
+        const tree = buildTree(['src/core/alpha.ts', 'src/beta.ts', 'gamma.ts']);
+        expect(treeRows(tree, new Set(), 'ALPHA').rows.map((row) => row.path)).toEqual(['src', 'src/core', 'src/core/alpha.ts']);
+        expect(treeRows(tree, new Set(), '', 1)).toMatchObject({ rows: [{ path: 'src' }], truncated: true });
+    });
+
+    it('marks every parent folder of a changed file', () => {
+        expect([...changedFolders({ 'src/core/a.ts': 'M', 'b.ts': 'A' })]).toEqual(['src', 'src/core']);
+    });
+
+    it('reads status only from front matter', () => {
+        expect(frontmatterStatus('---\nslug: x\nstatus: in-progress\n---\n# T')).toBe('in-progress');
+        expect(frontmatterStatus('# T\nstatus: done')).toBeNull();
+        expect(frontmatterStatus(null)).toBeNull();
+    });
+
+    it('derives each task state from its documents', () => {
+        const task = (name: string, doc: string) => `only-one/tasks/${name}/${doc}`;
+        const active = task('5-active', 'plan.md');
+        const board = buildBoard(
+            [
+                task('1-idea', 'concept.md'),
+                task('2-plan', 'concept.md'),
+                task('2-plan', 'plan.md'),
+                task('3-bug', 'debug.md'),
+                task('4-done', 'plan.md'),
+                task('4-done', 'evidence.md'),
+                active,
+                task('6-odd', 'notes.md'),
+                'only-one/archives/old.md',
+                'only-one/rules/core.md',
+                'only-one/INDEX.md',
+            ],
+            { [active]: 'in-progress' },
+        );
+
+        expect(Object.fromEntries(board.tasks.map((item) => [item.name, item.state]))).toEqual({
+            '1-idea': 'concept',
+            '2-plan': 'planned',
+            '3-bug': 'planned',
+            '4-done': 'verified',
+            '5-active': 'active',
+            '6-odd': 'unknown',
+        });
+        expect(board.archives).toEqual(['only-one/archives/old.md']);
+        expect(board.rules).toEqual(['only-one/rules/core.md']);
+        expect(board.index).toBe('only-one/INDEX.md');
+    });
+
+    it('shows front matter as a code block', () => {
+        expect(markdownBody('---\nslug: x\n---\n\n# T')).toBe('```yaml\nslug: x\n```\n\n\n# T');
+        expect(markdownBody('# T')).toBe('# T');
+    });
+
+    it('counts agents for all four states', () => {
+        const counts = countAgents([{ status: 'working' }, { status: 'blocked' }, { status: 'working' }, { status: 'idle' }]);
+        expect(counts.map((item) => [item.id, item.count])).toEqual([
+            ['working', 2],
+            ['blocked', 1],
+            ['done', 0],
+            ['idle', 1],
+        ]);
+    });
+
+    it.each([
+        [true, true, false, { name: 'layout.hide', args: { id: 'side' } }],
+        [false, true, true, { name: 'layout.show', args: { id: 'side' } }],
+        [true, false, false, null],
+        [true, true, true, null],
+    ])('syncs the side column: board=%s panel=%s side=%s', (board, panel, side, expected) => {
+        const layout = {
+            id: 'root',
+            children: [
+                {
+                    id: 'side',
+                    hidden: side,
+                    children: [
+                        { id: 'board', hidden: board },
+                        { id: 'panel', hidden: panel },
+                    ],
+                },
+            ],
+        };
+        expect(sideCommand(layout)).toEqual(expected);
+    });
+
+    it('ignores a layout without the only-one panels', () => {
+        expect(sideCommand({ id: 'root', children: [] })).toBeNull();
+    });
+});
```

### 2. `[NEW]` `test/core/herdr/sync.test.ts`

- **Status**: `[ ]`
- **Task Type**: `code`
- **Wave**: `1 (Track QA)`
- **Context**: Test mô tả cài đặt, khôi phục và gỡ bỏ trên thư mục tạm.
- **Target Symbols / AST Seams**: `describe('Herdr workspace sync')`.
- **Invariants**: Chỉ thay thế mạng và lệnh `herdr-app`; file trên đĩa là thật.
- **Depends On**: None.

> **Action**: Thêm test cho `applyHerdrSync`, `inspectHerdrSync` và `removeHerdrSync`.

**Test Matrix**
- [ ] Happy Path: Cài ba mục, kiểm tra mod và ghi lockfile.
- [ ] Boundary / Edge Cases: Mod do người dùng tự cài, file đã bị sửa.
- [ ] Failure / Error Handling: Sai commit, mod lỗi, thiếu Herdr.

```diff
--- /dev/null
+++ b/test/core/herdr/sync.test.ts
@@ -0,0 +1,166 @@
+import { existsSync } from 'node:fs';
+import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
+import { tmpdir } from 'node:os';
+import { join } from 'node:path';
+
+import { afterEach, beforeEach, describe, expect, it } from 'vitest';
+
+import { readInstalledLockfile } from '@/core/assets/lockfile.js';
+import { isValidDecimalVersion } from '@/core/assets/version.js';
+import { applyHerdrSync, inspectHerdrSync, loadHerdrManifest, removeHerdrSync } from '@/core/herdr/sync.js';
+import type { HerdrCommandRunner } from '@/core/herdr/types.js';
+
+const MOD = 'mods/only-one-workspace';
+const GIT_MOD = 'mods/better-changes';
+const LAYOUT = 'layouts/only-one.json';
+
+describe('Herdr workspace sync', () => {
+    let homeDir: string;
+    let appHome: string;
+    let checked: string[];
+    let commit: string;
+
+    /** Replaces the network and the Herdr binary only. The files on disk are real. */
+    const run: HerdrCommandRunner = async (command, args) => {
+        if (command !== 'git') {
+            checked.push(args[1]);
+            return '';
+        }
+
+        if (args.includes('checkout')) {
+            const folder = join(args[1], 'better-changes/mods/better-changes');
+            await mkdir(folder, { recursive: true });
+            await writeFile(join(folder, 'mod.json'), JSON.stringify({ place: 'right', version: '2.7.0' }));
+            await writeFile(join(args[1], 'LICENSE'), 'Apache');
+            await writeFile(join(args[1], 'NOTICE'), 'Notice');
+        }
+
+        return args.includes('rev-parse') ? `${commit}\n` : '';
+    };
+
+    const options = (extra = {}) => ({ run, appHome, homeDir, ...extra });
+    const actions = async () => Object.fromEntries((await inspectHerdrSync(options())).items.map((item) => [item.id, item.action]));
+    const lockedIds = async () => Object.keys((await readInstalledLockfile(homeDir, true)).installed.herdr ?? {}).sort();
+
+    beforeEach(async () => {
+        checked = [];
+        homeDir = await mkdtemp(join(tmpdir(), 'only-one-herdr-test-'));
+        appHome = join(homeDir, '.config', 'herdr-app');
+        await mkdir(join(appHome, 'layouts'), { recursive: true });
+        commit = (await loadHerdrManifest()).items.find((item) => item.git)?.git?.commit ?? '';
+    });
+
+    afterEach(async () => {
+        await rm(homeDir, { force: true, recursive: true });
+    });
+
+    it('ships valid versions, a pinned commit and a layout that uses only known mods', async () => {
+        const manifest = await loadHerdrManifest();
+        expect(manifest.items.map((item) => isValidDecimalVersion(item.version))).toEqual([true, true, true]);
+        expect(commit).toMatch(/^[0-9a-f]{40}$/);
+
+        const layout = await readFile(join(process.cwd(), 'assets/agents/herdr', LAYOUT), 'utf-8');
+        const mods = new Set([...layout.matchAll(/"mod": "([^"]+)"/g)].map((match) => match[1]));
+        expect([...mods].sort()).toEqual([
+            'agents',
+            'better-changes',
+            'only-one-workspace',
+            'pane',
+            'spaces',
+            'tabs',
+            'workspace-chrome',
+            'workspace-status',
+        ]);
+    });
+
+    it('proposes every item without writing', async () => {
+        expect(await actions()).toEqual({ [MOD]: 'ADD', [GIT_MOD]: 'ADD', [LAYOUT]: 'ADD' });
+        expect(existsSync(join(appHome, 'mods'))).toBe(false);
+    });
+
+    it('installs, checks both mods and records the lockfile', async () => {
+        await writeFile(join(appHome, 'layouts', 'mine.json'), 'mine');
+        const result = await applyHerdrSync(options());
+
+        expect(result.written).toEqual([MOD, GIT_MOD, LAYOUT]);
+        expect(checked).toEqual([join(appHome, MOD), join(appHome, GIT_MOD)]);
+        expect(existsSync(join(appHome, MOD, 'views', 'board.js'))).toBe(true);
+        expect(await lockedIds()).toEqual([LAYOUT, GIT_MOD, MOD]);
+        expect(await readFile(join(appHome, 'layouts', 'mine.json'), 'utf-8')).toBe('mine');
+        expect(await actions()).toEqual({ [MOD]: 'KEEP', [GIT_MOD]: 'KEEP', [LAYOUT]: 'KEEP' });
+    });
+
+    it('stops the Git mod from docking itself and keeps its license', async () => {
+        await applyHerdrSync(options());
+        expect(JSON.parse(await readFile(join(appHome, GIT_MOD, 'mod.json'), 'utf-8')).place).toBe('none');
+        expect(await readFile(join(appHome, GIT_MOD, 'LICENSE'), 'utf-8')).toBe('Apache');
+    });
+
+    it('refuses to replace a changed file, then backs it up with force', async () => {
+        await applyHerdrSync(options());
+        await writeFile(join(appHome, LAYOUT), 'edited');
+
+        await expect(applyHerdrSync(options())).rejects.toThrow(LAYOUT);
+        expect(await readFile(join(appHome, LAYOUT), 'utf-8')).toBe('edited');
+
+        const result = await applyHerdrSync(options({ force: true }));
+        expect(result.written).toEqual([LAYOUT]);
+        expect(await readFile(join(result.backupDir ?? '', LAYOUT), 'utf-8')).toBe('edited');
+    });
+
+    it('leaves a Better Changes copy that the user installed', async () => {
+        await mkdir(join(appHome, GIT_MOD), { recursive: true });
+        await writeFile(join(appHome, GIT_MOD, 'mod.json'), 'own');
+
+        const result = await applyHerdrSync(options());
+        expect(result.skipped).toEqual([GIT_MOD]);
+        await removeHerdrSync(options());
+        expect(await readFile(join(appHome, GIT_MOD, 'mod.json'), 'utf-8')).toBe('own');
+    });
+
+    it('writes nothing when the fetched commit is wrong', async () => {
+        commit = 'b'.repeat(40);
+        await expect(applyHerdrSync(options())).rejects.toThrow('Unexpected commit');
+        expect(existsSync(join(appHome, 'mods'))).toBe(false);
+        expect(await lockedIds()).toEqual([]);
+    });
+
+    it('restores the previous files when the Herdr check fails', async () => {
+        await writeFile(join(appHome, LAYOUT), 'before');
+        const failing: HerdrCommandRunner = async (command, args) => {
+            if (command !== 'git') throw new Error('mod is broken');
+
+            return run(command, args);
+        };
+
+        await expect(applyHerdrSync(options({ force: true, run: failing }))).rejects.toThrow('mod is broken');
+        expect(await readFile(join(appHome, LAYOUT), 'utf-8')).toBe('before');
+        expect(existsSync(join(appHome, MOD))).toBe(false);
+        expect(await lockedIds()).toEqual([]);
+    });
+
+    it('warns when the herdr-app command is missing', async () => {
+        const missing: HerdrCommandRunner = async (command, args) => {
+            if (command !== 'git') throw Object.assign(new Error('missing'), { code: 'ENOENT' });
+
+            return run(command, args);
+        };
+        const result = await applyHerdrSync(options({ run: missing }));
+        expect(result.warnings).toHaveLength(2);
+    });
+
+    it('fails clearly when Herdr Desktop is absent', async () => {
+        await expect(applyHerdrSync(options({ appHome: join(homeDir, 'none') }))).rejects.toThrow('Herdr Desktop config not found');
+    });
+
+    it('removes only recorded items and keeps them in a backup', async () => {
+        await writeFile(join(appHome, 'layouts', 'mine.json'), 'mine');
+        await applyHerdrSync(options());
+        const result = await removeHerdrSync(options());
+
+        expect(existsSync(join(appHome, MOD))).toBe(false);
+        expect(existsSync(join(result.backupDir ?? '', MOD, 'main.js'))).toBe(true);
+        expect(existsSync(join(appHome, 'layouts', 'mine.json'))).toBe(true);
+        expect(await lockedIds()).toEqual([]);
+    });
+});
```

### 3. `[NEW]` `test/commands/setup/herdr.test.ts`

- **Status**: `[ ]`
- **Task Type**: `code`
- **Wave**: `1 (Track QA)`
- **Context**: Test mô tả cổng phê duyệt của `setup --herdr`.
- **Target Symbols / AST Seams**: `describe('only-one setup --herdr')`.
- **Invariants**: Test dùng thư mục home tạm, không đụng cấu hình thật.
- **Depends On**: None.

> **Action**: Thêm test cho dry-run, xác nhận và hành động không hợp lệ.

**Test Matrix**
- [ ] Happy Path: `--dry-run --json` trả về đề xuất.
- [ ] Boundary / Edge Cases: Người dùng từ chối.
- [ ] Failure / Error Handling: Thiếu `--yes`, hành động lạ.

```diff
--- /dev/null
+++ b/test/commands/setup/herdr.test.ts
@@ -0,0 +1,57 @@
+import { existsSync } from 'node:fs';
+import { mkdtemp, rm } from 'node:fs/promises';
+import { tmpdir } from 'node:os';
+import { join } from 'node:path';
+
+import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
+
+import type { ProgramDeps, PromptDeps } from '@/cli/deps.js';
+import { createSetupCommand } from '@/commands/setup/command.js';
+
+describe('only-one setup --herdr', () => {
+    let appHome: string;
+    let outputs: string[];
+
+    const setup = (args: string[], prompts?: PromptDeps) => {
+        const deps: ProgramDeps = { prompts, env: {}, cwd: appHome, fetcher: fetch, stdout: (line) => outputs.push(line) };
+        return createSetupCommand(deps).parseAsync(['node', 'setup', '--herdr', ...args]);
+    };
+
+    beforeEach(async () => {
+        outputs = [];
+        appHome = await mkdtemp(join(tmpdir(), 'only-one-setup-herdr-'));
+        vi.stubEnv('HERDR_APP_HOME', appHome);
+        vi.stubEnv('HOME', appHome);
+        vi.stubEnv('USERPROFILE', appHome);
+    });
+
+    afterEach(async () => {
+        vi.unstubAllEnvs();
+        await rm(appHome, { force: true, recursive: true });
+    });
+
+    it('prints a JSON proposal and writes nothing with --dry-run', async () => {
+        await setup(['--dry-run', '--json']);
+        const proposal = JSON.parse(outputs.join('\n'));
+
+        expect(proposal).toMatchObject({ appHome, dryRun: true, mode: 'herdr', action: 'install' });
+        expect(proposal.items.map((item: { action: string }) => item.action)).toEqual(['ADD', 'ADD', 'ADD']);
+        expect(existsSync(join(appHome, 'mods'))).toBe(false);
+    });
+
+    it('requires --yes when it cannot ask', async () => {
+        await expect(setup([])).rejects.toThrow('--yes');
+        await expect(setup(['--json'])).rejects.toThrow('--yes');
+        expect(existsSync(join(appHome, 'mods'))).toBe(false);
+    });
+
+    it('changes nothing when the user declines', async () => {
+        await setup([], { confirm: async () => false, input: async () => '' });
+        expect(outputs.at(-1)).toBe('Cancelled. Nothing changed.');
+        expect(existsSync(join(appHome, 'mods'))).toBe(false);
+    });
+
+    it('rejects an unknown action', async () => {
+        await expect(setup(['destroy', '--yes'])).rejects.toThrow("Unknown --herdr action 'destroy'");
+    });
+});
```

### 4. `[NEW]` `assets/agents/herdr/manifest.json`

- **Status**: `[ ]`
- **Task Type**: `non-code`
- **Wave**: `2 (Track Dev)`
- **Context**: Khai báo mod, layout và commit cố định của Better Changes.
- **Target Symbols / AST Seams**: `items[]`.
- **Invariants**: Commit là hash đầy đủ; version theo CORE-004.
- **Depends On**: None.

> **Action**: Tạo manifest cho ba mục cần cài.

**Decision (Ponytail)**: Dùng Better Changes vì mod này đã có stage, commit và diff.

```diff
--- /dev/null
+++ b/assets/agents/herdr/manifest.json
@@ -0,0 +1,19 @@
+{
+    "version": "0.0.1",
+    "testedAppVersion": "0.1.18",
+    "items": [
+        { "id": "mods/only-one-workspace", "version": "0.0.1", "check": true },
+        {
+            "id": "mods/better-changes",
+            "version": "2.7.0",
+            "check": true,
+            "git": {
+                "url": "https://github.com/munza/herdr-mods.git",
+                "commit": "35425e69d48523e8d90cfb7611524b0af8827e24",
+                "path": "better-changes/mods/better-changes",
+                "notices": ["LICENSE", "NOTICE"]
+            }
+        },
+        { "id": "layouts/only-one.json", "version": "0.0.1" }
+    ]
+}
```

### 5. `[NEW]` `assets/agents/herdr/mods/only-one-workspace/mod.json`

- **Status**: `[ ]`
- **Task Type**: `non-code`
- **Wave**: `2 (Track Dev)`
- **Context**: Khai báo mod và hai lệnh ẩn/hiện trong command palette.
- **Target Symbols / AST Seams**: `place`, `palette`.
- **Invariants**: Giữ `place: none` để Herdr không tự gắn mod vào layout khác.
- **Depends On**: None.

> **Action**: Tạo metadata cho mod.

**Decision (Ponytail)**: Dùng palette của Herdr; CLI không sửa `keys.json` của người dùng.

```diff
--- /dev/null
+++ b/assets/agents/herdr/mods/only-one-workspace/mod.json
@@ -0,0 +1,8 @@
+{
+    "place": "none",
+    "title": "Only-One",
+    "palette": [
+        { "title": "Ẩn/hiện Board only-one", "command": "layout.toggle", "args": { "id": "board" }, "words": "board tasks only-one" },
+        { "title": "Ẩn/hiện panel File và Git", "command": "layout.toggle", "args": { "id": "panel" }, "words": "files git only-one" }
+    ]
+}
```

### 6. `[NEW]` `assets/agents/herdr/layouts/only-one.json`

- **Status**: `[ ]`
- **Task Type**: `non-code`
- **Wave**: `2 (Track Dev)`
- **Context**: Layout riêng, dựa trên cấu trúc layout `main` của Herdr.
- **Target Symbols / AST Seams**: Node `side`, `board`, `panel`, `panel-body`.
- **Invariants**: Giữ id `panel`, `panel-body`, `files`, `changes` để nút trên thanh tab hoạt động.
- **Depends On**: None.

> **Action**: Tạo layout gồm agent, terminal, Board, File và Git.

**Decision (Ponytail)**: Dùng lại các mod `spaces`, `agents`, `tabs`, `pane` của Herdr.

```diff
--- /dev/null
+++ b/assets/agents/herdr/layouts/only-one.json
@@ -0,0 +1,120 @@
+{
+    "id": "root",
+    "type": "row",
+    "titlebar": "none",
+    "traffic_lights": [12, 16],
+    "background": "canvas",
+    "terminal_padding": [14, 12],
+    "divider": { "width": 1, "color": "border" },
+    "children": [
+        {
+            "id": "sidebar",
+            "type": "column",
+            "size": { "px": 268 },
+            "min": 44,
+            "max": 480,
+            "background": "chrome",
+            "resizable": false,
+            "children": [
+                { "id": "brand", "type": "block", "size": { "px": 46 }, "window_drag": true, "content": { "mod": "workspace-chrome" } },
+                {
+                    "id": "sidebar-lists",
+                    "type": "column",
+                    "children": [
+                        { "id": "spaces", "type": "block", "size": { "weight": 1 }, "min": 90, "content": { "mod": "spaces" } },
+                        {
+                            "id": "agent-summary",
+                            "type": "block",
+                            "size": { "px": 50 },
+                            "content": { "mod": "only-one-workspace", "props": { "view": "agents" } }
+                        },
+                        { "id": "agents", "type": "block", "size": { "weight": 1 }, "min": 90, "content": { "mod": "agents" } }
+                    ]
+                },
+                {
+                    "id": "sidebar-footer",
+                    "type": "block",
+                    "size": { "px": 69 },
+                    "content": { "mod": "workspace-chrome", "props": { "footer": true } }
+                }
+            ]
+        },
+        {
+            "id": "work",
+            "type": "column",
+            "resizable": false,
+            "children": [
+                { "id": "tabs", "type": "block", "size": { "px": 42 }, "window_drag": true, "content": { "mod": "tabs" } },
+                {
+                    "id": "git-bar",
+                    "type": "block",
+                    "size": { "px": 36 },
+                    "content": { "mod": "only-one-workspace", "props": { "view": "bar" } }
+                },
+                {
+                    "id": "work-body",
+                    "type": "row",
+                    "padding": 8,
+                    "gap": 8,
+                    "children": [
+                        {
+                            "id": "main",
+                            "type": "block",
+                            "content": {
+                                "tab": "active",
+                                "pane": {
+                                    "gap": 8,
+                                    "radius": 10,
+                                    "background": "background",
+                                    "lone": true,
+                                    "border": { "width": 1, "color": "border" },
+                                    "focus": { "width": 1, "color": "accent" },
+                                    "header": { "content": { "mod": "pane" }, "height": 30, "position": "top", "reveal": "always" }
+                                }
+                            }
+                        },
+                        {
+                            "id": "side",
+                            "type": "column",
+                            "size": { "px": 368 },
+                            "min": 280,
+                            "max": 900,
+                            "gap": 8,
+                            "children": [
+                                {
+                                    "id": "board",
+                                    "type": "block",
+                                    "size": { "weight": 1 },
+                                    "min": 120,
+                                    "content": { "mod": "only-one-workspace", "props": { "view": "board" } }
+                                },
+                                {
+                                    "id": "panel",
+                                    "type": "column",
+                                    "size": { "weight": 1 },
+                                    "min": 120,
+                                    "children": [
+                                        {
+                                            "id": "panel-body",
+                                            "type": "stack",
+                                            "active": "files",
+                                            "children": [
+                                                {
+                                                    "id": "files",
+                                                    "type": "block",
+                                                    "content": { "mod": "only-one-workspace", "props": { "view": "files" } }
+                                                },
+                                                { "id": "changes", "type": "block", "content": { "mod": "better-changes" } }
+                                            ]
+                                        }
+                                    ]
+                                }
+                            ]
+                        }
+                    ]
+                },
+                { "id": "status", "type": "block", "size": { "px": 28 }, "content": { "mod": "workspace-status" } }
+            ]
+        }
+    ]
+}
```

### 7. `[NEW]` `assets/agents/herdr/mods/only-one-workspace/model.js`

- **Status**: `[ ]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Context**: Chứa phần đọc dữ liệu và quyết định, tách khỏi Herdr.
- **Target Symbols / AST Seams**: `parseStatus`, `buildTree`, `treeRows`, `buildBoard`, `pullBlock`, `pushBlock`, `sideCommand`.
- **Invariants**: Không import module `herdr` hoặc `gpui`.
- **Depends On**: `test/core/herdr/model.test.ts`.

> **Action**: Viết các hàm thuần đáp ứng test.

**Decision (Ponytail)**: Vitest kiểm tra được hàm thuần mà không cần mở Herdr.

```diff
--- /dev/null
+++ b/assets/agents/herdr/mods/only-one-workspace/model.js
@@ -0,0 +1,178 @@
+// Pure parsing and decisions. No Herdr imports, so Vitest can load this file.
+
+export const TASK_STATES = [
+  { id: "active", label: "Đang làm" },
+  { id: "planned", label: "Đã có kế hoạch" },
+  { id: "concept", label: "Ý tưởng" },
+  { id: "verified", label: "Đã kiểm chứng" },
+  { id: "unknown", label: "Không rõ" },
+];
+
+export const AGENT_STATES = [
+  { id: "working", label: "đang chạy" },
+  { id: "blocked", label: "chờ bạn" },
+  { id: "done", label: "vừa xong" },
+  { id: "idle", label: "rảnh" },
+];
+
+const after = (entry, fields) => entry.split(" ").slice(fields).join(" ");
+
+/** Reads `git status --porcelain=v2 --branch -z --no-renames`. */
+export function parseStatus(raw) {
+  const status = { branch: null, upstream: null, ahead: 0, behind: 0, marks: {} };
+  for (const entry of raw.split("\0")) {
+    if (entry.startsWith("# branch.head ")) {
+      const head = after(entry, 2);
+      status.branch = head === "(detached)" ? null : head;
+    } else if (entry.startsWith("# branch.upstream ")) {
+      status.upstream = after(entry, 2);
+    } else if (entry.startsWith("# branch.ab ")) {
+      const counts = /\+(\d+) -(\d+)/.exec(entry);
+      if (counts) [status.ahead, status.behind] = [Number(counts[1]), Number(counts[2])];
+    } else if (entry.startsWith("? ")) {
+      status.marks[after(entry, 1)] = "A";
+    } else if (entry.startsWith("u ")) {
+      status.marks[after(entry, 10)] = "U";
+    } else if (entry.startsWith("1 ")) {
+      const xy = entry.split(" ")[1];
+      status.marks[after(entry, 8)] = xy.includes("D") ? "D" : xy.includes("A") ? "A" : "M";
+    }
+  }
+  return status;
+}
+
+/** Why pull cannot run now, or null. */
+export function pullBlock(status) {
+  if (!status.branch) return "Repo không đứng trên nhánh nào (detached HEAD).";
+  if (!status.upstream) return "Nhánh chưa có upstream.";
+  if (status.ahead && status.behind) return "Nhánh đã phân kỳ. Hãy merge hoặc rebase thủ công.";
+  if (!status.behind) return "Không có commit mới để pull.";
+  return null;
+}
+
+/** Why push cannot run now, or null. */
+export function pushBlock(status) {
+  if (!status.branch) return "Repo không đứng trên nhánh nào (detached HEAD).";
+  if (!status.upstream) return "Nhánh chưa có upstream.";
+  if (status.behind) return "Remote có commit mới. Hãy pull trước.";
+  if (!status.ahead) return "Không có commit để push.";
+  return null;
+}
+
+export const isMainRef = (ref) => /^refs\/heads\/(main|master)$/.test(ref);
+
+/** Accepts only a path that stays inside the repository. */
+export function isSafePath(path) {
+  if (typeof path !== "string" || !path || path.includes("\0")) return false;
+  if (/^([/\\]|[A-Za-z]:)/.test(path)) return false;
+  return !path.split(/[\\/]/).some((part) => part === ".." || part === "." || part === "");
+}
+
+/** Builds a folder tree. A path ending in "/" is a folder Git did not list. */
+export function buildTree(paths) {
+  const root = { name: "", path: "", dir: true, closed: false, children: new Map() };
+  for (const raw of paths) {
+    const parts = raw.split("/").filter(Boolean);
+    let node = root;
+    parts.forEach((name, index) => {
+      const last = index === parts.length - 1;
+      let child = node.children.get(name);
+      if (!child) {
+        child = { name, path: node.path ? `${node.path}/${name}` : name, dir: false, closed: false, children: new Map() };
+        node.children.set(name, child);
+      }
+      if (!last) child.dir = true;
+      else if (raw.endsWith("/")) child.dir = child.closed = true;
+      node = child;
+    });
+  }
+  return root;
+}
+
+/** Flattens the visible part of the tree. A query opens every matching folder. */
+export function treeRows(root, open, query = "", limit = 1500) {
+  const needle = query.trim().toLowerCase();
+  const rows = [];
+  let truncated = false;
+  const hit = (node) => node.path.toLowerCase().includes(needle) || [...node.children.values()].some(hit);
+  const walk = (node, depth) => {
+    const children = [...node.children.values()].sort((a, b) => Number(b.dir) - Number(a.dir) || a.name.localeCompare(b.name));
+    for (const child of children) {
+      if (needle && !hit(child)) continue;
+      if (rows.length >= limit) {
+        truncated = true;
+        return;
+      }
+      const expanded = child.dir && !child.closed && (Boolean(needle) || open.has(child.path));
+      rows.push({ name: child.name, path: child.path, dir: child.dir, closed: child.closed, expanded, depth });
+      if (expanded) walk(child, depth + 1);
+    }
+  };
+  walk(root, 0);
+  return { rows, truncated };
+}
+
+/** Folders that hold a changed file. */
+export function changedFolders(marks) {
+  const folders = new Set();
+  for (const path of Object.keys(marks)) {
+    const parts = path.split("/");
+    for (let i = 1; i < parts.length; i++) folders.add(parts.slice(0, i).join("/"));
+  }
+  return folders;
+}
+
+/** The `status` value of a Markdown file's front matter, or null. */
+export function frontmatterStatus(text) {
+  const block = /^---\r?\n([\s\S]*?)\r?\n---/.exec(text ?? "");
+  return /^status:\s*([\w-]+)/m.exec(block?.[1] ?? "")?.[1] ?? null;
+}
+
+function taskState(docs, statuses) {
+  const names = docs.map((path) => path.split("/").pop());
+  if (docs.some((path) => statuses[path] === "in-progress")) return "active";
+  if (names.includes("evidence.md")) return "verified";
+  if (names.includes("plan.md") || names.includes("debug.md")) return "planned";
+  return names.includes("concept.md") ? "concept" : "unknown";
+}
+
+/** Groups paths under `only-one/`. `statuses` maps a path to its front matter status. */
+export function buildBoard(paths, statuses) {
+  const folders = new Map();
+  const board = { tasks: [], archives: [], rules: [], index: null };
+  for (const path of [...paths].sort()) {
+    const task = /^only-one\/tasks\/([^/]+)\/([^/]+\.md)$/.exec(path);
+    if (task) folders.set(task[1], [...(folders.get(task[1]) ?? []), path]);
+    else if (/^only-one\/archives\/[^/]+\.md$/.test(path)) board.archives.push(path);
+    else if (/^only-one\/rules\/[^/]+\.md$/.test(path)) board.rules.push(path);
+    else if (path === "only-one/INDEX.md") board.index = path;
+  }
+  for (const [name, docs] of folders) board.tasks.push({ name, docs, state: taskState(docs, statuses) });
+  board.tasks.sort((a, b) => b.name.localeCompare(a.name));
+  return board;
+}
+
+/** Shows front matter as a code block, so it does not render as a heading. */
+export const markdownBody = (text) => text.replace(/^---\r?\n([\s\S]*?)\r?\n---(?=\r?\n|$)/, "```yaml\n$1\n```\n");
+
+export function countAgents(agents) {
+  return AGENT_STATES.map((state) => ({ ...state, count: agents.filter((agent) => agent.status === state.id).length }));
+}
+
+export function findNode(node, id) {
+  if (node?.id === id) return node;
+  for (const child of node?.children ?? []) {
+    const found = findNode(child, id);
+    if (found) return found;
+  }
+  return null;
+}
+
+/** The command that hides the right column when Board and File are both hidden. */
+export function sideCommand(layout) {
+  const [side, board, panel] = ["side", "board", "panel"].map((id) => findNode(layout, id));
+  if (!side || !board || !panel) return null;
+  const hide = Boolean(board.hidden && panel.hidden);
+  if (Boolean(side.hidden) === hide) return null;
+  return { name: hide ? "layout.hide" : "layout.show", args: { id: "side" } };
+}
```

### 8. `[MODIFY]` `src/core/assets/types.ts`

- **Status**: `[ ]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Context**: Lockfile chưa có nhóm asset cho Herdr.
- **Target Symbols / AST Seams**: `AssetType`.
- **Invariants**: Giữ các nhóm hiện có; `installed.json` vẫn là SSOT (CORE-003).
- **Depends On**: `test/core/herdr/sync.test.ts`.

> **Action**: Thêm nhóm `herdr`.

**Decision (Ponytail)**: Dùng lại lockfile chung, không tạo file theo dõi mới.

```diff
--- a/src/core/assets/types.ts
+++ b/src/core/assets/types.ts
@@ -1,35 +1,35 @@
-export type AssetType = 'skills' | 'rules' | 'mcps' | 'packages' | 'configs' | 'combos' | 'git' | 'vs' | 'subagents' | 'linter';
-
-export interface RemoteSkillLockMeta {
-    source: string;
-    computedHash: string;
-    sourceType: 'github' | 'skills.sh';
-    branch?: string;
-    skillPath?: string;
-    updatedAt?: string;
-}
-
-export interface InstalledAssetRecord {
-    version: string;
-    installedAt: string;
-    files?: string[];
-    updatedAt?: string;
-    remote?: RemoteSkillLockMeta;
-}
-
-export interface OnlyOneInstalledState {
-    schemaVersion: 1;
-    updatedAt: string;
-    installed: Partial<Record<AssetType, Record<string, InstalledAssetRecord>>>;
-}
-
-export type AssetUpdateStatus = 'up-to-date' | 'outdated' | 'missing' | 'removed' | 'untracked';
-
-export interface AssetInspectionItem {
-    id: string;
-    name: string;
-    type: AssetType;
-    latestVersion: string;
-    status: AssetUpdateStatus;
-    installedVersion?: string;
-}
+export type AssetType = 'skills' | 'rules' | 'mcps' | 'packages' | 'configs' | 'combos' | 'git' | 'vs' | 'subagents' | 'linter' | 'herdr';
+
+export interface RemoteSkillLockMeta {
+    source: string;
+    computedHash: string;
+    sourceType: 'github' | 'skills.sh';
+    branch?: string;
+    skillPath?: string;
+    updatedAt?: string;
+}
+
+export interface InstalledAssetRecord {
+    version: string;
+    installedAt: string;
+    files?: string[];
+    updatedAt?: string;
+    remote?: RemoteSkillLockMeta;
+}
+
+export interface OnlyOneInstalledState {
+    schemaVersion: 1;
+    updatedAt: string;
+    installed: Partial<Record<AssetType, Record<string, InstalledAssetRecord>>>;
+}
+
+export type AssetUpdateStatus = 'up-to-date' | 'outdated' | 'missing' | 'removed' | 'untracked';
+
+export interface AssetInspectionItem {
+    id: string;
+    name: string;
+    type: AssetType;
+    latestVersion: string;
+    status: AssetUpdateStatus;
+    installedVersion?: string;
+}
```

### 9. `[NEW]` `src/core/herdr/types.ts`

- **Status**: `[ ]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Context**: Khai báo kiểu dữ liệu cho đồng bộ Herdr.
- **Target Symbols / AST Seams**: `HerdrProposal`, `HerdrSyncOptions`, `HerdrSyncResult`.
- **Invariants**: Mọi kiểu trả về đều có tên (STACK-003).
- **Depends On**: `test/core/herdr/sync.test.ts`.

> **Action**: Tạo các kiểu dữ liệu công khai.

**Decision (Ponytail)**: Chỉ khai báo trường được sử dụng.

```diff
--- /dev/null
+++ b/src/core/herdr/types.ts
@@ -0,0 +1,54 @@
+export type HerdrAction = 'ADD' | 'KEEP' | 'UPDATE' | 'CONFLICT' | 'EXTERNAL';
+
+export interface HerdrGitSource {
+    url: string;
+    path: string;
+    commit: string;
+    notices: string[];
+}
+
+export interface HerdrManifestItem {
+    id: string;
+    version: string;
+    check?: boolean;
+    git?: HerdrGitSource;
+}
+
+export interface HerdrManifest {
+    version: string;
+    testedAppVersion: string;
+    items: HerdrManifestItem[];
+}
+
+export interface HerdrProposalItem {
+    id: string;
+    target: string;
+    version: string;
+    action: HerdrAction;
+    source: string;
+    installedVersion?: string;
+}
+
+export interface HerdrProposal {
+    appHome: string;
+    version: string;
+    appInstalled: boolean;
+    testedAppVersion: string;
+    items: HerdrProposalItem[];
+}
+
+export type HerdrCommandRunner = (command: string, args: string[]) => Promise<string>;
+
+export interface HerdrSyncOptions {
+    force?: boolean;
+    appHome?: string;
+    homeDir?: string;
+    run?: HerdrCommandRunner;
+}
+
+export interface HerdrSyncResult {
+    written: string[];
+    skipped: string[];
+    warnings: string[];
+    backupDir?: string;
+}
```

### 10. `[NEW]` `assets/agents/herdr/mods/only-one-workspace/repo.js`

- **Status**: `[ ]`
- **Task Type**: `code`
- **Wave**: `3 (Track Dev)`
- **Context**: Phần dùng chung: xác định repo, đọc Git, theo dõi thay đổi và nút bấm.
- **Target Symbols / AST Seams**: `RepoPanel`, `gitRead`, `openFile`.
- **Invariants**: Lệnh đọc Git không tạo lock; bỏ kết quả của repo cũ khi đổi dự án.
- **Depends On**: `assets/agents/herdr/mods/only-one-workspace/model.js`.

> **Action**: Tạo lớp nền cho các panel theo repo.

**Decision (Ponytail)**: Ba panel cùng cần vòng đọc dữ liệu, nên dùng chung một lớp.

```diff
--- /dev/null
+++ b/assets/agents/herdr/mods/only-one-workspace/repo.js
@@ -0,0 +1,170 @@
+// What the panels share: the shown repository, its refresh loop and small UI parts.
+import { div, svg } from "gpui-kit";
+import { h_flex, v_flex } from "gpui-base";
+import { exec, focused, panes, run, spaces, theme, watchFolder, window } from "herdr";
+import { parseStatus } from "./model.js";
+
+export const MOD = "only-one-workspace";
+
+export const git = (root, args, options = {}) => exec("git", args, { cwd: root, ...options });
+
+/** Reads never refresh the index or take a lock, so they cannot disturb an agent. */
+export async function gitRead(root, args) {
+  const result = await git(root, ["--no-optional-locks", "-c", "core.fsmonitor=false", ...args]);
+  if (result.code !== 0) throw new Error(result.stderr.trim() || "Lệnh Git thất bại");
+  return result.stdout;
+}
+
+export const readStatus = async (root) =>
+  parseStatus(await gitRead(root, ["status", "--porcelain=v2", "--branch", "-z", "--no-renames", "--untracked-files=all"]));
+
+export const listFiles = async (root, args) => (await gitRead(root, ["ls-files", "-z", ...args])).split("\0").filter(Boolean);
+
+export const baseName = (path) => path.split("/").pop();
+
+export function openFile(root, path) {
+  // The name starts with the file, so a truncated tab stays readable. The root keeps worktrees apart.
+  const name = `${baseName(path)} — ${baseName(root)}/${path}`;
+  const tab = spaces().find((space) => space.active)?.tabs.find((item) => item.named && item.name === name);
+  if (tab) run("tab.select", { id: tab.id });
+  else run("tab.new", { name, mod: MOD, props: { view: "editor", root, path } });
+}
+
+function place(last) {
+  const space = spaces().find((item) => item.active);
+  if (!space) return null;
+  if (space.machine) return { space: space.id, remote: true, cwd: null };
+  const focus = focused();
+  const pane = focus?.pane ? panes().find((item) => item.pane === focus.pane) : null;
+  // A mod pane has no folder. Keep the folder shown before it.
+  const kept = last?.space === space.id ? last.cwd : space.folder;
+  return { space: space.id, remote: false, cwd: pane?.cwd || focus?.cwd || kept || null };
+}
+
+export class RepoPanel {
+  pollMs = 5000;
+
+  init(cx) {
+    this.message = "Đang tải…";
+    this.data = null;
+    this.follow(cx);
+    cx.timer.every(this.pollMs, (cx) => this.tick(cx));
+  }
+
+  /** Subclasses return what they draw for `root`. */
+  async read(_root) {
+    return null;
+  }
+
+  watchDir() {
+    return null;
+  }
+
+  tick(cx) {
+    if (window()?.active === false) return;
+    if (!this.watching) this.watch(cx);
+    cx.spawn((cx) => this.refresh(cx));
+  }
+
+  follow(cx) {
+    const next = place(this.place);
+    const key = JSON.stringify(next);
+    if (key === this.key) return;
+    this.key = key;
+    this.place = next;
+    cx.spawn(async (cx) => {
+      let root = null;
+      if (next?.cwd) {
+        const top = await git(next.cwd, ["rev-parse", "--show-toplevel"]).catch(() => null);
+        if (top?.code === 0) root = top.stdout.trim();
+      }
+      if (this.key !== key) return;
+      this.message = next?.remote ? "Chỉ hỗ trợ dự án trên máy này." : root ? "Đang tải…" : "Thư mục này không phải Git repo.";
+      if (root !== this.root) {
+        this.root = root;
+        this.data = null;
+        this.signature = null;
+        this.watch(cx);
+      }
+      await this.refresh(cx);
+      cx.notify();
+    });
+  }
+
+  watch(cx) {
+    this.watching?.cancel();
+    this.watching = null;
+    const root = this.root;
+    const dir = root && this.watchDir(root);
+    if (!dir) return;
+    cx.spawn(async (cx) => {
+      let pending = null;
+      try {
+        while (this.root === root) {
+          pending = this.watching = watchFolder(dir);
+          const paths = await pending;
+          if (this.watching !== pending || !paths.length) return;
+          await this.refresh(cx);
+        }
+      } catch {
+        // The folder is absent or the watch was reclaimed. The next tick tries again.
+      } finally {
+        if (this.watching === pending) this.watching = null;
+      }
+    });
+  }
+
+  async refresh(cx) {
+    this.again = true;
+    if (this.busy) return;
+    this.busy = true;
+    try {
+      while (this.again) {
+        this.again = false;
+        const root = this.root;
+        if (!root) break;
+        const data = await this.read(root);
+        if (root !== this.root) {
+          this.again = true;
+          continue;
+        }
+        const signature = JSON.stringify(data);
+        if (signature !== this.signature || this.error) {
+          this.signature = signature;
+          this.data = data;
+          this.error = null;
+          cx.notify();
+        }
+      }
+    } catch (error) {
+      this.error = String(error?.message ?? error);
+      cx.notify();
+    } finally {
+      this.busy = false;
+    }
+  }
+
+  close() {
+    this.watching?.cancel();
+  }
+}
+
+export function button(id, label, onClick, { on = false, dim = false } = {}) {
+  const t = theme();
+  return h_flex().id(id).h(24).px(8).gap(5).flex_none().items_center().rounded(6).cursor_pointer().text_size(12)
+    .bg(on ? t.selected : t.raised).text_color(dim ? t.dim : t.foreground).hover((s) => s.bg(t.hover))
+    .on_click(onClick).child(label);
+}
+
+export function card(id, title, tools, body) {
+  const t = theme();
+  return v_flex().id(id).size_full().min_h(0).rounded(10).overflow_hidden().bg(t.background).border_1().border_color(t.border)
+    .text_color(t.foreground).text_size(13)
+    .child(h_flex().h(40).flex_none().px(12).gap(8).items_center().border_b(1).border_color(t.border)
+      .child(div().flex_1().min_w(0).truncate().font_semibold().child(title)).children(tools))
+    .children(body);
+}
+
+export const note = (text) => div().p(10).text_size(12).text_color(theme().dim).child(text);
+
+export const icon = (name) => svg(`mods/files/${name}.svg`).size(13).flex_none().text_color(theme().muted);
```

### 11. `[NEW]` `src/core/herdr/sync.ts`

- **Status**: `[ ]`
- **Task Type**: `code`
- **Wave**: `3 (Track Dev)`
- **Context**: Đề xuất, cài, kiểm tra, khôi phục và gỡ bộ Herdr.
- **Target Symbols / AST Seams**: `inspectHerdrSync`, `applyHerdrSync`, `removeHerdrSync`.
- **Invariants**: Tải xong mới ghi; luôn sao lưu file cũ; lỗi rollback không che lỗi gốc (CLI-002).
- **Depends On**: `src/core/herdr/types.ts`, `src/core/assets/types.ts`, `assets/agents/herdr/manifest.json`.

> **Action**: Viết dịch vụ đồng bộ có sao lưu và rollback.

**Decision (Ponytail)**: Dùng lại `lockfile.ts` và `resolvePackageRoot`; không thêm dependency.

```diff
--- /dev/null
+++ b/src/core/herdr/sync.ts
@@ -0,0 +1,251 @@
+import { execFile } from 'node:child_process';
+import { existsSync } from 'node:fs';
+import { cp, mkdir, mkdtemp, readdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
+import { homedir, tmpdir } from 'node:os';
+import { dirname, join, relative } from 'node:path';
+import { promisify } from 'node:util';
+
+import { readInstalledLockfile, recordInstalledAssetsBatch, removeInstalledAsset } from '@/core/assets/lockfile.js';
+import { resolvePackageRoot } from '@/core/runtime/package-root.js';
+
+import type {
+    HerdrAction,
+    HerdrCommandRunner,
+    HerdrGitSource,
+    HerdrManifest,
+    HerdrManifestItem,
+    HerdrProposal,
+    HerdrSyncOptions,
+    HerdrSyncResult,
+} from './types.js';
+
+const execFileAsync = promisify(execFile);
+
+const runCommand: HerdrCommandRunner = async (command, args) => {
+    const { stdout } = await execFileAsync(command, args, { timeout: 120000 });
+    return stdout;
+};
+
+const assetsRoot = (): string => join(resolvePackageRoot(import.meta.url), 'assets', 'agents', 'herdr');
+
+const resolveHomeDir = (options: HerdrSyncOptions): string => options.homeDir ?? homedir();
+
+const resolveAppHome = (options: HerdrSyncOptions): string =>
+    options.appHome ?? process.env.HERDR_APP_HOME ?? join(resolveHomeDir(options), '.config', 'herdr-app');
+
+export async function loadHerdrManifest(): Promise<HerdrManifest> {
+    const manifest: HerdrManifest = JSON.parse(await readFile(join(assetsRoot(), 'manifest.json'), 'utf-8'));
+    return manifest;
+}
+
+async function listFiles(path: string): Promise<string[]> {
+    const entries = await readdir(path, { recursive: true, withFileTypes: true });
+    return entries.filter((entry) => entry.isFile()).map((entry) => relative(path, join(entry.parentPath, entry.name)));
+}
+
+async function sameFile(source: string, target: string): Promise<boolean> {
+    if (!existsSync(target)) return false;
+
+    const [left, right] = await Promise.all([readFile(source), readFile(target)]);
+    return left.equals(right);
+}
+
+/** Herdr adds its own type files to a mod folder, so only the shipped files count. */
+async function sameContent(source: string, target: string): Promise<boolean> {
+    if (source.endsWith('.json')) return sameFile(source, target);
+
+    const files = await listFiles(source);
+    const results = await Promise.all(files.map((file) => sameFile(join(source, file), join(target, file))));
+    return results.every(Boolean);
+}
+
+async function decideAction(item: HerdrManifestItem, target: string, installedVersion?: string): Promise<HerdrAction> {
+    if (!existsSync(target)) return 'ADD';
+
+    if (!installedVersion) return item.git ? 'EXTERNAL' : 'CONFLICT';
+
+    if (installedVersion !== item.version) return 'UPDATE';
+
+    if (item.git) return 'KEEP';
+
+    const unchanged = await sameContent(join(assetsRoot(), item.id), target);
+    return unchanged ? 'KEEP' : 'CONFLICT';
+}
+
+export async function inspectHerdrSync(options: HerdrSyncOptions = {}): Promise<HerdrProposal> {
+    const manifest = await loadHerdrManifest();
+    const appHome = resolveAppHome(options);
+    const lockfile = await readInstalledLockfile(resolveHomeDir(options), true);
+    const installed = lockfile.installed.herdr ?? {};
+    const items: HerdrProposal['items'] = [];
+
+    for (const item of manifest.items) {
+        const target = join(appHome, item.id);
+        const installedVersion = installed[item.id]?.version;
+        items.push({
+            target,
+            id: item.id,
+            installedVersion,
+            version: item.version,
+            source: item.git ? `${item.git.url}@${item.git.commit}` : 'only-one',
+            action: await decideAction(item, target, installedVersion),
+        });
+    }
+
+    return { items, appHome, version: manifest.version, appInstalled: existsSync(appHome), testedAppVersion: manifest.testedAppVersion };
+}
+
+/** A commit hash pins the exact content, so a changed branch or tag cannot alter the install. */
+async function fetchGitSource(source: HerdrGitSource, stagingDir: string, run: HerdrCommandRunner): Promise<string> {
+    const checkout = await mkdtemp(join(stagingDir, 'git-'));
+    await run('git', ['init', '--quiet', checkout]);
+    await run('git', ['-C', checkout, 'fetch', '--quiet', '--depth', '1', source.url, source.commit]);
+    await run('git', ['-C', checkout, 'checkout', '--quiet', 'FETCH_HEAD']);
+
+    const head = (await run('git', ['-C', checkout, 'rev-parse', 'HEAD'])).trim();
+    if (head !== source.commit) throw new Error(`Unexpected commit for ${source.url}: ${head}`);
+
+    const folder = join(checkout, source.path);
+
+    for (const notice of source.notices) {
+        await cp(join(checkout, notice), join(folder, notice));
+    }
+
+    return folder;
+}
+
+/** Stops Herdr from docking the mod into the user's own layout, and keeps the user's settings. */
+async function adaptGitMod(folder: string, target: string): Promise<void> {
+    const file = join(folder, 'mod.json');
+    const manifest: Record<string, unknown> = JSON.parse(await readFile(file, 'utf-8'));
+    manifest.place = 'none';
+
+    if (existsSync(join(target, 'mod.json'))) {
+        const current: Record<string, unknown> = JSON.parse(await readFile(join(target, 'mod.json'), 'utf-8'));
+        if (current.settings !== undefined) manifest.settings = current.settings;
+    }
+
+    await writeFile(file, JSON.stringify(manifest, null, 2) + '\n', 'utf-8');
+}
+
+async function moveToBackup(target: string, backup: string): Promise<void> {
+    await mkdir(dirname(backup), { recursive: true });
+    await rename(target, backup);
+}
+
+function createBackupDir(appHome: string): string {
+    return join(appHome, 'only-one-backups', new Date().toISOString().replace(/[:.]/g, '-'));
+}
+
+async function runHerdrCheck(target: string, homeDir: string, run: HerdrCommandRunner): Promise<boolean> {
+    for (const binary of ['herdr-app', join(homeDir, '.local', 'bin', 'herdr-app')]) {
+        try {
+            await run(binary, ['check', target]);
+            return true;
+        } catch (error) {
+            const missing = error instanceof Error && 'code' in error && error.code === 'ENOENT';
+            if (!missing) throw error;
+        }
+    }
+
+    return false;
+}
+
+export async function applyHerdrSync(options: HerdrSyncOptions = {}): Promise<HerdrSyncResult> {
+    const run = options.run ?? runCommand;
+    const homeDir = resolveHomeDir(options);
+    const manifest = await loadHerdrManifest();
+    const proposal = await inspectHerdrSync(options);
+
+    if (!proposal.appInstalled) {
+        throw new Error(`Herdr Desktop config not found at ${proposal.appHome}. Install Herdr Desktop and open it once.`);
+    }
+
+    const conflicts = proposal.items.filter((item) => item.action === 'CONFLICT');
+    if (conflicts.length > 0 && !options.force) {
+        throw new Error(
+            `These Herdr files were changed outside only-one: ${conflicts.map((item) => item.id).join(', ')}. Use --force to back them up and replace them.`,
+        );
+    }
+
+    const pending = proposal.items.filter((item) => item.action !== 'KEEP' && item.action !== 'EXTERNAL');
+    const skipped = proposal.items.filter((item) => !pending.includes(item)).map((item) => item.id);
+    if (pending.length === 0) return { skipped, written: [], warnings: [] };
+
+    const warnings: string[] = [];
+    const undo: Array<() => Promise<void>> = [];
+    const backupDir = createBackupDir(proposal.appHome);
+    const stagingDir = await mkdtemp(join(tmpdir(), 'only-one-herdr-'));
+
+    try {
+        const sources = new Map<string, string>();
+
+        // Fetch everything first, so a network failure leaves Herdr untouched.
+        for (const item of pending) {
+            const git = manifest.items.find((entry) => entry.id === item.id)?.git;
+            const source = git ? await fetchGitSource(git, stagingDir, run) : join(assetsRoot(), item.id);
+            if (git) await adaptGitMod(source, item.target);
+
+            sources.set(item.id, source);
+        }
+
+        for (const item of pending) {
+            const backup = join(backupDir, item.id);
+            const hadTarget = existsSync(item.target);
+            if (hadTarget) await moveToBackup(item.target, backup);
+
+            undo.unshift(async () => {
+                await rm(item.target, { force: true, recursive: true });
+
+                if (hadTarget) await rename(backup, item.target);
+            });
+            await mkdir(dirname(item.target), { recursive: true });
+            await cp(sources.get(item.id) ?? '', item.target, { recursive: true });
+        }
+
+        for (const item of pending) {
+            if (!manifest.items.find((entry) => entry.id === item.id)?.check) continue;
+
+            const checked = await runHerdrCheck(item.target, homeDir, run);
+            if (!checked) warnings.push(`herdr-app command not found, so ${item.id} was not checked.`);
+        }
+
+        await recordInstalledAssetsBatch(
+            homeDir,
+            pending.map((item) => ({ id: item.id, type: 'herdr' as const, version: item.version, files: [item.target] })),
+            true,
+        );
+    } catch (error) {
+        for (const step of undo) {
+            // A failed rollback step must not hide the first error (CLI-002).
+            await step().catch(() => undefined);
+        }
+
+        throw error;
+    } finally {
+        await rm(stagingDir, { force: true, recursive: true });
+    }
+
+    return { skipped, warnings, written: pending.map((item) => item.id), backupDir: existsSync(backupDir) ? backupDir : undefined };
+}
+
+/** Moves only the items this CLI recorded into a backup folder. */
+export async function removeHerdrSync(options: HerdrSyncOptions = {}): Promise<HerdrSyncResult> {
+    const homeDir = resolveHomeDir(options);
+    const proposal = await inspectHerdrSync(options);
+    const backupDir = createBackupDir(proposal.appHome);
+    const owned = proposal.items.filter((item) => item.installedVersion);
+
+    for (const item of owned) {
+        if (existsSync(item.target)) await moveToBackup(item.target, join(backupDir, item.id));
+
+        await removeInstalledAsset(homeDir, 'herdr', item.id, true);
+    }
+
+    return {
+        warnings: [],
+        written: owned.map((item) => item.id),
+        backupDir: existsSync(backupDir) ? backupDir : undefined,
+        skipped: proposal.items.filter((item) => !item.installedVersion).map((item) => item.id),
+    };
+}
```

### 12. `[NEW]` `assets/agents/herdr/mods/only-one-workspace/views/agents.js`

- **Status**: `[ ]`
- **Task Type**: `code`
- **Wave**: `4 (Track Dev)`
- **Context**: Hiện tổng số agent theo bốn trạng thái.
- **Target Symbols / AST Seams**: `AgentSummary`.
- **Invariants**: Chỉ đọc `agents()`; Herdr tự vẽ lại khi dữ liệu đổi.
- **Depends On**: `assets/agents/herdr/mods/only-one-workspace/model.js`.

> **Action**: Tạo dải tổng hợp agent.

**Decision (Ponytail)**: Danh sách chi tiết dùng mod `agents` có sẵn.

```diff
--- /dev/null
+++ b/assets/agents/herdr/mods/only-one-workspace/views/agents.js
@@ -0,0 +1,16 @@
+// Counts agents by state. Herdr's own agents list sits below it.
+import { div } from "gpui-kit";
+import { h_flex } from "gpui-base";
+import { agents, theme } from "herdr";
+import { countAgents } from "../model.js";
+
+export class AgentSummary {
+  render() {
+    const t = theme();
+    return h_flex().id("agent-summary").size_full().px(12).gap(10).items_center().flex_wrap().bg(t.chrome).text_size(11.5)
+      .children(countAgents(agents()).map(({ id, label, count }) =>
+        h_flex().gap(5).items_center().text_color(count ? t.foreground : t.dim)
+          .child(div().size(7).flex_none().rounded(4).bg(t[id]))
+          .child(`${count} ${label}`)));
+  }
+}
```

### 13. `[NEW]` `assets/agents/herdr/mods/only-one-workspace/views/bar.js`

- **Status**: `[ ]`
- **Task Type**: `code`
- **Wave**: `4 (Track Dev)`
- **Context**: Hiện nhánh, số commit, Pull, Push và nút ẩn/hiện.
- **Target Symbols / AST Seams**: `GitBar.ask`, `GitBar.sync`, `GitBar.fetch`.
- **Invariants**: Pull chỉ fast-forward; push không dùng force; kiểm tra lại nhánh trước khi chạy.
- **Depends On**: `assets/agents/herdr/mods/only-one-workspace/repo.js`.

> **Action**: Tạo thanh Git với fetch tự động và xác nhận.

**Decision (Ponytail)**: Dùng hộp thoại `confirm` của Herdr.

```diff
--- /dev/null
+++ b/assets/agents/herdr/mods/only-one-workspace/views/bar.js
@@ -0,0 +1,149 @@
+// The branch bar: branch, commit counts, pull, push and panel buttons.
+import { div, svg } from "gpui-kit";
+import { h_flex } from "gpui-base";
+import { agents, checking, layout, nextCommand, notify, openOverlay, panes, run, shared, theme, window } from "herdr";
+import { findNode, isMainRef, pullBlock, pushBlock, sideCommand } from "../model.js";
+import { MOD, RepoPanel, baseName, button, git, gitRead, readStatus } from "../repo.js";
+
+const FETCH_MS = 5 * 60 * 1000;
+const NETWORK = { timeout: 120000 };
+
+export class GitBar extends RepoPanel {
+  init(cx) {
+    this.fetched = new Map();
+    super.init(cx);
+    cx.spawn(async (cx) => {
+      for (;;) {
+        const command = await nextCommand();
+        const pending = this.pending;
+        if (command !== "sync-confirmed" || !pending) continue;
+        this.pending = null;
+        await this.sync(pending, cx);
+      }
+    });
+  }
+
+  read(root) {
+    return readStatus(root);
+  }
+
+  tick(cx) {
+    super.tick(cx);
+    cx.spawn((cx) => this.fetch(cx));
+  }
+
+  async fetch(cx) {
+    const root = this.root;
+    if (checking() || !root || !this.data?.upstream || this.syncing || window()?.active === false) return;
+    if (Date.now() - (this.fetched.get(root) ?? 0) < FETCH_MS) return;
+    this.fetched.set(root, Date.now());
+    const result = await git(root, ["-c", "credential.interactive=never", "fetch", "--quiet"], NETWORK).catch(() => null);
+    this.fetchFailed = result?.code !== 0;
+    await this.refresh(cx);
+    cx.notify();
+  }
+
+  busyAgents(root) {
+    const inside = new Set(panes().filter((pane) => pane.cwd === root || pane.cwd?.startsWith(`${root}/`)).map((pane) => pane.pane));
+    return agents().filter((agent) => inside.has(agent.pane) && (agent.status === "working" || agent.status === "blocked"));
+  }
+
+  /** Checks the request, then runs it or asks first. */
+  ask(action, cx) {
+    const { root, data } = this;
+    if (!root || !data || this.syncing) return;
+    const reason = action === "pull" ? pullBlock(data) : pushBlock(data);
+    if (reason) {
+      notify({ title: action === "pull" ? "Chưa thể pull" : "Chưa thể push", body: reason, level: "info" });
+      return;
+    }
+    cx.spawn(async (cx) => {
+      const request = { action, root, branch: data.branch };
+      let detail = null;
+      if (action === "pull") {
+        const busy = this.busyAgents(root).length;
+        if (busy) detail = `${busy} agent đang làm việc trong ${baseName(root)}. Pull sẽ đổi file mà agent đang dùng.`;
+      } else {
+        try {
+          const target = await gitRead(root, ["for-each-ref", "--format=%(upstream:remotename) %(upstream:remoteref)", `refs/heads/${data.branch}`]);
+          [request.remote, request.ref] = target.trim().split(" ");
+        } catch {
+          request.ref = null;
+        }
+        if (!request.remote || !request.ref) {
+          notify({ title: "Chưa thể push", body: "Không đọc được upstream của nhánh.", level: "error" });
+          return;
+        }
+        if (isMainRef(request.ref)) detail = `Push ${data.ahead} commit thẳng lên ${request.remote}/${baseName(request.ref)}.`;
+      }
+      if (!detail) {
+        await this.sync(request, cx);
+        return;
+      }
+      this.pending = request;
+      openOverlay({
+        mod: "confirm", kind: "dialog", width: 440, height: 190,
+        props: { title: action === "pull" ? "Pull khi agent đang chạy?" : "Push lên nhánh chính?", detail, command: { name: `${MOD}.sync-confirmed` } },
+      });
+    });
+  }
+
+  async sync({ action, root, branch, remote, ref }, cx) {
+    if (this.syncing) return;
+    this.syncing = action;
+    cx.notify();
+    try {
+      // The branch can change while the dialog is open.
+      const now = await readStatus(root);
+      if (now.branch !== branch) throw new Error(`Nhánh đã đổi từ ${branch} sang ${now.branch ?? "detached HEAD"}. Hãy thử lại.`);
+      const args = action === "pull" ? ["pull", "--ff-only"] : ["push", remote, `refs/heads/${branch}:${ref}`];
+      const result = await git(root, args, NETWORK);
+      if (result.code !== 0) throw new Error(result.stderr.trim().slice(0, 600) || "Lệnh Git thất bại");
+      notify({ title: action === "pull" ? "Đã pull" : "Đã push", body: branch, level: "success" });
+    } catch (error) {
+      notify({ title: action === "pull" ? "Pull thất bại" : "Push thất bại", body: String(error?.message ?? error), level: "error" });
+    } finally {
+      this.syncing = null;
+      await this.refresh(cx);
+      cx.notify();
+    }
+  }
+
+  toggles() {
+    const root = layout();
+    const board = findNode(root, "board"), panel = findNode(root, "panel"), body = findNode(root, "panel-body");
+    const list = [];
+    if (board) list.push(button("toggle-board", "Board", () => run("layout.toggle", { id: "board" }), { on: !board.hidden }));
+    // Herdr's tab bar already draws these two unless the person turned them off.
+    const drawn = shared("workspace.panels") ?? ["files", "changes"];
+    for (const [id, label] of [["files", "File"], ["changes", "Git"]]) {
+      if (!panel || drawn.includes(id)) continue;
+      const on = !panel.hidden && body?.active === id;
+      list.push(button(`toggle-${id}`, label, () => {
+        if (!on) run("layout.select", { stack: "panel-body", child: id });
+        run(on ? "layout.hide" : "layout.show", { id: "panel" });
+      }, { on }));
+    }
+    return list;
+  }
+
+  render(cx) {
+    this.follow(cx);
+    const fix = sideCommand(layout());
+    if (fix) run(fix.name, fix.args);
+    const t = theme(), data = this.data;
+    const status = !data
+      ? [div().text_color(t.dim).child(this.error ?? this.message)]
+      : [
+          svg("mods/workspace-chrome/branch.svg").size(14).flex_none().text_color(t.accent),
+          div().max_w(320).truncate().font_semibold().child(data.branch ?? "detached HEAD"),
+          div().text_color(t.dim).child(data.upstream ? `pull ${data.behind} · push ${data.ahead}` : "chưa có upstream"),
+          button("git-pull", this.syncing === "pull" ? "Đang pull…" : "Pull", (_e, cx) => this.ask("pull", cx), { dim: Boolean(pullBlock(data)) }),
+          button("git-push", this.syncing === "push" ? "Đang push…" : "Push", (_e, cx) => this.ask("push", cx), { dim: Boolean(pushBlock(data)) }),
+          ...(this.fetchFailed ? [div().text_color(t.blocked).child("Fetch lỗi, số commit có thể cũ")] : []),
+        ];
+    return h_flex().id("git-bar").size_full().px(12).gap(8).items_center().bg(t.chrome).border_b(1).border_color(t.border).text_size(12.5)
+      .child(div().flex_none().text_color(t.muted).child(this.root ? baseName(this.root) : "")).children(status)
+      .child(div().flex_1()).children(this.toggles());
+  }
+}
```

### 14. `[NEW]` `assets/agents/herdr/mods/only-one-workspace/views/board.js`

- **Status**: `[ ]`
- **Task Type**: `code`
- **Wave**: `4 (Track Dev)`
- **Context**: Hiện tasks, archives, rules và `INDEX.md`.
- **Target Symbols / AST Seams**: `Board.read`, `Board.rows`.
- **Invariants**: Chỉ đọc; folder `only-one` là nguồn trạng thái duy nhất.
- **Depends On**: `assets/agents/herdr/mods/only-one-workspace/repo.js`.

> **Action**: Tạo board có tìm kiếm và nhóm theo trạng thái.

**Decision (Ponytail)**: Dùng `watchFolder` của Herdr; vòng đọc 10 giây chỉ để dự phòng.

```diff
--- /dev/null
+++ b/assets/agents/herdr/mods/only-one-workspace/views/board.js
@@ -0,0 +1,95 @@
+// Tasks, archives, rules and INDEX.md of the shown project. Files are the only source of state.
+import { div } from "gpui-kit";
+import { Input, InputState, h_flex, v_flex } from "gpui-base";
+import { readTextFile, theme } from "herdr";
+import { TASK_STATES, buildBoard, frontmatterStatus } from "../model.js";
+import { RepoPanel, baseName, button, card, icon, listFiles, note, openFile } from "../repo.js";
+
+export class Board extends RepoPanel {
+  pollMs = 10000;
+
+  init(cx) {
+    this.closed = new Set(["archives", "rules"]);
+    this.input = InputState.new({ placeholder: "Tìm task, archive, rule…" });
+    this.input.on("change", (_event, cx) => cx.notify());
+    super.init(cx);
+  }
+
+  watchDir(root) {
+    return `${root}/only-one`;
+  }
+
+  async read(root) {
+    // No exclude flags: a project may ignore only-one/tasks, and the board still shows it.
+    const [known, deleted] = [await listFiles(root, ["-c", "-o", "--", "only-one"]), new Set(await listFiles(root, ["-d", "--", "only-one"]))];
+    const paths = [...new Set(known)].filter((path) => path.endsWith(".md") && !deleted.has(path));
+    const statuses = {};
+    for (const path of paths.filter((item) => /^only-one\/tasks\/[^/]+\/(plan|debug)\.md$/.test(item))) {
+      statuses[path] = frontmatterStatus(await readTextFile(`${root}/${path}`).catch(() => null));
+    }
+    return { found: known.length > deleted.size, ...buildBoard(paths, statuses) };
+  }
+
+  toggle(id, cx) {
+    if (!this.closed.delete(id)) this.closed.add(id);
+    cx.notify();
+  }
+
+  row(path, label, depth) {
+    const t = theme(), root = this.root;
+    return h_flex().id(`doc-${path}`).h(26).flex_none().pl(10 + depth * 16).pr(8).gap(7).items_center().rounded(6).cursor_pointer()
+      .hover((s) => s.bg(t.hover)).on_click(() => openFile(root, path)).child(icon("file")).child(div().min_w(0).truncate().child(label));
+  }
+
+  head(id, label, count, depth) {
+    const t = theme(), open = !this.closed.has(id);
+    return h_flex().id(`head-${id}`).h(27).flex_none().pl(4 + depth * 16).pr(8).gap(6).items_center().rounded(6).cursor_pointer()
+      .hover((s) => s.bg(t.hover)).on_click((_e, cx) => this.toggle(id, cx))
+      .child(icon(open ? "chevron-down" : "chevron-right")).child(div().flex_1().min_w(0).truncate().child(label))
+      .when(count !== null, (el) => el.child(div().text_size(11).text_color(t.dim).child(String(count))));
+  }
+
+  rows() {
+    const query = this.input.value().trim().toLowerCase();
+    const match = (text) => text.toLowerCase().includes(query);
+    const board = this.data, out = [];
+    const tasks = board.tasks.filter((task) => match(task.name));
+    out.push(this.head("tasks", "Tasks", tasks.length, 0));
+    if (!this.closed.has("tasks")) {
+      if (!board.tasks.length) out.push(note("Chưa có task. Chạy /only-one-idea để tạo task đầu tiên."));
+      for (const state of TASK_STATES) {
+        const group = tasks.filter((task) => task.state === state.id);
+        if (!group.length) continue;
+        out.push(this.head(`state-${state.id}`, state.label, group.length, 1));
+        if (this.closed.has(`state-${state.id}`)) continue;
+        for (const task of group) {
+          out.push(this.head(`task-${task.name}`, task.name.replace(/^\d{12}-/, ""), null, 2));
+          if (!this.closed.has(`task-${task.name}`)) out.push(...task.docs.map((path) => this.row(path, baseName(path), 3)));
+        }
+      }
+    }
+    for (const [id, label, all] of [["archives", "Archives", board.archives], ["rules", "Rules", board.rules]]) {
+      const shown = all.filter((path) => match(baseName(path)));
+      out.push(this.head(id, label, shown.length, 0));
+      // A search opens the closed sections that hold a match.
+      if (!this.closed.has(id) || (query && shown.length)) out.push(...shown.map((path) => this.row(path, baseName(path), 1)));
+    }
+    if (board.index && match("index.md")) out.push(this.row(board.index, "INDEX.md", 0));
+    return out;
+  }
+
+  render(cx) {
+    this.follow(cx);
+    const t = theme();
+    const refresh = button("board-refresh", "Tải lại", (_e, cx) => cx.spawn((cx) => this.refresh(cx)));
+    const body = [];
+    if (this.error) body.push(note(`Không đọc được board: ${this.error}`));
+    if (!this.data) body.push(note(this.message));
+    else if (!this.data.found) body.push(note("Dự án chưa dùng only-one. Chạy: only-one setup --combo only-one-setup"));
+    else {
+      body.push(div().flex_none().mx(8).mt(8).px(8).h(28).rounded(6).border_1().border_color(t.input).child(Input.new(this.input)));
+      body.push(v_flex().id("board-list").flex_1().min_h(0).overflow_y_scrollbar().p(6).children(this.rows()));
+    }
+    return card("board", "Board", [refresh], body);
+  }
+}
```

### 15. `[NEW]` `assets/agents/herdr/mods/only-one-workspace/views/files.js`

- **Status**: `[ ]`
- **Task Type**: `code`
- **Wave**: `4 (Track Dev)`
- **Context**: Hiện cây source và dấu thay đổi.
- **Target Symbols / AST Seams**: `Files.read`, `Files.row`.
- **Invariants**: Vẽ tối đa 1.500 dòng; folder bị ignore không mở rộng.
- **Depends On**: `assets/agents/herdr/mods/only-one-workspace/repo.js`.

> **Action**: Tạo cây thư mục từ danh sách file của Git.

**Decision (Ponytail)**: Git đã biết file nào bị ignore, nên không tự duyệt ổ đĩa.

```diff
--- /dev/null
+++ b/assets/agents/herdr/mods/only-one-workspace/views/files.js
@@ -0,0 +1,73 @@
+// The source tree. Git lists the files, so ignored folders stay out until asked for.
+import { div } from "gpui-kit";
+import { Input, InputState, h_flex, v_flex } from "gpui-base";
+import { theme } from "herdr";
+import { buildTree, changedFolders, treeRows } from "../model.js";
+import { RepoPanel, baseName, button, card, icon, listFiles, note, openFile, readStatus } from "../repo.js";
+
+export class Files extends RepoPanel {
+  init(cx) {
+    this.open = new Set();
+    this.ignored = localStorage.getItem("ignored") === "true";
+    this.input = InputState.new({ placeholder: "Tìm file…" });
+    this.input.on("change", (_event, cx) => cx.notify());
+    super.init(cx);
+  }
+
+  async read(root) {
+    const paths = await listFiles(root, ["-c", "-o", "--exclude-standard"]);
+    if (this.ignored) paths.push(...(await listFiles(root, ["-o", "-i", "--exclude-standard", "--directory"])));
+    return { paths, marks: (await readStatus(root)).marks };
+  }
+
+  toggleIgnored(cx) {
+    this.ignored = !this.ignored;
+    localStorage.setItem("ignored", String(this.ignored));
+    cx.spawn((cx) => this.refresh(cx));
+    cx.notify();
+  }
+
+  toggle(path, cx) {
+    if (!this.open.delete(path)) this.open.add(path);
+    cx.notify();
+  }
+
+  row(item, folders) {
+    const t = theme(), root = this.root;
+    const mark = this.data.marks[item.path];
+    const color = mark === "A" ? t.ansi2 : mark === "D" || mark === "U" ? t.ansi1 : mark || folders.has(item.path) ? t.ansi3 : t.foreground;
+    return h_flex().id(`file-${item.path}`).h(26).flex_none().pl(6 + item.depth * 15).pr(8).gap(6).items_center().rounded(6).cursor_pointer()
+      .hover((s) => s.bg(t.hover))
+      .on_click((_e, cx) => {
+        if (!item.dir) openFile(root, item.path);
+        else if (!item.closed) this.toggle(item.path, cx);
+      })
+      .child(item.dir && !item.closed ? icon(item.expanded ? "chevron-down" : "chevron-right") : div().w(13).flex_none())
+      .child(icon(item.dir ? "folder" : "file"))
+      .child(div().flex_1().min_w(0).truncate().text_color(item.closed ? t.dim : color).child(item.name))
+      .when(Boolean(mark), (el) => el.child(div().text_size(11).text_color(color).child(mark)));
+  }
+
+  render(cx) {
+    this.follow(cx);
+    const t = theme(), body = [];
+    if (this.error) body.push(note(`Không đọc được file: ${this.error}`));
+    if (!this.data) body.push(note(this.message));
+    else {
+      // Rebuild the tree only when the data changed.
+      if (this.treeOf !== this.data) {
+        this.treeOf = this.data;
+        this.tree = buildTree(this.data.paths);
+        this.folders = changedFolders(this.data.marks);
+      }
+      const { rows, truncated } = treeRows(this.tree, this.open, this.input.value());
+      body.push(div().flex_none().mx(8).mt(8).px(8).h(28).rounded(6).border_1().border_color(t.input).child(Input.new(this.input)));
+      body.push(v_flex().id("file-list").flex_1().min_h(0).overflow_y_scrollbar().p(6)
+        .children(rows.map((item) => this.row(item, this.folders)))
+        .when(!rows.length, (el) => el.child(note("Không có file phù hợp.")))
+        .when(truncated, (el) => el.child(note("Danh sách quá dài. Hãy tìm theo tên."))));
+    }
+    const ignored = button("files-ignored", "File bị ignore", (_e, cx) => this.toggleIgnored(cx), { on: this.ignored });
+    return card("files", this.root ? baseName(this.root) : "File", [ignored], body);
+  }
+}
```

### 16. `[NEW]` `assets/agents/herdr/mods/only-one-workspace/views/editor.js`

- **Status**: `[ ]`
- **Task Type**: `code`
- **Wave**: `4 (Track Dev)`
- **Context**: Xem Markdown, sửa, lưu và chuyển file vào Thùng rác.
- **Target Symbols / AST Seams**: `FileEditor.save`, `FileEditor.trash`, `FileEditor.show`.
- **Invariants**: Không ghi đè file đã đổi trên đĩa; không xoá vĩnh viễn; giữ bản nháp khi đóng tab.
- **Depends On**: `assets/agents/herdr/mods/only-one-workspace/repo.js`.

> **Action**: Tạo tab sửa file có phát hiện xung đột.

**Decision (Ponytail)**: Dùng `EditorState` và `writeTextFile` của Herdr, không tự viết editor.

```diff
--- /dev/null
+++ b/assets/agents/herdr/mods/only-one-workspace/views/editor.js
@@ -0,0 +1,234 @@
+// One file in a tab: rendered Markdown, a text editor, save and move to Trash.
+import { div } from "gpui-kit";
+import { Editor, EditorState, TextView, h_flex, v_flex } from "gpui-base";
+import { exec, nextCommand, notify, openOverlay, props, readTextFile, settings, theme, window, writeTextFile } from "herdr";
+import { isSafePath, markdownBody } from "../model.js";
+import { MOD, button, note } from "../repo.js";
+
+const LANGUAGES = { ts: "js", tsx: "js", mts: "js", cts: "js", jsx: "js", mjs: "js", cjs: "js", toml: "yaml", yml: "yaml", jsonc: "json", vue: "html", svelte: "html" };
+
+export class FileEditor {
+  init(cx) {
+    const { root, path } = props();
+    this.path = path;
+    this.file = isSafePath(path) ? `${root}/${path}` : null;
+    this.markdown = /\.(md|markdown)$/i.test(path ?? "");
+    this.mode = this.markdown ? "view" : "edit";
+    this.message = this.file ? "Đang tải…" : "Đường dẫn nằm ngoài dự án.";
+    this.focus = cx.focus_handle();
+    if (!this.file) return;
+    cx.spawn((cx) => this.load(cx));
+    cx.timer.every(1000, (cx) => this.tick(cx));
+    cx.spawn(async (cx) => {
+      for (;;) {
+        const command = await nextCommand();
+        if (command !== "delete-confirmed" || !this.deleting) continue;
+        this.deleting = false;
+        await this.trash(cx);
+      }
+    });
+  }
+
+  newState(value, readonly) {
+    const t = theme(), extension = this.path.split(".").pop().toLowerCase();
+    return EditorState.new({
+      language: LANGUAGES[extension] ?? extension, value, readonly, font_family: settings().font_family,
+      syntax: { keyword: t.ansi5, string: t.ansi2, comment: t.dim, function: t.ansi4, type: t.ansi3, number: t.ansi1, constant: t.ansi6 },
+    });
+  }
+
+  draft() {
+    try {
+      return JSON.parse(localStorage.getItem("draft"));
+    } catch {
+      return null;
+    }
+  }
+
+  async load(cx) {
+    try {
+      const text = await readTextFile(this.file);
+      const draft = this.draft();
+      if (text === null && !draft) this.message = "File không còn tồn tại.";
+      else if (text?.includes("\0")) this.message = "File nhị phân, không xem được.";
+      else this.show(text, draft);
+    } catch {
+      this.message = "Không mở được file: file nhị phân, lớn hơn 1 MB hoặc không có quyền đọc.";
+    }
+    cx.notify();
+  }
+
+  show(text, draft) {
+    this.state?.release();
+    this.base = draft ? draft.base : text;
+    this.disk = text;
+    const value = draft ? draft.text : text;
+    this.state = this.newState(value, false);
+    // The editor may normalize line endings. Saving would then rewrite the whole file.
+    this.locked = this.state.value() !== value;
+    if (this.locked) {
+      this.state.release();
+      this.state = this.newState(value, true);
+    }
+    this.dirty = Boolean(draft);
+    this.state.on("change", (_event, cx) => {
+      if (this.locked) return;
+      this.dirty = this.state.value() !== this.base;
+      this.unsavedDraft = true;
+      cx.notify();
+    });
+  }
+
+  storeDraft() {
+    this.unsavedDraft = false;
+    if (this.dirty) localStorage.setItem("draft", JSON.stringify({ base: this.base, text: this.state.value() }));
+    else localStorage.removeItem("draft");
+  }
+
+  tick(cx) {
+    if (!this.state) return;
+    if (this.unsavedDraft) this.storeDraft();
+    if (this.reading || this.saving || window()?.active === false) return;
+    this.reading = true;
+    cx.spawn(async (cx) => {
+      try {
+        const text = await readTextFile(this.file);
+        if (this.saving || !this.state || text === this.disk) return;
+        this.disk = text;
+        if (!this.dirty && text !== null) this.show(text, null);
+        cx.notify();
+      } catch {
+        // A file that is being replaced can fail one read. The next tick reads again.
+      } finally {
+        this.reading = false;
+      }
+    });
+  }
+
+  conflict() {
+    return this.dirty && this.disk !== this.base;
+  }
+
+  save(cx) {
+    if (!this.dirty || this.locked || this.saving) return;
+    if (this.conflict()) {
+      notify({ title: "Chưa lưu", body: "File đã đổi trên đĩa. Hãy chọn bản cần giữ.", level: "warning" });
+      return;
+    }
+    const text = this.state.value();
+    this.saving = true;
+    cx.spawn(async (cx) => {
+      try {
+        // Herdr refuses the write when the file no longer matches `base`.
+        await writeTextFile(this.file, text, this.base);
+        this.base = this.disk = text;
+        this.dirty = this.state.value() !== text;
+        this.storeDraft();
+      } catch (error) {
+        notify({ title: "Lưu thất bại", body: String(error?.message ?? error), level: "error" });
+      } finally {
+        this.saving = false;
+        cx.notify();
+      }
+    });
+  }
+
+  /** Keeps the person's text. The next save replaces the version on disk. */
+  keepMine(cx) {
+    this.base = this.disk;
+    this.dirty = this.state.value() !== this.base;
+    this.closeDisk();
+    this.storeDraft();
+    cx.notify();
+  }
+
+  takeDisk(cx) {
+    this.closeDisk();
+    this.dirty = false;
+    this.storeDraft();
+    this.show(this.disk, null);
+    cx.notify();
+  }
+
+  toggleDisk(cx) {
+    if (this.diskState) this.closeDisk();
+    else this.diskState = this.newState(this.disk ?? "", true);
+    cx.notify();
+  }
+
+  closeDisk() {
+    this.diskState?.release();
+    this.diskState = null;
+  }
+
+  askTrash() {
+    this.deleting = true;
+    openOverlay({
+      mod: "confirm", kind: "dialog", width: 440, height: 190,
+      props: { title: "Chuyển vào Thùng rác?", detail: this.path, command: { name: `${MOD}.delete-confirmed` } },
+    });
+  }
+
+  async trash(cx) {
+    const command = { macos: ["/usr/bin/trash", [this.file]], linux: ["gio", ["trash", this.file]] }[window()?.platform];
+    try {
+      if (!command) throw new Error("Chưa hỗ trợ xoá file trên hệ điều hành này.");
+      const result = await exec(command[0], command[1]);
+      if (result.code !== 0) throw new Error(result.stderr.trim() || "Không chuyển được file vào Thùng rác.");
+      this.closeDisk();
+      this.dirty = false;
+      this.storeDraft();
+      this.state?.release();
+      this.state = null;
+      this.message = "File đã được chuyển vào Thùng rác.";
+    } catch (error) {
+      notify({ title: "Xoá thất bại", body: String(error?.message ?? error), level: "error" });
+    }
+    cx.notify();
+  }
+
+  close() {
+    if (this.state && this.unsavedDraft) this.storeDraft();
+  }
+
+  conflictBar() {
+    const t = theme();
+    return h_flex().flex_none().px(12).py(6).gap(8).items_center().flex_wrap().bg(t.surface).text_size(12)
+      .child(div().text_color(t.blocked).child(this.disk === null ? "File đã bị xoá trên đĩa." : "File đã đổi trên đĩa."))
+      .when(this.disk !== null, (el) => el
+        .child(button("disk-view", this.diskState ? "Xem bản của tôi" : "Xem bản trên đĩa", (_e, cx) => this.toggleDisk(cx)))
+        .child(button("disk-take", "Lấy bản trên đĩa", (_e, cx) => this.takeDisk(cx))))
+      .child(button("disk-keep", "Giữ bản của tôi", (_e, cx) => this.keepMine(cx)));
+  }
+
+  content() {
+    if (!this.state) return note(this.message);
+    if (this.mode === "view" && !this.diskState) {
+      return v_flex().id("editor-markdown").flex_1().min_h(0).overflow_y_scrollbar().p(16)
+        .child(TextView.markdown("markdown", markdownBody(this.state.value())).raw_html(false).scrollable(false).selectable(true));
+    }
+    const font = settings();
+    return Editor.new(this.diskState ?? this.state).font_family(font.font_family).text_size(font.font_size).flex_1().min_h(0);
+  }
+
+  render() {
+    const t = theme(), open = Boolean(this.state);
+    return v_flex().id("editor").size_full().min_h(0).bg(t.background).text_color(t.foreground).text_size(13)
+      .track_focus(this.focus)
+      .on_key_down((event, cx) => {
+        if (event.keystroke !== "cmd-s" && event.keystroke !== "ctrl-s") return;
+        this.save(cx);
+        cx.stop_propagation();
+      })
+      .child(h_flex().h(38).flex_none().px(12).gap(8).items_center().border_b(1).border_color(t.border)
+        .child(div().flex_1().min_w(0).truncate().text_color(t.muted).child(`${this.path ?? ""}${this.dirty ? "  • chưa lưu" : ""}`))
+        .when(open && this.locked, (el) => el.child(div().text_size(12).text_color(t.dim).child("Chỉ đọc: ký tự xuống dòng không được giữ nguyên")))
+        .when(open && this.markdown, (el) => el
+          .child(button("mode-view", "Xem", (_e, cx) => { this.mode = "view"; cx.notify(); }, { on: this.mode === "view" }))
+          .child(button("mode-edit", "Sửa", (_e, cx) => { this.mode = "edit"; cx.notify(); }, { on: this.mode === "edit" })))
+        .when(open && !this.locked, (el) => el.child(button("file-save", "Lưu", (_e, cx) => this.save(cx), { dim: !this.dirty })))
+        .when(open, (el) => el.child(button("file-trash", "Xoá", () => this.askTrash()))))
+      .when(open && this.conflict(), (el) => el.child(this.conflictBar()))
+      .child(this.content());
+  }
+}
```

### 17. `[NEW]` `src/commands/setup/herdr.ts`

- **Status**: `[ ]`
- **Task Type**: `code`
- **Wave**: `4 (Track Dev)`
- **Context**: Xử lý `setup --herdr` tách khỏi `command.ts`.
- **Target Symbols / AST Seams**: `runHerdrSetup`.
- **Invariants**: Hiện đề xuất trước; chỉ ghi khi có `--yes` hoặc người dùng đồng ý.
- **Depends On**: `test/commands/setup/herdr.test.ts`, `src/core/herdr/sync.ts`.

> **Action**: Tạo luồng đề xuất, phê duyệt và báo kết quả.

**Decision (Ponytail)**: Dùng `deps.prompts.confirm` có sẵn.

```diff
--- /dev/null
+++ b/src/commands/setup/herdr.ts
@@ -0,0 +1,64 @@
+import type { ProgramDeps } from '@/cli/deps.js';
+import { applyHerdrSync, inspectHerdrSync, removeHerdrSync } from '@/core/herdr/sync.js';
+
+export interface HerdrSetupOptions {
+    yes?: boolean;
+    json?: boolean;
+    force?: boolean;
+    dryRun?: boolean;
+    herdr?: string | boolean;
+}
+
+const LAYOUT_HINT = 'Open the layout: herdr-app do layout.switch \'{"name":"only-one"}\'';
+
+export async function runHerdrSetup(deps: ProgramDeps, options: HerdrSetupOptions): Promise<void> {
+    const action = typeof options.herdr === 'string' ? options.herdr : 'install';
+    if (action !== 'install' && action !== 'remove') {
+        throw new Error(`Unknown --herdr action '${action}'. Use install or remove.`);
+    }
+
+    const proposal = await inspectHerdrSync();
+
+    if (options.json && options.dryRun) {
+        deps.stdout(JSON.stringify({ action, dryRun: true, mode: 'herdr', ...proposal }, null, 2));
+        return;
+    }
+
+    if (!options.json) {
+        deps.stdout(`Herdr ${action} in ${proposal.appHome} (tested with Herdr ${proposal.testedAppVersion})`);
+
+        for (const item of proposal.items) {
+            const step = action === 'remove' ? (item.installedVersion ? 'REMOVE' : 'SKIP') : item.action;
+            deps.stdout(`  ${step.padEnd(8)} ${item.id}@${item.version} (${item.source})`);
+        }
+    }
+
+    if (options.dryRun) return;
+
+    if (!options.yes) {
+        if (options.json || !deps.prompts) throw new Error('Review with --dry-run, then run again with --yes.');
+
+        const approved = await deps.prompts.confirm({ default: false, message: `Apply this Herdr ${action}?` });
+        if (!approved) {
+            deps.stdout('Cancelled. Nothing changed.');
+            return;
+        }
+    }
+
+    const result = action === 'remove' ? await removeHerdrSync() : await applyHerdrSync({ force: options.force });
+
+    if (options.json) {
+        deps.stdout(JSON.stringify({ action, ok: true, mode: 'herdr', ...result }, null, 2));
+        return;
+    }
+
+    deps.stdout(`Done: ${result.written.join(', ') || 'nothing to change'}`);
+
+    if (result.backupDir) deps.stdout(`Previous files: ${result.backupDir}`);
+
+    for (const warning of result.warnings) {
+        deps.stdout(`Warning: ${warning}`);
+    }
+
+    if (action === 'install') deps.stdout(LAYOUT_HINT);
+}
```

### 18. `[NEW]` `assets/agents/herdr/mods/only-one-workspace/main.js`

- **Status**: `[ ]`
- **Task Type**: `code`
- **Wave**: `5 (Track Dev)`
- **Context**: Điểm vào của mod, chọn view theo `props.view`.
- **Target Symbols / AST Seams**: `OnlyOneWorkspace`.
- **Invariants**: Báo rõ khi tên view không tồn tại.
- **Depends On**: `assets/agents/herdr/mods/only-one-workspace/views/agents.js`, `assets/agents/herdr/mods/only-one-workspace/views/bar.js`, `assets/agents/herdr/mods/only-one-workspace/views/board.js`, `assets/agents/herdr/mods/only-one-workspace/views/editor.js`, `assets/agents/herdr/mods/only-one-workspace/views/files.js`.

> **Action**: Nối năm view vào một mod.

**Decision (Ponytail)**: Một mod duy nhất giúp cài và cập nhật một thư mục.

```diff
--- /dev/null
+++ b/assets/agents/herdr/mods/only-one-workspace/main.js
@@ -0,0 +1,26 @@
+// One mod, five views. The layout picks a view with props.view.
+import { View, div } from "gpui-kit";
+import { props } from "herdr";
+import { AgentSummary } from "./views/agents.js";
+import { GitBar } from "./views/bar.js";
+import { Board } from "./views/board.js";
+import { FileEditor } from "./views/editor.js";
+import { Files } from "./views/files.js";
+
+const VIEWS = { agents: AgentSummary, bar: GitBar, board: Board, editor: FileEditor, files: Files };
+
+export default class OnlyOneWorkspace extends View {
+  init(_props, cx) {
+    const Shown = VIEWS[props()?.view ?? "board"];
+    this.shown = Shown ? new Shown() : null;
+    this.shown?.init?.(cx);
+  }
+
+  render(cx) {
+    return this.shown ? this.shown.render(cx) : div().p(10).child(`Không có view "${props()?.view}"`);
+  }
+
+  close(cx) {
+    return this.shown?.close?.(cx);
+  }
+}
```

### 19. `[MODIFY]` `src/commands/setup/command.ts`

- **Status**: `[ ]`
- **Task Type**: `code`
- **Wave**: `5 (Track Dev)`
- **Context**: Lệnh `setup` chưa có lựa chọn Herdr.
- **Target Symbols / AST Seams**: `SetupCommandOptions`, `createSetupCommand`.
- **Invariants**: Giữ 5 lệnh công khai (CLI-014); giữ nguyên các mode hiện có.
- **Depends On**: `src/commands/setup/herdr.ts`.

> **Action**: Thêm option `--herdr [action]`.

**Decision (Ponytail)**: Mở rộng `setup`, không thêm lệnh mới.

```diff
--- a/src/commands/setup/command.ts
+++ b/src/commands/setup/command.ts
@@ -11,6 +11,8 @@ import { createUpdateCommand } from '@/commands/update/command.js';
 import { COLORS } from '@/constants/index.js';
 import { applyLinterSync, inspectLinterSync, type LinterGroup, type LinterSeverity } from '@/core/linter/sync.js';
 
+import { runHerdrSetup } from './herdr.js';
+
 export interface SetupCommandOptions {
     mcp?: string;
     rule?: string;
@@ -27,6 +29,7 @@ export interface SetupCommandOptions {
     global?: boolean;
     ignore?: boolean;
     dryRun?: boolean;
+    herdr?: string | boolean;
     linter?: string | boolean;
     severity?: LinterSeverity;
 }
@@ -75,6 +78,7 @@ export function createSetupCommand(deps: ProgramDeps): Command {
             '--linter [stacks]',
             'Sync standalone ESLint v9 rules by stack group (auto or architecture,typescript,clean-code,imports,reactjs,nextjs,nestjs,tests,jest,design-system,i18n)',
         )
+        .option('--herdr [action]', 'Install or remove the only-one workspace layout for Herdr Desktop (install or remove)')
         .option('--severity <level>', 'Override ESLint rule severity (warn or error)')
         .option('--update', 'Refresh already-installed skills, rules, hooks, and combos', false)
         .option('--prune', 'Remove orphaned assets when used with --update', false)
@@ -97,6 +101,11 @@ export function createSetupCommand(deps: ProgramDeps): Command {
                 `  - ${COLORS.dim('For chat-driven management with approval gates, invoke /only-one-agent-setup.')}`,
         )
         .action(async (pathArg: string | undefined, options: SetupCommandOptions) => {
+            if (options.herdr) {
+                await runHerdrSetup(deps, options);
+                return;
+            }
+
             const { mode, targets } = resolveMode(options);
             const tools = splitCsv(options.tool);
             const scope = options.global ? 'global' : 'project';
```

### 20. `[MODIFY]` `README.md`

- **Status**: `[ ]`
- **Task Type**: `non-code`
- **Wave**: `5 (Track Dev)`
- **Context**: README chưa hướng dẫn bộ Herdr.
- **Target Symbols / AST Seams**: Mục `### setup`.
- **Invariants**: Chỉ thêm một mục, giữ nguyên phần khác.
- **Depends On**: `src/commands/setup/command.ts`.

> **Action**: Thêm hướng dẫn cài, gỡ, phím tắt và giới hạn.

**Decision (Ponytail)**: Một mục ngắn là đủ.

```diff
--- a/README.md
+++ b/README.md
@@ -50,6 +50,21 @@ Predefined combos:
 - **`frontend-flow`**: Next.js / React skill + `typescript-architecture` rule + `browser-tester` & `codebase-scout` sub-agents.
 - **`backend-flow`**: NestJS skill + `typescript-architecture` rule + `api-tester`, `terminal-runner`, & `codebase-scout` sub-agents.
 
+#### Herdr Desktop workspace
+
+Install a Herdr Desktop layout with agent counts, an `only-one` board, a source tree with a small editor, and a Git panel.
+```bash
+only-one setup --herdr --dry-run      # Preview, no changes
+only-one setup --herdr --yes          # Install or update
+only-one setup --herdr remove --yes   # Move the installed files to a backup folder
+herdr-app do layout.switch '{"name":"only-one"}'
+```
+
+- Your own layouts, mods, and `keys.json` stay unchanged. Replaced files go to `~/.config/herdr-app/only-one-backups/`.
+- The Git panel is [Better Changes](https://github.com/munza/herdr-mods) (Apache-2.0), pinned to one commit.
+- To toggle a panel by key, bind `layout.toggle:board` or `layout.toggle:panel` in Herdr's `keys.json`.
+- Local repositories only. Moving a file to Trash works on macOS 15+ and on Linux with `gio`.
+
 ### `doctor`
 Check Node/Git readiness, IDE settings, extensions, MCPs, skills drift & frontmatter, 15 canonical hooks, 6 sub-agents, archive graph lint (`INDEX.md <= 2.5 KB`, `archives/*.md <= 10 KB`), and plaintext secret leaks (always redacted).
 ```bash
```
