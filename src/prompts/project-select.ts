import { select as selectPrompt } from '@inquirer/prompts';

import type { ProgramDeps } from '@/cli/deps.js';
import type { BackendProject, HybridApiClient, ProjectStructureInfo } from '@/core/client/index.js';

export const selectBackendProject = async (client: HybridApiClient, deps: ProgramDeps): Promise<BackendProject> => {
    const projects = await client.listProjects('ready');
    const readyProjects = projects.filter((p: BackendProject) => p.status === 'ready');
    if (!readyProjects?.length) {
        throw new Error('No projects found on backend');
    }

    const select = deps.prompts?.select ?? selectPrompt;

    const choices = readyProjects.map((p) => {
        const org = p.organization || 'default';
        const projectSlug = p.project || 'unknown';
        const displayName = p.name ? ` (${p.name})` : '';
        return {
            value: p.id,
            name: `${org}/${projectSlug}${displayName}`,
        };
    });

    const selectedId = await select({
        choices,
        message: 'Select a project:',
    });

    const selectedProject = readyProjects.find((p) => p.id === selectedId);
    if (!selectedProject) {
        throw new Error('Selected project not found');
    }

    return selectedProject;
};

export const selectStructuralProject = async (
    client: HybridApiClient,
    deps: ProgramDeps,
    preFetchedStructure?: ProjectStructureInfo[],
): Promise<BackendProject> => {
    const structureProjects = preFetchedStructure ?? (await client.listProjectsWithStructure());
    if (!structureProjects?.length) {
        throw new Error('No projects with structural blueprints found');
    }

    const select = deps.prompts?.select ?? selectPrompt;

    const choices = structureProjects.map((s) => {
        const org = s.organization || 'default';
        const projectSlug = s.project || 'unknown';
        const displayName = s.name ? ` (${s.name})` : '';
        const sizeStr = `${(s.structuralFileSize / 1024).toFixed(1)} KB`;
        return {
            value: s.projectId,
            name: `${org}/${projectSlug}${displayName} [${sizeStr}]`,
        };
    });

    const selectedId = await select({
        choices,
        message: 'Select a project with structural blueprint:',
    });

    const selected = structureProjects.find((s) => s.projectId === selectedId);
    if (!selected) {
        throw new Error('Selected project not found');
    }

    return {
        status: 'ready',
        name: selected.name,
        id: selected.projectId,
        project: selected.project,
        organization: selected.organization,
    };
};
