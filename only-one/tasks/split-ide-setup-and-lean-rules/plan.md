---
status: done
slug: split-ide-setup-and-lean-rules
created_at: 2026-12-13T15:00:00.000Z
started_at: 2026-12-13
completed_at: 2026-12-13
pr_url: ~
branch: ~
---

# Implementation Plan: Split IDE Setup Skill and Lean Agent Rules

> **Nguồn tham chiếu (SSOT):** [concept.md](file:///d:/Sources/PERSONAL/only-one-cli/only-one/tasks/split-ide-setup-and-lean-rules/concept.md)

## Section 1. Directory Structure Changes

```text
only-one-cli/
├── assets/agents/
│   ├── combos/
│   │   └── index.ts                                  # [MODIFY] Cập nhật rules -> typescript-architecture, skills -> only-one-agent-setup + only-one-ide-setup (v0.0.24)
│   ├── rules/
│   │   ├── index.ts                                  # [MODIFY] Còn đúng 3 rules chuẩn (context-and-tools, typescript-architecture, execution-terminal)
│   │   ├── 01-context-and-tools.md                   # [MODIFY] Nén gọn (~12 dòng), bỏ đoạn Git Nexus thừa
│   │   ├── 02-typescript-architecture.md             # [NEW] Rule hợp nhất strict TypeScript & Architecture
│   │   ├── 03-execution-terminal.md                  # [MODIFY] Nén gọn (~10 dòng)
│   │   ├── 02-next-architecture-stack.md             # [DELETE] Đã gộp vào 02-typescript-architecture.md
│   │   ├── 02-nest-architecture-stack.md             # [DELETE] Đã gộp vào 02-typescript-architecture.md
│   │   └── 04-karpathy-ste100-discipline.md          # [DELETE] Trùng 100% với skill karpathy-ste100-discipline
│   └── skills/
│       ├── index.ts                                  # [MODIFY] Đổi only-one-setup -> only-one-agent-setup, thêm only-one-ide-setup
│       ├── only-one-setup/
│       │   └── SKILL.md                              # [DELETE] Đã đổi tên sang only-one-agent-setup
│       ├── only-one-agent-setup/
│       │   └── SKILL.md                              # [NEW] Skill cài đặt Agent Workspace (Proposal-First Approval Gate)
│       └── only-one-ide-setup/
│           └── SKILL.md                              # [NEW] Skill cài đặt IDE settings, extensions, git shell (Proposal-First Approval Gate)
└── test/
    ├── combo/
    │   └── smartOverwriteSync.test.ts                # [MODIFY] Cập nhật version 0.0.24 và 2 core rules
    ├── commands/
    │   ├── global-commands.test.ts                   # [MODIFY] Cập nhật rule test -> typescript-architecture
    │   └── combo/combo.test.ts                       # [MODIFY] Cập nhật kiểm tra file 02-typescript-architecture.md
    ├── core/
    │   ├── combo.test.ts                             # [MODIFY] Cập nhật architectureRule -> typescript-architecture và kiểm tra 2 setup skills
    │   └── rule-dependencies.test.ts                 # [MODIFY] Cập nhật test theo 3 rules mới
    ├── packages/
    │   └── doubtDrivenDevelopmentPackage.test.ts     # [MODIFY] Cập nhật combo version 0.0.24
    └── rules/
        └── progressiveDisclosureContracts.test.ts    # [MODIFY] Cập nhật contract 3 rules (2 Tier 1 + 1 Tier 2)
```

---

## Section 1.5. Story Board

### Story 1: Separated Agent Setup & IDE Setup Skills
```mermaid
flowchart LR
    U["User"] --> S1["/only-one-agent-setup (Skills/Rules/Hooks/MCPs)"]
    U --> S2["/only-one-ide-setup (Settings/Extensions/Git)"]
    S1 -->|"Dry-Run -> Approve"| CLI1["only-one setup"]
    S2 -->|"Scan -> Approve"| CLI2["setting-vs / extensions-vs / git"]
```
```gherkin
Feature: Split Agent Setup and IDE Setup Skills

  Scenario: Clear boundary between Agent Workspace and IDE DevEnv skills
    Given the SKILLS and COMBOS registries are loaded
    When inspecting universal combo "only-one-setup"
    Then it includes "only-one-agent-setup", "only-one-ide-setup", and "only-one-doctor", and no longer registers skill "only-one-setup"
```

### Story 2: Lean 3-Rule Progressive Disclosure Architecture
```mermaid
flowchart LR
    T1["Tier 1 always_on (01-context, 03-terminal)"] --> Prompt["Minimal Token Footprint"]
    T2["Tier 2 model_decision (02-typescript-architecture)"] --> TS["TS/JS Edits Only"]
```
```gherkin
Feature: Lean Agent Rules (Option A)

  Scenario: Registry declares exactly 3 lean rules with matching frontmatter
    Given assets/agents/rules/index.ts is loaded
    When validating rule manifests against markdown files on disk
    Then exactly 3 rules exist (context-and-tools, typescript-architecture, execution-terminal) and legacy duplicate rules are absent
```

## Section 2. File Changes

### Kiến trúc Tách Skill & Tinh gọn Rules (C4 Component)

```mermaid
flowchart TD
    subgraph "3 Agent-First Admin Skills"
        SK1["/only-one-agent-setup (Agent Workspace)"]
        SK2["/only-one-ide-setup (IDE & Shell DevEnv)"]
        SK3["/only-one-doctor (Health & Security)"]
    end

    subgraph "3 Lean Agent Rules (Option A)"
        R1["01-context-and-tools.md (always_on)"]
        R2["02-typescript-architecture.md (model_decision)"]
        R3["03-execution-terminal.md (always_on)"]
    end

    SK1 --> R1
    SK1 --> R2
    SK1 --> R3
```

---

### 1. [MODIFY] test/rules/progressiveDisclosureContracts.test.ts
- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `1`
- **Depends On**: `none`
- **Context**: Cập nhật bộ test Test-First cho contract 3 rules tinh gọn (2 Tier 1 `always_on` + 1 Tier 2 `model_decision`).
- **Target Symbols / AST Seams**: `RULES`
- **Invariants**: Kiểm tra đúng 3 rule IDs và frontmatter khớp manifest trên đĩa.

- [x] Đổi assertion độ dài `RULES` từ 5 → 3 và kiểm tra version `0.0.3` / `0.0.1` / `0.0.3`.
- [x] Cập nhật `tier2Ids` còn `['typescript-architecture']`.

```diff
--- a/test/rules/progressiveDisclosureContracts.test.ts
+++ b/test/rules/progressiveDisclosureContracts.test.ts
@@ -7,13 +7,11 @@
 import { RULES } from '../../assets/agents/rules/index.js';
 
 describe('Progressive Disclosure Rules Contracts', () => {
-    it('should declare exactly 5 rules in RULES manifest with bumped versions', () => {
-        expect(RULES).toHaveLength(5);
-        expect(RULES.find((r) => r.id === 'next-architecture-stack')?.version).toBe('0.0.2');
-        expect(RULES.find((r) => r.id === 'nest-architecture-stack')?.version).toBe('0.0.2');
-        expect(RULES.find((r) => r.id === 'context-and-tools')?.version).toBe('0.0.2');
-        expect(RULES.find((r) => r.id === 'execution-terminal')?.version).toBe('0.0.2');
-        expect(RULES.find((r) => r.id === 'karpathy-ste100-discipline')?.version).toBe('0.0.3');
+    it('should declare exactly 3 lean rules in RULES manifest', () => {
+        expect(RULES).toHaveLength(3);
+        expect(RULES.find((r) => r.id === 'context-and-tools')?.version).toBe('0.0.3');
+        expect(RULES.find((r) => r.id === 'typescript-architecture')?.version).toBe('0.0.1');
+        expect(RULES.find((r) => r.id === 'execution-terminal')?.version).toBe('0.0.3');
     });
 
     it('should configure Tier 1 core safety rules with alwaysApply true and trigger always_on', () => {
@@ -28,7 +26,7 @@
     });
 
     it('should configure Tier 2 stack and domain rules with alwaysApply false, trigger model_decision, and globs', () => {
-        const tier2Ids = ['next-architecture-stack', 'nest-architecture-stack', 'karpathy-ste100-discipline'];
+        const tier2Ids = ['typescript-architecture'];
 
         for (const id of tier2Ids) {
             const rule = RULES.find((r) => r.id === id);
```

---

### 2. [MODIFY] test/core/rule-dependencies.test.ts
- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `1`
- **Depends On**: `none`
- **Context**: Cập nhật test phụ thuộc rule sang `typescript-architecture` và xác minh đã gỡ bỏ 3 rule trùng lặp cũ.
- **Target Symbols / AST Seams**: `validateRuleDependenciesPreflight`, `buildDeduplicatedDependencyPlan`, `RULES`
- **Invariants**: `typescript-architecture` hợp lệ trên Antigravity/Claude/Cursor; không còn `next-architecture-stack`, `nest-architecture-stack`, `karpathy-ste100-discipline`.

- [x] Cập nhật test kiểm tra `typescript-architecture` và xác nhận đã xóa 3 rule ID cũ.

```diff
--- a/test/core/rule-dependencies.test.ts
+++ b/test/core/rule-dependencies.test.ts
@@ -1,30 +1,22 @@
 import { RULES } from '@assets/rules/index.js';
-import { SKILLS } from '@assets/skills/index.js';
 import { describe, expect, it } from 'vitest';
 
 import { AllowedToolId } from '@/constants/allowed-tools.js';
 import { buildDeduplicatedDependencyPlan, validateRuleDependenciesPreflight } from '@/core/rule/dependencies.js';
 
 describe('architecture rule dependencies', () => {
-    it('references registered skills for supported targets', () => {
-        const result = validateRuleDependenciesPreflight(
-            ['next-architecture-stack', 'nest-architecture-stack'],
-            [AllowedToolId.Antigravity],
-        );
+    it('validates unified typescript-architecture rule for supported targets', () => {
+        const result = validateRuleDependenciesPreflight(['typescript-architecture'], [AllowedToolId.Antigravity]);
         expect(result).toEqual({ valid: true, errors: [] });
     });
 
-    it('keeps Next dependencies scoped and expands all Nest framework skills', () => {
-        expect(buildDeduplicatedDependencyPlan(['next-architecture-stack']).skills).toEqual(['only-one-nextjs-development']);
-
-        const nestRule = RULES.find(({ id }) => id === 'nest-architecture-stack');
-        const plan = buildDeduplicatedDependencyPlan(['nest-architecture-stack']);
-        expect(plan.skills).toEqual(nestRule?.requiredSkills);
-        expect(new Set(plan.skills).size).toBe(plan.skills.length);
-        expect(plan.skills.every((name) => SKILLS.some((skill) => skill.name === name))).toBe(true);
+    it('keeps typescript-architecture decoupled from stack-specific skills', () => {
+        expect(buildDeduplicatedDependencyPlan(['typescript-architecture']).skills).toEqual([]);
     });
 
-    it('removes the generic architecture rule ID', () => {
-        expect(RULES.some(({ id }) => id === 'architecture-stack')).toBe(false);
+    it('removes redundant split and duplicate rule IDs', () => {
+        expect(RULES.some(({ id }) => id === 'next-architecture-stack')).toBe(false);
+        expect(RULES.some(({ id }) => id === 'nest-architecture-stack')).toBe(false);
+        expect(RULES.some(({ id }) => id === 'karpathy-ste100-discipline')).toBe(false);
     });
 });
```

---

### 3. [MODIFY] test/core/combo.test.ts
- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `1`
- **Depends On**: `none`
- **Context**: Cập nhật `architectureRule` của `frontend-flow` và `backend-flow` sang `typescript-architecture`, đồng thời xác minh `only-one-setup` combo chứa `only-one-agent-setup` và `only-one-ide-setup`.
- **Target Symbols / AST Seams**: `COMBOS`, `buildComboDependencyPlan`
- **Invariants**: `frontend-flow` giữ skill Next.js, `backend-flow` giữ skill NestJS, cả hai dùng chung `typescript-architecture`.

- [x] Cập nhật `architectureRule` sang `'typescript-architecture'`.
- [x] Assert `plan.skills` của combo `only-one-setup` chứa `only-one-agent-setup`, `only-one-ide-setup`, `only-one-doctor`.

```diff
--- a/test/core/combo.test.ts
+++ b/test/core/combo.test.ts
@@ -125,14 +125,14 @@
         {
             comboId: 'frontend-flow',
             technologySkill: 'only-one-nextjs-development',
-            architectureRule: 'next-architecture-stack',
+            architectureRule: 'typescript-architecture',
             stackMcps: [],
             forbiddenSkill: 'only-one-nestjs-development',
         },
         {
             comboId: 'backend-flow',
             technologySkill: 'only-one-nestjs-development',
-            architectureRule: 'nest-architecture-stack',
+            architectureRule: 'typescript-architecture',
             stackMcps: [],
             forbiddenSkill: 'only-one-nextjs-development',
         },
@@ -166,7 +166,15 @@
 
         const plan = buildComboDependencyPlan(combo, productionRegistries);
         expect(plan.mcps).toEqual(expect.arrayContaining(['fetch', 'tavily', 'github', 'postgres', 'playwright-browser']));
-        expect(plan.skills).toEqual(expect.arrayContaining(['only-one-pr-git', 'only-one-idea', 'only-one-plan']));
+        expect(plan.skills).toEqual(
+            expect.arrayContaining([
+                'only-one-pr-git',
+                'only-one-idea',
+                'only-one-plan',
+                'only-one-agent-setup',
+                'only-one-ide-setup',
+                'only-one-doctor',
+            ]),
+        );
     });
 
     it('contains no removed generic IDs', () => {
```

---

### 4. [MODIFY] test/combo/smartOverwriteSync.test.ts
- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `1`
- **Depends On**: `none`
- **Context**: Cập nhật test kiểm tra core rules của `only-one-setup` (bỏ rule `karpathy-ste100-discipline`, bump combo version `0.0.24`).
- **Target Symbols / AST Seams**: `COMBOS`
- **Invariants**: `only-one-setup` chỉ chứa 2 core rules `context-and-tools` và `execution-terminal`.

- [x] Đổi version kỳ vọng `0.0.23` → `0.0.24` và bỏ `expect(combo?.rules).toContain('karpathy-ste100-discipline')`.

```diff
--- a/test/combo/smartOverwriteSync.test.ts
+++ b/test/combo/smartOverwriteSync.test.ts
@@ -123,14 +123,14 @@
         });
     });
 
-    it('should declare core rules in only-one-setup combo manifest and bump version to 0.0.23', () => {
+    it('should declare core rules in only-one-setup combo manifest and bump version to 0.0.24', () => {
         const combo = COMBOS.find((c) => c.id === 'only-one-setup');
 
         expect(combo).toBeDefined();
-        expect(combo?.version).toBe('0.0.23');
+        expect(combo?.version).toBe('0.0.24');
         expect(combo?.rules).toBeDefined();
         expect(combo?.rules).toContain('context-and-tools');
         expect(combo?.rules).toContain('execution-terminal');
-        expect(combo?.rules).toContain('karpathy-ste100-discipline');
+        expect(combo?.rules).not.toContain('karpathy-ste100-discipline');
     });
 });
```

---

### 5. [MODIFY] test/commands/global-commands.test.ts
- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `1`
- **Depends On**: `none`
- **Context**: Cập nhật test cài rule global sang rule ID mới `typescript-architecture`.
- **Target Symbols / AST Seams**: `createRuleCommand`, `readInstalledLockfile`
- **Invariants**: File cài ra đúng tên `.gemini/config/rules/02-typescript-architecture.md`.

- [x] Đổi `next-architecture-stack` → `typescript-architecture` và `02-next-architecture-stack.md` → `02-typescript-architecture.md`.

```diff
--- a/test/commands/global-commands.test.ts
+++ b/test/commands/global-commands.test.ts
@@ -86,13 +86,13 @@
         };
 
         const cmd = createRuleCommand(deps as ProgramDeps);
-        await cmd.parseAsync(['node', 'test', tempHome, 'next-architecture-stack', '--tool', 'antigravity', '--global']);
+        await cmd.parseAsync(['node', 'test', tempHome, 'typescript-architecture', '--tool', 'antigravity', '--global']);
 
-        const ruleDest = join(tempHome, '.gemini/config/rules/02-next-architecture-stack.md');
+        const ruleDest = join(tempHome, '.gemini/config/rules/02-typescript-architecture.md');
         expect(existsSync(ruleDest)).toBe(true);
 
         const lock = await readInstalledLockfile(tempHome, true);
-        expect(lock.installed.rules?.['next-architecture-stack']).toBeDefined();
+        expect(lock.installed.rules?.['typescript-architecture']).toBeDefined();
         expect(existsSync(join(tempHome, '.gitignore'))).toBe(false);
     });
```

---

### 6. [MODIFY] test/commands/combo/combo.test.ts
- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `1`
- **Depends On**: `none`
- **Context**: Cập nhật đường dẫn file rule kỳ vọng của `frontend-flow` trong test combo.
- **Target Symbols / AST Seams**: `createProgram`
- **Invariants**: `frontend-flow` cài đúng `02-typescript-architecture.md`.

- [x] Đổi `02-next-architecture-stack.md` → `02-typescript-architecture.md`.

```diff
--- a/test/commands/combo/combo.test.ts
+++ b/test/commands/combo/combo.test.ts
@@ -110,7 +110,7 @@
 
             await program.parseAsync(['combo', 'frontend-flow', '--global', '--tool', 'cursor'], { from: 'user' });
 
-            expect(existsSync(join(tempHome, '.cursor', 'rules', '02-next-architecture-stack.md'))).toBe(true);
+            expect(existsSync(join(tempHome, '.cursor', 'rules', '02-typescript-architecture.md'))).toBe(true);
             expect(existsSync(join(tempHome, '.cursor', 'skills', 'only-one-nextjs-development', 'SKILL.md'))).toBe(true);
             expect(writes.join('\n')).toContain('Rules:');
             expect(writes.join('\n')).toContain('Skills:');
```

---

### 7. [MODIFY] assets/agents/rules/01-context-and-tools.md
- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: `2`
- **Depends On**: `1`
- **Context**: Nén gọn rule `always_on` `01-context-and-tools.md` xuống ~12 dòng và gỡ bỏ 3 đoạn dài về Git Nexus để tiết kiệm token ở mọi lượt chat.
- **Target Symbols / AST Seams**: YAML frontmatter (`alwaysApply: true`, `trigger: always_on`)
- **Invariants**: Giữ nguyên ý cốt lõi: narrow scope discovery, ask before guessing, bounded edits, minimal context.

- [x] Nén nội dung `01-context-and-tools.md` và giữ chuẩn frontmatter YAML.

```diff
--- a/assets/agents/rules/01-context-and-tools.md
+++ b/assets/agents/rules/01-context-and-tools.md
@@ -7,22 +7,10 @@
 # CONTEXT & TOOLING
 
 ## Discovery
-
-- Start from user-provided files and the narrowest relevant scope. Expand only when evidence shows the current scope is insufficient; never scan the repository without a concrete query.
-- Before broad discovery or any multi-file change, inspect direct dependencies, callers, and blast radius. Trivial, isolated edits do not require it.
-- Repository-wide exact-symbol search is allowed when needed to prove complete usage, compatibility, or removal safety.
-- When Git Nexus MCP is installed and available, prefer its semantic repository search for discovery. Use local exact search as fallback when Git Nexus is unavailable or when exact-symbol proof is required.
-- Evaluate Git Nexus search performance against the narrowest equivalent local search before relying on it for broad discovery. Record latency, result relevance, and scope covered; use the faster method when relevance and completeness are equivalent.
-- When Git Nexus reports stale, missing, or incompatible analysis data, run `npx gitnexus analyze . --force --skip-agents-md` from repository root, then retry the Git Nexus operation. Do not treat stale graph results as current. If re-analysis fails, report its error and use narrow local search as fallback.
+- Start from user-provided files and the narrowest relevant scope; never scan the repo without a concrete query.
+- Inspect direct dependencies, callers, and blast radius before multi-file changes. Use exact-symbol search when proving usage or removal safety.
 
 ## Intent & Scope
-
-- If critical details are missing, ambiguous, or conflicting, **stop and ask targeted clarifying questions before editing**. Do not infer requirements or choose product behavior on the user's behalf.
-- Do not infer a business contract from one implementation. Validate against relevant schemas, constraints, tests, call sites, configuration, and confirmed user requirements.
-- Modify only requested behavior and directly required supporting files, such as tests, types, exports, generated artifacts, snapshots, migrations, and lockfiles.
-- Report unexpected scope expansion before editing; get approval when it adds product behavior or affects unrelated areas.
-
-## Minimal Context
-
-- Load only relevant targets, dependencies, callers, tests, fixtures, contracts, configuration, and runtime wiring.
-- Prefer direct relationships first; expand only when evidence indicates indirect impact.
+- Stop and ask targeted questions when requirements are missing, ambiguous, or conflicting.
+- Validate contracts against schemas, types, tests, and call sites — never guess from one implementation.
+- Modify only requested behavior and directly required supporting files; report unexpected scope expansion before editing.
```

---

### 8. [NEW] assets/agents/rules/02-typescript-architecture.md
- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: `2`
- **Depends On**: `1, 2`
- **Context**: Tạo rule hợp nhất `02-typescript-architecture.md` thay cho 2 file Next/Nest gần như trùng nhau 95%.
- **Target Symbols / AST Seams**: YAML frontmatter (`globs: "**/*.{ts,tsx,jsx,js}"`, `alwaysApply: false`, `trigger: model_decision`)
- **Invariants**: Frontmatter khớp chính xác metadata trong `assets/agents/rules/index.ts`.

- [x] Tạo `assets/agents/rules/02-typescript-architecture.md` ngắn gọn, giữ đủ chuẩn strict TypeScript, public contracts, và verification.

```diff
--- /dev/null
+++ b/assets/agents/rules/02-typescript-architecture.md
@@ -0,0 +1,22 @@
+---
+description: "Strict TypeScript architecture, runtime boundaries, public contracts, and verification guidelines"
+globs: "**/*.{ts,tsx,jsx,js}"
+alwaysApply: false
+trigger: model_decision
+---
+
+# RULE 2: TYPESCRIPT ARCHITECTURE & CONTRACTS
+
+## 1. Evidence & Boundaries
+- Inspect `package.json` scripts, `tsconfig`, aliases, and existing conventions before editing.
+- Keep business, transport, persistence, presentation, and infrastructure layers separated; keep units small and single-responsibility.
+
+## 2. TypeScript & Runtime Safety
+- Maintain strict TypeScript (`noImplicitAny`); avoid undocumented `any`, prefer explicit types or narrowed `unknown`.
+- Use named interfaces/type aliases for public boundaries and validate untrusted runtime input.
+- Preserve public contracts; breaking changes require explicit approval, migration notes, and tests.
+
+## 3. Quality & Verification
+- Prefer TDD for behavior changes and bug fixes; test observable behavior rather than private internals.
+- Run focused tests and typecheck before reporting completion; report any skipped check with reason.
+- For Next.js or NestJS tasks, activate `only-one-nextjs-development` or `only-one-nestjs-development` skills respectively.
```

---

### 9. [MODIFY] assets/agents/rules/03-execution-terminal.md
- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: `2`
- **Depends On**: `1`
- **Context**: Nén gọn rule `always_on` `03-execution-terminal.md` từ 36 dòng → ~10 dòng, giữ nguyên đầy đủ lệnh cấm `sleep`/busy-wait và 5 phương án thay thế hợp lệ.
- **Target Symbols / AST Seams**: YAML frontmatter (`alwaysApply: true`, `trigger: always_on`)
- **Invariants**: Không làm mất bất kỳ quy tắc chống `sleep`/polling nào.

- [x] Nén nội dung `03-execution-terminal.md`.

```diff
--- a/assets/agents/rules/03-execution-terminal.md
+++ b/assets/agents/rules/03-execution-terminal.md
@@ -6,31 +6,12 @@
 
 # RULE 3: EXECUTION & TERMINAL
 
-## 1. No Sleep / No Busy-Wait
+## No Sleep / No Busy-Wait
+- **NEVER** run `sleep` commands or poll/busy-wait in iterative terminal loops (`ps`, log polling).
+- Approved waiting strategies only:
+  1. Set a sufficient `WaitMsBeforeAsync` directly on the command.
+  2. Start long-running processes with `IsDaemon: true` and inspect logs once at a deterministic later step.
+  3. Use a single one-shot readiness check (`wait-on`, `nc -z -w`, `curl --retry`).
+  4. Use event-driven `schedule` / background task notifications instead of polling.
+  5. Hard-stop on timeout and report current status to the user.
```

---

### 10. [DELETE] assets/agents/rules/02-next-architecture-stack.md
- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: `2`
- **Depends On**: `8`
- **Context**: Xóa file rule Next.js cũ đã được gộp vào `02-typescript-architecture.md`.
- **Target Symbols / AST Seams**: `02-next-architecture-stack.md`
- **Invariants**: Không còn file rule trùng lặp.

- [x] Xóa `assets/agents/rules/02-next-architecture-stack.md`.

```diff
--- a/assets/agents/rules/02-next-architecture-stack.md
+++ /dev/null
@@ -1,40 +0,0 @@
-// Merged into assets/agents/rules/02-typescript-architecture.md
```

---

### 11. [DELETE] assets/agents/rules/02-nest-architecture-stack.md
- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: `2`
- **Depends On**: `8`
- **Context**: Xóa file rule NestJS cũ đã được gộp vào `02-typescript-architecture.md`.
- **Target Symbols / AST Seams**: `02-nest-architecture-stack.md`
- **Invariants**: Không còn file rule trùng lặp.

- [x] Xóa `assets/agents/rules/02-nest-architecture-stack.md`.

```diff
--- a/assets/agents/rules/02-nest-architecture-stack.md
+++ /dev/null
@@ -1,40 +0,0 @@
-// Merged into assets/agents/rules/02-typescript-architecture.md
```

---

### 12. [DELETE] assets/agents/rules/04-karpathy-ste100-discipline.md
- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: `2`
- **Depends On**: `1`
- **Context**: Xóa file rule Karpathy/STE-100 vì trùng 100% với skill `assets/agents/skills/karpathy-ste100-discipline/SKILL.md`.
- **Target Symbols / AST Seams**: `04-karpathy-ste100-discipline.md`
- **Invariants**: Giữ nguyên skill `karpathy-ste100-discipline`.

- [x] Xóa `assets/agents/rules/04-karpathy-ste100-discipline.md`.

```diff
--- a/assets/agents/rules/04-karpathy-ste100-discipline.md
+++ /dev/null
@@ -1,60 +0,0 @@
-// Removed redundant rule; superseded by assets/agents/skills/karpathy-ste100-discipline/SKILL.md
```

---

### 13. [MODIFY] assets/agents/rules/index.ts
- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2`
- **Depends On**: `7, 8, 9, 10, 11, 12`
- **Context**: Cập nhật `RULES` manifest chỉ khai báo đúng 3 rules tinh gọn (`context-and-tools` `0.0.3`, `typescript-architecture` `0.0.1`, `execution-terminal` `0.0.3`).
- **Target Symbols / AST Seams**: `RULES`
- **Invariants**: 100% `sourceFile`, `alwaysApply`, `trigger`, `globs` khớp với file `.md` trên đĩa.

- [x] Cập nhật mảng `RULES` còn 3 entry chuẩn.

```diff
--- a/assets/agents/rules/index.ts
+++ b/assets/agents/rules/index.ts
@@ -3,54 +3,32 @@
 
 export const RULES: RuleManifest[] = [
     {
-        id: 'next-architecture-stack',
-        version: '0.0.2',
-        description: 'Next.js architecture, strict TypeScript, runtime boundaries, public contracts, and verification guidelines',
-        sourceFile: '02-next-architecture-stack.md',
+        id: 'context-and-tools',
+        version: '0.0.3',
+        description: 'Context Minimization — enforce dependency discovery and minimal file context loading before edits',
+        sourceFile: '01-context-and-tools.md',
         supportedTargets: [AllowedToolId.Antigravity, AllowedToolId.Claude, AllowedToolId.Cursor],
-        requiredSkills: ['only-one-nextjs-development'],
+        alwaysApply: true,
+        trigger: 'always_on',
+    },
+    {
+        id: 'typescript-architecture',
+        version: '0.0.1',
+        description: 'Strict TypeScript architecture, runtime boundaries, public contracts, and verification guidelines',
+        sourceFile: '02-typescript-architecture.md',
+        supportedTargets: [AllowedToolId.Antigravity, AllowedToolId.Claude, AllowedToolId.Cursor],
         alwaysApply: false,
         globs: '**/*.{ts,tsx,jsx,js}',
         trigger: 'model_decision',
     },
     {
-        id: 'nest-architecture-stack',
-        version: '0.0.2',
-        description: 'NestJS backend architecture, strict TypeScript, public contracts, and verification guidelines',
-        sourceFile: '02-nest-architecture-stack.md',
-        supportedTargets: [AllowedToolId.Antigravity, AllowedToolId.Claude, AllowedToolId.Cursor],
-        requiredSkills: ['only-one-nestjs-development'],
-        alwaysApply: false,
-        globs: '**/*.{ts,tsx,jsx,js}',
-        trigger: 'model_decision',
-    },
-    {
-        id: 'context-and-tools',
-        version: '0.0.2',
-        description: 'Context Minimization — enforce dependency discovery and minimal file context loading before edits',
-        sourceFile: '01-context-and-tools.md',
-        supportedTargets: [AllowedToolId.Antigravity, AllowedToolId.Claude, AllowedToolId.Cursor],
-        alwaysApply: true,
-        trigger: 'always_on',
-    },
-    {
         id: 'execution-terminal',
-        version: '0.0.2',
+        version: '0.0.3',
         description: 'No-Sleep / No Busy-Wait — ban sleep commands and polling loops; enforce approved async alternatives',
         sourceFile: '03-execution-terminal.md',
         supportedTargets: [AllowedToolId.Antigravity, AllowedToolId.Claude, AllowedToolId.Cursor],
         alwaysApply: true,
         trigger: 'always_on',
     },
-    {
-        id: 'karpathy-ste100-discipline',
-        version: '0.0.3',
-        description: "Andrej Karpathy's 4 Core Disciplines and 80% ASD-STE100 Aviation Technical Writing Specification",
-        sourceFile: '04-karpathy-ste100-discipline.md',
-        supportedTargets: [AllowedToolId.Antigravity, AllowedToolId.Claude, AllowedToolId.Cursor],
-        requiredSkills: ['karpathy-ste100-discipline'],
-        alwaysApply: false,
-        globs: '**/*.md',
-        trigger: 'model_decision',
-    },
 ];
```

---

### 14. [NEW] assets/agents/skills/only-one-agent-setup/SKILL.md
- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: `3`
- **Depends On**: `13`
- **Context**: Tạo skill đổi tên `only-one-agent-setup` tập trung 100% vào Agent Workspace (skills, rules, hooks, mcps, subagents, combos, packages) với Proposal-First Approval Gate và chuyển hướng IDE/shell sang `/only-one-ide-setup`.
- **Target Symbols / AST Seams**: `only-one-agent-setup` frontmatter
- **Invariants**: Bắt buộc `--dry-run --json` → Báo cáo Đề xuất → User duyệt → `--yes --json`.

- [x] Tạo `assets/agents/skills/only-one-agent-setup/SKILL.md`.

```diff
--- /dev/null
+++ b/assets/agents/skills/only-one-agent-setup/SKILL.md
@@ -0,0 +1,48 @@
+---
+name: only-one-agent-setup
+description: Agent-First setup skill for managing AI agent assets (skills, rules, hooks, MCPs, subagents, combos, packages) with a mandatory proposal approval gate.
+---
+
+# Only-One Agent Setup (Agent Workspace Manager)
+
+## Scope Boundary
+- **In-Scope**: Skills, Rules, Hooks, MCP servers, Sub-agents, Combos, and Packages (`only-one setup`).
+- **Out-of-Scope**: VS Code / Cursor / Antigravity `settings.json`, editor extensions, or Git/shell profiles → redirect the user to **`/only-one-ide-setup`**.
+
+## Core Rule — Proposal-First Approval Gate (MANDATORY)
+- **NEVER** mutate workspace or global IDE agent files before presenting a Proposal Report and receiving explicit user approval.
+- Always invoke `only-one setup` with `--dry-run --json` first to inspect exact targets, tools, and scope.
+
+## Step-by-Step Protocol
+
+### Step 1 — Understand Request & Dry-Run Proposal (Read-Only)
+1. Map the user's request to unified CLI flags:
+   - Universal core flow: `--combo only-one-setup`
+   - Stack combos: `--combo backend-flow` (NestJS) or `--combo frontend-flow` (Next.js)
+   - Specific assets: `--skill <csv>`, `--rule <csv>`, `--mcp <csv>`, `--package <csv>`, `--configs <csv>`
+   - Refresh/prune orphaned rules & skills: `--update --prune`
+   - Target IDEs & Scope: `--tool <antigravity,claude,cursor,codex>` and `--global`
+2. Run the read-only preview:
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
+STOP and wait for explicit user approval before running any mutating command.
+
+### Step 3 — Execute After Explicit User Approval
+1. Run the approved command non-interactively:
+   ```bash
+   npx only-one setup <approved-flags> --yes --json
+   ```
+2. Report the structured JSON outcome and recommend `/only-one-doctor` to verify health & security.
```

---

### 15. [DELETE] assets/agents/skills/only-one-setup/SKILL.md
- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: `3`
- **Depends On**: `14`
- **Context**: Xóa thư mục skill cũ `assets/agents/skills/only-one-setup/` sau khi đổi tên sang `only-one-agent-setup`.
- **Target Symbols / AST Seams**: `assets/agents/skills/only-one-setup/SKILL.md`
- **Invariants**: Không để tồn tại song song cả 2 thư mục `only-one-setup` và `only-one-agent-setup`.

- [x] Xóa `assets/agents/skills/only-one-setup/SKILL.md` (và thư mục rỗng `assets/agents/skills/only-one-setup/`).

```diff
--- a/assets/agents/skills/only-one-setup/SKILL.md
+++ /dev/null
@@ -1,48 +0,0 @@
-// Renamed to assets/agents/skills/only-one-agent-setup/SKILL.md
```

---

### 16. [NEW] assets/agents/skills/only-one-ide-setup/SKILL.md
- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: `3`
- **Depends On**: `14`
- **Context**: Tạo skill mới `/only-one-ide-setup` tách riêng cho việc đồng bộ VS Code / Cursor / Antigravity `settings.json`, extensions, và Git/shell profile với Proposal-First Approval Gate.
- **Target Symbols / AST Seams**: `only-one-ide-setup` frontmatter
- **Invariants**: Luôn quét hiện trạng (read-only) → Báo cáo Đề xuất → User duyệt → mới chạy `setting-vs`, `extensions-vs`, hoặc `git`.

- [x] Tạo `assets/agents/skills/only-one-ide-setup/SKILL.md`.

```diff
--- /dev/null
+++ b/assets/agents/skills/only-one-ide-setup/SKILL.md
@@ -0,0 +1,43 @@
+---
+name: only-one-ide-setup
+description: Agent-First DevEnv setup skill for syncing VS Code, Cursor, and Antigravity editor settings, extensions, and Git/shell profiles with a mandatory proposal approval gate.
+---
+
+# Only-One IDE Setup (Editor & DevEnv Manager)
+
+## Scope Boundary
+- **In-Scope**: Editor `settings.json` (`only-one setting-vs`), IDE extensions (`only-one extensions-vs`), and Git Bash / `.bashrc` / `.zshrc` profiles (`only-one git`).
+- **Out-of-Scope**: AI Agent skills, rules, hooks, MCPs, subagents, or combos → redirect the user to **`/only-one-agent-setup`**.
+
+## Core Rule — Proposal-First Approval Gate (MANDATORY)
+- **NEVER** modify user editor `settings.json`, install extensions, or overwrite `.bashrc`/`.zshrc` without presenting a Proposal Report and receiving explicit user approval.
+
+## Step-by-Step Protocol
+
+### Step 1 — Inspect Current IDE & DevEnv State (Read-Only)
+1. Identify which target editors the user wants (`vscode`, `cursor`, `antigravity`, `all`) and which categories (`settings`, `extensions`, `git-shell`).
+2. Run `npx only-one doctor --editor <target> --json` (read-only) to inspect missing `settings.json` or missing extensions.
+
+### Step 2 — Present Proposal Report & Wait for Approval
+Present a concise table to the user containing:
+- **Target Editor(s) / Shell Profile**
+- **Planned Changes** (settings keys to merge, missing extension IDs to install, or shell snippets to sync)
+- **Exact Command(s)** to be executed:
+  - Settings: `npx only-one setting-vs --editors <ids>`
+  - Extensions: `npx only-one extensions-vs --editors <ids>`
+  - Git/Shell: `npx only-one git --profile <bash|zsh|all> --snippets <ids>`
+
+STOP and wait for explicit user approval before running any mutating command.
+
+### Step 3 — Execute Approved Sync & Verify
+1. Run ONLY the approved command(s).
+2. Re-run `npx only-one doctor --editor <target> --json` to confirm IDE settings and extensions status.
```

---

### 17. [MODIFY] assets/agents/skills/index.ts
- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `3`
- **Depends On**: `14, 15, 16`
- **Context**: Cập nhật `SKILLS` manifest: đổi `only-one-setup` → `only-one-agent-setup` và đăng ký thêm `only-one-ide-setup`.
- **Target Symbols / AST Seams**: `SKILLS`
- **Invariants**: Mọi `name` khớp chính xác tên thư mục trong `assets/agents/skills/`.

- [x] Đổi entry `only-one-setup` → `only-one-agent-setup` và thêm entry `only-one-ide-setup`.

```diff
--- a/assets/agents/skills/index.ts
+++ b/assets/agents/skills/index.ts
@@ -380,9 +380,16 @@
         requiredSkills: ['i-have-adhd', 'karpathy-ste100-discipline'],
     },
     {
-        name: 'only-one-setup',
+        name: 'only-one-agent-setup',
         version: '0.0.1',
-        description: 'Agent-First unified setup skill with mandatory proposal approval gate before mutating workspace or global IDE configs.',
+        description: 'Agent-First setup skill for managing AI agent assets (skills, rules, hooks, MCPs, subagents, combos) with a mandatory proposal approval gate.',
+        sourceType: 'local',
+        requiredSkills: ['i-have-adhd'],
+    },
+    {
+        name: 'only-one-ide-setup',
+        version: '0.0.1',
+        description: 'Agent-First DevEnv setup skill for syncing editor settings, extensions, and Git/shell profiles with a mandatory proposal approval gate.',
         sourceType: 'local',
         requiredSkills: ['i-have-adhd'],
     },
