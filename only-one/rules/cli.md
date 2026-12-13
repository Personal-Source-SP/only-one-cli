---
domain: cli
version: 1.6.0
triggers:
  - "src/commands/**"
  - "src/core/runtime/**"
  - "scripts/**"
---

# Rules: CLI Commands & Runtime Execution

### CLI-001: Windows Shell Execution for Batch Scripts
- **MUST_DO**: Set `{ shell: true }` when executing batch commands (`.cmd`, `.bat`) on `win32` platform.
- **NEVER_DO**: Spawn Windows CLI wrappers with `{ shell: false }`.
- **RATIONALE**: Avoids fatal `ENOENT` spawn errors on Windows environments.

### CLI-002: Resilient Rollback Handlers
- **MUST_DO**: Catch secondary errors inside rollback cleanups and proceed with remaining journal deletions.
- **NEVER_DO**: Allow a secondary rollback exception to mask the original root error.
- **RATIONALE**: Guarantees complete cleanup of temporary backups without hiding the underlying failure.

### CLI-003: Isolated Browser Profile for MCP
- **MUST_DO**: Launch browser automation MCPs with an isolated `--user-data-dir` argument.
- **NEVER_DO**: Start browser MCPs using default user profile paths.
- **RATIONALE**: Prevents `SingletonLock` process contention with developer personal browser sessions.

### CLI-004: Reuse-First Utility Audit
- **MUST_DO**: Check shared directories (`src/utils/`, `src/helpers/`, `src/common/`) before writing new helpers.
- **NEVER_DO**: Re-implement existing utility functions or duplicate existing regex/parsing logic.
- **RATIONALE**: Keeps code footprint minimal and leverages tested repository primitives.

### CLI-005: Skills Installation via skills.sh CLI Registry
- **MUST_DO**: Install remote skills using `npx -y skills add <skill-name>` through the official skills.sh CLI runner.
- **NEVER_DO**: Fall back to manual git repository cloning into skill folders.
- **RATIONALE**: Ensures upstream schema conformity, automatic updates, and standard lockfile registration.

### CLI-006: Graceful SIGINT Promise Settlement
- **MUST_DO**: Intercept `SIGINT` / `Ctrl+C` in asynchronous CLI wizard workflows and cleanly resolve or reject outstanding top-level promises before process exit.
- **NEVER_DO**: Exit immediately via `process.exit()` while top-level async/await promises are pending in interactive wizards.
- **RATIONALE**: Prevents Node.js runtime warning `Detected unsettled top-level await` and uncommitted state corruption.

### CLI-007: Preserve Standalone Node Modules in Packaging
- **MUST_DO**: Explicitly permit `node_modules` inside standalone build distributions (e.g. `.next/standalone`) during archive packaging and synchronize static runtime assets (`.next/static`).
- **NEVER_DO**: Apply raw unfiltered directory exclusions (`child === 'node_modules'`) across recursive packaging routines.
- **RATIONALE**: Standalone builds package isolated production dependencies in nested `node_modules`; omitting them causes fatal runtime `MODULE_NOT_FOUND` errors on execution.

### CLI-008: Domain Subpath Mapping in Postbuild Asset Transformers
- **MUST_DO**: Explicitly map alias domain subpaths (`@assets/ignore/` -> `templates/ignore/`, `@assets/skills/` -> `agents/skills/`, `@assets/rules/` -> `agents/rules/`) in postbuild ESM path transformer scripts.
- **NEVER_DO**: Rely on generic flat alias prefix replacement that fails to mirror the domain directory structure in `dist/assets/`.
- **RATIONALE**: Node.js ESM loader requires exact relative file paths to existing `.js` files; unmapped aliases cause fatal `ERR_MODULE_NOT_FOUND` crashes at runtime.

### CLI-009: Pre-Build Lint Gate Integration
- **MUST_DO**: Hook `npm run lint` into the pre-build or build lifecycle (`npm run build`) to ensure zero-error lint compliance and strict type-only imports before artifact generation.
- **NEVER_DO**: Allow `npm run build` to package dist artifacts while lint errors or unhandled architectural boundary violations exist.
- **RATIONALE**: Catches unawaited promises, broken module boundaries, and invalid imports before distribution.

