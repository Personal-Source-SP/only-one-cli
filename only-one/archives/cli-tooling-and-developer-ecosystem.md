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
archived_at: 2026-12-24T23:11:55+07:00
status: active
references:
  - only-one/archives/workflow-and-sdlc-systems.md
  - only-one/archives/asset-versioning-and-sync-systems.md
  - only-one/archives/herdr-workspace-layout.md
affected_modules:
  - src/cli/index.ts
  - src/commands/setup/command.ts
  - src/commands/doctor
  - src/core/doctor/security-audit.ts
  - src/core/linter/sync.ts
  - assets/devenv/linter/manifest.json
  - assets/devenv/linter/index.js
  - assets/devenv/linter/presets/index.js
  - scripts/postbuild-paths.cjs
  - scripts/publish.js
  - eslint.config.mjs
  - eslint-rules
---

# Archive: Unified CLI Surface, Doctor Security Audit & ESLint Governance

## 1. Core Value & Active Invariants
- **5-Command Public CLI Surface (`CLI-014`)**: [src/cli/index.ts](../../src/cli/index.ts) exposes 5 public commands (`setup`, `doctor`, `setting-vs`, `extensions-vs`, `git`); legacy install subcommands remain hidden via `{ hidden: true }`.
- **Unified Setup Facade (`src/commands/setup/command.ts`)**: Single entrypoint supporting `--combo`, `--skill`, `--rule`, `--mcp`, `--package`, `--configs`, `--linter [stacks] --severity <warn|error>`, `--update`, `--prune`, `--dry-run`, `--yes`, `--json`.
- **Deterministic ESLint v9 Governance (`CORE-014`)**:
  - **8 Presets & 40 Custom Rules**: [manifest.json](../../assets/devenv/linter/manifest.json) is the source of truth; 100% `error`, zero `off`/`warn`. See [README](../../assets/devenv/linter/README.md) for showcases.
    - Presets: `typescript`, `clean-code`, `imports`, `reactjs`, `nextjs`, `nestjs`, `jest`, `design-system`.
    - Rules by group: `architecture` (1), `typescript` (4), `clean-code` (5), `reactjs` (6), `nextjs` (7), `nestjs` (10), `tests` (3), `design-system` (3), `i18n` (1).
    - Structure rules `architecture/nextjs-structure` and `architecture/nestjs-structure` live in `rules/architecture/` but belong to the `nextjs` and `nestjs` groups.
  - [src/core/linter/sync.ts](../../src/core/linter/sync.ts) syncs 3-folder layout `eslint-rules/{presets,rules,custom}`, modular global ignore profiles (`assets/devenv/linter/ignores/{global,index,nestjs,nextjs,reactjs}.js` + `combos.json`), tracks both `rules/*` and `presets/*` in `only-one/installed.json` (`ADD`/`UPDATE`/`KEEP`/`DELETE`, `installedVersion`, `contentChanged` without leaking orphaned presets into `items`), auto-detects stacks (incl. `tests`), reports `missingPresetPlugins` & `untrackedLocalRules`, scaffolds `custom/index.mjs` once, and never overwrites/prunes `custom/`.
  - Recent verified linter parity updates (`0e8ee0d`, `21a6a13`, `ca3e2f9`, `3a41ed0`): `func-style` in `presets/clean-code.js`, app-router test ignores in `rules/nextjs/app-router-conventions.js`, multiline `const` separation & declaration-to-logic transitions in `rules/clean-code/statement-spacing.js`, and agent-readability preset rules across `presets/{clean-code,typescript}.js`.
  - Repo root [eslint.config.mjs](../../eslint.config.mjs) is import-only (delegating to `eslint-rules/custom/index.mjs`); managed in chat via `/only-one-setup eslint` (deep `src/` filter + `off`/`warn` audit) and `/only-one-eslint-rule` (Config-First Gate + SSOT merge).
- **Doctor Health & Zero-Leak Security Audit (`CLI-015`)**: [src/core/doctor/security-audit.ts](../../src/core/doctor/security-audit.ts) audits Skills Health, 17 Hooks Health, 11 Sub-agents Health (resolving `~/.gemini/config/agents`, `~/.claude/agents`, `~/.cursor/agents`, `.agents/agents`), Archive Graph Lint, and redacted plaintext secret scanning (`prefix + '***'`). Supports comma-separated `--editor` filtering (defaulting to `antigravity,claude` on `--json`/non-interactive) and bypasses prompts on `--json`.
- **Doctor Multi-Tool & MCP Health**: Doctor checks every selected tool, not only the first. [mcp-health.ts](../../src/core/doctor/mcp-health.ts) checks MCP configs without network calls. Plaintext tokens in home configs are warnings, because Antigravity has no documented `${VAR}` support.
- **Version SSOT**: [src/constants/version.ts](../../src/constants/version.ts) reads the version from `package.json`; never hardcode it.
- **Setup Herdr**: `setup --herdr <install|remove>` is described in [herdr-workspace-layout.md](herdr-workspace-layout.md).
- **Pure TypeScript/Node.js CLI (`CORE-012`)**: Removed Go TUI (`src/tui/`, `bin/`, `scripts/build-go.js`), `structure-generate`, `workflow`, CocoIndex, and Timesheet. Ships `["dist", "assets"]`.
- **Postbuild ESM Mapping & Pre-Build Gate (`CLI-008`, `CLI-009`, `CORE-007`, `CORE-008`)**: [scripts/postbuild-paths.cjs](../../scripts/postbuild-paths.cjs) rewrites domain aliases to relative `.js` paths; `npm run build` gates on `format:check -> lint -> tsc -> postbuild-paths.cjs`; repo-internal linter lives in `eslint-rules/`.
- **Safe Prompts & Scoped Publishing (`CLI-011`, `CLI-013`)**: Empty choice guard prevents Inquirer crashes; [scripts/publish.js](../../scripts/publish.js) supports `--target github` with ephemeral `.npmrc` cleanup in `finally` and secret sanitizer.

## 2. Build & CLI Architecture
```mermaid
flowchart TD
    subgraph CLI ["5 Public Commands (src/cli/index.ts)"]
        Setup["setup (--combo/--linter/--dry-run --yes --json)"]
        Doctor["doctor (--security --json)"]
        VS["setting-vs / extensions-vs / git"]
    end
    Setup --> LinterSync["src/core/linter/sync.ts → eslint-rules/(presets, rules, custom) + import-only eslint.config.mjs"]
    Doctor --> Sec["src/core/doctor/security-audit.ts"]
```

## 3. Verification Evidence
- Full surface verified via `test/core/linter/presets-and-ssot.test.ts`, `test/core/linter/sync.test.ts`, `test/core/linter/consolidated-rules.test.ts`, `test/core/linter/rules/*.test.ts`, `test/skills/eslint-rule-skill.test.ts`, `test/commands/setup/linter.test.ts`, `test/commands/doctor/doctor-security-health.test.ts`, `test/commands/doctor/doctor-multi-tool.test.ts`, and `npm test && npm run build`.
