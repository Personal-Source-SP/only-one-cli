# Changelog

### [2.1.0] - 2026-12-27

#### Added
- add comprehensive writing guides and outline step for only-one-docs skill
- update apply and plan skills to enforce strict lint self-healing and error reporting
- add only-one-docs skill with templates and offline HTML doc kit

#### Changed
- archive workflow and sdlc systems task and clean up old task files

### [2.0.0] - 2026-12-25

#### Added
- enhance mcp health checks, update tool manifests, and improve plan and debug validation rules
- add asset documentation readmes and parity tests
- replace in-task improvement recording with /only-one-note and update evolve skill
- add only-one-herdr-setup skill and update core rules
- add herdr desktop workspace setup and layout assets
- add close-out commit gate and archive completed tasks
- add task-doc-validator hook files and update setup skill documentation
- add TypeScript definitions for task document validator lib
- add hard-gate validation for task documentation and metadata
- introduce modular linter global ignore profiles and update sync logic
- track and diff ESLint presets in lockfile and skill setup workflow
- enhance linter presets for improved agent readability and code quality
- sync cii-tms-fe eslint rules with func-style and app-router test ignores
- update Antigravity hooks location to .agents and preserve MCP credentials on merge
- add pre-ide-buffer-shield hook and lint-gate enforcement to only-one-apply skill
- fallback to extensions.json for doctor checks when editor CLI fails
- add agent combos manifest with frontend, backend, and universal setups
- add agent skill manifests and index configuration

#### Fixed
- support gitignored files in scope alignment and validate evidence report generation
- support git renames and paths in scope check alignment
- detect and prevent Mermaid reserved keywords used as IDs in task docs
- improve token usage calculation and accuracy in close-out script
- support multiple tools in setup command target selection

#### Changed
- **Breaking**: the `/only-one-setup` skill replaces `/only-one-agent-setup`, `/only-one-ide-setup`, `/only-one-eslint-setup`, and `/only-one-herdr-setup`.
- consolidate individual agent, ide, eslint, and herdr setup skills into a single only-one-setup skill
- prune completed tasks and update documentation archives
- enhance close-out script and evidence aggregation with test verification and skipping support
- exclude only-one-evolve from global distribution and fix skill script path rewriting
- enhance task doc validator with wave dependency checks and strict rewrite safety rules
- format git commit command arguments in pre-tool-dispatcher tests
- clean up task artifacts and update documentation indexes
- enhance statement-spacing rule to enforce multiline const separation and declaration-to-logic transitions
- update package-lock.json dependencies

#### Migration
`--update` does not install new skills. Reinstall the `only-one-setup` combo first, then prune the old skills:
```bash
only-one setup --combo only-one-setup --global
only-one setup --update --prune --global
```

### [1.1.1] - 2026-12-20

