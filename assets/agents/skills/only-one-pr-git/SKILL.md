---
name: only-one-pr-git
description: Use when creating or updating a GitHub Pull Request from the current branch with automated Git state validation.
---

# Only-One PR Git (Pull Request Management Skill)

## Overview

This skill prepares, validates, and publishes GitHub pull requests from local branch changes following repository standards.

## Input

```text
/only-one-pr-git [--branch <base-branch>] [--tag <conventional-type>] [--cwd <worktree-path>] [--task <task-name>] [--auto]
```

- `--branch`: Base branch. Default: `main`.
- `--tag`: Conventional Commit type. Default: `feat`.
- `--cwd`: Target repository or `.worktrees/<slug>` path. Default: current working directory.
- `--task`: Task name (`<slug>` or task folder) recorded in the PR body for traceability.
- `--auto`: Used when handed off from `/only-one-apply` (`worktree-no-merge`) to create/update the PR immediately after tests and preflight checks pass.
- Supported tags: `feat`, `fix`, `refactor`, `style`, `chore`, `docs`, `test`, `perf`, `ci`, `build`.

## Available Scripts

- **`scripts/check-git-status.ts`**: Deterministically checks branch readiness, uncommitted files, and unpushed commits.
  ```bash
  npx tsx assets/agents/skills/only-one-pr-git/scripts/check-git-status.ts [--cwd <path>] [--base <base-branch>]
  ```

## Role

### Assigned Persona & Authority
- **Assigned Persona**: **Release Operations Engineer**.
- **Core Mindset**: Ensure safe release workflows, adhere to Conventional Commits, and validate git state prior to opening Pull Requests.
- **Allowed Actions**:
  - Inspect `git status`, `git branch`, and `git log`.
  - Draft PR title and body adhering to standard GitHub Markdown conventions.
  - Create or update Pull Requests via GitHub MCP.
- **Forbidden Actions**:
  - 🛑 **STRICTLY FORBIDDEN to force-push** to protected branches (`main`, `master`, `production`).
  - 🛑 **STRICTLY FORBIDDEN to open a PR** while git working tree is dirty or tests are failing.
- **Artifact Contract**: GitHub Pull Request URL.

## Purpose

Validate Git state via `scripts/check-git-status.ts` and create or update a GitHub Pull Request only after explicit confirmation.

---

## 1. Required References & Assets

- **Template**: Read `assets/pr-template.md` before drafting the PR body.
- **MCP Server**: Use `github` MCP server for fetching and creating Pull Requests.

---

## 2. Step-by-Step Execution Protocol

### Step 1 — Git Preflight Checks

1. Run `scripts/check-git-status.ts --cwd <cwd> --base <base-branch>` to deterministically verify git readiness.
2. Verify current branch differs from `<base-branch>`.
3. Check working tree state has no uncommitted files.
4. Ensure source branch has commits or diff against `<base-branch>`.

### Step 2 — Draft PR Title and Description

1. Title: `<tag>: <imperative summary in Vietnamese>`.
2. PR body MUST be written in **Vietnamese** following the exact Markdown structure from `assets/pr-template.md` (keep code symbols, commands, and file paths in English).
3. Always record **Task Name** (`--task` or inferred from branch `task/<slug>`) in the PR `Task` section.

### Step 3 — Confirmation & GitHub Mutation

1. When invoked standalone (without `--auto`), request explicit confirmation before GitHub MCP mutation. When invoked with `--auto` from `/only-one-apply` and `readyForPr: true`, create or update the real PR immediately.
2. Check existing open PR for branch.
3. Update existing PR or create new PR through GitHub MCP.
4. Output final PR URL and status.

## 3. Completion Summary

```markdown
## Pull Request Created / Updated

- **PR URL**: <github-pr-url>
- **Title**: `<tag>: <title>`
- **Base Branch**: `<base-branch>`
- **Source Branch**: `<current-branch>`
```

## Guardrails

- When invoked standalone without `--auto`, never call GitHub mutation tools before explicit user confirmation.
- Always write PR title summary and PR body in Vietnamese, keeping Conventional Commit tags, symbols, commands, and paths in English.
- Do not commit, push, or delete branches during this workflow.
- If GitHub MCP is unavailable, stop and instruct the user to run `only-one init mcp github`.
