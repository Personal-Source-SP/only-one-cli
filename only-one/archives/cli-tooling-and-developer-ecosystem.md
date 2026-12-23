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
archived_at: 2026-12-23T11:46:42+07:00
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
  - **8 Semantic Presets & 9 Custom Rule Groups (`CORE-014`, `CORE-015`)**: Upgraded from 38 rules/3 presets to 8 semantic presets (`presets/`) and 9 custom rule groups (`rules/`) with READMEs, full code showcase, stack combos, conflict/duplicate resolution, frontend a11y/client rules (`no-unnecessary-use-client`, `no-raw-html-elements`, `icon-button-a11y`), and strict blueprint ESLint parity (100% `error`, zero `off`/`warn`, documented in [assets/devenv/linter/README.md](../../assets/devenv/linter/README.md) & [manifest.json](../../assets/devenv/linter/manifest.json)):
    - `global/` (12): `architectural-boundaries`, `async-safety` *(allows `return await` in `try/catch`; `{ noDirectReturnAwait: false }` for `nestjs`)*, `directory-conventions`, `interface-member-ordering` *(autofix + `groupHandlers` + `TSTypeLiteral`)*, `max-params-interface`, `no-await-in-condition`, `no-inline-object-type`, `no-plain-comments`, `no-type-alias`, `no-type-assertion`, `object-key-order` *(skips top-level return `{}` in `use*.ts`)*, `statement-spacing` *(SSOT replacing `no-blank-line-after-declaration`, defers `.tsx`/`use*.ts` to `declaration-order`)*.
    - `nextjs/` (12): `app-colocation`, `app-parts`, `barrel-imports`, `declaration-order`, `jsx-spacing`, `no-manual-memo` *(opt-in)*, `no-raw-fetch-in-ui`, `no-server-import-in-client`, `no-wrapper-page`, `page-file-isolation`, `type-conventions`, `types-per-entity`.
    - `nestjs/` (10): `class-member-ordering` *(6 groups + `#private`)*, `controller-response`, `controller-structure`, `dto-layout`, `no-db-coupling-in-dto`, `no-db-in-controller`, `no-entity-in-shared`, `no-hardcoded-exception-string`, `no-http-in-service`, `no-types-in-service`.
    - `tests/` (2): `no-trivial-assertions`, `tests-folder-layout`; `design-system/` (1): `strict-design-tokens`; `i18n/` (1): `strict-i18n`.
  - [src/core/linter/sync.ts](../../src/core/linter/sync.ts) syncs 3-folder layout `eslint-rules/{presets,rules,custom}`, modular global ignore profiles (`assets/devenv/linter/ignores/{global,index,nestjs,nextjs,reactjs}.js` + `combos.json`), tracks both `rules/*` and `presets/*` in `only-one/installed.json` (`ADD`/`UPDATE`/`KEEP`/`DELETE`, `installedVersion`, `contentChanged` without leaking orphaned presets into `items`), auto-detects stacks (incl. `tests`), reports `missingPresetPlugins` & `untrackedLocalRules`, scaffolds `custom/index.mjs` once, and never overwrites/prunes `custom/`.
  - Recent verified linter parity updates (`0e8ee0d`, `21a6a13`, `ca3e2f9`, `3a41ed0`): `func-style` in `presets/clean-code.js`, app-router test ignores in `rules/nextjs/app-router-conventions.js`, multiline `const` separation & declaration-to-logic transitions in `rules/clean-code/statement-spacing.js`, and agent-readability preset rules across `presets/{clean-code,typescript}.js`.
  - Repo root [eslint.config.mjs](../../eslint.config.mjs) is import-only (delegating to `eslint-rules/custom/index.mjs`); managed in chat via `/only-one-eslint-setup` (deep `src/` filter + `off`/`warn` audit) and `/only-one-eslint-rule` (Config-First Gate + SSOT merge).
- **Doctor Health & Zero-Leak Security Audit (`CLI-015`)**: [src/core/doctor/security-audit.ts](../../src/core/doctor/security-audit.ts) audits Skills Health, 17 Hooks Health, 6 Sub-agents Health (resolving `~/.gemini/config/agents`, `~/.claude/agents`, `~/.cursor/agents`, `.agents/agents`), Archive Graph Lint, and redacted plaintext secret scanning (`prefix + '***'`). Supports comma-separated `--editor` filtering (defaulting to `antigravity,claude` on `--json`/non-interactive) and bypasses prompts on `--json`.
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
    Setup --> LinterSync["src/core/linter/sync.ts -> eslint-rules/(presets, rules, custom) + import-only eslint.config.mjs"]
    Doctor --> Sec["src/core/doctor/security-audit.ts"]
```

## 3. Verification Evidence
- Full surface verified via `test/core/linter/presets-and-ssot.test.ts`, `test/core/linter/sync.test.ts`, `test/core/linter/consolidated-rules.test.ts`, `test/core/linter/rules/*.test.ts`, `test/skills/eslint-rule-skill.test.ts`, `test/commands/setup/linter.test.ts`, `test/commands/doctor/doctor-security-health.test.ts`, and `npm test && npm run build`.