#### Added
- add specialist subagents for database, github, ui/ux, project ba, and progress analysis
- add subagent markdown contracts and manifests for testing agents
- add agent skills and task templates for workflow automation
- add core configuration loading, resolution, and persistence logic
- add combo installation and core sync modules
- add linter sync implementation for project asset management
- implement linter sync core logic for rule asset management and stack detection
- implement linter sync core logic for project stack inspection and asset management
- add linter manifest, import presets, and sync core module
- add linter manifest, clean-code presets, and installed modules configuration
- add custom eslint rules and update lint script targets
- add core modules, VS code actions, and Next.js development skill
- initial implementation of CLI with core commands, agents, and asset management
- add custom eslint rules and linter manifest configuration
- add linter assets, sync core, and tests
- add linter manifest, presets, rules, and corresponding tests
- add custom linter rules, Next.js hooks architecture docs, and test suites
- add linter manifest, design-system and reactjs rules, and tests
- add only-one-nextjs-development skill and reference documentation
- add only-one-nestjs-development agent skill and reference documentation
- add nestjs development skill and architectural references for real code parity
- add strict blueprint parity plan for NestJS and Next.js skills and ESLint rules
- add strict blueprint skills and full ESLint linter parity rules
- standardize nest and next skills, linters, and tests
- add frontend accessibility and client-side usage linter rules
- add nestjs and nextjs agent skills with custom linter rules and tests
- resolve linter preset and rule conflicts with consolidated rules and sync mechanism
- add linter assets, agent skills index, and associated tests
- add comprehensive linter stack, custom rules, and agent skills
- add new agent skills for ESLint setup and rule generation
- add linter stack presets, import-only eslint config, and agent skills registry
- add agent skill manifests, workflow rules, and tests
- add custom eslint rule authoring skills and linter sync core module
- add ESLint linter standard assets and synchronization support
- add setting-vs command and settings-sync core module
- add VS editor settings synchronization and transaction support
- add path rewriting utility for installed skill script references and update plan templates
- add and standardize new global and NestJS ESLint rules in devenv linter
- add Claude Code and Remote SSH VS Code extensions
- add force option to bypass prompts in doctor and skill commands
- add doctor step-1 checks execution action
- add doctor checks step for environment, IDE, MCPs, and skills
- add new admin skills and test suite for skill contracts
- add doctor subagents, skills, and IDE prompt configurations
- add only-one-apply skill, close-out script, and workflow rules
- add agent skill definitions and implementation scripts for only-one cli
- initialize knowledge index, architecture archives, and domain rule catalogs
- add post-stop hook dispatcher and apply closeout gate scripts
- add ECC gap skills and combo manifests with core skill installer and tests
- add skill registry manifest and tests for skills.sh migration
- add deterministic linter governance, agents, rules, and skills assets
- add agent skill manifests and IDE setup configuration
- add agent skill manifests and setup documentation
- add core asset sync logic and tests
- add doctor step-1-run-checks command action implementation
- transition to unified agent-first setup cli with runtime hooks and health auditing
- add agent assets, rules, skills, and corresponding tests
- add setup and doctor commands with core security audit and agent skill assets
- add agent hooks, memory management, and clean skill assets
- add subagents, combos, skill scripts, and related tests
- implement runtime hooks engine with dispatchers and tests
- add core skills and combo manifests for upgraded workflows
- add only-one-ui binary script

#### Changed
- add workflow and SDLC systems archive documentation
- add CLI and workflow system archive documentation
- add documentation for ESLint suite presets, rules, and combos
- add entity and mapping profile architecture reference guides for nestjs skill
- add documentation for ESLint presets and rules
- add knowledge index and core architecture archives
- add workflow and SDLC systems archive documentation
- add knowledge index and core architectural archives
- add whitespace in cleanup loop of rewrite-paths test
- format skill path rewrite code and tests to single-line statements
- consolidate and standardize ESLint rules in cli ecosystem archive
- consolidate related linter rules and update manifest and tests
- v1.1.0
- add architecture and system archive documentation files
- add archive for workflow and SDLC systems
- add index and architecture archive documentation for core, workflow, and cli domains
- remove go tui engine and related toolchain scripts
- update package-lock.json dependencies
- add knowledge index, CLI and workflow rules, and tests

### [1.1.0] - 2026-12-14

#### Added
- add Claude Code and Remote SSH VS Code extensions
- add force option to bypass prompts in doctor and skill commands
- add doctor step-1 checks execution action
- add doctor checks step for environment, IDE, MCPs, and skills
- add new admin skills and test suite for skill contracts
- add doctor subagents, skills, and IDE prompt configurations
- add only-one-apply skill, close-out script, and workflow rules
- add agent skill definitions and implementation scripts for only-one cli
- initialize knowledge index, architecture archives, and domain rule catalogs
- add post-stop hook dispatcher and apply closeout gate scripts
- add ECC gap skills and combo manifests with core skill installer and tests
- add skill registry manifest and tests for skills.sh migration
- add deterministic linter governance, agents, rules, and skills assets
- add agent skill manifests and IDE setup configuration
- add agent skill manifests and setup documentation
- add core asset sync logic and tests
- add doctor step-1-run-checks command action implementation
- transition to unified agent-first setup cli with runtime hooks and health auditing
- add agent assets, rules, skills, and corresponding tests
- add setup and doctor commands with core security audit and agent skill assets
- add agent hooks, memory management, and clean skill assets
- add subagents, combos, skill scripts, and related tests
- implement runtime hooks engine with dispatchers and tests
- add core skills and combo manifests for upgraded workflows
- add only-one-ui binary script

