---
id: workflow-and-sdlc-systems
title: SDLC Lanes, Unified Entry Classifier, Atomic Close-Out Gate, Hybrid Review, Memory & Archive Lint
domain: workflow
triggers:
  - ".agents/skills/**"
  - "assets/agents/skills/**"
  - "only-one/tasks/**"
  - "only-one/INDEX.md"
archived_at: 2026-12-25T22:34:49+07:00
status: active
references:
  - only-one/archives/refactor-dev-skills-standards.md
  - only-one/archives/asset-versioning-and-sync-systems.md
  - only-one/archives/mcp-registry-and-servers.md
  - only-one/archives/cli-tooling-and-developer-ecosystem.md
  - only-one/archives/herdr-workspace-layout.md
affected_modules:
  - assets/agents/skills/only-one-do
  - assets/agents/skills/only-one-idea
  - assets/agents/skills/only-one-plan
  - assets/agents/skills/only-one-apply
  - assets/agents/skills/only-one-review
  - assets/agents/skills/only-one-clean
  - assets/agents/skills/only-one-evolve
  - assets/agents/skills/only-one-note
  - assets/agents/skills/only-one-debug
  - assets/agents/skills/only-one-setup
  - assets/agents/skills/only-one-eslint-rule
  - assets/agents/skills/only-one-doctor
  - assets/agents/skills/only-one-publish
---

# Archive: SDLC Workflows, Close-Out Gate & Knowledge Memory

## 1. Core Value & Active Invariants
- **Unified Entry & Size Classifier (`WF-022`)**: `/only-one-do` ([classify-size.ts](../../assets/agents/skills/only-one-do/scripts/classify-size.ts)) routes across fast (`/only-one-flash`), debug (`/only-one-debug` for unknown-cause bugfixes), and full SDLC lanes (forced `>= standard` on security/public APIs).
- **3 Agent-First Admin & Authoring Skills (`CORE-013`)**: `/only-one-setup` (menu defaulting to `agents`, plus `ide`, `herdr`, and `eslint`; one lazy-loaded reference per run; ESLint flow: deep `src/` filter, `presets/rules/custom`, `off`/`warn` audit, import-only `eslint.config.mjs`, 100% `error`), `/only-one-eslint-rule` (Config-First Gate, SSOT merge, 100% `error`, Before/After preview), and `/only-one-doctor` (Step 0 IDE picker defaulting to `antigravity,claude`) — all enforce Proposal-First Approval Gates and Vietnamese grouped reports (`lint-skill-contracts.test.ts`, `eslint-rule-skill.test.ts`).
- **NestJS & Next.js Dev Skills Parity (`CORE-016`)**: Migrated prose rules to ESLint, standardized `only-one-nestjs-development` (TypeORM-only, 11/11 references aligned to `cii-tms-be` real code) and `only-one-nextjs-development` (`only-one-fe` strict blueprint + a11y/client ESLint parity).
- **Specialist Subagents & Contract Cleanup (`CORE-017`)**: Removed orphan subagent contract scripts from skills and added 5 specialist read-only subagents (11 in total).
- **Planning & Execution (`WF-009`..`WF-025`)**:
  - `only-one-idea`: Reads `INDEX.md`, runs Doubt Cycle (`<= 3` cycles), scaffolds `only-one/tasks/YYYYMMDDHHmm-<slug>/concept.md` via [scaffold-concept.ts](../../assets/agents/skills/only-one-idea/scripts/scaffold-concept.ts).
  - `only-one-plan` / `only-one-debug`: Unified 4-section contract (`Directory`, `Story Board`, `Test Matrix 3.1/3.2`, `File Changes` with `Patterns to Mirror` and `Wave`/`Track QA|Dev`); templates isolated in `assets/*-template.md`; shared zero-dep `task-doc-validator.mjs` enforces schema + static Mermaid rules via `validate-{concept,plan,debug,review}.ts` and `pre:validate-task-doc` (`minimal`, `fail-closed`; Mermaid-only on partial `Edit`); `/only-one-plan` enforces Static-Only planning (keeps Unified Diffs, forbids test/build/lint/trial runs) with Smart Apply Mode Picker (`apply_mode`); `/only-one-debug` ends with concise Vietnamese summary + 1-line copyable `/only-one-apply` block (`plan-and-debug-contracts.test.ts`, `task-doc-validator.test.ts`).
  - `only-one-apply`: Dual-engine waves, Builder/Tester separation (3-retry Red Loop), `worktree-runner.ts` (`recommendApplyMode`, `createLocalBranch`, safe `mergeWorktreeBack`, parallel task overlap detection & isolated worktree branch + auto-PR), `stripFencedCodeBlocks` + out-of-repo Baseline Snapshot (file + SHA-256 delta scope check), and **Atomic Close-Out Gate** via [close-out.ts](../../assets/agents/skills/only-one-apply/scripts/close-out.ts):
    - **Scope**: Resolves `YYYYMMDDHHmm-<slug>` (`resolveTaskDir`) and compares the baseline delta with the plan. `readGitChanges` parses `git status --porcelain -z --renames -uall` (so `git mv` matches `[RENAME]`) and checks `git check-ignore -z --stdin` on planned files absent from `git status` so processed `.gitignore` files pass while untouched ones still report `missing`.
    - **All-Gates-Together**: `close-out.ts` collects scope, test, lint, and format failures in one run instead of stopping at the first failing gate.
    - **Test Gate**: Every Test ID in the Section 3 matrix needs a result from `--verified "TC-01"` or `--skipped "TC-02=reason"`. A skip yields `status: partial` and `PARTIALLY VERIFIED` in `evidence.md`. The gate trusts the agent's declaration, and `--passed < --total` does not block close-out.
    - **Lint & Format Gates** ([lint-gate.ts](../../assets/agents/skills/only-one-apply/scripts/lint-gate.ts)): Read-only ESLint and `prettier --check` on changed JS/TS files; `--lint-companion` only for a new `index.*` beside planned files. Antigravity fixes through `edit_file`; other tools may use `--fix` and `--write`.
    - **Generated Evidence Guard**: `pre:pre-commit-quality` in [pre-tool-dispatcher.mjs](../../assets/agents/hooks/pre-tool-dispatcher.mjs) validates `evidence.md` frontmatter via `GENERATED_EVIDENCE_REGEX` (`task_slug`, `status: verified|partial`, `verified_at`); `only-one-apply/SKILL.md` forbids hand-writing or editing `evidence.md`.
    - **Tokens**: Claude Code reads its own session transcript (`CLAUDE_CODE_SESSION_ID`), never an Antigravity one. Only usage after the baseline counts; missing data falls back to `~est`.
    - **Output**: Writes `evidence.md` and returns `planPatch` for one IDE `edit_file` update (`--write-plan` opt-in for CI).
    - **No auto-commit**: `current-branch` and `new-branch` never run `git add`, `commit`, or `push`; only `worktree-*` modes commit.
  - **Single-owner files**: The validator rejects a file listed in two task blocks or two waves.
  - **Mermaid reserved IDs**: `validateMermaidBlocks` in [task-doc-validator.mjs](../../assets/agents/hooks/lib/task-doc-validator.mjs) rejects keywords such as `style` or `class` as node IDs.
  - **Universal IDE File Conflict Shield & Vietnamese Chat Invariant (`WF-015`, `CLI-018`)**: `post-stop-dispatcher.mjs` runs `prettier --check` (read-only), terminal scripts never mutate `plan.md` by default, and all `only-one-*` skills enforce Vietnamese chat/report output (`lint-skill-contracts.test.ts`).
