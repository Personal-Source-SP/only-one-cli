---
status: done
slug: remove-go-tui-engine
created_at: 2026-12-13T14:40:00.000Z
started_at: 2026-12-13
completed_at: 2026-12-13
pr_url: ~
branch: ~
---

# Implementation Plan: Remove Go TUI Engine and Toolchain

> **Nguồn tham chiếu (SSOT):** [concept.md](file:///d:/Sources/PERSONAL/only-one-cli/only-one/tasks/remove-go-tui-engine/concept.md)

## Section 1. Directory Structure Changes

```text
only-one-cli/
├── package.json                                  # [MODIFY] Bỏ "bin" khỏi files và bỏ script "build:go"
├── bin/                                          # [DELETE] Xóa binary only-one-ui và only-one-ui.exe
├── only-one/
│   ├── INDEX.md                                  # [MODIFY] Gỡ dòng rule TUI khỏi Domain Rules Catalog
│   └── rules/
│       └── tui.md                                # [DELETE] Xóa quy tắc Go Bubble Tea TUI đã lỗi thời
├── scripts/
│   ├── build-go.js                               # [DELETE] Xóa script biên dịch Go
│   └── publish.js                                # [MODIFY] Bỏ lệnh npm run build:go và bước copy thư mục bin/
├── src/
│   ├── cli/
│   │   └── index.ts                              # [MODIFY] Gỡ import, help example và đăng ký createTuiCommand
│   ├── commands/
│   │   ├── index.ts                              # [MODIFY] Gỡ export createTuiCommand
│   │   └── tui/
│   │       └── command.ts                        # [DELETE] Xóa toàn bộ thư mục src/commands/tui/
│   ├── core/init/
│   │   ├── init-command.ts                       # [MODIFY] Gỡ import @/tui/bridge.js và nhánh launchGoInit
│   │   └── interactive-orchestrator.ts           # [MODIFY] Gỡ hàm promptInitSelectionsViaTui
│   └── tui/
│       └── bridge.ts                             # [DELETE] Xóa toàn bộ thư mục src/tui/ (23 file Go + bridge.ts)
└── test/
    ├── commands/
    │   ├── no-tui-surface.test.ts                # [NEW] Test hồi quy xác minh đã gỡ sạch lệnh tui, build:go, và bin/
    │   └── tui.test.ts                           # [DELETE] Xóa test lệnh tui
    └── tui/
        ├── goBridge.test.ts                      # [DELETE] Xóa test Go bridge
        └── wizard.test.ts                        # [DELETE] Xóa test Go wizard
```

---

## Section 1.5. Story Board

### Story 1: Pure Node.js/TypeScript CLI Without Go TUI
```mermaid
flowchart LR
    CLI["createProgram()"] -->|"No tui command"| Surface["Clean CLI (setup, doctor, extensions-vs, setting-vs, git)"]
    Init["executeInitCommand()"] -->|"No launchGoInit"| NodePrompt["promptInitSelections()"]
    Pub["scripts/publish.js"] -->|"No build:go"| Pack["Lightweight npm tarball (dist + assets)"]
```
```gherkin
Feature: Remove Go TUI Engine and Toolchain

  Scenario: CLI and packaging contain no Go TUI command or binary toolchain
    Given the repository after Go TUI removal
    When inspecting createProgram().commands and package.json
    Then "tui" is absent from registered commands, "build:go" is absent from scripts, and "bin" is absent from files

  Scenario: Interactive init runs Node prompt flow without Go binary bridge
    Given executeInitCommand is invoked without Go TUI bridge
    When running init in Node.js
    Then execution proceeds directly to promptInitSelections without importing @/tui/bridge.js
```

## Section 2. File Changes

### Kiến trúc Gỡ bỏ Phụ thuộc (C4 Component)

```mermaid
flowchart TD
    subgraph "Removed Go TUI Layer"
        G1["src/tui/ (23 Go files + bridge.ts)"]
        G2["src/commands/tui/"]
        G3["bin/only-one-ui* + scripts/build-go.js"]
    end

    subgraph "Decoupled Node.js Core"
        N1["src/core/init/init-command.ts"]
        N2["src/core/init/interactive-orchestrator.ts"]
        N3["src/cli/index.ts & src/commands/index.ts"]
        N4["package.json & scripts/publish.js"]
    end

    N1 -.->|"Remove import"| G1
    N2 -.->|"Remove dynamic import"| G1
    N3 -.->|"Remove command"| G2
    N4 -.->|"Remove build:go & bin"| G3
```

---

### 1. [NEW] test/commands/no-tui-surface.test.ts
- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `1`
- **Depends On**: `none`
- **Context**: Viết test hồi quy Test-First xác nhận lệnh `tui` đã bị gỡ khỏi `createProgram()`, `package.json` không còn `build:go` hay `bin`, và thư mục `src/tui` không còn tồn tại.
- **Target Symbols / AST Seams**: `createProgram`
- **Invariants**: Độc lập với việc `unify-agent-setup-and-doctor-audit` đã apply hay chưa (chỉ assert sự vắng mặt của `tui`, `build:go`, `bin`).

- [x] Viết test xác minh `program.commands` không chứa `tui`.
- [x] Viết test xác minh `package.json` không chứa `scripts["build:go"]` và `files` không chứa `"bin"`.

```diff
--- /dev/null
+++ b/test/commands/no-tui-surface.test.ts
@@ -0,0 +1,24 @@
+import { existsSync, readFileSync } from 'node:fs';
+import { resolve } from 'node:path';
+
+import { createProgram } from '@src/index.js';
+import { describe, expect, it } from 'vitest';
+
+describe('Go TUI removal regression guard', () => {
+    it('does not register the removed tui command in createProgram', () => {
+        const program = createProgram({ cwd: process.cwd(), stdout: () => {} });
+        const commandNames = program.commands.map((c) => c.name());
+        expect(commandNames).not.toContain('tui');
+    });
+
+    it('removes build:go script, bin package entry, and src/tui directory', () => {
+        const pkg = JSON.parse(readFileSync(resolve(process.cwd(), 'package.json'), 'utf-8')) as {
+            files?: string[];
+            scripts?: Record<string, string>;
+        };
+
+        expect(pkg.scripts?.['build:go']).toBeUndefined();
+        expect(pkg.files ?? []).not.toContain('bin');
+        expect(existsSync(resolve(process.cwd(), 'src/tui'))).toBe(false);
+    });
+});
```

---

### 2. [DELETE] test/commands/tui.test.ts
- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `1`
- **Depends On**: `none`
- **Context**: Xóa test của lệnh `only-one tui` đã bị loại bỏ.
- **Target Symbols / AST Seams**: `createProgram`
- **Invariants**: Không còn test gọi lệnh `tui`.

- [x] Xóa file `test/commands/tui.test.ts`.

```diff
--- a/test/commands/tui.test.ts
+++ /dev/null
@@ -1,30 +0,0 @@
-// Entire obsolete TUI command test file removed
```

---

### 3. [DELETE] test/tui/goBridge.test.ts
- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `1`
- **Depends On**: `none`
- **Context**: Xóa test Go binary bridge `resolveGoBinaryPath`.
- **Target Symbols / AST Seams**: `resolveGoBinaryPath`
- **Invariants**: Không còn file test import `src/tui/bridge.js`.

- [x] Xóa file `test/tui/goBridge.test.ts`.

```diff
--- a/test/tui/goBridge.test.ts
+++ /dev/null
@@ -1,25 +0,0 @@
-// Entire obsolete Go bridge test file removed
```

---

### 4. [DELETE] test/tui/wizard.test.ts
- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `1`
- **Depends On**: `none`
- **Context**: Xóa test Go wizard còn lại trong thư mục `test/tui/`.
- **Target Symbols / AST Seams**: `resolveGoBinaryPath`
- **Invariants**: Xóa sạch thư mục `test/tui/`.

- [x] Xóa file `test/tui/wizard.test.ts` (và thư mục rỗng `test/tui/`).

```diff
--- a/test/tui/wizard.test.ts
+++ /dev/null
@@ -1,25 +0,0 @@
-// Entire obsolete Go wizard test file removed
```

---

### 5. [MODIFY] src/core/init/init-command.ts
- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2`
- **Depends On**: `1`
- **Context**: Gỡ import `@/tui/bridge.js` và nhánh `launchGoInit` để `executeInitCommand` đi thẳng vào `promptInitSelections` bằng Node.js.
- **Target Symbols / AST Seams**: `executeInitCommand`
- **Invariants**: Giữ nguyên toàn bộ luồng `promptInitSelections`, `buildInitPlan`, và `executeInitPlan`.

- [x] Xóa dòng import `launchGoInit, resolveGoBinaryPath` từ `@/tui/bridge.js`.
- [x] Xóa khối `if (isInteractive && resolveGoBinaryPath()) { ... }`.

```diff
--- a/src/core/init/init-command.ts
+++ b/src/core/init/init-command.ts
@@ -28,7 +28,6 @@
 import { buildPrGitCommandContent } from '@/core/templates/agent-workflows.js';
 import { parseJsoncObject } from '@/core/vs/json.js';
 import { searchableMultiSelect } from '@/prompts/searchable-multi-select.js';
-import { launchGoInit, resolveGoBinaryPath } from '@/tui/bridge.js';
 
 import { promptInitSelections } from './interactive-orchestrator.js';
 import { buildInitPlan } from './plan-builder.js';
@@ -350,28 +349,6 @@
 
         const options = request.options;
 
-        // Prompt selections via TUI Wizard when running in interactive terminal
-        const isInteractive = !isJson && Boolean(process.stdout.isTTY);
-
-        if (isInteractive && resolveGoBinaryPath()) {
-            await launchGoInit(projectDir);
-
-            return {
-                projectDir,
-                installedPackages: [],
-                installedConfigs: [],
-                installedSkills: [],
-                installedRules: {},
-                installedCombos: [],
-                installedMcps: [],
-                installedShell: [],
-                installedVs: [],
-                writtenIgnoreFiles: [],
-                generatedCommands: [],
-                status: 'success',
-            } as any;
-        }
-
         const selections = await promptInitSelections(deps, {
             explicitTools: options.tools || options.tool || options.ide || options.target,
             explicitCombo: options.combo,
```

---

### 6. [MODIFY] src/core/init/interactive-orchestrator.ts
- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2`
- **Depends On**: `1`
- **Context**: Xóa hàm `promptInitSelectionsViaTui` đang dynamic-import `@/tui/bridge.js`.
- **Target Symbols / AST Seams**: `promptInitSelectionsViaTui`, `promptInitSelections`
- **Invariants**: Giữ nguyên `InitSelectionInputs` và `promptInitSelections`.

- [x] Xóa hàm `promptInitSelectionsViaTui`.

```diff
--- a/src/core/init/interactive-orchestrator.ts
+++ b/src/core/init/interactive-orchestrator.ts
@@ -21,18 +21,6 @@
     overwrite?: boolean;
 }
 
-export async function promptInitSelectionsViaTui(projectDir: string, explicitTools?: string): Promise<InitSelectionInputs | null> {
-    const { launchGoInit, resolveGoBinaryPath } = await import('@/tui/bridge.js');
-
-    if (resolveGoBinaryPath()) {
-        await launchGoInit(projectDir);
-
-        return null;
-    }
-
-    return null;
-}
-
 export async function promptInitSelections(
     deps: ProgramDeps,
     options: {
```

---

### 7. [MODIFY] src/commands/index.ts
- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2`
- **Depends On**: `2`
- **Context**: Gỡ export `createTuiCommand` khỏi barrel file `src/commands/index.ts`.
- **Target Symbols / AST Seams**: `createTuiCommand`
- **Invariants**: Giữ nguyên toàn bộ export của các lệnh còn lại.

- [x] Xóa dòng `export { createTuiCommand } from './tui/index.js';`.

```diff
--- a/src/commands/index.ts
+++ b/src/commands/index.ts
@@ -19,7 +19,6 @@
 export { createStructureGenerateCommand } from './structure-generate/index.js';
 export type * from './structure-generate/types.js';
-export { createTuiCommand } from './tui/index.js';
 export { createUpdateCommand } from './update/index.js';
 export type * from './update/types.js';
```

---

### 8. [MODIFY] src/cli/index.ts
- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2`
- **Depends On**: `7`
- **Context**: Gỡ import, dòng help example, và lời gọi `program.addCommand(createTuiCommand(deps))` khỏi `src/cli/index.ts`.
- **Target Symbols / AST Seams**: `createProgram`
- **Invariants**: Không làm ảnh hưởng các lệnh còn lại trong `createProgram`.

- [x] Xóa import `createTuiCommand`, ví dụ `only-one tui` trong `addHelpText`, và `program.addCommand(createTuiCommand(deps))`.

```diff
--- a/src/cli/index.ts
+++ b/src/cli/index.ts
@@ -13,7 +13,6 @@
     createSettingVsCommand,
     createSkillCommand,
     createStructureGenerateCommand,
-    createTuiCommand,
     createUpdateCommand,
     createWorkflowCommand,
 } from '@/commands/index.js';
@@ -75,8 +74,7 @@
                 `  ${COLORS.cli.command('$ only-one extensions-vs')}                     # Sync and merge supported editor extensions\n` +
                 `  ${COLORS.cli.command('$ only-one doctor')}                            # Verify git and Node.js environment readiness\n` +
                 `  ${COLORS.cli.command('$ only-one update')}                            # Refresh installed agent skills/templates\n` +
-                `  ${COLORS.cli.command('$ only-one tui')}                               # Launch interactive Terminal UI dashboard\n\n` +
+                `\n` +
                 `${COLORS.cli.header('Notes:')}\n` +
                 `  - Run ${COLORS.cli.command('only-one <command> --help')} for detailed option descriptions on each command.`,
         );
@@ -95,7 +93,6 @@
 
     program.addCommand(createUpdateCommand(deps));
 
-    program.addCommand(createTuiCommand(deps));
     program.addCommand(createDoctorCommand(deps));
     program.addCommand(createSettingVsCommand(deps));
```

---

### 9. [DELETE] src/commands/tui/command.ts
- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2`
- **Depends On**: `7, 8`
- **Context**: Xóa toàn bộ thư mục `src/commands/tui/` (`command.ts`, `index.ts`).
- **Target Symbols / AST Seams**: `createTuiCommand`
- **Invariants**: Không còn file nào trong `src/commands/tui/`.

- [x] Xóa thư mục `src/commands/tui/`.

```diff
--- a/src/commands/tui/command.ts
+++ /dev/null
@@ -1,32 +0,0 @@
-// Entire src/commands/tui/ directory removed
```

---

### 10. [DELETE] src/tui/bridge.ts
- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2`
- **Depends On**: `3, 4, 5, 6, 9`
- **Context**: Xóa toàn bộ thư mục `src/tui/` (23 file Go + `bridge.ts`) và thư mục binary `bin/` (`only-one-ui`, `only-one-ui.exe`).
- **Target Symbols / AST Seams**: `launchGoTui`, `launchGoInit`, `resolveGoBinaryPath`
- **Invariants**: Không còn mã nguồn Go hay binary `only-one-ui*` trong workspace.

- [x] Xóa toàn bộ thư mục `src/tui/`.
- [x] Xóa toàn bộ thư mục `bin/`.

```diff
--- a/src/tui/bridge.ts
+++ /dev/null
@@ -1,82 +0,0 @@
-// Entire src/tui/ directory (23 Go files + bridge.ts) and bin/ binaries removed
```

---

### 11. [DELETE] scripts/build-go.js
- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2`
- **Depends On**: `10`
- **Context**: Xóa script biên dịch Go `scripts/build-go.js`.
- **Target Symbols / AST Seams**: `build-go.js`
- **Invariants**: Không còn script nào gọi `go build`.

- [x] Xóa file `scripts/build-go.js`.

```diff
--- a/scripts/build-go.js
+++ /dev/null
@@ -1,35 +0,0 @@
-// Obsolete Go build script removed
```

---

### 12. [MODIFY] package.json
- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: `3`
- **Depends On**: `10, 11`
- **Context**: Gỡ `"bin"` khỏi mảng `files` và gỡ script `"build:go"` khỏi `package.json`.
- **Target Symbols / AST Seams**: `files`, `scripts.build:go`
- **Invariants**: Giữ nguyên `bin.only-one` (entrypoint Node CLI `./dist/src/index.js`) và mọi script khác.

- [x] Xóa `"bin"` khỏi `files`.
- [x] Xóa `"build:go"` khỏi `scripts`.

```diff
--- a/package.json
+++ b/package.json
@@ -11,12 +11,10 @@
     },
     "files": [
         "dist",
-        "assets",
-        "bin"
+        "assets"
     ],
     "scripts": {
         "build": "npm run format:check && npm run lint && node -e \"require('node:fs').rmSync('dist', { recursive: true, force: true })\" && tsc -p tsconfig.json && node scripts/postbuild-paths.cjs && node -e \"if (process.platform !== 'win32') require('node:fs').chmodSync('dist/src/index.js', 0o755)\"",
-        "build:go": "node scripts/build-go.js",
         "dev": "tsx src/index.ts",
         "prepare": "npm run build",
```

---

### 13. [MODIFY] scripts/publish.js
- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `3`
- **Depends On**: `11, 12`
- **Context**: Gỡ bước `npm run build:go` và khối copy `bin/` khỏi quy trình phát hành `scripts/publish.js`.
- **Target Symbols / AST Seams**: `publish.js` build & packaging steps
- **Invariants**: `publish.js` chỉ build TypeScript (`npm run build`) và đóng gói `dist/` + `assets/`.

- [x] Xóa dòng `execSync('npm run build:go', ...)` và cập nhật thông báo log build.
- [x] Xóa khối `const binDir = path.join(ROOT, 'bin'); ...`.

```diff
--- a/scripts/publish.js
+++ b/scripts/publish.js
@@ -102,9 +102,8 @@
 }
 
 // Build
-info('Building TypeScript and Go TUI Engine...');
+info('Building TypeScript...');
 try {
-  execSync('npm run build:go', { stdio: 'inherit', cwd: ROOT });
   execSync('npm run build', { stdio: 'inherit', cwd: ROOT });
   ok('Build complete');
 } catch {
@@ -144,11 +143,6 @@
   copyRecursive(assetsDir, path.join(packRoot, 'assets'));
 }
 
-const binDir = path.join(ROOT, 'bin');
-if (fs.existsSync(binDir)) {
-  copyRecursive(binDir, path.join(packRoot, 'bin'));
-}
-
 // Update package.json in packRoot
 const packPkgPath = path.join(packRoot, 'package.json');
```

---

### 14. [DELETE] only-one/rules/tui.md
- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: `3`
- **Depends On**: `10`
- **Context**: Xóa file quy tắc Go Bubble Tea TUI không còn áp dụng cho repo.
- **Target Symbols / AST Seams**: `only-one/rules/tui.md`
- **Invariants**: Không để lại rule mồ côi tham chiếu `src/tui/**`.

- [x] Xóa file `only-one/rules/tui.md`.

```diff
--- a/only-one/rules/tui.md
+++ /dev/null
@@ -1,70 +0,0 @@
-// Obsolete Go TUI domain rules removed
```

---

### 15. [MODIFY] only-one/INDEX.md
- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: `3`
- **Depends On**: `14`
- **Context**: Gỡ mục `TUI & React` trỏ tới `rules/tui.md` khỏi `only-one/INDEX.md` để tránh broken link.
- **Target Symbols / AST Seams**: `Domain Rules Catalog`
- **Invariants**: Không còn tham chiếu tới `rules/tui.md` trong `only-one/INDEX.md`.

- [x] Xóa dòng `TUI & React` khỏi bảng `Domain Rules Catalog`.

```diff
--- a/only-one/INDEX.md
+++ b/only-one/INDEX.md
@@ -6,6 +6,5 @@
 | **Core & Memory** | `*`, `/only-one-clean`, `/only-one-apply` | [rules/core.md](file:///d:/Sources/PERSONAL/only-one-cli/only-one/rules/core.md) | Single task archive invariant, clean slugs, SSOT lockfile, dynamic multi-IDE target resolution, 3-domain asset hierarchy without shims, tooling isolation outside assets, architectural boundary enforcement, canonical skill manifest name/directory parity, tiered progressive disclosure for agent rules, first-class subagent asset versioning & lockfile tracking |
 | **SDLC Workflows** | `assets/agents/skills/only-one-*/**`, `only-one/tasks/*` | [rules/workflow.md](file:///d:/Sources/PERSONAL/only-one-cli/only-one/rules/workflow.md) | Strict lifecycle isolation, ASD-STE100, unified 4-section plan/debug format, centralized improvement staging, dual-engine worktree isolation, collapsible hybrid completion reports, builder/tester separation & red loop gate, SSOT plan invariant, codebase scout AST shield, zero-dump runtime verification, adversarial doubt cycle gate, two-tier BDD testing, deterministic runtime evidence persistence, conventional commit release bumping & changelog invariant |
 | **CLI & Runtime** | `src/commands/*`, `src/core/runtime/*`, `scripts/*` | [rules/cli.md](file:///d:/Sources/PERSONAL/only-one-cli/only-one/rules/cli.md) | Windows shell: true for .cmd/.bat, safe error propagation, skills.sh registry, graceful SIGINT settlement, standalone node_modules preservation, postbuild domain subpath mapping, pre-build lint gate integration, global subagent distribution routing, empty prompt choices guard, smart outdated pre-selection & force sync bypass, ephemeral isolated auth & sanitizer for scoped package publishing |
-| **TUI & React** | `src/tui/*`, `src/commands/tui/*` | [rules/tui.md](file:///d:/Sources/PERSONAL/only-one-cli/only-one/rules/tui.md) | Native Go Bubble Tea binary bridge execution, decoupled Herdr routing, 4-column Kanban invariant, target pane check before split, dispatch clean via Herdr, native OS sysmetrics, async cached CLI quota, strip ANSI codes, multi-line concurrent agent progress |
 | **Stack & Types** | `src/types/*`, `src/**/*.service.ts`, `src/**/*.tsx` | [rules/stack.md](file:///d:/Sources/PERSONAL/only-one-cli/only-one/rules/stack.md) | Domain type contract in types/, no inline anonymous types, component props type declaration |
```

---

## Section 3. Test Cases & Verification Matrix

### 3.1. Automated Unit & Integration Matrix (BDD)

| Test ID | Scenario | Given | When | Then | Target Test Command |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-01` | No TUI Command Registered | `createProgram()` khởi tạo | Kiểm tra danh sách `program.commands` | Không chứa `tui` | `npx vitest run test/commands/no-tui-surface.test.ts` |
| `TC-02` | Package & Source Clean | Đọc `package.json` và kiểm tra filesystem | Kiểm tra `scripts['build:go']`, `files`, và `src/tui` | Không còn `build:go`, `bin`, và `src/tui` | `npx vitest run test/commands/no-tui-surface.test.ts` |
| `TC-03` | Init Command Fallback | `executeInitCommand` chạy không có Go bridge | Chạy toàn bộ init command test suite | Tất cả test `init` pass 100% | `npx vitest run test/commands/init/init.test.ts` |

### 3.2. Runtime Sanity & Trial Execution Steps

#### Trial 1: [CLI] Verify Help Output Excludes TUI
- **Command**: `npx tsx src/index.ts --help`
- **Expected Exit Code**: `0`
- **Expected Output Pattern**: Output không chứa dòng `tui` hay `Terminal UI`.
- **Timeout**: `15s`

#### Trial 2: [CLI] Full Test Suite & TypeScript-Only Build Gate
- **Command**: `npm test && npm run build`
- **Expected Exit Code**: `0`
- **Expected Output Pattern**: Toàn bộ Vitest test pass, `prettier --check`, `eslint`, và `tsc` pass 0 errors mà không cần Go toolchain.
- **Timeout**: `120s`

---

## Section 4. Execution Checklist & Progress

### Wave 1 — QA (Regression Guard & Obsolete Test Removal)
- [x] **Task 1**: `[NEW] test/commands/no-tui-surface.test.ts`
- [x] **Task 2**: `[DELETE] test/commands/tui.test.ts`
- [x] **Task 3**: `[DELETE] test/tui/goBridge.test.ts`
- [x] **Task 4**: `[DELETE] test/tui/wizard.test.ts`

### Wave 2 — Dev (Decouple Init/CLI & Delete Go TUI Assets)
- [x] **Task 5**: `[MODIFY] src/core/init/init-command.ts`
- [x] **Task 6**: `[MODIFY] src/core/init/interactive-orchestrator.ts`
- [x] **Task 7**: `[MODIFY] src/commands/index.ts`
- [x] **Task 8**: `[MODIFY] src/cli/index.ts`
- [x] **Task 9**: `[DELETE] src/commands/tui/command.ts`
- [x] **Task 10**: `[DELETE] src/tui/bridge.ts`
- [x] **Task 11**: `[DELETE] scripts/build-go.js`

### Wave 3 — Packaging, Publish & Governance Docs
- [x] **Task 12**: `[MODIFY] package.json`
- [x] **Task 13**: `[MODIFY] scripts/publish.js`
- [x] **Task 14**: `[DELETE] only-one/rules/tui.md`
- [x] **Task 15**: `[MODIFY] only-one/INDEX.md`
