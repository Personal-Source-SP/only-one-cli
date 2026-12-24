---
status: fixed
slug: setup-multi-tool
created_at: 2026-12-24T20:38:00+07:00
started_at: 2026-12-24 20:43:02
completed_at: 2026-12-24
reproduction_test: npx vitest run test/commands/setup/setup-multi-tool.test.ts
pr_url: ~
branch: ~
apply_mode: current-branch
depends_on: []
---

# Debug: `setup --tool a,b` chỉ cài cho công cụ đầu tiên

> **Phụ thuộc (`depends_on`)**: Không
>
> **Chế độ Apply (`apply_mode`)**: `current-branch`
> - [x] `current-branch` — Apply trực tiếp trên nhánh hiện tại (dùng Baseline Snapshot)
> - [ ] `worktree-auto-merge` — Worktree riêng + tự động merge và dọn khi 100% test PASS
> - [ ] `worktree-no-merge` — Worktree riêng + tự động mở PR tiếng Việt
> - [ ] `new-branch` — Tạo nhánh `task/<slug>` ngay tại chỗ

> **Evidence**: [evidence.md](evidence.md)

## Section 1. Diagnosis & Directory Structure Changes

### Symptom (Triệu chứng)
- **Thực tế**: `setup --combo only-one-setup --tool antigravity,claude --global --yes --json` chỉ cài cho Antigravity. Lệnh vẫn trả `ok: true` và `tools: ["antigravity","claude"]`.
- **Kỳ vọng**: Lệnh cài cho mọi công cụ trong `--tool`. Tên công cụ sai phải gây lỗi trước khi ghi file.
- **Phạm vi ảnh hưởng**: `--combo`, `--skill`, `--rule` và `--mcp`. Công cụ thứ hai trở đi giữ hook và skill cũ mà không có cảnh báo.

### Reproduction (Tái hiện lỗi)
- **Điều kiện kích hoạt**: `--tool` có từ hai công cụ trở lên.
- **Red Test**: `test/commands/setup/setup-multi-tool.test.ts` thất bại 8/8 ca trên mã hiện tại.
- **Lệnh chạy**: `npx vitest run test/commands/setup/setup-multi-tool.test.ts`.

### Evidence (Bằng chứng thực nghiệm)
- **Lần chạy thật ngày 2026-12-24**: Sau lệnh combo, hash của 3 file hook trong `~/.claude/hooks` không đổi. Chạy lại với `--tool claude` thì hash khớp.
- **Bốn đường đều lỗi**: Test cho `--combo`, `--skill`, `--rule`, `--mcp` đều thiếu file của công cụ thứ hai.
- **Tên sai bị bỏ qua**: `--tool claude,unknown` trả `ok: true` ở cả bốn đường.
- **Vị trí lỗi**: `src/core/target-selection/single-selection.ts:43`, biểu thức `values[0]`.

### Root Cause (Nguyên nhân gốc rễ)
- **Nguyên nhân cơ học**: Bốn bước `step-2-select-target.ts` gọi hàm chọn một đích. Hàm `selectSingleTarget` tách CSV rồi chỉ giữ `values[0]`.
- **Cơ chế kích hoạt**: `setup` chuyển nguyên chuỗi `--tool` xuống lệnh con. Sau đó `setup` in lại danh sách người dùng nhập, không phải danh sách đã cài.
- **Ràng buộc bị vi phạm**: Help của `setup --tool` ghi "Comma-separated target IDE/agent IDs".

### Hypotheses Rejected (Giả thuyết đã bác bỏ)
- **Tầng cài đặt không hỗ trợ nhiều công cụ**: Sai. Chỉ sửa bước chọn đích, 8/8 test xanh, không đụng `installCombo`, `installHooks`, `installSkills`, `installRules`.

