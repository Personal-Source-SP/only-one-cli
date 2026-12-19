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
    exists: boolean;
    toolName: string;
    destPath: string;
    skillName: string;
}

export interface SkillInstallResult {
    toolId: string;
    toolName: string;
    skillName: string;
    status: 'success' | 'overwritten' | 'skipped' | 'failed';
    error?: string;
}

interface SkillsShBatchItem {
    exists: boolean;
    skillName: string;
    manifest: SkillManifest;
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
                exists,
                destPath,
                skillName,
                toolId: tool.value,
                toolName: tool.name,
            });
        }
    }

    return results;
};

export const installSkills = async (request: {
    deps: ProgramDeps;
    projectDir: string;
    skillNames: string[];
    selectedTools: AgentToolOption[];
    noIgnore?: boolean;
    isGlobal?: boolean;
    overwriteList?: string[];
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
                        skillName,
                        status: 'skipped',
                        toolId: tool.value,
                        toolName: tool.name,
                    });
                    continue;
                }
            }

            const manifest = SKILLS.find((s) => s.name === skillName || s.aliases?.includes(skillName));
            if (manifest?.sourceType === 'skills.sh' && manifest.source) {
                const batch = skillsShBatches.get(manifest.source) ?? [];
                batch.push({ exists, manifest, skillName });
                skillsShBatches.set(manifest.source, batch);
                continue;
            }

            const destPath = join(toolSkillsDir, skillName);
            const srcPath = join(skillsDir, skillName);

            try {
                await mkdir(toolSkillsDir, { recursive: true });
                await mkdir(destPath, { recursive: true });

                if (manifest?.sourceType === 'github' && manifest.source && manifest.skillPath) {
                    const { content, hash } = await fetchSkillContentFromGitHub(manifest.source, manifest.skillPath);
                    await writeFile(join(destPath, 'SKILL.md'), content, 'utf-8');
                    await saveSkillToLockfile(
                        projectDir,
                        skillName,
                        {
                            name: skillName,
                            computedHash: hash,
                            sourceType: 'github',
                            source: manifest.source,
                            skillPath: manifest.skillPath,
                            description: manifest.description,
                        },
                        isGlobal,
                    );
                } else if (existsSync(srcPath)) {
                    await cp(srcPath, destPath, { force: true, recursive: true });
                    await rewriteInstalledSkillMd(destPath, formatSkillsRootForIde(toolSkillsDir, projectDir, isGlobal));
                } else {
                    throw new Error(`Skill source not found for '${skillName}'`);
                }

                results.push({
                    skillName,
                    toolId: tool.value,
                    toolName: tool.name,
                    status: exists ? 'overwritten' : 'success',
                });
            } catch (error: any) {
                results.push({
                    skillName,
                    status: 'failed',
                    toolId: tool.value,
                    toolName: tool.name,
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
                    source,
                    isGlobal,
                    projectDir,
                    selectedTools: [tool],
                    skillNames: batchItems.map((item) => item.manifest.name),
                });

                for (const item of batchItems) {
                    await saveSkillToLockfile(
                        projectDir,
                        item.skillName,
                        {
                            source,
                            name: item.skillName,
                            sourceType: 'skills.sh',
                            computedHash: 'skills.sh-managed',
                            description: item.manifest.description,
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
                        status: 'failed',
                        toolId: tool.value,
                        toolName: tool.name,
                        skillName: singleItem.skillName,
                        error: batchError instanceof Error ? batchError.message : String(batchError),
                    });
                    continue;
                }

                for (const item of batchItems) {
                    try {
                        await installSkillViaSkillsCli({
                            source,
                            isGlobal,
                            projectDir,
                            selectedTools: [tool],
                            skillName: item.manifest.name,
                        });
                        await saveSkillToLockfile(
                            projectDir,
                            item.skillName,
                            {
                                source,
                                name: item.skillName,
                                sourceType: 'skills.sh',
                                computedHash: 'skills.sh-managed',
                                description: item.manifest.description,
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
                            status: 'failed',
                            toolId: tool.value,
                            toolName: tool.name,
                            skillName: item.skillName,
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

    const successfulSkills = results.filter((r) => ['success', 'overwritten'].includes(r.status));
    if (successfulSkills.length > 0) {
        const uniqueSkillNames = Array.from(new Set(successfulSkills.map((s) => s.skillName)));
        const entries = uniqueSkillNames.map((sName) => {
            const manifest = SKILLS.find((m) => m.name === sName);
            return {
                id: sName,
                type: 'skills' as const,
                version: manifest?.version || '0.0.1',
            };
        });
        await recordInstalledAssetsBatch(projectDir, entries, isGlobal);
        await syncSkillCommandShims({
            isGlobal,
            projectDir,
            skillNames: uniqueSkillNames,
            toolIds: selectedTools.map((t) => t.value),
        });
    }

    if (isGlobal) {
        await syncGlobalSkillsManifest(projectDir);
    }

    return results;
};
