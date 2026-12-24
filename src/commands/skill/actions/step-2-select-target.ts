import type { ProgramDeps } from '@/cli/deps.js';
import type { AgentToolOption } from '@/core/agent/tools.js';
import { selectAllowedAgentTargets, selectSingleAllowedAgentTarget } from '@/core/target-selection/index.js';

import type { SkillCommandOptions } from '../types.js';

export const selectSkillTargetStep = async (
    deps: ProgramDeps,
    options: SkillCommandOptions,
): Promise<{ targetTool: AgentToolOption; targetTools: AgentToolOption[] }> => {
    const request = {
        automatic: false,
        prompts: deps.prompts,
        explicit: options.tool,
        message: 'Select target IDEs/Tools for skill installation:',
    };
    const targetTools = options.tool?.trim() ? await selectAllowedAgentTargets(request) : [await selectSingleAllowedAgentTarget(request)];
    return { targetTools, targetTool: targetTools[0] };
};
