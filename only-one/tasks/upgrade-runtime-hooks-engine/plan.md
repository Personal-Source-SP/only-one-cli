---
status: done
slug: upgrade-runtime-hooks-engine
created_at: 2026-12-13T14:31:57+07:00
started_at: 2026-12-13
completed_at: 2026-12-13
pr_url: ~
branch: ~
---

# Plan: Nâng cấp Tầng Runtime Hooks Đa Nền Tảng (Single-Process Dispatcher & Active Guards)

## Section 1. Directory Structure Changes

```text
test/
├── commands/
│   └── [MODIFY] global-commands.test.ts                        # Cập nhật kiểm tra cài đặt pre-tool-dispatcher.mjs toàn cục
├── core/hook/
│   └── [MODIFY] installer.test.ts                              # Mở rộng kiểm thử merge-safe, fail-closed JSON hỏng và uninstallHooks
└── hooks/
    ├── [NEW]    pre-tool-dispatcher.test.ts                    # Kiểm thử 8 PreToolUse hooks (5 fail-closed + 3 active guards)
    ├── [NEW]    post-stop-dispatcher.test.ts                   # Kiểm thử 4 PostToolUse/Failure/Stop hooks & trạng thái phiên
    └── [MODIFY] hooks-integrity.test.ts                        # Cập nhật kiểm tra tính toàn vẹn 12 hooks & metadata JSON

assets/agents/
├── combos/
│   └── [MODIFY] index.ts                                       # Cập nhật danh sách hook IDs mới và tăng semver only-one-flow
└── hooks/
    ├── lib/
    │   └── [NEW]    hook-core.mjs                              # Adapter đa IDE, profile filter, bounded stdin và session state
    ├── [NEW]    pre-tool-dispatcher.mjs                        # 1 tiến trình xử lý 8 PreToolUse hooks (fail-closed & active guards)
    ├── [NEW]    post-stop-dispatcher.mjs                       # 1 tiến trình xử lý PostToolUse, PostToolUseFailure và Batch Stop
    ├── [NEW]    hooks.metadata.json                            # Danh mục 12 Hook IDs, profiles và managed markers
    ├── [MODIFY] hooks.json                                     # Cấu hình Antigravity trỏ sang Node.js dispatchers
    ├── [MODIFY] claude-settings.json                           # Cấu hình Claude Code đầy đủ PreToolUse/PostToolUse/Failure/Stop
    ├── [DELETE] block-heavy-scripts.sh                         # Thay thế bởi pre:block-heavy-planning trong pre-tool-dispatcher.mjs
    ├── [DELETE] no-secrets.sh                                  # Thay thế bởi pre:no-secrets trong pre-tool-dispatcher.mjs
    ├── [DELETE] protect-configs.sh                             # Thay thế bởi pre:protect-configs trong pre-tool-dispatcher.mjs
    └── [DELETE] format-on-edit.sh                              # Thay thế bởi stop:batch-format-typecheck trong post-stop-dispatcher.mjs

src/core/hook/
└── [MODIFY] installer.ts                                       # Nâng cấp Merge-Safe installer theo managed IDs và thêm uninstallHooks
```

### Patterns to Mirror (Chuẩn tham chiếu từ Codebase)

| Hạng mục | Nguồn mẫu | Quy ước cần bám theo |
| :--- | :--- | :--- |
| **Hook Installer** | `src/core/hook/installer.ts:8-98` | Hỗ trợ `isGlobal`, `homeDir`, `tools` (`antigravity`, `claude`), không tạo thư mục `.agents` (`CORE-005`). |
| **Installer Tests** | `test/core/hook/installer.test.ts:9-71` | Dùng `mkdtempSync(join(tmpdir(), ...))` và dọn sạch `rmSync(..., { recursive: true, force: true })` trong `afterEach`. |
| **Asset Hierarchy** | `only-one/rules/core.md:37-40` | Xóa sạch file `.sh` cũ, không giữ facade shim dư thừa (`CORE-006`); tăng semver combo (`CORE-004`). |

---

## Section 2. Story Board (User Journey & Feature Scenarios)

### Story 1: PreToolUse Single-Process Dispatcher (5 Fail-Closed Safety + 3 Active Guards) [NEW]
- **User Story**: Là lập trình viên trên Windows/macOS/Linux, tôi muốn mọi thao tác shell, ghi tệp và gọi MCP đi qua 1 tiến trình Node.js duy nhất để chặn lỗi nguy hiểm mà không bị chậm.
- **Before**: 4 bash scripts chạy rời rạc, hay lỗi trên Windows PowerShell, thiếu chặn `--no-verify`, lệnh phá hủy, sửa mù và cảnh báo file `.md` rác.
- **After**: `pre-tool-dispatcher.mjs` chuẩn hóa payload cho cả Claude Code và Antigravity, thực thi 5 safety hooks fail-closed ở `minimal`+ và 3 active guards ở `standard`+.
- **Key Scenarios**:
  - *Scenario 1 (Happy Path — Safety Block)*: Lệnh `git commit --no-verify` hoặc `git push --force origin main` → chặn ngay với lý do rõ ràng (exit `2` trên Claude, `{ decision: 'deny' }` trên Antigravity).
  - *Scenario 2 (Edge Case — GateGuard Read-Before-Edit)*: Chỉnh sửa tệp đã tồn tại chưa nằm trong `sessionState.readFiles` → chặn yêu cầu đọc tệp trước; sau khi đã đọc hoặc tắt `pre:gateguard-read-before-edit` → cho phép.
  - *Scenario 3 (Failure — Truncated Stdin Fail-Closed)*: Input vượt quá giới hạn byte hoặc JSON hỏng → chặn an toàn thay vì bỏ qua kiểm tra secret.

```mermaid
flowchart LR
    Event["IDE PreToolUse Payload"] --> Norm["hook-core.mjs (Normalize + Profile)"]
    Norm --> Safety["5 Fail-Closed Safety Hooks (minimal+)"]
    Safety -->|"Violation"| Deny["Deny (Exit 2 / JSON deny)"]
    Safety -->|"Pass"| Active["3 Active Guards (GateGuard, Doc-Warn, MCP-Health)"]
    Active -->|"Allow / Warn"| Run["Cho phep thuc thi Tool"]
```

### Story 2: PostToolUse, Failure Tracker & Batch Stop Quality Gate [NEW]
- **User Story**: Là lập trình viên, tôi muốn hệ thống tự ghi nhận tệp đã đọc/đã sửa và lỗi MCP trong phiên, rồi chỉ chạy format + typecheck + quét `console.log` đúng 1 lần khi kết thúc lượt.
- **Before**: `format-on-edit.sh` chạy `npx prettier` sau từng lần sửa đơn lẻ gây chậm; không có theo dõi lỗi MCP hay quét `console.log` cuối lượt.
- **After**: `post-stop-dispatcher.mjs` cập nhật state phiên cực nhẹ sau mỗi tool call, đếm lỗi MCP liên tiếp và gom format/typecheck/quét `console.log` chạy 1 lần ở sự kiện `Stop` (fail-open).
- **Key Scenarios**:
  - *Scenario 1 (Happy Path — Session Tracking)*: Agent đọc `src/a.ts` rồi sửa `src/a.ts` → `readFiles` và `editedFiles` đều ghi nhận đường dẫn chuẩn hóa.
  - *Scenario 2 (Edge Case — MCP Failure Counter)*: MCP `github` lỗi 2 lần liên tiếp → `mcpFailures.github === 2` kích hoạt cảnh báo ở `pre:mcp-health-check`; gọi thành công lại → reset về `0`.
  - *Scenario 3 (Failure — Stop Batch Fail-Open)*: Tệp vừa sửa còn sót `console.log` → phát cảnh báo ở stderr nhưng không chặn kết thúc phiên (exit `0`).

```mermaid
flowchart LR
    Post["PostToolUse / Failure"] --> State["Cap nhat Session State (readFiles, editedFiles, mcpFailures)"]
    State -->|"Event Stop"| Batch["Batch Format + Typecheck + Console.log"]
    Batch --> Warn["Bao cao Fail-Open & Xoa editedFiles"]
```

### Story 3: Merge-Safe & Idempotent Hook Installer [MODIFY]
- **User Story**: Là người dùng đã có sẵn hooks và thiết lập cá nhân trong `.claude/settings.json` hoặc `.gemini/hooks.json`, tôi muốn cài hoặc gỡ hooks của `only-one` mà không mất cấu hình cũ.
- **Before**: `installHooks()` ghi đè toàn bộ tệp JSON cấu hình, xóa sạch hooks và quyền cá nhân có sẵn của người dùng.
- **After**: `installHooks()` merge JSON theo managed marker, bảo toàn 100% cấu hình cá nhân, fail-closed nếu tệp gốc JSON hỏng (tạo `.bak` không ghi đè), và cung cấp `uninstallHooks()` gỡ sạch idempotent.
- **Key Scenarios**:
  - *Scenario 1 (Happy Path — Merge Preserve)*: `settings.json` đã có `permissions` và hook cá nhân → sau `installHooks()`, giữ nguyên phần cũ và chèn đúng bộ dispatchers của `only-one`; chạy lại lần 2 không nhân đôi.
  - *Scenario 2 (Edge Case — Uninstall)*: Chạy `uninstallHooks()` → xóa sạch entries của `only-one`, giữ nguyên hooks cá nhân.
  - *Scenario 3 (Failure — Corrupted JSON)*: Tệp `settings.json` đang bị lỗi cú pháp JSON → tạo bản sao `.bak` và ném lỗi an toàn, không ghi đè mất dữ liệu.

```mermaid
flowchart LR
    Existing["User settings.json / hooks.json"] --> Parse{"JSON hop le?"}
    Parse -->|"Khong"| Backup["Tao .bak & Fail-Closed Error"]
    Parse -->|"Co"| Merge["Giu nguyen User Hooks + Cap nhat Managed Hooks"]
    Merge --> Write["Ghi cau hinh Idempotent"]
```

---

## Section 3. Test Cases & Verification Matrix

### 3.1. Test Case Specification Matrix

