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
archived_at: 2026-12-14T15:07:16+07:00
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
  - Standardized from 20 → 30 (merged `project-management` + `cii-tms-be` shared AST rules, dropped `bank-driver-layout` & `require-automap-decorator`) → **22 consolidated standalone ESM rules** (breaking clean-cut, no deprecated aliases; `defaultSeverity: "error"` for 22/22).
  - Each rule is self-contained with zero shared helper imports; consolidated rules expose boolean sub-check `options` (default `true`) and self-filter target file suffixes.
  - [assets/devenv/linter/manifest.json](../../assets/devenv/linter/manifest.json) groups:
    - `global/` (6): `architectural-boundaries`, `async-safety` *(merged `no-direct-return-await`)*, `directory-conventions` *(merged `constants-structure` + `require-barrel-index`)*, `interface-member-ordering` *(autofix)*, `max-params-interface`, `no-trivial-assertions`.
    - `nextjs/` (5): `page-file-isolation`, `react-hooks-order`, `type-conventions` *(merged `props-must-be-type-alias` + `no-nested-inline-object-type` + `no-domain-types-in-tsx`)*, `no-raw-fetch-in-ui`, `no-server-import-in-client`.
    - `nestjs/` (9): `class-member-ordering` *(merged `constructor-di-ordering` + `entity-column-ordering` + `service-method-ordering`)*, `controller-response` *(merged `controller-dto-response` + `controller-standard-response`)*, `controller-structure` *(merged `controller-endpoint-ordering` + `controller-rest-api-decorator`)*, `no-db-in-controller`, `no-http-in-service`, `no-types-in-service`, `no-db-coupling-in-dto`, `no-hardcoded-exception-string`, `no-entity-in-shared`.
    - `design-system/` (1): `strict-design-tokens`.
    - `i18n/` (1): `strict-i18n`.
  - [src/core/linter/sync.ts](../../src/core/linter/sync.ts) auto-detects stacks from `package.json`, previews `[ADD]`/`[UPDATE]`/`[DELETE]` with TypeScript parser warnings, copies standalone rule groups + `only-one.config.mjs`, and tracks `'linter'` in `only-one/installed.json`.
  - Managed in chat via `/only-one-eslint-setup` (Proposal-First Approval Gate, bundled in `only-one-setup` combo).
- **Doctor Health & Zero-Leak Security Audit (`CLI-015`)**: [src/core/doctor/security-audit.ts](../../src/core/doctor/security-audit.ts) audits Skills Health, 15 Hooks Health, 6 Sub-agents Health (resolving `~/.gemini/config/agents`, `~/.claude/agents`, `~/.cursor/agents`, `.agents/agents`), Archive Graph Lint, and redacted plaintext secret scanning (`prefix + '***'`). Supports comma-separated `--editor` filtering (defaulting to `antigravity,claude` on `--json`/non-interactive) and bypasses prompts on `--json`.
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
    Setup --> LinterSync["src/core/linter/sync.ts -> assets/devenv/linter/ (22 ESM rules)"]
    Doctor --> Sec["src/core/doctor/security-audit.ts"]
```

## 3. Verification Evidence
- ESLint standardization (`202612141328-standardize-consolidate-eslint-rules`): `npx vitest run test/core/linter/` — 25/25 passed (655ms).
- ESLint consolidation (`202612141449-consolidate-related-eslint-rules`): `npx vitest run test/core/linter/` — 24/24 passed (532ms).
- Full surface verified via `test/core/linter/sync.test.ts`, `test/core/linter/grouped-rules.test.ts`, `test/commands/setup/linter.test.ts`, `test/commands/setup/setup.test.ts`, `test/commands/doctor/doctor-security-health.test.ts`, `test/commands/no-tui-surface.test.ts`, and `npm test && npm run build`.
