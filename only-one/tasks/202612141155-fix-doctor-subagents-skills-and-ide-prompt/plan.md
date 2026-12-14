---
status: done
slug: fix-doctor-subagents-skills-and-ide-prompt
created_at: 2026-12-14T05:06:00.000Z
started_at: ~
completed_at: 2026-12-14
pr_url: ~
branch: ~
apply_mode: current-branch
---

# Plan: Sửa lỗi doctor subagents/skills, dọn 5 skill thừa, thêm bước chọn IDE và đồng bộ Antigravity VS_LIBRARY

> **Chế độ Apply (`apply_mode`)**: `current-branch` *(Mặc định)*
> - [x] `current-branch` — Apply trực tiếp trên nhánh hiện tại (dùng Baseline Snapshot)
> - [ ] `worktree-auto-merge` — Worktree riêng + tự động merge và dọn khi 100% test PASS
> - [ ] `worktree-no-merge` — Worktree riêng + giữ nguyên nhánh để review / mở PR
> - [ ] `new-branch` — Tạo nhánh `task/<slug>` ngay tại chỗ (không nhân đôi worktree)

## Section 1. Directory Structure Changes

```text
test/commands/doctor/
└── [MODIFY] doctor-security-health.test.ts               # Kiểm thử subagents path ~/.gemini/config/agents, multi-IDE filter & xóa 5 skill thừa

src/core/doctor/
└── [MODIFY] security-audit.ts                            # Sửa runSubagentsHealthChecks đọc đúng thư mục agents từ AI_TOOLS

src/commands/doctor/
├── [MODIFY] command.ts                                   # Hỗ trợ --editor dạng danh sách (mặc định antigravity,claude)
└── actions/
    └── [MODIFY] step-1-run-checks.ts                     # Lọc IDE Settings, Extensions, MCP, Skills, Rules theo danh sách IDE đã chọn

assets/agents/skills/
├── [MODIFY] index.ts                                     # Xóa 5 skill thừa khỏi SKILLS manifest
├── [DELETE] codebase-scout/SKILL.md                      # Xóa bản skill trùng first-class subagent
├── [DELETE] terminal-runner/SKILL.md                     # Xóa bản skill trùng first-class subagent
├── [DELETE] browser-tester/SKILL.md                      # Xóa bản skill trùng first-class subagent
├── [DELETE] api-tester/SKILL.md                          # Xóa bản skill trùng first-class subagent
├── only-one-doctor/
│   └── [MODIFY] SKILL.md                                 # Thêm Step 0 hỏi chọn IDE (mặc định antigravity,claude)
└── only-one-plan/
    └── [MODIFY] SKILL.md                                 # Xóa dòng tham chiếu frontend-ui-engineering cũ

assets/devenv/editor/
└── [MODIFY] index.ts                                     # Bỏ 2 extension Cursor, đồng bộ settings & 35 extensions Antigravity, bump v0.0.4
```

### Patterns to Mirror (Chuẩn tham chiếu từ Codebase)
| Hạng mục | Nguồn mẫu (`path:line`) | Quy ước cần bám theo |
| :--- | :--- | :--- |
| Global IDE Dir Resolution | `src/core/agent/tools.ts:46-58` | Antigravity dùng `globalSkillsDir: '.gemini/config'` (→ `.gemini/config/agents`), Claude dùng `.claude` (→ `.claude/agents`). |
| Semver Bump on Asset Change | `only-one/rules/core.md:24` | Mọi thay đổi trên `assets/devenv/editor/index.ts` bắt buộc tăng semver (`0.0.3` → `0.0.4`). |
| Doctor Non-Interactive JSON | `test/commands/doctor/doctor-security-health.test.ts:68` | Chạy `doctor --security --json` không gọi `prompts.select` và xuất JSON có `summary` + `checks`. |
| Skill STE-100 & Vietnamese Rule | `test/skills/lint-skill-contracts.test.ts:24` | Mọi thay đổi `SKILL.md` phải vượt qua `validateAllSkills` và giữ quy tắc Tiếng Việt. |

## Section 2. Story Board (User Journey & Feature Scenarios)

### Story 1: Sửa Sub-agents Health đọc đúng thư mục `agents` chuẩn [MODIFY]
- **User Story**: Là người dùng đã chạy `only-one setup`, tôi muốn `only-one doctor` nhận diện đủ 6/6 subagent đã cài trong `~/.gemini/config/agents/` thay vì báo thiếu giả.
- **Before**: `runSubagentsHealthChecks` chỉ kiểm tra `~/.gemini/config/subagents` (đường dẫn cũ) nên luôn báo thiếu 6 subagent.
- **After**: `runSubagentsHealthChecks` kiểm tra đúng `~/.gemini/config/agents`, `~/.claude/agents`, `~/.cursor/agents`, `.agents/agents` và giữ tương thích ngược `.agents/subagents`.
- **Key Scenarios**:
  - *Scenario 1 (Happy Path)*: Khi 6 file `.md` nằm trong `<home>/.gemini/config/agents/`, `runSubagentsHealthChecks` trả về `ok: true` (`All 6 subagents available`).
    - *Serving Files*:
      - `[TEST]` `test/commands/doctor/doctor-security-health.test.ts`
      - `[MODIFY]` `src/core/doctor/security-audit.ts`

