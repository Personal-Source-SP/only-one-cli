---
id: asset-versioning-and-sync-systems
title: 3-Domain Asset Hierarchy, Unified Lockfile, 17-Hook Runtime Engine, 11 Subagents & 3 Lean Rules
domain: assets
triggers:
  - "assets/**"
  - "src/core/assets/**"
  - "src/core/hook/**"
  - "src/core/agent/**"
  - "src/commands/update/**"
archived_at: 2026-12-24T23:11:55+07:00
status: active
references:
  - only-one/archives/workflow-and-sdlc-systems.md
  - only-one/archives/cli-tooling-and-developer-ecosystem.md
affected_modules:
  - assets/agents
  - assets/devenv
  - assets/templates
  - src/core/assets
  - src/core/agent/subagent-tool-mapper.ts
  - src/core/hook/installer.ts
  - src/core/combo/index.ts
  - src/core/skill/command-shims.ts
---

# Archive: Asset Versioning, Runtime Hooks Engine, Subagents & Lean Rules

## 1. Core Value & Active Invariants
- **3-Domain Asset Hierarchy (`CORE-006`)**: Strict separation into `assets/agents/` (`combos`, `herdr`, `hooks`, `mcps`, `packages`, `rules`, `skills`, `subagents`), `assets/devenv/` (`editor`, `linter`, `shell`), and `assets/templates/` (`configs`, `ignore`) with zero facade shims.
- **Unified SSOT Lockfile (`CORE-003`, `CORE-004`)**: All installed asset versions (skills, rules, subagents, mcps, packages, templates) live exclusively in `only-one/installed.json` (project) or `~/.only-one/installed.json` (global), using base-10 decimal rollover semver (`src/core/assets/version.ts`) enforced by `test/core/assets/version-gate.test.ts` and `pnpm asset:bump`.
- **Auto-Restore & Prune (`src/core/assets/sync.ts`)**: `inspectAssetUpdates()` / `applyAssetUpdates()` detects `up-to-date`, `outdated`, `missing` (auto-restores from template), and `removed` (prunes only with explicit `--prune`).
- **3 Lean Agent Rules (`CORE-010`)**: Consolidated from 5 rules to 3 token-minimal rules in [assets/agents/rules/index.ts](../../assets/agents/rules/index.ts):
  - Tier 1 (`always_on`): `01-context-and-tools.md` (`v0.0.3`), `03-execution-terminal.md` (`v0.0.3`).
  - Tier 2 (`model_decision`, `**/*.{ts,tsx,jsx,js}`): `02-typescript-architecture.md` (`v0.0.2`).
  - Removed redundant `02-next-architecture-stack.md`, `02-nest-architecture-stack.md`, and `04-karpathy-ste100-discipline.md`.
- **Single-Process Node.js Runtime Hooks Engine (`CLI-016`)**:
  - 17 canonical hook IDs declared in [assets/agents/hooks/hooks.metadata.json](../../assets/agents/hooks/hooks.metadata.json) executed cross-platform via `pre-tool-dispatcher.mjs` (incl. `pre:ide-buffer-shield` Antigravity-only guard & `pre:validate-task-doc` powered by zero-dep `lib/task-doc-validator.mjs`) and `post-stop-dispatcher.mjs` (`PostToolUse`, `PostToolUseFailure`, `Stop`, `PreCompact`, `SessionStart`).
  - Antigravity `hooks.json` wraps each matcher handler inside `hooks: [{ type: 'command', command }]` per official schema so hooks actively execute.
  - Shared `lib/hook-core.mjs` (IDE payload adapter, profile filter, bounded stdin) and `lib/session-memory.mjs` (project hash, auto-redaction, checkpoint, bounded `<= 4000` char SessionStart hydration).
  - Merge-safe `installHooks()` & `uninstallHooks()` in [src/core/hook/installer.ts](../../src/core/hook/installer.ts) preserve user hooks/permissions and fail-closed with `.bak` backup on malformed JSON.
