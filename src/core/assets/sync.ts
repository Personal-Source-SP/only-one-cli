import { existsSync, readdirSync } from 'node:fs';
import { cp, mkdir, rm } from 'node:fs/promises';
import { join } from 'node:path';

import { resolvePackageRoot } from '@/core/runtime/package-root.js';
import { rewriteInstalledSkillMd } from '@/core/skill/rewrite-paths.js';

import { COMBOS } from '../../../assets/agents/combos/index.js';
import { RULES } from '../../../assets/agents/rules/index.js';
import { SKILLS } from '../../../assets/agents/skills/index.js';
import { SUBAGENTS } from '../../../assets/agents/subagents/index.js';
import { readInstalledLockfile, recordInstalledAssetsBatch, removeInstalledAsset } from './lockfile.js';
import type { AssetInspectionItem, AssetType } from './types.js';
import { compareDecimalVersions } from './version.js';

export interface AssetSyncResult {
    missing: AssetInspectionItem[];
    removed: AssetInspectionItem[];
    outdated: AssetInspectionItem[];
    upToDate: AssetInspectionItem[];
    inspected: AssetInspectionItem[];
}

export interface AppliedAssetUpdateResult {
    failed: Array<{ type: AssetType; id: string; error: string }>;
    restored: Array<{ type: AssetType; id: string; version: string }>;
    updated: Array<{ type: AssetType; id: string; fromVersion: string; toVersion: string }>;
}

export interface AppliedAssetPruneResult {
    failed: Array<{ type: AssetType; id: string; error: string }>;
    pruned: Array<{ type: AssetType; id: string; paths: string[] }>;
}

const packageRoot = resolvePackageRoot(import.meta.url);
const AGENT_DIRS = ['.agents', '.cursor', '.claude'];
const GLOBAL_AGENT_DIRS = ['.gemini/config', '.claude', '.cursor', '.codex'];

function getTargetAgentDirs(projectDir: string, isGlobal = false): string[] {
    if (isGlobal) {
        const existingGlobal = GLOBAL_AGENT_DIRS.filter((ad) => existsSync(join(projectDir, ad)));
        return existingGlobal.length > 0 ? existingGlobal : ['.agents'];
    }

    const existing = AGENT_DIRS.filter((ad) => existsSync(join(projectDir, ad)));
    return existing.length > 0 ? existing : ['.agents'];
}

function checkSkillExists(projectDir: string, id: string, isGlobal = false): boolean {
    const dirs = getTargetAgentDirs(projectDir, isGlobal);
    return dirs.some((ad) => existsSync(join(projectDir, ad, 'skills', id, 'SKILL.md')));
}

function checkRuleExists(projectDir: string, sourceFile: string, isGlobal = false): boolean {
    const dirs = getTargetAgentDirs(projectDir, isGlobal);
    return dirs.some((ad) => existsSync(join(projectDir, ad, 'rules', sourceFile)));
}

/**
 * Inspects all installed assets in the target project and compares them with latest versions.
 */
export async function inspectAssetUpdates(projectDir: string, isGlobal = false): Promise<AssetSyncResult> {
    const lockfile = await readInstalledLockfile(projectDir, isGlobal);
    const inspected: AssetInspectionItem[] = [];

    const installedSkills = lockfile.installed.skills || {};

    for (const [skillName, record] of Object.entries(installedSkills)) {
        const manifest = SKILLS.find((s) => s.name === skillName);
        if (!manifest) {
            inspected.push({
                id: skillName,
                type: 'skills',
                name: skillName,
                status: 'removed',
                latestVersion: 'deleted',
                installedVersion: record.version,
            });
            continue;
        }

        const existsOnDisk = checkSkillExists(projectDir, skillName, isGlobal);
        const latestVersion = manifest.version;
        const cmp = compareDecimalVersions(record.version, latestVersion);
        inspected.push({
            id: skillName,
            latestVersion,
            type: 'skills',
            name: manifest.name,
            installedVersion: record.version,
            status: !existsOnDisk ? 'missing' : cmp < 0 ? 'outdated' : 'up-to-date',
        });
    }

    const installedRules = lockfile.installed.rules || {};

    for (const [ruleId, record] of Object.entries(installedRules)) {
        const manifest = RULES.find((r) => r.id === ruleId);
        if (!manifest) {
            inspected.push({
                id: ruleId,
                name: ruleId,
                type: 'rules',
                status: 'removed',
                latestVersion: 'deleted',
                installedVersion: record.version,
            });
            continue;
        }

        const existsOnDisk = checkRuleExists(projectDir, manifest.sourceFile, isGlobal);
        const latestVersion = manifest.version;
        const cmp = compareDecimalVersions(record.version, latestVersion);
        inspected.push({
            id: ruleId,
            type: 'rules',
            latestVersion,
            name: manifest.id,
            installedVersion: record.version,
            status: !existsOnDisk ? 'missing' : cmp < 0 ? 'outdated' : 'up-to-date',
        });
    }

    const installedSubagents = lockfile.installed.subagents || {};

    for (const [subagentId, record] of Object.entries(installedSubagents)) {
        const manifest = SUBAGENTS.find((s) => s.id === subagentId);
        if (!manifest) {
            inspected.push({
                id: subagentId,
                name: subagentId,
                type: 'subagents',
                status: 'removed',
                latestVersion: 'deleted',
                installedVersion: record.version,
            });
            continue;
        }

        const latestVersion = manifest.version;
        const cmp = compareDecimalVersions(record.version, latestVersion);
        inspected.push({
            latestVersion,
            id: subagentId,
            type: 'subagents',
            name: manifest.id,
            installedVersion: record.version,
            status: cmp < 0 ? 'outdated' : 'up-to-date',
        });
    }

    const installedCombos = lockfile.installed.combos || {};

    for (const [comboId, record] of Object.entries(installedCombos)) {
        const manifest = COMBOS.find((c) => c.id === comboId);
        if (!manifest) {
            inspected.push({
                id: comboId,
                name: comboId,
                type: 'combos',
                status: 'removed',
                latestVersion: 'deleted',
                installedVersion: record.version,
            });
        }
    }

    const outdated = inspected.filter((i) => i.status === 'outdated');
    const upToDate = inspected.filter((i) => i.status === 'up-to-date');
    const missing = inspected.filter((i) => i.status === 'missing');
    const removed = inspected.filter((i) => i.status === 'removed');
    return {
        missing,
        removed,
        outdated,
        upToDate,
        inspected,
    };
}