### Fix Constraints (Ràng buộc khi vá lỗi)
- Giữ `selectSingleTarget` và test hiện có của hàm này. `setting-vs`, `extensions-vs` và `skill update` không đổi hành vi.
- Giữ line endings CRLF của 7 file nguồn. Diff bên dưới hiển thị theo LF.
- Giữ prompt chọn một công cụ khi người dùng không truyền `--tool`.
- `--tool all` sẽ cài cho mọi công cụ hỗ trợ, thay vì chỉ công cụ đầu tiên.
- `--rule` với công cụ không hỗ trợ rule (ví dụ `codex`) sẽ báo lỗi, thay vì bị bỏ qua khi đứng sau.
- **Ngoài phạm vi**: Khi một thành phần combo có trạng thái `failed`, `setup` vẫn in `ok: true`. Đây là lỗi khác.
- **Ngoài phạm vi**: Prompt chọn combo/skill vẫn chỉ hiện tên công cụ đầu tiên khi `--tool` có nhiều giá trị.

### Defect Call Trace / State Divergence Flow
```mermaid
sequenceDiagram
    participant U as User
    participant S as setup
    participant C as combo step-2
    participant T as selectSingleTarget
    participant I as installCombo
    U->>S: --tool antigravity,claude
    S->>C: --tool "antigravity,claude"
    C->>T: explicit = "antigravity,claude"
    T--xC: values[0] = antigravity (claude bị bỏ)
    C->>I: selectedTools = [antigravity]
    I-->>S: chỉ cài Antigravity
    S-->>U: ok: true, tools: [antigravity, claude]
```

### Directory Structure Changes
```text
test/commands/setup/
└── [NEW]    setup-multi-tool.test.ts        # Red test và khóa hồi quy
src/commands/
├── combo/actions/
│   └── [MODIFY] step-2-select-target.ts     # Nhận nhiều công cụ
├── skill/actions/
│   └── [MODIFY] step-2-select-target.ts     # Nhận nhiều công cụ
├── rule/actions/
│   └── [MODIFY] step-2-select-target.ts     # Nhận nhiều công cụ
├── mcp/
│   ├── [MODIFY] command.ts                  # Truyền mảng IDE
│   └── actions/
│       ├── [MODIFY] step-2-select-target.ts # Trả về mảng IDE
│       └── [MODIFY] step-3-select-mcps.ts   # Kiểm tra mọi IDE
└── init/actions/
    └── [MODIFY] step-3-run-mcp.ts           # Theo chữ ký mới
```

## Section 2. Defect User Story & Reproduction Scenarios

### Story 1: Cài cho nhiều công cụ trong một lệnh [BUGFIX]
- **User Story**: Là người dùng, tôi muốn `--tool a,b` cài cho cả hai công cụ, để hai bên luôn cùng phiên bản.
- **Actual Defect Scenario**: Lệnh chỉ cài cho công cụ đầu tiên và báo thành công.
  - *Test trường hợp: Mọi công cụ đều nhận file (TC-01 đến TC-04)*
  - *Serving Files*:
    - `[TEST]` `test/commands/setup/setup-multi-tool.test.ts`
    - `[MODIFY]` `src/commands/combo/actions/step-2-select-target.ts`
    - `[MODIFY]` `src/commands/skill/actions/step-2-select-target.ts`
    - `[MODIFY]` `src/commands/rule/actions/step-2-select-target.ts`
    - `[MODIFY]` `src/commands/mcp/actions/step-2-select-target.ts`
    - `[MODIFY]` `src/commands/mcp/actions/step-3-select-mcps.ts`
    - `[MODIFY]` `src/commands/mcp/command.ts`
    - `[MODIFY]` `src/commands/init/actions/step-3-run-mcp.ts`
- **Expected Acceptance Scenario**: Tên công cụ sai gây lỗi và không có file nào được ghi.
  - *Test trường hợp: Từ chối tên sai trước khi ghi (TC-05)*
  - *Serving Files*:
    - `[TEST]` `test/commands/setup/setup-multi-tool.test.ts`

## Section 3. Test Cases & Verification Matrix