```mermaid
flowchart LR
    A["runSubagentsHealthChecks(cwd, home)"] --> B["Quét ~/.gemini/config/agents, ~/.claude/agents, .agents/agents"]
    B -->|"Đủ 6/6 file .md"| C["Sub-agents Health: PASS"]
    B -->|"Thiếu file"| D["Liệt kê đúng subagent thiếu"]
```

### Story 2: Lọc IDE mục tiêu (mặc định `antigravity,claude`) & Step 0 trong `/only-one-doctor` [MODIFY]
- **User Story**: Là người dùng chỉ sử dụng Antigravity và Claude (không dùng Cursor), tôi muốn `/only-one-doctor` hỏi chọn IDE với mặc định `antigravity,claude` và bỏ qua hoàn toàn Cursor.
- **Before**: `/only-one-doctor` chạy `--security --json` không truyền `--editor`, CLI fallback sang `all` và báo thiếu Cursor.
- **After**: CLI hỗ trợ `--editor antigravity,claude` (mặc định khi chạy `--json`/non-interactive), bỏ qua IDE không chọn; `/only-one-doctor` hỏi xác nhận IDE ở Step 0 bằng Tiếng Việt trước khi kiểm toán.
- **Key Scenarios**:
  - *Scenario 1 (Happy Path)*: Chạy `doctor --editor antigravity,claude --json` chỉ kiểm tra Antigravity và Claude, không sinh mục kiểm tra `Cursor settings.json`.
    - *Serving Files*:
      - `[TEST]` `test/commands/doctor/doctor-security-health.test.ts`
      - `[MODIFY]` `src/commands/doctor/command.ts`
      - `[MODIFY]` `src/commands/doctor/actions/step-1-run-checks.ts`
      - `[MODIFY]` `assets/agents/skills/only-one-doctor/SKILL.md`

```mermaid
flowchart LR
    A["Người dùng gọi /only-one-doctor"] --> B["Step 0: Hỏi IDE (mặc định antigravity,claude)"]
    B --> C["Chạy doctor --editor antigravity,claude --security --json"]
    C --> D["Bỏ qua Cursor và xuất báo cáo Tiếng Việt"]
```

### Story 3: Dọn 5 skill thừa & Đồng bộ Antigravity vào `VS_LIBRARY` [MODIFY]
- **User Story**: Là người bảo trì kho `only-one-cli`, tôi muốn dọn 5 skill thừa khỏi `SKILLS` manifest và cập nhật `assets/devenv/editor/index.ts` khớp cấu hình Antigravity thực tế (bỏ 2 extension `anysphere.*` của Cursor).
- **Before**: 4 skill trùng subagent + `frontend-ui-engineering` vẫn nằm trong `SKILLS` gây báo thiếu giả; `VS_LIBRARY` còn 2 extension `anysphere.*` và settings cũ.
- **After**: `SKILLS` sạch 100% không còn 5 skill thừa; 4 `SKILL.md` trùng bị xóa; `VS_LIBRARY` (v0.0.4) sạch 35 extensions & settings đồng bộ từ Antigravity.
- **Key Scenarios**:
  - *Scenario 1 (Happy Path)*: `SKILLS` không chứa 5 tên skill đã xóa; `VS_LIBRARY.extensions` không chứa `anysphere.*`; `validateAllSkills` và `version-gate` đạt PASS 100%.
    - *Serving Files*:
      - `[TEST]` `test/commands/doctor/doctor-security-health.test.ts`
      - `[MODIFY]` `assets/agents/skills/index.ts`
      - `[MODIFY]` `assets/devenv/editor/index.ts`

```mermaid
flowchart LR
    A["Xóa 5 skill thừa + 4 SKILL.md trùng"] --> B["SKILLS khớp 100% với 3 combos"]
    C["Đồng bộ Antigravity settings + 35 extensions"] --> D["VS_LIBRARY v0.0.4 (0 extension Cursor)"]
```

## Section 3. Test Cases & Verification Matrix

