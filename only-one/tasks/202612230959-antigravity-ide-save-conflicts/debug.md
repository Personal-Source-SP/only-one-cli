---
status: fixed
slug: antigravity-ide-save-conflicts
created_at: 2026-12-23T02:59:00Z
started_at: 2026-12-23 09:59:00
completed_at: 2026-12-23
reproduction_test: npx vitest run test/hooks
pr_url: ~
branch: ~
apply_mode: current-branch
depends_on: []
---

# Debug: IDE liên tục bắt xử lý xung đột khi lưu file

> **Phụ thuộc (`depends_on`)**: Không
>
> **Chế độ Apply (`apply_mode`)**: `current-branch`
> - [x] `current-branch` — Apply trực tiếp trên nhánh hiện tại (dùng Baseline Snapshot)
> - [ ] `worktree-auto-merge` — Worktree riêng + tự động merge và dọn khi 100% test PASS
> - [ ] `worktree-no-merge` — Worktree riêng + tự động mở PR tiếng Việt
> - [ ] `new-branch` — Tạo nhánh `task/<slug>` ngay tại chỗ

## Section 1. Diagnosis & Directory Structure Changes

### Symptom (Triệu chứng)
- **Thực tế**: Antigravity báo `Unable to write file ... (Error: File Modified Since)` khi lưu file agent vừa sửa.
- **Kỳ vọng**: Lưu file bình thường sau khi agent hoàn tất.
- **Phạm vi ảnh hưởng**: Log IDE ghi 67 lỗi trong 23 đợt, từ 14/12 đến 22/12/2026.

### Reproduction (Tái hiện lỗi)
- **Điều kiện kích hoạt**: `edit_file` sửa file, lệnh terminal ghi đè cùng file, sau đó người dùng lưu.
- **Red Test**: `test/hooks/pre-tool-dispatcher.test.ts` và `test/hooks/hooks-integrity.test.ts`.
- **Lệnh chạy**: `npx vitest run test/hooks`
- **Giới hạn**: Test khóa phần chặn lệnh và schema. Xung đột trong giao diện IDE chưa được tái hiện tự động.