### 3.1. Defect & Invariant Traceability Matrix
| Tiêu chí Lỗi / Invariant | Mô tả Tái hiện / Ràng buộc | Test Cases / Tasks Đáp ứng | Trạng thái |
| :--- | :--- | :--- | :---: |
| **`DEF-1`** | Công cụ thứ hai trở đi bị bỏ qua | `TC-01`–`TC-04`, Task 1–8 | 🟢 100% Phủ |
| **`DEF-2`** | Tên công cụ sai bị bỏ qua khi đứng sau | `TC-05`, Task 1–5 | 🟢 100% Phủ |

### 3.2. Test Case Specification Matrix
| Test ID | Defect Ref | Story / Module | Tên Test Case (`it / test`) | Điều kiện / Dữ liệu đầu vào | Kết quả kỳ vọng (Assertions) | Loại test | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :---: |
| `TC-01` | `DEF-1` | Story 1 | `it('installs combo hooks, skills and subagents for every tool')` | `--combo only-one-setup --tool antigravity,claude` | Hook, skill, subagent có ở cả hai thư mục | Integration | `[x]` |
| `TC-02` | `DEF-1` | Story 1 | `it('installs a skill for every tool')` | `--skill only-one-apply --tool antigravity,claude` | `SKILL.md` có ở cả hai | Integration | `[x]` |
| `TC-03` | `DEF-1` | Story 1 | `it('installs a rule for every tool')` | `--rule execution-terminal --tool claude,cursor` | File rule có ở cả hai | Integration | `[x]` |
| `TC-04` | `DEF-1` | Story 1 | `it('configures an MCP server for every tool')` | `--mcp fetch --tool claude,cursor` | Cả hai file cấu hình có `fetch` | Integration | `[x]` |
| `TC-05` | `DEF-2` | Story 1 | `it.each('rejects an unknown tool after a valid one for %s before writing files')` | `--tool claude,unknown`, 4 chế độ | Báo `Unsupported target 'unknown'`, không ghi file | Integration | `[x]` |

### Kết quả thử trước trên bản sao tạm
- Red: 8/8 ca thất bại trên mã hiện tại. Green: 8/8 ca đạt sau bản vá.
- `test/commands test/combo test/core`: trước vá 8 failed / 410 passed, sau vá 8 failed / 418 passed. Danh sách 8 ca thất bại giống hệt nhau.
- `prettier --check`, `eslint` trên 8 file và `tsc --noEmit`: đạt.

### Automated Test Execution Commands
- `npx vitest run test/commands/setup/setup-multi-tool.test.ts`
- `npx vitest run test/commands test/combo test/core`
- `npx tsc --noEmit -p tsconfig.json`

## Section 4. File Changes

### 1. `[NEW]` `test/commands/setup/setup-multi-tool.test.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `1 (Track QA)`
- **Depends On**: None.
- **Context**: Chưa có test nào truyền nhiều công cụ qua `setup --tool`.
- **Target Symbols / AST Seams**: `describe('setup --tool with several tools')`.
- **Invariants**: Test chỉ ghi vào HOME tạm và mock `node:child_process`.

> **Action**: Thêm 8 ca kiểm thử tái hiện lỗi và khóa hồi quy.

**Test checklist**
- [x] Đã tái sử dụng fixture/helper hiện có.
- [x] Không lặp lại thiết lập dư thừa.
- [x] Test chỉ bao phủ hành vi lỗi cần vá.
- [x] Sử dụng bộ công cụ test sẵn có của dự án.
- **Decision**: Tạo file riêng vì cần mock `homedir`; dùng lại cách mock của `combo.test.ts`.
- **Rejected alternative**: Thêm vào `setup.test.ts`: mock toàn file sẽ ảnh hưởng các test đang có.

