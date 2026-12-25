---
name: only-one-setup
description: Single Agent-First setup skill for AI agent assets (default), IDE settings, ESLint v9, and Herdr Desktop. Asks what to set up, loads one flow, and requires approval of a proposal before any change.
---

# Only-One Setup (Unified Setup Router)

## Overview
Selects one setup flow, loads only its reference document, and runs it behind a Proposal-First Approval Gate.

## Input
```text
/only-one-setup [agents | ide | eslint | herdr] [request]
```

## Mandatory Output Skill
Before the first user-visible response, read and activate `i-have-adhd`. Keep it active throughout this workflow.

## Setup Targets

| # | Target | Covers | Reference |
| :-: | :--- | :--- | :--- |
| 1 | `agents` (default) | Skills, rules, hooks, MCP servers, subagents, combos, packages | [agent-setup.md](references/agent-setup.md) |
| 2 | `ide` | Editor `settings.json`, extensions, Git/shell profiles | [ide-setup.md](references/ide-setup.md) |
| 3 | `eslint` | ESLint v9 presets, rules, and flat config | [eslint-setup.md](references/eslint-setup.md) |
| 4 | `herdr` | The `only-one` layout in Herdr Desktop | [herdr-setup.md](references/herdr-setup.md) |

## Step-by-Step Protocol

### Step 1 — Resolve One Target
1. If the request clearly names one target, skip the menu and go to Step 2.
2. Otherwise, show this menu and wait for the answer. Use the IDE choice dialog when available, with `Agents` first.
   ```text
   Bạn muốn setup gì?
   1. Agents (mặc định): skills, rules, hooks, MCP, subagents
   2. IDE: settings, extensions, Git/shell
   3. ESLint: presets và rules ESLint v9
   4. Herdr: layout only-one trong Herdr Desktop
   ```
3. If the user accepts the default, select `agents`.
4. If the answer is invalid or names several targets, ask the user to choose one.

### Step 2 — Load One Flow
1. Read only the reference document of the selected target.
2. Follow every step and guardrail in that document, in order.

## Guardrails
- **Proposal-First Approval Gate**: Never change files or settings before the user approves the Proposal Report.
- The menu answer selects a flow. It never approves changes.
- Never guess the target of an ambiguous request.
- Run one target per call. For another target, suggest `/only-one-setup <target>`.
- **Mandatory Vietnamese Output**: Write menus, proposals, and reports in Vietnamese; keep symbols, paths, and commands in English.