- **Verification Evidence**: [evidence.md](file:///D:/Sources/PERSONAL/only-one-cli/only-one/tasks/202612141155-fix-doctor-subagents-skills-and-ide-prompt/evidence.md)

### 3.1. Test Case Specification Matrix
| Test ID | Concept Ref | Story / Module | Tên Test Case (`it / test`) | Điều kiện / Dữ liệu đầu vào | Kết quả kỳ vọng (Assertions) | Loại test | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :---: |
| `TC-01` | `AC-1` | Story 1 (`security-audit`) | `it('detects all 6 canonical subagents in ~/.gemini/config/agents')` | Tạo đủ 6 file `.md` trong `<tempHome>/.gemini/config/agents/` | `runSubagentsHealthChecks(tempDir, tempHome)` trả về `ok === true` | Unit | `[x]` |
| `TC-02` | `AC-4` | Story 2 (`doctor`) | `it('filters IDE checks by comma-separated --editor and defaults to antigravity,claude on --json')` | Chạy `doctor --security --json` không truyền `--editor` và với `--editor antigravity,claude` | Kết quả JSON không chứa `Cursor settings.json` | Integration | `[x]` |
| `TC-03` | `AC-2` | Story 3 (`skills` & `vs`) | `it('excludes removed 5 redundant skills from SKILLS and Cursor anysphere extensions from VS_LIBRARY')` | Kiểm tra `SKILLS` và `VS_LIBRARY` | Không chứa 5 skill đã xóa và không chứa `anysphere.*` | Contract | `[x]` |

### 3.2. Runtime Sanity & Trial Execution Steps

#### Trial 1: [CLI] Chạy `only-one doctor --editor antigravity,claude --security --json` kiểm chứng thực tế trên máy
- **Lệnh chạy thử**: `npx tsx src/index.ts doctor --editor antigravity,claude --security --json`
- **Kết quả kỳ vọng**: Exit code `0`, JSON cho thấy `Sub-agents Health` PASS (`6/6`), không có mục kiểm tra `Cursor`, và không còn 5 skill thừa báo `Missing`.

#### Trial 2: [CLI] Kiểm tra toàn bộ contract skills & version gate
- **Lệnh chạy thử**: `npx vitest run test/skills/lint-skill-contracts.test.ts test/core/assets/version-gate.test.ts test/core/skill-registry.test.ts`
- **Kết quả kỳ vọng**: Exit code `0`, toàn bộ test PASS.

### Automated Test Execution Commands
- `npx vitest run test/commands/doctor/doctor-security-health.test.ts test/commands/doctor/doctor.test.ts test/skills/codebaseScoutContract.test.ts test/skills/runtimeVerificationContracts.test.ts test/skills/lint-skill-contracts.test.ts test/core/assets/version-gate.test.ts test/core/skill-registry.test.ts`
- `npm run lint && npm run build`

## Section 4. File Changes

### Architectural Interaction Diagram

```mermaid
flowchart TD
    DoctorSkill["only-one-doctor/SKILL.md (Step 0 IDE Picker)"] -->|"--editor antigravity,claude"| DoctorCmd["src/commands/doctor/command.ts"]
    DoctorCmd --> Step1["src/commands/doctor/actions/step-1-run-checks.ts"]
    Step1 --> SecAudit["src/core/doctor/security-audit.ts"]
    SecAudit -->|"AI_TOOLS agents dirs"| GlobalAgents["~/.gemini/config/agents + ~/.claude/agents"]
    Step1 --> SkillsManifest["assets/agents/skills/index.ts (đã dọn 5 skill thừa)"]
    Step1 --> VsLib["assets/devenv/editor/index.ts (v0.0.4 Antigravity)"]
```

### 1. `[MODIFY]` `test/commands/doctor/doctor-security-health.test.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `1 (Track QA)`
- **Depends On**: None.
- **Context**: Bộ test `doctor-security-health.test.ts` chưa kiểm thử đường dẫn `~/.gemini/config/agents`, lọc `--editor antigravity,claude`, và loại bỏ 5 skill thừa + `anysphere.*`.
- **Target Symbols / AST Seams**: `describe('doctor agent health and security audit')`.
- **Invariants**: Không đụng thư mục thật trên máy; dọn sạch `tempDir` sau mỗi test.

> **Action**: Thêm 3 test case kiểm chứng subagent dir chuẩn, lọc IDE mặc định `antigravity,claude` và dọn sạch `SKILLS`/`VS_LIBRARY`.

**Test checklist**
- [ ] Tái sử dụng `tempDir` và `createProgram` sẵn có.
- [ ] Truyền `tempHome` giả lập cho `runSubagentsHealthChecks` để không phụ thuộc máy chạy.
- [ ] Khóa chống hồi quy cho 5 skill đã xóa và 2 extension Cursor `anysphere.*`.
- [ ] Dùng Vitest toolchain hiện có.
- **Decision**: Mở rộng trực tiếp suite `doctor-security-health.test.ts`.
- **Rejected alternative**: Tạo file test mới rời rạc làm trùng lặp setup `createProgram`.

```diff
@@ -3,10 +3,19 @@
 import { join } from 'node:path';
 
+import { SUBAGENTS } from '@assets/agents/subagents/index.js';
+import { SKILLS } from '@assets/skills/index.js';
+import { VS_LIBRARY } from '@assets/vs/index.js';
 import { createProgram } from '@src/index.js';
 import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
 
-import { runArchiveLintChecks, runHooksHealthChecks, runSecurityAuditChecks, runSkillsHealthChecks } from '@/core/doctor/security-audit.js';
+import {
+    runArchiveLintChecks,
+    runHooksHealthChecks,
+    runSecurityAuditChecks,
+    runSkillsHealthChecks,
+    runSubagentsHealthChecks,
+} from '@/core/doctor/security-audit.js';
 
 describe('doctor agent health and security audit', () => {
     let tempDir: string;
@@ -85,5 +94,34 @@
         expect(parsed.summary.total).toBeGreaterThan(0);
         expect(Array.isArray(parsed.checks)).toBe(true);
         expect(parsed.checks.some((c) => c.category === 'Security Audit')).toBe(true);
+        expect(parsed.checks.some((c) => c.name.toLowerCase().includes('cursor'))).toBe(false);
+    });
+
+    it('detects all canonical subagents in ~/.gemini/config/agents', async () => {
+        const fakeHome = join(tempDir, 'home');
+        const agyAgentsDir = join(fakeHome, '.gemini', 'config', 'agents');
+        mkdirSync(agyAgentsDir, { recursive: true });
+        for (const sub of SUBAGENTS) {
+            writeFileSync(join(agyAgentsDir, sub.sourceFile), `# ${sub.id}\n`, 'utf-8');
+        }
+
+        const checks = await runSubagentsHealthChecks(tempDir, fakeHome);
+        expect(checks).toHaveLength(1);
+        expect(checks[0].ok).toBe(true);
+        expect(checks[0].detail).toContain(`All ${SUBAGENTS.length} subagents available`);
+    });
+
+    it('excludes removed 5 redundant skills from SKILLS and Cursor anysphere extensions from VS_LIBRARY', () => {
+        const skillNames = new Set(SKILLS.map((s) => s.name));
+        for (const removed of ['codebase-scout', 'terminal-runner', 'browser-tester', 'api-tester', 'frontend-ui-engineering']) {
+            expect(skillNames.has(removed)).toBe(false);
+        }
+        expect(VS_LIBRARY.extensions.some((ext) => ext.startsWith('anysphere.'))).toBe(false);
     });
 });
