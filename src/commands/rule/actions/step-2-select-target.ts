import type { ProgramDeps } from '@/cli/deps.js';
import type { AllowedTarget } from '@/core/target-selection/catalog.js';
import { selectAllowedRuleTargets, selectSingleAllowedRuleTarget } from '@/core/target-selection/index.js';

import type { RuleCommandOptions } from '../types.js';

export const selectRuleTargetStep = async (
    deps: ProgramDeps,
    options: RuleCommandOptions,
    explicitRuleIds: string[],
): Promise<{ agentName: string; targetTools: AllowedTarget[]; selectedTarget: AllowedTarget }> => {
    if (!options.tool && explicitRuleIds.length > 0 && !deps.prompts?.checkbox) {
        throw new Error('Target selection is required in non-interactive mode. Specify target using --tool option.');
    }

    const request = {
        automatic: false,
        prompts: deps.prompts,
        explicit: options.tool,
        message: 'Select target IDEs/Tools for rule installation:',
    };
    const targetTools = options.tool?.trim() ? await selectAllowedRuleTargets(request) : [await selectSingleAllowedRuleTarget(request)];
    const selectedTarget = targetTools[0];
    const agentName = targetTools.map((target) => target.agent?.name ?? target.vs?.name ?? target.id).join(', ');
    return { agentName, targetTools, selectedTarget };
};