```

---

### 18. [MODIFY] assets/agents/combos/index.ts
- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `3`
- **Depends On**: `13, 17`
- **Context**: Đồng bộ `COMBOS`: `frontend-flow` & `backend-flow` dùng chung `typescript-architecture`; `only-one-setup` (bump `0.0.24`) đăng ký `only-one-agent-setup` + `only-one-ide-setup` và 2 core rules `context-and-tools`, `execution-terminal`.
- **Target Symbols / AST Seams**: `COMBOS`
- **Invariants**: Toàn bộ tham chiếu `skills` và `rules` đều tồn tại trong `SKILLS` và `RULES`.

- [x] Cập nhật `rules` của `frontend-flow` và `backend-flow` sang `['typescript-architecture']`.
- [x] Cập nhật `only-one-setup` version → `'0.0.24'`, `skills` đổi `only-one-setup` → `only-one-agent-setup` + thêm `only-one-ide-setup`, và `rules` → `['context-and-tools', 'execution-terminal']`.

```diff
--- a/assets/agents/combos/index.ts
+++ b/assets/agents/combos/index.ts
@@ -10,7 +10,7 @@
         supportedAgents: ['antigravity', 'cursor', 'claude', 'windsurf', 'codex'],
         packages: ['ui-ux-pro-max-cli'],
         skills: ['only-one-nextjs-development'],
