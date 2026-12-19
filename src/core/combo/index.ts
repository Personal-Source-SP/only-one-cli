import { execFile } from 'node:child_process';
import { existsSync } from 'node:fs';
import { cp, mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';

import { renderSubagentForIde } from '@/core/agent/subagent-tool-mapper.js';
import { type AgentToolOption, resolveToolDestinationPaths } from '@/core/agent/tools.js';
import { readInstalledLockfile } from '@/core/assets/lockfile.js';
import { checkExistingRules, installRules, type RuleInstallResult } from '@/core/rule/index.js';
import { SUBAGENTS } from '@assets/agents/subagents/index.js';
import { COMBOS } from '@assets/combos/index.js';
import { CONFIGS } from '@assets/configs/index.js';
import { MCPS } from '@assets/mcps/index.js';
import { PACKAGES } from '@assets/packages/index.js';
import { RULES } from '@assets/rules/index.js';
import { SKILLS } from '@assets/skills/index.js';
import type {
    ComboManifest,
    ConfigManifest,
    McpManifest,
    PackageManifest,
    RuleManifest,
    SkillManifest,
    WorkflowManifest,
} from '@assets/types.js';

import type { ProgramDeps } from '@/cli/deps.js';
import { recordInstalledAssetsBatch } from '@/core/assets/lockfile.js';
import { installHooks } from '@/core/hook/installer.js';
import { checkExistingMcps, readMcpManifests, syncMcpGlobalConfig } from '@/core/mcp/index.js';
import { checkExistingSkills, installSkills, type SkillInstallResult } from '@/core/skill/index.js';
import {
    getExternalSkillPath as externalSkillPath,
    installSkillViaSkillsCli,
    SKILLS_CLI_TARGETS,
} from '@/core/skill/remote/skills-sh-installer.js';
import { ALLOWED_TARGETS } from '@/core/target-selection/catalog.js';

import { resolvePackageRoot } from '@/core/runtime/package-root.js';

export interface WorkflowInstallResult {
    toolId: string;
    toolName: string;
    workflowName: string;
    status: 'success' | 'skipped' | 'failed';
    error?: string;
}

const execFileAsync = promisify(execFile);

const configsDir = join(resolvePackageRoot(import.meta.url), 'assets/templates/configs');

export interface ExtendedComboManifest extends ComboManifest {
    id: string;
    mcps?: string[];
}

export const isComboScopeMatch = (combo: ComboManifest, isGlobal: boolean): boolean => {
    const scope = combo.scope ?? 'both';
    if (scope === 'both') return true;

    return isGlobal ? scope === 'global' : scope === 'project';
};

export const isComboAgentMatch = (combo: ComboManifest, targetTools: AgentToolOption[]): boolean => {
    const agents = combo.supportedAgents ?? ['*'];
    if (agents.includes('*') || targetTools.length === 0) return true;

    return targetTools.some((tool) => agents.includes(tool.value));
};

export type ComboComponentStatus = 'installed' | 'missing' | 'partial' | 'not-applicable';

export interface ExistingComboComponent {
    meta: any;
    id: string; // e.g. "package:ui-ux-pro-max-cli", "skill:cursor:c4-diagrams", "config:eslint", "mcp:cursor:github"
    name: string; // Name of package, skill, config, or mcp
    label: string; // If skill/mcp, which tool/ide
    exists: boolean; // User-friendly description
    status: ComboComponentStatus;
    type: 'package' | 'skill' | 'config' | 'mcp' | 'rule' | 'workflow';
    toolId?: string;
    isOutdated?: boolean;
    versionDiff?: string;
}

export type ComboInstallationStatus = 'installed' | 'missing' | 'partial';

export const summarizeComboInstallation = (components: ExistingComboComponent[]): ComboInstallationStatus => {
    const applicable = components.filter((component) => component.status !== 'not-applicable');
    if (applicable.length === 0 || applicable.every((component) => component.status === 'installed')) return 'installed';

    if (applicable.every((component) => component.status === 'missing')) return 'missing';

    return 'partial';
};

export interface ComboInstallResult {
    rules: RuleInstallResult[];
    skills: SkillInstallResult[];
    workflows: WorkflowInstallResult[];
    configs: { name: string; status: 'success' | 'skipped' | 'failed'; error?: string }[];
    packages: { name: string; status: 'success' | 'skipped' | 'failed'; error?: string }[];
    mcps: { ideId: string; mcpId: string; status: 'success' | 'skipped' | 'failed'; error?: string }[];
    hooks?: { name: string; status: 'success' | 'failed' }[];
    subagents?: { toolId: string; subagentName: string; status: 'success' | 'skipped' | 'failed'; error?: string }[];
}

export interface ComboAssetRegistries {
    mcps: McpManifest[];
    rules: RuleManifest[];
    skills: SkillManifest[];
    packages: PackageManifest[];
    workflows: WorkflowManifest[];
    configs: Record<string, ConfigManifest>;
}

export interface ComboDependencyPlan {
    mcps: string[];
    rules: string[];
    skills: string[];
    configs: string[];
    packages: string[];
    workflows: string[];
}

const comboRegistries = (): ComboAssetRegistries => ({
    mcps: MCPS,
    rules: RULES,
    workflows: [],
    skills: SKILLS,
    configs: CONFIGS,
    packages: PACKAGES,
});

const unique = (values: string[]): string[] => Array.from(new Set(values));

export const validateComboManifestReferences = (combos: ComboManifest[], registries: ComboAssetRegistries): void => {
    const catalogs: Array<[keyof ComboManifest, Set<string>]> = [
        ['packages', new Set(registries.packages.map((item) => item.id))],
        ['rules', new Set(registries.rules.map((item) => item.id))],
        ['skills', new Set(registries.skills.map((item) => item.name))],
        ['configs', new Set(Object.keys(registries.configs))],
        ['workflows', new Set(registries.workflows.map((item) => item.name))],
        ['mcps', new Set(registries.mcps.map((item) => item.id))],
    ];

    for (const combo of combos) {
        for (const [field, ids] of catalogs) {
            for (const id of combo[field] || []) {
                if (!ids.has(id)) {
                    throw new Error(`Combo '${combo.id}' references unknown ${field} ID '${id}'`);
                }
            }
        }

        for (const workflowName of combo.workflows || []) {
            const workflow = registries.workflows.find((item) => item.name === workflowName);

            for (const mcpId of workflow?.requiredMcps || []) {
                if (!registries.mcps.some((mcp) => mcp.id === mcpId)) {
                    throw new Error(`Combo '${combo.id}' workflow '${workflowName}' references unknown mcps ID '${mcpId}'`);
                }
            }
        }

        for (const ruleId of combo.rules || []) {
            const rule = registries.rules.find((item) => item.id === ruleId);
            const dependencies: Array<[string, string[] | undefined, Set<string>]> = [
                ['packages', rule?.requiredPackages, new Set(registries.packages.map((item) => item.id))],
                ['skills', rule?.requiredSkills, new Set(registries.skills.map((item) => item.name))],
                ['mcps', rule?.requiredMcps, new Set(registries.mcps.map((item) => item.id))],
            ];

            for (const [field, ids, catalog] of dependencies) {
                for (const id of ids || []) {
                    if (!catalog.has(id)) throw new Error(`Combo '${combo.id}' rule '${ruleId}' references unknown ${field} ID '${id}'`);
                }
            }
        }
    }
};

export const buildComboDependencyPlan = (
    combo: ComboManifest,
    registries: ComboAssetRegistries = comboRegistries(),
): ComboDependencyPlan => {
    const ruleDependencies = (combo.rules || []).flatMap((id) => {
        const rule = registries.rules.find((item) => item.id === id);
        return rule ? [rule] : [];
    });
    const workflowDependencies = (combo.workflows || []).flatMap((name) => {
        const workflow = registries.workflows.find((item) => item.name === name);
        return workflow ? [workflow] : [];
    });
    const skillDependencies = (combo.skills || []).flatMap((name) => {
        const skill = registries.skills.find((item) => item.name === name);
        return skill ? [skill] : [];
    });
    return {
        rules: unique(combo.rules || []),
        configs: unique(combo.configs || []),
        workflows: unique(combo.workflows || []),
        packages: unique([...(combo.packages || []), ...ruleDependencies.flatMap((rule) => rule.requiredPackages || [])]),
        skills: unique([
            ...(combo.skills || []),
            ...ruleDependencies.flatMap((rule) => rule.requiredSkills || []),
            ...skillDependencies.flatMap((skill) => skill.requiredSkills || []),
        ]),
        mcps: unique([
            ...(combo.mcps || []),
            ...ruleDependencies.flatMap((rule) => rule.requiredMcps || []),
            ...workflowDependencies.flatMap((workflow) => workflow.requiredMcps || []),
            ...skillDependencies.flatMap((skill) => skill.requiredMcps || []),
        ]),
    };
};

export const readComboManifests = async (): Promise<ExtendedComboManifest[]> => {
    validateComboManifestReferences(COMBOS, comboRegistries());

    return COMBOS;
};

export const readPackageManifests = async (): Promise<PackageManifest[]> => {
    return PACKAGES;
};

export const isPackageInstalled = async (name: string, scope: 'global' | 'local', projectDir: string): Promise<boolean> => {
    try {
        const args = ['list', name, '--depth=0'];

        if (scope === 'global') args.push('-g');

        await execFileAsync('npm', args, { shell: true, cwd: projectDir });

        return true;
    } catch {
        return false;
    }
};

export const npmInstall = async (name: string, scope: 'global' | 'local', projectDir: string): Promise<boolean> => {
    const args = ['install', name];

    if (scope === 'global') args.push('-g');

    try {
        await execFileAsync('npm', args, { shell: true, cwd: projectDir, timeout: 120000 });

        return true;
    } catch (error) {
        const message = error instanceof Error ? error.message : String(error);

        throw new Error(`npm install failed for ${name}: ${message}`);
    }
};

export const UIPRO_AI_TARGETS: Record<string, string> = {
    kiro: 'kiro',
    trae: 'trae',
    warp: 'warp',
    codex: 'codex',
    qoder: 'qoder',
    cursor: 'cursor',
    claude: 'claude',
    gemini: 'gemini',
    cline: 'roocode',
    factory: 'droid',
    auggie: 'augment',
    roocode: 'roocode',
    windsurf: 'windsurf',
    opencode: 'opencode',
    continue: 'continue',
    kilocode: 'kilocode',
    codebuddy: 'codebuddy',
    antigravity: 'antigravity',
    'github-copilot': 'copilot',
};

export const installExternalSkill = async (
    installer: Extract<PackageManifest['installer'], { kind: 'skills' }>,
    selectedTools: AgentToolOption[],
    projectDir: string,
    isGlobal = false,
): Promise<void> => {
    await installSkillViaSkillsCli({
        isGlobal,
        projectDir,
        selectedTools,
        source: installer.source,
        skillName: installer.skillName,
        cliVersion: installer.cliVersion,
    });
};

export const checkExistingComboComponents = async (params: {
    homeDir: string;
    projectDir: string;
    platform: NodeJS.Platform;
    combo: ExtendedComboManifest;
    selectedTools: AgentToolOption[];
    isGlobal?: boolean;
}): Promise<ExistingComboComponent[]> => {
    const { projectDir, homeDir, platform, selectedTools, combo, isGlobal = false } = params;
    const results: ExistingComboComponent[] = [];
    const lockfile = await readInstalledLockfile(projectDir, isGlobal);

    const plan = buildComboDependencyPlan(combo, comboRegistries());

    if (plan.packages.length) {
        const pkgManifests = await readPackageManifests();

        for (const pkgName of plan.packages) {
            const pkg = pkgManifests.find((manifest) => manifest.id === pkgName);
            if (!pkg) continue;

            const isExternalSkill = pkg.installer.kind === 'skills';
            const scope = pkg.installer.kind === 'npm' ? (pkg.installer.scope ?? 'global') : undefined;
            let exists: boolean;

            if (pkg.installer.kind === 'skills') {
                const skillName = pkg.installer.skillName;
                exists =
                    selectedTools.length > 0 &&
                    selectedTools.every((tool) => {
                        const path = externalSkillPath(projectDir, tool, skillName, isGlobal);
                        return Boolean(path && existsSync(path));
                    });
            } else {
                exists = await isPackageInstalled(pkg.installer.packageName, scope!, projectDir);
            }

            results.push({
                exists,
                name: pkgName,
                type: 'package',
                id: `package:${pkgName}`,
                status: exists ? 'installed' : 'missing',
                meta: { pkgName, scope, installerKind: pkg.installer.kind },
                label: isExternalSkill ? `External skill: ${pkgName}` : `Package: ${pkgName} (${scope})`,
            });
        }
    }

    for (const configName of plan.configs) {
        const config = CONFIGS[configName];
        const fileStates = config?.files.map((file) => existsSync(join(projectDir, file.dest))) ?? [];
        const exists = fileStates.length > 0 && fileStates.every(Boolean);
        const status: ComboComponentStatus = exists ? 'installed' : fileStates.some(Boolean) ? 'partial' : 'missing';
        results.push({
            exists,
            status,
            type: 'config',
            name: configName,
            meta: { configName },
            id: `config:${configName}`,
            label: `Config Template: ${configName}`,
        });
    }

    if (plan.skills.length > 0 && selectedTools.length > 0) {
        const skillChecks = await checkExistingSkills(projectDir, selectedTools, plan.skills, isGlobal);

        for (const check of skillChecks) {
            results.push({
                type: 'skill',
                toolId: check.toolId,
                exists: check.exists,
                name: check.skillName,
                id: `skill:${check.toolId}:${check.skillName}`,
                status: check.exists ? 'installed' : 'missing',
                label: `Skill: ${check.skillName} in ${check.toolName}`,
                meta: { toolId: check.toolId, skillName: check.skillName },
            });
        }
    }

    if (combo.rules?.length) {
        const ruleTargets = selectedTools
            .map((tool) => ALLOWED_TARGETS.find((target) => target.id === tool.value))
            .filter((target): target is (typeof ALLOWED_TARGETS)[number] => Boolean(target?.agent?.rulesDir));
        const ruleChecks = await checkExistingRules(projectDir, ruleTargets, combo.rules, RULES, isGlobal);

        for (const check of ruleChecks) {
            const installedRule = lockfile.installed?.rules?.[check.ruleId];
            const manifestRule = RULES.find((r) => r.id === check.ruleId);
            const isOutdated = Boolean(
                check.exists && installedRule?.version && manifestRule?.version && installedRule.version !== manifestRule.version,
            );
            const versionDiff = isOutdated ? `${installedRule?.version} -> ${manifestRule?.version}` : undefined;
            results.push({
                isOutdated,
                versionDiff,
                type: 'rule',
                name: check.ruleId,
                toolId: check.toolId,
                exists: check.exists,
                id: `rule:${check.toolId}:${check.ruleId}`,
                status: check.exists ? 'installed' : 'missing',
                label: `Rule: ${check.ruleId} in ${check.toolName}`,
                meta: { ruleId: check.ruleId, toolId: check.toolId },
            });
        }
    }

    const mcps = new Set<string>(plan.mcps);

    if (plan.skills.includes('only-one-pr-git')) mcps.add('github');

    if (mcps.size > 0 && selectedTools.length > 0) {
        const supportedIdeIds: string[] = selectedTools
            .map((tool) => tool.value)
            .filter((value) => ['cursor', 'antigravity'].includes(value));
        const unsupportedTools = selectedTools.filter((tool) => !supportedIdeIds.includes(tool.value));

        for (const tool of unsupportedTools) {
            for (const mcpId of mcps) {
                results.push({
                    type: 'mcp',
                    name: mcpId,
                    exists: false,
                    toolId: tool.value,
                    status: 'not-applicable',
                    id: `mcp:${tool.value}:${mcpId}`,
                    meta: { mcpId, ideId: tool.value },
                    label: `MCP Config: ${mcpId} in ${tool.name}`,
                });
            }
        }

        if (supportedIdeIds.length > 0) {
            const mcpChecks = await checkExistingMcps(homeDir, platform, supportedIdeIds, Array.from(mcps));

            for (const check of mcpChecks) {
                results.push({
                    type: 'mcp',
                    name: check.mcpId,
                    toolId: check.ideId,
                    exists: check.exists,
                    id: `mcp:${check.ideId}:${check.mcpId}`,
                    status: check.exists ? 'installed' : 'missing',
                    meta: { mcpId: check.mcpId, ideId: check.ideId },
                    label: `MCP Config: ${check.mcpId} in ${check.ideName}`,
                });
            }
        }
    }

    return results;
};

export interface InstallComboRequest {
    homeDir: string;
    deps: ProgramDeps;
    projectDir: string;
    platform: NodeJS.Platform;
    combo: ExtendedComboManifest;
    selectedTools: AgentToolOption[];
    noIgnore?: boolean; // list of existing component ids that user confirmed to overwrite
    isGlobal?: boolean;
    overwriteList?: string[];
}

export const installCombo = async (params: InstallComboRequest): Promise<ComboInstallResult> => {
    const { deps, projectDir, homeDir, platform, selectedTools, combo, overwriteList = [], noIgnore = false, isGlobal = false } = params;
    const results: ComboInstallResult = {
        mcps: [],
        rules: [],
        skills: [],
        configs: [],
        packages: [],
        subagents: [],
        workflows: [],
    };
    const plan = buildComboDependencyPlan(combo, comboRegistries());

    const checks = await checkExistingComboComponents({ combo, homeDir, platform, isGlobal, projectDir, selectedTools });

    if (plan.packages.length) {
        for (const pkgName of plan.packages) {
            const check = checks.find((c) => c.type === 'package' && c.name === pkgName);
            const exists = check ? check.exists : false;
            if (exists && !overwriteList.includes(`package:${pkgName}`)) {
                results.packages.push({ name: pkgName, status: 'skipped' });
                continue;
            }

            const pkgManifests = await readPackageManifests();
            const pkg = pkgManifests.find((m) => m.id === pkgName);
            if (!pkg) {
                results.packages.push({ name: pkgName, status: 'failed', error: 'Package manifest not found' });
                continue;
            }

            deps.stdout(`  Installing ${pkg.installer.kind === 'skills' ? 'external skill' : 'package'} ${pkgName}...`);

            try {
                if (pkg.installer.kind === 'npm') {
                    await npmInstall(pkg.installer.packageName, pkg.installer.scope ?? 'global', projectDir);
                } else {
                    await installExternalSkill(pkg.installer, selectedTools, projectDir, isGlobal);
                }

                results.packages.push({ name: pkgName, status: 'success' });
            } catch (err: any) {
                results.packages.push({
                    name: pkgName,
                    status: 'failed',
                    error: err instanceof Error ? err.message : String(err),
                });
            }
        }

        const uiuxResult = results.packages.find((pkg) => pkg.name === 'ui-ux-pro-max-cli');
        if (uiuxResult && uiuxResult.status !== 'failed' && selectedTools.length > 0) {
            deps.stdout('\nInitializing UI/UX Pro Max CLI...');

            for (const tool of selectedTools) {
                const aiTarget = UIPRO_AI_TARGETS[tool.value];
                if (!aiTarget) continue;

                try {
                    deps.stdout(`  Running: npx ui-ux-pro-max-cli init --ai ${aiTarget} --force`);
                    await execFileAsync('npx', ['ui-ux-pro-max-cli', 'init', '--ai', aiTarget, '--force'], {
                        shell: true,
                        cwd: projectDir,
                    });
                    deps.stdout(`    ✓ UI/UX Pro Max initialized successfully for ${tool.name}`);

                    const targetSkillsDir = resolveToolDestinationPaths(tool, 'skills', projectDir, isGlobal);
                    const defaultAgentSkillsDir = join(projectDir, '.agents', 'skills');
                    if (targetSkillsDir !== defaultAgentSkillsDir && existsSync(defaultAgentSkillsDir)) {
                        const entries = await readdir(defaultAgentSkillsDir, { withFileTypes: true });

                        for (const entry of entries) {
                            if (entry.isDirectory()) {
                                const srcDir = join(defaultAgentSkillsDir, entry.name);
                                const destDir = join(targetSkillsDir, entry.name);
                                await cp(srcDir, destDir, { force: true, recursive: true });
                                await rm(srcDir, { force: true, recursive: true });
                            }
                        }
                    }
                } catch (error) {
                    const message = error instanceof Error ? error.message : String(error);
                    uiuxResult.status = 'failed';
                    uiuxResult.error = `UI/UX Pro Max initialization failed for ${tool.name}: ${message}`;
                    deps.stdout(`    ✗ ${uiuxResult.error}`);
                }
            }

            if (isGlobal && existsSync(join(projectDir, '.agents'))) {
                await rm(join(projectDir, '.agents'), { force: true, recursive: true });
            }
        }
    }

    if (plan.rules.length > 0) {
        const ruleTargets = selectedTools
            .map((tool) => ALLOWED_TARGETS.find((target) => target.id === tool.value))
            .filter((target): target is (typeof ALLOWED_TARGETS)[number] => Boolean(target?.agent?.rulesDir));
        if (ruleTargets.length > 0) {
            const ruleResult = await installRules({
                deps,
                isGlobal,
                projectDir,
                ruleIds: plan.rules,
                selectedTargets: ruleTargets,
                overwriteList: overwriteList.filter((item) => item.startsWith('rule:')).map((item) => item.substring(5)),
            });
            results.rules = ruleResult.results;
        }
    }

    if (plan.skills.length && selectedTools.length > 0) {
        const skillOverwrites = overwriteList.filter((item) => item.startsWith('skill:')).map((item) => item.substring(6));

        const skillResults = await installSkills({
            deps,
            isGlobal,
            projectDir,
            selectedTools,
            skillNames: plan.skills,
            overwriteList: skillOverwrites,
            noIgnore: noIgnore || isGlobal,
        });
        results.skills = skillResults;
    }

    if (plan.configs.length && existsSync(configsDir)) {
        try {
            for (const configName of plan.configs) {
                const check = checks.find((c) => c.type === 'config' && c.name === configName);
                const exists = check ? check.exists : false;
                if (exists && !overwriteList.includes(`config:${configName}`)) {
                    results.configs.push({ name: configName, status: 'skipped' });
                    continue;
                }

                const configEntry = CONFIGS[configName];
                if (configEntry?.files) {
                    let success = true;
                    let errorMsg = '';

                    for (const fileEntry of configEntry.files) {
                        const srcPath = join(configsDir, fileEntry.src);
                        const destPath = join(projectDir, fileEntry.dest);

                        if (existsSync(srcPath)) {
                            try {
                                await cp(srcPath, destPath, { force: true, recursive: true });
                            } catch (err: any) {
                                success = false;
                                errorMsg = err.message;
                            }
                        }
                    }

                    results.configs.push({
                        name: configName,
                        status: success ? 'success' : 'failed',
                        ...(success ? {} : { error: errorMsg }),
                    });
                }
            }
        } catch (err: any) {
            deps.stdout(`Warning: Failed to load config templates: ${err.message}`);
        }
    }

    const mcps = new Set<string>(plan.mcps);

    if (plan.skills.includes('only-one-pr-git')) mcps.add('github');

    if (mcps.size > 0 && selectedTools.length > 0) {
        const mcpIdeIds = selectedTools.map((t) => t.value).filter((val) => ['cursor', 'antigravity'].includes(val));
        if (mcpIdeIds.length > 0) {
            const { manifests } = await readMcpManifests();
            const selectedManifests = manifests.filter((m) => mcps.has(m.id));
            if (selectedManifests.length > 0) {
                const mcpOverwrites = overwriteList.filter((item) => item.startsWith('mcp:')).map((item) => item.substring(4));

                try {
                    const mcpResponse = await syncMcpGlobalConfig({
                        cwd: projectDir,
                        homeDir,
                        ideIds: mcpIdeIds,
                        manifests: selectedManifests,
                        platform,
                        write: () => {},
                        overwriteList: mcpOverwrites,
                    });

                    for (const mcpResult of mcpResponse.results) {
                        for (const entry of mcpResult.results) {
                            results.mcps.push({
                                mcpId: entry.id,
                                ideId: mcpResult.ideId,
                                status: entry.status === 'skipped' ? 'skipped' : 'success',
                            });
                        }
                    }
                } catch (err: any) {
                    for (const ideId of mcpIdeIds) {
                        for (const mcpId of mcps) {
                            results.mcps.push({
                                ideId,
                                mcpId,
                                status: 'failed',
                                error: err.message,
                            });
                        }
                    }
                }
            }
        }
    }

    if (combo.hooks && combo.hooks.length > 0) {
        try {
            const hookRes = await installHooks({
                homeDir,
                isGlobal,
                projectDir,
                tools: selectedTools.map((t) => t.value),
            });
            results.hooks = combo.hooks.map((h) => ({
                name: h,
                status: hookRes.installedFiles.length > 0 ? 'success' : 'failed',
            }));
        } catch (err: any) {
            deps.stdout(`Warning: Failed to install hooks: ${err.message}`);
        }
    }

    if (combo.subagents && combo.subagents.length > 0 && selectedTools.length > 0) {
        const subagentsDir = join(resolvePackageRoot(import.meta.url), 'assets/agents/subagents');
        const subagentLockEntries: Array<{ id: string; version: string; type: 'subagents' }> = [];

        for (const subagentName of combo.subagents) {
            const srcFile = join(subagentsDir, `${subagentName}.md`);

            for (const tool of selectedTools) {
                const targetDir = isGlobal ? homeDir : projectDir;
                const destFolder = resolveToolDestinationPaths(tool, 'subagents', targetDir, isGlobal);
                const destFile = join(destFolder, `${subagentName}.md`);

                try {
                    await mkdir(destFolder, { recursive: true });
                    const rawSubagent = await readFile(srcFile, 'utf-8');
                    const renderedSubagent = renderSubagentForIde(rawSubagent, tool.value);
                    await writeFile(destFile, renderedSubagent, 'utf-8');
                    results.subagents!.push({
                        subagentName,
                        status: 'success',
                        toolId: tool.value,
                    });

                    const subManifest = SUBAGENTS.find((s) => s.id === subagentName);

                    if (!subagentLockEntries.some((e) => e.id === subagentName)) {
                        subagentLockEntries.push({
                            id: subagentName,
                            type: 'subagents',
                            version: subManifest?.version || '0.0.1',
                        });
                    }
                } catch (err: any) {
                    results.subagents!.push({
                        subagentName,
                        status: 'failed',
                        toolId: tool.value,
                        error: err.message,
                    });
                }
            }
        }

        if (subagentLockEntries.length > 0) {
            await recordInstalledAssetsBatch(projectDir, subagentLockEntries, isGlobal);
        }
    }

    await recordInstalledAssetsBatch(projectDir, [{ id: combo.id, version: combo.version, type: 'combos' as const }], isGlobal);

    return results;
};
