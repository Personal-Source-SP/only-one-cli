import type { ProgramDeps } from '@/cli/deps.js';
import type { AgentToolOption } from '@/core/agent/tools.js';
import { selectAllowedAgentTargets, selectSingleAllowedAgentTarget } from '@/core/target-selection/index.js';

import type { ComboCommandOptions } from '../types.js';

export const selectComboTargetStep = async (
    deps: ProgramDeps,
    options: ComboCommandOptions,
): Promise<{ targetTool: AgentToolOption; targetTools: AgentToolOption[] }> => {
    const request = {
        automatic: false,
        prompts: deps.prompts,
        explicit: options.tool,
        message: 'Select target IDEs/Tools for combo setup:',
    };
    const targetTools = options.tool?.trim() ? await selectAllowedAgentTargets(request) : [await selectSingleAllowedAgentTarget(request)];
    return { targetTools, targetTool: targetTools[0] };
};