-        rules: ['next-architecture-stack'],
+        rules: ['typescript-architecture'],
         subagents: ['browser-tester', 'codebase-scout'],
     },
     {
@@ -21,12 +21,12 @@
         scope: 'global',
         supportedAgents: ['antigravity', 'cursor', 'claude', 'codex'],
         skills: ['only-one-nestjs-development'],
-        rules: ['nest-architecture-stack'],
+        rules: ['typescript-architecture'],
         subagents: ['api-tester', 'terminal-runner', 'codebase-scout'],
     },
     {
         id: 'only-one-setup',
-        version: '0.0.23',
+        version: '0.0.24',
         name: 'Only One Universal Setup',
         description:
             'Stack-agnostic end-to-end SDLC and MCP toolkit: Ideation, dual-layer planning, quality gates, security, testing, review, and PR automation',
@@ -77,9 +77,10 @@
             'only-one-evolve',
             'only-one-pr-git',
             'only-one-publish',
-            'only-one-setup',
+            'only-one-agent-setup',
+            'only-one-ide-setup',
             'only-one-doctor',
         ],
-        rules: ['context-and-tools', 'execution-terminal', 'karpathy-ste100-discipline'],
+        rules: ['context-and-tools', 'execution-terminal'],
         hooks: ['pre-tool-dispatcher', 'post-stop-dispatcher'],
     },
 ];
