import { Command } from 'commander';

import type { ProgramDeps } from '@/cli/deps.js';

import {
    confirmMcpOverwriteStep,
    executeAndReportMcpStep,
    loadMcpManifestsStep,
    selectMcpsStep,
    selectMcpTargetsStep,
} from './actions/index.js';
import type { McpCommandOptions } from './types.js';

export function createMcpCommand(deps: ProgramDeps): Command {
    const cmd = new Command('mcp')
        .description('🔌 Configure and synchronize Model Context Protocol (MCP) servers globally')
        .helpOption('-h, --help', 'display help for command')
        .argument('[names]', 'Comma-separated list of MCP server IDs to configure')
        .option('--ide <ides>', 'Target IDE ID (antigravity, claude, cursor, codex)')
        .action(async (namesArg: string | undefined, options: McpCommandOptions) => {
            const manifests = await loadMcpManifestsStep(deps);
            const selectedIdes = await selectMcpTargetsStep(deps, options);
            const selectedIdeIds = selectedIdes.map((ide) => ide.id);

            const { selectedMcpIds, selectedManifests, allExisting } = await selectMcpsStep(deps, namesArg, manifests, selectedIdes);
            if (!selectedMcpIds?.length) {
                deps.stdout('No MCP servers selected. Exiting.');

                return;
            }

            const overwriteList = await confirmMcpOverwriteStep(deps, selectedMcpIds, allExisting);
            await executeAndReportMcpStep(deps, selectedIdeIds, selectedManifests, overwriteList);
        });
    return cmd;
}