```diff
--- /dev/null
+++ b/test/commands/setup/setup-multi-tool.test.ts
@@ -0,0 +1,91 @@
+import { existsSync, mkdtempSync, rmSync } from 'node:fs';
+import { readFile } from 'node:fs/promises';
+import { tmpdir } from 'node:os';
+import { join } from 'node:path';
+
+import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
+
+import { createProgram } from '@/index.js';
+
+let tempHome: string;
+
+vi.mock('node:os', async () => {
+    const actual = await vi.importActual<typeof import('node:os')>('node:os');
+
+    return { ...actual, homedir: () => tempHome };
+});
+
+vi.mock('node:child_process', () => ({
+    execFile: vi.fn((_file, _args, options, callback) => {
+        const cb = typeof options === 'function' ? options : callback;
+        cb?.(null, { stdout: '', stderr: '' });
+    }),
+}));
+
+const runSetup = async (...args: string[]): Promise<string> => {
+    const writes: string[] = [];
+    const program = createProgram({
+        cwd: tempHome,
+        env: { HOME: tempHome },
+        stdout: (line) => writes.push(line),
+        fetcher: vi.fn(async () => ({ ok: true, json: async () => ({}) })),
+    });
+    await program.parseAsync(['setup', ...args, '--global', '--yes', '--json'], { from: 'user' });
+
+    return writes.join('\n');
+};
+
+describe('setup --tool with several tools', () => {
+    beforeEach(() => {
+        tempHome = mkdtempSync(join(tmpdir(), 'only-one-multi-tool-'));
+    });
+
+    afterEach(() => {
+        rmSync(tempHome, { force: true, recursive: true });
+    });
+
+    it('installs combo hooks, skills and subagents for every tool', async () => {
+        const output = await runSetup('--combo', 'only-one-setup', '--tool', 'antigravity,claude');
+
+        for (const root of [join('.gemini', 'config'), '.claude']) {
+            expect(existsSync(join(tempHome, root, 'hooks', 'pre-tool-dispatcher.mjs')), root).toBe(true);
+            expect(existsSync(join(tempHome, root, 'skills', 'only-one-apply', 'SKILL.md')), root).toBe(true);
+            expect(existsSync(join(tempHome, root, 'agents', 'terminal-runner.md')), root).toBe(true);
+        }
+
+        expect(output).toContain('terminal-runner in Antigravity');
+        expect(output).toContain('terminal-runner in Claude Code');
+    });
+
+    it('installs a skill for every tool', async () => {
+        await runSetup('--skill', 'only-one-apply', '--tool', 'antigravity,claude');
+
+        expect(existsSync(join(tempHome, '.gemini', 'config', 'skills', 'only-one-apply', 'SKILL.md'))).toBe(true);
+        expect(existsSync(join(tempHome, '.claude', 'skills', 'only-one-apply', 'SKILL.md'))).toBe(true);
+    });
+
+    it('installs a rule for every tool', async () => {
+        const output = await runSetup('--rule', 'execution-terminal', '--tool', 'claude,cursor');
+
+        expect(existsSync(join(tempHome, '.claude', 'rules', '03-execution-terminal.md')), output).toBe(true);
+        expect(existsSync(join(tempHome, '.cursor', 'rules', '03-execution-terminal.md')), output).toBe(true);
+    });
+
+    it('configures an MCP server for every tool', async () => {
+        await runSetup('--mcp', 'fetch', '--tool', 'claude,cursor');
+
+        expect(await readFile(join(tempHome, '.claude.json'), 'utf-8')).toContain('"fetch"');
+        expect(await readFile(join(tempHome, '.cursor', 'mcp.json'), 'utf-8')).toContain('"fetch"');
+    });
+
+    it.each([
+        ['--combo', 'only-one-setup'],
+        ['--skill', 'only-one-apply'],
+        ['--rule', 'execution-terminal'],
+        ['--mcp', 'fetch'],
+    ])('rejects an unknown tool after a valid one for %s before writing files', async (flag, id) => {
+        await expect(runSetup(flag, id, '--tool', 'claude,unknown')).rejects.toThrow("Unsupported target 'unknown'");
+        expect(existsSync(join(tempHome, '.claude'))).toBe(false);
+        expect(existsSync(join(tempHome, '.claude.json'))).toBe(false);
+    });
+});
```