```

---

### 19. [MODIFY] test/packages/doubtDrivenDevelopmentPackage.test.ts
- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `3`
- **Depends On**: `18`
- **Context**: Đồng bộ version kỳ vọng của combo `only-one-setup` sang `0.0.24`.
- **Target Symbols / AST Seams**: `COMBOS`
- **Invariants**: Giữ nguyên assertion kiểm tra `doubt-driven-development`.

- [x] Đổi `0.0.23` → `0.0.24`.

```diff
--- a/test/packages/doubtDrivenDevelopmentPackage.test.ts
+++ b/test/packages/doubtDrivenDevelopmentPackage.test.ts
@@ -24,7 +24,7 @@
         const combo = COMBOS.find((c) => c.id === 'only-one-setup');
 
         expect(combo).toBeDefined();
-        expect(combo?.version).toBe('0.0.23');
+        expect(combo?.version).toBe('0.0.24');
         expect(combo?.packages).toContain('doubt-driven-development');
     });
```

---

## Section 3. Test Cases & Verification Matrix

### 3.1. Automated Unit & Integration Matrix (BDD)

| Test ID | Scenario | Given | When | Then | Target Test Command |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-01` | 3 Lean Rules Contract | `RULES` manifest và các file `.md` trên đĩa | Chạy `progressiveDisclosureContracts.test.ts` | Đúng 3 rules (`context-and-tools`, `typescript-architecture`, `execution-terminal`) khớp frontmatter | `npx vitest run test/rules/progressiveDisclosureContracts.test.ts` |
| `TC-02` | Rule Dependencies Parity | `RULES` đã gỡ 3 rule trùng lặp | Chạy `rule-dependencies.test.ts` | `typescript-architecture` valid, không còn rule ID cũ | `npx vitest run test/core/rule-dependencies.test.ts` |
| `TC-03` | Split Skills in Universal Combo | `COMBOS` và `SKILLS` đã cập nhật | Chạy `test/core/combo.test.ts` & `test/combo/smartOverwriteSync.test.ts` | Combo `only-one-setup` v`0.0.24` chứa `only-one-agent-setup`, `only-one-ide-setup`, `only-one-doctor` và 2 core rules | `npx vitest run test/core/combo.test.ts test/combo/smartOverwriteSync.test.ts test/packages/doubtDrivenDevelopmentPackage.test.ts` |
| `TC-04` | Global & Combo Rule Install | Cài rule/combo trên thư mục tạm | Chạy `global-commands.test.ts` & `combo.test.ts` | Cài đúng `02-typescript-architecture.md` | `npx vitest run test/commands/global-commands.test.ts test/commands/combo/combo.test.ts` |

