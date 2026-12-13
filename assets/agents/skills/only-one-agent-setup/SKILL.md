---
name: only-one-agent-setup
description: Agent-First setup skill for managing AI agent assets (skills, rules, hooks, MCPs, subagents, combos, packages) with a mandatory proposal approval gate.
---

# Only-One Agent Setup (Agent Workspace Manager)

## Overview
Manages AI agent workspace and global assets (`skills`, `rules`, `hooks`, `mcps`, `subagents`, `combos`, `packages`) via the unified `only-one setup` CLI using a Proposal-First Approval Gate.

## Scope Boundary
- **In-Scope**: Skills, Rules, Hooks, MCP servers, Sub-agents, Combos, and Packages (`only-one setup`).
- **Out-of-Scope**: VS Code / Cursor / Antigravity `settings.json`, editor extensions, or Git/shell profiles → redirect the user to **`/only-one-ide-setup`**.

## Core Rule — Proposal-First Approval Gate (MANDATORY)
- **NEVER** mutate workspace or global IDE agent files before presenting a Proposal Report and receiving explicit user approval.
- Always invoke `only-one setup` with `--dry-run --json` first to inspect exact targets, tools, and scope.

## Step-by-Step Protocol

### Step 1 — Understand Request & Dry-Run Proposal (Read-Only)
1. Map the user's request to unified CLI flags:
   - Universal core flow: `--combo only-one-setup`
   - Stack combos: `--combo backend-flow` (NestJS) or `--combo frontend-flow` (Next.js)
   - Specific assets: `--skill <csv>`, `--rule <csv>`, `--mcp <csv>`, `--package <csv>`, `--configs <csv>`
   - Refresh/prune orphaned rules & skills: `--update --prune`
   - Target IDEs & Scope: `--tool <antigravity,claude,cursor,codex>` and `--global`
2. Run the read-only preview:
   ```bash
   npx only-one setup <flags> --dry-run --json
   ```

### Step 2 — Present Proposal Report & Wait for Approval
Present a concise table to the user containing:
- **Action / Mode** (`combo`, `skill`, `rule`, `mcp`, `package`, `update`)
- **Targets** (exact IDs)
- **Target IDEs & Scope** (`project` vs `global`)
- **Exact Command** to be executed

STOP and wait for explicit user approval before running any mutating command.

### Step 3 — Execute After Explicit User Approval
1. Run the approved command non-interactively:
   ```bash
   npx only-one setup <approved-flags> --yes --json
   ```
2. Report the structured JSON outcome and recommend `/only-one-doctor` to verify health & security.

## Guardrails
- Never pass `--yes` before explicit user approval of the dry-run proposal.
- Keep IDE settings, extensions, and shell profiles out of scope and redirect those requests to `/only-one-ide-setup`.
- Never bypass `only-one setup --dry-run --json` or mutate lockfiles manually.