#### Changed
- add architecture and system archive documentation files
- add archive for workflow and SDLC systems
- add index and architecture archive documentation for core, workflow, and cli domains
- remove go tui engine and related toolchain scripts
- update package-lock.json dependencies
- add knowledge index, CLI and workflow rules, and tests

# Changelog

## [Unreleased]

### Added
- Unified Agent-First CLI command `only-one setup` (`--combo`, `--skill`, `--rule`, `--mcp`, `--package`, `--configs`, `--update`, `--prune`, `--dry-run`, `--yes`, `--json`).
- Upgraded `only-one doctor --security --json` with Skills Health (frontmatter & version drift), 15 Hooks Health, 6 Sub-agents Health, Archive Graph Lint, and redacted plaintext secret scanning.
- Three Agent-First management skills with mandatory Proposal-First Approval Gates: `/only-one-agent-setup`, `/only-one-ide-setup`, and `/only-one-doctor`.
- Runtime Hooks Engine v1.1.0 (15 canonical hooks across `PreToolUse`, `PostToolUse`, `PostToolUseFailure`, `Stop`, `PreCompact`, `SessionStart`) with `lib/session-memory.mjs` persistence and project-scoped instincts store.
- Archive Graph Lint (`auto-archive.ts --lint`) enforcing `INDEX.md <= 2.5 KB` and `archives/*.md <= 10 KB` budgets, plus chronological timeline sorting for `YYYYMMDDHHmm-<slug>` task folders.

### Changed
- Renamed universal combo `only-one-flow` to `only-one-setup` and hid legacy fragmented install commands behind `only-one setup`.
- Consolidated 5 agent rules into 3 lean rules (`01-context-and-tools.md`, `02-typescript-architecture.md`, `03-execution-terminal.md`).
- Standardized active task folder naming to `only-one/tasks/YYYYMMDDHHmm-<slug>/` in `scaffold-concept.ts` and `CORE-001`.
- Refreshed `README.md` and `--help` output across all 5 public commands.

### Removed
- Removed Go Bubble Tea TUI engine (`src/tui/`, `src/commands/tui/`, `bin/only-one-ui*`, `scripts/build-go.js`, `only-one/rules/tui.md`) to keep the package pure TypeScript/Node.js.
- Removed obsolete `structure-generate` and `[DEPRECATED] workflow` CLI commands.
- Removed redundant rule files (`02-next-architecture-stack.md`, `02-nest-architecture-stack.md`, `04-karpathy-ste100-discipline.md`).

### [1.0.6] - 2026-11-01

#### Added
- add private package publish workflow and release helper skill
- add asset version bumping utility for manifest files
- add subagents asset management, version bumping, and lockfile tracking
- add apply and plan skills with workflow automation scripts and tests
- add runtime verification contracts and agent skills for execution and testing
- add comprehensive domain rules and knowledge index documentation
- implement combo command and core workflow for smart overwrite sync
- add agent skill manifests, combo definitions, and skill loading core logic
- add doubt-driven development package, only-one-idea skill, and workflow manifests
- add progressive disclosure agent rules and validation tests
- support subagents distribution as first-class combo assets
- implement terminal, browser, and api subagents suite
- implement isolated scout subagent and ast-grep heuristics
- align debug.md with 4-section plan architecture and wave DAG
- implement orchestrator mode, subagent delegation and wave parsing
- implement execution waves, builder/tester separation and circuit breaker
- implement compact collapsible walkthrough report and friction check gate
- add knowledge index and core/cli rules documentation
- implement internal eslint flat config ruleset and enterprise lint gate
- implement core combo management and skills installer module
- implement skill installation core logic and global command tests
- add core combo, hook installer, and manifest bridge modules with tests
- isolate antigravity global and hooks resolution without .agents
- add universal combo flow, hook installers, and debug skill scaffolding
- add core agent tools definition and comprehensive test suites for combo and global commands
- add predefined combo configurations and corresponding tests
- add skill definitions and utility scripts for only-one CLI workflow automation
- add pragmatic TDD plan-and-apply workflow with automated test-first linter validation
- introduce plan storyboard section and enhance plan validation script
- add only-one-apply skill definition for plan implementation and task execution
- add only-one planning, application, evolution skills and improve workflow documentation
- add postbuild path transformer script with tests and archive TUI migration docs
- add Go-based TUI engine and interactive wizard orchestration for CLI init and dashboard
- add core engine modules, asset management, and skill testing infrastructure
- add tui-engine board tests and herdr client integration
- add new TUI and stack rules, index catalog, and modernization architecture archive
- add tui-engine modules for sysmetrics, quota tracking, herdr client, and dashboard model
- enhance TUI board UI with separated footer, column scrolling, and glamour markdown rendering

