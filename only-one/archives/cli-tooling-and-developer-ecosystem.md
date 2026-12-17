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
archived_at: 2026-12-17T18:45:57+07:00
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
  - Upgraded to **38 standalone ESM rules across 6 groups** (documented 1-1 in [assets/devenv/linter/README.md](../../assets/devenv/linter/README.md) & [manifest.json](../../assets/devenv/linter/manifest.json); zero shared helper imports, named + default export):
    - `global/` (12): `architectural-boundaries`, `async-safety` *(allows `return await` in `try/catch`)*, `directory-conventions`, `interface-member-ordering` *(autofix + `groupHandlers`)*, `max-params-interface`, `no-await-in-condition`, `no-blank-line-after-declaration`, `no-inline-object-type`, `no-plain-comments`, `no-type-alias`, `no-type-assertion`, `object-key-order`.
    - `nextjs/` (12): `app-colocation`, `app-parts`, `barrel-imports`, `declaration-order` *(replaced `react-hooks-order`)*, `jsx-spacing`, `no-manual-memo` *(opt-in via `react-compiler` preset)*, `no-raw-fetch-in-ui`, `no-server-import-in-client`, `no-wrapper-page`, `page-file-isolation`, `type-conventions`, `types-per-entity`.
    - `nestjs/` (10): `class-member-ordering` *(6 visibility groups + `#private`)*, `controller-response`, `controller-structure`, `dto-layout`, `no-db-coupling-in-dto`, `no-db-in-controller`, `no-entity-in-shared` *(allows `modules/*/constants/`)*, `no-hardcoded-exception-string`, `no-http-in-service`, `no-types-in-service` *(merged `no-top-level-declarations`)*.
    - `tests/` (2): `no-trivial-assertions`, `tests-folder-layout`.
    - `design-system/` (1): `strict-design-tokens`.
    - `i18n/` (1): `strict-i18n`.
  - [src/core/linter/sync.ts](../../src/core/linter/sync.ts) auto-detects stacks (including `tests` via `vitest`/`jest`), reports `untrackedLocalRules` & `hasCustomConfig`, scaffolds `eslint-rules/custom/index.mjs` once without overwriting, never prunes `eslint-rules/custom/`, and tracks `'linter'` in `only-one/installed.json`.
  - Managed in chat via `/only-one-eslint-setup` (6 CLI groups + local-rule classification into `custom/`) and `/only-one-eslint-rule` (conflict-checked standalone ESM authoring).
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
    Setup --> LinterSync["src/core/linter/sync.ts -> assets/devenv/linter/ (38 ESM rules, 6 groups + custom/)"]
    Doctor --> Sec["src/core/doctor/security-audit.ts"]
```

## 3. Verification Evidence
- Full surface verified via `test/core/linter/sync.test.ts`, `test/core/linter/consolidated-rules.test.ts`, `test/core/linter/grouped-rules.test.ts`, `test/core/linter/rules/*.test.ts`, `test/skills/eslint-rule-skill.test.ts`, `test/commands/setup/linter.test.ts`, `test/commands/setup/setup.test.ts`, `test/commands/doctor/doctor-security-health.test.ts`, and `npm test && npm run build`.
