---
name: only-one-eslint-setup
description: Agent-First ESLint v9 setup skill syncing standalone stack-grouped rules (global, nextjs, nestjs) with a mandatory proposal approval gate.
---

# Only-One ESLint Setup (Deterministic Linter Governance Skill)

## Overview

This skill detects the target repository's tech stack and syncs standalone ESLint v9 Flat Config rule groups (`global`, `nextjs`, `nestjs`, `design-system`, `i18n`) with a mandatory proposal approval gate.

## Mandatory Output Skill
Before the first user-visible response, read and activate `i-have-adhd`. Keep it active throughout this workflow.

## Core Invariant: Proposal-First Approval Gate
NEVER copy ESLint rules or edit `eslint.config.*` before presenting a `[ADD]`/`[UPDATE]`/`[DELETE]` proposal and receiving explicit user approval.

## Step-by-Step Protocol

### Step 1 — Inspect Environment, Stack & Preview Changes (Read-Only)
1. Run:
   ```bash
   only-one setup --linter --dry-run --json
   ```
2. Read `detectedStacks`, `hasEslint`, `eslintVersion`, `eslintWarning`, `hasTypeScriptParser`, `parserWarning`, `eslintConfigFile`, and `items`.

### Step 2 — Present Proposal Report Table & Wait for Approval
Display a concise Markdown table listing EVERY rule with its functional description so the user can review before installing:
| Action | Rule ID | Group | Severity | Chức năng (Description) |
| :--- | :--- | :--- | :--- | :--- |
| `[ADD]` / `[UPDATE]` / `[DELETE]` / `[KEEP]` | `<group>/<rule>` | `<group>` | `<warn\|error>` | `<description>` |
- Highlight `eslintWarning` if ESLint is missing or `< v9` (propose `npm i -D eslint@^9 typescript-eslint`).
- Highlight `parserWarning` if TypeScript parser is missing.
- Ask user to confirm stacks, severity (`warn` recommended for legacy repos, `error` for greenfield), and `--prune` if `[DELETE]` items exist.
- Stop and wait for explicit approval.

### Step 3 — Apply Approved Sync & Wire Flat Config
1. Run the approved command:
   ```bash
   only-one setup --linter <stacks> --severity <warn|error> [--prune] --yes --json
   ```
2. If the project's `eslint.config.*` does not yet spread `./eslint-rules/only-one.config.mjs`, show a 1-line import/spread diff and apply only after confirmation.
3. Verify with `npx eslint` on a targeted sample and report results concisely.

## Guardrails
- Support ESLint v9+ Flat Config only; never generate legacy `.eslintrc.*` files.
- Never overwrite existing `eslint.config.*` destructively.
- Always track installed rules in `only-one/installed.json`.
- **Mandatory Vietnamese Output**: Write ESLint rule proposals and chat reports in Vietnamese; keep symbols, paths, and commands in English.
