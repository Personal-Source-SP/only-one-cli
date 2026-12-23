---
domain: workflow
version: 1.12.0
triggers:
    - '.agents/skills/only-one-*/**'
    - 'assets/agents/skills/only-one-*/**'
    - 'only-one/tasks/**'
---

# Rules: SDLC Workflows & Execution Discipline

- **WF-001 (Lifecycle Isolation)**: Restrict `/only-one-idea` to `concept.md`, `/only-one-plan` to `plan.md` (static-only: zero code edits, zero test/build/lint/trial runs), and `/only-one-debug` to `debug.md`.
- **WF-002 (Timestamped Tasks)**: Store tasks in `only-one/tasks/YYYYMMDDHHmm-<slug>/` (`concept.md`, `plan.md`/`debug.md`, `evidence.md`, conditional `improvements.md`); no `walkthrough.md` or double-prefix.
- **WF-003 (ASD-STE100)** `[SCRIPT]`: Instructions `<= 20` words, descriptions `<= 25` words, active voice (`lint-skill.ts`).
- **WF-004 (Karpathy)**: Think before coding, prefer simplicity, make surgical edits, verify with automated commands.
- **WF-005 (Visual-First)**: Use Mermaid/ASCII diagrams for multi-step flows and multi-module interactions.
- **WF-006 (Disjoint Files)**: Assign concurrent subagents in `/only-one-apply` to strictly disjoint files.
- **WF-007 (In-Workflow Persona)**: Declare persona, allowed, and forbidden actions inside each skill's `## Role`.
- **WF-008 (Hybrid Report)** `[TEST]`: 2-line glance + `<details>` blocks + Friction Check Gate (`applyReportTemplate.test.ts`).
- **WF-009 (Worktree & Rebase)**: Isolate multi-file branch work in `.worktrees/<slug>`; rebase and test before merge.
- **WF-010 (Mermaid Shield)**: Quote node/subgraph labels in double quotes; use `≤` instead of bare `<`.
- **WF-011 (TDD Ordering)** `[SCRIPT]`: Place test blocks before implementation blocks in Section 4 (`validate-plan.ts`).
- **WF-012 (4-Section Structure)** `[SCRIPT]`: Sections 1–4 (`Directory`, `Story Board`, `Test Matrix 3.1/3.2`, `File Changes`) via zero-dep `task-doc-validator.mjs` + `pre:validate-task-doc` (`validate-{concept,plan,debug,review}.ts`).
- **WF-013 (Improvement Staging)**: Stage `only-one-*` improvements to `~/.only-one/improvements/<repo>/<slug>.md` in `/only-one-clean`.
- **WF-014 (Builder/Tester Separation)**: Separate `Track QA` (tests) and `Track Dev` (code); Coder never edits tests; max 3 retries.
- **WF-015 (Single-Channel Plan Write)**: Never mutate `plan.md`/`debug.md` from terminal scripts; only Main Agent updates once via IDE `edit_file` at close-out.
- **WF-016 (Scout AST Shield)**: Delegate >2-file scans to read-only `codebase-scout` returning Technical Digests (`<= 20`-line snippets).
- **WF-017 (Zero-Raw-Dump Verification)**: Run CLI/UI/API checks via isolated verification subagents returning structured digests only.
- **WF-018 (Doubt Cycle Gate)**: Stress-test complex proposals in `/only-one-idea` (`CLAIM->EXTRACT->DOUBT->RECONCILE->STOP`, max 3 cycles).
- **WF-019 (Two-Tier BDD)** `[SCRIPT]`: Keep Sections 3.1 (code) & 3.2 (runtime trials) in `plan.md`; Concept Traceability exclusively in `evidence.md`.
- **WF-020 (Runtime Evidence)** `[SCRIPT]`: Persist logs/screenshots/API JSON and compile `evidence.md` via `aggregate-evidence.ts`.
- **WF-021 (Conventional Release)** `[SCRIPT]`: Compute semver & update `CHANGELOG.md` via `release-helper.ts` on a clean git tree.
- **WF-022 (Entry Classifier)** `[SCRIPT]`: Route via `/only-one-do` (`classify-size.ts`); force `>= standard` on security/APIs and `/only-one-debug` on unknown-cause bugs.
- **WF-023 (Hybrid Review & Skeptic)** `[SCRIPT]`: Dedup via `dedup-findings.ts`; downgrade only if `skeptic-verifier` returns `isReal: false` (`confidence >= 0.8`); fail-closed on errors.
- **WF-024 (Pattern & Scope Gate)** `[SCRIPT]`: Include `Patterns to Mirror` in `plan.md`; verify git diff via `check-scope-alignment.ts`.
- **WF-025 (Atomic Close-Out & Tokens)** `[SCRIPT]`: Close `/only-one-apply` via `close-out.ts` (baseline delta scope check, read-only ESLint `lint-gate.ts` with `--lint-companion` for new `index.*` beside planned files not in `HEAD`, `exact`/`~est` tokens, `evidence.md`, conditional `improvements.md`, returns `planPatch` for 1-shot IDE `edit_file`; `--write-plan` opt-in for CI).
