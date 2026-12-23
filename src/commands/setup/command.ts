import { Command } from 'commander';

import type { ProgramDeps } from '@/cli/deps.js';
import { createComboCommand } from '@/commands/combo/command.js';
import { createInitCommand } from '@/commands/init/command.js';
import { createMcpCommand } from '@/commands/mcp/command.js';
import { createPackageCommand } from '@/commands/package/command.js';
import { createRuleCommand } from '@/commands/rule/command.js';
import { createSkillCommand } from '@/commands/skill/command.js';
import { createUpdateCommand } from '@/commands/update/command.js';
import { COLORS } from '@/constants/index.js';
import { applyLinterSync, inspectLinterSync, type LinterGroup, type LinterSeverity } from '@/core/linter/sync.js';

import { runHerdrSetup } from './herdr.js';

export interface SetupCommandOptions {
    mcp?: string;
    rule?: string;
    tool?: string;
    yes?: boolean;
    combo?: string;
    skill?: string;
    json?: boolean;
    prune?: boolean;
    force?: boolean;
    package?: string;
    configs?: string;
    update?: boolean;
    global?: boolean;
    ignore?: boolean;
    dryRun?: boolean;
    herdr?: string | boolean;
    linter?: string | boolean;
    severity?: LinterSeverity;
}

