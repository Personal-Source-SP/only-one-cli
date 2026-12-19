import { loadConfig, persistConfigAgentTools } from '@/core/config/index.js';
import { readCliVersion } from '@/core/runtime/read-cli-version.js';
import { extractGeneratedByVersion } from '@/core/structure/status.js';

import { installAgentArtifacts, type InstallAgentArtifactsResult } from './install.js';
import { getAgentToolDisplayName } from './prompt-setup.js';
import { resolveStructureSkillPath } from './skill-presence.js';

export type UpdateAgentArtifactsRequest = {
    projectDir: string;
    force?: boolean;
};

export type UpdateAgentArtifactsResponse = {
    message: string;
    updated: boolean;
    cliVersion: string;
    agentTools: string[];
    structure: InstallAgentArtifactsResult;
};

export const updateAgentArtifacts = async (request: UpdateAgentArtifactsRequest): Promise<UpdateAgentArtifactsResponse> => {
    const cliVersion = readCliVersion();
    const config = await loadConfig(request.projectDir);
    const agentTools = config.agent_tools ?? [];
    if (!agentTools.length) {
        return {
            cliVersion,
            agentTools: [],
            updated: false,
            structure: { tools: [] },
            message: 'No agent_tools configured. Run only-one init or structure to install skills.',
        };
    }

    const force = Boolean(request.force);
    let needsUpdate = force;
    if (!needsUpdate) {
        for (const toolId of agentTools) {
            const skillPath = resolveStructureSkillPath(request.projectDir, toolId);
            const installedVersion = extractGeneratedByVersion(skillPath);
            if (!installedVersion || installedVersion !== cliVersion) {
                needsUpdate = true;
                break;
            }
        }
    }

    if (!needsUpdate) {
        const structure = await installAgentArtifacts(request.projectDir, { cliVersion, force: false, tools: agentTools });
        return {
            structure,
            agentTools,
            cliVersion,
            updated: false,
            message: 'Agent workflow artifacts are up to date.',
        };
    }

    const structure = await installAgentArtifacts(request.projectDir, { cliVersion, force: true, tools: agentTools });
    await persistConfigAgentTools(request.projectDir, agentTools);

    const anyUpdated = structure.tools.some((t) => t.skill.installed || t.command?.installed);
    return {
        structure,
        agentTools,
        cliVersion,
        updated: anyUpdated,
        message: 'Updated structure agent workflow artifacts.',
    };
};

export const formatUpdateHumanLines = (result: UpdateAgentArtifactsResponse): string[] => {
    const lines = [result.message, `  CLI version: ${result.cliVersion}`];

    if (!result.agentTools.length) {
        return lines;
    }

    if (result.updated) {
        for (const entry of result.structure.tools) {
            const label = getAgentToolDisplayName(entry.toolId);

            if (entry.skill.installed) {
                lines.push(`  ${label} skill: ${entry.skill.path}`);
            }

            if (entry.command?.installed) {
                lines.push(`  ${label} command: ${entry.command.path}`);
            }
        }
    }

    return lines;
};