| Test ID | Story / Module | Tên Test Case (`it / test`) | Điều kiện / Dữ liệu đầu vào | Kết quả kỳ vọng (Assertions) | Loại test | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :---: |
| `TC-01` | Story 1 (`pre-tool`) | `chặn lộ secret khi ghi mã nguồn (pre:no-secrets)` | Write payload chứa `ghp_1234567890abcdefghij` | `decision: 'deny'`, `blockedBy: 'pre:no-secrets'` | Unit | `[x]` |
| `TC-02` | Story 1 (`pre-tool`) | `chặn sửa file cấu hình hooks và linter (pre:protect-configs)` | Edit payload trỏ `.claude/hooks/pre-tool-dispatcher.mjs` hoặc `eslint.config.mjs` | `decision: 'deny'`, `blockedBy: 'pre:protect-configs'` | Unit | `[x]` |
| `TC-03` | Story 1 (`pre-tool`) | `chặn cờ --no-verify và sai Conventional Commit (pre:pre-commit-quality)` | Bash `git commit --no-verify -m "wip"` | `decision: 'deny'`, `blockedBy: 'pre:pre-commit-quality'` | Unit | `[x]` |
| `TC-04` | Story 1 (`pre-tool`) | `chặn lệnh phá hủy trên cả Bash và PowerShell (pre:destructive-shell)` | `git push --force origin main` và `Remove-Item -Recurse -Force C:\` | `decision: 'deny'`, `blockedBy: 'pre:destructive-shell'` | Unit | `[x]` |
| `TC-05` | Story 1 (`pre-tool`) | `chặn sửa mù khi chưa đọc file và cho qua khi đã đọc (GateGuard)` | Edit file tồn tại khi `readFiles: []` vs `readFiles: [file]` | Lần 1 `deny` (`pre:gateguard-read-before-edit`); lần 2 `allow` | Unit | `[x]` |
| `TC-06` | Story 1 (`pre-tool`) | `cảnh báo fail-open khi tạo .md rác hoặc gọi MCP lỗi liên tiếp` | Write `WALKTHROUGH.md` và gọi `mcp__github__list` khi `mcpFailures.github = 2` | `decision: 'allow'`, `warnings` chứa cả 2 cảnh báo | Unit | `[x]` |
| `TC-07` | Story 1 (`pre-tool`) | `tắt riêng GateGuard qua ONLY_ONE_DISABLED_HOOKS vẫn giữ no-secrets` | `ONLY_ONE_DISABLED_HOOKS=pre:gateguard-read-before-edit` | GateGuard `allow`; `no-secrets` vẫn `deny` | Unit | `[x]` |
| `TC-08` | Story 1 (`hook-core`) | `chuẩn hóa đồng nhất payload Antigravity và Claude Code` | Payload `toolCall.name: 'run_command'` vs `tool_name: 'Bash'` | Cùng ánh xạ về `tool: 'Bash'`, giữ đúng `command` và `ide` | Unit | `[x]` |
| `TC-09` | Story 2 (`post-stop`) | `cập nhật readFiles, editedFiles và reset mcpFailures khi thành công` | `Read` → `Edit` → `MCP` failure ×2 → `MCP` success | State lưu đủ paths, đếm `2` rồi reset `0` | Unit | `[x]` |
| `TC-10` | Story 2 (`post-stop`) | `quét console.log cuối lượt bỏ qua file test và trả fail-open` | 1 file `src/a.ts` có `console.log`, 1 file `src/a.test.ts` có `console.log` | Chỉ cảnh báo `src/a.ts`, xóa `editedFiles`, không fail | Unit | `[x]` |
| `TC-11` | Story 3 (`installer`) | `merge-safe bảo toàn permissions và user hooks hiện có, cài lại không nhân đôi` | `settings.json` có sẵn `permissions` + 1 hook cá nhân, gọi `installHooks()` 2 lần | Giữ nguyên `permissions` + hook cũ; mỗi managed hook chỉ xuất hiện 1 lần | Integration | `[x]` |
| `TC-12` | Story 3 (`installer`) | `fail-closed tạo .bak và không ghi đè khi tệp JSON gốc bị hỏng` | `settings.json` chứa `{ invalid json` | Ném lỗi rõ ràng và tồn tại tệp `settings.json.bak` | Integration | `[x]` |
| `TC-13` | Story 3 (`installer`) | `uninstallHooks xóa sạch managed hooks nhưng giữ nguyên user hooks` | Gọi `installHooks()` rồi `uninstallHooks()` | Không còn entry `pre-tool-dispatcher.mjs`, giữ nguyên hook cá nhân | Integration | `[x]` |

### 3.2. Runtime Sanity & Trial Execution Steps

#### Trial 1: [CLI] Chạy thử `pre-tool-dispatcher.mjs` với payload Claude Code chặn `--no-verify`
- **Lệnh chạy thử**:
  ```bash
  node -e "process.stdout.write(JSON.stringify({tool_name:'Bash',tool_input:{command:'git commit --no-verify -m \"test\"'}}))" | node assets/agents/hooks/pre-tool-dispatcher.mjs
  ```
- **Kết quả kỳ vọng**: Exit code `2`, stderr chứa `[pre:pre-commit-quality]` và lý do chặn `--no-verify`.

#### Trial 2: [CLI] Chạy thử `pre-tool-dispatcher.mjs` với payload Antigravity chặn secret hardcode
- **Lệnh chạy thử**:
  ```bash
  node -e "process.stdout.write(JSON.stringify({conversationId:'s1',workspacePaths:[process.cwd()],toolCall:{name:'write_file',args:{Path:'src/a.ts',Content:'const k = \"ghp_1234567890abcdefghij1234\";'}}}))" | node assets/agents/hooks/pre-tool-dispatcher.mjs --ide antigravity
  ```
- **Kết quả kỳ vọng**: Exit code `0`, stdout trả JSON `{"decision":"deny","reason":"...[pre:no-secrets]..."}`.

#### Trial 3: [CLI] Chạy thử `post-stop-dispatcher.mjs` cho chuỗi PostToolUse → Stop
- **Lệnh chạy thử**:
  ```bash
  node -e "process.stdout.write(JSON.stringify({session_id:'trial-1',tool_name:'Read',tool_input:{file_path:'package.json'}}))" | node assets/agents/hooks/post-stop-dispatcher.mjs --event post
  ```
- **Kết quả kỳ vọng**: Exit code `0`, cập nhật tệp trạng thái phiên mà không báo lỗi.

---

## Section 4. File Changes

### Architectural Interaction Diagram

```mermaid
flowchart TD
    subgraph Installer ["CLI Installer Layer (src/core/hook)"]
        Install["installHooks() / uninstallHooks()"] --> Merger["Merge-Safe JSON Manager"]
        Merger --> ClaudeCfg[".claude/settings.json"]
        Merger --> AgyCfg[".gemini/hooks.json"]
    end

    subgraph Runtime ["Node.js Runtime Hooks (assets/agents/hooks)"]
        Core["lib/hook-core.mjs (Adapter, Profile, State)"]
        Pre["pre-tool-dispatcher.mjs (8 PreToolUse Hooks)"] --> Core
        PostStop["post-stop-dispatcher.mjs (4 Post/Failure/Stop Hooks)"] --> Core
        Meta["hooks.metadata.json (12 Stable Hook IDs)"]
    end

    Install --> Runtime
```

### 1. `[NEW]` `test/hooks/pre-tool-dispatcher.test.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `1 (Track QA)`
- **Depends On**: None.
- **Context**: Tạo bộ unit test bao phủ đủ 8 PreToolUse hooks, chuẩn hóa payload đa IDE và profile/env flags.
- **Target Symbols / AST Seams**: `evaluatePreToolUse`, `normalizeHookPayload`.
- **Invariants**: 5 safety hooks luôn fail-closed; tắt GateGuard không được làm yếu lớp chặn secret.

> **Action**: Viết unit test kiểm chứng đủ 8 PreToolUse hooks và adapter Claude/Antigravity.

**Test checklist**
- [ ] Tái sử dụng Vitest và tệp tạm `os.tmpdir()` khi kiểm thử tệp tồn tại cho GateGuard.
- [ ] Không tạo mock dư thừa, gọi trực tiếp hàm thuần từ `.mjs`.
- [ ] Bao phủ đủ Happy Path, Edge Cases và Fail-Closed.
- [ ] Dùng toolchain Vitest sẵn có.
- **Decision**: Import trực tiếp hàm thuần từ `pre-tool-dispatcher.mjs` và `lib/hook-core.mjs`.
- **Rejected alternative**: Spawn process Node.js cho từng case làm test chậm trên Windows.

```diff
--- /dev/null
+++ b/test/hooks/pre-tool-dispatcher.test.ts
@@ -0,0 +1,86 @@
+import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
+import { tmpdir } from 'node:os';
+import { join } from 'node:path';
+
+import { afterEach, beforeEach, describe, expect, it } from 'vitest';
+
+import { normalizeHookPayload } from '../../assets/agents/hooks/lib/hook-core.mjs';
+import { evaluatePreToolUse } from '../../assets/agents/hooks/pre-tool-dispatcher.mjs';
+
+describe('PreToolUse Single-Process Dispatcher (8 Hooks)', () => {
+    let tempDir: string;
+
+    beforeEach(() => {
+        tempDir = mkdtempSync(join(tmpdir(), 'only-one-pre-hook-'));
+    });
+
+    afterEach(() => {
+        rmSync(tempDir, { recursive: true, force: true });
+    });
+
+    it('chuẩn hóa payload đồng nhất cho Antigravity và Claude Code', () => {
+        const agy = normalizeHookPayload({
+            conversationId: 'c1',
+            workspacePaths: [tempDir],
+            toolCall: { name: 'run_command', args: { CommandLine: 'git status' } },
+        });
+        const claude = normalizeHookPayload({
+            session_id: 'c1',
+            cwd: tempDir,
+            tool_name: 'Bash',
+            tool_input: { command: 'git status' },
+        });
+        expect(agy.tool).toBe('Bash');
+        expect(agy.command).toBe('git status');
+        expect(claude.tool).toBe('Bash');
+        expect(claude.command).toBe('git status');
+    });
+
+    it('chặn lộ secret hardcode (pre:no-secrets)', () => {
+        const res = evaluatePreToolUse(
+            normalizeHookPayload({ tool_name: 'Write', tool_input: { file_path: 'src/a.ts', content: 'const t = "ghp_1234567890abcdefghij1234";' } }),
+            { cwd: tempDir, env: {} },
+        );
+        expect(res.decision).toBe('deny');
+        expect(res.blockedBy).toBe('pre:no-secrets');
+    });
+
+    it('chặn sửa tệp cấu hình hooks và linter (pre:protect-configs)', () => {
+        const res = evaluatePreToolUse(
+            normalizeHookPayload({ tool_name: 'Edit', tool_input: { file_path: '.claude/hooks/pre-tool-dispatcher.mjs' } }),
+            { cwd: tempDir, env: {} },
+        );
+        expect(res.decision).toBe('deny');
+        expect(res.blockedBy).toBe('pre:protect-configs');
+    });
+
+    it('chặn --no-verify và lệnh phá hủy trên Bash/PowerShell', () => {
+        const noVerify = evaluatePreToolUse(
+            normalizeHookPayload({ tool_name: 'Bash', tool_input: { command: 'git commit --no-verify -m "wip"' } }),
+            { cwd: tempDir, env: {} },
+        );
+        expect(noVerify.decision).toBe('deny');
+        expect(noVerify.blockedBy).toBe('pre:pre-commit-quality');
+
+        const psDestroy = evaluatePreToolUse(
+            normalizeHookPayload({ tool_name: 'PowerShell', tool_input: { command: 'Remove-Item -Recurse -Force C:\\' } }),
+            { cwd: tempDir, env: {} },
+        );
+        expect(psDestroy.decision).toBe('deny');
+        expect(psDestroy.blockedBy).toBe('pre:destructive-shell');
+    });
+
+    it('GateGuard chặn sửa mù, cho qua sau khi đã đọc hoặc khi tắt riêng Hook ID', () => {
+        const target = join(tempDir, 'existing.ts');
+        writeFileSync(target, 'export const x = 1;\n', 'utf8');
+        const event = normalizeHookPayload({ tool_name: 'Edit', tool_input: { file_path: target, content: 'export const x = 2;' } });
+
+        const blocked = evaluatePreToolUse(event, { cwd: tempDir, env: {}, state: { readFiles: [], editedFiles: [], mcpFailures: {} } });
+        expect(blocked.decision).toBe('deny');
+        expect(blocked.blockedBy).toBe('pre:gateguard-read-before-edit');
+
+        const allowed = evaluatePreToolUse(event, { cwd: tempDir, env: {}, state: { readFiles: [target], editedFiles: [], mcpFailures: {} } });
+        expect(allowed.decision).toBe('allow');
+
+        const disabled = evaluatePreToolUse(event, { cwd: tempDir, env: { ONLY_ONE_DISABLED_HOOKS: 'pre:gateguard-read-before-edit' }, state: { readFiles: [], editedFiles: [], mcpFailures: {} } });
+        expect(disabled.decision).toBe('allow');
+    });
+
+    it('cảnh báo fail-open với file .md rác và MCP lỗi liên tiếp', () => {
+        const docRes = evaluatePreToolUse(
+            normalizeHookPayload({ tool_name: 'Write', tool_input: { file_path: join(tempDir, 'WALKTHROUGH.md'), content: '# Notes' } }),
+            { cwd: tempDir, env: {} },
+        );
+        expect(docRes.decision).toBe('allow');
+        expect(docRes.warnings.some((w: string) => w.includes('pre:doc-file-warning'))).toBe(true);
+
+        const mcpRes = evaluatePreToolUse(
+            normalizeHookPayload({ tool_name: 'mcp__github__list_issues', tool_input: {} }),
+            { cwd: tempDir, env: {}, state: { readFiles: [], editedFiles: [], mcpFailures: { github: 2 } } },
+        );
+        expect(mcpRes.decision).toBe('allow');
+        expect(mcpRes.warnings.some((w: string) => w.includes('pre:mcp-health-check'))).toBe(true);
+    });
+});
```

### 2. `[NEW]` `test/hooks/post-stop-dispatcher.test.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `1 (Track QA)`
- **Depends On**: None.
- **Context**: Tạo bộ unit test cho 4 hooks nhóm PostToolUse, PostToolUseFailure và Batch Stop.
- **Target Symbols / AST Seams**: `handlePostToolUse`, `handlePostToolUseFailure`, `evaluateStopBatch`.
- **Invariants**: Batch Stop luôn fail-open, chỉ quét `console.log` trên file sản xuất đã sửa và dọn `editedFiles`.

> **Action**: Viết unit test kiểm chứng theo dõi trạng thái phiên, đếm lỗi MCP và quét `console.log` ở Stop.

**Test checklist**
- [ ] Tái sử dụng Vitest và thư mục tạm `os.tmpdir()`.
- [ ] Không chạy lệnh nặng `tsc` thật trong unit test nhanh (tắt bằng option `skipExternalTools: true`).
- [ ] Bao phủ đủ tracking, reset MCP failure và quét `console.log`.
- [ ] Dùng toolchain Vitest sẵn có.
- **Decision**: Kiểm thử trực tiếp hàm thuần của `post-stop-dispatcher.mjs`.
- **Rejected alternative**: Chạy `npx prettier` và `tsc` thật trong mọi unit test gây chậm CI.

```diff
--- /dev/null
+++ b/test/hooks/post-stop-dispatcher.test.ts
@@ -0,0 +1,53 @@
+import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
+import { tmpdir } from 'node:os';
+import { join } from 'node:path';
+
+import { afterEach, beforeEach, describe, expect, it } from 'vitest';
+
+import { normalizeHookPayload } from '../../assets/agents/hooks/lib/hook-core.mjs';
+import {
+    evaluateStopBatch,
+    handlePostToolUse,
+    handlePostToolUseFailure,
+} from '../../assets/agents/hooks/post-stop-dispatcher.mjs';
+
+describe('PostToolUse, Failure & Batch Stop Dispatcher (4 Hooks)', () => {
+    let tempDir: string;
+
+    beforeEach(() => {
+        tempDir = mkdtempSync(join(tmpdir(), 'only-one-post-hook-'));
+    });
+
+    afterEach(() => {
+        rmSync(tempDir, { recursive: true, force: true });
+    });
+
+    it('theo dõi readFiles, editedFiles và đếm/reset lỗi MCP', () => {
+        let state = { readFiles: [] as string[], editedFiles: [] as string[], mcpFailures: {} as Record<string, number> };
+        state = handlePostToolUse(normalizeHookPayload({ tool_name: 'Read', tool_input: { file_path: 'src/a.ts' } }), state);
+        state = handlePostToolUse(normalizeHookPayload({ tool_name: 'Edit', tool_input: { file_path: 'src/a.ts' } }), state);
+        expect(state.readFiles).toContain('src/a.ts');
+        expect(state.editedFiles).toContain('src/a.ts');
+
+        state = handlePostToolUseFailure(normalizeHookPayload({ tool_name: 'mcp__github__create_pr', tool_input: {} }), state);
+        state = handlePostToolUseFailure(normalizeHookPayload({ tool_name: 'mcp__github__create_pr', tool_input: {} }), state);
+        expect(state.mcpFailures.github).toBe(2);
+
+        state = handlePostToolUse(normalizeHookPayload({ tool_name: 'mcp__github__create_pr', tool_input: {} }), state);
+        expect(state.mcpFailures.github).toBe(0);
+    });
+
+    it('quét console.log ở Stop bỏ qua file test và dọn editedFiles', () => {
+        const prodFile = join(tempDir, 'service.ts');
+        const testFile = join(tempDir, 'service.test.ts');
+        writeFileSync(prodFile, 'export const run = () => { console.log("debug"); };\n', 'utf8');
+        writeFileSync(testFile, 'console.log("allowed in test");\n', 'utf8');
+
+        const res = evaluateStopBatch(
+            { readFiles: [], editedFiles: [prodFile, testFile], mcpFailures: {} },
+            { cwd: tempDir, env: {}, skipExternalTools: true },
+        );
+        expect(res.warnings.some((w: string) => w.includes('service.ts'))).toBe(true);
+        expect(res.warnings.some((w: string) => w.includes('service.test.ts'))).toBe(false);
+        expect(res.nextState.editedFiles).toEqual([]);
+    });
+});
```

### 3. `[MODIFY]` `test/hooks/hooks-integrity.test.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `1 (Track QA)`
- **Depends On**: None.
- **Context**: `hooks-integrity.test.ts` hiện kiểm tra 4 file `.sh` cũ, cần cập nhật sang 2 Node.js dispatchers và `hooks.metadata.json`.
- **Target Symbols / AST Seams**: `describe('Hooks Architecture Integrity')`.
- **Invariants**: Đảm bảo đủ 12 Hook IDs trong `hooks.metadata.json` và xóa sạch 4 file `.sh` cũ.

> **Action**: Cập nhật test tính toàn vẹn kiểm tra `hook-core.mjs`, 2 dispatchers và đủ 12 Hook IDs.

**Test checklist**
- [ ] Tái sử dụng file test sẵn có.
- [ ] Khẳng định 4 file `.sh` cũ không còn tồn tại (`CORE-006`).
- [ ] Khẳng định đủ 12 Hook IDs khớp `concept.md`.
- [ ] Dùng toolchain Vitest sẵn có.
- **Decision**: Cập nhật tại chỗ `hooks-integrity.test.ts`.
- **Rejected alternative**: Giữ assertion cũ về `.sh` gây fail toàn bộ suite.

```diff
@@ -6,35 +6,25 @@
 describe('Hooks Architecture Integrity', () => {
     const hooksDir = join(process.cwd(), 'assets', 'agents', 'hooks');
 
-    it('should contain block-heavy-scripts hook with correct blocking patterns', () => {
-        const scriptPath = join(hooksDir, 'block-heavy-scripts.sh');
-        expect(existsSync(scriptPath)).toBe(true);
-        const content = readFileSync(scriptPath, 'utf8');
-        expect(content).toContain('npm run build');
-        expect(content).toContain('npm run lint');
-        expect(content).toContain('exit 1');
+    it('contains cross-platform Node.js dispatchers and removes legacy .sh hooks', () => {
+        expect(existsSync(join(hooksDir, 'lib', 'hook-core.mjs'))).toBe(true);
+        expect(existsSync(join(hooksDir, 'pre-tool-dispatcher.mjs'))).toBe(true);
+        expect(existsSync(join(hooksDir, 'post-stop-dispatcher.mjs'))).toBe(true);
+        expect(existsSync(join(hooksDir, 'block-heavy-scripts.sh'))).toBe(false);
+        expect(existsSync(join(hooksDir, 'no-secrets.sh'))).toBe(false);
+        expect(existsSync(join(hooksDir, 'protect-configs.sh'))).toBe(false);
+        expect(existsSync(join(hooksDir, 'format-on-edit.sh'))).toBe(false);
     });
 
-    it('should contain no-secrets hook detecting hardcoded tokens', () => {
-        const scriptPath = join(hooksDir, 'no-secrets.sh');
-        expect(existsSync(scriptPath)).toBe(true);
-        const content = readFileSync(scriptPath, 'utf8');
-        expect(content).toContain('SECRET_REGEX');
-        expect(content).toContain('exit 2');
-    });
-
-    it('should contain format-on-edit hook triggering prettier', () => {
-        const scriptPath = join(hooksDir, 'format-on-edit.sh');
-        expect(existsSync(scriptPath)).toBe(true);
-        const content = readFileSync(scriptPath, 'utf8');
-        expect(content).toContain('prettier');
-    });
-
-    it('should contain protect-configs hook guarding critical configuration files', () => {
-        const scriptPath = join(hooksDir, 'protect-configs.sh');
-        expect(existsSync(scriptPath)).toBe(true);
-        const content = readFileSync(scriptPath, 'utf8');
-        expect(content).toContain('.agents/hooks');
-        expect(content).toContain('exit 1');
+    it('declares all 12 canonical hook IDs in hooks.metadata.json', () => {
+        const metaPath = join(hooksDir, 'hooks.metadata.json');
+        expect(existsSync(metaPath)).toBe(true);
+        const meta = JSON.parse(readFileSync(metaPath, 'utf8'));
+        expect(meta.hooks).toHaveLength(12);
+        const ids = meta.hooks.map((h: { id: string }) => h.id);
+        expect(ids).toContain('pre:no-secrets');
+        expect(ids).toContain('pre:gateguard-read-before-edit');
+        expect(ids).toContain('pre:pre-commit-quality');
+        expect(ids).toContain('stop:batch-format-typecheck');
     });
 });
```

### 4. `[MODIFY]` `test/core/hook/installer.test.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `1 (Track QA)`
- **Depends On**: None.
- **Context**: `installer.test.ts` cần cập nhật sang `.mjs` và bổ sung test merge-safe, fail-closed JSON hỏng, và `uninstallHooks`.
- **Target Symbols / AST Seams**: `installHooks`, `uninstallHooks`.
- **Invariants**: Bảo toàn 100% hooks và quyền cá nhân có sẵn của người dùng khi cài lại hoặc gỡ bỏ.

> **Action**: Cập nhật assertion sang `pre-tool-dispatcher.mjs` và thêm 3 test case merge-safe/backup/uninstall.

**Test checklist**
- [ ] Giữ nguyên toàn bộ kiểm tra `CORE-005` (không tạo `.agents`, đúng path global/local).
- [ ] Thêm test idempotent (gọi `installHooks()` 2 lần không trùng lặp).
- [ ] Thêm test fail-closed khi JSON hỏng tạo `.bak`.
- [ ] Dùng toolchain Vitest sẵn có.
- **Decision**: Mở rộng trực tiếp `test/core/hook/installer.test.ts`.
- **Rejected alternative**: Tạo file test thứ hai cho cùng module `installer.ts`.

```diff
@@ -1,10 +1,10 @@
-import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
+import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
 import { tmpdir } from 'node:os';
 import { join } from 'node:path';
 
 import { afterEach, beforeEach, describe, expect, it } from 'vitest';
 
-import { installHooks } from '../../../src/core/hook/installer.js';
+import { installHooks, uninstallHooks } from '../../../src/core/hook/installer.js';
 
 describe('Hook Installer Module', () => {
     let testDir: string;
@@ -24,8 +24,8 @@
         });
 
         expect(res.installedFiles.length).toBeGreaterThan(0);
-        expect(existsSync(join(testDir, '.gemini', 'hooks', 'block-heavy-scripts.sh'))).toBe(true);
-        expect(existsSync(join(testDir, '.claude', 'hooks', 'block-heavy-scripts.sh'))).toBe(true);
+        expect(existsSync(join(testDir, '.gemini', 'hooks', 'pre-tool-dispatcher.mjs'))).toBe(true);
+        expect(existsSync(join(testDir, '.claude', 'hooks', 'pre-tool-dispatcher.mjs'))).toBe(true);
         expect(existsSync(join(testDir, '.gemini', 'hooks.json'))).toBe(true);
         expect(existsSync(join(testDir, '.claude', 'settings.json'))).toBe(true);
     });
@@ -46,11 +46,11 @@
         });
 
         const geminiConfig = readFileSync(join(testDir, '.gemini', 'hooks.json'), 'utf-8');
-        expect(geminiConfig).toContain('.gemini/hooks/block-heavy-scripts.sh');
+        expect(geminiConfig).toContain('.gemini/hooks/pre-tool-dispatcher.mjs');
         expect(geminiConfig).not.toContain('.agents/hooks/');
 
         const claudeConfig = readFileSync(join(testDir, '.claude', 'settings.json'), 'utf-8');
-        expect(claudeConfig).toContain('.claude/hooks/block-heavy-scripts.sh');
+        expect(claudeConfig).toContain('.claude/hooks/pre-tool-dispatcher.mjs');
         expect(claudeConfig).not.toContain('.agents/hooks/');
     });
 
@@ -62,10 +62,48 @@
             tools: ['antigravity'],
         });
 
-        expect(existsSync(join(testDir, '.gemini', 'config', 'hooks', 'block-heavy-scripts.sh'))).toBe(true);
+        expect(existsSync(join(testDir, '.gemini', 'config', 'hooks', 'pre-tool-dispatcher.mjs'))).toBe(true);
         expect(existsSync(join(testDir, '.gemini', 'config', 'hooks.json'))).toBe(true);
         const configContent = readFileSync(join(testDir, '.gemini', 'config', 'hooks.json'), 'utf-8');
-        expect(configContent).toContain('~/.gemini/config/hooks/block-heavy-scripts.sh');
+        expect(configContent).toContain('~/.gemini/config/hooks/pre-tool-dispatcher.mjs');
         expect(existsSync(join(testDir, '.gemini', 'hooks'))).toBe(false);
     });
+
+    it('merges idempotently while preserving user permissions and custom hooks', async () => {
+        const claudeDir = join(testDir, '.claude');
+        mkdirSync(claudeDir, { recursive: true });
+        const settingsPath = join(claudeDir, 'settings.json');
+        writeFileSync(
+            settingsPath,
+            JSON.stringify({
+                permissions: { allow: ['Read'] },
+                hooks: { PreToolUse: [{ matcher: 'Bash', hooks: [{ type: 'command', command: 'echo custom' }] }] },
+            }),
+            'utf-8',
+        );
+
+        await installHooks({ projectDir: testDir, tools: ['claude'] });
+        await installHooks({ projectDir: testDir, tools: ['claude'] });
+
+        const parsed = JSON.parse(readFileSync(settingsPath, 'utf-8'));
+        expect(parsed.permissions).toEqual({ allow: ['Read'] });
+        const preHooks = parsed.hooks.PreToolUse;
+        expect(preHooks.filter((e: any) => JSON.stringify(e).includes('echo custom'))).toHaveLength(1);
+        expect(preHooks.filter((e: any) => JSON.stringify(e).includes('pre-tool-dispatcher.mjs'))).toHaveLength(1);
+
+        await uninstallHooks({ projectDir: testDir, tools: ['claude'] });
+        const afterUninstall = JSON.parse(readFileSync(settingsPath, 'utf-8'));
+        expect(afterUninstall.hooks.PreToolUse.filter((e: any) => JSON.stringify(e).includes('echo custom'))).toHaveLength(1);
+        expect(afterUninstall.hooks.PreToolUse.filter((e: any) => JSON.stringify(e).includes('pre-tool-dispatcher.mjs'))).toHaveLength(0);
+    });
+
+    it('fails closed and creates .bak when existing settings.json is malformed', async () => {
+        const claudeDir = join(testDir, '.claude');
+        mkdirSync(claudeDir, { recursive: true });
+        writeFileSync(join(claudeDir, 'settings.json'), '{ invalid json', 'utf-8');
+
+        await expect(installHooks({ projectDir: testDir, tools: ['claude'] })).rejects.toThrow(/malformed JSON/i);
+        expect(existsSync(join(claudeDir, 'settings.json.bak'))).toBe(true);
+    });
 });
```

### 5. `[MODIFY]` `test/commands/global-commands.test.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `1 (Track QA)`
- **Depends On**: None.
- **Context**: Dòng 131 của `global-commands.test.ts` đang kiểm tra file `.sh` cũ sau khi cài combo toàn cục.
- **Target Symbols / AST Seams**: `applies combo globally across IDE destinations`.
- **Invariants**: Giữ nguyên mọi assertion khác về skills, workflows, lockfile và `.gitignore`.

> **Action**: Đổi kiểm tra tồn tại tệp từ `block-heavy-scripts.sh` sang `pre-tool-dispatcher.mjs`.

**Test checklist**
- [ ] Chỉ sửa đúng 1 dòng assertion bị cũ.
- [ ] Dùng toolchain Vitest sẵn có.
- **Decision**: Sửa trực tiếp dòng 131.
- **Rejected alternative**: Giữ `.sh` cũ chỉ để pass test là vi phạm `CORE-006`.

```diff
@@ -128,7 +128,7 @@
 
         expect(existsSync(join(tempHome, '.gemini/config/skills/only-one-pr-git/SKILL.md'))).toBe(true);
         expect(existsSync(join(tempHome, '.gemini/config/workflows'))).toBe(false);
-        expect(existsSync(join(tempHome, '.gemini/config/hooks/block-heavy-scripts.sh'))).toBe(true);
+        expect(existsSync(join(tempHome, '.gemini/config/hooks/pre-tool-dispatcher.mjs'))).toBe(true);
         expect(existsSync(join(tempHome, '.gemini/config/hooks.json'))).toBe(true);
         expect(existsSync(join(tempHome, '.agents'))).toBe(false);
```

### 6. `[NEW]` `assets/agents/hooks/lib/hook-core.mjs`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Depends On**: `test/hooks/pre-tool-dispatcher.test.ts`, `test/hooks/post-stop-dispatcher.test.ts`.
- **Context**: Lớp lõi chia sẻ giữa 2 dispatchers: chuẩn hóa payload Claude/Antigravity, lọc profile, đọc stdin có trần và lưu state phiên.
- **Target Symbols / AST Seams**: `normalizeHookPayload`, `isHookEnabled`, `readBoundedStdin`, `loadSessionState`, `saveSessionState`, `emitHookOutcome`.
- **Invariants**: Zero dependency ngoài Node.js stdlib, an toàn cross-platform Windows/macOS/Linux.

> **Action**: Viết `lib/hook-core.mjs` làm nền tảng dùng chung cho cả `pre-tool-dispatcher.mjs` và `post-stop-dispatcher.mjs`.

**Ponytail checklist**
- [ ] Bắt buộc theo AC-1, AC-3, AC-5.
- [ ] Không dùng thư viện ngoài, chạy thẳng bằng `node` ở mọi workspace.
- [ ] Tách gọn adapter khỏi rule nghiệp vụ.
- [ ] Diff tối thiểu, rõ ràng.
- **Decision**: Dùng `.mjs` thuần để tránh phụ thuộc `tsx` hay `package.json` khi cài global.
- **Rejected alternative**: Dùng `.ts` yêu cầu `tsx` gây chậm cold-start trên Windows và lỗi ở máy không cài `tsx`.

```diff
--- /dev/null
+++ b/assets/agents/hooks/lib/hook-core.mjs
@@ -0,0 +1,148 @@
+import { createHash } from 'node:crypto';
+import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
+import { tmpdir } from 'node:os';
+import { join } from 'node:path';
+
+const PROFILE_RANK = { minimal: 1, standard: 2, strict: 3 };
+const DEFAULT_MAX_BYTES = 1048576;
+const DEFAULT_IDLE_TIMEOUT_MS = 3000;
+
+export const normalizePath = (value) => String(value || '').replace(/\\/g, '/').replace(/^\.\//, '').trim();
+
+export function isHookEnabled(hookId, minProfile = 'standard', env = process.env) {
+    const master = String(env.ONLY_ONE_HOOKS_ENABLED ?? 'true').trim().toLowerCase();
+    if (['0', 'false', 'no', 'off'].includes(master)) return false;
+
+    const disabled = new Set(
+        String(env.ONLY_ONE_DISABLED_HOOKS || '')
+            .split(',')
+            .map((s) => s.trim())
+            .filter(Boolean),
+    );
+    if (disabled.has(hookId)) return false;
+
+    const activeProfile = String(env.ONLY_ONE_HOOK_PROFILE || 'standard').trim().toLowerCase();
+    const activeRank = PROFILE_RANK[activeProfile] ?? PROFILE_RANK.standard;
+    const requiredRank = PROFILE_RANK[minProfile] ?? PROFILE_RANK.standard;
+    return activeRank >= requiredRank;
+}
+
+export function normalizeHookPayload(payload, ideHint) {
+    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
+        throw new Error('Invalid hook payload');
+    }
+
+    const isAgy = ideHint === 'antigravity' || Boolean(payload.toolCall);
+    const ide = isAgy ? 'antigravity' : 'claude';
+    const rawTool = isAgy ? String(payload.toolCall?.name || '') : String(payload.tool_name || '');
+    const args = isAgy ? payload.toolCall?.args || {} : payload.tool_input || {};
+    const lower = rawTool.toLowerCase();
+
+    let tool = rawTool;
+    if (lower === 'run_command' || lower === 'bash') tool = 'Bash';
+    else if (lower === 'powershell') tool = 'PowerShell';
+    else if (['write_file', 'write_to_file', 'write'].includes(lower)) tool = 'Write';
+    else if (['edit_file', 'replace_file_content', 'multi_replace_file_content', 'edit', 'multiedit'].includes(lower)) tool = 'Edit';
+    else if (['read_file', 'view_file', 'read'].includes(lower)) tool = 'Read';
+    else if (['grep', 'glob', 'find_by_name', 'grep_search', 'search'].includes(lower)) tool = 'Search';
+    else if (rawTool.startsWith('mcp__')) tool = 'MCP';
+
+    const filePath = String(args.file_path || args.TargetFile || args.Path || args.path || args.file || '');
+    const content = String(args.content || args.Content || args.CodeContent || args.ReplacementContent || args.new_string || '');
+    const command = String(args.command || args.CommandLine || '');
+    const mcpMatch = rawTool.match(/^mcp__([^_]+)__/);
+    const mcpServer = mcpMatch ? mcpMatch[1] : String(args.ServerName || '');
+
+    const cwd = isAgy && Array.isArray(payload.workspacePaths) && payload.workspacePaths[0]
+        ? String(payload.workspacePaths[0])
+        : String(payload.cwd || process.cwd());
+    const sessionId = String(payload.session_id || payload.conversationId || 'default');
+
+    return { ide, rawTool, tool, filePath, content, command, mcpServer, cwd, sessionId };
+}
+
+export function readBoundedStdin(stream = process.stdin, options = {}) {
+    const maxBytes = Number(options.maxBytes || process.env.ONLY_ONE_HOOK_INPUT_MAX_BYTES || DEFAULT_MAX_BYTES);
+    const idleTimeoutMs = Number(options.idleTimeoutMs ?? process.env.ONLY_ONE_HOOK_IDLE_TIMEOUT_MS ?? DEFAULT_IDLE_TIMEOUT_MS);
+
+    return new Promise((resolvePromise) => {
+        const chunks = [];
+        let bytes = 0;
+        let settled = false;
+        let timer = null;
+
+        const finish = (result) => {
+            if (settled) return;
+            settled = true;
+            if (timer) clearTimeout(timer);
+            resolvePromise(result);
+        };
+
+        if (idleTimeoutMs > 0) {
+            timer = setTimeout(() => {
+                stream.destroy?.();
+                finish({ raw: Buffer.concat(chunks).toString('utf8'), truncated: true, timedOut: true });
+            }, idleTimeoutMs);
+        }
+
+        stream.on('data', (chunk) => {
+            bytes += chunk.length;
+            if (bytes > maxBytes) {
+                stream.destroy?.();
+                finish({ raw: '', truncated: true, timedOut: false });
+            } else if (!settled) {
+                chunks.push(chunk);
+            }
+        });
+        stream.once('error', () => finish({ raw: '', truncated: true, timedOut: false }));
+        stream.once('end', () => finish({ raw: Buffer.concat(chunks).toString('utf8'), truncated: false, timedOut: false }));
+    });
+}
+
+function sessionStatePath(sessionId) {
+    const hash = createHash('sha256').update(String(sessionId || 'default')).digest('hex').slice(0, 16);
+    const dir = join(tmpdir(), 'only-one-hooks');
+    mkdirSync(dir, { recursive: true });
+    return join(dir, `${hash}.json`);
+}
+
+export function loadSessionState(sessionId) {
+    const file = sessionStatePath(sessionId);
+    if (!existsSync(file)) return { readFiles: [], editedFiles: [], mcpFailures: {} };
+    try {
+        const parsed = JSON.parse(readFileSync(file, 'utf8'));
+        return {
+            readFiles: Array.isArray(parsed.readFiles) ? parsed.readFiles : [],
+            editedFiles: Array.isArray(parsed.editedFiles) ? parsed.editedFiles : [],
+            mcpFailures: parsed.mcpFailures && typeof parsed.mcpFailures === 'object' ? parsed.mcpFailures : {},
+        };
+    } catch {
+        return { readFiles: [], editedFiles: [], mcpFailures: {} };
+    }
+}
+
+export function saveSessionState(sessionId, state) {
+    try {
+        writeFileSync(sessionStatePath(sessionId), JSON.stringify(state), 'utf8');
+    } catch {
+        // Non-blocking state persistence
+    }
+}
+
+export function emitHookOutcome(ide, outcome) {
+    for (const warning of outcome.warnings || []) {
+        process.stderr.write(`${warning}\n`);
+    }
+    if (ide === 'antigravity') {
+        const body = outcome.decision === 'deny'
+            ? { decision: 'deny', reason: outcome.reason || 'Blocked by only-one safety hook' }
+            : { decision: 'allow' };
+        process.stdout.write(`${JSON.stringify(body)}\n`);
+        process.exitCode = 0;
+        return;
+    }
+    if (outcome.decision === 'deny') {
+        process.stderr.write(`${outcome.reason || 'Blocked by only-one safety hook'}\n`);
+        process.exitCode = 2;
+    } else {
+        process.exitCode = 0;
+    }
+}
```

### 7. `[NEW]` `assets/agents/hooks/pre-tool-dispatcher.mjs`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Depends On**: `assets/agents/hooks/lib/hook-core.mjs`.
- **Context**: Tiến trình Dispatcher duy nhất xử lý đủ 8 PreToolUse hooks (5 fail-closed + 3 active guards).
- **Target Symbols / AST Seams**: `evaluatePreToolUse`, `main`.
- **Invariants**: Input hỏng/cắt cụt luôn fail-closed (`deny`); thứ tự ưu tiên Safety Guards luôn chạy trước Active Guards.

> **Action**: Viết `pre-tool-dispatcher.mjs` thực thi 8 PreToolUse hooks trong 1 tiến trình duy nhất.

**Ponytail checklist**
- [ ] Bắt buộc theo AC-2 và AC-4.
- [ ] Tái sử dụng toàn bộ tiện ích từ `lib/hook-core.mjs`.
- [ ] Không gọi tiến trình con nặng ở PreToolUse.
- [ ] Diff tối thiểu, dễ bảo trì.
- **Decision**: Gộp 8 kiểm tra nhẹ vào 1 file dispatcher thuần JS.
- **Rejected alternative**: Tách 8 file script riêng làm tăng cold-start Node.js lên 8 lần trên Windows.

```diff
--- /dev/null
+++ b/assets/agents/hooks/pre-tool-dispatcher.mjs
@@ -0,0 +1,126 @@
+#!/usr/bin/env node
+import { existsSync, readdirSync, readFileSync } from 'node:fs';
+import { basename, join, resolve } from 'node:path';
+import { fileURLToPath } from 'node:url';
+
+import {
+    emitHookOutcome,
+    isHookEnabled,
+    loadSessionState,
+    normalizeHookPayload,
+    normalizePath,
+    readBoundedStdin,
+} from './lib/hook-core.mjs';
+
+const SECRET_REGEX = /(sk-[a-zA-Z0-9]{20,}|ghp_[a-zA-Z0-9]{20,}|AKIA[0-9A-Z]{16}|postgres:\/\/[^:\s]+:[^@\s]+@|BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY)/;
+const PROTECTED_CONFIG_REGEX = /(\.agents\/hooks|\.claude\/hooks|\.gemini\/(config\/)?hooks|\.claude\/settings\.json|hooks\.json|eslint\.config\.|\.prettierrc)/i;
+const HEAVY_CMD_REGEX = /\b(npm run build|npm run lint|npm run format:check|tsc\s+--noEmit)\b/i;
+const DESTRUCTIVE_SHELL_REGEX = /(\bgit\s+push\b[^\n]*(--force|-f)\b[^\n]*\b(main|master|production)\b|\bgit\s+reset\s+--hard\b|\brm\s+-[a-z]*r[a-z]*f\s+(\/|\.|~|\*)(\s|$)|\bRemove-Item\b[^\n]*-Recurse[^\n]*-Force[^\n]*([A-Za-z]:\\(\s|$)|\/(\s|$)))/i;
+const CONVENTIONAL_MSG_REGEX = /^(feat|fix|refactor|docs|test|chore|perf|ci|build|style)(\([^)]+\))?!?:\s+.+/;
+const ALLOWED_DOC_REGEX = /(^|\/)(only-one\/(tasks|archives|rules)\/|docs\/|README\.md$|CHANGELOG\.md$|CONTRIBUTING\.md$|LICENSE(\.md)?$|SKILL\.md$|CONTEXT\.md$|CLAUDE\.md$|AGENTS\.md$)/i;
+
+function isInPlanningPhase(cwd) {
+    const tasksDir = join(cwd, 'only-one', 'tasks');
+    if (!existsSync(tasksDir)) return false;
+    try {
+        for (const entry of readdirSync(tasksDir, { withFileTypes: true })) {
+            if (!entry.isDirectory()) continue;
+            const dir = join(tasksDir, entry.name);
+            if (existsSync(join(dir, 'concept.md')) && !existsSync(join(dir, 'plan.md'))) return true;
+            const planFile = join(dir, 'plan.md');
+            if (existsSync(planFile) && /status:\s*planning/i.test(readFileSync(planFile, 'utf8'))) return true;
+        }
+    } catch {
+        return false;
+    }
+    return false;
+}
+
+export function evaluatePreToolUse(event, options = {}) {
+    const env = options.env || process.env;
+    const cwd = options.cwd || event.cwd || process.cwd();
+    const state = options.state || loadSessionState(event.sessionId);
+    const warnings = [];
+    const normFile = normalizePath(event.filePath);
+
+    // 1. pre:no-secrets (minimal+, fail-closed)
+    if ((event.tool === 'Write' || event.tool === 'Edit') && isHookEnabled('pre:no-secrets', 'minimal', env)) {
+        if (SECRET_REGEX.test(event.content)) {
+            return { decision: 'deny', blockedBy: 'pre:no-secrets', reason: '🛑 [pre:no-secrets] Phát hiện secret/token hardcode. Hãy dùng biến môi trường.', warnings };
+        }
+    }
+
+    // 2. pre:protect-configs (minimal+, fail-closed)
+    if ((event.tool === 'Write' || event.tool === 'Edit') && isHookEnabled('pre:protect-configs', 'minimal', env)) {
+        if (PROTECTED_CONFIG_REGEX.test(normFile)) {
+            return { decision: 'deny', blockedBy: 'pre:protect-configs', reason: `🛑 [pre:protect-configs] Không được phép tự ý chỉnh sửa cấu hình nhạy cảm: ${event.filePath}`, warnings };
+        }
+    }
+
+    // 3. pre:block-heavy-planning (minimal+, fail-closed)
+    if ((event.tool === 'Bash' || event.tool === 'PowerShell') && isHookEnabled('pre:block-heavy-planning', 'minimal', env)) {
+        if (HEAVY_CMD_REGEX.test(event.command) && isInPlanningPhase(cwd)) {
+            return { decision: 'deny', blockedBy: 'pre:block-heavy-planning', reason: `🛑 [pre:block-heavy-planning] Chặn lệnh nặng '${event.command}' trong pha lập kế hoạch.`, warnings };
+        }
+    }
+
+    // 4. pre:pre-commit-quality (minimal+, fail-closed)
+    if ((event.tool === 'Bash' || event.tool === 'PowerShell') && isHookEnabled('pre:pre-commit-quality', 'minimal', env)) {
+        if (/\bgit\s+commit\b/i.test(event.command)) {
+            if (/(^|\s)(--no-verify|-n)(\s|$)/.test(event.command)) {
+                return { decision: 'deny', blockedBy: 'pre:pre-commit-quality', reason: '🛑 [pre:pre-commit-quality] Cấm dùng --no-verify để lách kiểm tra chất lượng.', warnings };
+            }
+            const msgMatch = event.command.match(/-m\s+["']([^"']+)["']/);
+            if (msgMatch && !CONVENTIONAL_MSG_REGEX.test(msgMatch[1].trim())) {
+                return { decision: 'deny', blockedBy: 'pre:pre-commit-quality', reason: `🛑 [pre:pre-commit-quality] Commit message không đúng chuẩn Conventional Commits: "${msgMatch[1]}"`, warnings };
+            }
+        }
+    }
+
+    // 5. pre:destructive-shell (minimal+, fail-closed)
+    if ((event.tool === 'Bash' || event.tool === 'PowerShell') && isHookEnabled('pre:destructive-shell', 'minimal', env)) {
+        if (DESTRUCTIVE_SHELL_REGEX.test(event.command)) {
+            return { decision: 'deny', blockedBy: 'pre:destructive-shell', reason: `🛑 [pre:destructive-shell] Chặn lệnh phá hủy nguy hiểm: ${event.command}`, warnings };
+        }
+    }
+
+    // 6. pre:gateguard-read-before-edit (standard+, fail-closed when enabled)
+    if ((event.tool === 'Edit' || event.tool === 'Write') && isHookEnabled('pre:gateguard-read-before-edit', 'standard', env)) {
+        const absTarget = event.filePath ? resolve(cwd, event.filePath) : '';
+        if (absTarget && existsSync(absTarget)) {
+            const readSet = new Set((state.readFiles || []).map((f) => normalizePath(resolve(cwd, f))));
+            const targetNorm = normalizePath(absTarget);
+            if (!readSet.has(targetNorm) && event.content.trim().length > 0) {
+                return { decision: 'deny', blockedBy: 'pre:gateguard-read-before-edit', reason: `🛑 [pre:gateguard-read-before-edit] Hãy đọc hoặc tìm kiếm '${basename(absTarget)}' trước khi sửa để tránh sửa mù.`, warnings };
+            }
+        }
+    }
+
+    // 7. pre:doc-file-warning (standard+, fail-open)
+    if (event.tool === 'Write' && /\.md$/i.test(normFile) && isHookEnabled('pre:doc-file-warning', 'standard', env)) {
+        if (!ALLOWED_DOC_REGEX.test(normFile)) {
+            warnings.push(`⚠️ [pre:doc-file-warning] Tệp Markdown '${event.filePath}' nằm ngoài vùng tài liệu chuẩn (only-one/tasks/, archives/, README).`);
+        }
+    }
+
+    // 8. pre:mcp-health-check (standard+, fail-open)
+    if (event.tool === 'MCP' && event.mcpServer && isHookEnabled('pre:mcp-health-check', 'standard', env)) {
+        const failCount = Number(state.mcpFailures?.[event.mcpServer] || 0);
+        if (failCount >= 2) {
+            warnings.push(`⚠️ [pre:mcp-health-check] MCP server '${event.mcpServer}' đã lỗi ${failCount} lần liên tiếp trong phiên này.`);
+        }
+    }
+
+    return { decision: 'allow', warnings };
+}
+
+async function main() {
+    const ideHint = process.argv.includes('--ide') ? process.argv[process.argv.indexOf('--ide') + 1] : undefined;
+    const { raw, truncated } = await readBoundedStdin(process.stdin);
+    if (truncated || !raw.trim()) {
+        emitHookOutcome(ideHint || 'claude', { decision: 'deny', reason: '🛑 [only-one-hook] Stdin rỗng hoặc vượt giới hạn an toàn (fail-closed).' });
+        return;
+    }
+    try {
+        const event = normalizeHookPayload(JSON.parse(raw), ideHint);
+        emitHookOutcome(event.ide, evaluatePreToolUse(event));
+    } catch (error) {
+        emitHookOutcome(ideHint || 'claude', { decision: 'deny', reason: `🛑 [only-one-hook] Lỗi phân tích payload (fail-closed): ${error.message}` });
+    }
+}
+
+if (process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url))) {
+    main();
+}
```

### 8. `[NEW]` `assets/agents/hooks/post-stop-dispatcher.mjs`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Depends On**: `assets/agents/hooks/lib/hook-core.mjs`.
- **Context**: Tiến trình Dispatcher xử lý 4 hooks: `post:session-state-tracker`, `post:mcp-failure-tracker`, `stop:batch-format-typecheck`, `stop:check-console-log`.
- **Target Symbols / AST Seams**: `handlePostToolUse`, `handlePostToolUseFailure`, `evaluateStopBatch`.
- **Invariants**: Toàn bộ nhóm Post/Stop luôn fail-open (exit `0`), không bao giờ làm kẹt phiên làm việc của agent.

> **Action**: Viết `post-stop-dispatcher.mjs` hỗ trợ `--event post|failure|stop` và batch quality gate fail-open.

**Ponytail checklist**
- [ ] Bắt buộc theo AC-2 và AC-4.
- [ ] Tái sử dụng toàn bộ `hook-core.mjs`.
- [ ] Chạy `prettier` và `tsc` đúng 1 lần cuối lượt ở `Stop` thay vì mỗi lần edit.
- [ ] Diff tối thiểu, có giới hạn timeout cứng.
- **Decision**: Gom 3 sự kiện sau tool (`post`, `failure`, `stop`) vào 1 entrypoint nhẹ.
- **Rejected alternative**: Tách 4 file rời làm tăng số file cần copy và bảo trì trong installer.

```diff
--- /dev/null
+++ b/assets/agents/hooks/post-stop-dispatcher.mjs
@@ -0,0 +1,116 @@
+#!/usr/bin/env node
+import { spawnSync } from 'node:child_process';
+import { existsSync, readFileSync } from 'node:fs';
+import { resolve } from 'node:path';
+import { fileURLToPath } from 'node:url';
+
+import {
+    isHookEnabled,
+    loadSessionState,
+    normalizeHookPayload,
+    normalizePath,
+    readBoundedStdin,
+    saveSessionState,
+} from './lib/hook-core.mjs';
+
+const TEST_FILE_REGEX = /(\.test\.|\.spec\.|_test\.)/i;
+const JS_TS_REGEX = /\.(ts|tsx|js|jsx|mjs|cjs)$/i;
+
+export function handlePostToolUse(event, state, env = process.env) {
+    if (!isHookEnabled('post:session-state-tracker', 'standard', env)) return state;
+    const next = {
+        readFiles: [...(state.readFiles || [])],
+        editedFiles: [...(state.editedFiles || [])],
+        mcpFailures: { ...(state.mcpFailures || {}) },
+    };
+
+    if ((event.tool === 'Read' || event.tool === 'Search') && event.filePath) {
+        const norm = normalizePath(event.filePath);
+        if (!next.readFiles.includes(norm)) next.readFiles.push(norm);
+    }
+    if ((event.tool === 'Write' || event.tool === 'Edit') && event.filePath) {
+        const norm = normalizePath(event.filePath);
+        if (!next.readFiles.includes(norm)) next.readFiles.push(norm);
+        if (!next.editedFiles.includes(norm)) next.editedFiles.push(norm);
+    }
+    if (event.tool === 'MCP' && event.mcpServer) {
+        next.mcpFailures[event.mcpServer] = 0;
+    }
+    return next;
+}
+
+export function handlePostToolUseFailure(event, state, env = process.env) {
+    if (!isHookEnabled('post:mcp-failure-tracker', 'standard', env)) return state;
+    const next = {
+        readFiles: [...(state.readFiles || [])],
+        editedFiles: [...(state.editedFiles || [])],
+        mcpFailures: { ...(state.mcpFailures || {}) },
+    };
+    if (event.tool === 'MCP' && event.mcpServer) {
+        next.mcpFailures[event.mcpServer] = Number(next.mcpFailures[event.mcpServer] || 0) + 1;
+    }
+    return next;
+}
+
+export function evaluateStopBatch(state, options = {}) {
+    const env = options.env || process.env;
+    const cwd = options.cwd || process.cwd();
+    const warnings = [];
+    const edited = [...new Set(state.editedFiles || [])];
+    const existingFiles = edited.map((f) => resolve(cwd, f)).filter((abs) => existsSync(abs));
+    const jsTsFiles = existingFiles.filter((f) => JS_TS_REGEX.test(f));
+
+    if (!options.skipExternalTools && jsTsFiles.length > 0 && isHookEnabled('stop:batch-format-typecheck', 'standard', env)) {
+        const isWin = process.platform === 'win32';
+        spawnSync(isWin ? 'npx.cmd' : 'npx', ['--no-install', 'prettier', '--write', ...jsTsFiles], {
+            cwd, timeout: 15000, stdio: 'ignore', shell: isWin,
+        });
+        if (existsSync(resolve(cwd, 'tsconfig.json'))) {
+            const tsc = spawnSync(isWin ? 'npx.cmd' : 'npx', ['--no-install', 'tsc', '--noEmit'], {
+                cwd, timeout: 30000, encoding: 'utf8', shell: isWin,
+            });
+            if (tsc.status && tsc.status !== 0) {
+                const snippet = String(tsc.stdout || tsc.stderr || '').split(/\r?\n/).slice(0, 6).join('\n');
+                warnings.push(`⚠️ [stop:batch-format-typecheck] Phát hiện lỗi TypeScript:\n${snippet}`);
+            }
+        }
+    }
+
+    if (isHookEnabled('stop:check-console-log', 'standard', env)) {
+        for (const abs of jsTsFiles) {
+            if (TEST_FILE_REGEX.test(abs)) continue;
+            try {
+                const content = readFileSync(abs, 'utf8');
+                if (/\bconsole\.log\s*\(/.test(content)) {
+                    warnings.push(`⚠️ [stop:check-console-log] Phát hiện console.log trong tệp đã sửa: ${abs}`);
+                }
+            } catch {
+                // Ignore unreadable files
+            }
+        }
+    }
+
+    return { warnings, nextState: { ...state, editedFiles: [] } };
+}
+
+async function main() {
+    const modeIdx = process.argv.indexOf('--event');
+    const mode = modeIdx !== -1 ? process.argv[modeIdx + 1] : 'post';
+    const { raw } = await readBoundedStdin(process.stdin);
+    if (!raw.trim()) return;
+    try {
+        const payload = JSON.parse(raw);
+        const event = normalizeHookPayload(payload);
+        const state = loadSessionState(event.sessionId);
+        if (mode === 'post') {
+            saveSessionState(event.sessionId, handlePostToolUse(event, state));
+        } else if (mode === 'failure') {
+            saveSessionState(event.sessionId, handlePostToolUseFailure(event, state));
+        } else if (mode === 'stop') {
+            const { warnings, nextState } = evaluateStopBatch(state, { cwd: event.cwd });
+            saveSessionState(event.sessionId, nextState);
+            for (const w of warnings) process.stderr.write(`${w}\n`);
+        }
+    } catch {
+        // Fail-open for post/stop quality hooks
+    }
+}
+
+if (process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url))) {
+    main();
+}
```

### 9. `[MODIFY]` `src/core/hook/installer.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Depends On**: `test/core/hook/installer.test.ts`, `assets/agents/hooks/pre-tool-dispatcher.mjs`, `assets/agents/hooks/post-stop-dispatcher.mjs`.
- **Context**: `installer.ts` hiện copy 4 file `.sh` và ghi đè thẳng `settings.json`/`hooks.json`, làm mất cấu hình cũ của user.
- **Target Symbols / AST Seams**: `installHooks`, `uninstallHooks`, `mergeHookConfig`.
- **Invariants**: Merge JSON idempotent theo managed marker, tạo `.bak` fail-closed nếu JSON gốc hỏng, bảo toàn 100% hooks cá nhân.

> **Action**: Nâng cấp `installHooks()` sang merge-safe cho Node.js dispatchers và bổ sung `uninstallHooks()`.

**Ponytail checklist**
- [ ] Bắt buộc theo AC-6.
- [ ] Giữ nguyên chữ ký `installHooks(options)` để không phá vỡ caller ở `src/core/combo/index.ts`.
- [ ] Không tạo thư mục `.agents` (`CORE-005`).
- [ ] Diff tối thiểu, an toàn tuyệt đối với JSON người dùng.
- **Decision**: Xác định managed entries qua chuỗi tên dispatcher (`pre-tool-dispatcher.mjs` / `post-stop-dispatcher.mjs`).
- **Rejected alternative**: Ghi đè trực tiếp file cấu hình gây mất quyền và hooks cá nhân.

```diff
@@ -1,5 +1,5 @@
 import { existsSync } from 'node:fs';
-import { cp, mkdir, readFile, writeFile } from 'node:fs/promises';
+import { copyFile, cp, mkdir, readFile, writeFile } from 'node:fs/promises';
 import { homedir } from 'node:os';
 import { dirname, join } from 'node:path';
 
@@ -18,12 +18,47 @@
     configsCreated: string[];
 }
 
+const MANAGED_MARKERS = ['pre-tool-dispatcher.mjs', 'post-stop-dispatcher.mjs'];
+
+function isManagedEntry(entry: unknown): boolean {
+    const serialized = JSON.stringify(entry || '');
+    return MANAGED_MARKERS.some((marker) => serialized.includes(marker));
+}
+
+async function readJsonSafe(filePath: string): Promise<Record<string, any>> {
+    if (!existsSync(filePath)) return {};
+    const raw = await readFile(filePath, 'utf-8');
+    if (!raw.trim()) return {};
+    try {
+        return JSON.parse(raw);
+    } catch {
+        await copyFile(filePath, `${filePath}.bak`);
+        throw new Error(`Existing hook config '${filePath}' contains malformed JSON. Backup saved to '${filePath}.bak'.`);
+    }
+}
+
+function mergeHooksSection(existing: Record<string, any>, incoming: Record<string, any>, stripOnly = false): Record<string, any> {
+    const next = { ...existing };
+    const existingHooks = (existing.hooks && typeof existing.hooks === 'object' ? { ...existing.hooks } : {}) as Record<string, any[]>;
+    const incomingHooks = (incoming.hooks && typeof incoming.hooks === 'object' ? incoming.hooks : {}) as Record<string, any[]>;
+    const eventKeys = new Set([...Object.keys(existingHooks), ...Object.keys(incomingHooks)]);
+
+    for (const eventKey of eventKeys) {
+        const userEntries = (Array.isArray(existingHooks[eventKey]) ? existingHooks[eventKey] : []).filter((e) => !isManagedEntry(e));
+        const managedEntries = stripOnly ? [] : Array.isArray(incomingHooks[eventKey]) ? incomingHooks[eventKey] : [];
+        existingHooks[eventKey] = [...userEntries, ...managedEntries];
+    }
+    next.hooks = existingHooks;
+    return next;
+}
+
 export async function installHooks(options: InstallHooksOptions): Promise<InstallHooksResult> {
     const { projectDir, isGlobal = false, homeDir = homedir(), tools = ['antigravity', 'claude'] } = options;
     const packageRoot = resolvePackageRoot(import.meta.url);
     const srcHooksDir = join(packageRoot, 'assets', 'agents', 'hooks');
 
-    const hookScripts = ['block-heavy-scripts.sh', 'no-secrets.sh', 'format-on-edit.sh', 'protect-configs.sh'];
+    const hookScripts = ['lib/hook-core.mjs', 'pre-tool-dispatcher.mjs', 'post-stop-dispatcher.mjs', 'hooks.metadata.json'];
 
     const installedFiles: string[] = [];
     const configsCreated: string[] = [];
@@ -36,6 +71,7 @@
             const destPath = join(destDir, script);
 
             if (existsSync(srcPath)) {
+                await mkdir(dirname(destPath), { recursive: true });
                 await cp(srcPath, destPath, { force: true });
                 installedFiles.push(destPath);
             }
@@ -56,8 +92,10 @@
             await mkdir(dirname(destJson), { recursive: true });
             const rawContent = await readFile(srcJson, 'utf-8');
             const commandPrefix = isGlobal ? '~/.gemini/config/hooks/' : '.gemini/hooks/';
-            const customized = rawContent.replaceAll('.agents/hooks/', commandPrefix);
-            await writeFile(destJson, customized, 'utf-8');
+            const incoming = JSON.parse(rawContent.replaceAll('.agents/hooks/', commandPrefix));
+            const existing = await readJsonSafe(destJson);
+            const merged = mergeHooksSection(existing, incoming);
+            await writeFile(destJson, `${JSON.stringify(merged, null, 2)}\n`, 'utf-8');
             configsCreated.push(destJson);
         }
     }
@@ -75,18 +113,34 @@
         if (existsSync(srcClaude)) {
             await mkdir(dirname(destClaude), { recursive: true });
             const rawContent = await readFile(srcClaude, 'utf-8');
-            let customized = rawContent;
-
-            if (isGlobal) {
-                customized = customized
-                    .replaceAll('$CLAUDE_PROJECT_DIR/.agents/hooks/', '~/.claude/hooks/')
-                    .replaceAll('.agents/hooks/', '~/.claude/hooks/');
-            } else {
-                customized = customized.replaceAll('.agents/hooks/', '.claude/hooks/');
-            }
-
-            await writeFile(destClaude, customized, 'utf-8');
+            const customized = isGlobal
+                ? rawContent.replaceAll('$CLAUDE_PROJECT_DIR/.agents/hooks/', '~/.claude/hooks/').replaceAll('.agents/hooks/', '~/.claude/hooks/')
+                : rawContent.replaceAll('$CLAUDE_PROJECT_DIR/.agents/hooks/', '.claude/hooks/').replaceAll('.agents/hooks/', '.claude/hooks/');
+            const incoming = JSON.parse(customized);
+            const existing = await readJsonSafe(destClaude);
+            const merged = mergeHooksSection(existing, incoming);
+            await writeFile(destClaude, `${JSON.stringify(merged, null, 2)}\n`, 'utf-8');
             configsCreated.push(destClaude);
         }
     }
 
     return { installedFiles, agentsHooksDir: primaryHooksDir, configsCreated };
 }
+
+export async function uninstallHooks(options: InstallHooksOptions): Promise<string[]> {
+    const { projectDir, isGlobal = false, homeDir = homedir(), tools = ['antigravity', 'claude'] } = options;
+    const updatedConfigs: string[] = [];
+    const targets: string[] = [];
+    if (tools.includes('antigravity')) {
+        targets.push(isGlobal ? join(homeDir, '.gemini', 'config', 'hooks.json') : join(projectDir, '.gemini', 'hooks.json'));
+    }
+    if (tools.includes('claude')) {
+        targets.push(isGlobal ? join(homeDir, '.claude', 'settings.json') : join(projectDir, '.claude', 'settings.json'));
+    }
+    for (const target of targets) {
+        if (!existsSync(target)) continue;
+        const existing = await readJsonSafe(target);
+        const stripped = mergeHooksSection(existing, {}, true);
+        await writeFile(target, `${JSON.stringify(stripped, null, 2)}\n`, 'utf-8');
+        updatedConfigs.push(target);
+    }
+    return updatedConfigs;
+}
```

### 10. `[NEW]` `assets/agents/hooks/hooks.metadata.json`

- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: `3 (Track Doc)`
- **Depends On**: `assets/agents/hooks/pre-tool-dispatcher.mjs`, `assets/agents/hooks/post-stop-dispatcher.mjs`.
- **Context**: Khai báo danh mục chuẩn 12 Hook IDs, event, profile tối thiểu và chế độ fail-closed/fail-open.
- **Target Symbols / AST Seams**: `hooks`.
- **Invariants**: Khớp tuyệt đối 12 Hook IDs trong `pre-tool-dispatcher.mjs` và `post-stop-dispatcher.mjs`.

> **Action**: Tạo `hooks.metadata.json` mô tả 12 hooks và chính sách profile.

**Ponytail checklist**
- [ ] Nguồn chân lý duy nhất cho danh sách Hook IDs.
- [ ] JSON gọn nhẹ, dễ kiểm định tự động.
- **Decision**: Lưu cạnh `hooks.json` để installer copy đi cùng.
- **Rejected alternative**: Ghi rải rác trong README dễ drift.

```diff
--- /dev/null
+++ b/assets/agents/hooks/hooks.metadata.json
@@ -0,0 +1,19 @@
+{
+  "version": "1.0.0",
+  "managedMarkers": ["pre-tool-dispatcher.mjs", "post-stop-dispatcher.mjs"],
+  "hooks": [
+    { "id": "pre:no-secrets", "event": "PreToolUse", "profile": "minimal", "mode": "fail-closed" },
+    { "id": "pre:protect-configs", "event": "PreToolUse", "profile": "minimal", "mode": "fail-closed" },
+    { "id": "pre:block-heavy-planning", "event": "PreToolUse", "profile": "minimal", "mode": "fail-closed" },
+    { "id": "pre:pre-commit-quality", "event": "PreToolUse", "profile": "minimal", "mode": "fail-closed" },
+    { "id": "pre:destructive-shell", "event": "PreToolUse", "profile": "minimal", "mode": "fail-closed" },
+    { "id": "pre:gateguard-read-before-edit", "event": "PreToolUse", "profile": "standard", "mode": "fail-closed" },
+    { "id": "pre:doc-file-warning", "event": "PreToolUse", "profile": "standard", "mode": "fail-open" },
+    { "id": "pre:mcp-health-check", "event": "PreToolUse", "profile": "standard", "mode": "fail-open" },
+    { "id": "post:session-state-tracker", "event": "PostToolUse", "profile": "standard", "mode": "fail-open" },
+    { "id": "post:mcp-failure-tracker", "event": "PostToolUseFailure", "profile": "standard", "mode": "fail-open" },
+    { "id": "stop:batch-format-typecheck", "event": "Stop", "profile": "standard", "mode": "fail-open" },
+    { "id": "stop:check-console-log", "event": "Stop", "profile": "standard", "mode": "fail-open" }
+  ]
+}
```

### 11. `[MODIFY]` `assets/agents/hooks/hooks.json`

- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: `3 (Track Doc)`
- **Depends On**: `assets/agents/hooks/pre-tool-dispatcher.mjs`, `assets/agents/hooks/post-stop-dispatcher.mjs`.
- **Context**: `hooks.json` cho Antigravity vẫn trỏ vào 4 bash scripts `.sh` cũ.
- **Target Symbols / AST Seams**: `hooks.PreToolUse`, `hooks.PostToolUse`.
- **Invariants**: Trỏ vào 2 Node.js dispatchers với cờ `--ide antigravity` để trả JSON `{ decision }`.

> **Action**: Cập nhật `hooks.json` trỏ vào `pre-tool-dispatcher.mjs` và `post-stop-dispatcher.mjs`.

**Ponytail checklist**
- [ ] Giữ prefix `.agents/hooks/` để `installer.ts` thay thế động theo scope local/global.
- [ ] Tối giản còn 2 matcher gọn sạch.
- **Decision**: Chỉ khai báo 2 dispatcher entries.
- **Rejected alternative**: Liệt kê 12 entry riêng lẻ làm chậm thực thi trên Windows.

```diff
@@ -1,24 +1,16 @@
 {
   "hooks": {
     "PreToolUse": [
       {
-        "matcher": "run_command|Bash",
-        "command": ".agents/hooks/block-heavy-scripts.sh"
-      },
-      {
-        "matcher": "write_to_file|replace_file_content|Write|Edit",
-        "command": ".agents/hooks/no-secrets.sh"
-      },
-      {
-        "matcher": "write_to_file|replace_file_content|Write|Edit",
-        "command": ".agents/hooks/protect-configs.sh"
+        "matcher": "run_command|write_file|edit_file|write_to_file|replace_file_content|multi_replace_file_content|Bash|PowerShell|Write|Edit|^mcp__",
+        "command": "node .agents/hooks/pre-tool-dispatcher.mjs --ide antigravity"
       }
     ],
     "PostToolUse": [
       {
-        "matcher": "write_to_file|replace_file_content|Write|Edit",
-        "command": ".agents/hooks/format-on-edit.sh"
+        "matcher": "read_file|view_file|write_file|edit_file|write_to_file|replace_file_content|multi_replace_file_content|^mcp__",
+        "command": "node .agents/hooks/post-stop-dispatcher.mjs --event post"
       }
     ]
   }
 }
```

### 12. `[MODIFY]` `assets/agents/hooks/claude-settings.json`

- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: `3 (Track Doc)`
- **Depends On**: `assets/agents/hooks/pre-tool-dispatcher.mjs`, `assets/agents/hooks/post-stop-dispatcher.mjs`.
- **Context**: `claude-settings.json` cần cập nhật sang 4 lifecycle events (`PreToolUse`, `PostToolUse`, `PostToolUseFailure`, `Stop`) dùng Node.js dispatchers.
- **Target Symbols / AST Seams**: `hooks`.
- **Invariants**: Dùng cú pháp chuẩn Claude Code (`hooks` array) và biến `$CLAUDE_PROJECT_DIR/.agents/hooks/`.

> **Action**: Cập nhật `claude-settings.json` kết nối 2 Node.js dispatchers cho 4 lifecycle events.

**Ponytail checklist**
- [ ] Khớp hoàn toàn với cơ chế thay thế path trong `installer.ts`.
- [ ] Bao phủ đủ 12 hooks qua 4 events.
- **Decision**: Sử dụng 1 entry mỗi event để giảm tối đa độ trễ.
- **Rejected alternative**: Chạy 12 lệnh tách biệt.

```diff
@@ -1,39 +1,44 @@
 {
   "hooks": {
     "PreToolUse": [
       {
-        "matcher": "Bash",
+        "matcher": "Bash|PowerShell|Write|Edit|MultiEdit|^mcp__",
         "hooks": [
           {
             "type": "command",
-            "command": "$CLAUDE_PROJECT_DIR/.agents/hooks/block-heavy-scripts.sh"
-          }
-        ]
-      },
-      {
-        "matcher": "Write|Edit",
-        "hooks": [
-          {
-            "type": "command",
-            "command": "$CLAUDE_PROJECT_DIR/.agents/hooks/no-secrets.sh"
-          },
-          {
-            "type": "command",
-            "command": "$CLAUDE_PROJECT_DIR/.agents/hooks/protect-configs.sh"
+            "command": "node $CLAUDE_PROJECT_DIR/.agents/hooks/pre-tool-dispatcher.mjs"
           }
         ]
       }
     ],
     "PostToolUse": [
       {
-        "matcher": "Write|Edit",
+        "matcher": "Read|Grep|Glob|Write|Edit|MultiEdit|^mcp__",
         "hooks": [
           {
             "type": "command",
-            "command": "$CLAUDE_PROJECT_DIR/.agents/hooks/format-on-edit.sh"
+            "command": "node $CLAUDE_PROJECT_DIR/.agents/hooks/post-stop-dispatcher.mjs --event post"
+          }
+        ]
+      }
+    ],
+    "PostToolUseFailure": [
+      {
+        "matcher": "^mcp__",
+        "hooks": [
+          {
+            "type": "command",
+            "command": "node $CLAUDE_PROJECT_DIR/.agents/hooks/post-stop-dispatcher.mjs --event failure"
+          }
+        ]
+      }
+    ],
+    "Stop": [
+      {
+        "matcher": ".*",
+        "hooks": [
+          {
+            "type": "command",
+            "command": "node $CLAUDE_PROJECT_DIR/.agents/hooks/post-stop-dispatcher.mjs --event stop"
           }
         ]
       }
```

### 13. `[DELETE]` `assets/agents/hooks/block-heavy-scripts.sh`

- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: `3 (Track Doc)`
- **Depends On**: `assets/agents/hooks/pre-tool-dispatcher.mjs`.
- **Context**: Thay thế hoàn toàn bởi `pre:block-heavy-planning` trong `pre-tool-dispatcher.mjs`.
- **Target Symbols / AST Seams**: `block-heavy-scripts.sh`.
- **Invariants**: Tuân thủ `CORE-006` (xóa legacy asset cũ không để lại shim).

> **Action**: Xóa tệp `block-heavy-scripts.sh` sau khi đã chuyển sang Node.js dispatcher.

**Ponytail checklist**
- [ ] Đã kiểm tra toàn bộ tham chiếu ở `installer.ts` và các tệp test.
- **Decision**: Xóa sạch file bash cũ.
- **Rejected alternative**: Giữ song song gây nhầm lẫn và fail `hooks-integrity.test.ts`.

```diff
--- a/assets/agents/hooks/block-heavy-scripts.sh
+++ /dev/null
@@ -1,22 +0,0 @@
-#!/usr/bin/env bash
-# Replaced by pre:block-heavy-planning in pre-tool-dispatcher.mjs
```

### 14. `[DELETE]` `assets/agents/hooks/no-secrets.sh`

- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: `3 (Track Doc)`
- **Depends On**: `assets/agents/hooks/pre-tool-dispatcher.mjs`.
- **Context**: Thay thế hoàn toàn bởi `pre:no-secrets` trong `pre-tool-dispatcher.mjs`.
- **Target Symbols / AST Seams**: `no-secrets.sh`.
- **Invariants**: Tuân thủ `CORE-006`.

> **Action**: Xóa tệp `no-secrets.sh` sau khi đã chuyển sang Node.js dispatcher.

**Ponytail checklist**
- [ ] Đã chuyển toàn bộ regex chặn secret sang `pre-tool-dispatcher.mjs`.
- **Decision**: Xóa sạch file bash cũ.
- **Rejected alternative**: Giữ song song gây phân mảnh.

```diff
--- a/assets/agents/hooks/no-secrets.sh
+++ /dev/null
@@ -1,21 +0,0 @@
-#!/usr/bin/env bash
-# Replaced by pre:no-secrets in pre-tool-dispatcher.mjs
```

### 15. `[DELETE]` `assets/agents/hooks/protect-configs.sh`

- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: `3 (Track Doc)`
- **Depends On**: `assets/agents/hooks/pre-tool-dispatcher.mjs`.
- **Context**: Thay thế hoàn toàn bởi `pre:protect-configs` trong `pre-tool-dispatcher.mjs`.
- **Target Symbols / AST Seams**: `protect-configs.sh`.
- **Invariants**: Tuân thủ `CORE-006`.

> **Action**: Xóa tệp `protect-configs.sh` sau khi đã chuyển sang Node.js dispatcher.

**Ponytail checklist**
- [ ] Đã chuyển và mở rộng quy tắc bảo vệ sang `pre-tool-dispatcher.mjs`.
- **Decision**: Xóa sạch file bash cũ.
- **Rejected alternative**: Giữ song song gây phân mảnh.

```diff
--- a/assets/agents/hooks/protect-configs.sh
+++ /dev/null
@@ -1,17 +0,0 @@
-#!/usr/bin/env bash
-# Replaced by pre:protect-configs in pre-tool-dispatcher.mjs
```

### 16. `[DELETE]` `assets/agents/hooks/format-on-edit.sh`

- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: `3 (Track Doc)`
- **Depends On**: `assets/agents/hooks/post-stop-dispatcher.mjs`.
- **Context**: Thay thế hoàn toàn bởi `stop:batch-format-typecheck` trong `post-stop-dispatcher.mjs`.
- **Target Symbols / AST Seams**: `format-on-edit.sh`.
- **Invariants**: Tuân thủ `CORE-006`.

> **Action**: Xóa tệp `format-on-edit.sh` sau khi đã chuyển sang Batch Stop dispatcher.

**Ponytail checklist**
- [ ] Đã chuyển logic format sang chạy theo batch cuối lượt ở `Stop`.
- **Decision**: Xóa sạch file bash cũ.
- **Rejected alternative**: Giữ song song gây chạy trùng prettier.

```diff
--- a/assets/agents/hooks/format-on-edit.sh
+++ /dev/null
@@ -1,17 +0,0 @@
-#!/usr/bin/env bash
-# Replaced by stop:batch-format-typecheck in post-stop-dispatcher.mjs
```

### 17. `[MODIFY]` `assets/agents/combos/index.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `3 (Track Doc)`
- **Depends On**: `assets/agents/hooks/hooks.metadata.json`.
- **Context**: Combo `only-one-flow` cần cập nhật danh sách hook IDs mới và tăng semver lên `0.0.21`.
- **Target Symbols / AST Seams**: `COMBOS`.
- **Invariants**: Tuân thủ `CORE-004` (tăng semver khi thay đổi asset combo).

> **Action**: Cập nhật trường `hooks` và tăng version `only-one-flow` lên `0.0.21`.

**Ponytail checklist**
- [ ] Khớp danh sách managed dispatchers mới.
- [ ] Diff tối thiểu 2 dòng.
- **Decision**: Ghi nhận 2 dispatcher chính vào manifest combo.
- **Rejected alternative**: Để nguyên 4 tên `.sh` cũ gây lệch tài liệu combo.

```diff
@@ -26,7 +26,7 @@
     },
     {
         id: 'only-one-flow',
-        version: '0.0.20',
+        version: '0.0.21',
         name: 'Only One Universal Flow Setup',
         description:
             'Stack-agnostic end-to-end SDLC and MCP toolkit: Ideation, dual-layer planning, quality gates, security, testing, review, and PR automation',
@@ -79,6 +79,6 @@
             'only-one-publish',
         ],
         rules: ['context-and-tools', 'execution-terminal', 'karpathy-ste100-discipline'],
-        hooks: ['block-heavy-scripts', 'no-secrets', 'format-on-edit', 'protect-configs'],
+        hooks: ['pre-tool-dispatcher', 'post-stop-dispatcher'],
     },
 ];
```