```

### 2. `[MODIFY]` `src/core/doctor/security-audit.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Depends On**: ### 1.
- **Context**: `runSubagentsHealthChecks` đang hardcode `~/.gemini/config/subagents` thay vì `~/.gemini/config/agents` nơi `only-one setup` cài 6 subagents.
- **Target Symbols / AST Seams**: `runSubagentsHealthChecks`.
- **Invariants**: Giữ tương thích ngược nếu thư mục `.agents/subagents` cũ tồn tại, đồng thời ưu tiên đúng thư mục `agents` chuẩn.

> **Action**: Bổ sung tham số `homeDir = homedir()` và thêm `~/.gemini/config/agents`, `.agents/agents`, `~/.cursor/agents` vào danh sách kiểm tra.

**Ponytail checklist**
- [ ] Bắt buộc theo tiêu chí nghiệm thu AC-1.
- [ ] Tái sử dụng cấu trúc kiểm tra sẵn có trong `runSubagentsHealthChecks`.
- [ ] Không thay đổi chữ ký gây vỡ caller cũ (tham số `homeDir` là tùy chọn).
- [ ] Diff tối thiểu, kiểm thử độc lập môi trường.
- **Decision**: Thêm tham số tùy chọn `homeDir` và cập nhật mảng `dirs` chuẩn xác.
- **Rejected alternative**: Xóa kiểm tra `.agents/subagents` có thể gây false-negative cho dự án legacy.

```diff
@@ -156,11 +156,14 @@
     return results;
 }
 
-export async function runSubagentsHealthChecks(cwd: string): Promise<CheckResult[]> {
+export async function runSubagentsHealthChecks(cwd: string, homeDir: string = homedir()): Promise<CheckResult[]> {
     const dirs = [
+        join(cwd, '.agents', 'agents'),
         join(cwd, '.agents', 'subagents'),
-        join(homedir(), '.gemini', 'config', 'subagents'),
-        join(homedir(), '.claude', 'agents'),
+        join(homeDir, '.gemini', 'config', 'agents'),
+        join(homeDir, '.gemini', 'config', 'subagents'),
+        join(homeDir, '.claude', 'agents'),
+        join(homeDir, '.cursor', 'agents'),
     ];
     const missing = SUBAGENTS.filter((s) => !dirs.some((d) => existsSync(join(d, s.sourceFile))));
```

### 3. `[MODIFY]` `src/commands/doctor/actions/step-1-run-checks.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Depends On**: ### 1.
- **Context**: `step-1-run-checks.ts` chỉ hỗ trợ 1 `targetEditorId` hoặc `'all'`, không lọc được danh sách nhiều IDE như `antigravity,claude`.
- **Target Symbols / AST Seams**: `runDoctorChecksStep` (Target IDE resolution & MCP/Skills/Rules locations).
- **Invariants**: Nếu người dùng chọn `antigravity,claude`, tuyệt đối không báo thiếu Cursor settings hay extensions.

> **Action**: Phân tách `targetEditorId` theo dấu phẩy để hỗ trợ multi-IDE, lọc đúng VS targets, MCP adapter, skills và rules theo IDE đã chọn.

**Ponytail checklist**
- [ ] Bắt buộc theo tiêu chí nghiệm thu AC-4.
- [ ] Tái sử dụng `getAllowedVsSettingsTargets()` và `findMcpIdeAdapter()`.
- [ ] Không báo lỗi nếu danh sách chọn chỉ gồm IDE không phải VS-based (như `claude`).
- [ ] Diff tập trung, không phá vỡ test `doctor.test.ts` cũ.
- **Decision**: Phân tách `targetEditorId.split(',')` thành tập `selectedIds` ngay đầu khối target resolution.
- **Rejected alternative**: Đổi type `targetEditorId` thành mảng phá vỡ chữ ký `RunDoctorOptions` đang dùng ở nhiều nơi.

