import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import { COMBOS } from '../../assets/agents/combos/index.js';
import { SKILLS } from '../../assets/agents/skills/index.js';
import { scaffoldLinterRule } from '../../assets/agents/skills/only-one-evolve/scripts/scaffold-linter-rule.js';

const tempDirs: string[] = [];

afterEach(async () => {
    while (tempDirs.length > 0) {
        const dir = tempDirs.pop();

        if (dir) await fs.rm(dir, { recursive: true, force: true });
    }
});

describe('ESLint Skills & Rule Authoring Contract', () => {
    it('registers only-one-eslint-rule in SKILLS and only-one-setup combo with standalone ESM template', async () => {
        const skill = SKILLS.find((s) => s.name === 'only-one-eslint-rule');
        expect(skill).toBeDefined();
        expect(skill?.sourceType).toBe('local');

        const setupCombo = COMBOS.find((c) => c.id === 'only-one-setup');
        expect(setupCombo?.skills).toContain('only-one-eslint-rule');

        const skillDoc = await fs.readFile(path.resolve('assets/agents/skills/only-one-eslint-rule/SKILL.md'), 'utf-8');
        expect(skillDoc).toContain('name: only-one-eslint-rule');
        expect(skillDoc).toContain('custom');
        expect(skillDoc).toContain('tests');

        const template = await fs.readFile(path.resolve('assets/agents/skills/only-one-eslint-rule/assets/rule-template.js'), 'utf-8');
        expect(template).toContain('export const ');
        expect(template).toContain('export default ');
    });

    it('aligns only-one-eslint-setup, proposal template, and scaffold-linter-rule with 6 CLI groups and custom', async () => {
        const setupDoc = await fs.readFile(path.resolve('assets/agents/skills/only-one-eslint-setup/SKILL.md'), 'utf-8');
        expect(setupDoc).toContain('tests');
        expect(setupDoc).toContain('custom');
        expect(setupDoc).toContain('untrackedLocalRules');

        const proposalTpl = await fs.readFile(
            path.resolve('assets/agents/skills/only-one-clean/assets/eslint-rule-proposal-template.md'),
            'utf-8',
        );
        expect(proposalTpl).toContain('tests');
        expect(proposalTpl).toContain('custom');

        const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'only-one-scaffold-rule-'));
        tempDirs.push(tmpDir);
        const outPath = await scaffoldLinterRule({
            ruleSlug: 'sample-test-rule',
            description: 'Sample test stack rule',
            astNode: 'CallExpression',
            stack: 'tests',
            targetDir: tmpDir,
        });
        expect(outPath.replace(/\\/g, '/')).toContain('/tests/sample-test-rule.js');
        await expect(fs.access(outPath)).resolves.toBeUndefined();
    });

    it('enforces deep src filtering, 3-folder layout, import-only config, and 100% error audit in only-one-eslint-setup', async () => {
        const setupDoc = await fs.readFile(path.resolve('assets/agents/skills/only-one-eslint-setup/SKILL.md'), 'utf-8');
        expect(setupDoc).toContain('eslint-rules/presets/');
        expect(setupDoc).toContain('eslint-rules/rules/');
        expect(setupDoc).toContain('eslint-rules/custom/');
        expect(setupDoc).toContain('missingPresetPlugins');
        expect(setupDoc).toContain('import-only');
        expect(setupDoc).toContain('src/');
        expect(setupDoc).not.toContain('<warn|error>');
        expect(setupDoc).not.toContain('--severity <warn|error>');

        const setupSkill = SKILLS.find((s) => s.name === 'only-one-eslint-setup');
        expect(setupSkill?.version).not.toBe('0.0.2');
    });

    it('enforces Config-First Gate, SSOT merge, zero warn, and separated presets vs rules in only-one-eslint-rule', async () => {
        const ruleDoc = await fs.readFile(path.resolve('assets/agents/skills/only-one-eslint-rule/SKILL.md'), 'utf-8');
        expect(ruleDoc).toContain('Config-First');
        expect(ruleDoc).toContain('presets/<stack>.js');
        expect(ruleDoc).toContain('eslint-rules/custom/index.mjs');
        expect(ruleDoc).toContain('SSOT');
        expect(ruleDoc).not.toContain('<error|warn>');
        expect(ruleDoc).not.toContain('register in `manifest.json`, `index.js`, `presets/index.js`');

        const ruleSkill = SKILLS.find((s) => s.name === 'only-one-eslint-rule');
        expect(ruleSkill?.version).not.toBe('0.0.1');
    });
});
