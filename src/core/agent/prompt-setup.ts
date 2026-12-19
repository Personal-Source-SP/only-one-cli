import { confirm as confirmPrompt } from '@inquirer/prompts';

import type { ProgramDeps } from '@/cli/deps.js';
import { readCliVersion } from '@/core/runtime/read-cli-version.js';
import { searchableMultiSelect } from '@/prompts/searchable-multi-select.js';

import { detectActiveAgentToolId } from './detect-active-agent.js';
import { getAvailableTools } from './detect-tools.js';
import { installAgentArtifacts, type InstallAgentArtifactsResult } from './install.js';
import { isPromptInteractive } from './interactive.js';
import { resolveToolsArg, ResolveToolsArgError } from './resolve-tools.js';
import { getInstallableAgentTools } from './tools.js';

export type AgentSkillSetupRequest = {
    projectDir: string;
    force?: boolean;
    toolsArg?: string;
    skillName?: string;
    commandId?: string;
    noInstallSkill?: boolean;
    skipOptInConfirm?: boolean;
    preSelectedTools?: string[];
};

export type AgentSkillSetupResult = {
    tools: string[];
    installRan: boolean;
    artifacts?: InstallAgentArtifactsResult;
};

export class AgentSkillSetupError extends Error {}

const buildToolChoices = (projectDir: string, configuredToolIds: Set<string>, preSelectedTools: string[]) => {
    const detected = new Set(getAvailableTools(projectDir).map((t) => t.value));
    const activeAgentId = detectActiveAgentToolId();
    const firstTimeSelection = configuredToolIds.size === 0;
    const shouldPreselectActive = firstTimeSelection && Boolean(activeAgentId);
    const shouldPreselectDetected = firstTimeSelection && !activeAgentId;
    return getInstallableAgentTools()
        .map((tool) => {
            const configured = configuredToolIds.has(tool.value);
            const detectedOnly = detected.has(tool.value) && !configured;
            const activeSession = tool.value === activeAgentId;
            return {
                configured,
                activeSession,
                name: tool.name,
                value: tool.value,
                detected: detectedOnly,
                preSelected:
                    preSelectedTools.includes(tool.value) ||
                    configured ||
                    (shouldPreselectActive && activeSession) ||
                    (shouldPreselectDetected && detectedOnly),
            };
        })
        .sort((a, b) => {
            if (a.configured && !b.configured) {
                return -1;
            }

            if (!a.configured && b.configured) {
                return 1;
            }

            if (a.activeSession && !b.activeSession) {
                return -1;
            }

            if (!a.activeSession && b.activeSession) {
                return 1;
            }

            if (a.detected && !b.detected) {
                return -1;
            }

            if (!a.detected && b.detected) {
                return 1;
            }

            return 0;
        });
};

export const promptAgentSkillSetup = async (deps: ProgramDeps, request: AgentSkillSetupRequest): Promise<AgentSkillSetupResult> => {
    if (request.noInstallSkill) {
        return { tools: [], installRan: false };
    }

    const resolved = resolveToolsArg(request.toolsArg);
    if (resolved.kind === 'none') {
        return { tools: [], installRan: false };
    }

    if (resolved.kind === 'list') {
        const artifacts = await installAgentArtifacts(request.projectDir, {
            tools: resolved.toolIds,
            cliVersion: readCliVersion(),
            skillName: request.skillName,
            commandId: request.commandId,
            force: Boolean(request.force),
        });
        return { artifacts, installRan: true, tools: resolved.toolIds };
    }

    if (!isPromptInteractive(deps)) {
        throw new AgentSkillSetupError('Non-interactive mode requires --tools (e.g. --tools cursor,claude or --tools none).');
    }

    const prompts = deps.prompts ?? { confirm: confirmPrompt };
    const configuredToolIds = new Set(request.preSelectedTools ?? []);

    if (!request.skipOptInConfirm) {
        const install = await prompts.confirm({
            default: true,
            message: 'Install structure agent skills for your IDE/agent?',
        });
        if (!install) {
            return { tools: [], installRan: false };
        }
    }

    const activeAgentId = detectActiveAgentToolId();
    if (activeAgentId && configuredToolIds.size === 0) {
        deps.stdout(`Active agent detected: ${getAgentToolDisplayName(activeAgentId)} (pre-selected).`);
    }

    const selectCheckbox: (config: any) => Promise<string[]> = deps.prompts?.checkbox ?? searchableMultiSelect;
    const selectedTools: string[] = await selectCheckbox({
        pageSize: 15,
        choices: buildToolChoices(request.projectDir, configuredToolIds, request.preSelectedTools ?? []),
        message: `Select agents/IDEs to install structure skills (${getInstallableAgentTools().length} available)`,
        validate: (selected: string[]) => selected.length > 0 || 'Select at least one tool',
    });

    const artifacts = await installAgentArtifacts(request.projectDir, {
        tools: selectedTools,
        cliVersion: readCliVersion(),
        skillName: request.skillName,
        commandId: request.commandId,
        force: Boolean(request.force),
    });
    return { artifacts, installRan: true, tools: selectedTools };
};

export const formatAgentSkillSetupError = (error: unknown): string => {
    if (error instanceof ResolveToolsArgError) {
        return error.message;
    }

    if (error instanceof AgentSkillSetupError) {
        return error.message;
    }

    if (error instanceof Error) {
        return error.message;
    }

    return String(error);
};

export const getAgentToolDisplayName = (toolId: string): string =>
    getInstallableAgentTools().find((t) => t.value === toolId)?.name ?? toolId;