```diff
@@ -116,11 +116,20 @@
     }
 
     // Target IDE resolution
-    const targetEditorId = options.targetEditorId || 'vscode';
-    const targetsToCheck =
-        targetEditorId === 'all' ? getAllowedVsSettingsTargets() : getAllowedVsSettingsTargets().filter((t) => t.id === targetEditorId);
+    const rawTarget = options.targetEditorId || 'antigravity,claude';
+    const selectedEditorIds = rawTarget
+        .split(',')
+        .map((id) => id.trim().toLowerCase())
+        .filter(Boolean);
+    const checkAllEditors = selectedEditorIds.includes('all');
+    const selectedSet = new Set(selectedEditorIds);
 
-    const effectiveTargets = targetsToCheck.length ? targetsToCheck : [getAllowedVsSettingsTargets()[0]];
+    const effectiveTargets = checkAllEditors
+        ? getAllowedVsSettingsTargets()
+        : getAllowedVsSettingsTargets().filter((t) => selectedSet.has(t.id.toLowerCase()));
 
     for (const target of effectiveTargets) {
         const editorDescriptor = target.vs || findVsEditor(target.id as any);
@@ -185,7 +194,8 @@
 
     // 4. Các MCP: Check using target IDE adapter global config + local mcp.json fallback
     let configuredMcps: string[] = [];
-    const mcpAdapter = findMcpIdeAdapter(targetEditorId);
+    const primaryMcpTarget = checkAllEditors ? 'antigravity' : selectedEditorIds.find((id) => Boolean(findMcpIdeAdapter(id))) || 'antigravity';
+    const mcpAdapter = findMcpIdeAdapter(primaryMcpTarget);
     let mcpServersObj: Record<string, unknown> = {};
 
     if (mcpAdapter) {
@@ -227,11 +237,11 @@
 
     // 5. Skills: Check against SKILLS manifest (local workspace or global IDE config)
     const skillLocations = [
         { label: '.agents/skills', dir: join(cwd, '.agents', 'skills') },
-        { label: '~/.gemini/config/skills', dir: join(home, '.gemini', 'config', 'skills') },
-        { label: '~/.claude/skills', dir: join(home, '.claude', 'skills') },
-        { label: '~/.cursor/skills', dir: join(home, '.cursor', 'skills') },
+        ...(checkAllEditors || selectedSet.has('antigravity') ? [{ label: '~/.gemini/config/skills', dir: join(home, '.gemini', 'config', 'skills') }] : []),
+        ...(checkAllEditors || selectedSet.has('claude') ? [{ label: '~/.claude/skills', dir: join(home, '.claude', 'skills') }] : []),
+        ...(checkAllEditors || selectedSet.has('cursor') ? [{ label: '~/.cursor/skills', dir: join(home, '.cursor', 'skills') }] : []),
     ];
 
     for (const skill of SKILLS) {
@@ -271,9 +281,9 @@
     const ruleLocations = [
         { label: '.agents/rules', dir: join(cwd, '.agents', 'rules') },
-        { label: '~/.gemini/config/rules', dir: join(home, '.gemini', 'config', 'rules') },
-        { label: '~/.claude/rules', dir: join(home, '.claude', 'rules') },
-        { label: '~/.cursor/rules', dir: join(home, '.cursor', 'rules') },
+        ...(checkAllEditors || selectedSet.has('antigravity') ? [{ label: '~/.gemini/config/rules', dir: join(home, '.gemini', 'config', 'rules') }] : []),
+        ...(checkAllEditors || selectedSet.has('claude') ? [{ label: '~/.claude/rules', dir: join(home, '.claude', 'rules') }] : []),
+        ...(checkAllEditors || selectedSet.has('cursor') ? [{ label: '~/.cursor/rules', dir: join(home, '.cursor', 'rules') }] : []),
     ];
```

### 4. `[MODIFY]` `src/commands/doctor/command.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Depends On**: ### 1.
- **Context**: `command.ts` fallback sang `'all'` khi chạy `--json` không có `--editor`, dẫn đến tự động quét cả Cursor.
- **Target Symbols / AST Seams**: `createDoctorCommand`.
- **Invariants**: Giữ nguyên `--security`, `--json`, và prompt interactive khi chạy TTY.

> **Action**: Đổi mặc định fallback sang `'antigravity,claude'` và thêm lựa chọn mặc định `Antigravity + Claude` vào menu interactive.

**Ponytail checklist**
- [ ] Bắt buộc theo tiêu chí nghiệm thu AC-4.
- [ ] Cập nhật help text khớp hành vi thực tế.
- [ ] Không thay đổi tên cờ CLI hiện có.
- [ ] Diff tối thiểu 6 dòng.
- **Decision**: Đặt mặc định `'antigravity,claude'` trực tiếp tại `command.ts` đồng nhất với `step-1-run-checks.ts`.
- **Rejected alternative**: Bắt buộc người dùng luôn gõ `--editor` sẽ gây phiền khi chạy lệnh nhanh.

```diff
@@ -10,7 +10,7 @@
 export function createDoctorCommand(deps: ProgramDeps): Command {
     return new Command('doctor')
         .description('🩺 Audit environment, agent health (skills/hooks/subagents/archives), and security')
-        .option('-e, --editor <editor>', 'Target IDE editor (vscode, cursor, antigravity, all)')
+        .option('-e, --editor <editors>', 'Target IDE editor(s) comma-separated (default: antigravity,claude; or vscode, cursor, all)')
         .option('--security', 'Include plaintext secret & hook integrity security audit (enabled by default)', true)
         .option('--json', 'Output structured JSON report without interactive prompts', false)
         .helpOption('-h, --help', 'display help for command')
@@ -29,6 +29,7 @@
 
             if (!targetEditorId && !nonInteractive && deps.prompts?.select) {
                 const choices = [
+                    { name: 'Antigravity + Claude (Default)', value: 'antigravity,claude' },
                     ...getAllowedVsSettingsTargets().map((t) => ({ name: t.vs?.name || t.id, value: t.id })),
                     { name: 'Check All Supported IDEs', value: 'all' },
                 ];
@@ -39,7 +40,7 @@
             }
 
             const checks = await runDoctorChecksStep({
-                targetEditorId: targetEditorId || (nonInteractive ? 'all' : 'vscode'),
+                targetEditorId: targetEditorId || 'antigravity,claude',
                 cwd: deps.cwd,
                 security: options.security,
             });
```