### 2. `[MODIFY]` `src/commands/combo/actions/step-2-select-target.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Depends On**: ### 1.
- **Context**: `selectComboTargetStep` chỉ nhận một công cụ từ `selectSingleAllowedAgentTarget`.
- **Target Symbols / AST Seams**: `selectComboTargetStep`.
- **Invariants**: Khi không truyền `--tool`, prompt chọn một công cụ giữ nguyên.

> **Action**: Trả về mọi công cụ trong `--tool`.

**Ponytail checklist**
- [x] Bắt buộc theo nguyên nhân gốc đã chứng minh.
- [x] Đã rà soát mã nguồn và phụ thuộc sẵn có.
- [x] Không tạo logic trùng lặp hay mở rộng suy đoán.
- [x] Diff tối thiểu đảm bảo tính đúng đắn và an toàn.
- **Decision**: Dùng lại `selectAllowedAgentTargets`, hàm đã có kiểm tra tên và hỗ trợ `all`.
- **Rejected alternative**: Lặp lệnh con theo từng công cụ trong `setup`: chạy lại package nhiều lần và có thể cài dở dang khi tên sau sai.

```diff
--- a/src/commands/combo/actions/step-2-select-target.ts
+++ b/src/commands/combo/actions/step-2-select-target.ts
@@ -1,6 +1,6 @@
 import type { ProgramDeps } from '@/cli/deps.js';
 import type { AgentToolOption } from '@/core/agent/tools.js';
-import { selectSingleAllowedAgentTarget } from '@/core/target-selection/index.js';
+import { selectAllowedAgentTargets, selectSingleAllowedAgentTarget } from '@/core/target-selection/index.js';
 
 import type { ComboCommandOptions } from '../types.js';
 
@@ -8,11 +8,12 @@
     deps: ProgramDeps,
     options: ComboCommandOptions,
 ): Promise<{ targetTool: AgentToolOption; targetTools: AgentToolOption[] }> => {
-    const targetTool = await selectSingleAllowedAgentTarget({
+    const request = {
         automatic: false,
         prompts: deps.prompts,
         explicit: options.tool,
         message: 'Select target IDEs/Tools for combo setup:',
-    });
-    return { targetTool, targetTools: [targetTool] };
+    };
+    const targetTools = options.tool?.trim() ? await selectAllowedAgentTargets(request) : [await selectSingleAllowedAgentTarget(request)];
+    return { targetTools, targetTool: targetTools[0] };
 };
```

### 3. `[MODIFY]` `src/commands/skill/actions/step-2-select-target.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Depends On**: ### 1.
- **Context**: `selectSkillTargetStep` cắt danh sách giống combo, dù help ghi "Comma-separated".
- **Target Symbols / AST Seams**: `selectSkillTargetStep`.
- **Invariants**: Prompt chọn một công cụ giữ nguyên.

> **Action**: Trả về mọi công cụ trong `--tool`.

**Ponytail checklist**
- [x] Bắt buộc theo nguyên nhân gốc đã chứng minh.
- [x] Đã rà soát mã nguồn và phụ thuộc sẵn có.
- [x] Không tạo logic trùng lặp hay mở rộng suy đoán.
- [x] Diff tối thiểu đảm bảo tính đúng đắn và an toàn.
- **Decision**: Dùng lại `selectAllowedAgentTargets`.
- **Rejected alternative**: Tạo helper chung mới cho bốn lệnh: thêm lớp trừu tượng chỉ để gói một biểu thức.

```diff
--- a/src/commands/skill/actions/step-2-select-target.ts
+++ b/src/commands/skill/actions/step-2-select-target.ts
@@ -1,6 +1,6 @@
 import type { ProgramDeps } from '@/cli/deps.js';
 import type { AgentToolOption } from '@/core/agent/tools.js';
-import { selectSingleAllowedAgentTarget } from '@/core/target-selection/index.js';
+import { selectAllowedAgentTargets, selectSingleAllowedAgentTarget } from '@/core/target-selection/index.js';
 
 import type { SkillCommandOptions } from '../types.js';
 
@@ -8,11 +8,12 @@
     deps: ProgramDeps,
     options: SkillCommandOptions,
 ): Promise<{ targetTool: AgentToolOption; targetTools: AgentToolOption[] }> => {
-    const targetTool = await selectSingleAllowedAgentTarget({
+    const request = {
         automatic: false,
         prompts: deps.prompts,
         explicit: options.tool,
         message: 'Select target IDEs/Tools for skill installation:',
-    });
-    return { targetTool, targetTools: [targetTool] };
+    };
+    const targetTools = options.tool?.trim() ? await selectAllowedAgentTargets(request) : [await selectSingleAllowedAgentTarget(request)];
+    return { targetTools, targetTool: targetTools[0] };
 };
```

