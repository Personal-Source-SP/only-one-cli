---
status: done
slug: unify-agent-setup-and-doctor-audit
created_at: 2026-12-13T10:02:00.000Z
started_at: 2026-12-13
completed_at: 2026-12-13
pr_url: ~
branch: ~
---

# Implementation Plan: Unify Agent-First Setup CLI and Doctor Security Audit

> **Nguồn tham chiếu (SSOT):** [concept.md](file:///d:/Sources/PERSONAL/only-one-cli/only-one/tasks/unify-agent-setup-and-doctor-audit/concept.md)

## Section 1. Directory Structure Changes

```text
only-one-cli/
├── assets/agents/
│   ├── combos/
│   │   └── index.ts                                  # [MODIFY] Đổi tên combo only-one-flow -> only-one-setup (0.0.23), thêm 2 skill mới
│   └── skills/
│       ├── index.ts                                  # [MODIFY] Đăng ký only-one-setup (0.0.1) và only-one-doctor (0.0.1)
│       ├── only-one-setup/
│       │   └── SKILL.md                              # [NEW] Skill Agent-First quản trị cài đặt (bắt buộc Báo cáo Đề xuất -> Duyệt)
│       └── only-one-doctor/
│           └── SKILL.md                              # [NEW] Skill Agent-First khám sức khỏe & bảo mật (bắt buộc Báo cáo Đề xuất -> Duyệt)
├── src/
│   ├── cli/
│   │   └── index.ts                                  # [MODIFY] Hiển thị 6 lệnh gọn (setup, doctor, tui, extensions-vs, setting-vs, git), ẩn 7 lệnh cũ, xóa structure-generate & workflow
│   ├── commands/
│   │   ├── index.ts                                  # [MODIFY] Export createSetupCommand; xóa export structure-generate & workflow
│   │   ├── setup/
│   │   │   ├── command.ts                            # [NEW] Lệnh thống nhất only-one setup (--combo/--skill/--rule/--mcp/--package/--configs/--update/--prune/--dry-run/--yes/--json)
│   │   │   └── index.ts                              # [NEW] Re-export createSetupCommand
│   │   ├── doctor/
│   │   │   ├── command.ts                            # [MODIFY] Thêm --security, --json và tự động bypass prompt khi non-TTY
│   │   │   └── actions/
│   │   │       ├── step-1-run-checks.ts              # [MODIFY] Tích hợp Skills Drift, Hooks, Sub-agents, Archive Lint, Security Audit
│   │   │       └── step-2-report-results.ts          # [MODIFY] Hỗ trợ xuất JSON có cấu trúc cho Agent đọc
│   │   ├── structure-generate/command.ts             # [DELETE] Xóa lệnh structure-generate lỗi thời
│   │   └── workflow/command.ts                       # [DELETE] Xóa lệnh [DEPRECATED] workflow
│   └── core/doctor/
│       ├── security-audit.ts                         # [NEW] Engine kiểm tra Skills Health, 15 Hooks, Sub-agents, Archive Lint, và Security Secret Scanner (có redact)
│       └── types.ts                                  # [MODIFY] Mở rộng RunDoctorOptions và DoctorCommandOptions với security, json, cwd
└── test/
    ├── combo/
    │   ├── installComboSubagents.test.ts             # [MODIFY] Đồng bộ only-one-flow -> only-one-setup
    │   └── smartOverwriteSync.test.ts                # [MODIFY] Đồng bộ only-one-flow -> only-one-setup (0.0.23)
    ├── commands/
    │   ├── global-commands.test.ts                   # [MODIFY] Xóa case workflow deprecated, đổi only-one-flow -> only-one-setup
    │   ├── workflow.test.ts                          # [DELETE] Xóa test lệnh workflow đã bỏ
    │   ├── structure/structure.test.ts               # [DELETE] Xóa test lệnh structure-generate đã bỏ
    │   ├── setup/setup.test.ts                       # [NEW] Test lệnh only-one setup (--dry-run, --yes, --json, help surface)
    │   └── doctor/doctor-security-health.test.ts     # [NEW] Test nâng cấp doctor (Skills drift, Hooks, Sub-agents, Archive lint, Secret redact, --json)
    ├── core/combo.test.ts                            # [MODIFY] Đồng bộ only-one-flow -> only-one-setup
    └── packages/doubtDrivenDevelopmentPackage.test.ts # [MODIFY] Đồng bộ only-one-flow -> only-one-setup (0.0.23)
```

---

## Section 1.5. Story Board

### Story 1: Proposal-First Unified Setup
```mermaid
flowchart LR
    U1["User / Skill"] --> P1["only-one setup --dry-run --json"] --> G1["Approval Gate"] --> X1["only-one setup --yes --json"]
```
```gherkin
Feature: Unified Agent-First Setup CLI

  Scenario: Preview setup proposal before mutating workspace
    Given a clean workspace without installed agent assets
    When the user or /only-one-setup runs "only-one setup --combo only-one-setup --tool antigravity --dry-run --json"
    Then the CLI outputs a deterministic JSON proposal without writing any files to disk
```

### Story 2: Non-Interactive Doctor Health & Redacted Security Audit
```mermaid
flowchart LR
    U2["User / Skill"] --> D1["only-one doctor --security --json"] --> G2["Remediation Proposal"] --> F1["Approved Fix"]
```
```gherkin
Feature: Doctor Health and Security Audit

  Scenario: Audit agent health and detect redacted secrets non-interactively
    Given a workspace containing mcp.json with a plaintext GitHub PAT and an oversized only-one/INDEX.md
    When /only-one-doctor runs "only-one doctor --security --json"
    Then the CLI bypasses interactive prompts, flags the oversized index, and reports a redacted secret leak without exposing raw token bytes
```

## Section 2. File Changes

### Kiến trúc Tổng quan & Luồng Phối hợp (C4 Component)

```mermaid
flowchart TD
    subgraph "Agent Chat Layer"
        S1["/only-one-setup Skill"]
        S2["/only-one-doctor Skill"]
    end

    subgraph "Unified CLI Surface (src/cli/index.ts)"
        C1["only-one setup (--dry-run --yes --json)"]
        C2["only-one doctor (--security --json)"]
    end

    subgraph "Core Engines"
        E1["Existing Actions (combo/skill/rule/mcp/package/update/init)"]
        E2["src/core/doctor/security-audit.ts"]
        E3["lintArchiveGraph (auto-archive.ts)"]
    end

    S1 -->|"1. Dry-run Proposal -> User Approve -> Execute"| C1
    S2 -->|"1. Read-only Audit -> User Approve -> Remediate"| C2
    C1 --> E1
    C2 --> E2
    E2 --> E3
```

### Quy ước Thiết kế (Ponytail & Sparring-Partner)
- **Tái sử dụng 100% lõi cài đặt:** `only-one setup` đóng vai trò Façade điều phối gọi lại các command/action đã kiểm thử (`combo`, `skill`, `rule`, `mcp`, `package`, `update`, `init`), tránh viết lại logic cài đặt.
- **Ẩn lệnh cũ bằng `{ hidden: true }` trong Commander:** `only-one --help` chỉ hiển thị 6 lệnh sạch (`setup`, `doctor`, `tui`, `extensions-vs`, `setting-vs`, `git`), đồng thời giữ tương thích ngược không làm gãy 20+ test CLI cũ. Riêng `structure-generate` và `workflow` bị xóa hoàn toàn.
- **Zero-Leak Security Scanner:** Redact ngay bên trong `security-audit.ts`, tuyệt đối không trả raw secret ra `CheckResult.detail` hay JSON.

---

### 1. [NEW] test/commands/setup/setup.test.ts
- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `1`
- **Depends On**: `none`
- **Context**: Tạo bộ test Test-First cho lệnh thống nhất `only-one setup` và xác minh bề mặt CLI đã tinh gọn (ẩn lệnh cũ, xóa `structure-generate` và `workflow`).
- **Target Symbols / AST Seams**: `createProgram`, `createSetupCommand`
- **Invariants**: Chế độ `--dry-run --json` không tạo/sửa file trên đĩa; `--help` chỉ hiển thị 6 lệnh công khai; `structure-generate` và `workflow` không còn tồn tại trong `program.commands`.

- [x] Viết test kiểm tra `only-one setup --combo only-one-setup --tool antigravity --dry-run --json` trả về JSON proposal hợp lệ và không ghi đĩa.
- [x] Viết test kiểm tra `only-one setup --update --dry-run --json` trả về kế hoạch update hợp lệ.
- [x] Viết test xác minh `program.commands` không chứa `structure-generate` và `workflow`, đồng thời các lệnh visible gồm đúng `setup`, `doctor`, `tui`, `extensions-vs`, `setting-vs`, `git`.

```diff
--- /dev/null
+++ b/test/commands/setup/setup.test.ts
@@ -0,0 +1,72 @@
+import { existsSync, mkdtempSync, rmSync } from 'node:fs';
+import { tmpdir } from 'node:os';
+import { join } from 'node:path';
+
+import { createProgram } from '@src/index.js';
+import { afterEach, beforeEach, describe, expect, it } from 'vitest';
+
+describe('unified setup command and clean CLI surface', () => {
+    let tempDir: string;
+
+    beforeEach(() => {
+        tempDir = mkdtempSync(join(tmpdir(), 'only-one-setup-test-'));
+    });
+
+    afterEach(() => {
+        rmSync(tempDir, { recursive: true, force: true });
+    });
+
+    it('exposes only the 6 clean visible commands and removes structure-generate & workflow', () => {
+        const program = createProgram({ cwd: tempDir, stdout: () => {} });
+        const allNames = program.commands.map((c) => c.name());
+        const visibleNames = program.commands.filter((c) => !(c as unknown as { _hidden?: boolean })._hidden).map((c) => c.name());
+
+        expect(allNames).not.toContain('structure-generate');
+        expect(allNames).not.toContain('workflow');
+        expect(visibleNames.sort()).toEqual(['doctor', 'extensions-vs', 'git', 'setting-vs', 'setup', 'tui']);
+    });
+
+    it('returns deterministic JSON proposal on --dry-run --json without mutating disk', async () => {
+        const writes: string[] = [];
+        const program = createProgram({
+            cwd: tempDir,
+            stdout: (line) => writes.push(line),
+        });
+
+        await program.parseAsync(
+            ['setup', '--combo', 'only-one-setup', '--tool', 'antigravity', '--dry-run', '--json'],
+            { from: 'user' },
+        );
+
+        const payload = JSON.parse(writes.join('\n')) as {
+            dryRun: boolean;
+            mode: string;
+            targets: string[];
+            tools: string[];
+            scope: string;
+        };
+
+        expect(payload.dryRun).toBe(true);
+        expect(payload.mode).toBe('combo');
+        expect(payload.targets).toEqual(['only-one-setup']);
+        expect(payload.tools).toEqual(['antigravity']);
+        expect(payload.scope).toBe('project');
+        expect(existsSync(join(tempDir, '.agents'))).toBe(false);
+        expect(existsSync(join(tempDir, 'only-one', 'installed.json'))).toBe(false);
+    });
+
+    it('supports --update --dry-run --json without invoking interactive prompts', async () => {
+        const writes: string[] = [];
+        const program = createProgram({
+            cwd: tempDir,
+            stdout: (line) => writes.push(line),
+        });
+
+        await program.parseAsync(['setup', '--update', '--prune', '--dry-run', '--json'], { from: 'user' });
+        const payload = JSON.parse(writes.join('\n')) as { dryRun: boolean; mode: string; prune: boolean };
+
+        expect(payload.dryRun).toBe(true);
+        expect(payload.mode).toBe('update');
+        expect(payload.prune).toBe(true);
+    });
+});
```

---

### 2. [NEW] test/commands/doctor/doctor-security-health.test.ts
- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `1`
- **Depends On**: `none`
- **Context**: Tạo bộ test Test-First cho `security-audit.ts` và `only-one doctor --security --json` (Skills Health, Hooks 15 IDs, Sub-agents, Archive Lint, Secret Scan có redact, và bypass prompt non-TTY).
- **Target Symbols / AST Seams**: `runSkillsHealthChecks`, `runHooksHealthChecks`, `runSubagentsHealthChecks`, `runArchiveLintChecks`, `runSecurityAuditChecks`, `createProgram`
- **Invariants**: Secret thật bị phát hiện và bị redact (không xuất raw token ra output); chuỗi placeholder (`sk-your-key-here`, `${GITHUB_TOKEN}`) không gây false-positive; `--json` xuất JSON hợp lệ và không gọi `deps.prompts.select`.

- [x] Viết test phát hiện secret thật trong `mcp.json` và xác nhận raw secret bị redact hoàn toàn.
- [x] Viết test xác nhận placeholder/env-var không gây cảnh báo giả.
- [x] Viết test kiểm tra Skills Health (phát hiện version drift + thiếu frontmatter), Hooks Health (thiếu dispatcher/metadata), và Archive Lint (oversized `INDEX.md`).
- [x] Viết test chạy `only-one doctor --security --json` không gọi `deps.prompts.select` và xuất JSON có trường `summary` + `checks`.

```diff
--- /dev/null
+++ b/test/commands/doctor/doctor-security-health.test.ts
@@ -0,0 +1,98 @@
+import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
+import { tmpdir } from 'node:os';
+import { join } from 'node:path';
+
+import { createProgram } from '@src/index.js';
+import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
+
+import {
+    runArchiveLintChecks,
+    runHooksHealthChecks,
+    runSecurityAuditChecks,
+    runSkillsHealthChecks,
+} from '@/core/doctor/security-audit.js';
+
+describe('doctor agent health and security audit', () => {
+    let tempDir: string;
+
+    beforeEach(() => {
+        tempDir = mkdtempSync(join(tmpdir(), 'only-one-doctor-sec-'));
+    });
+
+    afterEach(() => {
+        rmSync(tempDir, { recursive: true, force: true });
+        process.exitCode = undefined;
+    });
+
+    it('detects plaintext secrets in mcp.json and redacts raw values', async () => {
+        const fakeToken = 'ghp_1234567890abcdefghijklmnopQRSTUVWX';
+        writeFileSync(
+            join(tempDir, 'mcp.json'),
+            JSON.stringify({ mcpServers: { github: { env: { GITHUB_TOKEN: fakeToken } } } }),
+            'utf-8',
+        );
+
+        const checks = await runSecurityAuditChecks(tempDir);
+        const leakCheck = checks.find((c) => !c.ok && c.name.includes('secret-scan'));
+
+        expect(leakCheck).toBeDefined();
+        expect(leakCheck?.detail).toContain('ghp_***');
+        expect(leakCheck?.detail).not.toContain(fakeToken);
+    });
+
+    it('ignores safe placeholder tokens and env variable references', async () => {
+        writeFileSync(
+            join(tempDir, 'mcp.json'),
+            JSON.stringify({
+                mcpServers: {
+                    openai: { env: { OPENAI_API_KEY: '${OPENAI_API_KEY}', FALLBACK: 'sk-your-api-key-placeholder' } },
+                },
+            }),
+            'utf-8',
+        );
+
+        const checks = await runSecurityAuditChecks(tempDir);
+        const failedSecrets = checks.filter((c) => !c.ok && c.name.includes('secret-scan'));
+        expect(failedSecrets).toHaveLength(0);
+    });
+
+    it('flags skill frontmatter errors and oversized INDEX.md in health checks', async () => {
+        mkdirSync(join(tempDir, '.agents', 'skills', 'only-one-idea'), { recursive: true });
+        writeFileSync(join(tempDir, '.agents', 'skills', 'only-one-idea', 'SKILL.md'), '# Missing frontmatter', 'utf-8');
+        mkdirSync(join(tempDir, 'only-one'), { recursive: true });
+        writeFileSync(join(tempDir, 'only-one', 'INDEX.md'), 'x'.repeat(3000), 'utf-8');
+
+        const skillChecks = await runSkillsHealthChecks(tempDir);
+        const ideaCheck = skillChecks.find((c) => c.name === 'skill: only-one-idea');
+        expect(ideaCheck?.ok).toBe(false);
+        expect(ideaCheck?.detail).toContain('frontmatter');
+
+        const archiveChecks = runArchiveLintChecks(tempDir);
+        expect(archiveChecks.some((c) => !c.ok && c.detail.includes('only-one/INDEX.md'))).toBe(true);
+
+        const hookChecks = await runHooksHealthChecks(tempDir);
+        expect(hookChecks.some((c) => c.category === 'Hooks Health')).toBe(true);
+    });
+
+    it('outputs structured JSON on doctor --security --json without calling interactive prompts', async () => {
+        const writes: string[] = [];
+        const selectSpy = vi.fn();
+        const program = createProgram({
+            cwd: tempDir,
+            stdout: (line) => writes.push(line),
+            prompts: { select: selectSpy } as unknown as Parameters<typeof createProgram>[0]['prompts'],
+        });
+
+        await program.parseAsync(['doctor', '--security', '--json'], { from: 'user' });
+
+        expect(selectSpy).not.toHaveBeenCalled();
+        const parsed = JSON.parse(writes.join('\n')) as {
+            ok: boolean;
+            summary: { total: number; passed: number; failed: number };
+            checks: Array<{ category?: string; name: string; ok: boolean }>;
+        };
+        expect(parsed.summary.total).toBeGreaterThan(0);
+        expect(Array.isArray(parsed.checks)).toBe(true);
+        expect(parsed.checks.some((c) => c.category === 'Security Audit')).toBe(true);
+    });
+});
```

---

### 3. [DELETE] test/commands/structure/structure.test.ts
- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `1`
- **Depends On**: `none`
- **Context**: Xóa bộ test của lệnh `structure-generate` đã bị loại bỏ.
- **Target Symbols / AST Seams**: `createStructureGenerateCommand`
- **Invariants**: Không còn file test tham chiếu lệnh `structure-generate`.

- [x] Xóa `test/commands/structure/structure.test.ts`.

```diff
--- a/test/commands/structure/structure.test.ts
+++ /dev/null
@@ -1,60 +0,0 @@
-// Entire obsolete test file removed together with src/commands/structure-generate
```

---

### 4. [DELETE] test/commands/workflow.test.ts
- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `1`
- **Depends On**: `none`
- **Context**: Xóa bộ test của lệnh `[DEPRECATED] workflow` đã bị loại bỏ.
- **Target Symbols / AST Seams**: `createWorkflowCommand`
- **Invariants**: Không còn file test tham chiếu lệnh `workflow`.

- [x] Xóa `test/commands/workflow.test.ts`.

```diff
--- a/test/commands/workflow.test.ts
+++ /dev/null
@@ -1,70 +0,0 @@
-// Entire obsolete test file removed together with src/commands/workflow
```

---

### 5. [NEW] src/core/doctor/security-audit.ts
- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2`
- **Depends On**: `2`
- **Context**: Xây dựng module chuyên sâu kiểm tra sức khỏe hệ sinh thái Agent (Skills Health, 15 Hooks Health, Sub-agents Health, Archive Graph Lint) và Security Audit (quét secret có redact bắt buộc + lọc placeholder).
- **Target Symbols / AST Seams**: `runSkillsHealthChecks`, `runHooksHealthChecks`, `runSubagentsHealthChecks`, `runArchiveLintChecks`, `runSecurityAuditChecks`
- **Invariants**: Raw secret không bao giờ xuất hiện trong `CheckResult.detail`; tái sử dụng `lintArchiveGraph`, `readInstalledLockfile`, `SKILLS`, `SUBAGENTS`; không ném lỗi chưa bắt khi thư mục chưa khởi tạo.

- [x] Implement `runSkillsHealthChecks(cwd)` kiểm tra frontmatter YAML `SKILL.md` và đối chiếu version drift với `only-one/installed.json`.
- [x] Implement `runHooksHealthChecks(cwd)` kiểm tra sự tồn tại của `pre-tool-dispatcher.mjs`, `post-stop-dispatcher.mjs`, `lib/session-memory.mjs`, và 15 Hook IDs trong `hooks.metadata.json`.
- [x] Implement `runSubagentsHealthChecks(cwd)` đối chiếu `SUBAGENTS` manifest với `.agents/subagents` hoặc global config.
- [x] Implement `runArchiveLintChecks(cwd)` gọi trực tiếp `lintArchiveGraph(cwd)`.
- [x] Implement `runSecurityAuditChecks(cwd)` quét secret trong `mcp.json`, `.claude/settings.json`, `.gemini/hooks.json`, `.agents/rules/`, `only-one/rules/` với bộ lọc placeholder và redaction (`prefix + '***'`).

```diff
--- /dev/null
+++ b/src/core/doctor/security-audit.ts
@@ -0,0 +1,222 @@
+import { existsSync, readdirSync } from 'node:fs';
+import { readFile } from 'node:fs/promises';
+import { homedir } from 'node:os';
+import { join } from 'node:path';
+
+import { SKILLS } from '@assets/skills/index.js';
+import { SUBAGENTS } from '@assets/subagents/index.js';
+
+import { lintArchiveGraph } from '../../../assets/agents/skills/only-one-clean/scripts/auto-archive.js';
+import { readInstalledLockfile } from '@/core/assets/lockfile.js';
+import type { CheckResult } from './checks.js';
+
+const EXPECTED_HOOK_IDS = [
+    'pre:no-secrets',
+    'pre:protect-configs',
+    'pre:block-heavy-planning',
+    'pre:pre-commit-quality',
+    'pre:destructive-shell',
+    'pre:gateguard-read-before-edit',
+    'pre:doc-file-warning',
+    'pre:mcp-health-check',
+    'post:session-state-tracker',
+    'post:mcp-failure-tracker',
+    'stop:batch-format-typecheck',
+    'stop:check-console-log',
+    'pre:strategic-compact',
+    'precompact:save-checkpoint',
+    'session:start-hydrate',
+];
+
+const SECRET_PATTERNS: Array<{ label: string; regex: RegExp }> = [
+    { label: 'GitHub PAT', regex: /\b(?:ghp_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,})\b/g },
+    { label: 'OpenAI/Anthropic Key', regex: /\bsk-(?:proj-|ant-)?[A-Za-z0-9_-]{20,}\b/g },
+    { label: 'AWS Access Key', regex: /\bAKIA[0-9A-Z]{16}\b/g },
+    { label: 'Database URI Password', regex: /\b(?:postgres|postgresql|mongodb|mysql):\/\/[^:\s/]+:[^@\s]{6,}@/gi },
+];
+
+const PLACEHOLDER_RE = /(?:your[_-]|example|placeholder|xxxx|dummy|changeme|\$\{[^}]+\}|<[A-Z0-9_]+>)/i;
+
+function redactToken(raw: string): string {
+    const prefix = raw.slice(0, Math.min(4, raw.length));
+    return `${prefix}***`;
+}
+
+export async function runSkillsHealthChecks(cwd: string): Promise<CheckResult[]> {
+    const results: CheckResult[] = [];
+    const lock = await readInstalledLockfile(cwd, false);
+    const installedSkills = lock.installed.skills ?? {};
+
+    for (const skill of SKILLS) {
+        const localPath = join(cwd, '.agents', 'skills', skill.name, 'SKILL.md');
+        if (!existsSync(localPath)) continue;
+
+        const content = await readFile(localPath, 'utf-8');
+        const hasFrontmatter = /^---\s*[\r\n]+[\s\S]*?[\r\n]+---/.test(content);
+        if (!hasFrontmatter) {
+            results.push({
+                category: 'Agent Skills',
+                name: `skill: ${skill.name}`,
+                ok: false,
+                detail: 'Invalid or missing YAML frontmatter in SKILL.md',
+                required: false,
+                remediation: `Re-sync skill '${skill.name}' via only-one setup --skill ${skill.name} --force`,
+            });
+            continue;
+        }
+
+        const lockRecord = installedSkills[skill.name];
+        if (lockRecord && lockRecord.version && lockRecord.version !== skill.version) {
+            results.push({
+                category: 'Agent Skills',
+                name: `skill: ${skill.name}`,
+                ok: false,
+                detail: `Version drift (installed ${lockRecord.version} vs registry ${skill.version})`,
+                required: false,
+                remediation: 'Run only-one setup --update to sync latest skill versions',
+            });
+            continue;
+        }
+
+        results.push({
+            category: 'Agent Skills',
+            name: `skill: ${skill.name}`,
+            ok: true,
+            detail: `Valid frontmatter (v${skill.version})`,
+            required: false,
+        });
+    }
+
+    return results;
+}
+
+export async function runHooksHealthChecks(cwd: string): Promise<CheckResult[]> {
+    const results: CheckResult[] = [];
+    const candidates = [
+        join(cwd, '.gemini', 'hooks'),
+        join(cwd, '.claude', 'hooks'),
+        join(homedir(), '.gemini', 'config', 'hooks'),
+        join(homedir(), '.claude', 'hooks'),
+    ];
+    const activeHooksDir = candidates.find((dir) => existsSync(join(dir, 'hooks.metadata.json')));
+
+    if (!activeHooksDir) {
+        results.push({
+            category: 'Hooks Health',
+            name: 'hooks: runtime engine',
+            ok: false,
+            detail: 'Not installed in workspace or global IDE config',
+            required: false,
+            remediation: 'Run only-one setup --combo only-one-setup --global',
+        });
+        return results;
+    }
+
+    const requiredFiles = ['pre-tool-dispatcher.mjs', 'post-stop-dispatcher.mjs', 'lib/session-memory.mjs', 'hooks.metadata.json'];
+    const missingFiles = requiredFiles.filter((f) => !existsSync(join(activeHooksDir, f)));
+    results.push({
+        category: 'Hooks Health',
+        name: 'hooks: core dispatchers',
+        ok: missingFiles.length === 0,
+        detail: missingFiles.length === 0 ? `All 4 runtime files present in ${activeHooksDir}` : `Missing: ${missingFiles.join(', ')}`,
+        required: false,
+        remediation: missingFiles.length === 0 ? undefined : 'Run only-one setup --combo only-one-setup --force',
+    });
+
+    try {
+        const raw = await readFile(join(activeHooksDir, 'hooks.metadata.json'), 'utf-8');
+        const meta = JSON.parse(raw) as { hooks?: Array<{ id: string }> };
+        const presentIds = new Set((meta.hooks ?? []).map((h) => h.id));
+        const missingIds = EXPECTED_HOOK_IDS.filter((id) => !presentIds.has(id));
+        results.push({
+            category: 'Hooks Health',
+            name: 'hooks: 15 canonical hook IDs',
+            ok: missingIds.length === 0,
+            detail: missingIds.length === 0 ? '15/15 canonical hooks registered' : `Missing IDs: ${missingIds.join(', ')}`,
+            required: false,
+            remediation: missingIds.length === 0 ? undefined : 'Run only-one setup --update --force to refresh hooks',
+        });
+    } catch {
+        results.push({
+            category: 'Hooks Health',
+            name: 'hooks: metadata JSON',
+            ok: false,
+            detail: 'Malformed hooks.metadata.json',
+            required: false,
+            remediation: 'Run only-one setup --combo only-one-setup --force',
+        });
+    }
+
+    return results;
+}
+
+export async function runSubagentsHealthChecks(cwd: string): Promise<CheckResult[]> {
+    const dirs = [join(cwd, '.agents', 'subagents'), join(homedir(), '.gemini', 'config', 'subagents'), join(homedir(), '.claude', 'agents')];
+    const missing = SUBAGENTS.filter((s) => !dirs.some((d) => existsSync(join(d, s.sourceFile))));
+    return [
+        {
+            category: 'Sub-agents Health',
+            name: `subagents: ${SUBAGENTS.length} canonical agents`,
+            ok: missing.length === 0,
+            detail: missing.length === 0 ? `All ${SUBAGENTS.length} subagents available` : `Missing: ${missing.map((m) => m.id).join(', ')}`,
+            required: false,
+            remediation: missing.length === 0 ? undefined : 'Run only-one setup --combo only-one-setup --global',
+        },
+    ];
+}
+
+export function runArchiveLintChecks(cwd: string): CheckResult[] {
+    if (!existsSync(join(cwd, 'only-one', 'INDEX.md'))) return [];
+    const report = lintArchiveGraph(cwd);
+    const issues: string[] = [
+        ...report.orphanArchives.map((f) => `orphan:${f}`),
+        ...report.brokenLinks.map((l) => `broken:${l}`),
+        ...report.oversizedFiles.map((o) => `oversized:${o.file} (${o.bytes}B > ${o.limitBytes}B)`),
+    ];
+
+    return [
+        {
+            category: 'Archive Graph Lint',
+            name: 'only-one knowledge graph',
+            ok: report.valid,
+            detail: report.valid ? '0 orphans, 0 broken links, within size budget' : issues.join('; '),
+            required: false,
+            remediation: report.valid ? undefined : 'Run /only-one-clean to compress oversized docs and fix links',
+        },
+    ];
+}
+
+export async function runSecurityAuditChecks(cwd: string): Promise<CheckResult[]> {
+    const results: CheckResult[] = [];
+    const scanFiles: string[] = [
+        join(cwd, 'mcp.json'),
+        join(cwd, '.claude', 'settings.json'),
+        join(cwd, '.gemini', 'hooks.json'),
+    ];
+
+    for (const ruleDir of [join(cwd, '.agents', 'rules'), join(cwd, 'only-one', 'rules')]) {
+        if (existsSync(ruleDir)) {
+            for (const f of readdirSync(ruleDir).filter((name) => name.endsWith('.md'))) {
+                scanFiles.push(join(ruleDir, f));
+            }
+        }
+    }
+
+    let leaksFound = 0;
+    for (const filePath of scanFiles) {
+        if (!existsSync(filePath)) continue;
+        const content = await readFile(filePath, 'utf-8');
+        const lines = content.split(/\r?\n/);
+        for (let i = 0; i < lines.length; i += 1) {
+            const line = lines[i];
+            if (PLACEHOLDER_RE.test(line)) continue;
+            for (const pattern of SECRET_PATTERNS) {
+                pattern.regex.lastIndex = 0;
+                const match = pattern.regex.exec(line);
+                if (!match) continue;
+                leaksFound += 1;
+                results.push({
+                    category: 'Security Audit',
+                    name: `secret-scan: ${pattern.label}`,
+                    ok: false,
+                    detail: `Potential leak (${redactToken(match[0])}) at ${filePath}:${i + 1}`,
+                    required: true,
+                    remediation: 'Replace plaintext secret with an environment variable reference (e.g. ${ENV_VAR})',
+                });
+            }
+        }
+    }
+
+    if (leaksFound === 0) {
+        results.push({
+            category: 'Security Audit',
+            name: 'secret-scan: workspace configs & rules',
+            ok: true,
+            detail: 'No plaintext secrets detected',
+            required: false,
+        });
+    }
+
+    return results;
+}
```

---

### 6. [MODIFY] src/core/doctor/types.ts
- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2`
- **Depends On**: `2`
- **Context**: Bổ sung tùy chọn `security`, `json`, và `cwd` cho `RunDoctorOptions` và `DoctorCommandOptions`.
- **Target Symbols / AST Seams**: `RunDoctorOptions`, `DoctorCommandOptions`
- **Invariants**: Giữ tương thích ngược toàn bộ field hiện có.

