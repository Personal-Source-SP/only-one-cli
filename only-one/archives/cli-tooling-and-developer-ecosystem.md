---
id: cli-tooling-and-developer-ecosystem
title: Unified Agent-First CLI Surface, Doctor Security Audit, Deterministic ESLint v9 Governance & Pure Node.js Build
domain: cli
triggers:
  - "src/cli/**"
  - "src/commands/**"
  - "src/core/doctor/**"
  - "src/core/linter/**"
  - "assets/devenv/linter/**"
  - "scripts/**"
  - "eslint-rules/**"
  - "eslint.config.mjs"
  - "package.json"
archived_at: 2026-12-14T12:45:14+07:00
status: active
references:
  - only-one/archives/workflow-and-sdlc-systems.md
  - only-one/archives/asset-versioning-and-sync-systems.md
affected_modules:
  - src/cli/index.ts
  - src/commands/setup/command.ts
  - src/commands/doctor
  - src/core/doctor/security-audit.ts
  - src/core/linter/sync.ts
  - assets/devenv/linter
  - scripts/postbuild-paths.cjs
  - scripts/publish.js
  - eslint.config.mjs
  - eslint-rules
---

# Archive: Unified CLI Surface, Doctor Security Audit & ESLint Governance

## 1. Core Value & Active Invariants
- **5-Command Public CLI Surface (`CLI-014`)**: [src/cli/index.ts](file:///d:/Sources/PERSONAL/only-one-cli/src/cli/index.ts) exposes 5 public commands (`setup`, `doctor`, `setting-vs`, `extensions-vs`, `git`); legacy install subcommands remain hidden via `{ hidden: true }`.
- **Unified Setup Facade (`src/commands/setup/command.ts`)**: Single entrypoint supporting `--combo`, `--skill`, `--rule`, `--mcp`, `--package`, `--configs`, `--linter [stacks] --severity <warn|error>`, `--update`, `--prune`, `--dry-run`, `--yes`, `--json`.
- **Deterministic ESLint v9 Governance (`CORE-014`)**:
  - [assets/devenv/linter/manifest.json](file:///d:/Sources/PERSONAL/only-one-cli/assets/devenv/linter/manifest.json) organizes 20 ESLint v9 AST rules by stack: `global/` (5: `architectural-boundaries`, `async-safety`, `interface-member-ordering`, `no-trivial-assertions`, `no-direct-return-await`), `nextjs/` (7), `nestjs/` (6), `design-system/` (1), `i18n/` (1).
  - [src/core/linter/sync.ts](file:///d:/Sources/PERSONAL/only-one-cli/src/core/linter/sync.ts) auto-detects stacks from `package.json`, previews `[ADD]`/`[UPDATE]`/`[DELETE]` with TypeScript parser warnings, copies standalone rule groups + `only-one.config.mjs`, and tracks `'linter'` in `only-one/installed.json`.
  - Managed in chat via `/only-one-eslint-setup` (Proposal-First Approval Gate, bundled in `only-one-setup` combo v0.0.25).
- **Doctor Health & Zero-Leak Security Audit (`CLI-015`)**: [src/core/doctor/security-audit.ts](file:///d:/Sources/PERSONAL/only-one-cli/src/core/doctor/security-audit.ts) audits Skills Health, 15 Hooks Health, 6 Sub-agents Health (resolving `~/.gemini/config/agents`, `~/.claude/agents`, `~/.cursor/agents`, `.agents/agents`), Archive Graph Lint, and redacted plaintext secret scanning (`prefix + '***'`). Supports comma-separated `--editor` filtering (defaulting to `antigravity,claude` on `--json`/non-interactive) and bypasses prompts on `--json`.
- **Pure TypeScript/Node.js CLI (`CORE-012`)**: Removed Go TUI (`src/tui/`, `bin/`, `scripts/build-go.js`), `structure-generate`, `workflow`, CocoIndex, and Timesheet. Ships `["dist", "assets"]`.
- **Postbuild ESM Mapping & Pre-Build Gate (`CLI-008`, `CLI-009`, `CORE-007`, `CORE-008`)**: [scripts/postbuild-paths.cjs](file:///d:/Sources/PERSONAL/only-one-cli/scripts/postbuild-paths.cjs) rewrites domain aliases to relative `.js` paths; `npm run build` gates on `format:check -> lint -> tsc -> postbuild-paths.cjs`; repo-internal linter lives in `eslint-rules/`.
- **Safe Prompts & Scoped Publishing (`CLI-011`, `CLI-013`)**: Empty choice guard prevents Inquirer crashes; [scripts/publish.js](file:///d:/Sources/PERSONAL/only-one-cli/scripts/publish.js) supports `--target github` with ephemeral `.npmrc` cleanup in `finally` and secret sanitizer.

## 2. Build & CLI Architecture
```mermaid
flowchart TD
    subgraph CLI ["5 Public Commands (src/cli/index.ts)"]
        Setup["setup (--combo/--linter/--dry-run --yes --json)"]
        Doctor["doctor (--security --json)"]
        VS["setting-vs / extensions-vs / git"]
    end
    Setup --> LinterSync["src/core/linter/sync.ts -> assets/devenv/linter/"]
    Doctor --> Sec["src/core/doctor/security-audit.ts"]
```

## 3. Verification Evidence
- Verified via `test/core/linter/sync.test.ts`, `test/core/linter/grouped-rules.test.ts`, `test/commands/setup/linter.test.ts`, `test/commands/setup/setup.test.ts`, `test/commands/doctor/doctor-security-health.test.ts`, `test/commands/no-tui-surface.test.ts`, and `npm test && npm run build`.