#### Fixed
- handle empty compatible combos gracefully in interactive combo selection
- remove empty deleted file from repository

#### Changed
- initialize knowledge index, core rules, and system archives
- add unit tests for validatePlan testing and sanity sections validation
- add knowledge index, CLI rules, and tooling ecosystem archive
- add knowledge index and rules documentation for cli and workflow domains
- add unit tests for debug document wave and plan validation
- add unit tests for plan status wave extraction and parsing
- add knowledge index and workflow rules for SDLC systems
- add architecture index and domain rules catalogs with tui modernization archive
- remove unused file
- migrate workflow rules from archive to active rules directory

# Changelog

All notable changes to this project will be documented in this file.

## Unreleased

### Changed
- **Task Lifecycle Workflow Consolidation**: Merged `only-one-archive` into `only-one-clean`. Task auto-archiving, rule distillation, and raw directory purging now execute seamlessly inside Step 0 of `/only-one-clean`.

## 1.0.3 (2026-08-27)

### Improvements

- **CLI Help & Metadata Update**: Updated CLI help texts, command examples (`package`, `git`, `tui`), and synced version to 1.0.3.
- **Workflow & Skills Alignment**: Refined workflow descriptions, step-by-step skill execution bindings, and standardized SDLC guidelines across all bundled workflow assets.

## 1.0.0 (2026-08-20)

### Major Highlights

- **Remote Skill Synchronization & Lockfile**: Native remote GitHub skill fetching, inspection, and lockfile resolution (`only-one/skills-lock.json`) with deterministic hash verification.
- **Task Lifecycle Workflows**: End-to-end task distillation via `only-one-archive` and maintenance via `only-one-clean` with YAML frontmatter markdown archives (`only-one/archives/`).
- **Full SDLC & Timesheet Integration**: Standardized 10 workflows with English terminology, quality gates, and automated walkthrough generation, plus Intranet and Clockify timesheet integrations.

### Features

- **Remote Skill Engine**: Added `github-fetcher`, `inspector`, and `lockfile` modules in `src/core/skill/remote/` allowing automated synchronization of remote GitHub skills.
- **Task Lifecycle Management**: Added `only-one-archive` and `only-one-clean` workflows for structured task distillation into single-file archives and live-code consolidation.
- **Intranet Timesheet Integration**: Added `only-one-intranet` workflow and `only-one-intranet-skill` integrated with the `zodinet-timesheet` remote MCP.
- **Curated Engineering Skills**: Expanded skill catalog to 22 skills spanning all SDLC phases (Define, Architecture, Build, Review, Quality Gates).
- **Curated Architecture Combos**: Reorganized combos into `frontend-flow`, `backend-flow`, `full-sdlc-flow`, `git-timesheet-flow`, and `mcp-flow`.
- **Package Registry Additions**: Added `ui-ux-pro-max-cli`, `wondelai/skills/system-design`, and `ThomasPraun/ux-flow-designer`.
- **Architecture Rules**: Added `next-architecture-stack`, `nest-architecture-stack`, and `context-and-tools` persistent rules.

### Refactoring & Improvements

- Standardized all bundled workflow templates to English defaults and terminology.
- Migrated skills lockfile path to `only-one/skills-lock.json` with multi-path resolution and backward compatibility.
- Consolidated timesheet combo definitions and removed legacy/unused MCP presets.
- Updated Antigravity configuration paths to match current target specs.