function splitCsv(value?: string): string[] {
    return (value ?? '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
}

function resolveMode(options: SetupCommandOptions): { mode: string; targets: string[] } {
    if (options.update) return { targets: [], mode: 'update' };

    if (options.combo) return { mode: 'combo', targets: splitCsv(options.combo) };

    if (options.skill) return { mode: 'skill', targets: splitCsv(options.skill) };

    if (options.rule) return { mode: 'rule', targets: splitCsv(options.rule) };

    if (options.mcp) return { mode: 'mcp', targets: splitCsv(options.mcp) };

    if (options.package) return { mode: 'package', targets: splitCsv(options.package) };

    if (options.configs) return { mode: 'configs', targets: splitCsv(options.configs) };

    if (options.linter) {
        const targets = typeof options.linter === 'string' ? splitCsv(options.linter) : [];
        return { targets, mode: 'linter' };
    }

    return { targets: [], mode: 'init' };
}

export function createSetupCommand(deps: ProgramDeps): Command {
    return new Command('setup')
        .description('🚀 Unified Agent-First setup, sync, and update for combos, skills, rules, MCPs, hooks, and packages')
        .argument('[path]', 'Target project directory path (default: current directory)')
        .option('--combo <names>', 'Comma-separated combo IDs (e.g. only-one-setup,backend-flow,frontend-flow)')
        .option('--skill <names>', 'Comma-separated skill names to sync')
        .option('--rule <names>', 'Comma-separated rule IDs to install')
        .option('--mcp <names>', 'Comma-separated MCP server IDs to configure')
        .option('--package <names>', 'Comma-separated dependency package IDs to install')
        .option('--configs <names>', 'Comma-separated configuration template names to copy')
        .option(
            '--linter [stacks]',
            'Sync standalone ESLint v9 rules by stack group (auto or architecture,typescript,clean-code,imports,reactjs,nextjs,nestjs,tests,jest,design-system,i18n)',
        )
        .option('--herdr [action]', 'Install or remove the only-one workspace layout for Herdr Desktop (install or remove)')
        .option('--severity <level>', 'Override ESLint rule severity (warn or error)')
        .option('--update', 'Refresh already-installed skills, rules, hooks, and combos', false)
        .option('--prune', 'Remove orphaned assets when used with --update', false)
        .option('--tool <ids>', 'Comma-separated target IDE/agent IDs (antigravity, claude, cursor, codex)')
        .option('-g, --global', 'Apply globally to user IDE config directories (~/.only-one)', false)
        .option('-f, --force', 'Overwrite existing assets without prompt', false)
        .option('--no-ignore', 'Skip updating .gitignore')
        .option('--dry-run', 'Preview exact setup proposal without modifying any files', false)
        .option('-y, --yes', 'Confirm non-interactive execution for Agent automation', false)
        .option('--json', 'Output machine-readable JSON proposal/result', false)
        .helpOption('-h, --help', 'display help for command')
        .addHelpText(
            'after',
            `\n${COLORS.cli.header('Examples:')}\n` +
                `  ${COLORS.cli.command('$ only-one setup --combo only-one-setup --global --dry-run --json')}\n` +
                `  ${COLORS.cli.command('$ only-one setup --combo backend-flow --tool claude,antigravity --yes')}\n` +
                `  ${COLORS.cli.command('$ only-one setup --update --prune --global')}\n\n` +
                `${COLORS.cli.header('Notes:')}\n` +
                `  - ${COLORS.dim('Use --dry-run --json to preview exact changes before applying with --yes --json.')}\n` +
                `  - ${COLORS.dim('For chat-driven management with approval gates, invoke /only-one-agent-setup.')}`,
        )
        .action(async (pathArg: string | undefined, options: SetupCommandOptions) => {
            if (options.herdr) {
                await runHerdrSetup(deps, options);

                return;
            }

            const { mode, targets } = resolveMode(options);
            const tools = splitCsv(options.tool);
            const scope = options.global ? 'global' : 'project';
            const targetPath = pathArg ?? deps.cwd ?? process.cwd();

            if (mode === 'linter') {
                const linterOpts = {
                    severity: options.severity,
                    prune: Boolean(options.prune),
                    stacks: targets.length > 0 ? (targets as LinterGroup[]) : undefined,
                };

                if (options.dryRun) {
                    const linterProposal = await inspectLinterSync(targetPath, linterOpts);

                    if (options.json) {
                        deps.stdout(JSON.stringify({ dryRun: true, mode: 'linter', ...linterProposal }, null, 2));
                    } else {
                        deps.stdout(
                            `[DRY-RUN] mode=linter stacks=${linterProposal.selectedStacks.join(',')} items=${linterProposal.items.length}`,
                        );
                    }

                    return;
                }

                const result = await applyLinterSync(targetPath, linterOpts);

                if (options.json) {
                    deps.stdout(JSON.stringify({ ok: true, mode: 'linter', ...result }, null, 2));
                } else {
                    deps.stdout(`Synced ${result.copiedFiles.length} ESLint v9 rules to ${result.configPath}`);
                }

                return;
            }

            const proposal = {
                mode,
                tools,
                scope,
                targets,
                force: Boolean(options.force),
                prune: Boolean(options.prune),
                dryRun: Boolean(options.dryRun),
                path: pathArg ?? deps.cwd ?? process.cwd(),
            };

            if (options.dryRun) {
                if (options.json) {
                    deps.stdout(JSON.stringify(proposal, null, 2));
                } else {
                    deps.stdout(
                        `[DRY-RUN] mode=${mode} scope=${scope} targets=${targets.join(',') || '(default)'} tools=${tools.join(',') || '(auto)'}`,
                    );
                }

                return;
            }

            const effectiveDeps: ProgramDeps = options.yes || options.json ? { ...deps, prompts: undefined } : deps;
            const commonFlags: string[] = [];

            if (options.tool) commonFlags.push('--tool', options.tool);

            if (options.global) commonFlags.push('--global');

            if (options.ignore === false) commonFlags.push('--no-ignore');

            if (mode === 'update') {
                const args = ['node', 'update'];

                if (pathArg) args.push(pathArg);

                if (options.global) args.push('--global');

                if (options.force) args.push('--force');

                if (options.prune) args.push('--prune');

                await createUpdateCommand(effectiveDeps).parseAsync(args);
            } else if (mode === 'combo') {
                const args = ['node', 'combo', pathArg ?? deps.cwd ?? process.cwd(), targets.join(','), ...commonFlags];

                if (options.force) args.push('--force');

                await createComboCommand(effectiveDeps).parseAsync(args);
            } else if (mode === 'skill') {
                const args = ['node', 'skill', pathArg ?? deps.cwd ?? process.cwd(), targets.join(','), ...commonFlags];

                if (options.force) args.push('--force');

                await createSkillCommand(effectiveDeps).parseAsync(args);
            } else if (mode === 'rule') {
                const args = ['node', 'rule', pathArg ?? deps.cwd ?? process.cwd(), targets.join(','), ...commonFlags];
                await createRuleCommand(effectiveDeps).parseAsync(args);
            } else if (mode === 'mcp') {
                const args = ['node', 'mcp', targets.join(',')];

                if (options.tool) args.push('--ide', options.tool);

                await createMcpCommand(effectiveDeps).parseAsync(args);
            } else if (mode === 'package') {
                const args = ['node', 'package', pathArg ?? deps.cwd ?? process.cwd(), targets.join(',')];

                if (options.tool) args.push('--target', options.tool);

                await createPackageCommand(effectiveDeps).parseAsync(args);
            } else if (mode === 'configs') {
                const args = ['node', 'init', 'configs', pathArg ?? deps.cwd ?? process.cwd(), targets.join(',')];
                await createInitCommand(effectiveDeps).parseAsync(args);
            } else {
                const args = ['node', 'init'];

                if (pathArg) args.push(pathArg);

                if (options.tool) args.push('--tool', options.tool);

                await createInitCommand(effectiveDeps).parseAsync(args);
            }

            if (options.json) {
                deps.stdout(JSON.stringify({ ok: true, executed: proposal }, null, 2));
            }
        });
}