### 4. `[MODIFY]` `src/commands/rule/actions/step-2-select-target.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Depends On**: ### 1.
- **Context**: `selectRuleTargetStep` cắt danh sách còn một công cụ.
- **Target Symbols / AST Seams**: `selectRuleTargetStep`.
- **Invariants**: Vẫn báo lỗi khi thiếu `--tool` ở chế độ không tương tác.

> **Action**: Trả về mọi công cụ hỗ trợ rule và ghép tên hiển thị.

**Ponytail checklist**
- [x] Bắt buộc theo nguyên nhân gốc đã chứng minh.
- [x] Đã rà soát mã nguồn và phụ thuộc sẵn có.
- [x] Không tạo logic trùng lặp hay mở rộng suy đoán.
- [x] Diff tối thiểu đảm bảo tính đúng đắn và an toàn.
- **Decision**: Dùng lại `selectAllowedRuleTargets`.
- **Rejected alternative**: Bỏ qua công cụ không hỗ trợ rule: lặp lại lỗi im lặng.

```diff
--- a/src/commands/rule/actions/step-2-select-target.ts
+++ b/src/commands/rule/actions/step-2-select-target.ts
@@ -1,6 +1,6 @@
 import type { ProgramDeps } from '@/cli/deps.js';
 import type { AllowedTarget } from '@/core/target-selection/catalog.js';
-import { selectSingleAllowedRuleTarget } from '@/core/target-selection/index.js';
+import { selectAllowedRuleTargets, selectSingleAllowedRuleTarget } from '@/core/target-selection/index.js';
 
 import type { RuleCommandOptions } from '../types.js';
 
@@ -13,14 +13,14 @@
         throw new Error('Target selection is required in non-interactive mode. Specify target using --tool option.');
     }
 
-    const selectedTarget = await selectSingleAllowedRuleTarget({
+    const request = {
         automatic: false,
         prompts: deps.prompts,
         explicit: options.tool,
         message: 'Select target IDEs/Tools for rule installation:',
-    });
-
-    const targetTools = [selectedTarget];
-    const agentName = selectedTarget.agent?.name ?? selectedTarget.vs?.name ?? selectedTarget.id;
+    };
+    const targetTools = options.tool?.trim() ? await selectAllowedRuleTargets(request) : [await selectSingleAllowedRuleTarget(request)];
+    const selectedTarget = targetTools[0];
+    const agentName = targetTools.map((target) => target.agent?.name ?? target.vs?.name ?? target.id).join(', ');
     return { agentName, targetTools, selectedTarget };
 };
```

### 5. `[MODIFY]` `src/commands/mcp/actions/step-2-select-target.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Depends On**: ### 1.
- **Context**: `selectMcpTargetStep` chỉ trả về một IDE.
- **Target Symbols / AST Seams**: `selectMcpTargetsStep`.
- **Invariants**: Prompt chọn một IDE giữ nguyên.

> **Action**: Trả về mảng IDE và đổi tên hàm sang số nhiều.

**Ponytail checklist**
- [x] Bắt buộc theo nguyên nhân gốc đã chứng minh.
- [x] Đã rà soát mã nguồn và phụ thuộc sẵn có.
- [x] Không tạo logic trùng lặp hay mở rộng suy đoán.
- [x] Diff tối thiểu đảm bảo tính đúng đắn và an toàn.
- **Decision**: Dùng lại `selectAllowedMcpTargets`.
- **Rejected alternative**: Giữ kiểu trả về đơn: không biểu diễn được nhiều IDE.