- [x] Thêm `cwd?: string` và `security?: boolean` vào `RunDoctorOptions`.
- [x] Thêm `security?: boolean` và `json?: boolean` vào `DoctorCommandOptions`.

```diff
--- a/src/core/doctor/types.ts
+++ b/src/core/doctor/types.ts
@@ -7,6 +7,8 @@
 
 export interface RunDoctorOptions {
     targetEditorId?: string;
+    cwd?: string;
+    security?: boolean;
 }
 
 export interface InstallResult {
@@ -26,6 +28,8 @@
     noInstall?: boolean;
     installMissing?: boolean;
     printInstallScript?: boolean;
+    security?: boolean;
+    json?: boolean;
 }
```

---

### 7. [MODIFY] src/commands/doctor/actions/step-1-run-checks.ts
- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2`
- **Depends On**: `5, 6`
- **Context**: Tích hợp 5 nhóm kiểm tra Agent Health & Security Audit vào `runDoctorChecksStep` và cập nhật chuỗi remediation cũ từ `only-one rule` sang `only-one setup`.
- **Target Symbols / AST Seams**: `runDoctorChecksStep`
- **Invariants**: Sử dụng `options.cwd || process.cwd()` để test cách ly trên thư mục tạm chính xác; không phá vỡ các check `git`/`node` hiện có.

- [x] Gọi `runSkillsHealthChecks`, `runHooksHealthChecks`, `runSubagentsHealthChecks`, `runArchiveLintChecks`, và `runSecurityAuditChecks` trong `runDoctorChecksStep`.
- [x] Cập nhật remediation `only-one rule` → `only-one setup --rule`.

```diff
--- a/src/commands/doctor/actions/step-1-run-checks.ts
+++ b/src/commands/doctor/actions/step-1-run-checks.ts
@@ -10,6 +10,13 @@
 import { VS_LIBRARY } from '@assets/vs/index.js';
 
 import { checkGit, checkNode, type CheckResult } from '@/core/doctor/checks.js';
