---
id: refactor-dev-skills-standards
title: Dev Skills Standards, skills.sh Remote Parity, 6 ECC Gap Skills & Repo-Level Batch Install
domain: skills
triggers:
  - "assets/agents/skills/**"
  - "assets/agents/packages/**"
  - "src/core/skill/**"
archived_at: 2026-12-14T12:45:14+07:00
status: active
references:
  - only-one/archives/workflow-and-sdlc-systems.md
  - only-one/archives/asset-versioning-and-sync-systems.md
affected_modules:
  - assets/agents/skills/index.ts
  - assets/agents/skills/only-one-nextjs-development
  - assets/agents/skills/only-one-nestjs-development
  - assets/agents/packages/index.ts
  - assets/types.ts
  - src/core/skill/index.ts
  - src/core/skill/remote/skills-sh-installer.ts
---

# Archive: Dev Skills Standards, skills.sh Parity & Batch Install

## 1. Core Value & Active Invariants
- **Frontend/Backend Skill Standards & ESLint Enforcement**:
  - Next.js (`only-one-nextjs-development`) & NestJS (`only-one-nestjs-development`) enforce modular `constants/`, named types in `types/`, `type <ComponentName>Props`, 3-tier UI hierarchy (`@/components` -> Ant Design -> Tailwind), and Mandatory Skill Reading Gate.
  - Mechanical AST checks (props type alias, no raw fetch in UI, no nested inline object types, no DB in controller, no HTTP/types in service, no trivial assertions, no `return await`) moved to ESLint v9 rules in `assets/devenv/linter/rules/` and compressed to `[ENFORCED BY ESLINT]` in `SKILL.md`.
- **Canonical `skills.sh` Remote Parity & Aliases (`CORE-009`)**:
  - `SkillManifest.name` matches upstream directory names exactly (`resolve-merge-conflicts`, with `aliases: ['resolving-merge-conflicts']`), verified by `test/core/skill-registry.test.ts`.
  - Migrated `c4-diagrams` and `gherkin-authoring` from local copies to `skills.sh` (`intent-driven-dev/skills`, `v0.0.2`).
  - Integrated 6 curated ECC gap skills from `affaan-m/everything-claude-code` (`database-migrations`, `postgres-patterns`, `browser-qa`, `e2e-testing`, `react-performance`, `search-first`) across `backend-flow`, `frontend-flow`, and `only-one-setup`; removed `performance-optimization`, duplicate `task-lifecycle-resolution`, legacy `frontend-ui-engineering`, and 4 subagent-duplicate `SKILL.md` files (`codebase-scout`, `terminal-runner`, `browser-tester`, `api-tester`).
  - Bundled `doubt-driven-development` (`addyosmani/agent-skills`) in [assets/agents/packages/index.ts](file:///d:/Sources/PERSONAL/only-one-cli/assets/agents/packages/index.ts).
- **Repo-Level Batch `skills.sh` Install with Fallback (`CLI-017`)**:
  - [src/core/skill/index.ts](file:///d:/Sources/PERSONAL/only-one-cli/src/core/skill/index.ts) filters skipped skills, groups pending `skills.sh` skills by `manifest.source`, and invokes `installSkillsBatchViaSkillsCli` in [src/core/skill/remote/skills-sh-installer.ts](file:///d:/Sources/PERSONAL/only-one-cli/src/core/skill/remote/skills-sh-installer.ts) (1 clone per repo).
  - If a multi-skill batch fails, automatically falls back to per-skill `installSkillViaSkillsCli` so healthy skills succeed and only failing skills report `failed`.

## 2. Batch Install Flow
```mermaid
flowchart LR
    Skills["Requested skills.sh Skills"] --> Filter["Skip existing unless overwrite"]
    Filter --> Group["Group by manifest.source"]
    Group --> Batch["installSkillsBatchViaSkillsCli (1 clone/repo)"]
    Batch -->|"Error & >1 skill"| Fallback["Per-skill installSkillViaSkillsCli"]
```

## 3. Verification Evidence
- Verified via `test/core/skill-registry.test.ts`, `test/core/skill-batch-install.test.ts`, `test/core/combo.test.ts`, `test/commands/global-commands.test.ts`, `test/packages/doubtDrivenDevelopmentPackage.test.ts`.
