---
domain: cli
version: 1.10.0
triggers:
  - "src/commands/**"
  - "src/core/runtime/**"
  - "scripts/**"
---

# Rules: CLI Commands & Runtime Execution

### CLI-001: Windows Shell Execution for Batch Scripts
- **MUST_DO**: Pass `{ shell: true }` when spawning `.cmd`/`.bat` wrappers on `win32`.

### CLI-002: Resilient Rollback Handlers
- **MUST_DO**: Catch secondary cleanup errors inside rollbacks so they never mask the root error.

### CLI-003: Isolated Browser Profile for MCP
- **MUST_DO**: Launch Playwright MCP with `--isolated` (never a machine-specific profile path) to avoid `SingletonLock` contention.

### CLI-004: Reuse-First Utility Audit
- **MUST_DO**: Reuse existing helpers in `src/utils/`, `src/helpers/`, `src/common/` before writing new ones.

### CLI-005: Remote Skills via skills.sh CLI
- **MUST_DO**: Install remote skills via `npx -y skills add`, never raw git clone.

### CLI-006: Graceful SIGINT Settlement
- **MUST_DO**: Intercept `SIGINT` in async wizards and settle top-level promises before exiting.

### CLI-007: Preserve Standalone Node Modules
- **MUST_DO**: Keep nested `node_modules` inside `.next/standalone` during archive packaging.

### CLI-008: Postbuild Domain Subpath Mapping `[ENFORCED BY TEST]`
- Map domain aliases (`@assets/*`, `@agents/*`, `@devenv/*`, `@templates/*`) in `scripts/postbuild-paths.cjs` (`test/core/postbuild-paths.test.ts`).

### CLI-009: Pre-Build Lint Gate `[ENFORCED BY SCRIPT]`
- `npm run build` gates on `format:check` -> `lint` -> `tsc` -> `postbuild-paths.cjs`.

### CLI-010: Global Subagent Distribution Routing
- **MUST_DO**: Route global subagents to `~/.gemini/config/agents/`, `~/.claude/agents/`, `~/.cursor/agents/`.

### CLI-011: Empty Choice Prompt Guard `[ENFORCED BY TEST]`
- Verify `choices.length > 0` before calling `@inquirer/checkbox` or `@inquirer/select`.

### CLI-012: Smart Outdated Pre-Selection & Force Bypass `[ENFORCED BY TEST]`
- Pre-select outdated lockfile items (`checked: true`) in overwrite prompts and bypass prompts on `--force`.

### CLI-013: Ephemeral Auth & Sanitizer for Scoped Publish `[ENFORCED BY TEST]`
- Generate temp `.npmrc` for `--target github`, delete in `finally`, and run secret sanitizer (`test/skills/publish-script.test.ts`).

### CLI-014: Unified Setup Facade & 5-Command Public Surface `[ENFORCED BY TEST]`
- Expose only `setup`, `doctor`, `setting-vs`, `extensions-vs`, `git` publicly; hide legacy commands via `{ hidden: true }` (`test/commands/setup/setup.test.ts`).

### CLI-015: Zero-Leak Security Audit & Non-Interactive JSON `[ENFORCED BY TEST]`
- Redact secrets (`prefix + '***'`) inside `security-audit.ts` and bypass prompts when `--json` or non-TTY (`test/commands/doctor/doctor-security-health.test.ts`).

### CLI-016: Merge-Safe Node Hooks & IDE-Aware Subagent Mapping `[ENFORCED BY TEST]`
- Run 17 hooks via Node dispatchers (incl. `pre:ide-buffer-shield`, `pre:validate-task-doc`), wrap Antigravity `hooks.json` handlers in `hooks: []`, merge IDE JSON with `.bak` fail-closed backup, and map subagent tools via `renderSubagentForIde()`.

### CLI-017: Batch skills.sh Install with Per-Skill Fallback `[ENFORCED BY TEST]`
- **MUST_DO**: Group remote `skills.sh` installs by `manifest.source` via `installSkillsBatchViaSkillsCli` (1 clone/repo) and fall back to per-skill install on multi-skill batch failure (`test/core/skill-batch-install.test.ts`).

### CLI-018: Read-Only Stop Hook & EOL-Safe Writes `[ENFORCED BY TEST]`
- **MUST_DO**: Run `prettier --check` (read-only) in `stop:batch-format-typecheck` and preserve original CRLF/LF in `close-out.ts` to prevent IDE file conflicts (`test/hooks/post-stop-dispatcher.test.ts`, `test/skills/applyCloseOutGate.test.ts`).

### CLI-019: Honor Every `--tool` Target `[ENFORCED BY TEST]`
- Install to all comma-separated targets and report real results, not user input (`test/commands/setup/setup-multi-tool.test.ts`).