```diff
--- a/src/commands/mcp/actions/step-2-select-target.ts
+++ b/src/commands/mcp/actions/step-2-select-target.ts
@@ -1,14 +1,15 @@
 import type { ProgramDeps } from '@/cli/deps.js';
 import type { McpIdeAdapter } from '@/core/mcp/types.js';
-import { selectSingleAllowedMcpTarget } from '@/core/target-selection/index.js';
+import { selectAllowedMcpTargets, selectSingleAllowedMcpTarget } from '@/core/target-selection/index.js';
 
 import type { McpCommandOptions } from '../types.js';
 
-export const selectMcpTargetStep = async (deps: ProgramDeps, options: McpCommandOptions): Promise<McpIdeAdapter> => {
-    return selectSingleAllowedMcpTarget({
+export const selectMcpTargetsStep = async (deps: ProgramDeps, options: McpCommandOptions): Promise<McpIdeAdapter[]> => {
+    const request = {
         automatic: false,
         explicit: options.ide,
         prompts: deps.prompts,
         message: 'Select target IDEs for global MCP sync:',
-    });
+    };
+    return options.ide?.trim() ? selectAllowedMcpTargets(request) : [await selectSingleAllowedMcpTarget(request)];
 };
```

### 6. `[MODIFY]` `src/commands/mcp/actions/step-3-select-mcps.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `3 (Track Dev)`
- **Depends On**: ### 5.
- **Context**: `selectMcpsStep` chỉ kiểm tra MCP đã có ở một IDE.
- **Target Symbols / AST Seams**: `selectMcpsStep`.
- **Invariants**: Không ghi đè MCP đang có nếu người dùng chưa chọn.

> **Action**: Nhận mảng IDE để kiểm tra MCP đã có ở mọi IDE.

**Ponytail checklist**
- [x] Bắt buộc theo nguyên nhân gốc đã chứng minh.
- [x] Đã rà soát mã nguồn và phụ thuộc sẵn có.
- [x] Không tạo logic trùng lặp hay mở rộng suy đoán.
- [x] Diff tối thiểu đảm bảo tính đúng đắn và an toàn.
- **Decision**: `checkExistingMcps` đã nhận mảng ID.
- **Rejected alternative**: Gọi hàm một lần cho mỗi IDE: hỏi người dùng lặp lại.

```diff
--- a/src/commands/mcp/actions/step-3-select-mcps.ts
+++ b/src/commands/mcp/actions/step-3-select-mcps.ts
@@ -9,10 +9,10 @@
     deps: ProgramDeps,
     namesArg: string | undefined,
     manifests: McpManifest[],
-    selectedIde: McpIdeAdapter,
+    selectedIdes: McpIdeAdapter[],
 ): Promise<{ selectedMcpIds: string[]; selectedManifests: McpManifest[]; allExisting: Awaited<ReturnType<typeof checkExistingMcps>> }> => {
     const homeDir = deps.env.HOME || deps.env.USERPROFILE || homedir();
-    const selectedIdeIds = [selectedIde.id];
+    const selectedIdeIds = selectedIdes.map((ide) => ide.id);
     const allExisting = await checkExistingMcps(
         homeDir,
         process.platform,
@@ -38,7 +38,7 @@
 
             selectedMcpIds = await deps.prompts.checkbox({
                 choices: choices.map(({ isExisting, ...choice }) => choice),
-                message: `Select MCP servers to configure for ${selectedIde.name}:`,
+                message: `Select MCP servers to configure for ${selectedIdes.map((ide) => ide.name).join(', ')}:`,
             });
         }
     }
```

### 7. `[MODIFY]` `src/commands/mcp/command.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `4 (Track Dev)`
- **Depends On**: ### 5., ### 6.
- **Context**: `createMcpCommand` bọc một IDE thành mảng một phần tử.
- **Target Symbols / AST Seams**: `createMcpCommand`.
- **Invariants**: Tên cờ `--ide` và báo cáo giữ nguyên.