+import {
+    runArchiveLintChecks,
+    runHooksHealthChecks,
+    runSecurityAuditChecks,
+    runSkillsHealthChecks,
+    runSubagentsHealthChecks,
+} from '@/core/doctor/security-audit.js';
 import type { RunDoctorOptions } from '@/core/doctor/types.js';
 import { findMcpIdeAdapter } from '@/core/mcp/index.js';
 import { getAllowedVsSettingsTargets } from '@/core/target-selection/index.js';
@@ -17,7 +24,7 @@
 
 export const runDoctorChecksStep = async (options: RunDoctorOptions = {}): Promise<CheckResult[]> => {
     const results: CheckResult[] = [];
-    const cwd = process.cwd();
+    const cwd = options.cwd || process.cwd();
 
     // 1. Môi trường: Node.js, npm, nvm, git
     const gitRes = await checkGit();
@@ -257,7 +264,7 @@
             ok: exists,
             detail: exists ? `.agents/rules/${ruleManifest.sourceFile}` : 'Missing',
             required: false,
-            remediation: exists ? undefined : `Install rule '${ruleManifest.id}' via only-one rule`,
+            remediation: exists ? undefined : `Install rule '${ruleManifest.id}' via only-one setup --rule ${ruleManifest.id}`,
         });
     }
 
