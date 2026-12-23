---
id: asset-versioning-and-sync-systems
title: 3-Domain Asset Hierarchy, Unified Lockfile, 16-Hook Runtime Engine, 6 Subagents & 3 Lean Rules
domain: assets
triggers:
  - "assets/**"
  - "src/core/assets/**"
  - "src/core/hook/**"
  - "src/core/agent/**"
  - "src/commands/update/**"
archived_at: 2026-12-23T10:50:46+07:00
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
- **3-Domain Asset Hierarchy (`CORE-006`)**: Strict separation into `assets/agents/` (`combos`, `hooks`, `mcps`, `packages`, `rules`, `skills`, `subagents`), `assets/devenv/` (`editor`, `linter`, `shell`), and `assets/templates/` (`configs`, `ignore`) with zero facade shims.
- **Unified SSOT Lockfile (`CORE-003`, `CORE-004`)**: All installed asset versions (skills, rules, subagents, mcps, packages, templates) live exclusively in `only-one/installed.json`, using base-10 decimal rollover semver (`src/core/assets/version.ts`) enforced by `test/core/assets/version-gate.test.ts` and `pnpm asset:bump`.
- **Auto-Restore & Prune (`src/core/assets/sync.ts`)**: `inspectAssetUpdates()` / `applyAssetUpdates()` detects `up-to-date`, `outdated`, `missing` (auto-restores from template), and `removed` (prunes only with explicit `--prune`).
- **3 Lean Agent Rules (`CORE-010`)**: Consolidated from 5 rules to 3 token-minimal rules in [assets/agents/rules/index.ts](file:///d:/Sources/PERSONAL/only-one-cli/assets/agents/rules/index.ts):
  - Tier 1 (`always_on`): `01-context-and-tools.md` (`v0.0.3`), `03-execution-terminal.md` (`v0.0.3`).
  - Tier 2 (`model_decision`, `**/*.{ts,tsx,jsx,js}`): `02-typescript-architecture.md` (`v0.0.1`).
  - Removed redundant `02-next-architecture-stack.md`, `02-nest-architecture-stack.md`, and `04-karpathy-ste100-discipline.md`.
- **Single-Process Node.js Runtime Hooks Engine (`CLI-016`)**:
  - 16 canonical hook IDs (`v1.2.0`) declared in [assets/agents/hooks/hooks.metadata.json](file:///Users/kiem/Sources/Personal/only-one-cli/assets/agents/hooks/hooks.metadata.json) executed cross-platform via `pre-tool-dispatcher.mjs` (5 fail-closed safety hooks + `pre:ide-buffer-shield` Antigravity-only guard + 3 active guards + `pre:strategic-compact`) and `post-stop-dispatcher.mjs` (`PostToolUse`, `PostToolUseFailure`, `Stop` batch format/typecheck/console-log, `PreCompact`, `SessionStart`).
  - Antigravity `hooks.json` wraps each matcher handler inside `hooks: [{ type: 'command', command }]` per official schema so hooks actively execute.
  - Shared `lib/hook-core.mjs` (IDE payload adapter, profile filter, bounded stdin) and `lib/session-memory.mjs` (project hash, auto-redaction, checkpoint, bounded `<= 4000` char SessionStart hydration).
  - Merge-safe `installHooks()` & `uninstallHooks()` in [src/core/hook/installer.ts](file:///d:/Sources/PERSONAL/only-one-cli/src/core/hook/installer.ts) preserve user hooks/permissions and fail-closed with `.bak` backup on malformed JSON.
- **6 Canonical Subagents & IDE-Aware Tool Mapping (`CORE-011`, `CLI-016`)**:
  - Central manifest [assets/agents/subagents/index.ts](file:///d:/Sources/PERSONAL/only-one-cli/assets/agents/subagents/index.ts): `codebase-scout` (Iterative Retrieval `<= 3` passes, `Patterns to Mirror`), `terminal-runner` (`classifyTerminalFailure`), `browser-tester` (7 Playwright tools), `api-tester` (`JSON.stringify`, `AbortSignal.timeout`), `security-reviewer` (read-only OWASP JSON), and `skeptic-verifier` (isolated fail-closed verifier).
  - All 6 subagents enforce secret auto-redaction and Untrusted Data Boundary defense.
  - [src/core/agent/subagent-tool-mapper.ts](file:///d:/Sources/PERSONAL/only-one-cli/src/core/agent/subagent-tool-mapper.ts) (`renderSubagentForIde()`, `validateSubagentToolCompatibility()`) translates `tools`/`disallowedTools` per IDE (`antigravity`, `claude`, `cursor`) during combo distribution in [src/core/combo/index.ts](file:///d:/Sources/PERSONAL/only-one-cli/src/core/combo/index.ts).
- **Universal Combo & Smart Overwrite (`CLI-012`)**: Renamed `only-one-flow` to `only-one-setup` (`v0.0.24`), distributing all SDLC + 3 Agent-First admin skills, 16 hooks, 6 subagents, 5 MCPs, and 2 core `always_on` rules; pre-selects outdated assets (`checked: true`) or bypasses prompts with `--force`.
- **Skills-First Multi-IDE Command Shims**: [src/core/skill/command-shims.ts](file:///d:/Sources/PERSONAL/only-one-cli/src/core/skill/command-shims.ts) (`syncSkillCommandShims()`) auto-generates thin IDE command shims for `only-one-*` SDLC skills via `CommandAdapterRegistry`.

## 2. Architecture Flow
```mermaid
flowchart TD
    Setup["only-one setup / combo / update"] --> Lock["only-one/installed.json (SSOT)"]
    Setup --> Rules["3 Lean Rules (Tier 1 + Tier 2)"]
    Setup --> Hooks["installHooks() -> Merge-Safe JSON + 16 Node Hooks"]
    Setup --> Subagents["renderSubagentForIde() -> 6 Subagents (Agy/Claude/Cursor)"]
    Setup --> Shims["syncSkillCommandShims() -> Multi-IDE Slash Shims"]
```

## 3. Key Modules
- [assets/agents/rules/index.ts](file:///d:/Sources/PERSONAL/only-one-cli/assets/agents/rules/index.ts), [assets/agents/subagents/index.ts](file:///d:/Sources/PERSONAL/only-one-cli/assets/agents/subagents/index.ts), [assets/agents/combos/index.ts](file:///d:/Sources/PERSONAL/only-one-cli/assets/agents/combos/index.ts)
- [assets/agents/hooks/hooks.metadata.json](file:///d:/Sources/PERSONAL/only-one-cli/assets/agents/hooks/hooks.metadata.json), [pre-tool-dispatcher.mjs](file:///d:/Sources/PERSONAL/only-one-cli/assets/agents/hooks/pre-tool-dispatcher.mjs), [post-stop-dispatcher.mjs](file:///d:/Sources/PERSONAL/only-one-cli/assets/agents/hooks/post-stop-dispatcher.mjs), [lib/session-memory.mjs](file:///d:/Sources/PERSONAL/only-one-cli/assets/agents/hooks/lib/session-memory.mjs)
- [src/core/assets/lockfile.ts](file:///d:/Sources/PERSONAL/only-one-cli/src/core/assets/lockfile.ts), [src/core/assets/sync.ts](file:///d:/Sources/PERSONAL/only-one-cli/src/core/assets/sync.ts), [src/core/hook/installer.ts](file:///d:/Sources/PERSONAL/only-one-cli/src/core/hook/installer.ts), [src/core/agent/subagent-tool-mapper.ts](file:///d:/Sources/PERSONAL/only-one-cli/src/core/agent/subagent-tool-mapper.ts)

## 4. Verification Evidence
- Verified via `test/hooks/*`, `test/core/agent/subagent-tool-mapper.test.ts`, `test/core/assets/subagentsVersioning.test.ts`, `test/rules/progressiveDisclosureContracts.test.ts`, `test/combo/smartOverwriteSync.test.ts`, `test/core/skill-command-shims.test.ts`.
