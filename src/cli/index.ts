import { Command, Help } from 'commander';
import pc from 'picocolors';

import {
    createComboCommand,
    createDoctorCommand,
    createExtensionsVsCommand,
    createGitCommand,
    createInitCommand,
    createMcpCommand,
    createPackageCommand,
    createRuleCommand,
    createSettingVsCommand,
    createSetupCommand,
    createSkillCommand,
    createTuiCommand,
    createUpdateCommand,
} from '@/commands/index.js';
import { COLORS, VERSION } from '@/constants/index.js';

import type { ProgramDeps } from './deps.js';

export function createProgram(deps: ProgramDeps) {
    const program = new Command('only-one');

    function configureCommandHelp(cmd: Command) {
        cmd.configureHelp({
            commandUsage: (c) => COLORS.cli.command(c.name() + (c.usage() ? ' ' + c.usage() : '')),
            subcommandTerm: (c) => COLORS.cli.command(c.name() + (c.usage() ? ' ' + c.usage() : '')),
            optionTerm: (opt) => COLORS.cli.option(opt.flags),
            argumentTerm: (arg) => COLORS.cli.option(arg.name()),
            commandDescription: (c) => COLORS.cli.description(c.description()),
            subcommandDescription: (c) => COLORS.cli.description(c.description()),
            optionDescription: (opt) => COLORS.cli.description(opt.description),
            argumentDescription: (arg) => COLORS.cli.description(arg.description),
            formatHelp: (c, helper) => {
                const rawHelp = Help.prototype.formatHelp.call(helper, c, helper);

                return rawHelp
                    .replace(/^Usage:/m, COLORS.cli.header('Usage:'))
                    .replace(/^Options:/m, COLORS.cli.header('Options:'))
                    .replace(/^Global Options:/m, COLORS.cli.header('Global Options:'))
                    .replace(/^Commands:/m, COLORS.cli.header('Commands:'))
                    .replace(/^Arguments:/m, COLORS.cli.header('Arguments:'))
                    .replace(/^Examples:/m, COLORS.cli.header('Examples:'))
                    .replace(/^Notes:/m, COLORS.cli.header('Notes:'));
            },
        });

        for (const sub of cmd.commands) {
            configureCommandHelp(sub);
        }
    }

    program
        .version(VERSION, '-v, --version', 'output the current version')
        .helpOption('-h, --help', 'display help for command')
        .description(
            '🚀 Only-one CLI - Developer environment setups, supported VS editor configuration syncing, and agent workspaces manager.',
        )
        .addHelpText(
            'after',
            `\n${COLORS.cli.header('Examples:')}\n` +
                `  ${COLORS.cli.command('$ only-one setup --combo only-one-setup')}     # Unified Agent-First setup for combos, skills, rules, MCPs, hooks\n` +
                `  ${COLORS.cli.command('$ only-one setup --update --global')}          # Refresh globally installed agent assets\n` +
                `  ${COLORS.cli.command('$ only-one doctor --security --json')}         # Audit agent health (skills/hooks/archives) and secrets\n` +
                `  ${COLORS.cli.command('$ only-one tui')}                               # Launch interactive Terminal UI dashboard\n` +
                `  ${COLORS.cli.command('$ only-one git --snippets nvm,git-alias')}      # Sync shell profiles (.bashrc/.zshrc) and aliases\n` +
                `  ${COLORS.cli.command('$ only-one setting-vs --editors cursor')}       # Sync and merge supported editor settings\n` +
                `  ${COLORS.cli.command('$ only-one extensions-vs')}                     # Sync and merge supported editor extensions\n\n` +
                `${COLORS.cli.header('Notes:')}\n` +
                `  - Run ${COLORS.cli.command('only-one <command> --help')} for detailed option descriptions on each command.`,
        );

    /* Visible Agent-First CLI Surface (6 commands) */
    program.addCommand(createSetupCommand(deps));
    program.addCommand(createDoctorCommand(deps));
    program.addCommand(createTuiCommand(deps));
    program.addCommand(createSettingVsCommand(deps));
    program.addCommand(createExtensionsVsCommand(deps));
    program.addCommand(createGitCommand(deps));

    /* Hidden backward-compatible aliases for legacy scripts/tests */
    program.addCommand(createInitCommand(deps), { hidden: true });
    program.addCommand(createComboCommand(deps), { hidden: true });
    program.addCommand(createSkillCommand(deps), { hidden: true });
    program.addCommand(createRuleCommand(deps), { hidden: true });
    program.addCommand(createMcpCommand(deps), { hidden: true });
    program.addCommand(createPackageCommand(deps), { hidden: true });
    program.addCommand(createUpdateCommand(deps), { hidden: true });

    configureCommandHelp(program);

    return program;
}

export type { ProgramDeps, PromptDeps } from './deps.js';
