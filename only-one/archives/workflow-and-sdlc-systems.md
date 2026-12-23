---
id: workflow-and-sdlc-systems
title: SDLC Lanes, Unified Entry Classifier, Atomic Close-Out Gate, Hybrid Review, Memory & Archive Lint
domain: workflow
triggers:
  - ".agents/skills/**"
  - "assets/agents/skills/**"
  - "only-one/tasks/**"
  - "only-one/INDEX.md"
archived_at: 2026-12-23T11:43:44+07:00
status: active
references:
  - only-one/archives/refactor-dev-skills-standards.md
  - only-one/archives/asset-versioning-and-sync-systems.md
  - only-one/archives/mcp-registry-and-servers.md
  - only-one/archives/cli-tooling-and-developer-ecosystem.md
affected_modules:
  - assets/agents/skills/only-one-do
  - assets/agents/skills/only-one-idea
  - assets/agents/skills/only-one-plan
  - assets/agents/skills/only-one-apply
  - assets/agents/skills/only-one-review
  - assets/agents/skills/only-one-clean
  - assets/agents/skills/only-one-evolve
  - assets/agents/skills/only-one-agent-setup
  - assets/agents/skills/only-one-ide-setup
  - assets/agents/skills/only-one-eslint-setup
  - assets/agents/skills/only-one-eslint-rule
  - assets/agents/skills/only-one-doctor
  - assets/agents/skills/only-one-publish
---

# Archive: SDLC Workflows, Close-Out Gate & Knowledge Memory

