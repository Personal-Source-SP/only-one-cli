---
status: done
slug: timestamp-tasks-and-docs-refresh
created_at: 2026-12-13T15:10:00.000Z
started_at: 2026-12-13
completed_at: 2026-12-13
pr_url: ~
branch: ~
---

# Implementation Plan: Timestamped Task Folders and CLI Docs Refresh

> **Nguồn tham chiếu (SSOT):** [concept.md](file:///d:/Sources/PERSONAL/only-one-cli/only-one/tasks/202612132206-timestamp-tasks-and-docs-refresh/concept.md)

## Section 1. Directory Structure Changes

```text
only-one-cli/
├── README.md                                                     # [MODIFY] Viết lại theo 5 lệnh CLI công khai, 3 Agent-First skills, 3 lean rules, 15 hooks, 6 subagents
├── CHANGELOG.md                                                  # [MODIFY] Thêm section [Unreleased] tổng hợp toàn bộ đợt nâng cấp sau 1.0.6
├── only-one/
│   └── rules/
│       └── core.md                                               # [MODIFY] Làm rõ CORE-001: tasks dùng YYYYMMDDHHmm-<slug>, archives giữ clean slug
├── assets/agents/skills/
│   ├── only-one-idea/
│   │   ├── SKILL.md                                              # [MODIFY] Cập nhật Artifact Contract sang only-one/tasks/YYYYMMDDHHmm-<slug>/concept.md
│   │   └── scripts/
│   │       └── scaffold-concept.ts                               # [MODIFY] Tự động gắn prefix YYYYMMDDHHmm- (chống double-prefix), giữ slug sạch trong frontmatter
│   └── only-one-clean/
│       └── scripts/
│           └── auto-archive.ts                                   # [MODIFY] Thêm sortTaskFoldersChronologically() sắp xếp timeline cũ -> mới khi archive
├── src/
│   ├── cli/
│   │   └── index.ts                                              # [MODIFY] Chuẩn hóa mô tả root --help theo 5 lệnh công khai + 3 Agent-First skills
│   └── commands/
│       ├── setup/command.ts                                      # [MODIFY] Bổ sung Notes gợi ý /only-one-agent-setup & --dry-run
│       ├── setting-vs/command.ts                                 # [MODIFY] Cập nhật mô tả đa IDE (VS Code, Cursor, Antigravity) & /only-one-ide-setup
│       └── extensions-vs/command.ts                              # [MODIFY] Cập nhật mô tả đa IDE (VS Code, Cursor, Antigravity) & /only-one-ide-setup
└── test/
    └── skills/
        └── task-timestamp-timeline.test.ts                       # [NEW] Test format YYYYMMDDHHmm-<slug>, chống double-prefix, và sort timeline trong auto-archive
```

---

## Section 1.5. Story Board

### Story 1: Timestamped Task Folders & Chronological Clean Timeline

```mermaid
flowchart LR
    S["scaffoldConcept('my-feature')"] --> F["only-one/tasks/YYYYMMDDHHmm-my-feature/concept.md"]
    F --> A["runAutoArchive() -> sortTaskFoldersChronologically()"]
    A --> O["Archive oldest -> newest in exact timeline order"]
```

```gherkin
Feature: Timestamped Task Folders and Chronological Archiving

  Scenario: Scaffold concept creates YYYYMMDDHHmm-prefixed folder without double-prefixing
    Given a clean workspace directory and fixed timestamp 2026-12-13 22:06
    When calling scaffoldConcept("my-feature") and scaffoldConcept("202612132206-my-feature")
    Then both resolve to "only-one/tasks/202612132206-my-feature/concept.md" with frontmatter "slug: my-feature"

  Scenario: Auto-archive processes completed tasks in chronological order
    Given multiple completed task folders including prefixed and legacy unprefixed folders
    When calling runAutoArchive(tempDir, true)
    Then tasks are returned strictly from oldest to newest timeline timestamp
```

### Story 2: Up-to-Date README, CHANGELOG & CLI Help

```mermaid
flowchart LR
    CLI["only-one --help (5 commands)"] --> Sync["README.md + CHANGELOG.md [Unreleased]"]
```

```gherkin
Feature: Accurate User Documentation and CLI Help

  Scenario: Root CLI help and README reflect the 5 public commands and 3 Agent-First skills
    Given the updated CLI help text, README.md, and CHANGELOG.md
    When inspecting help output and docs
    Then removed commands (workflow, structure-generate, tui, only-one-flow) are absent and Agent-First skills are documented
```

## Section 2. File Changes

### Luồng Xử lý Timeline & Đồng bộ Tài liệu (C4 Component)

```mermaid
flowchart TD
    subgraph "Task Lifecycle Timeline"
        T1["scaffold-concept.ts (formatTaskTimestamp -> YYYYMMDDHHmm)"]
        T2["auto-archive.ts (sortTaskFoldersChronologically)"]
        T3["only-one/rules/core.md (CORE-001)"]
    end

    subgraph "Public Docs & CLI Help"
        D1["src/cli/index.ts + setup/setting-vs/extensions-vs --help"]
        D2["README.md"]
        D3["CHANGELOG.md [Unreleased]"]
    end

    T1 --> T2
    T3 -.->|"Governs"| T1
    D1 --> D2
    D2 --> D3
```

---

### 1. [NEW] test/skills/task-timestamp-timeline.test.ts

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `1`
- **Depends On**: `none`
- **Context**: Tạo bộ test Test-First xác minh `scaffoldConcept()` tạo folder `YYYYMMDDHHmm-<slug>`, không gắn double-prefix, giữ `slug` sạch trong frontmatter, và `sortTaskFoldersChronologically()` / `runAutoArchive()` duyệt đúng thứ tự thời gian tăng dần.
- **Target Symbols / AST Seams**: `formatTaskTimestamp`, `scaffoldConcept`, `sortTaskFoldersChronologically`, `runAutoArchive`
- **Invariants**: Không phụ thuộc đồng hồ hệ thống (truyền `new Date(...)` cố định); chạy cách ly trong `os.tmpdir()`.

- [x] Viết test cho `formatTaskTimestamp()` và `scaffoldConcept()` (cả slug thường và slug đã có prefix 12 chữ số).
- [x] Viết test cho `sortTaskFoldersChronologically()` trộn folder có prefix `YYYYMMDDHHmm-` và folder legacy dựa trên `created_at`.

```diff
--- /dev/null
+++ b/test/skills/task-timestamp-timeline.test.ts
@@ -0,0 +1,68 @@
+import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
+import { tmpdir } from 'node:os';
+import { join } from 'node:path';
+
+import { afterEach, beforeEach, describe, expect, it } from 'vitest';
+
+import { runAutoArchive, sortTaskFoldersChronologically } from '../../assets/agents/skills/only-one-clean/scripts/auto-archive.js';
+import { formatTaskTimestamp, scaffoldConcept } from '../../assets/agents/skills/only-one-idea/scripts/scaffold-concept.js';
+
+describe('timestamped task folders (YYYYMMDDHHmm-<slug>) and chronological archiving', () => {
+    let tempDir: string;
+
+    beforeEach(() => {
+        tempDir = mkdtempSync(join(tmpdir(), 'only-one-timeline-test-'));
+    });
+
+    afterEach(() => {
+        rmSync(tempDir, { recursive: true, force: true });
+    });
+
+    it('prefixes YYYYMMDDHHmm- on scaffoldConcept and avoids double-prefixing', () => {
+        const fixedDate = new Date(2026, 11, 13, 22, 6, 0);
+        expect(formatTaskTimestamp(fixedDate)).toBe('202612132206');
+
+        const createdPath = scaffoldConcept('my-feature', 'My Feature', tempDir, fixedDate);
+        expect(createdPath).toBe(join(tempDir, 'only-one/tasks', '202612132206-my-feature', 'concept.md'));
+        expect(existsSync(createdPath)).toBe(true);
+
+        const content = readFileSync(createdPath, 'utf-8');
+        expect(content).toContain('slug: my-feature');
+
+        // Calling again with already-prefixed slug must not double-prefix
+        const idempotentPath = scaffoldConcept('202612132206-my-feature', 'My Feature', tempDir, fixedDate);
+        expect(idempotentPath).toBe(createdPath);
+    });
+
+    it('sorts task folders chronologically across prefixed and legacy folders in runAutoArchive', () => {
+        const tasksDir = join(tempDir, 'only-one/tasks');
+        const folders = ['202612132206-latest-task', 'legacy-mid-task', '202611010900-oldest-task'];
+
+        for (const folder of folders) {
+            mkdirSync(join(tasksDir, folder), { recursive: true });
+        }
+
+        writeFileSync(
+            join(tasksDir, '202612132206-latest-task', 'plan.md'),
+            '---\nstatus: done\nslug: latest-task\n---\n',
+            'utf-8',
+        );
+        writeFileSync(
+            join(tasksDir, 'legacy-mid-task', 'plan.md'),
+            '---\nstatus: done\nslug: legacy-mid-task\ncreated_at: 2026-12-01T10:00:00.000Z\n---\n',
+            'utf-8',
+        );
+        writeFileSync(
+            join(tasksDir, '202611010900-oldest-task', 'plan.md'),
+            '---\nstatus: done\nslug: oldest-task\n---\n',
+            'utf-8',
+        );
+
+        const sorted = sortTaskFoldersChronologically(tasksDir, folders);
+        expect(sorted).toEqual(['202611010900-oldest-task', 'legacy-mid-task', '202612132206-latest-task']);
+
+        const dryRunSummary = runAutoArchive(tempDir, true);
+        expect(dryRunSummary.map((r) => r.slug)).toEqual(['202611010900-oldest-task', 'legacy-mid-task', '202612132206-latest-task']);
+    });
+});
```

---

### 2. [MODIFY] assets/agents/skills/only-one-idea/scripts/scaffold-concept.ts

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2`
- **Depends On**: `1`
- **Context**: Nâng cấp `scaffoldConcept()` để tự động gắn prefix `YYYYMMDDHHmm-`, chống double-prefix bằng regex `/^(\d{12})-(.+)$/`, và lưu `cleanSlug` vào trường `slug:` trong frontmatter.
- **Target Symbols / AST Seams**: `formatTaskTimestamp`, `scaffoldConcept`
- **Invariants**: Giữ tương thích CLI `npx tsx .../scaffold-concept.ts <slug> [Title]`; nhận thêm `now = new Date()` cho test deterministic.

- [x] Export hàm `formatTaskTimestamp(date = new Date()): string`.
- [x] Cập nhật `scaffoldConcept(slug, title?, baseDir?, now?)` tạo folder `YYYYMMDDHHmm-<cleanSlug>` và ghi `slug: <cleanSlug>`.

```diff
--- a/assets/agents/skills/only-one-idea/scripts/scaffold-concept.ts
+++ b/assets/agents/skills/only-one-idea/scripts/scaffold-concept.ts
@@ -1,15 +1,27 @@
 import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
 import { dirname, join, resolve } from 'node:path';

-export function scaffoldConcept(slug: string, title?: string, baseDir = process.cwd()): string {
+export function formatTaskTimestamp(date: Date = new Date()): string {
+    const pad = (n: number) => String(n).padStart(2, '0');
+    return `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}${pad(date.getHours())}${pad(date.getMinutes())}`;
+}
+
+export function scaffoldConcept(slug: string, title?: string, baseDir = process.cwd(), nowDate: Date = new Date()): string {
     if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
         throw new Error(`Invalid slug format: '${slug}'. Must be lowercase kebab-case.`);
     }

-    const taskDir = join(baseDir, 'only-one/tasks', slug);
+    const prefixMatch = slug.match(/^(\d{12})-(.+)$/);
+    const folderName = prefixMatch ? slug : `${formatTaskTimestamp(nowDate)}-${slug}`;
+    const cleanSlug = prefixMatch ? prefixMatch[2] : slug;
+
+    const taskDir = join(baseDir, 'only-one/tasks', folderName);
     mkdirSync(taskDir, { recursive: true });

     const filePath = join(taskDir, 'concept.md');
     if (existsSync(filePath)) {
         return filePath;
     }

-    const conceptTitle = title || slug.split('-').map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
-    const now = new Date().toISOString();
+    const conceptTitle = title || cleanSlug.split('-').map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
+    const now = nowDate.toISOString();

     let template = '';
     const templatePath = resolve(dirname(import.meta.filename || ''), '../assets/concept-template.md');
     if (existsSync(templatePath)) {
         template = readFileSync(templatePath, 'utf8')
-            .replace(/\{\{slug\}\}/g, slug)
+            .replace(/\{\{slug\}\}/g, cleanSlug)
             .replace(/\{\{title\}\}/g, conceptTitle)
             .replace(/\{\{created_at\}\}/g, now);
     } else {
         template = `---
-slug: ${slug}
+slug: ${cleanSlug}
 created_at: ${now}
 status: concept
 ---
```

---

### 3. [MODIFY] assets/agents/skills/only-one-clean/scripts/auto-archive.ts

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2`
- **Depends On**: `1`
- **Context**: Bổ sung `sortTaskFoldersChronologically(tasksDir, folders)` để `runAutoArchive()` luôn xử lý task theo đúng thứ tự thời gian từ cũ đến mới.
- **Target Symbols / AST Seams**: `sortTaskFoldersChronologically`, `runAutoArchive`
- **Invariants**: Ưu tiên đọc prefix `YYYYMMDDHHmm-`, fallback sang frontmatter `created_at`/`started_at` trong `plan.md`/`debug.md`/`concept.md`, cuối cùng mới dùng `statSync().mtimeMs`.

- [x] Import `statSync` từ `node:fs`.
- [x] Export `sortTaskFoldersChronologically(tasksDir, folders)` và áp dụng trong `runAutoArchive()`.

```diff
--- a/assets/agents/skills/only-one-clean/scripts/auto-archive.ts
+++ b/assets/agents/skills/only-one-clean/scripts/auto-archive.ts
@@ -1,5 +1,5 @@
 import { execSync } from 'node:child_process';
-import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
+import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
 import { homedir } from 'node:os';
 import { basename, dirname, join, resolve } from 'node:path';
 import yaml from 'js-yaml';
@@ -74,6 +74,40 @@
     };
 }

+function extractFolderTimestampMs(tasksDir: string, folderName: string): number {
+    const prefixMatch = folderName.match(/^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})-/);
+    if (prefixMatch) {
+        const [, y, mo, d, h, mi] = prefixMatch;
+        return Date.UTC(Number(y), Number(mo) - 1, Number(d), Number(h), Number(mi));
+    }
+
+    for (const candidate of ['plan.md', 'debug.md', 'concept.md']) {
+        const filePath = join(tasksDir, folderName, candidate);
+        if (!existsSync(filePath)) continue;
+        const content = readFileSync(filePath, 'utf8');
+        const fmMatch = content.match(/^---\s*[\r\n]+([\s\S]*?)[\r\n]+---/);
+        if (!fmMatch) continue;
+        try {
+            const fm = (yaml.load(fmMatch[1]) || {}) as { created_at?: string | Date; started_at?: string | Date };
+            const rawDate = fm.created_at || fm.started_at;
+            if (rawDate) {
+                const parsed = new Date(rawDate).getTime();
+                if (!Number.isNaN(parsed)) return parsed;
+            }
+        } catch {
+            // Fallback to mtime
+        }
+    }
+
+    try {
+        return statSync(join(tasksDir, folderName)).mtimeMs;
+    } catch {
+        return 0;
+    }
+}
+
+export function sortTaskFoldersChronologically(tasksDir: string, folders: string[]): string[] {
+    return [...folders].sort((a, b) => extractFolderTimestampMs(tasksDir, a) - extractFolderTimestampMs(tasksDir, b));
+}
+
 export function runAutoArchive(baseDir = process.cwd(), dryRun = false): ArchiveTaskSummary[] {
     const tasksDir = join(baseDir, 'only-one/tasks');
     const archivesDir = join(baseDir, 'only-one/archives');
@@ -83,9 +117,12 @@

     if (!existsSync(tasksDir)) return results;

-    const taskFolders = readdirSync(tasksDir, { withFileTypes: true })
+    const rawTaskFolders = readdirSync(tasksDir, { withFileTypes: true })
         .filter((e) => e.isDirectory())
         .map((e) => e.name);
+    const taskFolders = sortTaskFoldersChronologically(tasksDir, rawTaskFolders);

     for (const slug of taskFolders) {
```

---

### 4. [MODIFY] src/cli/index.ts

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2`
- **Depends On**: `none`
- **Context**: Chuẩn hóa mô tả root `--help` của `only-one` theo đúng 5 lệnh công khai (`setup`, `doctor`, `setting-vs`, `extensions-vs`, `git`) và gợi ý 3 Agent-First skills.
- **Target Symbols / AST Seams**: `createProgram`
- **Invariants**: Không thay đổi danh sách lệnh đăng ký trong `createProgram()`.

- [x] Cập nhật `.description()` và `Notes:` trên root `program`.

```diff
--- a/src/cli/index.ts
+++ b/src/cli/index.ts
@@ -55,19 +55,20 @@
         .version(VERSION, '-v, --version', 'output the current version')
         .helpOption('-h, --help', 'display help for command')
         .description(
-            '🚀 Only-one CLI - Developer environment setups, supported VS editor configuration syncing, and agent workspaces manager.',
+            '🚀 Only-one CLI — Agent-First workspace setup, security/health auditing, and multi-IDE environment syncing.',
         )
         .addHelpText(
             'after',
             `\n${COLORS.cli.header('Examples:')}\n` +
-                `  ${COLORS.cli.command('$ only-one setup --combo only-one-setup')}     # Unified Agent-First setup for combos, skills, rules, MCPs, hooks\n` +
-                `  ${COLORS.cli.command('$ only-one setup --update --global')}          # Refresh globally installed agent assets\n` +
-                `  ${COLORS.cli.command('$ only-one doctor --security --json')}         # Audit agent health (skills/hooks/archives) and secrets\n` +
-                `  ${COLORS.cli.command('$ only-one git --snippets nvm,git-alias')}      # Sync shell profiles (.bashrc/.zshrc) and aliases\n` +
-                `  ${COLORS.cli.command('$ only-one setting-vs --editors cursor')}       # Sync and merge supported editor settings\n` +
-                `  ${COLORS.cli.command('$ only-one extensions-vs')}                     # Sync and merge supported editor extensions\n\n` +
+                `  ${COLORS.cli.command('$ only-one setup --combo only-one-setup --global')}   # Bootstrap Agent-First skills, 3 lean rules, 15 hooks, 6 subagents & MCPs\n` +
+                `  ${COLORS.cli.command('$ only-one setup --update --prune --global')}         # Refresh installed agent assets and prune orphans\n` +
+                `  ${COLORS.cli.command('$ only-one doctor --security --json')}                # Audit skills drift, hooks, archive lint, and redacted secrets\n` +
+                `  ${COLORS.cli.command('$ only-one setting-vs --editors antigravity,cursor')} # Sync editor settings.json\n` +
+                `  ${COLORS.cli.command('$ only-one extensions-vs --editors cursor')}          # Sync IDE extensions\n` +
+                `  ${COLORS.cli.command('$ only-one git --snippets nvm,git-alias')}            # Sync shell profiles (.bashrc/.zshrc)\n\n` +
                 `${COLORS.cli.header('Notes:')}\n` +
-                `  - Run ${COLORS.cli.command('only-one <command> --help')} for detailed option descriptions on each command.`,
+                `  - After bootstrap, manage daily workflows directly in chat via /only-one-agent-setup, /only-one-ide-setup, and /only-one-doctor.\n` +
+                `  - Run ${COLORS.cli.command('only-one <command> --help')} for detailed options on each command.`,
         );
```

---

### 5. [MODIFY] src/commands/setup/command.ts

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2`
- **Depends On**: `none`
- **Context**: Bổ sung phần `Notes:` cho `only-one setup --help` giải thích quy trình Proposal-First (`--dry-run --json` → `--yes --json`) và liên kết skill `/only-one-agent-setup`.
- **Target Symbols / AST Seams**: `createSetupCommand`
- **Invariants**: Không thay đổi flags hay logic thực thi.

- [x] Thêm `Notes:` vào `.addHelpText('after', ...)` của `createSetupCommand`.

```diff
--- a/src/commands/setup/command.ts
+++ b/src/commands/setup/command.ts
@@ -78,7 +78,10 @@
             `\n${COLORS.cli.header('Examples:')}\n` +
                 `  ${COLORS.cli.command('$ only-one setup --combo only-one-setup --global --dry-run --json')}\n` +
                 `  ${COLORS.cli.command('$ only-one setup --combo backend-flow --tool claude,antigravity --yes')}\n` +
-                `  ${COLORS.cli.command('$ only-one setup --update --prune --global')}\n`,
+                `  ${COLORS.cli.command('$ only-one setup --update --prune --global')}\n\n` +
+                `${COLORS.cli.header('Notes:')}\n` +
+                `  - ${COLORS.dim('Use --dry-run --json to preview exact changes before applying with --yes --json.')}\n` +
+                `  - ${COLORS.dim('For chat-driven management with approval gates, invoke /only-one-agent-setup.')}`,
         )
```

---

### 6. [MODIFY] src/commands/setting-vs/command.ts

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2`
- **Depends On**: `none`
- **Context**: Đồng bộ mô tả `--help` của `setting-vs` cho đa IDE (VS Code, Cursor, Antigravity) và gợi ý skill `/only-one-ide-setup`.
- **Target Symbols / AST Seams**: `createSettingVsCommand`
- **Invariants**: Không thay đổi flags hay action.

- [x] Cập nhật `.description()` và `Notes:` trong `createSettingVsCommand`.

```diff
--- a/src/commands/setting-vs/command.ts
+++ b/src/commands/setting-vs/command.ts
@@ -15,7 +15,7 @@

 export function createSettingVsCommand(deps: ProgramDeps): Command {
     const cmd = new Command('setting-vs')
-        .description('⚙️  Merge VS Code editor configurations')
+        .description('⚙️  Sync and merge VS Code, Cursor, and Antigravity editor settings')
         .helpOption('-h, --help', 'display help for command')
         .argument('[settings]', 'Comma-separated list of setting keys to sync')
         .option('--editors <ids>', 'Comma-separated list of editor identifiers to sync (choices: antigravity, cursor)')
@@ -30,7 +30,8 @@
                 `  ${COLORS.cli.command('$ only-one setting-vs --force')}\n\n` +
                 `${COLORS.cli.header('Notes:')}\n` +
                 `  - ${COLORS.dim('If no --editors option is provided, an interactive prompt will allow you to select which editors to sync (if supported by terminal).')}\n` +
-                `  - ${COLORS.dim('Modifies the global user settings.json of the selected editor applications on your OS.')}`,
+                `  - ${COLORS.dim('Modifies the global user settings.json of the selected editor applications on your OS.')}\n` +
+                `  - ${COLORS.dim('For chat-driven IDE setup with approval gates, invoke /only-one-ide-setup.')}`,
         );
```

---

### 7. [MODIFY] src/commands/extensions-vs/command.ts

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2`
- **Depends On**: `none`
- **Context**: Đồng bộ mô tả `--help` của `extensions-vs` cho đa IDE (VS Code, Cursor, Antigravity) và gợi ý skill `/only-one-ide-setup`.
- **Target Symbols / AST Seams**: `createExtensionsVsCommand`
- **Invariants**: Không thay đổi flags hay action.

- [x] Cập nhật `.description()` và `Notes:` trong `createExtensionsVsCommand`.

```diff
--- a/src/commands/extensions-vs/command.ts
+++ b/src/commands/extensions-vs/command.ts
@@ -14,7 +14,7 @@

 export function createExtensionsVsCommand(deps: ProgramDeps): Command {
     const cmd = new Command('extensions-vs')
-        .description('🧩 Install missing VS Code extensions')
+        .description('🧩 Install and prune VS Code, Cursor, and Antigravity editor extensions')
         .helpOption('-h, --help', 'display help for command')
         .argument('[extensions]', 'Comma-separated list of extension IDs to install')
         .option('--editors <ids>', 'Comma-separated list of editor identifiers to sync (choices: antigravity, cursor)')
@@ -30,7 +30,8 @@
                 `  ${COLORS.cli.command('$ only-one extensions-vs --force')}\n\n` +
                 `${COLORS.cli.header('Notes:')}\n` +
                 `  - ${COLORS.dim('If no --editors option is provided, an interactive prompt will allow you to select which editors to sync (if supported by terminal).')}\n` +
-                `  - ${COLORS.dim('Requires the corresponding editor CLI tool (e.g. `code` or `cursor`) to be installed and available in the system PATH.')}`,
+                `  - ${COLORS.dim('Requires the corresponding editor CLI tool (e.g. `code` or `cursor`) to be installed and available in the system PATH.')}\n` +
+                `  - ${COLORS.dim('For chat-driven IDE setup with approval gates, invoke /only-one-ide-setup.')}`,
         );
```

---

### 8. [MODIFY] only-one/rules/core.md

- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: `3`
- **Depends On**: `2, 3`
- **Context**: Cập nhật `CORE-001` phân biệt rõ: thư mục task đang hoạt động dùng prefix `only-one/tasks/YYYYMMDDHHmm-<slug>/` cho timeline, còn file archive sau khi chưng cất giữ clean slug `only-one/archives/<slug>.md`.
- **Target Symbols / AST Seams**: `CORE-001`
- **Invariants**: Giữ nguyên quy tắc clean slug cho `only-one/archives/<slug>.md`.

- [x] Cập nhật `CORE-001` trong `only-one/rules/core.md`.

```diff
--- a/only-one/rules/core.md
+++ b/only-one/rules/core.md
@@ -10,9 +10,9 @@
 # Rules: Core Repository & Memory Governance

 ### CORE-001: Single Task Archive Invariant & Clean Slug Naming
-- **MUST_DO**: Distill completed tasks into exactly one clean-slug file `only-one/archives/<slug>.md` and remove raw task folders. Store timestamp in frontmatter `archived_at`.
-- **NEVER_DO**: Prefix filenames with timestamp strings or move raw task folders directly into `archives/`.
-- **RATIONALE**: Ensures permalink stability, clean git diffs, and avoids cluttered filenames.
+- **MUST_DO**: Prefix active task folders with `YYYYMMDDHHmm-<slug>` (`only-one/tasks/YYYYMMDDHHmm-<slug>/`) for chronological ordering in `/only-one-clean`. Distill completed tasks into clean-slug archive files `only-one/archives/<slug>.md` (timestamp stored in frontmatter `archived_at`) and remove raw task folders.
+- **NEVER_DO**: Prefix distilled `only-one/archives/*.md` filenames with timestamps or move raw task folders directly into `archives/`.
+- **RATIONALE**: Preserves exact chronological timeline during archiving while keeping archive permalinks stable and clean.
```

---

### 9. [MODIFY] assets/agents/skills/only-one-idea/SKILL.md

- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: `3`
- **Depends On**: `2`
- **Context**: Cập nhật Artifact Contract trong `only-one-idea/SKILL.md` phản ánh thư mục `only-one/tasks/YYYYMMDDHHmm-<slug>/concept.md`.
- **Target Symbols / AST Seams**: `Artifact Contract`
- **Invariants**: Nhất quán với `scaffold-concept.ts`.

- [x] Cập nhật đường dẫn artifact trong `assets/agents/skills/only-one-idea/SKILL.md`.

```diff
--- a/assets/agents/skills/only-one-idea/SKILL.md
+++ b/assets/agents/skills/only-one-idea/SKILL.md
@@ -37,7 +37,7 @@
 - **Forbidden Actions**:
   - 🛑 **STRICTLY FORBIDDEN to modify source code** (`.ts`, `.tsx`, `.js`, `.py`...), tests, or configs.
   - 🛑 **STRICTLY FORBIDDEN to emit Unified Diffs** or file-level implementation code (reserved for `/only-one-plan`).
-- **Artifact Contract**: Stored exclusively at `only-one/tasks/<slug>/concept.md`.
+- **Artifact Contract**: Stored exclusively at `only-one/tasks/YYYYMMDDHHmm-<slug>/concept.md` (generated deterministically by `scripts/scaffold-concept.ts`).
```

---

### 10. [MODIFY] README.md

- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: `3`
- **Depends On**: `4, 5, 6, 7`
- **Context**: Viết lại `README.md` ngắn gọn, chính xác 100% theo kiến trúc hiện tại (5 lệnh CLI công khai, 3 Agent-First skills có Proposal-First Approval Gate, 3 lean rules, 15 hooks, 6 sub-agents, `only-one/installed.json`, task folder `YYYYMMDDHHmm-<slug>`).
- **Target Symbols / AST Seams**: `README.md`
- **Invariants**: Không còn tham chiếu `workflow`, `structure-generate`, `tui`, `only-one-flow`, `skills-lock.json`.

- [x] Cập nhật `README.md` đầy đủ Quick Start, Agent-First Skills, 5 Public Commands, và Combos.

````diff
--- a/README.md
+++ b/README.md
@@ -1,92 +1,91 @@
 # only-one

-CLI for developer environment setup, AI agent workspace management, workflows, remote skills synchronization, and editor configuration syncing.
+Agent-First CLI for AI agent workspace management (skills, rules, hooks, sub-agents, MCPs), security/health auditing, and multi-IDE environment syncing.

 ## Requirements

 - **Node.js 22+**
 - Git

 ## Install

 ```bash
 npm install -g only-one
````

## Quick Start

```bash
-# Initialize workspace tools, packages, and configurations
-only-one init
+# 1. Bootstrap universal Agent-First setup (skills, 3 lean rules, 15 hooks, 6 sub-agents, MCPs)
+only-one setup --combo only-one-setup --global

-# Apply predefined package, plugin, skill, rule, workflow, and MCP setup
-only-one combo frontend-flow
+# 2. Preview changes before applying (Proposal-First dry-run)
+only-one setup --combo backend-flow --tool claude,antigravity --dry-run --json

-# Check environment readiness
-only-one doctor
-
-# Open interactive terminal dashboard
-only-one tui
+# 3. Audit environment, agent health (skills drift, hooks, archive lint), and secrets
+only-one doctor --security --json
```

-Run `only-one <command> --help` for complete command options.
+## Agent-First Skills (Chat-Driven Management)

-## Commands
+After bootstrapping once with `only-one setup`, manage your workspace directly in chat with mandatory **Proposal-First Approval Gates** (preview → approve → execute):

-### `init`
+- **`/only-one-agent-setup`**: Install, sync, update, or prune skills, rules, hooks, MCPs, sub-agents, and combos.
+- **`/only-one-ide-setup`**: Sync VS Code / Cursor / Antigravity `settings.json`, extensions, and Git/shell profiles.
+- **`/only-one-doctor`**: Run read-only health & security audits (redacted secret scan, skills drift, 15 hooks, archive lint) and apply approved fixes.
+- **SDLC Workflow Skills**: `/only-one-idea`, `/only-one-plan`, `/only-one-apply`, `/only-one-debug`, `/only-one-review`, `/only-one-flash`, `/only-one-clean`, `/only-one-evolve`, `/only-one-pr-git`, `/only-one-publish`.

-Initialize a project through selectable setup steps.
+## Public CLI Commands (5 Commands)

+### `setup`
+Unified entrypoint for combos, skills, rules, MCPs, packages, configs, and updates (`only-one/installed.json` SSOT lockfile).

```bash
-only-one init [path] [options]
-only-one init --step skills --tool antigravity,claude
-only-one init --skip configs,packages /path/to/project
+only-one setup --combo only-one-setup --global
+only-one setup --combo frontend-flow --tool cursor,antigravity --yes
+only-one setup --update --prune --global
```

-Available focused subcommands:
+Predefined combos:
+- **`only-one-setup`**: Universal SDLC toolkit (all `only-one-*` skills, 15 runtime hooks, 6 sub-agents, 5 core MCPs, 2 core `always_on` rules).
+- **`frontend-flow`**: Next.js / React skill + `typescript-architecture` rule + `browser-tester` & `codebase-scout` sub-agents.
+- **`backend-flow`**: NestJS skill + `typescript-architecture` rule + `api-tester`, `terminal-runner`, & `codebase-scout` sub-agents.

+### `doctor`
+Check Node/Git readiness, IDE settings, extensions, MCPs, skills drift & frontmatter, 15 canonical hooks, 6 sub-agents, archive graph lint (`INDEX.md <= 2.5 KB`, `archives/*.md <= 10 KB`), and plaintext secret leaks (always redacted).

```bash
-only-one init package [path] [names]
-only-one init skill [path] [names]
-only-one init configs [path] [names]
-only-one init combo [path] [names]
-only-one init mcp [names]
+only-one doctor
+only-one doctor --security --json
```

## -### `combo`

## -Initialize a project from predefined combinations of packages, plugins, skills, rules, workflows, configurations, and MCP servers.

+### `setting-vs`
+Sync and merge VS Code, Cursor, and Antigravity `settings.json`.

```bash
-only-one combo [path] [names]
-only-one combo frontend-flow
-only-one combo backend-flow
-only-one combo only-one-flow
+only-one setting-vs --editors antigravity,cursor
```

## -Predefined combos include:

-- `frontend-flow`: Next.js & React frontend toolkit with UI engineering and verification workflows.
-- `backend-flow`: NestJS backend toolkit with architecture design, security hardening, and API standards.
-- `only-one-flow`: End-to-end SDLC enterprise toolkit with PR automation and complete MCP server suite.

- -### `skill`
- -Manage and synchronize local and remote custom agent skills for selected tools.
- +### `extensions-vs`
  +Install missing or prune extra extensions for VS Code, Cursor, and Antigravity.
    ```bash
    -only-one skill [path] [names] --tool cursor,antigravity
    +only-one extensions-vs --editors cursor
    ```
    -Supports automatic GitHub skill fetching with lockfile tracking (`only-one/skills-lock.json`). Supported targets: Antigravity, Claude, Cursor, and Codex.
- -### `workflow`
- -Manage and synchronize bundled agent workflows.
- +### `git`
  +Sync Git Bash / `.bashrc` / `.zshrc` profiles and shell aliases.
    ```bash
    -only-one workflow [path] [names] --tool cursor
    +only-one git --snippets nvm,git-alias
    ```

* +## Task & Knowledge Convention
  +- Active tasks live in `only-one/tasks/YYYYMMDDHHmm-<slug>/` for deterministic chronological archiving.
  +- Distilled knowledge lives in `only-one/INDEX.md`, `only-one/rules/<domain>.md`, and `only-one/archives/<slug>.md`.

````

---

### 11. [MODIFY] CHANGELOG.md
- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: `3`
- **Depends On**: `10`
- **Context**: Thêm mục `## [Unreleased]` đầu file `CHANGELOG.md` tóm tắt đầy đủ các thay đổi kiến trúc từ sau bản `1.0.6`.
- **Target Symbols / AST Seams**: `CHANGELOG.md`
- **Invariants**: Giữ nguyên lịch sử cũ từ `[1.0.6]` trở xuống.

- [x] Chèn section `## [Unreleased]` (`Added`, `Changed`, `Removed`) ngay dưới `# Changelog`.

```diff
--- a/CHANGELOG.md
+++ b/CHANGELOG.md
@@ -1,5 +1,27 @@
 # Changelog

+## [Unreleased]
+
+### Added
+- Unified Agent-First CLI command `only-one setup` (`--combo`, `--skill`, `--rule`, `--mcp`, `--package`, `--configs`, `--update`, `--prune`, `--dry-run`, `--yes`, `--json`).
+- Upgraded `only-one doctor --security --json` with Skills Health (frontmatter & version drift), 15 Hooks Health, 6 Sub-agents Health, Archive Graph Lint, and redacted plaintext secret scanning.
+- Three Agent-First management skills with mandatory Proposal-First Approval Gates: `/only-one-agent-setup`, `/only-one-ide-setup`, and `/only-one-doctor`.
+- Runtime Hooks Engine v1.1.0 (15 canonical hooks across `PreToolUse`, `PostToolUse`, `PostToolUseFailure`, `Stop`, `PreCompact`, `SessionStart`) with `lib/session-memory.mjs` persistence and project-scoped instincts store.
+- Archive Graph Lint (`auto-archive.ts --lint`) enforcing `INDEX.md <= 2.5 KB` and `archives/*.md <= 10 KB` budgets, plus chronological timeline sorting for `YYYYMMDDHHmm-<slug>` task folders.
+
+### Changed
+- Renamed universal combo `only-one-flow` to `only-one-setup` and hid legacy fragmented install commands behind `only-one setup`.
+- Consolidated 5 agent rules into 3 lean rules (`01-context-and-tools.md`, `02-typescript-architecture.md`, `03-execution-terminal.md`).
+- Standardized active task folder naming to `only-one/tasks/YYYYMMDDHHmm-<slug>/` in `scaffold-concept.ts` and `CORE-001`.
+- Refreshed `README.md` and `--help` output across all 5 public commands.
+
+### Removed
+- Removed Go Bubble Tea TUI engine (`src/tui/`, `src/commands/tui/`, `bin/only-one-ui*`, `scripts/build-go.js`, `only-one/rules/tui.md`) to keep the package pure TypeScript/Node.js.
+- Removed obsolete `structure-generate` and `[DEPRECATED] workflow` CLI commands.
+- Removed redundant rule files (`02-next-architecture-stack.md`, `02-nest-architecture-stack.md`, `04-karpathy-ste100-discipline.md`).
+
 ### [1.0.6] - 2026-11-01
````

---

## Section 3. Test Cases & Verification Matrix

### 3.1. Automated Unit & Integration Matrix (BDD)

| Test ID | Scenario                        | Given                                                                  | When                                                                                | Then                                                                    | Target Test Command                                                                     |
| :------ | :------------------------------ | :--------------------------------------------------------------------- | :---------------------------------------------------------------------------------- | :---------------------------------------------------------------------- | :-------------------------------------------------------------------------------------- |
| `TC-01` | Timestamp Prefix & Idempotency  | `fixedDate = 2026-12-13 22:06`                                         | Gọi `scaffoldConcept('my-feature')` và `scaffoldConcept('202612132206-my-feature')` | Cả 2 trỏ về `202612132206-my-feature/concept.md` với `slug: my-feature` | `npx vitest run test/skills/task-timestamp-timeline.test.ts`                            |
| `TC-02` | Chronological Auto-Archive Sort | 3 task folders trộn giữa prefix `YYYYMMDDHHmm-` và legacy `created_at` | Gọi `sortTaskFoldersChronologically()` và `runAutoArchive(tempDir, true)`           | Trả về đúng thứ tự cũ → mới (`oldest` → `legacy-mid` → `latest`)        | `npx vitest run test/skills/task-timestamp-timeline.test.ts`                            |
| `TC-03` | CLI Surface & Help Regression   | CLI `createProgram()` đã cập nhật `--help`                             | Chạy `setup.test.ts` và `no-tui-surface.test.ts`                                    | Tất cả test CLI pass 100%                                               | `npx vitest run test/commands/setup/setup.test.ts test/commands/no-tui-surface.test.ts` |

### 3.2. Runtime Sanity & Trial Execution Steps

#### Trial 1: [CLI] Verify Updated Help Output Across Public Commands

- **Command**: `npx tsx src/index.ts --help && npx tsx src/index.ts setup --help`
- **Expected Exit Code**: `0`
- **Expected Output Pattern**: Root help hiển thị 5 lệnh công khai và nhắc `/only-one-agent-setup`, `/only-one-ide-setup`, `/only-one-doctor`.
- **Timeout**: `15s`

#### Trial 2: [CLI] Full Test Suite & Build Gate

- **Command**: `npm test && npm run build`
- **Expected Exit Code**: `0`
- **Expected Output Pattern**: Toàn bộ Vitest test pass, `prettier --check`, `eslint`, và `tsc` pass 0 errors.
- **Timeout**: `120s`

---

## Section 4. Execution Checklist & Progress

### Wave 1 — QA (Test-First Red Gate)

- [x] **Task 1**: `[NEW] test/skills/task-timestamp-timeline.test.ts`

### Wave 2 — Dev (Timestamp Scripts & CLI `--help` Polish)

- [x] **Task 2**: `[MODIFY] assets/agents/skills/only-one-idea/scripts/scaffold-concept.ts`
- [x] **Task 3**: `[MODIFY] assets/agents/skills/only-one-clean/scripts/auto-archive.ts`
- [x] **Task 4**: `[MODIFY] src/cli/index.ts`
- [x] **Task 5**: `[MODIFY] src/commands/setup/command.ts`
- [x] **Task 6**: `[MODIFY] src/commands/setting-vs/command.ts`
- [x] **Task 7**: `[MODIFY] src/commands/extensions-vs/command.ts`

### Wave 3 — Documentation & Governance

- [x] **Task 8**: `[MODIFY] only-one/rules/core.md`
- [x] **Task 9**: `[MODIFY] assets/agents/skills/only-one-idea/SKILL.md`
- [x] **Task 10**: `[MODIFY] README.md`
- [x] **Task 11**: `[MODIFY] CHANGELOG.md`