### 5. `[MODIFY]` `assets/agents/skills/index.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `3 (Track Dev)`
- **Depends On**: ### 1.
- **Context**: `SKILLS` manifest vẫn chứa 4 skill trùng subagent (`codebase-scout`, `terminal-runner`, `browser-tester`, `api-tester`) và `frontend-ui-engineering` không còn thuộc 3 combos.
- **Target Symbols / AST Seams**: `SKILLS`.
- **Invariants**: Bảo toàn toàn bộ các skill còn lại đang thuộc 3 combos chuẩn.

> **Action**: Xóa 5 entry skill dư thừa khỏi mảng `SKILLS`.

**Ponytail checklist**
- [ ] Bắt buộc theo tiêu chí nghiệm thu AC-2.
- [ ] Đã kiểm tra chéo với `COMBOS` và `test/core/skill-registry.test.ts`.
- [ ] Không ảnh hưởng 6 first-class subagents trong `assets/agents/subagents/index.ts`.
- [ ] Diff xóa sạch 5 khối thừa.
- **Decision**: Xóa trực tiếp 5 entry khỏi `SKILLS` manifest để khớp 100% với 3 combos.
- **Rejected alternative**: Thêm cờ `deprecated` phức tạp hóa `SkillManifest` không cần thiết.

```diff
@@ -34,34 +34,6 @@
         description: 'Challenge user assumptions, enforce anti-sycophancy, evaluate solutions across 5 technical vectors, and propose robust alternatives before concurring.',
         sourceType: 'local',
     },
-    {
-        name: 'codebase-scout',
-        version: '0.0.1',
-        description: 'Read-only reconnaissance subagent extracting compressed technical digests using ast-grep without context pollution.',
-        sourceType: 'local',
-        skillPath: 'skills/codebase-scout/SKILL.md',
-    },
-    {
-        name: 'terminal-runner',
-        version: '0.0.1',
-        description: 'Isolated terminal execution, CLI feature test, and ANSI-stripped log isolation agent.',
-        sourceType: 'local',
-        skillPath: 'skills/terminal-runner/SKILL.md',
-    },
-    {
-        name: 'browser-tester',
-        version: '0.0.1',
-        description: 'Isolated Playwright browser testing, UI visual screenshot, and DevTools monitoring agent.',
-        sourceType: 'local',
-        skillPath: 'skills/browser-tester/SKILL.md',
-    },
-    {
-        name: 'api-tester',
-        version: '0.0.1',
-        description: 'Isolated backend API validation, concurrency race condition testing, and latency audit agent.',
-        sourceType: 'local',
-        skillPath: 'skills/api-tester/SKILL.md',
-    },
     {
         name: 'interview-me',
         version: '0.0.1',
@@ -128,14 +100,6 @@
         sourceType: 'skills.sh',
         skillPath: 'skills/api-and-interface-design/SKILL.md',
     },
-    {
-        name: 'frontend-ui-engineering',
-        version: '0.0.1',
-        description: 'Component architecture, design systems, 5-state matrix, and WCAG accessibility.',
-        source: 'addyosmani/agent-skills',
-        sourceType: 'skills.sh',
-        skillPath: 'skills/frontend-ui-engineering/SKILL.md',
-    },
     {
         name: 'source-driven-development',
         version: '0.0.1',
```

### 6. `[MODIFY]` `assets/devenv/editor/index.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `3 (Track Dev)`
- **Depends On**: ### 1.
- **Context**: `VS_LIBRARY` còn chứa 2 extension độc quyền Cursor (`anysphere.*`) và settings cũ chưa đồng bộ với Antigravity trên máy.
- **Target Symbols / AST Seams**: `VS_LIBRARY`.
- **Invariants**: Bump `version` lên `'0.0.4'` (CORE-004); tuyệt đối không chứa `anysphere.*`, `undefined_publisher.*`, hay `cursor.*` settings.

> **Action**: Bỏ 2 extension Cursor, đồng bộ 35 extensions + settings từ Antigravity hiện hành và tăng phiên bản lên `0.0.4`.

**Ponytail checklist**
- [ ] Bắt buộc theo tiêu chí nghiệm thu AC-5 (mục 1 & 2 của người dùng).
- [ ] Đã lọc bỏ `anysphere.*`, `undefined_publisher.only-one`, và `cursor.cpp.disabledLanguages`.
- [ ] Không chứa đường dẫn cục bộ hay thông tin nhạy cảm.
- [ ] Bump semver đúng `CORE-004`.
- **Decision**: Cập nhật trực tiếp `VS_LIBRARY` làm nguồn chuẩn duy nhất cho Antigravity.
- **Rejected alternative**: Giữ lại extension Cursor gây lỗi cài đặt trên Antigravity.

