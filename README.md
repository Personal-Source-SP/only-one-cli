# only-one

Agent-First CLI for AI agent workspace management (skills, rules, hooks, sub-agents, MCPs), security/health auditing, and multi-IDE environment syncing.

## Requirements

- **Node.js 22+**
- Git

## Install

```bash
npm install -g only-one
```

## Quick Start

```bash
# 1. Bootstrap universal Agent-First setup (skills, 3 lean rules, 15 hooks, 6 sub-agents, MCPs)
only-one setup --combo only-one-setup --global

# 2. Preview changes before applying (Proposal-First dry-run)
only-one setup --combo backend-flow --tool claude,antigravity --dry-run --json

# 3. Audit environment, agent health (skills drift, hooks, archive lint), and secrets
only-one doctor --security --json
```

## Agent-First Skills (Chat-Driven Management)

After bootstrapping once with `only-one setup`, manage your workspace directly in chat with mandatory **Proposal-First Approval Gates** (preview → approve → execute):

- **`/only-one-setup`**: Ask what to set up, then run one flow. Name a target to skip the menu, for example `/only-one-setup eslint`.
  - `agents` (default): Install, sync, update, or prune skills, rules, hooks, MCPs, sub-agents, and combos.
  - `ide`: Sync VS Code / Cursor / Antigravity `settings.json`, extensions, and Git/shell profiles.
  - `eslint`: Sync ESLint v9 presets and rules that match the project stack.
  - `herdr`: Install, update, or remove the `only-one` layout in Herdr Desktop, then open and check it. Each install replaces local edits to that layout and keeps a backup.
- **`/only-one-doctor`**: Run read-only health & security audits (redacted secret scan, skills drift, 15 hooks, archive lint) and apply approved fixes.
- **SDLC Workflow Skills**: `/only-one-idea`, `/only-one-plan`, `/only-one-apply`, `/only-one-debug`, `/only-one-review`, `/only-one-flash`, `/only-one-clean`, `/only-one-pr-git`, `/only-one-publish`.
- **`/only-one-note`**: Save a skill bug, improvement, ESLint rule idea, or trending skill from any project to `~/.only-one/notes/`.
- **`/only-one-docs`**: Create an offline HTML document from 8 ready templates, or check and fix existing documents against the `system-design` and `projects` standards.
- **`/only-one-evolve`** *(this repository only, not installed by `setup`)*: Review those notes against the `only-one-cli` source and apply the upgrades you select.

## Public CLI Commands (5 Commands)

### `setup`
Unified entrypoint for combos, skills, rules, MCPs, packages, configs, and updates (`only-one/installed.json` SSOT lockfile).
```bash
only-one setup --combo only-one-setup --global
only-one setup --combo frontend-flow --tool cursor,antigravity --yes
only-one setup --update --prune --global
```

Predefined combos:
- **`only-one-setup`**: Universal SDLC toolkit (all `only-one-*` skills, 15 runtime hooks, 6 sub-agents, 3 core MCPs, 2 core `always_on` rules).
- **`frontend-flow`**: Next.js / React skill + `typescript-architecture` rule + `browser-tester` & `codebase-scout` sub-agents.
- **`backend-flow`**: NestJS skill + `typescript-architecture` rule + `api-tester`, `terminal-runner`, & `codebase-scout` sub-agents.

#### Herdr Desktop workspace

Install a Herdr Desktop layout with agent counts, an `only-one` board, a source tree with a small editor, and a Git panel.
```bash
only-one setup --herdr --dry-run      # Preview, no changes
only-one setup --herdr --yes          # Install or update
only-one setup --herdr remove --yes   # Move the installed files to a backup folder
herdr-app do layout.switch '{"name":"only-one"}'
```

- Your own layouts, mods, and `keys.json` stay unchanged. Replaced files go to `~/.config/herdr-app/only-one-backups/`.
- The Git panel is [Better Changes](https://github.com/munza/herdr-mods) (Apache-2.0), pinned to one commit.
- To toggle a panel by key, bind `layout.toggle:board` or `layout.toggle:panel` in Herdr's `keys.json`.
- Local repositories only. Moving a file to Trash works on macOS 15+ and on Linux with `gio`.

### `doctor`
Check Node/Git readiness, IDE settings, extensions, MCPs, skills drift & frontmatter, 15 canonical hooks, 6 sub-agents, archive graph lint (`INDEX.md <= 2.5 KB`, `archives/*.md <= 10 KB`), and plaintext secret leaks (always redacted).
```bash
only-one doctor
only-one doctor --security --json
```

### `setting-vs`
Sync and merge VS Code, Cursor, and Antigravity `settings.json`.
```bash
only-one setting-vs --editors antigravity,cursor
```

### `extensions-vs`
Install missing or prune extra extensions for VS Code, Cursor, and Antigravity.
```bash
only-one extensions-vs --editors cursor
```

### `git`
Sync Git Bash / `.bashrc` / `.zshrc` profiles and shell aliases.
```bash
only-one git --snippets nvm,git-alias
```

## Task & Knowledge Convention
- Active tasks live in `only-one/tasks/YYYYMMDDHHmm-<slug>/` for deterministic chronological archiving.
- Distilled knowledge lives in `only-one/INDEX.md`, `only-one/rules/<domain>.md`, and `only-one/archives/<slug>.md`.
