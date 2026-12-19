import type { ProgramDeps } from '@/cli/deps.js';
import { loadConfig } from '@/core/config/index.js';
import { STRUCTURE_COMMAND_ID, STRUCTURE_SKILL_NAME } from '@/core/templates/structure.js';

import { isPromptInteractive } from './interactive.js';
import { AgentSkillSetupError, formatAgentSkillSetupError, getAgentToolDisplayName, promptAgentSkillSetup } from './prompt-setup.js';
import { resolveToolsArg, ResolveToolsArgError } from './resolve-tools.js';
import { getMissingStructureTools, hasStructureAgentSkills, hasStructureSkillForTool } from './skill-presence.js';
import { getToolsWithSkillsDir } from './tools.js';

export type EnsureStructureAgentSkillsRequest = {
    projectDir: string;
    force?: boolean;
    toolsArg?: string;
    skillName?: string;
    commandId?: string;
    noInstallSkill?: boolean;
};

export type EnsureStructureAgentSkillsResult =
    | { ok: true; setupRan: boolean; agentTools: string[] }
    | { ok: false; message: string; exitCode: number };

export const ensureStructureAgentSkills = async (
    deps: ProgramDeps,
    request: EnsureStructureAgentSkillsRequest,
): Promise<EnsureStructureAgentSkillsResult> => {
    const skillName = request.skillName ?? STRUCTURE_SKILL_NAME;
    const commandId = request.commandId ?? STRUCTURE_COMMAND_ID;

    if (request.noInstallSkill) {
        return { ok: true, agentTools: [], setupRan: false };
    }

    const checkHasSkills = (tools: string[]): boolean => hasStructureAgentSkills(request.projectDir, tools, skillName, commandId);

    const getMissingTools = (tools: string[]): string[] => getMissingStructureTools(request.projectDir, tools, skillName, commandId);

    if (request.toolsArg !== undefined) {
        try {
            const setup = await promptAgentSkillSetup(deps, {
                skillName,
                commandId,
                force: request.force,
                skipOptInConfirm: true,
                toolsArg: request.toolsArg,
                projectDir: request.projectDir,
            });
            return { ok: true, agentTools: setup.tools, setupRan: setup.installRan };
        } catch (error) {
            return { ok: false, exitCode: 1, message: formatAgentSkillSetupError(error) };
        }
    }

    const config = await loadConfig(request.projectDir);
    const configured = config.agent_tools ?? [];
    const checkTools = configured.length ? configured : getToolsWithSkillsDir();

    if (configured.length && checkHasSkills(configured)) {
        return { ok: true, setupRan: false, agentTools: configured };
    }

    const missing = getMissingTools(checkTools);
    if (!missing.length) {
        const activeTools = configured.length
            ? configured
            : checkTools.filter((toolId) => hasStructureSkillForTool(request.projectDir, toolId, skillName, commandId));
        return { ok: true, setupRan: false, agentTools: activeTools };
    }

    if (!isPromptInteractive(deps)) {
        const names = (missing.length ? missing : checkTools).map(getAgentToolDisplayName).join(', ');
        return {
            ok: false,
            exitCode: 1,
            message: `Structure agent skills missing for: ${names}. Run interactively or pass --tools to install.`,
        };
    }

    const missingNames = (missing.length ? missing : checkTools).map(getAgentToolDisplayName).join(', ');
    deps.stdout(`Structure skills not found for: ${missingNames}`);

    try {
        const setup = await promptAgentSkillSetup(deps, {
            skillName,
            commandId,
            force: request.force,
            projectDir: request.projectDir,
            preSelectedTools: missing.length ? missing : checkTools,
        });
        if (!setup.installRan || !setup.tools.length) {
            return {
                ok: false,
                exitCode: 1,
                message:
                    'Structure skills not installed. Re-run with --no-install-skill to scaffold only, or accept install when prompted.',
            };
        }

        const stillMissing = getMissingTools(setup.tools);
        if (stillMissing.length) {
            return {
                ok: false,
                exitCode: 1,
                message: `Install incomplete; still missing skills for: ${stillMissing.join(', ')}`,
            };
        }

        return { ok: true, setupRan: true, agentTools: setup.tools };
    } catch (error) {
        if (error instanceof AgentSkillSetupError || error instanceof ResolveToolsArgError) {
            return { ok: false, exitCode: 1, message: formatAgentSkillSetupError(error) };
        }

        throw error;
    }
};
