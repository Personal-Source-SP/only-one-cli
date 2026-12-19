import { Command } from 'commander';

import type { ProgramDeps } from '@/cli/deps.js';
import { COLORS } from '@/constants/index.js';
import type { DoctorCommandOptions } from '@/core/doctor/types.js';
import { getAllowedVsSettingsTargets, selectSingleAllowedVsSettingsTarget } from '@/core/target-selection/index.js';

import { reportDoctorResultsStep, runDoctorChecksStep } from './actions/index.js';

export function createDoctorCommand(deps: ProgramDeps): Command {
    return new Command('doctor')
        .description('🩺 Audit environment, agent health (skills/hooks/subagents/archives), and security')
        .option('-e, --editor <editors>', 'Target IDE editor(s) comma-separated (default: antigravity,claude; or vscode, cursor, all)')
        .option('--security', 'Include plaintext secret & hook integrity security audit (enabled by default)', true)
        .option('--json', 'Output structured JSON report without interactive prompts', false)
        .helpOption('-h, --help', 'display help for command')
        .addHelpText(
            'after',
            `\n${COLORS.cli.header('Examples:')}\n` +
                `  ${COLORS.cli.command('$ only-one doctor')}\n` +
                `  ${COLORS.cli.command('$ only-one doctor --security --json')}\n` +
                `  ${COLORS.cli.command('$ only-one doctor --editor all --json')}\n\n` +
                `${COLORS.cli.header('Notes:')}\n` +
                `  - ${COLORS.dim('Checks environment, IDE settings, MCP, skills drift, 15 hooks, subagents, archive lint, and plaintext secrets.')}`,
        )
        .action(async (options: DoctorCommandOptions) => {
            let targetEditorId = options.editor;
            const nonInteractive = Boolean(options.json) || !process.stdout.isTTY;
            if (!targetEditorId && !nonInteractive && deps.prompts?.select) {
                const choices = [
                    { value: 'antigravity,claude', name: 'Antigravity + Claude (Default)' },
                    ...getAllowedVsSettingsTargets().map((t) => ({ value: t.id, name: t.vs?.name || t.id })),
                    { value: 'all', name: 'Check All Supported IDEs' },
                ];
                targetEditorId = await deps.prompts.select({
                    choices,
                    message: 'Select target IDE for doctor checks:',
                });
            }

            const checks = await runDoctorChecksStep({
                cwd: deps.cwd,
                security: options.security,
                targetEditorId: targetEditorId || 'antigravity,claude',
            });
            reportDoctorResultsStep(deps, checks, Boolean(options.json));
        });
}
