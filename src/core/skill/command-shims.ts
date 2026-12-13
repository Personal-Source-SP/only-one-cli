import { mkdir, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';

import { SKILLS } from '@assets/agents/skills/index.js';

import { generateCommand, resolveCommandWritePath } from '@/core/command-generation/generator.js';
import { CommandAdapterRegistry } from '@/core/command-generation/registry.js';
import type { CommandContent } from '@/core/command-generation/types.js';

export interface SyncSkillShimsOptions {
    projectDir: string;
    toolIds: string[];
    skillNames: string[];
    isGlobal?: boolean;
}

const SDLC_SKILL_PREFIX = 'only-one-';

function buildThinShimContent(skillName: string, description: string): CommandContent {
    return {
        id: skillName,
        name: skillName,
        category: 'SDLC Workflow',
        description,
        tags: ['only-one', 'sdlc', 'skill-shim'],
        body: `Load and execute canonical skill \`${skillName}\` (\`SKILL.md\`) with the user's input.\n\nDo not override skill guardrails or skip required confirmation gates.\n`,
    };
}

export async function syncSkillCommandShims(options: SyncSkillShimsOptions): Promise<string[]> {
    const { projectDir, toolIds, skillNames, isGlobal = false } = options;

    if (isGlobal) return [];

    const sdlcSkills = skillNames.filter((name) => name.startsWith(SDLC_SKILL_PREFIX));

    if (sdlcSkills.length === 0) return [];

    const writtenPaths: string[] = [];

    for (const toolId of toolIds) {
        const adapter = CommandAdapterRegistry.get(toolId);

        if (!adapter) continue;

        for (const skillName of sdlcSkills) {
            const manifest = SKILLS.find((s) => s.name === skillName);
            const content = buildThinShimContent(skillName, manifest?.description || `Run ${skillName} workflow`);
            const generated = generateCommand(content, adapter);
            const cleanRelPath = generated.path.replace(/opsx[\\/]/g, '').replace(`opsx-${skillName}`, skillName);
            const absPath = resolveCommandWritePath(projectDir, cleanRelPath);
            await mkdir(dirname(absPath), { recursive: true });
            await writeFile(absPath, generated.content, 'utf-8');
            writtenPaths.push(absPath);
        }
    }

    return writtenPaths;
}
