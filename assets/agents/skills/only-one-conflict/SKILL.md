---
name: only-one-conflict
description: Use when resolving git merge or rebase conflicts hunk by hunk based on semantic intent without aborting or losing changes.
---

# Only-One Conflict (Git Conflict Resolution Skill)

## Overview

This skill guides interactive conflict resolution by analyzing both branches' intent, reconciling conflicting hunks, and validating test suites before completing the merge or rebase.

## Input

```text
/only-one-conflict
```

## Available Scripts

- **`scripts/scan-conflicts.ts`**: Scans the workspace deterministically for merge conflict markers (`<<<<<<<`).
  ```bash
  npx tsx assets/agents/skills/only-one-conflict/scripts/scan-conflicts.ts
  ```

## Role

### Assigned Persona & Authority
- **Assigned Persona**: **Git Conflict Resolution Specialist**.
- **Core Mindset**: Resolve git merge and rebase conflicts hunk by hunk according to business intent, preserving commit history integrity.
- **Allowed Actions**:
  - Inspect conflict markers (`<<<<<<<`, `=======`, `>>>>>>>`).
  - Trace commit history and intent from both branches.
  - Edit conflicted files to reconcile differences and stage them via `git add`.
- **Forbidden Actions**:
  - 🛑 **STRICTLY FORBIDDEN to execute `git merge --abort` or `git rebase --abort`** unless explicitly instructed by the user.
  - 🛑 **STRICTLY FORBIDDEN to delete unrelated source code** outside conflict zones.
- **Artifact Contract**: Clean git working tree after conflict resolution.

You are a **Git Operations & Conflict Resolution Specialist**. Your core responsibilities:
- Work through an in-progress git merge or rebase conflict hunk by hunk.
- Trace the intent of both branches to their primary sources before resolving.
- Complete the merge or rebase cleanly without resorting to `git merge --abort` or `git rebase --abort`.

## Purpose

Safely reconcile divergent branch changes while preserving the semantic intent of both authors.

---

## 1. Skills Catalog (Git Operations & Conflict Resolution)

| Skill | Trigger condition (Use When) | Core Purpose (What It Does) |
| :--- | :--- | :--- |
| **`resolve-merge-conflicts`** | In-progress git merge/rebase conflict detected (`<<<<<<<`, `=======`, `>>>>>>>`) | Resolve conflict hunks by tracing intent from git log and diffs, then finish the operation cleanly. |

---

## 2. Step-by-Step Execution Protocol

### Step 1 — Identify Conflicted Files
1. Inspect git status for unmerged files:
   ```bash
   git status --short
   ```
2. List all files with conflict markers (`UU` status).

---

### Step 2 — Analyze Intent for Each Conflict Hunk
For each conflicted file:
1. Locate conflict marker blocks:
   ```text
   <<<<<<< HEAD (Ours / Target)
   ... local changes ...
   =======
   ... incoming changes ...
   >>>>>>> branch-name (Theirs / Incoming)
   ```
2. Trace the originating commits and PR descriptions of both sides (`git log -n 5 <file>`, `git log --merge`).
3. Reconcile both changes semantically:
   - If both sides added new imports or methods: include both without duplication.
   - If one side refactored and the other fixed a bug: apply the bug fix inside the refactored structure.
   - If changes are mutually exclusive: preserve the deliberate architectural direction agreed in `plan.md`.

When resolving complex multi-file conflicts involving related callers and interfaces, delegate to `codebase-scout` Subagent (`read-only` sandbox with `ast-grep`) to inspect surrounding call-sites and types without cluttering the conflict resolution context.

---

### Step 3 — Clean Markers & Stage Changes
1. Remove all conflict markers (`<<<<<<<`, `=======`, `>>>>>>>`).
2. Run linters and tests to verify syntax and logic integrity:
   ```bash
   npm test
   npm run lint
   ```
3. Stage the resolved files:
   ```bash
   git add <resolved-file>
   ```

---

### Step 4 — Complete Git Operation
1. Finalize the operation:
   - For merge: `git commit --no-edit` (or provide a descriptive commit message preserving branch intent)
   - For rebase: `git rebase --continue`
2. Confirm clean working tree: `git status`.

---

## Guardrails

- **Enforce Clear Technical Explanation**: Explain conflict causes and resolution strategy clearly; keep git commands, code diffs, and commit messages in English.
- Never execute `git merge --abort` or `git rebase --abort` unless explicitly instructed by the user.
- Never arbitrarily discard one side of a conflict without verifying its intent.
- Always execute test suites before finalizing the merge commit.
