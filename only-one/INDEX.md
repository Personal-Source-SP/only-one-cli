# Only-One Knowledge Index

## Domain Rules Catalog
| Domain | Triggers | File | Key Constraints |
| :--- | :--- | :--- | :--- |
| **Core** | `*`, `only-one/**` | [rules/core.md](rules/core.md) | `YYYYMMDDHHmm-<slug>`, SSOT `installed.json`, 3-domain assets, TS/Node CLI, Proposal-First, graph budgets |
| **Workflow** | `assets/agents/skills/**`, `only-one/tasks/*` | [rules/workflow.md](rules/workflow.md) | Lifecycle isolation, STE100, 4-section plans, `/only-one-do`, `close-out.ts` gates, no auto-commit |
| **CLI** | `src/commands/*`, `src/core/*`, `scripts/*` | [rules/cli.md](rules/cli.md) | 5 public commands, `setup`, redacted `doctor`, 17 Node hooks, batch `skills.sh`, publish sanitizer |
| **Stack** | `src/types/*`, `src/**/*.ts` | [rules/stack.md](rules/stack.md) | Named domain types in `types/`, no inline anonymous types, explicit component props |

## Architecture Archives Catalog
| Slug | Domain | Key Invariants | File |
| :--- | :--- | :--- | :--- |
| `asset-versioning-and-sync-systems` | Assets | 3-domain assets, `installed.json`, 3 lean rules, 17 hooks, 11 subagents, README parity | [asset-versioning-and-sync-systems.md](archives/asset-versioning-and-sync-systems.md) |
| `cli-tooling-and-developer-ecosystem` | CLI | 5 commands, `setup --linter`, ESLint presets (`presets/rules/custom`), `doctor --security` | [cli-tooling-and-developer-ecosystem.md](archives/cli-tooling-and-developer-ecosystem.md) |
| `workflow-and-sdlc-systems` | Workflow | `/only-one-do`, `close-out.ts` (scope/test/lint/format gates), hybrid review, instincts, archive lint | [workflow-and-sdlc-systems.md](archives/workflow-and-sdlc-systems.md) |
| `vs-environment-and-sync-systems` | VS | Atomic VS Code/Cursor/Antigravity settings & `--prune` extension sync, rollback | [vs-environment-and-sync-systems.md](archives/vs-environment-and-sync-systems.md) |
| `mcp-registry-and-servers` | MCP | 3 built-in MCPs (`github`, `playwright-browser` `--isolated`, `postgres` via `dbhub`) | [mcp-registry-and-servers.md](archives/mcp-registry-and-servers.md) |
| `refactor-dev-skills-standards` | Skills | `skills.sh` parity (`c4-diagrams`, `gherkin-authoring`, 6 ECC skills), Next/Nest ESLint | [refactor-dev-skills-standards.md](archives/refactor-dev-skills-standards.md) |
| `herdr-workspace-layout` | Herdr | `setup --herdr`, only-one board, backup and rollback | [herdr-workspace-layout.md](archives/herdr-workspace-layout.md) |