```diff
@@ -1,12 +1,11 @@
 import type { VsLibraryManifest } from '../../types.js';
 
 export const VS_LIBRARY: VsLibraryManifest = {
-    version: '0.0.3',
+    version: '0.0.4',
     extensions: [
         'aaron-bond.better-comments',
-        'anthropic.claude-code',
-        'anysphere.cursorpyright',
-        'anysphere.remote-ssh',
+        'adpyke.codesnap',
         'bierner.markdown-mermaid',
         'bierner.markdown-preview-github-styles',
         'bradlc.vscode-tailwindcss',
@@ -21,22 +20,23 @@
         'esbenp.prettier-vscode',
         'firsttris.vscode-jest-runner',
         'formulahendry.auto-rename-tag',
+        'golang.go',
+        'johnpapa.vscode-peacock',
         'meta.pyrefly',
         'mikestead.dotenv',
-        'ms-python.debugpy',
-        'ms-python.python',
-        'ms-python.vscode-python-envs',
         'ms-vscode.live-server',
         'naumovs.color-highlight',
         'orta.vscode-jest',
         'pflannery.vscode-versionlens',
         'pkief.material-icon-theme',
+        'qwtel.sqlite-viewer',
+        'redhat.vscode-xml',
         'sibiraj-s.vscode-scss-formatter',
         'steoates.autoimport',
         'streetsidesoftware.code-spell-checker',
         'streetsidesoftware.code-spell-checker-vietnamese',
+        'tomoki1207.pdf',
         'usernamehw.errorlens',
-        'vscode-icons-team.vscode-icons',
         'wix.vscode-import-cost',
         'xabikos.javascriptsnippets',
     ],
@@ -45,6 +45,8 @@
         'editor.fontFamily': "'Fira Code'",
         'editor.fontLigatures': true,
         'editor.fontSize': 14,
+        'editor.defaultFormatter': 'esbenp.prettier-vscode',
+        'editor.formatOnSave': true,
         '[typescript]': {
             'editor.defaultFormatter': 'esbenp.prettier-vscode',
         },
@@ -65,7 +67,7 @@
         'typescript.preferences.importModuleSpecifier': 'relative',
         'javascript.preferences.importModuleSpecifier': 'relative',
-        'workbench.colorTheme': 'Dracula Theme',
+        'workbench.colorTheme': 'Dracula Theme Soft',
         'explorer.compactFolders': false,
         'gitlens.views.scm.grouped.views': {
             commits: true,
@@ -80,57 +82,16 @@
             launchpad: false,
         },
         'extensions.ignoreRecommendations': true,
-        'diffEditor.ignoreTrimWhitespace': true,
+        'diffEditor.ignoreTrimWhitespace': false,
         'workbench.settings.applyToAllProfiles': [],
+        'workbench.activityBar.orientation': 'vertical',
         'workbench.activityBar.iconClickBehavior': 'toggle',
         'terminal.integrated.defaultProfile.windows': 'PowerShell',
         'jest.enable': false,
-        'cSpell.userWords': ['automapper', 'dtos', 'ILIKE', 'Paygate', 'Redlock', 'refinedev', 'Serper'],
-        'editor.unicodeHighlight.ambiguousCharacters': false,
-        'terminal.integrated.defaultProfile.osx': 'zsh',
+        'cSpell.userWords': ['automapper', 'dtos', 'Serper'],
         'git.confirmSync': false,
-        'cSpell.enabled': true,
-        'cSpell.language': 'en,vi',
-        'terminal.integrated.profiles.osx': {
-            bash: {
-                path: 'bash',
-                args: ['-l'],
-                icon: 'terminal-bash',
-            },
-            zsh: {
-                path: 'zsh',
-                args: ['-l'],
-            },
-            fish: {
-                path: 'fish',
-                args: ['-l'],
-            },
-            tmux: {
-                path: 'tmux',
-                icon: 'terminal-tmux',
-            },
-            pwsh: {
-                path: 'pwsh',
-                icon: 'terminal-powershell',
-            },
-            csh: {
-                path: '/bin/csh',
-            },
-        },
-        'editor.formatOnSave': true,
-        'workbench.editor.showTabs': 'multiple',
-        'workbench.editor.tabSizing': 'shrink',
         'window.autoDetectColorScheme': false,
-        'workbench.editorAssociations': {
-            '*.md': 'vscode.markdown.preview.editor',
-        },
-        'python.languageServer': 'Default',
-        'git.autofetch': true,
-        'explorer.confirmDelete': false,
-        'workbench.sideBar.location': 'right',
-        'markdown-preview-github-styles.colorTheme': 'light',
-        'markdown-preview-github-styles.darkTheme': 'dark_dimmed',
-        'markdown-preview-github-styles.lightTheme': 'light',
     },
 };
```

### 7. `[DELETE]` `assets/agents/skills/codebase-scout/SKILL.md`

- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: `3 (Track Dev)`
- **Depends On**: ### 1.
- **Context**: Bản skill cũ trùng lặp với first-class subagent `assets/agents/subagents/codebase-scout.md`.
- **Target Symbols / AST Seams**: Toàn tệp `SKILL.md`.
- **Invariants**: Giữ nguyên `assets/agents/skills/codebase-scout/scripts/scout-contract.ts` cho unit test hiện có.

> **Action**: Xóa tệp `SKILL.md` trùng lặp đã được thay thế bởi subagent chính thức.

```diff
--- a/assets/agents/skills/codebase-scout/SKILL.md
+++ /dev/null
@@ -1,4 +0,0 @@
----
-name: codebase-scout
-description: Read-only reconnaissance subagent extracting compressed technical digests using ast-grep without context pollution.
----
```

### 8. `[DELETE]` `assets/agents/skills/terminal-runner/SKILL.md`

- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: `3 (Track Dev)`
- **Depends On**: ### 1.
- **Context**: Bản skill cũ trùng lặp với first-class subagent `assets/agents/subagents/terminal-runner.md`.
- **Target Symbols / AST Seams**: Toàn tệp `SKILL.md`.
- **Invariants**: Giữ nguyên `scripts/terminal-contract.ts` cho unit test hiện có.

> **Action**: Xóa tệp `SKILL.md` trùng lặp đã được thay thế bởi subagent chính thức.