@@ -290,5 +297,13 @@
         }
     }
 
+    // 7. Agent Ecosystem Health (Skills drift/frontmatter, 15 Hooks, Sub-agents, Archive Lint) & Security Audit
+    results.push(...(await runSkillsHealthChecks(cwd)));
+    results.push(...(await runHooksHealthChecks(cwd)));
+    results.push(...(await runSubagentsHealthChecks(cwd)));
+    results.push(...runArchiveLintChecks(cwd));
+    if (options.security !== false) {
+        results.push(...(await runSecurityAuditChecks(cwd)));
+    }
+
     return results.sort((a, b) => (a.ok === b.ok ? 0 : a.ok ? -1 : 1));
 };
```

---

### 8. [MODIFY] src/commands/doctor/actions/step-2-report-results.ts
- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2`
- **Depends On**: `2, 6`
- **Context**: Bổ sung chế độ xuất JSON (`json?: boolean`) cho `reportDoctorResultsStep` để `/only-one-doctor` phân tích kết quả deterministic.
- **Target Symbols / AST Seams**: `reportDoctorResultsStep`
- **Invariants**: Giữ nguyên format human-readable khi `json` là false/undefined; thiết lập `process.exitCode = 1` nếu có check `required && !ok`.

- [x] Thêm tham số `asJson = false` vào `reportDoctorResultsStep`.
- [x] Khi `asJson === true`, xuất 1 object JSON `{ ok, summary: { total, passed, failed, requiredFailed }, checks }`.

```diff
--- a/src/commands/doctor/actions/step-2-report-results.ts
+++ b/src/commands/doctor/actions/step-2-report-results.ts
@@ -2,8 +2,27 @@
 import { COLORS } from '@/constants/index.js';
 import type { CheckResult } from '@/core/doctor/checks.js';
 
-export const reportDoctorResultsStep = (deps: ProgramDeps, checks: CheckResult[]): void => {
-    let hasFailure = false;
+export const reportDoctorResultsStep = (deps: ProgramDeps, checks: CheckResult[], asJson = false): void => {
+    const requiredFailed = checks.filter((c) => !c.ok && c.required).length;
+    const hasFailure = requiredFailed > 0;
+
+    if (asJson) {
+        const passed = checks.filter((c) => c.ok).length;
+        const failed = checks.length - passed;
+        deps.stdout(
+            JSON.stringify(
+                {
+                    ok: !hasFailure,
+                    summary: { total: checks.length, passed, failed, requiredFailed },
+                    checks,
+                },
+                null,
+                2,
+            ),
+        );
+        if (hasFailure) process.exitCode = 1;
+        return;
+    }
 
     // Group items by category
     const categorized = checks.reduce<Record<string, CheckResult[]>>((acc, item) => {
@@ -26,10 +45,6 @@
             if (check.ok) {
                 deps.stdout(COLORS.success(`  ✓ ${check.name}: ${check.detail}`));
             } else {
-                if (check.required) {
-                    hasFailure = true;
-                }
-
                 deps.stdout(COLORS.error(`  ✗ ${check.name}: ${check.detail}`));
 
                 if (check.remediation) {
```

---

### 9. [MODIFY] src/commands/doctor/command.ts
- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2`
- **Depends On**: `7, 8`
- **Context**: Thêm cờ `--security` và `--json` cho `only-one doctor`, đồng thời tự động bypass prompt chọn IDE khi chạy non-interactive (`--json`, `--editor`, hoặc `!process.stdout.isTTY`).
- **Target Symbols / AST Seams**: `createDoctorCommand`
- **Invariants**: Không bao giờ treo TTY khi Agent gọi `only-one doctor --security --json`.

- [x] Thêm `.option('--security', ...)` và `.option('--json', ...)`.
- [x] Bypass `deps.prompts.select` khi `options.json` hoặc `!process.stdout.isTTY`.
- [x] Truyền `{ targetEditorId, cwd: deps.cwd, security: options.security }` vào `runDoctorChecksStep` và `Boolean(options.json)` vào `reportDoctorResultsStep`.

```diff
--- a/src/commands/doctor/command.ts
+++ b/src/commands/doctor/command.ts
@@ -9,19 +9,22 @@
 export function createDoctorCommand(deps: ProgramDeps): Command {
     return new Command('doctor')
-        .description('🩺 Check environment readiness, tools, IDE settings, and agent assets')
+        .description('🩺 Audit environment, agent health (skills/hooks/subagents/archives), and security')
         .option('-e, --editor <editor>', 'Target IDE editor (vscode, cursor, antigravity, all)')
+        .option('--security', 'Include plaintext secret & hook integrity security audit (enabled by default)', true)
+        .option('--json', 'Output structured JSON report without interactive prompts', false)
         .helpOption('-h, --help', 'display help for command')
         .addHelpText(
             'after',
             `\n${COLORS.cli.header('Examples:')}\n` +
                 `  ${COLORS.cli.command('$ only-one doctor')}\n` +
-                `  ${COLORS.cli.command('$ only-one doctor --editor cursor')}\n\n` +
+                `  ${COLORS.cli.command('$ only-one doctor --security --json')}\n` +
+                `  ${COLORS.cli.command('$ only-one doctor --editor all --json')}\n\n` +
                 `${COLORS.cli.header('Notes:')}\n` +
-                `  - ${COLORS.dim('Checks Node.js, npm, nvm, GitNexus, target IDE settings, MCP, skills, rules, ignore files, and extensions.')}`,
+                `  - ${COLORS.dim('Checks environment, IDE settings, MCP, skills drift, 15 hooks, subagents, archive lint, and plaintext secrets.')}`,
         )
         .action(async (options: DoctorCommandOptions) => {
             let targetEditorId = options.editor;
+            const nonInteractive = Boolean(options.json) || !process.stdout.isTTY;
 
-            if (!targetEditorId && deps.prompts?.select) {
+            if (!targetEditorId && !nonInteractive && deps.prompts?.select) {
                 const choices = [
                     ...getAllowedVsSettingsTargets().map((t) => ({ name: t.vs?.name || t.id, value: t.id })),
                     { name: 'Check All Supported IDEs', value: 'all' },
@@ -34,7 +37,11 @@
                 });
             }
 
-            const checks = await runDoctorChecksStep({ targetEditorId: targetEditorId || 'vscode' });
-            reportDoctorResultsStep(deps, checks);
+            const checks = await runDoctorChecksStep({
+                targetEditorId: targetEditorId || (nonInteractive ? 'all' : 'vscode'),
+                cwd: deps.cwd,
+                security: options.security,
+            });
+            reportDoctorResultsStep(deps, checks, Boolean(options.json));
         });
 }
```

---

### 10. [NEW] src/commands/setup/command.ts
- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2`
- **Depends On**: `1`
- **Context**: Tạo lệnh cài đặt & đồng bộ thống nhất `only-one setup` (Façade gom `init`, `combo`, `skill`, `rule`, `mcp`, `package`, `update`) hỗ trợ `--dry-run`, `--yes`, và `--json` để `/only-one-setup` thực thi Proposal-First Approval Gate.
- **Target Symbols / AST Seams**: `createSetupCommand`, `SetupCommandOptions`
- **Invariants**: Khi `--dry-run` được truyền, tuyệt đối không gọi bất kỳ mutator nào mà trả về Proposal JSON/Text; khi thực thi, ủy quyền sạch về các command handler đã kiểm thử.