## 1. Core Value & Active Invariants
- **Unified Entry & Size Classifier (`WF-022`)**: `/only-one-do` ([classify-size.ts](file:///d:/Sources/PERSONAL/only-one-cli/assets/agents/skills/only-one-do/scripts/classify-size.ts)) routes across fast (`/only-one-flash`), debug (`/only-one-debug` for unknown-cause bugfixes), and full SDLC lanes (forced `>= standard` on security/public APIs).
- **5 Agent-First Admin & Authoring Skills (`CORE-013`)**: `/only-one-agent-setup`, `/only-one-ide-setup`, `/only-one-eslint-setup` (deep `src/` filter, `presets/rules/custom`, `off`/`warn` audit, import-only `eslint.config.mjs`, 100% `error`), `/only-one-eslint-rule` (Config-First Gate, SSOT merge, 100% `error`, Before/After preview), and `/only-one-doctor` (Step 0 IDE picker defaulting to `antigravity,claude`) — all enforce Proposal-First Approval Gates and Vietnamese grouped reports (`lint-skill-contracts.test.ts`, `eslint-rule-skill.test.ts`).
- **NestJS & Next.js Dev Skills Parity (`CORE-016`)**: Migrated prose rules to ESLint, standardized `only-one-nestjs-development` (TypeORM-only, 11/11 references aligned to `cii-tms-be` real code) and `only-one-nextjs-development` (`only-one-fe` strict blueprint + a11y/client ESLint parity).
- **Specialist Subagents & Contract Cleanup (`CORE-017`)**: Removed orphan subagent contract scripts from skills and added 5 specialist read-only subagents.
- **Planning & Execution (`WF-009`..`WF-025`)**:
  - `only-one-idea`: Reads `INDEX.md`, runs Doubt Cycle (`<= 3` cycles), scaffolds `only-one/tasks/YYYYMMDDHHmm-<slug>/concept.md` via [scaffold-concept.ts](file:///d:/Sources/PERSONAL/only-one-cli/assets/agents/skills/only-one-idea/scripts/scaffold-concept.ts).
  - `only-one-plan` / `only-one-debug`: Unified 4-section contract (`Directory`, `Story Board`, `Test Matrix 3.1/3.2`, `File Changes` with `Patterns to Mirror` and `Wave`/`Track QA|Dev`); templates isolated in `assets/*-template.md`; shared zero-dep `task-doc-validator.mjs` enforces schema + static Mermaid rules via `validate-{concept,plan,debug,review}.ts` and `pre:validate-task-doc` (`minimal`, `fail-closed`; Mermaid-only on partial `Edit`); `/only-one-plan` enforces Static-Only planning (keeps Unified Diffs, forbids test/build/lint/trial runs) with Smart Apply Mode Picker (`apply_mode`); `/only-one-debug` ends with concise Vietnamese summary + 1-line copyable `/only-one-apply` block (`plan-and-debug-contracts.test.ts`, `task-doc-validator.test.ts`).
  - `only-one-apply`: Dual-engine waves, Builder/Tester separation (3-retry Red Loop), `worktree-runner.ts` (`recommendApplyMode`, `createLocalBranch`, safe `mergeWorktreeBack`, parallel task overlap detection & isolated worktree branch + auto-PR), `stripFencedCodeBlocks` + out-of-repo Baseline Snapshot (file + SHA-256 delta scope check), and **Atomic Close-Out Gate** via [close-out.ts](file:///d:/Sources/PERSONAL/only-one-cli/assets/agents/skills/only-one-apply/scripts/close-out.ts):
    - Resolves `YYYYMMDDHHmm-<slug>` (`resolveTaskDir`), enforces baseline-delta `check-scope-alignment.ts` (fail-closed) plus read-only ESLint gate (`lint-gate.ts`, `only-one-apply` `0.0.17`, `--lint-companion` only for new `index.*` beside planned files absent from `HEAD`; Lint Self-Healing in Step 4 using `--fix-dry-run` + `edit_file` in Antigravity), auto-discovers workspace + subagent transcripts for Hybrid Token Usage (`exact` top-level/usage fields or `~est`), writes `evidence.md`, creates `improvements.md` only on retries/friction, and leaves `plan.md` read-only by default — returning `planPatch` JSON for a single IDE `edit_file` update (`--write-plan` opt-in for CI/headless preserving CRLF/LF).
  - **Universal IDE File Conflict Shield & Vietnamese Chat Invariant (`WF-015`, `CLI-018`)**: `post-stop-dispatcher.mjs` runs `prettier --check` (read-only), terminal scripts never mutate `plan.md` by default, and all 18 `only-one-*` skills enforce Vietnamese chat/report output (`lint-skill-contracts.test.ts`).
- **Hybrid Multi-Agent Review (`WF-023`)**: `/only-one-review` runs 3 dimensions (`quality`, `stack`, auto-triggered `security`), deduplicates via [dedup-findings.ts](file:///d:/Sources/PERSONAL/only-one-cli/assets/agents/skills/only-one-review/scripts/dedup-findings.ts), verifies high-severity findings via isolated `skeptic-verifier` (`isReal: false` & `confidence >= 0.8` to downgrade; fail-closed otherwise).
- **Memory, Instincts, Inverse Pyramid & Archive Lint (`CORE-001`, `CORE-014`)**:
  - Strategic Compact (`pre:strategic-compact`), PreCompact checkpoints, and bounded (`<= 4000` chars) `SessionStart` hydration in `lib/session-memory.mjs`.
  - Project-scoped instincts in [instinct-store.ts](file:///d:/Sources/PERSONAL/only-one-cli/assets/agents/skills/only-one-evolve/scripts/instinct-store.ts) (Project Hash isolation, 30d TTL, `>= 2` repo promotion) + Inverse Pyramid Gate in `only-one-clean`/`only-one-evolve` routing AST rules to `scaffold-linter-rule.ts --stack <stack>`.
  - [auto-archive.ts](file:///d:/Sources/PERSONAL/only-one-cli/assets/agents/skills/only-one-clean/scripts/auto-archive.ts) sorts chronologically and enforces `--lint` budgets (`INDEX.md <= 2.5 KB`, `rules/*.md <= 4 KB`, `archives/*.md <= 10 KB`, 0 orphans, 0 broken links).
- **Contract Linting & Release (`WF-021`)**: [lint-skill.ts](file:///d:/Sources/PERSONAL/only-one-cli/assets/agents/skills/only-one-evolve/scripts/lint-skill.ts) `--all` validates all SDLC skills; `/only-one-publish` (`release-helper.ts`) bumps semver from Conventional Commits.

## 2. SDLC Pipeline Flow
```mermaid
flowchart LR
    Do["/only-one-do (classify-size.ts)"] -->|"fast"| Flash["/only-one-flash"]
    Do -->|"debug"| Debug["/only-one-debug -> /only-one-apply"]
    Do -->|"full"| Idea["/only-one-idea (YYYYMMDDHHmm-<slug>)"]
    Idea --> Plan["/only-one-plan"] --> Apply["/only-one-apply (close-out.ts + Tokens)"]
    Apply --> Review["/only-one-review (Dedup + Skeptic)"] --> Clean["/only-one-clean (--lint)"]
    Clean --> Evolve["/only-one-evolve (Inverse Pyramid + Instincts)"]
```

## 3. Verification Evidence
- Verified via `test/skills/applyCloseOutGate.test.ts`, `applyLintGate.test.ts`, `aggregateEvidence.test.ts`, `applyReportTemplate.test.ts`, `classify-size.test.ts`, `dedup-findings.test.ts`, `check-scope-alignment.test.ts`, `lint-skill-contracts.test.ts`, `instinct-store.test.ts`, `archive-graph-lint.test.ts`, `test/hooks/post-stop-dispatcher.test.ts`.
