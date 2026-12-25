import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { COMBOS } from '@assets/combos/index.js';
import { CONFIGS } from '@assets/configs/index.js';
import { MCPS } from '@assets/mcps/index.js';
import { PACKAGES } from '@assets/packages/index.js';
import { RULES } from '@assets/rules/index.js';
import { SKILLS } from '@assets/skills/index.js';
import { describe, expect, it } from 'vitest';

import {
    buildComboDependencyPlan,
    isComboAgentMatch,
    isComboScopeMatch,
    summarizeComboInstallation,
    validateComboManifestReferences,
} from '@/core/combo/index.js';
import { checkExistingSkills } from '@/core/skill/index.js';

describe('combo manifest preflight', () => {
    const registries = {
        configs: { 'config-a': { files: [], name: 'config-a' } },
        workflows: [{ description: '', name: 'workflow-a', requiredMcps: ['workflow-mcp'] }],
        skills: [
            { description: '', name: 'direct-skill' },
            { description: '', name: 'rule-skill' },
        ],
        packages: [{ id: 'direct-package', installer: { kind: 'npm' as const, packageName: 'direct-package' } }],
        mcps: [
            { id: 'direct-mcp', server: { command: 'echo' } },
            { id: 'rule-mcp', server: { command: 'echo' } },
            { id: 'workflow-mcp', server: { command: 'echo' } },
        ],
        rules: [
            {
                id: 'rule-a',
                supportedTargets: [],
                sourceFile: 'rule-a.md',
                requiredMcps: ['rule-mcp'],
                requiredSkills: ['rule-skill'],
                requiredPackages: ['direct-package'],
            },
        ],
    };

    it('rejects unknown component IDs with combo and field context', () => {
        expect(() =>
            validateComboManifestReferences([{ id: 'bad-flow', name: 'Bad flow', packages: ['missing-package'] }], registries),
        ).toThrow("Combo 'bad-flow' references unknown packages ID 'missing-package'");
    });

    it('does not infer skills from workflow metadata', () => {
        const plan = buildComboDependencyPlan({ id: 'flow', name: 'Flow', workflows: ['workflow-a'] }, registries);

        expect(plan.skills).toEqual([]);
    });

    it('deduplicates direct and transitive dependencies in declaration order', () => {
        expect(
            buildComboDependencyPlan(
                {
                    id: 'flow',
                    name: 'Flow',
                    rules: ['rule-a'],
                    mcps: ['direct-mcp'],
                    configs: ['config-a'],
                    skills: ['direct-skill'],
                    workflows: ['workflow-a'],
                    packages: ['direct-package'],
                },
                registries,
            ),
        ).toEqual({
            rules: ['rule-a'],
            configs: ['config-a'],
            workflows: ['workflow-a'],
            packages: ['direct-package'],
            skills: ['direct-skill', 'rule-skill'],
            mcps: ['direct-mcp', 'rule-mcp', 'workflow-mcp'],
        });
    });

    it('reports partial unless every applicable component exists', () => {
        expect(
            summarizeComboInstallation([
                { meta: {}, name: 'a', exists: true, type: 'config', id: 'config:a', label: 'Config a', status: 'installed' },
                { meta: {}, name: 'b', type: 'skill', exists: false, label: 'Skill b', status: 'missing', id: 'skill:cursor:b' },
            ]),
        ).toBe('partial');
    });

    it('reports installed only when every applicable component exists', () => {
        expect(
            summarizeComboInstallation([
                { meta: {}, name: 'a', exists: true, type: 'config', id: 'config:a', label: 'Config a', status: 'installed' },
                { meta: {}, name: 'b', type: 'mcp', exists: false, label: 'MCP b', id: 'mcp:qoder:b', status: 'not-applicable' },
            ]),
        ).toBe('installed');
    });
});