- [x] Tạo `src/commands/setup/command.ts` định nghĩa `SetupCommandOptions` và `createSetupCommand(deps)`.
- [x] Tạo `src/commands/setup/index.ts` re-export `createSetupCommand` và types.

```diff
--- /dev/null
+++ b/src/commands/setup/command.ts
@@ -0,0 +1,134 @@
+import { Command } from 'commander';
+
+import type { ProgramDeps } from '@/cli/deps.js';
+import { createComboCommand } from '@/commands/combo/command.js';
+import { createInitCommand } from '@/commands/init/command.js';
+import { createMcpCommand } from '@/commands/mcp/command.js';
+import { createPackageCommand } from '@/commands/package/command.js';
+import { createRuleCommand } from '@/commands/rule/command.js';
+import { createSkillCommand } from '@/commands/skill/command.js';
+import { createUpdateCommand } from '@/commands/update/command.js';
+import { COLORS } from '@/constants/index.js';
+
+export interface SetupCommandOptions {
+    combo?: string;
+    skill?: string;
+    rule?: string;
+    mcp?: string;
+    package?: string;
+    configs?: string;
+    update?: boolean;
+    prune?: boolean;
+    tool?: string;
+    global?: boolean;
+    force?: boolean;
+    ignore?: boolean;
+    dryRun?: boolean;
+    yes?: boolean;
+    json?: boolean;
+}
+
+function splitCsv(value?: string): string[] {
+    return (value ?? '')
+        .split(',')
+        .map((s) => s.trim())
+        .filter(Boolean);
+}
+
+function resolveMode(options: SetupCommandOptions): { mode: string; targets: string[] } {
+    if (options.update) return { mode: 'update', targets: [] };
+    if (options.combo) return { mode: 'combo', targets: splitCsv(options.combo) };
+    if (options.skill) return { mode: 'skill', targets: splitCsv(options.skill) };
+    if (options.rule) return { mode: 'rule', targets: splitCsv(options.rule) };
+    if (options.mcp) return { mode: 'mcp', targets: splitCsv(options.mcp) };
+    if (options.package) return { mode: 'package', targets: splitCsv(options.package) };
+    if (options.configs) return { mode: 'configs', targets: splitCsv(options.configs) };
+    return { mode: 'init', targets: [] };
+}
+
+export function createSetupCommand(deps: ProgramDeps): Command {
+    return new Command('setup')
+        .description('🚀 Unified Agent-First setup, sync, and update for combos, skills, rules, MCPs, hooks, and packages')
+        .argument('[path]', 'Target project directory path (default: current directory)')
+        .option('--combo <names>', 'Comma-separated combo IDs (e.g. only-one-setup,backend-flow,frontend-flow)')
+        .option('--skill <names>', 'Comma-separated skill names to sync')
+        .option('--rule <names>', 'Comma-separated rule IDs to install')
+        .option('--mcp <names>', 'Comma-separated MCP server IDs to configure')
+        .option('--package <names>', 'Comma-separated dependency package IDs to install')
+        .option('--configs <names>', 'Comma-separated configuration template names to copy')
+        .option('--update', 'Refresh already-installed skills, rules, hooks, and combos', false)
+        .option('--prune', 'Remove orphaned assets when used with --update', false)
+        .option('--tool <ids>', 'Comma-separated target IDE/agent IDs (antigravity, claude, cursor, codex)')
+        .option('-g, --global', 'Apply globally to user IDE config directories (~/.only-one)', false)
+        .option('-f, --force', 'Overwrite existing assets without prompt', false)
+        .option('--no-ignore', 'Skip updating .gitignore')
+        .option('--dry-run', 'Preview exact setup proposal without modifying any files', false)
+        .option('-y, --yes', 'Confirm non-interactive execution for Agent automation', false)
+        .option('--json', 'Output machine-readable JSON proposal/result', false)
+        .helpOption('-h, --help', 'display help for command')
+        .addHelpText(
+            'after',
+            `\n${COLORS.cli.header('Examples:')}\n` +
+                `  ${COLORS.cli.command('$ only-one setup --combo only-one-setup --global --dry-run --json')}\n` +
+                `  ${COLORS.cli.command('$ only-one setup --combo backend-flow --tool claude,antigravity --yes')}\n` +
+                `  ${COLORS.cli.command('$ only-one setup --update --prune --global')}\n`,
+        )
+        .action(async (pathArg: string | undefined, options: SetupCommandOptions) => {
+            const { mode, targets } = resolveMode(options);
+            const tools = splitCsv(options.tool);
+            const scope = options.global ? 'global' : 'project';
+
+            const proposal = {
+                dryRun: Boolean(options.dryRun),
+                mode,
+                targets,
+                tools,
+                scope,
+                force: Boolean(options.force),
+                prune: Boolean(options.prune),
+                path: pathArg ?? deps.cwd ?? process.cwd(),
+            };
+
+            if (options.dryRun) {
+                if (options.json) {
+                    deps.stdout(JSON.stringify(proposal, null, 2));
+                } else {
+                    deps.stdout(`[DRY-RUN] mode=${mode} scope=${scope} targets=${targets.join(',') || '(default)'} tools=${tools.join(',') || '(auto)'}`);
+                }
+                return;
+            }
+
+            const effectiveDeps: ProgramDeps = options.yes || options.json ? { ...deps, prompts: undefined } : deps;
+            const commonFlags: string[] = [];
+            if (options.tool) commonFlags.push('--tool', options.tool);
+            if (options.global) commonFlags.push('--global');
+            if (options.force) commonFlags.push('--force');
+            if (options.ignore === false) commonFlags.push('--no-ignore');
+
+            if (mode === 'update') {
+                const args = ['node', 'update'];
+                if (pathArg) args.push(pathArg);
+                if (options.global) args.push('--global');
+                if (options.force) args.push('--force');
+                if (options.prune) args.push('--prune');
+                await createUpdateCommand(effectiveDeps).parseAsync(args);
+            } else if (mode === 'combo') {
+                const args = ['node', 'combo', pathArg ?? deps.cwd ?? process.cwd(), targets.join(','), ...commonFlags];
+                await createComboCommand(effectiveDeps).parseAsync(args);
+            } else if (mode === 'skill') {
+                const args = ['node', 'skill', pathArg ?? deps.cwd ?? process.cwd(), targets.join(','), ...commonFlags];
+                await createSkillCommand(effectiveDeps).parseAsync(args);
+            } else if (mode === 'rule') {
+                const args = ['node', 'rule', pathArg ?? deps.cwd ?? process.cwd(), targets.join(','), ...commonFlags];
+                await createRuleCommand(effectiveDeps).parseAsync(args);
+            } else if (mode === 'mcp') {
+                const args = ['node', 'mcp', targets.join(',')];
+                if (options.tool) args.push('--ide', options.tool);
+                await createMcpCommand(effectiveDeps).parseAsync(args);
+            } else if (mode === 'package') {
+                const args = ['node', 'package', pathArg ?? deps.cwd ?? process.cwd(), targets.join(',')];
+                if (options.tool) args.push('--target', options.tool);
+                await createPackageCommand(effectiveDeps).parseAsync(args);
+            } else if (mode === 'configs') {
+                const args = ['node', 'init', 'configs', pathArg ?? deps.cwd ?? process.cwd(), targets.join(',')];
+                await createInitCommand(effectiveDeps).parseAsync(args);
+            } else {
+                const args = ['node', 'init'];
+                if (pathArg) args.push(pathArg);
+                if (options.tool) args.push('--tool', options.tool);
+                await createInitCommand(effectiveDeps).parseAsync(args);
+            }
+
+            if (options.json) {
+                deps.stdout(JSON.stringify({ ok: true, executed: proposal }, null, 2));
+            }
+        });
+}
```

---

### 11. [NEW] src/commands/setup/index.ts
- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2`
- **Depends On**: `10`
- **Context**: Barrel export cho lệnh `setup`.
- **Target Symbols / AST Seams**: `createSetupCommand`, `SetupCommandOptions`
- **Invariants**: Đúng chuẩn ESM `.js` extension.

- [x] Export `createSetupCommand` và `SetupCommandOptions`.

```diff
--- /dev/null
+++ b/src/commands/setup/index.ts
@@ -0,0 +1,2 @@
+export { createSetupCommand } from './command.js';
+export type { SetupCommandOptions } from './command.js';
```

---

### 12. [DELETE] src/commands/structure-generate/command.ts
- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2`
- **Depends On**: `3`
- **Context**: Xóa toàn bộ thư mục `src/commands/structure-generate/` (lệnh lỗi thời). Giữ nguyên `src/core/structure/` vì các module khác (`agent/update.ts`, `prebuilt/`) vẫn dùng.
- **Target Symbols / AST Seams**: `createStructureGenerateCommand`
- **Invariants**: Không động tới `src/core/structure/`.

- [x] Xóa thư mục `src/commands/structure-generate/` (`command.ts`, `index.ts`, `types.ts`, `actions/*`).

```diff
--- a/src/commands/structure-generate/command.ts
+++ /dev/null
@@ -1,77 +0,0 @@
-// Entire src/commands/structure-generate/ directory removed
```

---

### 13. [DELETE] src/commands/workflow/command.ts
- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2`
- **Depends On**: `4`
- **Context**: Xóa toàn bộ thư mục `src/commands/workflow/` (lệnh `[DEPRECATED]` redirect sang skill).
- **Target Symbols / AST Seams**: `createWorkflowCommand`
- **Invariants**: Không còn file nào trong `src/commands/workflow/`.

- [x] Xóa thư mục `src/commands/workflow/` (`command.ts`, `index.ts`, `types.ts`).

```diff
--- a/src/commands/workflow/command.ts
+++ /dev/null
@@ -1,27 +0,0 @@
-// Entire src/commands/workflow/ directory removed
```

---

### 14. [MODIFY] src/commands/index.ts
- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2`
- **Depends On**: `11, 12, 13`
- **Context**: Cập nhật barrel export của `src/commands/index.ts`: thêm `createSetupCommand`, bỏ `createStructureGenerateCommand` và `createWorkflowCommand`.
- **Target Symbols / AST Seams**: `createSetupCommand`
- **Invariants**: Thứ tự export sạch, đúng lint rule `simple-import-sort`.

- [x] Thêm export `createSetupCommand` và `SetupCommandOptions`.
- [x] Gỡ bỏ export `createStructureGenerateCommand` và `createWorkflowCommand`.

