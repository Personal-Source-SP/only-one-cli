---
id: herdr-workspace-layout
title: Herdr Workspace Layout, Only-One Board & Agent-First Setup Skill
domain: herdr
triggers:
  - "assets/agents/herdr/**"
  - "src/core/herdr/**"
  - "src/commands/setup/herdr.ts"
  - "assets/agents/skills/only-one-setup/references/herdr-setup.md"
archived_at: 2026-12-24T23:11:55+07:00
status: active
references:
  - only-one/archives/asset-versioning-and-sync-systems.md
  - only-one/archives/cli-tooling-and-developer-ecosystem.md
affected_modules:
  - assets/agents/herdr
  - src/core/herdr
  - src/commands/setup/herdr.ts
  - assets/agents/skills/only-one-setup
---

# Archive: Herdr Workspace Layout & Only-One Board

## 1. Core Value
- One Herdr Desktop window shows agents, the `only-one` board, project files, and Git.
- The `only-one` folder is the only source of state; the board derives task status from its documents.
- `/only-one-setup herdr` installs, updates, removes, opens, and checks the layout after one approval (`CORE-013`).

## 2. Active Invariants
- **Shipped items** ([manifest.json](../../assets/agents/herdr/manifest.json)): mod `only-one-workspace`, layout `only-one.json`, and third-party mod `better-changes` pinned by commit hash. Tested with Herdr `0.1.18`.
- **Inspect, then apply** ([sync.ts](../../src/core/herdr/sync.ts)): `inspectHerdrSync` is read-only and returns `ADD`, `UPDATE`, `KEEP`, `CONFLICT`, or `EXTERNAL`.
- **Conflicts**: The CLI refuses a locally changed item without `--force`. The skill always passes `--force` and lists overwritten items in its proposal.
- **Backup & rollback**: Old files move to `<appHome>/only-one-backups/<timestamp>/`. A failed `herdr-app check` restores them. Git sources download before any write.
- **User files stay**: `EXTERNAL` mods and other layouts stay unchanged; removal touches only items in the global lockfile.
- **File safety**: The editor stops a save when the file changed on disk. Delete asks first and uses the Trash; paths outside the project are rejected.
- **Git safety**: Pull is fast-forward only. Push to `main` or `master` asks first; force push does not exist.
- **Out of scope**: agent roles and automatic task assignment, Herdr terminal edition, remote SSH.

## 3. Flow
```mermaid
flowchart LR
    Skill["/only-one-setup herdr"] --> Preview["setup --herdr --dry-run --json"]
    Preview --> Approve{"User approves?"}
    Approve -->|"no"| Halt["Nothing changes"]
    Approve -->|"yes"| Write["Backup, write, herdr-app check"]
    Write -->|"check fails"| Restore["Restore previous files"]
    Write -->|"ok"| Open["Switch layout, screenshot, status"]
```

## 4. Verification
- Automated: `test/core/herdr/model.test.ts`, `test/core/herdr/sync.test.ts`, `test/commands/setup/herdr.test.ts`, `test/skills/lint-skill-contracts.test.ts`.
- **Not verified on a real Herdr window** (no evidence recorded in the source tasks):
  - Install through the skill, layout opens without errors, screenshot shows agents, Git bar, board, and source tree.
  - Board updates within 2 seconds; hidden panels stay hidden after a restart.
  - Save conflict warning, delete to Trash, CRLF files stay CRLF.
  - Fast-forward pull, push confirmation on `main`, message on a diverged branch.
  - Overwrite of an edited layout keeps a backup; removal returns to layout `main`.
