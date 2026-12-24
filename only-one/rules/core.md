---
domain: core
version: 1.5.0
triggers:
  - "*"
  - "only-one/archives/**"
  - "only-one/installed.json"
---

# Rules: Core Repository & Memory Governance

### CORE-001: Timestamped Task Folders & Clean Archive Slugs
- **MUST_DO**: Prefix active tasks with `only-one/tasks/YYYYMMDDHHmm-<slug>/`; distill into clean-slug `only-one/archives/<slug>.md` (`archived_at` in frontmatter) and delete raw folders.
- **NEVER_DO**: Timestamp archive filenames or move raw task folders into `archives/`.

### CORE-002: Ground Truth Audit in Clean Workflow
- **MUST_DO**: Verify documented paths, symbols, and behavior against active source code before keeping archives.
- **NEVER_DO**: Keep zombie docs whose underlying code was removed.

### CORE-003: Single Source of Truth Lockfile
- **MUST_DO**: Track all installed asset versions exclusively in `only-one/installed.json` (project) or `~/.only-one/installed.json` (global).
- **NEVER_DO**: Create secondary lockfiles (`skills-lock.json`).

### CORE-004: Asset Version Semver `[ENFORCED BY TEST]`
- Assign base-10 semver (`X.Y.Z`) to all `assets/` manifests and bump on template change (`test/core/assets/version-gate.test.ts`).

### CORE-005: Multi-IDE Dynamic Target Resolution
- **MUST_DO**: Resolve global assets/hooks via `AI_TOOLS` native dirs (`~/.gemini/config/`, `~/.claude/`, `~/.cursor/`).
- **NEVER_DO**: Hardcode `.agents` as a universal global root.

### CORE-006: 3-Domain Asset Hierarchy Without Shims
- **MUST_DO**: Place assets strictly in `assets/agents/`, `assets/devenv/`, `assets/templates/`.
- **NEVER_DO**: Retain legacy flat directories or facade shims.

### CORE-007: Dev Tooling Isolation
- **MUST_DO**: Keep repo-internal tooling in `eslint-rules/` or `scripts/`, never inside client-distributed `assets/`.
- **EXCEPTION**: `only-one-evolve` stays in `assets/agents/skills/` but out of `SKILLS`, combos, and npm `files` (`test/core/skill-registry.test.ts`).

### CORE-008: Inward Dependency Flow `[ENFORCED BY LINTER]`
- `custom/architectural-boundaries` enforces `cli -> commands -> core` (forbids upward imports).

### CORE-009: Canonical Remote Skill Parity `[ENFORCED BY TEST]`
- `SkillManifest.name` must match upstream `skills.sh` directory name; register legacy names in `aliases` (`test/core/skill-registry.test.ts`).

### CORE-010: Lean Progressive Disclosure Rules `[ENFORCED BY TEST]`
- Tier 1 `always_on` (`01-context-and-tools`, `03-execution-terminal`); Tier 2 `model_decision` (`02-typescript-architecture`) (`test/rules/progressiveDisclosureContracts.test.ts`).

### CORE-011: First-Class Subagent Versioning `[ENFORCED BY TEST]`
- Register all 11 subagents in `assets/agents/subagents/index.ts` and track under `installed.subagents` (`test/core/assets/subagentsVersioning.test.ts`).

### CORE-012: Pure TypeScript/Node.js CLI `[ENFORCED BY TEST]`
- Ship only `dist` + `assets`; never reintroduce Go TUI, `bin/`, or `build:go` (`test/commands/no-tui-surface.test.ts`).

### CORE-013: Proposal-First Approval Gate for Admin Skills
- **MUST_DO**: `/only-one-agent-setup`, `/only-one-ide-setup`, `/only-one-eslint-setup`, `/only-one-herdr-setup`, `/only-one-doctor` must run read-only preview (`--dry-run --json`), show a proposal table, and await explicit user approval before mutating files.

### CORE-014: Knowledge Graph Budgets & Inverse Pyramid Gate `[ENFORCED BY SCRIPT]`
- **MUST_DO**: Route AST-checkable coding rules to ESLint v9 (`assets/devenv/linter/rules/<stack>/`) instead of Markdown; keep `INDEX.md <= 2.5 KB`, `rules/*.md <= 4 KB`, `archives/*.md <= 10 KB` (`auto-archive.ts --lint`).

### CORE-018: Asset README Parity `[ENFORCED BY TEST]`
- List every manifest entry in its asset folder README, without versions (`test/core/assets/readme-parity.test.ts`).