```diff
--- a/src/commands/index.ts
+++ b/src/commands/index.ts
@@ -15,12 +15,10 @@
 export { createSettingVsCommand } from './setting-vs/index.js';
 export type * from './setting-vs/types.js';
+export { createSetupCommand } from './setup/index.js';
+export type * from './setup/index.js';
 export { createSkillCommand } from './skill/index.js';
 export type * from './skill/types.js';
-export { createStructureGenerateCommand } from './structure-generate/index.js';
-export type * from './structure-generate/types.js';
 export { createTuiCommand } from './tui/index.js';
 export { createUpdateCommand } from './update/index.js';
 export type * from './update/types.js';
-export { createWorkflowCommand } from './workflow/index.js';
-export type * from './workflow/types.js';
```

---

### 15. [MODIFY] src/cli/index.ts
- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2`
- **Depends On**: `9, 14`
- **Context**: Tinh gọn bề mặt CLI hiển thị còn đúng 6 lệnh (`setup`, `doctor`, `tui`, `extensions-vs`, `setting-vs`, `git`); gắn `{ hidden: true }` cho 7 lệnh cài đặt cũ để giữ tương thích ngược; xóa hẳn `structure-generate` và `workflow`.
- **Target Symbols / AST Seams**: `createProgram`
- **Invariants**: `only-one --help` chỉ hiển thị 6 lệnh sạch và ví dụ cập nhật theo `only-one setup` + `only-one doctor`.

- [x] Import `createSetupCommand`; xóa import `createStructureGenerateCommand` và `createWorkflowCommand`.
- [x] Đăng ký `setup`, `doctor`, `tui`, `setting-vs`, `extensions-vs`, `git` là lệnh công khai; đăng ký `init`, `combo`, `skill`, `rule`, `mcp`, `package`, `update` với `{ hidden: true }`.
- [x] Cập nhật block `Examples:` trên root help.

```diff
--- a/src/cli/index.ts
+++ b/src/cli/index.ts
@@ -12,11 +12,10 @@
     createPackageCommand,
     createRuleCommand,
     createSettingVsCommand,
+    createSetupCommand,
     createSkillCommand,
-    createStructureGenerateCommand,
     createTuiCommand,
     createUpdateCommand,
-    createWorkflowCommand,
 } from '@/commands/index.js';
 import { COLORS, VERSION } from '@/constants/index.js';
 
@@ -62,43 +61,32 @@
         .addHelpText(
             'after',
             `\n${COLORS.cli.header('Examples:')}\n` +
-                `  ${COLORS.cli.command('$ only-one init')}                             # Initialize project workspace configs & templates\n` +
-                `  ${COLORS.cli.command('$ only-one init --step skills --yes')}          # Initialize skills step non-interactively\n` +
-                `  ${COLORS.cli.command('$ only-one combo only-one-flow')}              # Install pre-defined tool, package, & skill combos\n` +
-                `  ${COLORS.cli.command('$ only-one skill --tool cursor')}               # Manage/sync custom agent skills for Cursor\n` +
-                `  ${COLORS.cli.command('$ only-one workflow --tool cursor')}            # Manage/sync custom agent workflows for Cursor\n` +
-                `  ${COLORS.cli.command('$ only-one rule')}                              # Manage and copy persistent agent rules\n` +
-                `  ${COLORS.cli.command('$ only-one mcp github,postgres')}               # Configure global Model Context Protocol servers\n` +
-                `  ${COLORS.cli.command('$ only-one package ui-ux-pro-max-cli')}         # Install specialized CLI packages and skill sets\n` +
+                `  ${COLORS.cli.command('$ only-one setup --combo only-one-setup')}     # Unified Agent-First setup for combos, skills, rules, MCPs, hooks\n` +
+                `  ${COLORS.cli.command('$ only-one setup --update --global')}          # Refresh globally installed agent assets\n` +
+                `  ${COLORS.cli.command('$ only-one doctor --security --json')}         # Audit agent health (skills/hooks/archives) and secrets\n` +
+                `  ${COLORS.cli.command('$ only-one tui')}                               # Launch interactive Terminal UI dashboard\n` +
                 `  ${COLORS.cli.command('$ only-one git --snippets nvm,git-alias')}      # Sync shell profiles (.bashrc/.zshrc) and aliases\n` +
-                `  ${COLORS.cli.command('$ only-one structure-generate')}                # Scaffold structural blueprint files for agents\n` +
                 `  ${COLORS.cli.command('$ only-one setting-vs --editors cursor')}       # Sync and merge supported editor settings\n` +
-                `  ${COLORS.cli.command('$ only-one extensions-vs')}                     # Sync and merge supported editor extensions\n` +
-                `  ${COLORS.cli.command('$ only-one doctor')}                            # Verify git and Node.js environment readiness\n` +
-                `  ${COLORS.cli.command('$ only-one update')}                            # Refresh installed agent skills/templates\n` +
-                `  ${COLORS.cli.command('$ only-one tui')}                               # Launch interactive Terminal UI dashboard\n\n` +
+                `  ${COLORS.cli.command('$ only-one extensions-vs')}                     # Sync and merge supported editor extensions\n\n` +
                 `${COLORS.cli.header('Notes:')}\n` +
                 `  - Run ${COLORS.cli.command('only-one <command> --help')} for detailed option descriptions on each command.`,
         );
 
-    /* ═══════════════════════════════════════════════════════════════════
-     * SETUP & AGENTS — project config and Cursor workflow artifacts
-     * ═══════════════════════════════════════════════════════════════════ */
-    program.addCommand(createInitCommand(deps));
-    program.addCommand(createSkillCommand(deps));
-    program.addCommand(createWorkflowCommand(deps));
-    program.addCommand(createRuleCommand(deps));
-    program.addCommand(createMcpCommand(deps));
-    program.addCommand(createComboCommand(deps));
-    program.addCommand(createPackageCommand(deps));
-    program.addCommand(createStructureGenerateCommand(deps));
-
-    program.addCommand(createUpdateCommand(deps));
-
+    /* Visible Agent-First CLI Surface (6 commands) */
+    program.addCommand(createSetupCommand(deps));
+    program.addCommand(createDoctorCommand(deps));
     program.addCommand(createTuiCommand(deps));
-    program.addCommand(createDoctorCommand(deps));
     program.addCommand(createSettingVsCommand(deps));
     program.addCommand(createExtensionsVsCommand(deps));
     program.addCommand(createGitCommand(deps));
 
+    /* Hidden backward-compatible aliases for legacy scripts/tests */
+    program.addCommand(createInitCommand(deps), { hidden: true });
+    program.addCommand(createComboCommand(deps), { hidden: true });
+    program.addCommand(createSkillCommand(deps), { hidden: true });
+    program.addCommand(createRuleCommand(deps), { hidden: true });
+    program.addCommand(createMcpCommand(deps), { hidden: true });
+    program.addCommand(createPackageCommand(deps), { hidden: true });
+    program.addCommand(createUpdateCommand(deps), { hidden: true });
+
     configureCommandHelp(program);
```

---

### 16. [NEW] assets/agents/skills/only-one-setup/SKILL.md
- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: `3`
- **Depends On**: `15`
- **Context**: Tạo skill Agent-First `/only-one-setup` giúp người dùng cài đặt/cập nhật toàn bộ hệ thống qua chat với **Cổng Duyệt Đề Xuất bắt buộc (Proposal-First Approval Gate)**.
- **Target Symbols / AST Seams**: `only-one-setup` frontmatter, Proposal-First Approval Gate
- **Invariants**: Luôn chạy `only-one setup ... --dry-run --json` trước, trình bày Báo cáo Đề xuất và dừng chờ người dùng duyệt trước khi chạy lệnh ghi thay đổi (`--yes --json`).

- [x] Tạo `assets/agents/skills/only-one-setup/SKILL.md` đầy đủ frontmatter YAML và quy trình 3 bước (`Dry-Run` → `Proposal Gate` → `Execute`).

```diff
--- /dev/null
+++ b/assets/agents/skills/only-one-setup/SKILL.md
@@ -0,0 +1,45 @@
+---
+name: only-one-setup
+description: Agent-First unified setup skill for installing, syncing, and updating combos, skills, rules, MCPs, hooks, and packages with a mandatory proposal approval gate.
+---
+
+# Only-One Setup (Agent-First Setup Manager)
+
+## Core Rule — Proposal-First Approval Gate (MANDATORY)
+- **NEVER** mutate workspace or global IDE files before presenting a Proposal Report and receiving explicit user approval.
+- Always invoke `only-one setup` with `--dry-run --json` first to inspect exact targets, tools, and scope.
+
+## Step-by-Step Protocol
+
+### Step 1 — Understand Request & Dry-Run Proposal (Read-Only)
+1. Map the user's natural-language request to the unified CLI flags:
+   - Universal core flow: `--combo only-one-setup`
+   - Stack combos: `--combo backend-flow` (NestJS) or `--combo frontend-flow` (Next.js)
+   - Specific assets: `--skill <csv>`, `--rule <csv>`, `--mcp <csv>`, `--package <csv>`, `--configs <csv>`
+   - Refresh/prune existing assets: `--update [--prune]`
+   - Target IDEs & Scope: `--tool <antigravity,claude,cursor,codex>` and `--global` (if user-wide)
+2. Execute the read-only preview:
+   ```bash
+   npx only-one setup <flags> --dry-run --json
+   ```
+
+### Step 2 — Present Proposal Report & Wait for Approval
+Present a concise table to the user containing:
+- **Action / Mode** (`combo`, `skill`, `rule`, `mcp`, `package`, `update`)
+- **Targets** (exact IDs)
+- **Target IDEs & Scope** (`project` vs `global`)
+- **Exact Command** to be executed
+
+STOP and ask the user to confirm before running any mutating command.
+
+### Step 3 — Execute After Explicit User Approval
+1. Run the approved command non-interactively:
+   ```bash
+   npx only-one setup <approved-flags> --yes --json
+   ```
+2. Report the structured JSON outcome and recommend `/only-one-doctor` to verify ecosystem health.
```

---

### 17. [NEW] assets/agents/skills/only-one-doctor/SKILL.md
- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: `3`
- **Depends On**: `15`
- **Context**: Tạo skill Agent-First `/only-one-doctor` chạy kiểm tra sức khỏe (Skills drift, 15 Hooks, Sub-agents, Archive Lint) và Security Audit, đưa Báo cáo Đề xuất sửa lỗi trước và chỉ sửa sau khi người dùng duyệt.
- **Target Symbols / AST Seams**: `only-one-doctor` frontmatter, Proposal-First Approval Gate
- **Invariants**: Không bao giờ in nguyên văn secret; luôn chạy read-only audit trước và dừng chờ duyệt trước khi chạy lệnh remediation.

- [x] Tạo `assets/agents/skills/only-one-doctor/SKILL.md` đầy đủ frontmatter YAML và quy trình 3 bước (`Audit` → `Proposal Gate` → `Remediate`).

```diff
--- /dev/null
+++ b/assets/agents/skills/only-one-doctor/SKILL.md
@@ -0,0 +1,42 @@
+---
+name: only-one-doctor
+description: Agent-First health and security audit skill checking skills drift, 15 hooks, subagents, archive graph lint, and plaintext secrets with a mandatory remediation approval gate.
+---
+
+# Only-One Doctor (Agent Health & Security Auditor)
+
+## Core Rule — Proposal-First Approval Gate (MANDATORY)
+- Step 1 is strictly **read-only**.
+- **NEVER** auto-fix files, reinstall skills/hooks, or edit configs until the user explicitly approves the Remediation Proposal.
+- **NEVER** echo raw secret values; rely on redacted output from `only-one doctor --security --json`.
+
+## Step-by-Step Protocol
+
+### Step 1 — Run Read-Only Health & Security Audit
+Execute:
+```bash
+npx only-one doctor --security --json
+```
+Parse `summary` and `checks` grouped by category:
+- **Security Audit**: Plaintext secret leaks (HIGHEST PRIORITY).
+- **Agent Skills**: Missing `SKILL.md`, invalid frontmatter, version drift.
+- **Hooks Health**: Missing dispatchers, `lib/session-memory.mjs`, or missing canonical Hook IDs (15 total).
+- **Sub-agents Health**: Missing canonical subagent definitions.
+- **Archive Graph Lint**: Orphan archives, broken links, oversized `INDEX.md` (> 2.5 KB) or `archives/*.md` (> 10 KB).
+
+### Step 2 — Present Report & Remediation Proposal (STOP & WAIT)
+Summarize passed/failed counts and list each failing check with its proposed fix:
+- Missing/drifted skills, hooks, or subagents → `only-one setup --update --force --yes` (or targeted `--combo`/`--skill`)
+- Oversized or broken archive docs → `/only-one-clean`
+- Plaintext secret leaks → Manual rotation + replace with `${ENV_VAR}` placeholder (never auto-delete credentials without confirmation)
+
+STOP and ask the user which proposed fixes to apply.
+
+### Step 3 — Apply Approved Fixes & Re-Verify
+1. Execute ONLY the fixes approved by the user.
+2. Re-run `npx only-one doctor --security --json` and report the updated pass/fail summary.
```

---

### 18. [MODIFY] assets/agents/skills/index.ts
- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: `3`
- **Depends On**: `16, 17`
- **Context**: Đăng ký `only-one-setup` (`0.0.1`) và `only-one-doctor` (`0.0.1`) trong `SKILLS` manifest.
- **Target Symbols / AST Seams**: `SKILLS`
- **Invariants**: `name` khớp chính xác tên thư mục trong `assets/agents/skills/`.

- [x] Thêm 2 entry `only-one-setup` và `only-one-doctor` vào `SKILLS`.

```diff
--- a/assets/agents/skills/index.ts
+++ b/assets/agents/skills/index.ts
@@ -379,4 +379,18 @@
         sourceType: 'local',
         requiredSkills: ['i-have-adhd', 'karpathy-ste100-discipline'],
     },
