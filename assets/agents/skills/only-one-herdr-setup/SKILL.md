---
name: only-one-herdr-setup
description: Agent-First setup skill for installing, updating, or removing the only-one workspace layout in Herdr Desktop, then opening and checking it, with a mandatory proposal approval gate.
---

# Only-One Herdr Setup (Herdr Desktop Workspace Manager)

## Overview
Installs, updates, or removes the `only-one` layout and its mods in Herdr Desktop. After one approval, it opens the layout, reads Herdr errors, and takes a screenshot.

## Scope Boundary
- **In-Scope**: The items that `only-one setup --herdr` manages: the `only-one` layout, the `only-one-workspace` mod, and the `better-changes` mod.
- **Out-of-Scope**: Installing Herdr Desktop, customizing the layout, and the user's own layouts, mods, or `keys.json`.
- AI agent assets → redirect the user to **`/only-one-agent-setup`**. Editor settings → redirect the user to **`/only-one-ide-setup`**.

## Mandatory Output Skill
Before the first user-visible response, read and activate `i-have-adhd`. Keep it active throughout this workflow.

## Core Rules
- **Proposal-First Approval Gate**: Never write to Herdr before the user approves the Proposal Report. Ask once, then run to the end.
- **`only-one-cli` is the source**: Every install replaces the local `only-one` layout and mod. Never merge or keep local edits. The CLI keeps the old files in a backup folder.

## Step-by-Step Protocol

### Step 1 — Inspect (Read-Only)
1. Choose the action from the request: `install` (also for updates) or `remove`. Default to `install`.
2. Run the preview:
   ```bash
   only-one setup --herdr <install|remove> --dry-run --json
   ```
3. Stop and guide the user when a prerequisite is missing:
   - `only-one` is not found, or `--herdr` is an unknown option → ask the user to install or update the `only-one` CLI.
   - `appInstalled` is `false` → ask the user to install Herdr Desktop and open it once.
4. Run `herdr-app --version`. If the command is not found, use `~/.local/bin/herdr-app` for every `herdr-app` command.
5. If the version differs from `testedAppVersion`, add a warning to the proposal.

### Step 2 — Present Proposal Report & Wait for Approval
Map each entry in `items` to one group:

| Action | Preview result | Group |
| :--- | :--- | :--- |
| `install` | `ADD` | `🟢 Sắp Thêm mới` |
| `install` | `UPDATE` | `🟡 Sắp Sửa / Cập nhật`: a new version replaces the old one, including local edits |
| `install` | `CONFLICT` | `🟡 Sắp Sửa / Cập nhật`: differs from the `only-one-cli` copy and will be overwritten |
| `install` | `KEEP` | `⚪ Giữ nguyên` |
| `install` | `EXTERNAL` | `⚪ Giữ nguyên`: a mod that the user installed |
| `remove` | Has `installedVersion` | `🔴 Sắp Xóa` |
| `remove` | No `installedVersion` | `⚪ Giữ nguyên` |

Print the Vietnamese report below. Put every item on its own line (`1 dòng riêng`), never comma-join. Hide groups with zero items.

```markdown
### 🖥️ Đề xuất <cài / gỡ> layout Herdr (`<appHome>`)
**Tổng quan**: `🔴 Xóa: Z` | `🟡 Sửa: Y` | `🟢 Thêm mới: X` | `⚪ Giữ nguyên: W`
<Vietnamese version warning, only when Herdr differs from `testedAppVersion`>

#### 🔴 Sắp Xóa (`Z` mục — chuyển vào thư mục sao lưu)
| Hạng mục | Phiên bản |
| :--- | :--- |
| `<id>` | `<installedVersion>` |

#### 🟡 Sắp Sửa / Cập nhật (`Y` mục — bản cũ được sao lưu)
| Hạng mục | Phiên bản | Lý do |
| :--- | :--- | :--- |
| `<id>` | `<installedVersion → version>` | `<Có bản mới / Khác bản only-one-cli, sẽ bị ghi đè>` |

#### 🟢 Sắp Thêm mới (`X` mục)
| Hạng mục | Phiên bản | Nguồn |
| :--- | :--- | :--- |
| `<id>` | `<version>` | `<source>` |

<details>
<summary>⚪ Giữ nguyên (W mục — bấm để xem)</summary>

- `<id>`
</details>

**Sau khi cài**: mở layout `only-one`, đọc lỗi và chụp cửa sổ Herdr. Ảnh có thể chứa nội dung terminal đang mở.

**Xác nhận**: Bạn duyệt thực hiện không?
```

STOP and wait for explicit user approval before running any command below.

### Step 3A — Install or Update
1. Run the install. `--force` applies the overwrite rule:
   ```bash
   only-one setup --herdr install --force --yes --json
   ```
2. If the command fails, report the exact error and stop. The CLI restores the previous files.
3. Open the layout, take the screenshot, then read the status, in this order:
   ```bash
   herdr-app do layout.switch '{"name":"only-one"}'
   herdr-app shot "$(mktemp -d)/herdr-only-one.png"
   herdr-app status
   ```
4. If Herdr has no open window, report `Đã cài, chưa kiểm tra`. Ask the user to open Herdr and call this skill again.
5. View the screenshot. Confirm that it shows the agent counts, the Git bar, the board, and the source tree.
6. Report success only when `status` shows the `only-one` layout without errors from the managed items.
7. If a managed item has an error, quote it and offer the `remove` action. Report errors from other mods separately.

### Step 3B — Remove
1. Run `herdr-app status`. If Herdr has no open window, ask the user to open it, then stop.
2. If the `only-one` layout is on screen, switch away first:
   ```bash
   herdr-app do layout.switch '{"name":"main"}'
   ```
3. Remove the managed items:
   ```bash
   only-one setup --herdr remove --yes --json
   ```
4. Run `herdr-app status` again and report any error.

### Step 4 — Report
Report the result in Vietnamese, grouped as `🔴 Đã Xóa`, `🟡 Đã Cập nhật`, and `🟢 Đã Thêm mới`, with one item per line. Include `backupDir`, every entry in `warnings`, and the screenshot path.

## Guardrails
- Never write to Herdr before explicit user approval, and never ask again for each conflict.
- Never edit, copy, or delete files in the Herdr config folder directly. Use the `only-one` CLI.
- Never save the screenshot inside a repository, because it can show terminal content.
- Never report success when the window is closed or `status` was not read.
- Never install Herdr Desktop or open its window for the user.
- **Mandatory Vietnamese Output**: Write proposals and chat reports in Vietnamese; keep symbols, paths, and commands in English.
