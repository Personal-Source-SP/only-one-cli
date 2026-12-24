import type { ProgramDeps } from '@/cli/deps.js';
import type { McpIdeAdapter } from '@/core/mcp/types.js';
import { selectAllowedMcpTargets, selectSingleAllowedMcpTarget } from '@/core/target-selection/index.js';

import type { McpCommandOptions } from '../types.js';

export const selectMcpTargetsStep = async (deps: ProgramDeps, options: McpCommandOptions): Promise<McpIdeAdapter[]> => {
    const request = {
        automatic: false,
        explicit: options.ide,
        prompts: deps.prompts,
        message: 'Select target IDEs for global MCP sync:',
    };
    return options.ide?.trim() ? selectAllowedMcpTargets(request) : [await selectSingleAllowedMcpTarget(request)];
};
