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
2. Run the read-only preview (and check for upstream-removed / orphaned assets when updating or syncing):
   ```bash
   npx only-one setup <flags> --dry-run --json
   npx only-one setup --update --prune [--global] --dry-run --json
   ```
   - Inspect installed global/workspace `rules/`, `skills/`, `subagents/`, and `hooks/` directories to flag any stale files no longer in source (such as removed rules, renamed skills, or legacy `*.sh` hooks) while preserving third-party skills (e.g., `ui-ux-pro-max-cli`).

### Step 2 — Present Proposal Report & Wait for Approval
Present the Vietnamese grouped proposal report below. Put every skill, rule, hook, subagent, or MCP on 1 dòng riêng (never comma-join). Hide empty groups (`0` mục).

```markdown
### 📋 Đề xuất đồng bộ AI Agent (`<IDE>` — `<global|project>`)
**Tổng quan**: `🔴 Xóa: Z` | `🟡 Sửa: Y` | `🟢 Thêm mới: X` | `⚪ Giữ nguyên: W`

#### 🔴 Sắp Xóa (`Z` mục)
| Hạng mục | Loại | Lý do / Ảnh hưởng |
| :--- | :--- | :--- |
| `<id>` | `Skill / Rule / Hook / Subagent` | `<Mô tả ngắn Tiếng Việt>` |

#### 🟡 Sắp Sửa / Cập nhật (`Y` mục)
| Hạng mục | Loại | Thay đổi (`Cũ → Mới`) |
| :--- | :--- | :--- |
| `<id>` | `Skill / Rule / Hook / Subagent` | `<v0.0.1 → v0.0.2>` |

#### 🟢 Sắp Thêm mới (`X` mục)
| Hạng mục | Loại | Mô tả chức năng |
| :--- | :--- | :--- |
| `<id>` | `Skill / Rule / Hook / Subagent / MCP` | `<Mô tả ngắn Tiếng Việt>` |

<details>
<summary>⚪ Giữ nguyên (W mục — bấm để xem)</summary>

- `<id>` (`Loại`)
</details>

**Lệnh dự kiến**: `<exact command>`
**Xác nhận**: Bạn duyệt thực hiện các thay đổi trên không? (Gõ `Duyệt` hoặc ghi rõ mục muốn bỏ qua.)
```

STOP and wait for explicit user approval before running any command.

### Step 3 — Execute After Explicit User Approval
1. Run the approved sync and prune command(s) non-interactively:
   ```bash
   npx only-one setup --update --prune [--global] --yes --json
   npx only-one setup <approved-flags> --yes --json
   ```
2. Xuất báo cáo kết quả bằng Tiếng Việt theo cùng cấu trúc gom nhóm (`🔴 Đã Xóa`, `🟡 Đã Cập nhật`, `🟢 Đã Thêm mới`, mỗi mục 1 dòng riêng) và gợi ý chạy `/only-one-doctor` để kiểm tra lại.

## Guardrails
- Never pass `--yes` before explicit user approval of the dry-run proposal.
- Keep IDE settings, extensions, and shell profiles out of scope and redirect those requests to `/only-one-ide-setup`.
- Never bypass `only-one setup --dry-run --json` or mutate lockfiles manually.
- **Mandatory Vietnamese Output**: Write chat proposals and reports in Vietnamese; keep symbols, paths, and commands in English.