> **Action**: Truyền toàn bộ IDE đã chọn xuống các bước sau.

**Ponytail checklist**
- [x] Bắt buộc theo nguyên nhân gốc đã chứng minh.
- [x] Đã rà soát mã nguồn và phụ thuộc sẵn có.
- [x] Không tạo logic trùng lặp hay mở rộng suy đoán.
- [x] Diff tối thiểu đảm bảo tính đúng đắn và an toàn.
- **Decision**: `executeAndReportMcpStep` đã nhận mảng ID.
- **Rejected alternative**: Không có phương án nhỏ hơn.

```diff
--- a/src/commands/mcp/command.ts
+++ b/src/commands/mcp/command.ts
@@ -7,7 +7,7 @@
     executeAndReportMcpStep,
     loadMcpManifestsStep,
     selectMcpsStep,
-    selectMcpTargetStep,
+    selectMcpTargetsStep,
 } from './actions/index.js';
 import type { McpCommandOptions } from './types.js';
 
@@ -19,10 +19,10 @@
         .option('--ide <ides>', 'Target IDE ID (antigravity, claude, cursor, codex)')
         .action(async (namesArg: string | undefined, options: McpCommandOptions) => {
             const manifests = await loadMcpManifestsStep(deps);
-            const selectedIde = await selectMcpTargetStep(deps, options);
-            const selectedIdeIds = [selectedIde.id];
+            const selectedIdes = await selectMcpTargetsStep(deps, options);
+            const selectedIdeIds = selectedIdes.map((ide) => ide.id);
 
-            const { selectedMcpIds, selectedManifests, allExisting } = await selectMcpsStep(deps, namesArg, manifests, selectedIde);
+            const { selectedMcpIds, selectedManifests, allExisting } = await selectMcpsStep(deps, namesArg, manifests, selectedIdes);
             if (!selectedMcpIds?.length) {
                 deps.stdout('No MCP servers selected. Exiting.');
 
```

### 8. `[MODIFY]` `src/commands/init/actions/step-3-run-mcp.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `4 (Track Dev)`
- **Depends On**: ### 6.
- **Context**: `runInitMcpStep` chọn nhiều IDE nhưng chỉ kiểm tra MCP đã có ở IDE đầu tiên.
- **Target Symbols / AST Seams**: `runInitMcpStep`.
- **Invariants**: Luồng `init mcp` giữ nguyên thứ tự prompt.

> **Action**: Truyền mọi IDE vào `selectMcpsStep` theo chữ ký mới.

**Ponytail checklist**
- [x] Bắt buộc theo nguyên nhân gốc đã chứng minh.
- [x] Đã rà soát mã nguồn và phụ thuộc sẵn có.
- [x] Không tạo logic trùng lặp hay mở rộng suy đoán.
- [x] Diff tối thiểu đảm bảo tính đúng đắn và an toàn.
- **Decision**: Thay đổi bắt buộc vì `selectMcpsStep` đổi kiểu tham số.
- **Rejected alternative**: Bọc `[primaryTarget]`: qua được typecheck nhưng giữ lại lỗi kiểm tra thiếu.

```diff
--- a/src/commands/init/actions/step-3-run-mcp.ts
+++ b/src/commands/init/actions/step-3-run-mcp.ts
@@ -13,9 +13,8 @@
         automatic: !options?.ide && !deps.prompts?.checkbox,
     });
     const selectedIdeIds = selectedTargetAdapters.map((adapter) => adapter.id);
-    const primaryTarget = selectedTargetAdapters[0];
 
-    const { selectedMcpIds, selectedManifests, allExisting } = await selectMcpsStep(deps, names, manifests, primaryTarget);
+    const { selectedMcpIds, selectedManifests, allExisting } = await selectMcpsStep(deps, names, manifests, selectedTargetAdapters);
     if (!selectedMcpIds?.length) {
         deps.stdout('No MCP servers selected. Exiting.');
 
```