### 3.2. Runtime Sanity & Trial Execution Steps

#### Trial 1: [CLI] Full Test Suite & Build Gate
- **Command**: `npm test && npm run build`
- **Expected Exit Code**: `0`
- **Expected Output Pattern**: Toàn bộ Vitest test pass, `prettier --check`, `eslint`, và `tsc` pass 0 errors.
- **Timeout**: `120s`

---

## Section 4. Execution Checklist & Progress

### Wave 1 — QA (Test-First Red Gate)
- [x] **Task 1**: `[MODIFY] test/rules/progressiveDisclosureContracts.test.ts`
- [x] **Task 2**: `[MODIFY] test/core/rule-dependencies.test.ts`
- [x] **Task 3**: `[MODIFY] test/core/combo.test.ts`
- [x] **Task 4**: `[MODIFY] test/combo/smartOverwriteSync.test.ts`
- [x] **Task 5**: `[MODIFY] test/commands/global-commands.test.ts`
- [x] **Task 6**: `[MODIFY] test/commands/combo/combo.test.ts`

### Wave 2 — Dev (Lean 3-Rule Consolidation)
- [x] **Task 7**: `[MODIFY] assets/agents/rules/01-context-and-tools.md`
- [x] **Task 8**: `[NEW] assets/agents/rules/02-typescript-architecture.md`
- [x] **Task 9**: `[MODIFY] assets/agents/rules/03-execution-terminal.md`
- [x] **Task 10**: `[DELETE] assets/agents/rules/02-next-architecture-stack.md`
- [x] **Task 11**: `[DELETE] assets/agents/rules/02-nest-architecture-stack.md`
- [x] **Task 12**: `[DELETE] assets/agents/rules/04-karpathy-ste100-discipline.md`
- [x] **Task 13**: `[MODIFY] assets/agents/rules/index.ts`

### Wave 3 — Skills Split & Combo Sync
- [x] **Task 14**: `[NEW] assets/agents/skills/only-one-agent-setup/SKILL.md`
- [x] **Task 15**: `[DELETE] assets/agents/skills/only-one-setup/SKILL.md`
- [x] **Task 16**: `[NEW] assets/agents/skills/only-one-ide-setup/SKILL.md`
- [x] **Task 17**: `[MODIFY] assets/agents/skills/index.ts`
- [x] **Task 18**: `[MODIFY] assets/agents/combos/index.ts`
- [x] **Task 19**: `[MODIFY] test/packages/doubtDrivenDevelopmentPackage.test.ts`
