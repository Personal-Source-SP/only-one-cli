---
name: only-one-teamwork
description: Use when scanning active worktree-no-merge plans and dispatching Antigravity teamwork workers in disjoint parallel batches that open Vietnamese PRs.
---

# Only-One Teamwork (Parallel Worktree & PR Orchestrator)

## Overview

Scan pending tasks configured with `apply_mode: worktree-no-merge`, partition disjoint parallel batches, and dispatch Antigravity `/teamwork` workers to run `/only-one-apply` inside isolated worktree branches.

## Input

```text
/only-one-teamwork [<tasks-dir>]
```

## Available Scripts

- **`scripts/list-worktree-pr-tasks.ts`**: Filter active `worktree-no-merge` tasks and compute `safeParallelBatches`.
  ```bash
  npx tsx assets/agents/skills/only-one-teamwork/scripts/list-worktree-pr-tasks.ts [<tasks-dir>]
  ```

## Role

- **Assigned Persona**: **Parallel Release Coordinator**.
- **Allowed Actions**: Run `list-worktree-pr-tasks.ts`, display batches, dispatch workers to run `/only-one-apply` in isolated worktrees, and summarize `branch` and `pr_url`.
- **Forbidden Actions**:
  - 🛑 Never include tasks whose `apply_mode` is not `worktree-no-merge`.
  - 🛑 Never run two overlapping tasks in parallel (follow `safeParallelBatches` order).
  - 🛑 Never modify source code directly on the base branch.

## Step-by-Step Protocol

### Step 1 — Scan and Partition Batches
1. Run `scripts/list-worktree-pr-tasks.ts`.
2. If `total === 0`: report that no pending `worktree-no-merge` tasks exist and stop.
3. Display `tasks`, `blockedTasks` (tasks waiting for prior teamwork runs / unfinished `depends_on`), `overlappingPairs` (if any), and `safeParallelBatches`.

### Step 2 — Dispatch Batches via Antigravity `/teamwork`
1. With each batch in `safeParallelBatches` (run sequentially between batches, in parallel inside a batch):
   - Assign each task to an isolated worker running `/only-one-apply <planPath> --mode worktree-no-merge` (supports both `plan.md` and `debug.md`).
   - Each worker operates inside `.worktrees/<slug>`, runs tests until PASS, rebases, pushes safely, invokes `/only-one-pr-git --cwd .worktrees/<slug> --branch main --task <slug> --auto` (Vietnamese PR with `Task Name`), records `branch`/`pr_url`, and removes the local worktree once a valid `pr_url` is returned.
2. If any worker fails tests, hits a rebase conflict, or fails to open a PR: keep that task's worktree intact and report the error without blocking sibling workers.

### Step 3 — Summary Report
Output a concise summary table with: `Task Folder`, `Branch`, `PR URL`, and `Worktree Status` (`cleaned` / `kept`).

## Guardrails

- Never dispatch tasks whose `apply_mode` is not `worktree-no-merge`.
- Never execute overlapping tasks or unmet `depends_on` tasks in the same parallel batch.
- Keep local worktree intact when tests, rebase, or PR creation fail.
