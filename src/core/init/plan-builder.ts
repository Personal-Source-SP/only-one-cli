import { planMcps, planSkills } from '../agent/service-planners.js';
import { planConfigs } from '../config/planner.js';
import { planPackages } from '../package/planner.js';
import type { InitSelectionInputs } from './interactive-orchestrator.js';
import type { InitPlan, PlannedItem } from './plan-types.js';
import { deduplicatePlannedItems } from './plan-utils.js';

export interface BuildInitPlanOptions {
    projectDir: string;
    selections: InitSelectionInputs;
}

export async function buildInitPlan(options: BuildInitPlanOptions): Promise<InitPlan> {
    const { projectDir, selections } = options;
    const allItems: PlannedItem[] = [];

    if (selections.packages.length > 0) {
        const pkgItems = await planPackages({
            projectDir,
            origin: 'selected',
            selectedPackageIds: selections.packages,
        });
        allItems.push(...pkgItems);
    }

    if (selections.configs.length > 0) {
        const configItems = await planConfigs({
            projectDir,
            origin: 'selected',
            selectedConfigNames: selections.configs,
        });
        allItems.push(...configItems);
    }

    if (selections.mcps.length > 0) {
        const mcpItems = await planMcps({
            origin: 'selected',
            selectedMcpNames: selections.mcps,
            targetIdeIds: selections.selectedTools,
        });
        allItems.push(...mcpItems);
    }

    if (selections.skills.length > 0) {
        const { skillItems, workflowItems, mcpItems } = await planSkills({
            projectDir,
            origin: 'selected',
            selectedSkillNames: selections.skills,
            selectedTools: selections.selectedTools,
        });
        allItems.push(...skillItems, ...workflowItems, ...mcpItems);
    }

    for (const [toolId, ruleIds] of Object.entries(selections.rulesPerAgent)) {
        for (const ruleId of ruleIds) {
            allItems.push({
                name: ruleId,
                state: 'new',
                target: toolId,
                category: 'rule',
                origin: 'selected',
                meta: { toolId, ruleId },
                key: `rule:${toolId}:${ruleId}`,
            });
        }
    }

    const items = deduplicatePlannedItems(allItems);
    return {
        items,
        projectDir,
        selectedTools: selections.selectedTools,
    };
}
