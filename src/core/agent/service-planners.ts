import { homedir } from 'node:os';

import type { ItemOrigin, PlannedItem } from '@/core/init/plan-types.js';
import { checkExistingMcps } from '@/core/mcp/index.js';
import { checkExistingSkills } from '@/core/skill/index.js';
import { getAllowedAgentTargets } from '@/core/target-selection/catalog.js';

export interface PlanMcpOptions {
    targetIdeIds: string[];
    selectedMcpNames: string[];
    reason?: string;
    homeDir?: string;
    origin?: ItemOrigin;
    platform?: NodeJS.Platform;
}

export async function planMcps(options: PlanMcpOptions): Promise<PlannedItem[]> {
    const { targetIdeIds, selectedMcpNames, origin = 'selected', reason, homeDir = homedir(), platform = process.platform } = options;
    const items: PlannedItem[] = [];

    const existingMcps = await checkExistingMcps(homeDir, platform, targetIdeIds, selectedMcpNames);

    for (const ideId of targetIdeIds) {
        for (const mcpId of selectedMcpNames) {
            const existing = existingMcps.find((m) => m.ideId === ideId && m.mcpId === mcpId);
            const isExisting = existing ? existing.exists : false;
            items.push({
                origin,
                reason,
                name: mcpId,
                target: ideId,
                category: 'mcp',
                meta: { ideId, mcpId },
                key: `mcp:${ideId}:${mcpId}`,
                state: isExisting ? 'existing' : 'new',
            });
        }
    }

    return items;
}

export interface PlanSkillOptions {
    projectDir: string;
    selectedTools: string[];
    selectedSkillNames: string[];
    reason?: string;
    origin?: ItemOrigin;
}

export async function planSkills(
    options: PlanSkillOptions,
): Promise<{ mcpItems: PlannedItem[]; skillItems: PlannedItem[]; workflowItems: PlannedItem[] }> {
    const { projectDir, selectedTools, selectedSkillNames, origin = 'selected', reason } = options;

    const skillItems: PlannedItem[] = [];
    const workflowItems: PlannedItem[] = [];
    const mcpItems: PlannedItem[] = [];

    const allowedTargets = getAllowedAgentTargets();
    const activeTools = allowedTargets
        .map((t) => t.agent)
        .filter((agent): agent is NonNullable<typeof agent> => agent !== undefined && selectedTools.includes(agent.value));

    const existingSkills = await checkExistingSkills(projectDir, activeTools, selectedSkillNames);

    for (const tool of activeTools) {
        for (const skillName of selectedSkillNames) {
            const existing = existingSkills.find((s) => s.toolId === tool.value && s.skillName === skillName);
            const isExisting = existing ? existing.exists : false;
            skillItems.push({
                origin,
                reason,
                name: skillName,
                category: 'skill',
                target: tool.value,
                state: isExisting ? 'existing' : 'new',
                key: `skill:${tool.value}:${skillName}`,
                meta: { skillName, toolId: tool.value },
            });
        }
    }

    return { mcpItems, skillItems, workflowItems };
}
