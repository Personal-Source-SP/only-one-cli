---
name: only-one-ide-setup
description: Agent-First DevEnv setup skill for syncing VS Code, Cursor, and Antigravity editor settings, extensions, and Git/shell profiles with a mandatory proposal approval gate.
---

# Only-One IDE Setup (Editor & DevEnv Manager)

## Overview
Inspects and syncs editor `settings.json`, IDE extensions, and Git/shell profiles (`.bashrc`, `.zshrc`) across VS Code, Cursor, and Antigravity using a Proposal-First Approval Gate.

## Scope Boundary
- **In-Scope**: Editor `settings.json` (`only-one setting-vs`), IDE extensions (`only-one extensions-vs`), and Git Bash / `.bashrc` / `.zshrc` profiles (`only-one git`).
- **Out-of-Scope**: AI Agent skills, rules, hooks, MCPs, subagents, or combos → redirect the user to **`/only-one-agent-setup`**.

## Core Rule — Proposal-First Approval Gate (MANDATORY)
- **NEVER** modify user editor `settings.json`, install extensions, or overwrite `.bashrc`/`.zshrc` without presenting a Proposal Report and receiving explicit user approval.

## Step-by-Step Protocol

### Step 1 — Inspect Current IDE & DevEnv State (Read-Only)
1. Identify which target editors the user wants (`vscode`, `cursor`, `antigravity`, `all`) and which categories (`settings`, `extensions`, `git-shell`).
2. Run `npx only-one doctor --editor <target> --json` (read-only) to inspect missing `settings.json` or missing extensions.

### Step 2 — Present Proposal Report & Wait for Approval
Present the Vietnamese grouped proposal report below. Put every extension, setting key, or shell snippet on 1 dòng riêng (never comma-join). Hide empty groups (`0` mục).

```markdown
### 🛠️ Đề xuất đồng bộ IDE & Môi trường (`<IDE / Shell>`)
**Tổng quan**: `🔴 Xóa: Z` | `🟡 Sửa: Y` | `🟢 Thêm mới: X` | `⚪ Giữ nguyên: W`

#### 🔴 Sắp Xóa (`Z` mục — yêu cầu xác nhận `--prune`)
| Hạng mục | Loại | Ảnh hưởng |
| :--- | :--- | :--- |
| `<extension-id>` | `Extension` | `<Xóa khỏi IDE khi bật --prune>` |

#### 🟡 Sắp Sửa / Cập nhật (`Y` mục)
| Hạng mục | Loại | Thay đổi |
| :--- | :--- | :--- |
| `<setting-key / snippet>` | `Setting / Shell` | `<Giá trị cũ → Giá trị mới>` |

#### 🟢 Sắp Thêm mới (`X` mục)
| Hạng mục | Loại | Mô tả |
| :--- | :--- | :--- |
| `<extension-id / setting-key>` | `Extension / Setting / Shell` | `<Cài mới hoặc thêm vào settings.json>` |

<details>
<summary>⚪ Giữ nguyên (W mục — bấm để xem)</summary>

- `<item>` (`Loại`)
</details>

**Lệnh dự kiến**:
- Settings: `npx only-one setting-vs --editors <ids> [--settings <keys>] --force`
- Extensions: `npx only-one extensions-vs --editors <ids> [--extensions <ids>] [--prune] --force`
- Git/Shell: `npx only-one git --profile <bash|zsh|all> (--all | --snippets <ids>) --force`

**Xác nhận**: Bạn duyệt thực hiện không? (Xác nhận riêng nếu muốn bật `--prune` để xóa extension ngoài danh sách.)
```

STOP and wait for explicit user approval before running any command.

### Step 3 — Execute Approved Sync & Verify
1. Run ONLY the approved command(s).
2. Re-run `npx only-one doctor --editor <target> --json` và báo cáo kết quả Tiếng Việt gom nhóm (`🔴 Đã Xóa`, `🟡 Đã Cập nhật`, `🟢 Đã Thêm mới`, mỗi mục 1 dòng riêng).

## Guardrails
- Never mutate `settings.json`, install/prune extensions, or overwrite shell profiles before explicit user approval.
- Never pass `--prune` to `extensions-vs` without explicit user opt-in (risk of removing user-installed personal extensions).
- Keep AI agent assets (skills, rules, hooks, MCPs, subagents, combos) out of scope and redirect those requests to `/only-one-agent-setup`.
- Never execute unapproved commands or silently swallow CLI errors.
- **Mandatory Vietnamese Output**: Write IDE sync proposals and chat reports in Vietnamese; keep symbols, paths, and commands in English.
