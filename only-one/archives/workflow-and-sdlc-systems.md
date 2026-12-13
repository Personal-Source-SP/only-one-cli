---
id: workflow-and-sdlc-systems
title: SDLC Lanes, Unified Entry Classifier, Hybrid Review, Memory/Instincts & Timestamped Task Lifecycle
domain: workflow
triggers:
  - ".agents/skills/**"
  - "assets/agents/skills/**"
  - "only-one/tasks/**"
  - "only-one/INDEX.md"
archived_at: 2026-12-13T22:13:00+07:00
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
  - assets/agents/skills/only-one-doctor
  - assets/agents/skills/only-one-publish
---

# Archive: SDLC Workflows, Hybrid Orchestrator & Knowledge Memory

## 1. Core Value & Active Invariants
- **Unified Entry & Size Classifier (`WF-022`)**: `/only-one-do` runs [classify-size.ts](file:///d:/Sources/PERSONAL/only-one-cli/assets/agents/skills/only-one-do/scripts/classify-size.ts) across 4 tiers (`trivial`, `small`, `standard`, `large`) + `intent`:
  - `trivial`/`small` (or known-cause 1-file bugfix) -> `/only-one-flash` (zero disk footprint + in-chat review gate).
  - Unknown-cause bugfix -> `/only-one-debug` -> `/only-one-apply` -> `/only-one-review`.
  - Feature `standard`/`large` or security/public-API tie-breaker -> `/only-one-idea` -> `/only-one-plan` -> `/only-one-apply` -> `/only-one-clean`.
- **3 Agent-First Admin Skills (`CORE-013`)**: `/only-one-agent-setup` (Agent assets), `/only-one-ide-setup` (VS Code/Cursor/Antigravity settings, extensions, Git/shell), and `/only-one-doctor` (health & redacted security audit) — all enforce mandatory **Proposal-First Approval Gates**.
- **Planning, Pattern Grounding & Execution (`WF-009`..`WF-020`, `WF-024`)**:
  - `only-one-idea`: Reads `only-one/INDEX.md` selectively in Step 1, runs adversarial Doubt Cycle (`<= 3` cycles) for complex proposals, scaffolds `only-one/tasks/YYYYMMDDHHmm-<slug>/concept.md` via [scaffold-concept.ts](file:///d:/Sources/PERSONAL/only-one-cli/assets/agents/skills/only-one-idea/scripts/scaffold-concept.ts) (idempotent against double-prefixing).
  - `only-one-plan` / `only-one-debug`: Unified 4-section contract (`Directory Structure`, `Story Board`, `Two-Tier BDD Test Matrix 3.1/3.2`, `File Changes` with `Patterns to Mirror` and `Wave`/`Track QA|Dev` metadata), validated by `validate-plan.ts` / `validate-debug.ts`.
  - `only-one-apply`: Dual-engine execution (Direct Sequential vs Multi-Wave Orchestrator, Worktree `.worktrees/<slug>` with Rebase-First Guard), Builder/Tester separation with 3-retry Red Loop Circuit Breaker, post-apply scope gate via [check-scope-alignment.ts](file:///d:/Sources/PERSONAL/only-one-cli/assets/agents/skills/only-one-apply/scripts/check-scope-alignment.ts), runtime evidence persistence (`evidence.md` via `aggregate-evidence.ts`), and Collapsible Hybrid completion report + Friction Check Gate.
- **Hybrid Multi-Agent Review (`WF-023`)**: `/only-one-review` runs 3 dimensions (`quality`, `stack`, auto-triggered `security`), deduplicates via [dedup-findings.ts](file:///d:/Sources/PERSONAL/only-one-cli/assets/agents/skills/only-one-review/scripts/dedup-findings.ts), verifies high-severity findings through isolated `skeptic-verifier` (downgrades to advisory only when `isReal: false` & `confidence >= 0.8`; fail-closed `incomplete: true` on failure), with `ocr` optional.
- **Memory Persistence, Instincts & Archive Graph Lint (`CORE-001`, `CORE-014`)**:
  - Strategic Compact (`pre:strategic-compact` at Plan done -> New Concept boundary), PreCompact checkpoints, and bounded (`<= 4000` chars) `SessionStart` hydration in `lib/session-memory.mjs`.
  - Project-scoped instincts in [instinct-store.ts](file:///d:/Sources/PERSONAL/only-one-cli/assets/agents/skills/only-one-evolve/scripts/instinct-store.ts) (Project Hash isolation, secret redaction, confidence `0.3 -> 0.9`, 30-day TTL prune, cross-repo promotion `>= 2` repos) feeding `/only-one-evolve`.
  - [auto-archive.ts](file:///d:/Sources/PERSONAL/only-one-cli/assets/agents/skills/only-one-clean/scripts/auto-archive.ts) sorts task folders chronologically (`sortTaskFoldersChronologically()`) and runs `lintArchiveGraph()` (`--lint`) enforcing `INDEX.md <= 2.5 KB`, `archives/*.md <= 10 KB`, 0 orphans, 0 broken links.
- **Contract Linting & Release (`WF-021`)**: [lint-skill.ts](file:///d:/Sources/PERSONAL/only-one-cli/assets/agents/skills/only-one-evolve/scripts/lint-skill.ts) `--all` validates all SDLC skills against canonical contracts; `/only-one-publish` (`release-helper.ts`) bumps semver from Conventional Commits on a clean tree.

## 2. SDLC Pipeline Flow
```mermaid
flowchart LR
    Do["/only-one-do (classify-size.ts)"] -->|"fast"| Flash["/only-one-flash"]
    Do -->|"debug"| Debug["/only-one-debug -> /only-one-apply"]
    Do -->|"full"| Idea["/only-one-idea (YYYYMMDDHHmm-<slug>)"]
    Idea --> Plan["/only-one-plan (4-Section + Patterns)"]
    Plan --> Apply["/only-one-apply (Waves + Scope Gate + evidence.md)"]
    Apply --> Review["/only-one-review (Dedup + Skeptic Fail-Closed)"]
    Review --> Clean["/only-one-clean (Chronological + --lint)"]
    Clean --> Evolve["/only-one-evolve (Instincts + Improvements)"]
```

## 3. Verification Evidence
- Verified via `test/skills/classify-size.test.ts`, `dedup-findings.test.ts`, `check-scope-alignment.test.ts`, `lint-skill-contracts.test.ts`, `instinct-store.test.ts`, `archive-graph-lint.test.ts`, `task-timestamp-timeline.test.ts`, `test/hooks/session-memory.test.ts`, and `lint-skill.ts --all`.