describe('prebuilt combo completeness', () => {
    const productionRegistries = {
        mcps: MCPS,
        rules: RULES,
        workflows: [],
        skills: SKILLS,
        configs: CONFIGS,
        packages: PACKAGES,
    };

    it('passes production registry preflight', () => {
        expect(() => validateComboManifestReferences(COMBOS, productionRegistries)).not.toThrow();
    });

    it('registers strictly 3 modular combos', () => {
        expect(COMBOS.map(({ id }) => id).sort()).toEqual(['backend-flow', 'frontend-flow', 'only-one-setup']);
        const combo = COMBOS.find(({ id }) => id === 'only-one-setup');
        expect(combo?.skills).toContain('i-have-adhd');
    });

    it.each([
        {
            stackMcps: [],
            comboId: 'frontend-flow',
            architectureRule: 'typescript-architecture',
            forbiddenSkill: 'only-one-nestjs-development',
            technologySkill: 'only-one-nextjs-development',
            expectedEccSkills: ['browser-qa', 'e2e-testing', 'react-performance'],
        },
        {
            stackMcps: [],
            comboId: 'backend-flow',
            architectureRule: 'typescript-architecture',
            forbiddenSkill: 'only-one-nextjs-development',
            technologySkill: 'only-one-nestjs-development',
            expectedEccSkills: ['database-migrations', 'postgres-patterns'],
        },
    ])('$comboId resolves complete stack mapping', ({ comboId, technologySkill, expectedEccSkills, architectureRule, forbiddenSkill }) => {
        const combo = COMBOS.find(({ id }) => id === comboId);
        expect(combo).toBeDefined();

        if (!combo) return;

        const plan = buildComboDependencyPlan(combo, productionRegistries);
        expect(plan.skills).toContain(technologySkill);
        expect(plan.skills).toEqual(expect.arrayContaining(expectedEccSkills));
        expect(plan.rules).toEqual(expect.arrayContaining([architectureRule]));
        expect(new Set(plan.skills).size).toBe(plan.skills.length);
        expect(new Set(plan.workflows).size).toBe(plan.workflows.length);
        expect(new Set(plan.mcps).size).toBe(plan.mcps.length);

        if (forbiddenSkill) expect(plan.skills).not.toContain(forbiddenSkill);

        for (const ruleId of plan.rules) {
            const rule = RULES.find(({ id }) => id === ruleId);
            expect(plan.skills).toEqual(expect.arrayContaining(rule?.requiredSkills ?? []));
            expect(plan.mcps).toEqual(expect.arrayContaining(rule?.requiredMcps ?? []));
        }
    });

    it('only-one-setup resolves all SDLC skills, agent-first setup/doctor skills, and 3 core MCP tools', () => {
        const combo = COMBOS.find(({ id }) => id === 'only-one-setup');
        expect(combo).toBeDefined();

        if (!combo) return;

        const plan = buildComboDependencyPlan(combo, productionRegistries);
        expect(plan.mcps).toEqual(['github', 'postgres', 'playwright-browser']);
        expect(plan.skills).toEqual(
            expect.arrayContaining([
                'only-one-pr-git',
                'only-one-idea',
                'only-one-plan',
                'only-one-setup',
                'only-one-note',
                'only-one-doctor',
                'search-first',
            ]),
        );

        for (const legacy of ['only-one-agent-setup', 'only-one-ide-setup', 'only-one-eslint-setup', 'only-one-herdr-setup']) {
            expect(plan.skills).not.toContain(legacy);
        }
    });

    it('contains no removed generic IDs', () => {
        const referencedIds = COMBOS.flatMap((combo) => [...(combo.skills ?? []), ...(combo.rules ?? [])]);
        expect(referencedIds).not.toContain('nextjs-development');
        expect(referencedIds).not.toContain('nestjs-development');
        expect(referencedIds).not.toContain('architecture-stack');
        expect(referencedIds).not.toContain('conversational-english-coaching');
        expect(referencedIds).not.toContain('english-learning-extraction');
        expect(referencedIds).not.toContain('performance-optimization');
    });
});

describe('combo component existence', () => {
    it('requires SKILL.md instead of treating an empty skill directory as installed', async () => {
        const projectDir = await mkdtemp(join(tmpdir(), 'combo-skill-exists-'));
        const tool = { name: 'Cursor', value: 'cursor', skillsDir: '.cursor' };
        const skillDir = join(projectDir, '.cursor', 'skills', 'grill-me');

        try {
            await mkdir(skillDir, { recursive: true });
            expect((await checkExistingSkills(projectDir, [tool], ['grill-me']))[0]?.exists).toBe(false);

            await writeFile(join(skillDir, 'SKILL.md'), '# Grill me\n');
            expect((await checkExistingSkills(projectDir, [tool], ['grill-me']))[0]?.exists).toBe(true);
        } finally {
            await rm(projectDir, { force: true, recursive: true });
        }
    });
});

describe('scope and agent compatibility predicates', () => {
    it('matches scope correctly across global and local modes', () => {
        expect(isComboScopeMatch({ id: 'a', name: 'A', version: '1', scope: 'global' }, true)).toBe(true);
        expect(isComboScopeMatch({ id: 'a', name: 'A', version: '1', scope: 'global' }, false)).toBe(false);
        expect(isComboScopeMatch({ id: 'b', name: 'B', version: '1', scope: 'project' }, false)).toBe(true);
        expect(isComboScopeMatch({ id: 'b', name: 'B', version: '1', scope: 'project' }, true)).toBe(false);
        expect(isComboScopeMatch({ id: 'c', name: 'C', version: '1', scope: 'both' }, true)).toBe(true);
        expect(isComboScopeMatch({ id: 'c', name: 'C', version: '1', scope: 'both' }, false)).toBe(true);
        expect(isComboScopeMatch({ id: 'd', name: 'D', version: '1' }, true)).toBe(true);
        expect(isComboScopeMatch({ id: 'd', name: 'D', version: '1' }, false)).toBe(true);
    });

    it('matches agent compatibility correctly', () => {
        const tool = { available: true, name: 'Antigravity', value: 'antigravity' };
        expect(isComboAgentMatch({ id: 'a', name: 'A', version: '1', supportedAgents: ['antigravity', 'cursor'] }, [tool])).toBe(true);
        expect(isComboAgentMatch({ id: 'b', name: 'B', version: '1', supportedAgents: ['cursor'] }, [tool])).toBe(false);
        expect(isComboAgentMatch({ id: 'c', name: 'C', version: '1', supportedAgents: ['*'] }, [tool])).toBe(true);
        expect(isComboAgentMatch({ id: 'd', name: 'D', version: '1' }, [tool])).toBe(true);
        expect(isComboAgentMatch({ id: 'e', name: 'E', version: '1', supportedAgents: ['antigravity'] }, [])).toBe(true);
    });
});
