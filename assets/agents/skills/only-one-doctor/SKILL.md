---
name: only-one-doctor
description: Agent-First health and security audit skill checking skills drift, 15 hooks, subagents, archive graph lint, and plaintext secrets with a mandatory remediation approval gate.
---

# Only-One Doctor (Agent Health & Security Auditor)

## Overview

Read-only Agent-First skill to audit skills drift, canonical hooks, subagents, archive graph health, and plaintext secrets via `only-one doctor --security --json` with a mandatory remediation approval gate.

## Core Rule — Proposal-First Approval Gate (MANDATORY)
- Step 1 is strictly **read-only**.
- **NEVER** auto-fix files, reinstall skills/hooks, or edit configs until the user explicitly approves the Remediation Proposal.
- **NEVER** echo raw secret values; rely on redacted output from `only-one doctor --security --json`.

## Step-by-Step Protocol

### Step 0 — Chọn IDE mục tiêu (Mặc định: Antigravity & Claude)
- Hỏi người dùng bằng Tiếng Việt IDE cần kiểm tra (mặc định `antigravity,claude`; tùy chọn thêm `vscode`, `cursor`, hoặc `all`).
- Chỉ chuyển sang Step 1 sau khi người dùng xác nhận danh sách IDE mục tiêu (`<selected>`).

### Step 1 — Run Read-Only Health & Security Audit
Execute:
```bash
npx only-one doctor --editor <selected> --security --json
```
Parse `summary` and `checks` grouped by category:
- **Security Audit**: Plaintext secret leaks (HIGHEST PRIORITY).
- **Agent Skills**: Missing `SKILL.md`, invalid frontmatter, version drift.
- **Hooks Health**: Missing dispatchers, `lib/session-memory.mjs`, or missing canonical Hook IDs (15 total).
- **Sub-agents Health**: Missing canonical subagent definitions.
- **Archive Graph Lint**: Orphan archives, broken links, oversized `INDEX.md` (> 2.5 KB) or `archives/*.md` (> 10 KB).

### Step 2 — Present Report & Remediation Proposal (STOP & WAIT)
Summarize passed/failed counts and list each failing check with its proposed fix:
- Missing/drifted skills, hooks, or subagents → `only-one setup --update --force --yes` (or targeted `--combo`/`--skill`)
- Oversized or broken archive docs → `/only-one-clean`
- Plaintext secret leaks → Manual rotation + replace with `${ENV_VAR}` placeholder (never auto-delete credentials without confirmation)

STOP and ask the user which proposed fixes to apply.

### Step 3 — Apply Approved Fixes & Re-Verify
1. Execute ONLY the fixes approved by the user.
2. Re-run `npx only-one doctor --editor <selected> --security --json` and report the updated pass/fail summary.

## Guardrails
- **Read-Only First**: Never modify files, reinstall assets, or edit configs before explicit user approval of the remediation proposal.
- **Zero Raw Secret Exposure**: Never print unredacted tokens or credentials; use redacted output from `only-one doctor --security --json`.
- **Mandatory Vietnamese Output**: Write health audit reports and proposals in Vietnamese; keep symbols, paths, and commands in English.