## 0.0.7 (2026-08-07)

### Features

- Added 6 dedicated Ink-based TUI view components (`ComboView`, `WorkflowView`, `RuleView`, `PluginView`, `StructureView`, `UpdateView`) in `src/tui/views/`.
- Achieved strict 1-to-1 parity between terminal subcommands (`combo`, `workflow`, `rule`, `plugin`, `structure-generate`, `update`, `setting-vs`, `extensions-vs`) and interactive TUI menu dashboard.

### Refactoring & Consolidation

- Consolidated specialized Next.js sub-skills (`dev-loop`, `cache-components`, `partial-prefetching`) and standalone React/UI-UX skills into single master skill `only-one-nextjs-development`.
- Removed deprecated extension `signageos.signageos-vscode-sops` from default VS Code library manifest.

## 0.0.5 (2026-07-27)

### Requirements

- Node.js 22 or newer is required by the current terminal UI dependency stack.

### Features

- Added first-class `package`, `plugin`, `rule`, `workflow`, and `combo` management with interactive target selection and non-interactive options.
- Added combo dependency preflight and grouped status reporting for installed, missing, partial, and unsupported components.
- Added an Ink-based interactive terminal dashboard through `only-one tui`.
- Added bundled planning, implementation, debugging, UI, pull-request, Clockify, OpenSpec, review, and verification workflows and skills.
- Added safe OpenSpec archive and AI worktree cleanup guidance.
- Added section-aware Git ignore template merging with rule deduplication, preserving existing project entries.
- Expanded metadata manifests for workflows, combos, plugins, rules, and assets.

### Fixes

- Normalized OpenSpec Antigravity output and surfaced initialization failures.
- Skipped symlinked legacy skills during Antigravity normalization.
- Normalized default Git ignore directory entries with trailing slashes.
- Left already-installed combo components unchecked during overwrite confirmation.
- Removed empty VS synchronization journal directories after successful commits.

### Internal

- Moved skill installation into combo target selection and removed deprecated bundled skill assets.
- Expanded workflow contracts with code intelligence discovery, approval gates, TDD, browser evidence, and proportional verification.

## 0.0.3 (2026-07-23)

### Breaking Changes

- Command-facing agent targets now support only Antigravity, Claude, Cursor, and Codex. Explicit unsupported target IDs fail before side effects.
- `setting-vs` and `extensions-vs` now support only Antigravity and Cursor. VS Code is no longer selectable.
- MCP synchronization now fails before writes when an existing selected configuration is malformed.

### Features

- MCP sync supports Claude JSON and Codex TOML configuration files, in addition to Antigravity and Cursor.
- Added `workflow` management for installing and synchronizing bundled agent workflows.
- Added `claude-code`, `gruvbox`, and `vscode-icons` to the VS extension manifest.
- Added interactive setting selection and overwrite confirmation to `setting-vs`.
- Added optional Git, Docker, and npm ignore templates to sync commands; existing ignore rules remain unchanged.

### Notes

- Codex TOML writes preserve configuration semantics, but may rewrite comments and formatting.

## 0.0.1 (2026-06-16)

### Features

- **Interactive Initialization Wizard:** Refactored the `init` command into a multi-step interactive wizard with tool status badges, predefined configuration combos for package and skill sets, and a pre-execution confirmation summary.
- **OpenSpec Agent Integration:** Introduced workflows (`propose`, `apply`, `archive`, `explore`) and custom agent skills to support automated, git-disciplined change management.
- **NPM Package Publishing Rules:** Configured `.npmignore` and updated publish scripts to exclude development directories while ensuring the `libraries/` directory is properly packaged.
- **CLI Renaming:** Renamed the CLI tool to `only-one`.

### Refactoring & Internal

- Relocated bootstrap modules to the `libraries` directory under the `@library/*` path alias.
- Switched internal imports across the codebase to the `@/` path alias.
- Removed deprecated `structure-pull` command and legacy `.opencode` directory configuration files.
