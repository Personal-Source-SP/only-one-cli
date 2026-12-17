# Only-One Knowledge Index

## Domain Rules Catalog
| Domain | Triggers | File | Key Constraints |
| :--- | :--- | :--- | :--- |
| **Core** | `*`, `only-one/**` | [rules/core.md](rules/core.md) | `YYYYMMDDHHmm-<slug>` tasks, SSOT `installed.json`, 3-domain assets, pure TS/Node CLI, Proposal-First admin skills, Inverse Pyramid & graph budgets |
| **Workflow** | `assets/agents/skills/**`, `only-one/tasks/*` | [rules/workflow.md](rules/workflow.md) | Lifecycle isolation, ASD-STE100, 4-section plans, Builder/Tester waves, `/only-one-do`, fail-closed review, atomic `close-out.ts` + hybrid tokens |
| **CLI** | `src/commands/*`, `src/core/*`, `scripts/*` | [rules/cli.md](rules/cli.md) | 5 public commands, `setup` facade, redacted `doctor --security --json`, 15 Node hooks (read-only Stop), batch `skills.sh`, scoped publish sanitizer |
| **Stack** | `src/types/*`, `src/**/*.ts` | [rules/stack.md](rules/stack.md) | Named domain types in `types/`, no inline anonymous types, explicit component props |

## Architecture Archives Catalog
| Slug | Domain | Key Invariants | File |
| :--- | :--- | :--- | :--- |
| `asset-versioning-and-sync-systems` | Assets | 3-domain assets, `installed.json`, 3 lean rules, 15 Node hooks, 6 IDE-mapped subagents, `only-one-setup` | [asset-versioning-and-sync-systems.md](archives/asset-versioning-and-sync-systems.md) |
| `cli-tooling-and-developer-ecosystem` | CLI | 5 commands, `setup --linter`, 38 ESLint rules + presets (`presets/rules/custom`, import-only config), `doctor --security` | [cli-tooling-and-developer-ecosystem.md](archives/cli-tooling-and-developer-ecosystem.md) |
| `workflow-and-sdlc-systems` | Workflow | `/only-one-do`, 5 admin/rule skills, atomic `close-out.ts` + tokens, hybrid review, instincts, archive lint | [workflow-and-sdlc-systems.md](archives/workflow-and-sdlc-systems.md) |
| `vs-environment-and-sync-systems` | VS | Atomic VS Code/Cursor/Antigravity settings & `--prune` extension sync, rollback, `/only-one-ide-setup` | [vs-environment-and-sync-systems.md](archives/vs-environment-and-sync-systems.md) |
| `mcp-registry-and-servers` | MCP | 5 built-in MCPs (`fetch`, `github`, `playwright-browser`, `postgres`, `tavily`), isolated `--user-data-dir` | [mcp-registry-and-servers.md](archives/mcp-registry-and-servers.md) |
| `refactor-dev-skills-standards` | Skills | `skills.sh` parity (`c4-diagrams`, `gherkin-authoring`, 6 ECC skills), repo batch install, Next/Nest ESLint | [refactor-dev-skills-standards.md](archives/refactor-dev-skills-standards.md) |