```diff
--- a/assets/agents/skills/terminal-runner/SKILL.md
+++ /dev/null
@@ -1,4 +0,0 @@
----
-name: terminal-runner
-description: Execute shell commands, test CLI features, strip ANSI escape codes, and isolate failure stack traces.
----
```

### 9. `[DELETE]` `assets/agents/skills/browser-tester/SKILL.md`

- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: `3 (Track Dev)`
- **Depends On**: ### 1.
- **Context**: Bản skill cũ trùng lặp với first-class subagent `assets/agents/subagents/browser-tester.md`.
- **Target Symbols / AST Seams**: Toàn tệp `SKILL.md`.
- **Invariants**: Giữ nguyên `scripts/browser-contract.ts` cho unit test hiện có.

> **Action**: Xóa tệp `SKILL.md` trùng lặp đã được thay thế bởi subagent chính thức.

```diff
--- a/assets/agents/skills/browser-tester/SKILL.md
+++ /dev/null
@@ -1,4 +0,0 @@
----
-name: browser-tester
-description: Execute Playwright UI flows, verify browser console and network states, and capture visual screenshot evidence.
----
```

### 10. `[DELETE]` `assets/agents/skills/api-tester/SKILL.md`

- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: `3 (Track Dev)`
- **Depends On**: ### 1.
- **Context**: Bản skill cũ trùng lặp với first-class subagent `assets/agents/subagents/api-tester.md`.
- **Target Symbols / AST Seams**: Toàn tệp `SKILL.md`.
- **Invariants**: Giữ nguyên `scripts/api-contract.ts` cho unit test hiện có.

> **Action**: Xóa tệp `SKILL.md` trùng lặp đã được thay thế bởi subagent chính thức.

```diff
--- a/assets/agents/skills/api-tester/SKILL.md
+++ /dev/null
@@ -1,4 +0,0 @@
----
-name: api-tester
-description: Execute API probes, concurrency burst tests, latency audits, and data integrity assertions.
----
```

### 11. `[MODIFY]` `assets/agents/skills/only-one-doctor/SKILL.md`

- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: `4 (Track Doc)`
- **Depends On**: ### 4.
- **Context**: `/only-one-doctor` chưa có bước hỏi chọn IDE trước khi chạy kiểm toán nên tự động quét cả các IDE người dùng không dùng.
- **Target Symbols / AST Seams**: `## Step-by-Step Protocol`.
- **Invariants**: Giữ nguyên Proposal-First Approval Gate, quy tắc Tiếng Việt và chuẩn `lintSkill`.

> **Action**: Thêm Step 0 hỏi chọn IDE bằng Tiếng Việt (mặc định `antigravity,claude`) và truyền `--editor <selected>` vào Step 1 và Step 3.

```diff
@@ -16,10 +16,15 @@
 
 ## Step-by-Step Protocol
 
+### Step 0 — Chọn IDE mục tiêu (Mặc định: Antigravity & Claude)
+- Hỏi người dùng bằng Tiếng Việt IDE cần kiểm tra (mặc định `antigravity,claude`; tùy chọn thêm `vscode`, `cursor`, hoặc `all`).
+- Chỉ chuyển sang Step 1 sau khi người dùng xác nhận danh sách IDE mục tiêu (`<selected>`).
+
 ### Step 1 — Run Read-Only Health & Security Audit
 Execute:
 ```bash
-npx only-one doctor --security --json
+npx only-one doctor --editor <selected> --security --json
 ```
 Parse `summary` and `checks` grouped by category:
 - **Security Audit**: Plaintext secret leaks (HIGHEST PRIORITY).
@@ -38,7 +43,7 @@
 
 ### Step 3 — Apply Approved Fixes & Re-Verify
 1. Execute ONLY the fixes approved by the user.
-2. Re-run `npx only-one doctor --security --json` and report the updated pass/fail summary.
+2. Re-run `npx only-one doctor --editor <selected> --security --json` and report the updated pass/fail summary.
```

### 12. `[MODIFY]` `assets/agents/skills/only-one-plan/SKILL.md`

- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: `4 (Track Doc)`
- **Depends On**: ### 5.
- **Context**: Bảng Skills Catalog của `only-one-plan/SKILL.md` còn tham chiếu tới `frontend-ui-engineering` đã bị xóa khỏi manifest.
- **Target Symbols / AST Seams**: `## 2. Skills Catalog`.
- **Invariants**: Đạt chuẩn `lintSkill` và giữ nguyên toàn bộ catalog còn lại.

> **Action**: Xóa dòng `frontend-ui-engineering` đã bỏ khỏi Skills Catalog.

```diff
@@ -127,7 +127,6 @@
 | **`api-and-interface-design`** | Designing or modifying REST/GraphQL APIs, DTOs, or module boundaries | Enforce Contract-first design, Hyrum's Law (hide internal details), error semantics, and boundary validation in Section 2. |
 | **`c4-diagrams`** | Multi-module file changes (>= 2 modules), complex call chains, or async workflows | Produce mandatory Mermaid or ASCII C4 Component or Sequence diagrams at the top of Section 2. |
-| **`frontend-ui-engineering`** | Building or modifying user-facing frontend components | Design component architecture, state management, 5-state matrix, and accessibility in Section 2 task blocks. |
 | **`source-driven-development`** | Introducing new library APIs or framework methods | Ground all code signatures in verified official documentation in Section 2 to prevent API hallucination. |
```