+    {
+        name: 'only-one-setup',
+        version: '0.0.1',
+        description: 'Agent-First unified setup skill with mandatory proposal approval gate before mutating workspace or global IDE configs.',
+        sourceType: 'local',
+        requiredSkills: ['i-have-adhd'],
+    },
+    {
+        name: 'only-one-doctor',
+        version: '0.0.1',
+        description: 'Agent-First health and security auditor checking skills drift, 15 hooks, subagents, archive lint, and redacted secret leaks.',
+        sourceType: 'local',
+        requiredSkills: ['i-have-adhd'],
+    },
 ];
```

---

### 19. [MODIFY] assets/agents/combos/index.ts
- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: `3`
- **Depends On**: `18`
- **Context**: Đổi tên combo `only-one-flow` → `only-one-setup`, bump version lên `0.0.23`, và bổ sung 2 skill `only-one-setup`, `only-one-doctor`.
- **Target Symbols / AST Seams**: `COMBOS`
- **Invariants**: Toàn bộ skill/rule/subagent/mcp tham chiếu trong combo tồn tại trong registry tương ứng.

- [x] Đổi `id: 'only-one-flow'` → `id: 'only-one-setup'` và `version: '0.0.22'` → `version: '0.0.23'`.
- [x] Thêm `'only-one-setup'` và `'only-one-doctor'` vào mảng `skills`.

```diff
--- a/assets/agents/combos/index.ts
+++ b/assets/agents/combos/index.ts
@@ -25,10 +25,10 @@
         subagents: ['api-tester', 'terminal-runner', 'codebase-scout'],
     },
     {
-        id: 'only-one-flow',
-        version: '0.0.22',
-        name: 'Only One Universal Flow Setup',
+        id: 'only-one-setup',
+        version: '0.0.23',
+        name: 'Only One Universal Setup',
         description:
             'Stack-agnostic end-to-end SDLC and MCP toolkit: Ideation, dual-layer planning, quality gates, security, testing, review, and PR automation',
         scope: 'global',
@@ -77,6 +77,8 @@
             'only-one-evolve',
             'only-one-pr-git',
             'only-one-publish',
+            'only-one-setup',
+            'only-one-doctor',
         ],
         rules: ['context-and-tools', 'execution-terminal', 'karpathy-ste100-discipline'],
         hooks: ['pre-tool-dispatcher', 'post-stop-dispatcher'],
```

---

### 20. [MODIFY] test/commands/global-commands.test.ts
- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `3`
- **Depends On**: `14, 19`
- **Context**: Cập nhật `global-commands.test.ts` sau khi xóa `createWorkflowCommand` và đổi tên combo `only-one-flow` → `only-one-setup`.
- **Target Symbols / AST Seams**: `createComboCommand`, `createSkillCommand`, `createUpdateCommand`
- **Invariants**: Không còn import `createWorkflowCommand`; mọi test global install/update đều pass với `only-one-setup`.

- [x] Gỡ import và test case `createWorkflowCommand` (dùng `createSkillCommand` để preinstall trong test `update --global`).
- [x] Đổi `only-one-flow` → `only-one-setup`.

```diff
--- a/test/commands/global-commands.test.ts
+++ b/test/commands/global-commands.test.ts
@@ -10,7 +10,6 @@
 import { createRuleCommand } from '@/commands/rule/command.js';
 import { createSkillCommand } from '@/commands/skill/command.js';
 import { createUpdateCommand } from '@/commands/update/command.js';
-import { createWorkflowCommand } from '@/commands/workflow/command.js';
 import { readInstalledLockfile } from '@/core/assets/lockfile.js';
 
 describe('Global Installation Support (--global)', () => {
@@ -79,25 +78,6 @@
         expect(existsSync(join(tempHome, '.gitignore'))).toBe(false);
     });
 
-    it('redirects workflow install globally into skills in simulated user home directory', async () => {
-        const logs: string[] = [];
-        const deps: Partial<ProgramDeps> = {
-            stdout: (msg) => logs.push(msg),
-            cwd: tempHome,
-        };
-
-        const cmd = createWorkflowCommand(deps as ProgramDeps);
-        await cmd.parseAsync(['node', 'test', tempHome, 'only-one-idea', '--tool', 'antigravity', '--global']);
-
-        const skillDest = join(tempHome, '.gemini/config/skills/only-one-idea/SKILL.md');
-        expect(existsSync(skillDest)).toBe(true);
-
-        const lock = await readInstalledLockfile(tempHome, true);
-        expect(lock.installed.skills?.['only-one-idea']).toBeDefined();
-        expect(logs.some((msg) => msg.includes('[DEPRECATED]'))).toBe(true);
-        expect(existsSync(join(tempHome, '.gitignore'))).toBe(false);
-    });
-
     it('installs rules globally into simulated user home directory', async () => {
         const logs: string[] = [];
         const deps: Partial<ProgramDeps> = {
@@ -124,7 +104,7 @@
         };
 
         const cmd = createComboCommand(deps as ProgramDeps);
-        await cmd.parseAsync(['node', 'test', tempHome, 'only-one-flow', '--tool', 'antigravity', '--global']);
+        await cmd.parseAsync(['node', 'test', tempHome, 'only-one-setup', '--tool', 'antigravity', '--global']);
 
         expect(existsSync(join(tempHome, '.gemini/config/skills/only-one-pr-git/SKILL.md'))).toBe(true);
         expect(existsSync(join(tempHome, '.gemini/config/workflows'))).toBe(false);
@@ -133,7 +113,7 @@
         expect(existsSync(join(tempHome, '.agents'))).toBe(false);
 
         const lock = await readInstalledLockfile(tempHome, true);
-        expect(lock.installed.combos?.['only-one-flow']).toBeDefined();
+        expect(lock.installed.combos?.['only-one-setup']).toBeDefined();
         expect(existsSync(join(tempHome, '.gitignore'))).toBe(false);
     });
 
@@ -144,9 +124,9 @@
             cwd: tempHome,
         };
 
-        // Preinstall a workflow globally
-        const wfCmd = createWorkflowCommand(deps as ProgramDeps);
-        await wfCmd.parseAsync(['node', 'test', tempHome, 'only-one-idea', '--tool', 'antigravity', '--global']);
+        // Preinstall a skill globally
+        const skillCmd = createSkillCommand(deps as ProgramDeps);
+        await skillCmd.parseAsync(['node', 'test', tempHome, 'only-one-idea', '--tool', 'antigravity', '--global']);
 
         // Run update globally
         const updateCmd = createUpdateCommand(deps as ProgramDeps);