### CLI-010: Global Subagent Distribution Routing
- **MUST_DO**: Route subagent asset installations in combo managers to user-level global configuration roots (`~/.gemini/config/agents/` for Antigravity, `~/.claude/agents/` for Claude Code) when installed globally.
- **NEVER_DO**: Place global subagents into non-standard tool directories or omit machine-level directory creation during combo distribution.
- **RATIONALE**: Ensures universal subagent discovery and immediate reuse across all projects on the workstation.

### CLI-011: Guard Interactive Choice Prompts Against Empty Candidate Lists
- **MUST_DO**: Verify candidate choice lists have `length > 0` and display actionable guidance before invoking interactive `@inquirer/checkbox` or `@inquirer/select` prompts.
- **NEVER_DO**: Pass an empty `choices: []` array to `@inquirer/checkbox` or prompts that throw `ValidationError` when no selectable options exist.
- **RATIONALE**: Inquirer prompts crash fatally with unhandled `ValidationError: [checkbox prompt] No selectable choices` if called with an empty choice set, disrupting developer workflows instead of exiting cleanly with informative instructions.

### CLI-012: Pre-Select Outdated Components in Overwrite Confirmation Prompts
- **MUST_DO**: Compare existing installed asset versions against incoming manifest versions in `installed.json` lockfile and pre-select `checked: true` with a version diff label (e.g., `[UPDATE: v1 -> v2]`) for outdated components, while providing a non-interactive `--force` (`-f`) flag to bypass prompts and overwrite all existing assets immediately.
- **NEVER_DO**: Set `checked: false` indiscriminately across all choices when newer versions exist, or require interactive keyboard confirmation when an explicit `--force` flag is supplied.
- **RATIONALE**: Defaulting all choices to unchecked causes users pressing `Enter` to skip all updates unintentionally; conversely, forcing manual prompt navigation breaks CI/scripted workflows that supply `--force`.

### CLI-013: Ephemeral Isolated Auth Config for Scoped Package Publishing
- **MUST_DO**: Generate a temporary, isolated `.npmrc` file with strict authentication credentials during scoped package publishing (`scripts/publish.js --target github`) and guarantee its deletion in a `finally` block, while scanning pack files with a secret sanitizer to prevent `.env` and credential leakage.
- **NEVER_DO**: Hardcode auth tokens in global/project `.npmrc`, leave temporary credential files on disk after build failure, or publish packages without pre-flight version duplication and sensitive-file sanitization.
- **RATIONALE**: Exposing authentication tokens in source control or leaving credentials in working directories causes severe security vulnerabilities, while publishing duplicated versions leads to broken deployment pipelines.

### CLI-014: Unified Setup Facade & 5-Command Public CLI Surface
- **MUST_DO**: Expose only the 5 public commands (`setup`, `doctor`, `setting-vs`, `extensions-vs`, `git`) in `only-one --help`, keeping legacy install commands hidden via `{ hidden: true }` for backward compatibility.
- **NEVER_DO**: Re-expose removed commands (`tui`, `workflow`, `structure-generate`) or duplicate install logic outside the `only-one setup` facade.
- **RATIONALE**: Keeps CLI UX focused on Agent-First workflows while preserving backward compatibility.

### CLI-015: Zero-Leak Security Audit & Non-Interactive JSON Output
- **MUST_DO**: Redact all detected secrets (`prefix + '***'`) inside `src/core/doctor/security-audit.ts` before emitting results, filter safe placeholders, and bypass interactive prompts when `--json` or non-TTY is active.
- **NEVER_DO**: Print raw secret tokens to stdout/JSON or hang on interactive prompts during agent-driven `--json` runs.
- **RATIONALE**: Prevents credential exposure in chat transcripts and enables deterministic agent auditing.

### CLI-016: Merge-Safe Single-Process Hooks & IDE-Aware Subagent Tool Mapping
- **MUST_DO**: Run all 15 runtime hooks via cross-platform Node.js dispatchers (`pre-tool-dispatcher.mjs`, `post-stop-dispatcher.mjs`), merge user JSON configs safely with `.bak` fail-closed protection in `installHooks`/`uninstallHooks`, and translate subagent tools per IDE via `renderSubagentForIde()`.
- **NEVER_DO**: Overwrite user IDE `settings.json`/`hooks.json` destructively or copy raw IDE-incompatible tool names (e.g., `search_files` to Antigravity).
- **RATIONALE**: Prevents data loss in user configs and runtime `unknown tool` crashes across IDEs.