- **11 Canonical Subagents & IDE-Aware Tool Mapping (`CORE-011`, `CLI-016`)**:
  - Central manifest [assets/agents/subagents/index.ts](../../assets/agents/subagents/index.ts): `codebase-scout` (Iterative Retrieval `<= 3` passes, `Patterns to Mirror`), `terminal-runner` (`classifyTerminalFailure`), `browser-tester` (7 Playwright tools), `api-tester` (`JSON.stringify`, `AbortSignal.timeout`), `security-reviewer` (read-only OWASP JSON), `skeptic-verifier` (isolated fail-closed verifier), and 5 read-only specialists: `github-analyst`, `ui-ux-designer`, `progress-assistant`, `project-ba`, `database-advisor`.
  - All subagents enforce secret auto-redaction and Untrusted Data Boundary defense.
  - [src/core/agent/subagent-tool-mapper.ts](../../src/core/agent/subagent-tool-mapper.ts) (`renderSubagentForIde()`, `validateSubagentToolCompatibility()`) translates `tools`/`disallowedTools` per IDE (`antigravity`, `claude`, `cursor`) during combo distribution in [src/core/combo/index.ts](../../src/core/combo/index.ts).
- **Universal Combo & Smart Overwrite (`CLI-012`)**: Renamed `only-one-flow` to `only-one-setup` ; it distributes the SDLC and Agent-First admin skills, 17 hooks, 11 subagents, 3 MCPs, and 2 core `always_on` rules; pre-selects outdated assets (`checked: true`) or bypasses prompts with `--force`.
- **Multi-Tool Setup (`CLI-019`)**: `--tool a,b` and `--tool all` install to every target through `selectTargets` ([src/core/target-selection/selection.ts](../../src/core/target-selection/selection.ts)). Only `setting-vs`, `extensions-vs`, and `skill update` pick one target.
- **Script Path Rewrite**: [src/core/skill/rewrite-paths.ts](../../src/core/skill/rewrite-paths.ts) rewrites only `assets/agents/skills/<skill>/scripts/` in installed `SKILL.md`; other source paths stay unchanged.
- **Asset README Parity (`CORE-018`)**: Each asset folder has a README that lists every manifest entry; `test/core/assets/readme-parity.test.ts` reports missing entries and broken links. READMEs carry no versions.
- **Known Gaps**: `setup --update` refreshes skills, rules, and subagents, but not the combo version in the lockfile. `setup` prints `ok: true` when a combo component fails. `--update --dry-run --json` returns empty `targets`. No command removes an installed MCP.
- **Skills-First Multi-IDE Command Shims**: [src/core/skill/command-shims.ts](../../src/core/skill/command-shims.ts) (`syncSkillCommandShims()`) auto-generates thin IDE command shims for `only-one-*` SDLC skills via `CommandAdapterRegistry`.

## 2. Architecture Flow
```mermaid
flowchart TD
    Setup["only-one setup / combo / update"] --> Lock["only-one/installed.json (SSOT)"]
    Setup --> Rules["3 Lean Rules (Tier 1 + Tier 2)"]
    Setup --> Hooks["installHooks() → Merge-Safe JSON + 17 Node Hooks"]
    Setup --> Subagents["renderSubagentForIde() → 11 Subagents (Agy/Claude/Cursor)"]
    Setup --> Shims["syncSkillCommandShims() → Multi-IDE Slash Shims"]
```

## 3. Key Modules
- [assets/agents/rules/index.ts](../../assets/agents/rules/index.ts), [assets/agents/subagents/index.ts](../../assets/agents/subagents/index.ts), [assets/agents/combos/index.ts](../../assets/agents/combos/index.ts)
- [assets/agents/hooks/hooks.metadata.json](../../assets/agents/hooks/hooks.metadata.json), [pre-tool-dispatcher.mjs](../../assets/agents/hooks/pre-tool-dispatcher.mjs), [post-stop-dispatcher.mjs](../../assets/agents/hooks/post-stop-dispatcher.mjs), [lib/session-memory.mjs](../../assets/agents/hooks/lib/session-memory.mjs)
- [src/core/assets/lockfile.ts](../../src/core/assets/lockfile.ts), [src/core/assets/sync.ts](../../src/core/assets/sync.ts), [src/core/hook/installer.ts](../../src/core/hook/installer.ts), [src/core/agent/subagent-tool-mapper.ts](../../src/core/agent/subagent-tool-mapper.ts)

## 4. Verification Evidence
- Verified via `test/hooks/*`, `test/core/agent/subagent-tool-mapper.test.ts`, `test/core/assets/subagentsVersioning.test.ts`, `test/core/assets/readme-parity.test.ts`, `test/core/skill/rewrite-paths.test.ts`, `test/commands/setup/setup-multi-tool.test.ts`, `test/rules/progressiveDisclosureContracts.test.ts`, `test/combo/smartOverwriteSync.test.ts`, `test/core/skill-command-shims.test.ts`.
