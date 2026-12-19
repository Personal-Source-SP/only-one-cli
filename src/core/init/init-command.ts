import { execFile } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { cp, mkdir, readdir, stat, writeFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';

import { COMBOS } from '@assets/agents/combos/index.js';
import { PACKAGES } from '@assets/agents/packages/index.js';
import { SKILLS } from '@assets/agents/skills/index.js';
import { CONFIGS } from '@assets/templates/configs/index.js';
import { confirm, select } from '@inquirer/prompts';

import type { ProgramDeps } from '@/cli/deps.js';
import { normalizeStructureCommandPath } from '@/core/agent/command-path.js';
import { generateCommand } from '@/core/command-generation/generator.js';
import { CommandAdapterRegistry } from '@/core/command-generation/registry.js';
import { selectIgnoreTargets, writeIgnoreTemplates } from '@/core/ignore/index.js';
import { antigravityMcpAdapter, cursorMcpAdapter } from '@/core/mcp/adapters.js';
import { checkExistingMcps } from '@/core/mcp/index.js';
import { syncMcpGlobalConfig } from '@/core/mcp/sync.js';
import { printJson } from '@/core/output/index.js';
import { assertProjectDirectory, resolveProjectDir } from '@/core/runtime/globals.js';
import { checkExistingSkills, installSkills } from '@/core/skill/index.js';
import { getAllowedAgentTargets } from '@/core/target-selection/index.js';
import { selectAllowedAgentTargets } from '@/core/target-selection/index.js';
import { buildPrGitCommandContent } from '@/core/templates/agent-workflows.js';
import { parseJsoncObject } from '@/core/vs/json.js';
import { searchableMultiSelect } from '@/prompts/searchable-multi-select.js';

import { promptInitSelections } from './interactive-orchestrator.js';
import { buildInitPlan } from './plan-builder.js';
import { executeInitPlan } from './plan-executor.js';
import { renderFinalReport, renderPreExecutionSummary } from './plan-utils.js';
import type {
    ComboManifest,
    ConfigsStepResult,
    InitCommandRequest,
    InitCommandResponse,
    McpStepResult,
    PackageManifest,
    PackagesStepResult,
    SkillsStepResult,
    ToolsStepResult,
} from './types.js';

// ─── Package manifest helpers ─────────────────────────────────────────

import { resolvePackageRoot } from '@/core/runtime/package-root.js';

const execFileAsync = promisify(execFile);

// ─── Combo manifests helper ──────────────────────────────────────────

const readComboManifests = async (): Promise<(ComboManifest & { id: string })[]> => {
    return COMBOS;
};

const skillsDir = join(resolvePackageRoot(import.meta.url), 'assets/agents/skills');
const configsDir = join(resolvePackageRoot(import.meta.url), 'assets/templates/configs');

const readPackageManifests = async (): Promise<PackageManifest[]> => {
    return PACKAGES;
};

const isPackageInstalled = async (pkg: PackageManifest, projectDir: string): Promise<boolean> => {
    if (pkg.installer.kind === 'npm') {
        const { packageName, scope = 'global' } = pkg.installer;

        try {
            const args = ['list', packageName, '--depth=0'];

            if (scope === 'global') args.push('-g');

            await execFileAsync('npm', args, { shell: true, cwd: projectDir });

            return true;
        } catch {
            return false;
        }
    }

    return false;
};

const npmInstall = async (name: string, scope: 'global' | 'local', projectDir: string): Promise<boolean> => {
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

export const executeToolsStep = async (
    deps: ProgramDeps,
    projectDir: string,
    selectedValuesOverride?: string[],
): Promise<ToolsStepResult | null> => {
    const tools = getAllowedAgentTargets().flatMap((target) => (target.agent ? [target.agent] : []));
    if (!tools.length) {
        deps.stdout('  No installable agent tools found');

        return null;
    }

    let selectedValues: string[] = [];

    if (selectedValuesOverride) {
        const selected = await selectAllowedAgentTargets({
            automatic: false,
            emptyMessage: 'Select at least one tool',
            explicit: selectedValuesOverride.join(','),
            message: 'Select agent tools to initialize:',
        });
        selectedValues = selected.map((tool) => tool.value);
    } else {
        const choices = tools.map((t) => {
            const configured = t.skillsDir ? existsSync(join(projectDir, t.skillsDir)) : false;
            const detected = t.detectionPaths ? t.detectionPaths.some((p) => existsSync(join(projectDir, p))) : false;
            return {
                detected,
                configured,
                name: t.name,
                value: t.value,
            };
        });

        const selectCheckbox: (config: any) => Promise<string[]> = deps.prompts?.checkbox ?? searchableMultiSelect;
        selectedValues = await selectCheckbox({
            choices,
            message: 'Select agent tools to initialize:',
            validate: (selected: string[]) => {
                if (!selected.length) return 'Select at least one tool';

                return true;
            },
        });
    }

    if (!selectedValues.length) return null;

    const selectedTools = tools.filter((tool) => selectedValues.includes(tool.value));
    return { selectedTools };
};

export const executePackagesStep = async (
    deps: ProgramDeps,
    projectDir: string,
    selectedNamesOverride?: string[],
): Promise<PackagesStepResult | null> => {
    const manifests = await readPackageManifests();
    if (manifests.length === 0) {
        deps.stdout('  No packages available');

        return null;
    }

    let selectedNames: string[] = [];

    if (selectedNamesOverride) {
        for (const name of selectedNamesOverride) {
            const found = manifests.find((m) => m.id === name);
            if (!found) {
                throw new Error(`Package '${name}' not found in assets/packages`);
            }
        }

        selectedNames = selectedNamesOverride;
    } else {
        const choices = await Promise.all(
            manifests.map(async (pkg) => {
                const configured = await isPackageInstalled(pkg, projectDir);
                return {
                    configured,
                    value: pkg.id,
                    name: pkg.description ? `${pkg.id} — ${pkg.description}` : pkg.id,
                };
            }),
        );

        const selectCheckbox: (config: any) => Promise<string[]> = deps.prompts?.checkbox ?? searchableMultiSelect;
        selectedNames = await selectCheckbox({
            choices,
            message: 'Select packages to install:',
        });
    }

    if (selectedNames.length === 0) return null;

    return { installedPackages: selectedNames };
};

export const executeSkillsStep = async (
    deps: ProgramDeps,
    projectDir: string,
    selectedTools: ToolsStepResult['selectedTools'],
    selectedSkillNamesOverride?: string[],
): Promise<SkillsStepResult | null> => {
    if (!existsSync(skillsDir)) {
        deps.stdout('  No skills available');

        return null;
    }

    const entries = await readdir(skillsDir);
    const skillNames: string[] = [];

    for (const name of entries) {
        const fullPath = join(skillsDir, name);

        try {
            const s = await stat(fullPath);
            if (s.isDirectory()) skillNames.push(name);
        } catch {
            // skip unreadable entries
        }
    }

    if (skillNames.length === 0) {
        deps.stdout('  No skills available');

        return null;
    }

    let selectedSkillNames: string[] = [];

    if (selectedSkillNamesOverride) {
        for (const name of selectedSkillNamesOverride) {
            if (!skillNames.includes(name)) {
                throw new Error(`Skill '${name}' not found in assets/skills`);
            }
        }

        selectedSkillNames = selectedSkillNamesOverride;
    } else {
        const choices = skillNames.map((name) => {
            let configured = false;

            for (const tool of selectedTools) {
                if (tool.skillsDir && existsSync(join(projectDir, tool.skillsDir, 'skills', name))) {
                    configured = true;
                    break;
                }
            }

            return {
                name,
                configured,
                value: name,
            };
        });

        const selectCheckbox: (config: any) => Promise<string[]> = deps.prompts?.checkbox ?? searchableMultiSelect;
        selectedSkillNames = await selectCheckbox({
            choices,
            message: 'Select skills to install:',
        });
    }

    if (selectedSkillNames.length === 0) return null;

    return { installedSkills: selectedSkillNames };
};

export const executeConfigsStep = async (
    deps: ProgramDeps,
    projectDir: string,
    selectedConfigNamesOverride?: string[],
): Promise<ConfigsStepResult | null> => {
    if (Object.keys(CONFIGS).length === 0) {
        deps.stdout('  No config templates available');

        return null;
    }

    try {
        let selectedConfigNames: string[] = [];

        if (selectedConfigNamesOverride) {
            for (const name of selectedConfigNamesOverride) {
                if (!CONFIGS[name]) {
                    throw new Error(`Config template '${name}' not found in assets/configs`);
                }
            }

            selectedConfigNames = selectedConfigNamesOverride;
        } else {
            const choices = Object.entries(CONFIGS).map(([name, config]) => {
                const alreadyExists = existsSync(join(projectDir, name));
                return {
                    value: name,
                    configured: alreadyExists,
                    name: config.description ? `${name} — ${config.description}` : name,
                };
            });

            const selectCheckbox: (config: any) => Promise<string[]> = deps.prompts?.checkbox ?? searchableMultiSelect;
            selectedConfigNames = await selectCheckbox({
                choices,
                message: 'Select configuration templates to copy:',
            });
        }

        if (!selectedConfigNames?.length) return null;

        return { selectedConfigs: selectedConfigNames };
    } catch {
        deps.stdout('  Failed to read configuration templates');

        return null;
    }
};

export const executeInitCommand = async (originalDeps: ProgramDeps, request: InitCommandRequest): Promise<InitCommandResponse | null> => {
    try {
        const isJson = request.json ?? false;
        const deps = {
            ...originalDeps,
            stdout: isJson ? () => {} : originalDeps.stdout,
        };
        const projectDir = resolveProjectDir(deps, request.path);
        assertProjectDirectory(projectDir);

        const options = request.options;

        const selections = await promptInitSelections(deps, {
            explicitCombo: options.combo,
            explicitSkills: options.skills,
            explicitPackages: options.packages,
            explicitTools: options.tools || options.tool || options.ide || options.target,
        });
        if (!selections) {
            deps.stdout('\nInitialization cancelled. No changes were made.');

            return null;
        }

        const ignoreTargets = await selectIgnoreTargets(deps);

        const plan = await buildInitPlan({
            projectDir,
            selections,
        });

        if (!isJson) {
            const summaryText = renderPreExecutionSummary(plan);
            deps.stdout(`\n${summaryText}\n`);
        }

        if (deps.prompts?.checkbox) {
            const confirmFn = deps.prompts?.confirm ?? confirm;
            const proceed = await confirmFn({
                default: true,
                message: 'Proceed with the above initialization plan?',
            });
            if (!proceed) {
                deps.stdout('\nInitialization cancelled. No changes were made.');

                return null;
            }
        }

        if (!isJson) {
            deps.stdout('\nExecuting initialization plan...');
        }

        const result = await executeInitPlan({
            deps,
            plan,
            noIgnore: options.noIgnore,
        });

        await writeIgnoreTemplates(projectDir, ignoreTargets);

        if (!isJson) {
            const reportText = renderFinalReport(result);
            deps.stdout(`\n${reportText}\n`);
        }

        const installedPackages = result.results
            .filter((r) => r.item.category === 'package' && ['installed', 'overwritten'].includes(r.status))
            .map((r) => r.item.name);
        const installedSkills = result.results
            .filter((r) => r.item.category === 'skill' && ['installed', 'overwritten'].includes(r.status))
            .map((r) => r.item.name);
        const selectedConfigs = result.results
            .filter((r) => r.item.category === 'config' && ['installed', 'overwritten'].includes(r.status))
            .map((r) => r.item.name);
        const selectedMcps = result.results
            .filter((r) => r.item.category === 'mcp' && ['installed', 'overwritten'].includes(r.status))
            .map((r) => r.item.name);
        return {
            projectDir,
            mcpStep: { selectedMcps },
            skillsStep: { installedSkills },
            configsStep: { selectedConfigs },
            packagesStep: { installedPackages },
            toolsStep: {
                selectedTools: getAllowedAgentTargets()
                    .filter((t) => plan.selectedTools.includes(t.id))
                    .map((t) => t.agent!)
                    .filter(Boolean),
            },
        };
    } catch (error: any) {
        if (error?.name === 'ExitPromptError' || error?.message?.includes('force closed')) {
            originalDeps.stdout('\nInitialization cancelled (SIGINT).');

            return null;
        }

        if (request.json) {
            printJson({ success: false, error: error instanceof Error ? error.message : String(error) }, originalDeps.stdout);

            return null;
        }

        throw error;
    }
};

export const printInitResult = (deps: ProgramDeps, parentJson: boolean, result: InitCommandResponse): void => {
    if (parentJson) {
        printJson(
            {
                mcps: result.mcpStep?.selectedMcps,
                skills: result.skillsStep?.installedSkills,
                configs: result.configsStep?.selectedConfigs,
                packages: result.packagesStep?.installedPackages,
                tools: result.toolsStep?.selectedTools.map((t) => t.value),
            },
            deps.stdout,
        );

        return;
    }

    deps.stdout('\nInit complete!');

    if (result.toolsStep) {
        deps.stdout(`  Tools: ${result.toolsStep.selectedTools.map((t) => t.name).join(', ')}`);
    }

    if (result.packagesStep && result.packagesStep.installedPackages.length > 0) {
        deps.stdout(`  Packages: ${result.packagesStep.installedPackages.join(', ')}`);
    }

    if (result.skillsStep && result.skillsStep.installedSkills.length > 0) {
        deps.stdout(`  Skills: ${result.skillsStep.installedSkills.join(', ')}`);
    }

    if (result.configsStep && result.configsStep.selectedConfigs.length > 0) {
        deps.stdout(`  Configs: ${result.configsStep.selectedConfigs.join(', ')}`);
    }

    if (result.mcpStep && result.mcpStep.selectedMcps.length > 0) {
        deps.stdout(`  MCPs: ${result.mcpStep.selectedMcps.join(', ')}`);
    }

    const projectDir = result.projectDir;
    if (projectDir) {
        const activeTools = getAllowedAgentTargets()
            .flatMap((target) => (target.agent ? [target.agent] : []))
            .filter((t) => t.skillsDir && existsSync(join(projectDir, t.skillsDir)));
        if (activeTools.length > 0) {
            deps.stdout('\n==================================================');
            deps.stdout('                READINESS REPORT');
            deps.stdout('==================================================');

            const SDLC_SKILL_NAMES = [
                'only-one-idea',
                'only-one-plan',
                'only-one-apply',
                'only-one-debug',
                'only-one-review',
                'only-one-conflict',
                'only-one-pr-git',
                'only-one-clean',
                'only-one-flash',
            ];
            const workflows = SKILLS.filter((s) => SDLC_SKILL_NAMES.includes(s.name)).map((wf) => {
                const mcpId = wf.requiredMcps?.[0];
                let secretKey: string | undefined;
                let usageNote: string | undefined;

                if (mcpId === 'github') secretKey = 'GITHUB_PERSONAL_ACCESS_TOKEN';

                return {
                    mcpId,
                    secretKey,
                    usageNote,
                    id: wf.name,
                };
            });

            for (const workflow of workflows) {
                const commandPaths = activeTools.map((tool) => {
                    const adapter = CommandAdapterRegistry.get(tool.value);
                    return adapter ? join(projectDir, normalizeStructureCommandPath(adapter.getFilePath(workflow.id), workflow.id)) : '';
                });
                if (!commandPaths.some((path) => path && existsSync(path))) continue;

                deps.stdout(`\n  ${workflow.id} workflow:`);

                const isCommandReady = commandPaths.every((path) => path && existsSync(path));
                deps.stdout(`    - Command (${workflow.id}): ${isCommandReady ? 'Ready' : 'Not configured'}`);

                if (workflow.mcpId) {
                    const configuredIdes: string[] = [];
                    const incompleteIdes: { path: string; name: string }[] = [];

                    for (const adapter of [cursorMcpAdapter, antigravityMcpAdapter]) {
                        try {
                            const path = adapter.getConfigPath(homedir(), process.platform);
                            if (existsSync(path)) {
                                const config: any = parseJsoncObject(readFileSync(path, 'utf8'));
                                const mcpConfig: any = config?.mcpServers?.[workflow.mcpId];
                                if (mcpConfig) {
                                    configuredIdes.push(adapter.name);

                                    if (workflow.secretKey) {
                                        const credentialValue = mcpConfig.env?.[workflow.secretKey];
                                        if (credentialValue === undefined || credentialValue === '') {
                                            incompleteIdes.push({ path, name: adapter.name });
                                        }
                                    }
                                }
                            }
                        } catch {}
                    }

                    if (configuredIdes.length > 0) {
                        deps.stdout(`    - MCP Server (${workflow.mcpId}): Configured in ${configuredIdes.join(', ')}`);

                        if (workflow.secretKey) {
                            if (incompleteIdes.length > 0) {
                                deps.stdout(`    - Credentials: Setup incomplete`);

                                for (const ide of incompleteIdes) {
                                    deps.stdout(`      ⚠️ ${ide.name}: ${ide.path} -> ${workflow.secretKey} requires manual editing`);
                                }
                            } else {
                                deps.stdout(`    - Credentials: Ready`);
                            }
                        } else if (workflow.usageNote) {
                            deps.stdout(`    - Usage Note: ${workflow.usageNote}`);
                        }
                    } else {
                        deps.stdout(`    - MCP Server (${workflow.mcpId}): Not configured`);
                    }
                }
            }

            deps.stdout('\n==================================================');
        }
    }
};
