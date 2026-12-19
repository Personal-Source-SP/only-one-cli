import { existsSync } from 'node:fs';
import { cp, mkdir } from 'node:fs/promises';
import { join } from 'node:path';

import { RULES } from '@assets/agents/rules/index.js';
import type { RuleManifest } from '@assets/types.js';

import type { ProgramDeps } from '@/cli/deps.js';
import type { AllowedToolId } from '@/constants/allowed-tools.js';
import { resolveToolDestinationPaths } from '@/core/agent/tools.js';
import { recordInstalledAssetsBatch } from '@/core/assets/lockfile.js';
import { executePackageActions } from '@/core/init/package-installer.js';
import { resolvePackageRoot } from '@/core/runtime/package-root.js';
import { type AllowedTarget } from '@/core/target-selection/catalog.js';

import { buildDeduplicatedDependencyPlan, validateRuleDependenciesPreflight } from './dependencies.js';

const rulesAssetsDir = join(resolvePackageRoot(import.meta.url), 'assets/agents/rules');

export interface ExistingRule {
    toolId: string;
    ruleId: string;
    exists: boolean;
    toolName: string;
    destPath: string;
}

export interface RuleInstallResult {
    toolId: string;
    ruleId: string;
    toolName: string;
    status: 'success' | 'installed_not_ready' | 'overwritten' | 'skipped' | 'failed';
    error?: string;
    details?: string;
}

export const checkExistingRules = async (
    projectDir: string,
    selectedTargets: AllowedTarget[],
    ruleIds: string[],
    ruleManifests: RuleManifest[] = RULES,
    isGlobal = false,
): Promise<ExistingRule[]> => {
    const results: ExistingRule[] = [];

    for (const target of selectedTargets) {
        if (!target.agent?.rulesDir) continue;

        for (const ruleId of ruleIds) {
            const manifest = ruleManifests.find((r) => r.id === ruleId);
            if (!manifest) continue;

            const filename = manifest.sourceFile;
            const targetRulesDir = resolveToolDestinationPaths(target.agent, 'rules', projectDir, isGlobal);
            const absoluteDestPath = join(targetRulesDir, filename);
            const exists = existsSync(absoluteDestPath);
            results.push({
                ruleId,
                exists,
                toolId: target.id,
                destPath: absoluteDestPath,
                toolName: target.agent.name,
            });
        }
    }

    return results;
};

export interface InstallRulesRequest {
    deps: ProgramDeps;
    ruleIds: string[];
    projectDir: string;
    selectedTargets: AllowedTarget[];
    isGlobal?: boolean;
    overwriteList?: string[];
    ruleManifests?: RuleManifest[];
    execFileAsync?: (file: string, args: string[], options: any) => Promise<{ stderr: string; stdout: string }>;
}

export const installRules = async (
    request: InstallRulesRequest,
): Promise<{
    results: RuleInstallResult[];
    dependencySummary: {
        packages: string[];
    };
}> => {
    const { deps, projectDir, selectedTargets, ruleIds, ruleManifests = RULES, overwriteList = [], isGlobal = false } = request;
    const targetIds = selectedTargets.map((t) => t.id as AllowedToolId);

    const validation = validateRuleDependenciesPreflight(ruleIds, targetIds, ruleManifests);
    if (!validation.valid) {
        throw new Error(`Rule preflight validation failed:\n${validation.errors.join('\n')}`);
    }

    const plan = buildDeduplicatedDependencyPlan(ruleIds, ruleManifests);

    let installedPackages: string[] = [];

    if (plan.packages.length > 0 && !isGlobal) {
        deps.stdout('\nInstalling rule package dependencies...');
        const pkgResult = await executePackageActions({
            deps,
            projectDir,
            packageManifests: (await import('@assets/agents/packages/index.js')).PACKAGES,
            selectedPackageIds: plan.packages,
            execFileAsync: request.execFileAsync,
        });
        installedPackages = pkgResult.installedPackages;
    }

    const existingChecks = await checkExistingRules(projectDir, selectedTargets, ruleIds, ruleManifests, isGlobal);

    const results: RuleInstallResult[] = [];

    for (const target of selectedTargets) {
        if (!target.agent?.rulesDir) continue;

        for (const ruleId of ruleIds) {
            const manifest = ruleManifests.find((r) => r.id === ruleId);
            if (!manifest) continue;

            const check = existingChecks.find((c) => c.toolId === target.id && c.ruleId === ruleId);
            const exists = check ? check.exists : false;
            if (exists) {
                const identifier = `${target.id}:${ruleId}`;
                if (!overwriteList.includes(identifier)) {
                    results.push({
                        ruleId,
                        toolId: target.id,
                        status: 'skipped',
                        toolName: target.agent.name,
                    });
                    continue;
                }
            }

            const targetRulesDir = resolveToolDestinationPaths(target.agent, 'rules', projectDir, isGlobal);
            const destPath = join(targetRulesDir, manifest.sourceFile);
            const srcPath = join(rulesAssetsDir, manifest.sourceFile);

            try {
                await mkdir(targetRulesDir, { recursive: true });
                await cp(srcPath, destPath, { force: true });

                const status = exists ? 'overwritten' : 'success';
                results.push({
                    ruleId,
                    status,
                    toolId: target.id,
                    toolName: target.agent.name,
                });
            } catch (error: any) {
                results.push({
                    ruleId,
                    status: 'failed',
                    toolId: target.id,
                    toolName: target.agent.name,
                    error: error instanceof Error ? error.message : String(error),
                });
            }
        }
    }

    const successfulRules = results.filter((r) => ['success', 'overwritten'].includes(r.status));
    if (successfulRules.length > 0) {
        const uniqueRuleIds = Array.from(new Set(successfulRules.map((r) => r.ruleId)));
        const entries = uniqueRuleIds.map((rId) => {
            const manifest = ruleManifests.find((m) => m.id === rId);
            return {
                id: rId,
                type: 'rules' as const,
                version: manifest?.version || '0.0.1',
            };
        });
        await recordInstalledAssetsBatch(projectDir, entries, isGlobal);
    }

    return {
        results,
        dependencySummary: {
            packages: installedPackages,
        },
    };
};