### Evidence (Bằng chứng thực nghiệm)
- **Log IDE và transcript**: Cả 16 đợt từ 21/12 đều có `edit_file` và lệnh terminal ghi file trước khi xung đột. Bảy đợt cũ hơn không có dữ liệu agent để đối chiếu.
- **Ví dụ `access.ts` ngày 21/12**: `edit_file` 22:32:01, `eslint --fix` 22:32:18 đến 22:35:48, xung đột 22:36:42.
- **Nhóm đối chứng**: 555 cặp file/ngày có cùng mẫu nhưng không xung đột. Mẫu này là điều kiện cần, chưa đủ; buffer IDE còn phải chưa lưu.
- **Hook không chạy**: 0/49 hội thoại Antigravity có state của hook. Claude Code có 8 session với 618 lần gọi.
- **Schema**: [Tài liệu Antigravity](https://antigravity.google/docs/hooks) yêu cầu mảng `hooks` trong mỗi nhóm matcher. File hiện tại đặt `command` trực tiếp ở nhóm.

### Root Cause (Nguyên nhân gốc rễ)
- **Nguyên nhân cơ học**: Agent ghi cùng file qua hai kênh: buffer IDE (`edit_file`) và đĩa (`eslint --fix`, `prettier --write`, `writeFileSync`).
- **Cơ chế kích hoạt**: Buffer chưa lưu mang mốc thời gian cũ, nên IDE từ chối ghi khi file trên đĩa đã đổi.
- **Vì sao quy tắc cũ không đủ**: `WF-015` chỉ bảo vệ `plan.md`/`debug.md`. `Single-Channel File Write` trong skill là lời nhắc, không có gì cưỡng chế.
- **Vì sao hook không chặn được**: `hooks.json` sai schema Antigravity, nên hook không chạy và không báo lỗi.

### Hypotheses Rejected (Giả thuyết đã bác bỏ)
- **"Stop hook tự format file"**: Sai. Hook dùng `prettier --check`, chỉ đọc.
- **"Lỗi chỉ xảy ra với `plan.md`"**: Sai. 15/16 đợt gần nhất là file mã nguồn.

### Fix Constraints (Ràng buộc khi vá lỗi)
- Chỉ chặn trong Antigravity. Claude Code ghi thẳng ra đĩa nên không bị ảnh hưởng.
- Chỉ chặn khi session đã sửa file; tắt riêng được bằng `ONLY_ONE_DISABLED_HOOKS`.
- Lệnh chỉ đọc (`--check`, `--fix-dry-run`) vẫn được chạy.
- **Tác động cần duyệt**: Sửa schema sẽ bật mọi hook có sẵn trong Antigravity, gồm GateGuard, chặn lệnh nặng khi lập kế hoạch và chặn `--no-verify`.
- **Nghiệm thu thủ công**: Cập nhật bản global, khởi động lại IDE, cho agent sửa một file rồi chạy `npx eslint --fix <file>`. Lệnh phải bị từ chối.

### Ngoài phạm vi (đã phát hiện, không sửa)
- Bản cài theo project ghi vào `.gemini/hooks.json`; tài liệu yêu cầu `.agents/hooks.json`. Bản global không bị ảnh hưởng.
- `git commit` kích hoạt `lint-staged` vẫn có thể ghi đè file đang mở. Cần lưu file trước khi commit.
- Script `npm test` của repo này gọi `npm run format`, nên cũng ghi file; hook không nhận ra trường hợp này.
- Các chuỗi mô tả "15 hooks" trong README và phần trợ giúp CLI chưa được đổi thành 16.
- Chín test fail có sẵn khi chạy toàn bộ suite trong bản sao; danh sách giống hệt trước và sau bản vá.

### Defect Call Trace / State Divergence Flow
```mermaid
sequenceDiagram
    participant Agent
    participant Buffer as "IDE buffer"
    participant Disk as "File trên đĩa"
    actor User
    Agent->>Buffer: "edit_file (chưa lưu)"
    Agent->>Disk: "npx eslint --fix"
    Note over Buffer,Disk: "Hai phiên bản lệch nhau"
    User->>Buffer: "Save"
    Buffer--xDisk: "File Modified Since"
```

### Directory Structure Changes
```text
.
├── assets/agents/hooks/
│   ├── [MODIFY] hooks.json                    # Đúng schema Antigravity
│   ├── [MODIFY] hooks.metadata.json           # Đăng ký hook thứ 16
│   └── [MODIFY] pre-tool-dispatcher.mjs       # pre:ide-buffer-shield
├── src/core/doctor/
│   └── [MODIFY] security-audit.ts             # Kiểm tra đủ 16 hook
└── test/hooks/
    ├── [MODIFY] hooks-integrity.test.ts       # Khóa schema
    └── [MODIFY] pre-tool-dispatcher.test.ts   # Khóa hành vi chặn
```

## Section 2. Defect User Story & Reproduction Scenarios

### Story 1: Chặn ghi file hai kênh [BUGFIX]
- **User Story**: Là developer, tôi cần lưu file agent vừa sửa mà không phải xử lý xung đột.
- **Actual Defect Scenario**: Agent chạy `eslint --fix` lên file vừa sửa bằng `edit_file`.
- **Expected Acceptance Scenario**: Hook từ chối lệnh và hướng dẫn sửa qua `edit_file`.
  - *Test trường hợp: TC-01, TC-02, TC-03*

### Story 2: Hook thực sự chạy trong Antigravity [BUGFIX]
- **User Story**: Là developer, tôi cần hook an toàn hoạt động trong Antigravity.
- **Actual Defect Scenario**: `hooks.json` sai schema nên hook bị bỏ qua.
- **Expected Acceptance Scenario**: Mỗi nhóm matcher có mảng `hooks` chứa handler.
  - *Test trường hợp: TC-04, TC-05*

## Section 3. Test Cases & Verification Matrix

- **Verification Evidence**: [evidence.md](file:///Users/kiem/Sources/Personal/only-one-cli/only-one/tasks/202612230959-antigravity-ide-save-conflicts/evidence.md)

### 3.1. Defect & Invariant Traceability Matrix
| Tiêu chí Lỗi / Invariant | Mô tả Tái hiện / Ràng buộc | Test Cases / Tasks Đáp ứng | Trạng thái |
| :--- | :--- | :--- | :---: |
| **`DEF-1`** | Terminal ghi đè file đã sửa qua IDE | `TC-01`, Task 1, 4 | 🟢 100% Phủ |
| **`DEF-2`** | Hook không chạy do sai schema | `TC-04`, Task 2, 3 | 🟡 Cần nghiệm thu trong IDE |
| **`INV-1`** | Không chặn nhầm lệnh an toàn | `TC-02`, `TC-03` | 🟢 100% Phủ |
| **`INV-2`** | Danh mục hook đồng bộ với doctor | `TC-05`, Task 5, 6 | 🟢 100% Phủ |

### 3.2. Test Case Specification Matrix
| Test ID | Defect Ref | Story / Module | Tên Test Case (`it / test`) | Điều kiện / Dữ liệu đầu vào | Kết quả kỳ vọng (Assertions) | Loại test | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :---: |
| `TC-01` | `DEF-1` | Story 1 | chặn terminal ghi đè file đã sửa | 7 lệnh ghi file | `blockedBy: pre:ide-buffer-shield` | Unit | `[x]` |
| `TC-02` | `INV-1` | Story 1 | cho qua lệnh không ghi đè | 5 lệnh chỉ đọc hoặc ghi file khác | `decision: allow` | Unit | `[x]` |
| `TC-03` | `INV-1` | Story 1 | cho qua khi ngoài phạm vi | Chưa sửa file, Claude Code, hook tắt | `decision: allow` | Unit | `[x]` |
| `TC-04` | `DEF-2` | Story 2 | bọc handler trong mảng hooks | `hooks.json` | Đúng schema tài liệu | Unit | `[x]` |
| `TC-05` | `INV-2` | Story 2 | khai báo đủ 16 hook ID | `hooks.metadata.json` | 16 ID | Unit | `[x]` |

### Automated Test Execution Commands
- `npx vitest run test/hooks`
- `npx vitest run test/core/hook test/commands/doctor`
- `npx tsc --noEmit -p tsconfig.json`

## Section 4. File Changes

### 1. `[MODIFY]` `test/hooks/pre-tool-dispatcher.test.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `1 (Track QA)`
- **Depends On**: None.
- **Context**: Chưa có test cho lệnh terminal ghi đè file đã sửa.
- **Target Symbols / AST Seams**: `describe('pre:ide-buffer-shield')`.
- **Invariants**: Kiểm tra cả lệnh bị chặn lẫn lệnh được phép.

> **Action**: Thêm test tái hiện Red cho hook chặn.

**Test checklist**
- [ ] Đã tái sử dụng fixture/helper hiện có.
- [ ] Không lặp lại thiết lập dư thừa.
- [ ] Test chỉ bao phủ hành vi lỗi cần vá.
- [ ] Sử dụng bộ công cụ test sẵn có của dự án.
- **Decision**: Tái sử dụng `normalizeHookPayload` và `evaluatePreToolUse`.
- **Rejected alternative**: Test qua tiến trình con; chậm hơn và không tăng độ phủ.

```diff
diff --git a/test/hooks/pre-tool-dispatcher.test.ts b/test/hooks/pre-tool-dispatcher.test.ts
index 0a71d69..b77b1d6 100644
--- a/test/hooks/pre-tool-dispatcher.test.ts
+++ b/test/hooks/pre-tool-dispatcher.test.ts
@@ -114,3 +114,46 @@ describe('PreToolUse Single-Process Dispatcher (8 Hooks)', () => {
         expect(mcpRes.warnings.some((w: string) => w.includes('pre:mcp-health-check'))).toBe(true);
     });
+
+    describe('pre:ide-buffer-shield', () => {
+        const run = (command: string, options: { ide?: 'claude'; edited?: string[]; env?: Record<string, string> } = {}) => {
+            const payload =
+                options.ide === 'claude'
+                    ? { cwd: tempDir, tool_name: 'Bash', tool_input: { command } }
+                    : { workspacePaths: [tempDir], toolCall: { name: 'run_command', args: { CommandLine: command } } };
+            return evaluatePreToolUse(normalizeHookPayload(payload), {
+                cwd: tempDir,
+                env: options.env ?? {},
+                state: { readFiles: [], mcpFailures: {}, editedFiles: options.edited ?? [join(tempDir, 'src/a.ts')] },
+            });
+        };
+
+        it.each([
+            'npx eslint --fix src/a.ts && npm run build',
+            'npx eslint --fix .',
+            'npx prettier --write src',
+            'npm run lint:fix',
+            'npm run format && npm test',
+            `node -e 'fs.writeFileSync("src/a.ts", s)'`,
+            "sed -i '' 's/a/b/' src/a.ts",
+        ])('chặn terminal ghi đè file đã sửa qua IDE: %s', (command) => {
+            expect(run(command).blockedBy).toBe('pre:ide-buffer-shield');
+        });
+
+        it.each([
+            'npx eslint src/a.ts',
+            'npx eslint --fix-dry-run --format json src/a.ts',
+            'npm run format:check',
+            'npx prettier --check src/a.ts',
+            `node -e 'fs.writeFileSync("tmp/out.json", s)'`,
+        ])('cho qua lệnh không ghi đè file đã sửa: %s', (command) => {
+            expect(run(command).decision).toBe('allow');
+        });
+
+        it('cho qua khi chưa sửa file nào, khi dùng Claude Code hoặc khi tắt hook', () => {
+            const command = 'npx eslint --fix src/a.ts';
+            expect(run(command, { edited: [] }).decision).toBe('allow');
+            expect(run(command, { ide: 'claude' }).decision).toBe('allow');
+            expect(run(command, { env: { ONLY_ONE_DISABLED_HOOKS: 'pre:ide-buffer-shield' } }).decision).toBe('allow');
+        });
+    });
 });
```

### 2. `[MODIFY]` `test/hooks/hooks-integrity.test.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `1 (Track QA)`
- **Depends On**: None.
- **Context**: Test hiện tại không kiểm tra schema của `hooks.json`.
- **Target Symbols / AST Seams**: `describe('Hooks Architecture Integrity')`.
- **Invariants**: Khóa cấu trúc handler theo tài liệu Antigravity.

> **Action**: Thêm test schema và cập nhật số lượng hook.

**Test checklist**
- [ ] Đã tái sử dụng fixture/helper hiện có.
- [ ] Không lặp lại thiết lập dư thừa.
- [ ] Test chỉ bao phủ hành vi lỗi cần vá.
- [ ] Sử dụng bộ công cụ test sẵn có của dự án.
- **Decision**: Mở rộng file test sẵn có.
- **Rejected alternative**: Tạo file test mới; trùng phần thiết lập.

```diff
diff --git a/test/hooks/hooks-integrity.test.ts b/test/hooks/hooks-integrity.test.ts
index e630780..e1737bc 100644
--- a/test/hooks/hooks-integrity.test.ts
+++ b/test/hooks/hooks-integrity.test.ts
@@ -18,10 +18,11 @@ describe('Hooks Architecture Integrity', () => {
     });
 
-    it('declares all 15 canonical hook IDs in hooks.metadata.json', () => {
+    it('declares all 16 canonical hook IDs in hooks.metadata.json', () => {
         const metaPath = join(hooksDir, 'hooks.metadata.json');
         expect(existsSync(metaPath)).toBe(true);
         const meta = JSON.parse(readFileSync(metaPath, 'utf8'));
-        expect(meta.hooks).toHaveLength(15);
+        expect(meta.hooks).toHaveLength(16);
         const ids = meta.hooks.map((h: { id: string }) => h.id);
+        expect(ids).toContain('pre:ide-buffer-shield');
         expect(ids).toContain('pre:no-secrets');
         expect(ids).toContain('pre:gateguard-read-before-edit');
@@ -32,3 +33,11 @@ describe('Hooks Architecture Integrity', () => {
         expect(ids).toContain('session:start-hydrate');
     });
+
+    it.each(['PreToolUse', 'PostToolUse'])('bọc handler Antigravity %s trong mảng hooks theo đúng schema', (eventName) => {
+        const config = JSON.parse(readFileSync(join(hooksDir, 'hooks.json'), 'utf8'));
+        for (const group of config.hooks[eventName]) {
+            expect(group.command).toBeUndefined();
+            expect(group.hooks).toEqual([{ type: 'command', command: expect.stringContaining('-dispatcher.mjs') }]);
+        }
+    });
 });
```

### 3. `[MODIFY]` `assets/agents/hooks/hooks.json`

- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: `2 (Track Dev)`
- **Depends On**: ### 2.
- **Context**: `command` nằm sai cấp nên Antigravity bỏ qua hook.
- **Target Symbols / AST Seams**: `PreToolUse`, `PostToolUse`.
- **Invariants**: Giữ nguyên matcher và lệnh.

> **Action**: Bọc handler trong mảng `hooks`.

**Ponytail checklist**
- [ ] Bắt buộc theo nguyên nhân gốc đã chứng minh.
- [ ] Đã rà soát mã nguồn và phụ thuộc sẵn có.
- [ ] Không tạo logic trùng lặp hay mở rộng suy đoán.
- [ ] Diff tối thiểu đảm bảo tính đúng đắn và an toàn.
- **Decision**: `mergeHooksSection` tự thay mục cũ khi cập nhật; đã thử với cấu hình thật.
- **Rejected alternative**: Viết migration riêng; không cần thiết.

```diff
diff --git a/assets/agents/hooks/hooks.json b/assets/agents/hooks/hooks.json
index 751b8b7..25e1cf8 100644
--- a/assets/agents/hooks/hooks.json
+++ b/assets/agents/hooks/hooks.json
@@ -4,5 +4,10 @@
       {
         "matcher": "run_command|write_file|edit_file|write_to_file|replace_file_content|multi_replace_file_content|Bash|PowerShell|Write|Edit|^mcp__",
-        "command": "node .agents/hooks/pre-tool-dispatcher.mjs --ide antigravity"
+        "hooks": [
+          {
+            "type": "command",
+            "command": "node .agents/hooks/pre-tool-dispatcher.mjs --ide antigravity"
+          }
+        ]
       }
     ],
@@ -10,5 +15,10 @@
       {
         "matcher": "read_file|view_file|write_file|edit_file|write_to_file|replace_file_content|multi_replace_file_content|^mcp__",
-        "command": "node .agents/hooks/post-stop-dispatcher.mjs --event post"
+        "hooks": [
+          {
+            "type": "command",
+            "command": "node .agents/hooks/post-stop-dispatcher.mjs --event post"
+          }
+        ]
       }
     ]
```

### 4. `[MODIFY]` `assets/agents/hooks/pre-tool-dispatcher.mjs`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Depends On**: ### 1.
- **Context**: Không hook nào chặn terminal ghi đè file đang mở trong IDE.
- **Target Symbols / AST Seams**: `evaluatePreToolUse`, `rewritesEditedFile`.
- **Invariants**: Chỉ áp dụng cho Antigravity và khi `editedFiles` có dữ liệu.

> **Action**: Thêm `pre:ide-buffer-shield`.

**Ponytail checklist**
- [ ] Bắt buộc theo nguyên nhân gốc đã chứng minh.
- [ ] Đã rà soát mã nguồn và phụ thuộc sẵn có.
- [ ] Không tạo logic trùng lặp hay mở rộng suy đoán.
- [ ] Diff tối thiểu đảm bảo tính đúng đắn và an toàn.
- **Decision**: Tái sử dụng `state.editedFiles` do PostToolUse ghi.
- **Rejected alternative**: Chỉ thêm lời nhắc trong skill; quy tắc tương tự đã bị agent bỏ qua.

```diff
diff --git a/assets/agents/hooks/pre-tool-dispatcher.mjs b/assets/agents/hooks/pre-tool-dispatcher.mjs
index b4cda1a..ca0a0cd 100644
--- a/assets/agents/hooks/pre-tool-dispatcher.mjs
+++ b/assets/agents/hooks/pre-tool-dispatcher.mjs
@@ -18,7 +18,17 @@ const PROTECTED_CONFIG_REGEX = /(\.agents\/hooks|\.claude\/hooks|\.gemini\/(conf
 const HEAVY_CMD_REGEX = /\b(npm run build|npm run lint|npm run format:check|tsc\s+--noEmit)\b/i;
 const DESTRUCTIVE_SHELL_REGEX = /(\bgit\s+push\b[^\n]*(--force|-f)\b[^\n]*\b(main|master|production)\b|\bgit\s+reset\s+--hard\b|\brm\s+-[a-z]*r[a-z]*f\s+(\/|\.|~|\*)(\s|$)|\bRemove-Item\b[^\n]*-Recurse[^\n]*-Force[^\n]*([A-Za-z]:\\(\s|$)|\/(\s|$)))/i;
+const BULK_REWRITE_REGEX = /(\beslint\b[^\n|;&]*\s--fix(?=\s|$)|\bprettier\b[^\n|;&]*\s(--write|-w)(?=\s|$)|\b(npm|pnpm|yarn)\s+(run\s+)?(lint:fix|format|prettier|prettier:write)(?=\s|$|[;&|]))/i;
+const SCRIPT_WRITE_REGEX = /(\bsed\s+-i|\bperl\s+-[a-z]*i|writeFileSync|write_text|\bopen\([^)]*['"][wa]['"])/i;
 const CONVENTIONAL_MSG_REGEX = /^(feat|fix|refactor|docs|test|chore|perf|ci|build|style)(\([^)]+\))?!?:\s+.+/;
 const ALLOWED_DOC_REGEX = /(^|\/)(only-one\/(tasks|archives|rules)\/|docs\/|README\.md$|CHANGELOG\.md$|CONTRIBUTING\.md$|LICENSE(\.md)?$|SKILL\.md$|CONTEXT\.md$|CLAUDE\.md$|AGENTS\.md$)/i;
 
+function rewritesEditedFile(command, editedFiles, cwd) {
+    if (editedFiles.length === 0) return false;
+    if (BULK_REWRITE_REGEX.test(command)) return true;
+    if (!SCRIPT_WRITE_REGEX.test(command)) return false;
+    const root = `${normalizePath(resolve(cwd))}/`;
+    return editedFiles.some((file) => command.includes(normalizePath(file).replace(root, '')));
+}
+
 function isInPlanningPhase(cwd) {
     const tasksDir = join(cwd, 'only-one', 'tasks');
@@ -86,4 +96,16 @@ export function evaluatePreToolUse(event, options = {}) {
     }
 
+    // 5b. pre:ide-buffer-shield (standard+, Antigravity only: edit_file leaves unsaved IDE buffers)
+    if (event.ide === 'antigravity' && event.tool === 'Bash' && isHookEnabled('pre:ide-buffer-shield', 'standard', env)) {
+        if (rewritesEditedFile(event.command, state.editedFiles || [], cwd)) {
+            return {
+                decision: 'deny',
+                blockedBy: 'pre:ide-buffer-shield',
+                reason: '🛑 [pre:ide-buffer-shield] Lệnh này ghi đè file đang mở trong IDE và gây xung đột khi lưu. Hãy xem lỗi bằng `npx eslint <file>` hoặc `npx eslint --fix-dry-run --format json <file>`, rồi sửa qua edit_file.',
+                warnings,
+            };
+        }
+    }
+
     // 6. pre:gateguard-read-before-edit (standard+, fail-closed when enabled)
     if ((event.tool === 'Edit' || event.tool === 'Write') && isHookEnabled('pre:gateguard-read-before-edit', 'standard', env)) {
```

### 5. `[MODIFY]` `assets/agents/hooks/hooks.metadata.json`

- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: `2 (Track Dev)`
- **Depends On**: ### 2.
- **Context**: Danh mục hook chưa có ID mới.
- **Target Symbols / AST Seams**: `hooks`, `version`.
- **Invariants**: Giữ nguyên các ID hiện có.

> **Action**: Đăng ký hook và nâng version `1.2.0`.

**Ponytail checklist**
- [ ] Bắt buộc theo nguyên nhân gốc đã chứng minh.
- [ ] Đã rà soát mã nguồn và phụ thuộc sẵn có.
- [ ] Không tạo logic trùng lặp hay mở rộng suy đoán.
- [ ] Diff tối thiểu đảm bảo tính đúng đắn và an toàn.
- **Decision**: Theo mẫu khai báo sẵn có.
- **Rejected alternative**: Không đăng ký; doctor sẽ không phát hiện thiếu hook.

```diff
diff --git a/assets/agents/hooks/hooks.metadata.json b/assets/agents/hooks/hooks.metadata.json
index 85675b5..7704978 100644
--- a/assets/agents/hooks/hooks.metadata.json
+++ b/assets/agents/hooks/hooks.metadata.json
@@ -1,4 +1,4 @@
 {
-  "version": "1.1.0",
+  "version": "1.2.0",
   "managedMarkers": ["pre-tool-dispatcher.mjs", "post-stop-dispatcher.mjs"],
   "hooks": [
@@ -8,4 +8,5 @@
     { "id": "pre:pre-commit-quality", "event": "PreToolUse", "profile": "minimal", "mode": "fail-closed" },
     { "id": "pre:destructive-shell", "event": "PreToolUse", "profile": "minimal", "mode": "fail-closed" },
+    { "id": "pre:ide-buffer-shield", "event": "PreToolUse", "profile": "standard", "mode": "fail-closed" },
     { "id": "pre:gateguard-read-before-edit", "event": "PreToolUse", "profile": "standard", "mode": "fail-closed" },
     { "id": "pre:doc-file-warning", "event": "PreToolUse", "profile": "standard", "mode": "fail-open" },
```

### 6. `[MODIFY]` `src/core/doctor/security-audit.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `3 (Track Dev)`
- **Depends On**: ### 5.
- **Context**: Doctor đang kiểm tra 15 hook.
- **Target Symbols / AST Seams**: `EXPECTED_HOOK_IDS`.
- **Invariants**: Không đổi logic kiểm tra.

> **Action**: Thêm ID mới và cập nhật số lượng.

**Ponytail checklist**
- [ ] Bắt buộc theo nguyên nhân gốc đã chứng minh.
- [ ] Đã rà soát mã nguồn và phụ thuộc sẵn có.
- [ ] Không tạo logic trùng lặp hay mở rộng suy đoán.
- [ ] Diff tối thiểu đảm bảo tính đúng đắn và an toàn.
- **Decision**: Bổ sung vào danh sách sẵn có.
- **Rejected alternative**: Tính số lượng động; ngoài phạm vi lỗi.

```diff
diff --git a/src/core/doctor/security-audit.ts b/src/core/doctor/security-audit.ts
index 436f534..1b2f618 100644
--- a/src/core/doctor/security-audit.ts
+++ b/src/core/doctor/security-audit.ts
@@ -18,4 +18,5 @@ const EXPECTED_HOOK_IDS = [
     'pre:pre-commit-quality',
     'pre:destructive-shell',
+    'pre:ide-buffer-shield',
     'pre:gateguard-read-before-edit',
     'pre:doc-file-warning',
@@ -134,7 +135,7 @@ export async function runHooksHealthChecks(cwd: string): Promise<CheckResult[]>
             category: 'Hooks Health',
             ok: missingIds.length === 0,
-            name: 'hooks: 15 canonical hook IDs',
+            name: 'hooks: 16 canonical hook IDs',
             remediation: missingIds.length === 0 ? undefined : 'Run only-one setup --update --force to refresh hooks',
-            detail: missingIds.length === 0 ? '15/15 canonical hooks registered' : `Missing IDs: ${missingIds.join(', ')}`,
+            detail: missingIds.length === 0 ? '16/16 canonical hooks registered' : `Missing IDs: ${missingIds.join(', ')}`,
         });
     } catch {
```