```

---

### 21. [MODIFY] test/combo/installComboSubagents.test.ts
- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `3`
- **Depends On**: `19`
- **Context**: Đồng bộ tên combo `only-one-flow` → `only-one-setup`.
- **Target Symbols / AST Seams**: `COMBOS`
- **Invariants**: Giữ nguyên assertion kiểm tra đủ 6 subagents.

- [x] Đổi `only-one-flow` → `only-one-setup`.

```diff
--- a/test/combo/installComboSubagents.test.ts
+++ b/test/combo/installComboSubagents.test.ts
@@ -31,8 +31,8 @@
     });
 
     describe('COMBOS manifest subagents configuration', () => {
-        it('should include all 6 subagents in only-one-flow', () => {
-            const universalCombo = COMBOS.find((c) => c.id === 'only-one-flow');
+        it('should include all 6 subagents in only-one-setup', () => {
+            const universalCombo = COMBOS.find((c) => c.id === 'only-one-setup');
             expect(universalCombo).toBeDefined();
             expect(universalCombo?.subagents).toEqual(
                 expect.arrayContaining([
```

---

### 22. [MODIFY] test/combo/smartOverwriteSync.test.ts
- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `3`
- **Depends On**: `19`
- **Context**: Đồng bộ tên combo `only-one-flow` → `only-one-setup` và version `0.0.23`.
- **Target Symbols / AST Seams**: `COMBOS`
- **Invariants**: Giữ nguyên assertion kiểm tra core rules.

- [x] Đổi `only-one-flow` → `only-one-setup` và `0.0.22` → `0.0.23`.

```diff
--- a/test/combo/smartOverwriteSync.test.ts
+++ b/test/combo/smartOverwriteSync.test.ts
@@ -123,11 +123,11 @@
         });
     });
 
-    it('should declare core rules in only-one-flow combo manifest and bump version to 0.0.22', () => {
-        const combo = COMBOS.find((c) => c.id === 'only-one-flow');
+    it('should declare core rules in only-one-setup combo manifest and bump version to 0.0.23', () => {
+        const combo = COMBOS.find((c) => c.id === 'only-one-setup');
 
         expect(combo).toBeDefined();
-        expect(combo?.version).toBe('0.0.22');
+        expect(combo?.version).toBe('0.0.23');
         expect(combo?.rules).toBeDefined();
         expect(combo?.rules).toContain('context-and-tools');
         expect(combo?.rules).toContain('execution-terminal');
```

---

### 23. [MODIFY] test/core/combo.test.ts
- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `3`
- **Depends On**: `19`
- **Context**: Đồng bộ tên combo `only-one-flow` → `only-one-setup` trong combo registry tests.
- **Target Symbols / AST Seams**: `COMBOS`, `buildComboDependencyPlan`
- **Invariants**: Kiểm tra combo `only-one-setup` chứa `only-one-setup` và `only-one-doctor`.

- [x] Đổi `only-one-flow` → `only-one-setup` tại 2 test cases.

```diff
--- a/test/core/combo.test.ts
+++ b/test/core/combo.test.ts
@@ -116,8 +116,8 @@
     });
 
     it('registers strictly 3 modular combos', () => {
-        expect(COMBOS.map(({ id }) => id).sort()).toEqual(['backend-flow', 'frontend-flow', 'only-one-flow']);
-        const combo = COMBOS.find(({ id }) => id === 'only-one-flow');
+        expect(COMBOS.map(({ id }) => id).sort()).toEqual(['backend-flow', 'frontend-flow', 'only-one-setup']);
+        const combo = COMBOS.find(({ id }) => id === 'only-one-setup');
         expect(combo?.skills).toContain('i-have-adhd');
     });
 
@@ -158,8 +158,8 @@
         }
     });
 
-    it('only-one-flow resolves all 10 SDLC skills, thinking skills, and 5 core MCP tools', () => {
-        const combo = COMBOS.find(({ id }) => id === 'only-one-flow');
+    it('only-one-setup resolves all SDLC skills, agent-first setup/doctor skills, and 5 core MCP tools', () => {
+        const combo = COMBOS.find(({ id }) => id === 'only-one-setup');
         expect(combo).toBeDefined();
 
         if (!combo) return;
```

---

### 24. [MODIFY] test/packages/doubtDrivenDevelopmentPackage.test.ts
- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `3`
- **Depends On**: `19`
- **Context**: Đồng bộ tên combo `only-one-flow` → `only-one-setup` và version `0.0.23`.
- **Target Symbols / AST Seams**: `COMBOS`
- **Invariants**: Giữ nguyên assertion kiểm tra `doubt-driven-development`.

- [x] Đổi `only-one-flow` → `only-one-setup` và `0.0.22` → `0.0.23`.

```diff
--- a/test/packages/doubtDrivenDevelopmentPackage.test.ts
+++ b/test/packages/doubtDrivenDevelopmentPackage.test.ts
@@ -20,11 +20,11 @@
         }
     });
 
-    it('should include doubt-driven-development in only-one-flow combo packages', () => {
-        const combo = COMBOS.find((c) => c.id === 'only-one-flow');
+    it('should include doubt-driven-development in only-one-setup combo packages', () => {
+        const combo = COMBOS.find((c) => c.id === 'only-one-setup');
 
         expect(combo).toBeDefined();
-        expect(combo?.version).toBe('0.0.22');
+        expect(combo?.version).toBe('0.0.23');
         expect(combo?.packages).toContain('doubt-driven-development');
     });
```

---

## Section 3. Test Cases & Verification Matrix

### 3.1. Automated Unit & Integration Matrix (BDD)

| Test ID | Scenario | Given | When | Then | Target Test Command |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-01` | Clean CLI Surface | Root `createProgram()` khởi tạo | Kiểm tra danh sách lệnh visible và toàn bộ `commands` | Chỉ hiện 6 lệnh (`setup`, `doctor`, `tui`, `extensions-vs`, `setting-vs`, `git`); không còn `structure-generate` và `workflow` | `npx vitest run test/commands/setup/setup.test.ts` |
| `TC-02` | Setup Dry-Run Proposal | Thư mục dự án trống | Chạy `only-one setup --combo only-one-setup --tool antigravity --dry-run --json` | Trả về JSON proposal hợp lệ; không tạo `.agents/` hay `installed.json` | `npx vitest run test/commands/setup/setup.test.ts` |
| `TC-03` | Doctor Secret Redaction | `mcp.json` chứa GitHub PAT plaintext | Chạy `runSecurityAuditChecks(tempDir)` | Trả về check fail `required: true` chứa `ghp_***` và **không** chứa raw token | `npx vitest run test/commands/doctor/doctor-security-health.test.ts` |
| `TC-04` | Doctor Placeholder Tolerance | `mcp.json` chứa `${OPENAI_API_KEY}` và `sk-your-api-key-placeholder` | Chạy `runSecurityAuditChecks(tempDir)` | 0 lỗi `secret-scan` | `npx vitest run test/commands/doctor/doctor-security-health.test.ts` |
| `TC-05` | Doctor Non-TTY JSON | `deps.prompts.select` được mock | Chạy `only-one doctor --security --json` | `select` không bị gọi; output là JSON hợp lệ có `summary` và `Security Audit` | `npx vitest run test/commands/doctor/doctor-security-health.test.ts` |
| `TC-06` | Combo Rename Parity | `COMBOS` manifest đã đổi sang `only-one-setup` | Chạy combo & global command test suite | Tất cả test pass, `validateComboManifestReferences` không ném lỗi | `npx vitest run test/combo test/core/combo.test.ts test/commands/global-commands.test.ts test/packages/doubtDrivenDevelopmentPackage.test.ts` |

### 3.2. Runtime Sanity & Trial Execution Steps

#### Trial 1: [CLI] Verify Clean Help Output & Dry-Run Setup Proposal
- **Command**: `npx tsx src/index.ts --help && npx tsx src/index.ts setup --combo only-one-setup --dry-run --json`
- **Expected Exit Code**: `0`
- **Expected Output Pattern**: Help chỉ liệt kê `setup`, `doctor`, `tui`, `extensions-vs`, `setting-vs`, `git`; không có `structure-generate`/`workflow`; block JSON có `"dryRun": true` và `"targets": ["only-one-setup"]`.
- **Timeout**: `15s`

#### Trial 2: [CLI] Verify Doctor Health & Security JSON Audit
- **Command**: `npx tsx src/index.ts doctor --security --json`
- **Expected Exit Code**: `0` (hoặc `1` nếu phát hiện secret thật)
- **Expected Output Pattern**: JSON hợp lệ chứa `summary.total`, `Hooks Health`, `Sub-agents Health`, `Archive Graph Lint`, `Security Audit`.
- **Timeout**: `15s`

#### Trial 3: [CLI] Full Test Suite & Build Gate
- **Command**: `npm test && npm run build`
- **Expected Exit Code**: `0`
- **Expected Output Pattern**: Toàn bộ Vitest test pass, `prettier --check`, `eslint`, và `tsc` pass 0 errors.
- **Timeout**: `120s`

---

## Section 4. Execution Checklist & Progress

### Wave 1 — QA (Test-First Red Gate)
- [x] **Task 1**: `[NEW] test/commands/setup/setup.test.ts`
- [x] **Task 2**: `[NEW] test/commands/doctor/doctor-security-health.test.ts`
- [x] **Task 3**: `[DELETE] test/commands/structure/structure.test.ts`
- [x] **Task 4**: `[DELETE] test/commands/workflow.test.ts`

### Wave 2 — Dev (Core Security Audit, Doctor Upgrade & Unified Setup CLI)
- [x] **Task 5**: `[NEW] src/core/doctor/security-audit.ts`
- [x] **Task 6**: `[MODIFY] src/core/doctor/types.ts`
- [x] **Task 7**: `[MODIFY] src/commands/doctor/actions/step-1-run-checks.ts`
- [x] **Task 8**: `[MODIFY] src/commands/doctor/actions/step-2-report-results.ts`
- [x] **Task 9**: `[MODIFY] src/commands/doctor/command.ts`
- [x] **Task 10**: `[NEW] src/commands/setup/command.ts`
- [x] **Task 11**: `[NEW] src/commands/setup/index.ts`
- [x] **Task 12**: `[DELETE] src/commands/structure-generate/command.ts`
- [x] **Task 13**: `[DELETE] src/commands/workflow/command.ts`
- [x] **Task 14**: `[MODIFY] src/commands/index.ts`
- [x] **Task 15**: `[MODIFY] src/cli/index.ts`

### Wave 3 — Assets, Skills & Combo Rename Sync
- [x] **Task 16**: `[NEW] assets/agents/skills/only-one-setup/SKILL.md`
- [x] **Task 17**: `[NEW] assets/agents/skills/only-one-doctor/SKILL.md`
- [x] **Task 18**: `[MODIFY] assets/agents/skills/index.ts`
- [x] **Task 19**: `[MODIFY] assets/agents/combos/index.ts`
- [x] **Task 20**: `[MODIFY] test/commands/global-commands.test.ts`
- [x] **Task 21**: `[MODIFY] test/combo/installComboSubagents.test.ts`
- [x] **Task 22**: `[MODIFY] test/combo/smartOverwriteSync.test.ts`
- [x] **Task 23**: `[MODIFY] test/core/combo.test.ts`
- [x] **Task 24**: `[MODIFY] test/packages/doubtDrivenDevelopmentPackage.test.ts`
