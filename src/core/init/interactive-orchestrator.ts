import { CONFIGS } from '@assets/configs/index.js';
import { PACKAGES } from '@assets/packages/index.js';
import { RULES } from '@assets/rules/index.js';
import { SKILLS } from '@assets/skills/index.js';
import { select } from '@inquirer/prompts';

import type { ProgramDeps } from '@/cli/deps.js';
import { readComboManifests } from '@/core/combo/index.js';
import { readMcpManifests } from '@/core/mcp/registry.js';
import { selectAllowedAgentTargets } from '@/core/target-selection/wrappers.js';

export interface InitSelectionInputs {
    mcps: string[];
    skills: string[];
    configs: string[];
    packages: string[];
    selectedTools: string[];
    mode: 'combo' | 'custom';
    rulesPerAgent: Record<string, string[]>;
    comboId?: string;
    overwrite?: boolean;
}

export async function promptInitSelections(
    deps: ProgramDeps,
    options: {
        explicitTools?: string;
        explicitCombo?: string;
        explicitSkills?: string;
        explicitPackages?: string;
    },
): Promise<InitSelectionInputs> {
    const targetTools = await selectAllowedAgentTargets({
        prompts: deps.prompts,
        explicit: options.explicitTools,
        message: 'Select target IDEs/Tools for setup:',
        emptyMessage: 'Select at least one target tool/IDE',
        automatic: !options.explicitTools && !deps.prompts?.checkbox,
    });
    const selectedTools = targetTools.map((t) => t.value);

    let mode: 'combo' | 'custom' = 'custom';
    let comboId = options.explicitCombo;

    if (options.explicitCombo) {
        mode = 'combo';
    } else if (deps.prompts?.checkbox) {
        const selectPrompt = (deps.prompts as any).select ?? select;
        mode = await selectPrompt({
            default: 'custom',
            message: 'Choose setup mode:',
            choices: [
                { value: 'combo', name: 'Combo (Predefined setup package)' },
                { value: 'custom', name: 'Custom (Select components step-by-step)' },
            ],
        });
    }

    if (mode === 'combo' && !comboId && deps.prompts?.checkbox) {
        const availableCombos = await readComboManifests();
        const selectPrompt = (deps.prompts as any).select ?? select;
        comboId = await selectPrompt({
            message: 'Select a predefined combo to install:',
            choices: availableCombos.map((c) => ({
                value: c.id,
                name: c.description ? `${c.name} — ${c.description}` : c.name,
            })),
        });
    }

    if (mode === 'combo') {
        return {
            comboId,
            mcps: [],
            skills: [],
            configs: [],
            packages: [],
            selectedTools,
            mode: 'combo',
            rulesPerAgent: {},
        };
    }

    let selectedPackages: string[] = options.explicitPackages ? options.explicitPackages.split(',').map((s) => s.trim()) : [];
    let selectedConfigs: string[] = [];
    let selectedMcps: string[] = [];
    let selectedSkills: string[] = options.explicitSkills ? options.explicitSkills.split(',').map((s) => s.trim()) : [];
    const rulesPerAgent: Record<string, string[]> = {};

    if (deps.prompts?.checkbox) {
        if (!options.explicitPackages) {
            selectedPackages = await deps.prompts.checkbox({
                message: 'Select packages to install (optional, empty to skip):',
                choices: PACKAGES.map((p) => ({ value: p.id, name: `${p.id} — ${p.description}` })),
            });
        }

        const configChoices = Object.values(CONFIGS).map((c) => ({ value: c.name, name: `${c.name} — ${c.description}` }));
        if (configChoices.length > 0) {
            selectedConfigs = await deps.prompts.checkbox({
                choices: configChoices,
                message: 'Select configuration templates to generate (optional, empty to skip):',
            });
        }

        const { manifests: mcpManifests } = await readMcpManifests();
        selectedMcps = await deps.prompts.checkbox({
            choices: mcpManifests.map((m) => ({ name: m.id, value: m.id })),
            message: 'Select MCP servers to configure (optional, empty to skip):',
        });

        if (!options.explicitSkills) {
            selectedSkills = await deps.prompts.checkbox({
                message: 'Select custom skills to add (optional, empty to skip):',
                choices: SKILLS.map((s) => ({ value: s.name, name: `${s.name} — ${s.description}` })),
            });
        }

        for (const toolId of selectedTools) {
            const compatibleRules = RULES.filter((r) => r.supportedTargets.includes(toolId as any));
            if (compatibleRules.length > 0) {
                rulesPerAgent[toolId] = await deps.prompts.checkbox({
                    message: `Select rules for ${toolId} (optional, empty to skip):`,
                    choices: compatibleRules.map((r) => ({ value: r.id, checked: true, name: `${r.id} — ${r.description}` })),
                });
            }
        }
    }

    return {
        selectedTools,
        rulesPerAgent,
        mode: 'custom',
        mcps: selectedMcps,
        skills: selectedSkills,
        configs: selectedConfigs,
        packages: selectedPackages,
    };
}
