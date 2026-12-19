import { execFile } from 'node:child_process';
import { existsSync } from 'node:fs';
import { cp, readdir, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { promisify } from 'node:util';

import { type AgentToolOption, resolveToolDestinationPaths } from '@/core/agent/tools.js';

import { syncGlobalSkillsManifest } from '../manifest-bridge.js';

const execFileAsync = promisify(execFile);

export const SKILLS_CLI_TARGETS: Record<string, string> = {
    codex: 'codex',
    cline: 'cline',
    cursor: 'cursor',
    gemini: 'gemini',
    opencode: 'opencode',
    windsurf: 'windsurf',
    claude: 'claude-code',
    antigravity: 'antigravity',
    'github-copilot': 'github-copilot',
};

export const getExternalSkillPath = (
    projectDir: string,
    tool: AgentToolOption,
    skillName: string,
    isGlobal = false,
): string | undefined => {
    if (isGlobal) {
        const globalPath = resolveToolDestinationPaths(tool, 'skills', projectDir, true);
        return join(globalPath, skillName, 'SKILL.md');
    }

    return tool.skillsDir ? join(projectDir, tool.skillsDir, 'skills', skillName, 'SKILL.md') : undefined;
};

export async function installSkillsBatchViaSkillsCli(params: {
    source: string;
    projectDir: string;
    skillNames: string[];
    selectedTools: AgentToolOption[];
    isGlobal?: boolean;
    cliVersion?: string;
}): Promise<void> {
    const { projectDir, source, skillNames, selectedTools, cliVersion = '^1.0.0', isGlobal = false } = params;
    const uniqueSkillNames = Array.from(new Set(skillNames));
    if (uniqueSkillNames.length === 0) return;

    const unsupported = selectedTools.filter((tool) => !SKILLS_CLI_TARGETS[tool.value]);
    if (unsupported.length > 0) {
        throw new Error(`skills CLI does not support target(s): ${unsupported.map((tool) => tool.value).join(', ')}`);
    }

    const agents = selectedTools.map((tool) => SKILLS_CLI_TARGETS[tool.value]);
    const cleanVersion = cliVersion && !cliVersion.startsWith('^') && cliVersion !== '1.0.0' ? cliVersion : undefined;
    const packageSpec = cleanVersion ? `skills@${cleanVersion}` : 'skills';

    const skillArgs = uniqueSkillNames.flatMap((name) => ['--skill', name]);
    const args = ['-y', packageSpec, 'add', source, ...skillArgs, '--agent', ...agents, '--yes', '--copy'];

    if (isGlobal) {
        args.push('-g');
    }

    await execFileAsync('npx', args, {
        cwd: projectDir,
        timeout: 120000,
        shell: process.platform === 'win32',
    });

    for (const skillName of uniqueSkillNames) {
        for (const tool of selectedTools) {
            const targetSkillDir = resolveToolDestinationPaths(tool, 'skills', projectDir, isGlobal);
            const targetSkillPath = join(targetSkillDir, skillName);
            const localSkillPath = join(projectDir, '.agents', 'skills', skillName);
            if (targetSkillPath !== localSkillPath && existsSync(localSkillPath)) {
                await cp(localSkillPath, targetSkillPath, { force: true, recursive: true });

                if (isGlobal) {
                    await rm(localSkillPath, { force: true, recursive: true });
                }
            }
        }

        const missing = selectedTools.filter((tool) => {
            const path = getExternalSkillPath(projectDir, tool, skillName, isGlobal);
            return !path || !existsSync(path);
        });
        if (missing.length > 0) {
            throw new Error(`External skill '${skillName}' missing after install for: ${missing.map((tool) => tool.value).join(', ')}`);
        }
    }

    if (isGlobal) {
        const globalAgentsDir = join(projectDir, '.agents');
        if (existsSync(globalAgentsDir)) {
            const skillsDir = join(globalAgentsDir, 'skills');
            const remainingSkills = existsSync(skillsDir) ? await readdir(skillsDir) : [];
            if (remainingSkills.length === 0) {
                await rm(globalAgentsDir, { force: true, recursive: true });
            }
        }

        await syncGlobalSkillsManifest(projectDir);
    }
}

export async function installSkillViaSkillsCli(params: {
    source: string;
    skillName: string;
    projectDir: string;
    selectedTools: AgentToolOption[];
    isGlobal?: boolean;
    cliVersion?: string;
}): Promise<void> {
    await installSkillsBatchViaSkillsCli({
        source: params.source,
        isGlobal: params.isGlobal,
        projectDir: params.projectDir,
        cliVersion: params.cliVersion,
        skillNames: [params.skillName],
        selectedTools: params.selectedTools,
    });
}
