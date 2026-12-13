---
name: only-one-setup
description: Agent-First unified setup skill for installing, syncing, and updating combos, skills, rules, MCPs, hooks, and packages with a mandatory proposal approval gate.
---

# Only-One Setup (Agent-First Setup Manager)

## Overview

Unified Agent-First skill to install, sync, and update combos, skills, rules, MCPs, hooks, and packages via `only-one setup` with a mandatory proposal approval gate.

## Core Rule — Proposal-First Approval Gate (MANDATORY)
- **NEVER** mutate workspace or global IDE files before presenting a Proposal Report and receiving explicit user approval.
- Always invoke `only-one setup` with `--dry-run --json` first to inspect exact targets, tools, and scope.

## Step-by-Step Protocol

### Step 1 — Understand Request & Dry-Run Proposal (Read-Only)
1. Map the user's natural-language request to the unified CLI flags:
   - Universal core flow: `--combo only-one-setup`
   - Stack combos: `--combo backend-flow` (NestJS) or `--combo frontend-flow` (Next.js)
   - Specific assets: `--skill <csv>`, `--rule <csv>`, `--mcp <csv>`, `--package <csv>`, `--configs <csv>`
   - Refresh/prune existing assets: `--update [--prune]`
   - Target IDEs & Scope: `--tool <antigravity,claude,cursor,codex>` and `--global` (if user-wide)
2. Execute the read-only preview:
   ```bash
   npx only-one setup <flags> --dry-run --json
   ```

### Step 2 — Present Proposal Report & Wait for Approval
Present a concise table to the user containing:
- **Action / Mode** (`combo`, `skill`, `rule`, `mcp`, `package`, `update`)
- **Targets** (exact IDs)
- **Target IDEs & Scope** (`project` vs `global`)
- **Exact Command** to be executed

STOP and ask the user to confirm before running any mutating command.

### Step 3 — Execute After Explicit User Approval
1. Run the approved command non-interactively:
   ```bash
   npx only-one setup <approved-flags> --yes --json
   ```
2. Report the structured JSON outcome and recommend `/only-one-doctor` to verify ecosystem health.

## Guardrails
- **Proposal-First Approval Gate**: Always run `--dry-run --json` and obtain explicit user confirmation before executing any mutating setup command.
- **No Unapproved Global Mutation**: Confirm `--global` vs project scope explicitly before writing to user IDE config directories.
