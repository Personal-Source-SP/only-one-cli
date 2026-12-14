import { existsSync } from 'node:fs';
import { cp, mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';

import { SKILLS } from '@assets/agents/skills/index.js';
import type { SkillManifest } from '@assets/types.js';

import type { ProgramDeps } from '@/cli/deps.js';
import type { AgentToolOption } from '@/core/agent/tools.js';
import { resolveToolDestinationPaths } from '@/core/agent/tools.js';
import { recordInstalledAssetsBatch } from '@/core/assets/lockfile.js';
import { updateGitignore } from '@/core/init/gitignore.js';
import { resolvePackageRoot } from '@/core/runtime/package-root.js';

import { fetchSkillContentFromGitHub } from './remote/github-fetcher.js';
import { saveSkillToLockfile } from './remote/lockfile.js';
import { installSkillsBatchViaSkillsCli, installSkillViaSkillsCli } from './remote/skills-sh-installer.js';
import { syncSkillCommandShims } from './command-shims.js';
import { syncGlobalSkillsManifest } from './manifest-bridge.js';
import { formatSkillsRootForIde, rewriteInstalledSkillMd } from './rewrite-paths.js';

const skillsDir = join(resolvePackageRoot(import.meta.url), 'assets/agents/skills');

export interface ExistingSkill {
    toolId: string;
    toolName: string;
    skillName: string;
    destPath: string;
    exists: boolean;
}

export interface SkillInstallResult {
    toolId: string;
    toolName: string;
    skillName: string;
    status: 'success' | 'overwritten' | 'skipped' | 'failed';
    error?: string;
}

interface SkillsShBatchItem {
    skillName: string;
    manifest: SkillManifest;
    exists: boolean;
}

export const checkExistingSkills = async (
    projectDir: string,
    selectedTools: AgentToolOption[],
    skillNames: string[],
    isGlobal = false,
): Promise<ExistingSkill[]> => {
    const results: ExistingSkill[] = [];

    for (const tool of selectedTools) {
        if (!tool.skillsDir) continue;

        for (const skillName of skillNames) {
            const toolSkillsDir = resolveToolDestinationPaths(tool, 'skills', projectDir, isGlobal);
            const destPath = join(toolSkillsDir, skillName);
            const exists = existsSync(join(destPath, 'SKILL.md'));
            results.push({
                toolId: tool.value,
                toolName: tool.name,
                skillName,
                destPath,
                exists,
            });
        }
    }

    return results;
};

export const installSkills = async (request: {
    deps: ProgramDeps;
    projectDir: string;
    selectedTools: AgentToolOption[];
    skillNames: string[];
    overwriteList?: string[]; // array of "toolId:skillName"
    noIgnore?: boolean;
    isGlobal?: boolean;
}): Promise<SkillInstallResult[]> => {
    const { deps, projectDir, selectedTools, skillNames, overwriteList = [], noIgnore = false, isGlobal = false } = request;
    const results: SkillInstallResult[] = [];

    const existingChecks = await checkExistingSkills(projectDir, selectedTools, skillNames, isGlobal);

    for (const tool of selectedTools) {
        if (!tool.skillsDir) continue;

        const toolSkillsDir = resolveToolDestinationPaths(tool, 'skills', projectDir, isGlobal);
        const skillsShBatches = new Map<string, SkillsShBatchItem[]>();

        for (const skillName of skillNames) {
            const check = existingChecks.find((c) => c.toolId === tool.value && c.skillName === skillName);
            const exists = check ? check.exists : false;

            if (exists) {
                const identifier = `${tool.value}:${skillName}`;

                if (!overwriteList.includes(identifier)) {
                    results.push({
                        toolId: tool.value,
                        toolName: tool.name,
                        skillName,
                        status: 'skipped',
                    });
                    continue;
                }
            }

            const manifest = SKILLS.find((s) => s.name === skillName || s.aliases?.includes(skillName));

            if (manifest?.sourceType === 'skills.sh' && manifest.source) {
                const batch = skillsShBatches.get(manifest.source) ?? [];
                batch.push({ skillName, manifest, exists });
                skillsShBatches.set(manifest.source, batch);
                continue;
            }

            const destPath = join(toolSkillsDir, skillName);
            const srcPath = join(skillsDir, skillName);

            try {
                await mkdir(toolSkillsDir, { recursive: true });
                await mkdir(destPath, { recursive: true });

                if (manifest?.sourceType === 'github' && manifest.source && manifest.skillPath) {
                    // Fetch remote skill from GitHub (legacy fallback)
                    const { content, hash } = await fetchSkillContentFromGitHub(manifest.source, manifest.skillPath);
                    await writeFile(join(destPath, 'SKILL.md'), content, 'utf-8');
                    await saveSkillToLockfile(
                        projectDir,
                        skillName,
                        {
                            name: skillName,
                            description: manifest.description,
                            source: manifest.source,
                            sourceType: 'github',
                            skillPath: manifest.skillPath,
                            computedHash: hash,
                        },
                        isGlobal,
                    );
                } else if (existsSync(srcPath)) {
                    // Copy local built-in skill
                    await cp(srcPath, destPath, { recursive: true, force: true });
                    await rewriteInstalledSkillMd(destPath, formatSkillsRootForIde(toolSkillsDir, projectDir, isGlobal));
                } else {
                    throw new Error(`Skill source not found for '${skillName}'`);
                }

                results.push({
                    toolId: tool.value,
                    toolName: tool.name,
                    skillName,
                    status: exists ? 'overwritten' : 'success',
                });
            } catch (error: any) {
                results.push({
                    toolId: tool.value,
                    toolName: tool.name,
                    skillName,
                    status: 'failed',
                    error: error instanceof Error ? error.message : String(error),
                });
            }
        }

        for (const [source, batchItems] of skillsShBatches.entries()) {
            try {
                await mkdir(toolSkillsDir, { recursive: true });

                for (const item of batchItems) {
                    await mkdir(join(toolSkillsDir, item.skillName), { recursive: true });
                }

                await installSkillsBatchViaSkillsCli({
                    projectDir,
                    source,
                    skillNames: batchItems.map((item) => item.manifest.name),
                    selectedTools: [tool],
                    isGlobal,
                });

                for (const item of batchItems) {
                    await saveSkillToLockfile(
                        projectDir,
                        item.skillName,
                        {
                            name: item.skillName,
                            description: item.manifest.description,
                            source,
                            sourceType: 'skills.sh',
                            computedHash: 'skills.sh-managed',
                        },
                        isGlobal,
                    );
                    results.push({
                        toolId: tool.value,
                        toolName: tool.name,
                        skillName: item.skillName,
                        status: item.exists ? 'overwritten' : 'success',
                    });
                }
            } catch (batchError: any) {
                if (batchItems.length === 1) {
                    const [singleItem] = batchItems;
                    results.push({
                        toolId: tool.value,
                        toolName: tool.name,
                        skillName: singleItem.skillName,
                        status: 'failed',
                        error: batchError instanceof Error ? batchError.message : String(batchError),
                    });
                    continue;
                }

                for (const item of batchItems) {
                    try {
                        await installSkillViaSkillsCli({
                            projectDir,
                            source,
                            skillName: item.manifest.name,
                            selectedTools: [tool],
                            isGlobal,
                        });
                        await saveSkillToLockfile(
                            projectDir,
                            item.skillName,
                            {
                                name: item.skillName,
                                description: item.manifest.description,
                                source,
                                sourceType: 'skills.sh',
                                computedHash: 'skills.sh-managed',
                            },
                            isGlobal,
                        );
                        results.push({
                            toolId: tool.value,
                            toolName: tool.name,
                            skillName: item.skillName,
                            status: item.exists ? 'overwritten' : 'success',
                        });
                    } catch (itemError: any) {
                        results.push({
                            toolId: tool.value,
                            toolName: tool.name,
                            skillName: item.skillName,
                            status: 'failed',
                            error: itemError instanceof Error ? itemError.message : String(itemError),
                        });
                    }
                }
            }
        }
    }

    if (!noIgnore && !isGlobal && selectedTools.length > 0) {
        try {
            await updateGitignore(projectDir);
        } catch (error) {
            deps.stdout(`Warning: Failed to update .gitignore: ${error instanceof Error ? error.message : String(error)}`);
        }
    }

    const successfulSkills = results.filter((r) => r.status === 'success' || r.status === 'overwritten');

    if (successfulSkills.length > 0) {
        const uniqueSkillNames = Array.from(new Set(successfulSkills.map((s) => s.skillName)));
        const entries = uniqueSkillNames.map((sName) => {
            const manifest = SKILLS.find((m) => m.name === sName);

            return {
                type: 'skills' as const,
                id: sName,
                version: manifest?.version || '0.0.1',
            };
        });
        await recordInstalledAssetsBatch(projectDir, entries, isGlobal);
        await syncSkillCommandShims({
            projectDir,
            toolIds: selectedTools.map((t) => t.value),
            skillNames: uniqueSkillNames,
            isGlobal,
        });
    }

    if (isGlobal) {
        await syncGlobalSkillsManifest(projectDir);
    }

    return results;
};