/**
 * Updates selected or all outdated assets in the target project.
 */
export async function applyAssetUpdates(
    projectDir: string,
    itemsToUpdate: AssetInspectionItem[],
    isGlobal = false,
): Promise<AppliedAssetUpdateResult> {
    const updated: AppliedAssetUpdateResult['updated'] = [];
    const restored: AppliedAssetUpdateResult['restored'] = [];
    const failed: AppliedAssetUpdateResult['failed'] = [];
    const batchToRecord: Array<{ id: string; version: string; type: AssetType }> = [];
    const agentDirs = getTargetAgentDirs(projectDir, isGlobal);

    for (const item of itemsToUpdate) {
        try {
            if (item.type === 'rules') {
                const manifest = RULES.find((r) => r.id === item.id);
                if (manifest) {
                    const srcPath = join(packageRoot, 'assets/agents/rules', manifest.sourceFile);
                    if (existsSync(srcPath)) {
                        for (const ad of agentDirs) {
                            const targetDir = join(projectDir, ad, 'rules');
                            await mkdir(targetDir, { recursive: true });
                            await cp(srcPath, join(targetDir, manifest.sourceFile), { force: true });
                        }
                    }
                }
            } else if (item.type === 'skills') {
                const srcPath = join(packageRoot, 'assets/agents/skills', item.id);
                if (existsSync(srcPath)) {
                    for (const ad of agentDirs) {
                        const targetDir = join(projectDir, ad, 'skills', item.id);
                        await mkdir(targetDir, { recursive: true });
                        await cp(srcPath, targetDir, { force: true, recursive: true });
                        await rewriteInstalledSkillMd(targetDir, isGlobal ? `~/${ad}/skills` : `${ad}/skills`);
                    }
                }
            }

            batchToRecord.push({
                id: item.id,
                type: item.type,
                version: item.latestVersion,
            });

            if (item.status === 'missing') {
                restored.push({
                    id: item.id,
                    type: item.type,
                    version: item.latestVersion,
                });
            } else {
                updated.push({
                    id: item.id,
                    type: item.type,
                    toVersion: item.latestVersion,
                    fromVersion: item.installedVersion || 'unknown',
                });
            }
        } catch (err: any) {
            failed.push({
                id: item.id,
                type: item.type,
                error: err.message || String(err),
            });
        }
    }

    if (batchToRecord.length > 0) {
        await recordInstalledAssetsBatch(projectDir, batchToRecord, isGlobal);
    }

    return { failed, updated, restored };
}

/**
 * Prunes orphaned assets (removed upstream) from project agent directories and lockfile.
 */
export async function pruneAssetUpdates(
    projectDir: string,
    itemsToPrune: AssetInspectionItem[],
    isGlobal = false,
): Promise<AppliedAssetPruneResult> {
    const pruned: AppliedAssetPruneResult['pruned'] = [];
    const failed: AppliedAssetPruneResult['failed'] = [];
    const agentDirs = getTargetAgentDirs(projectDir, isGlobal);

    for (const item of itemsToPrune) {
        try {
            const deletedPaths: string[] = [];

            for (const ad of agentDirs) {
                if (item.type === 'skills') {
                    const dirPath = join(projectDir, ad, 'skills', item.id);
                    if (existsSync(dirPath)) {
                        await rm(dirPath, { force: true, recursive: true });
                        deletedPaths.push(join(ad, 'skills', item.id));
                    }
                } else if (item.type === 'rules') {
                    const rulesDir = join(projectDir, ad, 'rules');
                    if (existsSync(rulesDir)) {
                        const escapedId = item.id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
                        const rulePattern = new RegExp(`^(?:\\d+-)?${escapedId}\\.md$`);

                        for (const fileName of readdirSync(rulesDir)) {
                            if (rulePattern.test(fileName)) {
                                await rm(join(rulesDir, fileName), { force: true });
                                deletedPaths.push(join(ad, 'rules', fileName));
                            }
                        }
                    }
                } else if (item.type === 'subagents') {
                    for (const subDir of ['subagents', 'agents']) {
                        const filePath = join(projectDir, ad, subDir, `${item.id}.md`);
                        if (existsSync(filePath)) {
                            await rm(filePath, { force: true });
                            deletedPaths.push(join(ad, subDir, `${item.id}.md`));
                        }
                    }
                }
            }

            await removeInstalledAsset(projectDir, item.type, item.id, isGlobal);
            pruned.push({
                id: item.id,
                type: item.type,
                paths: deletedPaths,
            });
        } catch (err: any) {
            failed.push({
                id: item.id,
                type: item.type,
                error: err.message || String(err),
            });
        }
    }

    return { pruned, failed };
}
