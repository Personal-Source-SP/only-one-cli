---
id: cli-tooling-and-developer-ecosystem
title: Unified Agent-First CLI Surface, Doctor Security Audit, Pure Node.js Build & ESLint Enterprise Ruleset
domain: cli
triggers:
  - "src/cli/**"
  - "src/commands/**"
  - "src/core/doctor/**"
  - "scripts/**"
  - "eslint-rules/**"
  - "eslint.config.mjs"
  - "package.json"
archived_at: 2026-12-13T22:13:00+07:00
status: active
references:
  - only-one/archives/workflow-and-sdlc-systems.md
  - only-one/archives/asset-versioning-and-sync-systems.md
affected_modules:
  - src/cli/index.ts
  - src/commands/setup/command.ts
  - src/commands/doctor
  - src/core/doctor/security-audit.ts
  - scripts/postbuild-paths.cjs
  - scripts/publish.js
  - eslint.config.mjs
  - eslint-rules
  - README.md
  - CHANGELOG.md
---

# Archive: Unified CLI Surface, Doctor Security Audit & Developer Ecosystem

## 1. Core Value & Active Invariants
- **5-Command Public CLI Surface (`CLI-014`)**: [src/cli/index.ts](file:///d:/Sources/PERSONAL/only-one-cli/src/cli/index.ts) exposes 5 public commands (`setup`, `doctor`, `setting-vs`, `extensions-vs`, `git`) with refreshed `--help` referencing `/only-one-agent-setup`, `/only-one-ide-setup`, and `/only-one-doctor`. Legacy install subcommands remain registered with `{ hidden: true }` for backward compatibility.
- **Unified Setup Facade (`src/commands/setup/command.ts`)**: Single entrypoint supporting `--combo`, `--skill`, `--rule`, `--mcp`, `--package`, `--configs`, `--update`, `--prune`, `--dry-run`, `--yes`, `--json` by delegating to existing tested core actions.
- **Doctor Health & Zero-Leak Security Audit (`CLI-015`)**:
  - [src/core/doctor/security-audit.ts](file:///d:/Sources/PERSONAL/only-one-cli/src/core/doctor/security-audit.ts) runs 5 agent ecosystem checks: Skills Health (frontmatter & lockfile drift), 15 Hooks Health, 6 Sub-agents Health, Archive Graph Lint (`lintArchiveGraph`), and plaintext secret scanning (GitHub PAT, OpenAI/Anthropic, AWS, DB URI).
  - Secrets are strictly redacted (`prefix + '***'`), placeholders (`${ENV}`, `your_*`) are ignored, and `doctor --security --json` bypasses interactive prompts for deterministic agent consumption.
- **Pure TypeScript/Node.js CLI (`CORE-012`)**: Completely removed Go Bubble Tea TUI engine (`src/tui/`, `src/commands/tui/`, `bin/`, `scripts/build-go.js`, `only-one/rules/tui.md`) and obsolete `structure-generate` / `workflow` commands. `package.json` ships only `["dist", "assets"]`.
- **Legacy CocoIndex & Timesheet Purge**: Removed Python/Docker CocoIndex and Timesheet dependencies so `doctor` runs fast without external container requirements.
- **Postbuild ESM Domain Subpath Mapping (`CLI-008`)**: [scripts/postbuild-paths.cjs](file:///d:/Sources/PERSONAL/only-one-cli/scripts/postbuild-paths.cjs) rewrites `@/`, `@assets/`, `@agents/`, `@devenv/`, and `@templates/` aliases into exact relative `.js` paths across `dist/`.
- **ESLint Flat Config & Pre-Build Gate (`CORE-007`, `CORE-008`, `CLI-009`)**:
  - Internal linter isolated in `eslint-rules/` (outside `assets/`), wired via `eslint.config.mjs` with `simple-import-sort`, `consistent-type-imports`, and 3 custom rules (`async-safety`, `interface-member-ordering`, `architectural-boundaries`).
  - `npm run build` gates on `format:check` -> `lint` -> `tsc` -> `postbuild-paths.cjs`.
- **Safe Prompts & Scoped Private Publishing (`CLI-011`, `CLI-013`)**: Empty checkbox choice guard prevents Inquirer crashes; [scripts/publish.js](file:///d:/Sources/PERSONAL/only-one-cli/scripts/publish.js) supports `--target github` (`@personal-source-sp/only-one`) with ephemeral `.npmrc` cleanup in `finally` and secret sanitizer before packing.

## 2. Build & CLI Architecture
```mermaid
flowchart TD
    subgraph CLI ["5 Public Commands (src/cli/index.ts)"]
        Setup["setup (--dry-run --yes --json)"]
        Doctor["doctor (--security --json)"]
        VS["setting-vs / extensions-vs / git"]
    end
    subgraph Build ["Build Gate (package.json)"]
        Fmt["format:check"] --> Lint["eslint (eslint-rules/)"] --> Tsc["tsc"] --> Post["postbuild-paths.cjs"]
    end
    Doctor --> Sec["src/core/doctor/security-audit.ts"]
```

## 3. Key Modules
- [src/cli/index.ts](file:///d:/Sources/PERSONAL/only-one-cli/src/cli/index.ts), [src/commands/setup/command.ts](file:///d:/Sources/PERSONAL/only-one-cli/src/commands/setup/command.ts), [src/commands/doctor/command.ts](file:///d:/Sources/PERSONAL/only-one-cli/src/commands/doctor/command.ts)
- [src/core/doctor/security-audit.ts](file:///d:/Sources/PERSONAL/only-one-cli/src/core/doctor/security-audit.ts), [src/core/doctor/types.ts](file:///d:/Sources/PERSONAL/only-one-cli/src/core/doctor/types.ts)
- [scripts/postbuild-paths.cjs](file:///d:/Sources/PERSONAL/only-one-cli/scripts/postbuild-paths.cjs), [scripts/publish.js](file:///d:/Sources/PERSONAL/only-one-cli/scripts/publish.js), [eslint.config.mjs](file:///d:/Sources/PERSONAL/only-one-cli/eslint.config.mjs), [README.md](file:///d:/Sources/PERSONAL/only-one-cli/README.md), [CHANGELOG.md](file:///d:/Sources/PERSONAL/only-one-cli/CHANGELOG.md)

## 4. Verification Evidence
- Verified via `test/commands/setup/setup.test.ts`, `test/commands/doctor/doctor-security-health.test.ts`, `test/commands/no-tui-surface.test.ts`, `test/core/postbuild-paths.test.ts`, `test/core/linter/*.test.ts`, and `npm test && npm run build`.