- **Hybrid Multi-Agent Review (`WF-023`)**: `/only-one-review` runs 3 dimensions (`quality`, `stack`, auto-triggered `security`), deduplicates via [dedup-findings.ts](../../assets/agents/skills/only-one-review/scripts/dedup-findings.ts), verifies high-severity findings via isolated `skeptic-verifier` (`isReal: false` & `confidence >= 0.8` to downgrade; fail-closed otherwise).
- **Memory, Instincts, Inverse Pyramid & Archive Lint (`CORE-001`, `CORE-014`)**:
  - Strategic Compact (`pre:strategic-compact`), PreCompact checkpoints, and bounded (`<= 4000` chars) `SessionStart` hydration in `lib/session-memory.mjs`.
  - Project-scoped instincts in [instinct-store.ts](../../assets/agents/skills/only-one-evolve/scripts/instinct-store.ts) (Project Hash isolation, 30d TTL, `>= 2` repo promotion) + Inverse Pyramid Gate in `only-one-clean`/`only-one-evolve` routing AST rules to `scaffold-linter-rule.ts --stack <stack>`.
  - [auto-archive.ts](../../assets/agents/skills/only-one-clean/scripts/auto-archive.ts) sorts chronologically and enforces `--lint` budgets (`INDEX.md <= 2.5 KB`, `rules/*.md <= 4 KB`, `archives/*.md <= 10 KB`, 0 orphans, 0 broken links).
- **Notes & Evolve**: `/only-one-note` is global and writes to `~/.only-one/notes/`. `/only-one-evolve` is repo-only: absent from `SKILLS`, combos, and the npm package; opened through gitignored links in `.claude/skills/` and `.agents/skills/` (`skill-registry.test.ts`).
- **Contract Linting & Release (`WF-021`)**: [lint-skill.ts](../../assets/agents/skills/only-one-evolve/scripts/lint-skill.ts) `--all` validates all SDLC skills; `/only-one-publish` (`release-helper.ts`) bumps semver from Conventional Commits.

## 2. SDLC Pipeline Flow
```mermaid
flowchart LR
    Do["/only-one-do (classify-size.ts)"] -->|"fast"| Flash["/only-one-flash"]
    Do -->|"debug"| Debug["/only-one-debug → /only-one-apply"]
    Do -->|"full"| Idea["/only-one-idea (YYYYMMDDHHmm-slug)"]
    Idea --> Plan["/only-one-plan"] --> Apply["/only-one-apply (close-out.ts + Tokens)"]
    Apply --> Review["/only-one-review (Dedup + Skeptic)"] --> Clean["/only-one-clean (--lint)"]
    Note["/only-one-note (~/.only-one/notes)"] --> Evolve["/only-one-evolve (Inverse Pyramid)"]
```

## 3. Verification Evidence
- Verified via `test/skills/applyCloseOutGate.test.ts`, `applyLintGate.test.ts`, `aggregateEvidence.test.ts`, `applyReportTemplate.test.ts`, `classify-size.test.ts`, `dedup-findings.test.ts`, `check-scope-alignment.test.ts`, `note-store.test.ts`, `lint-skill-contracts.test.ts`, `instinct-store.test.ts`, `archive-graph-lint.test.ts`, `test/hooks/post-stop-dispatcher.test.ts`.
