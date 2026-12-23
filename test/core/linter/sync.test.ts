import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import { readInstalledLockfile, recordInstalledAssetsBatch } from '@/core/assets/lockfile.js';
import { applyLinterSync, detectProjectStacks, inspectLinterSync } from '@/core/linter/sync.js';

const tempDirs: string[] = [];

async function createTempProject(pkg: Record<string, unknown>): Promise<string> {
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'only-one-linter-'));
    tempDirs.push(dir);
    await fs.writeFile(path.join(dir, 'package.json'), JSON.stringify(pkg, null, 2), 'utf-8');

    return dir;
}

afterEach(async () => {
    while (tempDirs.length > 0) {
        const dir = tempDirs.pop();

        if (dir) await fs.rm(dir, { force: true, recursive: true });
    }
});

describe('Linter Sync Engine', () => {
    it('detects semantic + reactjs + nextjs stacks and TypeScript parser availability', async () => {
        const dir = await createTempProject({
            dependencies: { next: '^15.0.0', react: '^19.0.0' },
            devDependencies: { typescript: '^5.0.0', 'typescript-eslint': '^8.0.0' },
        });

        const detected = await detectProjectStacks(dir);
        expect(detected.stacks).toEqual(['architecture', 'clean-code', 'imports', 'typescript', 'reactjs', 'nextjs']);
        expect(detected.hasTypeScriptParser).toBe(true);
        expect(detected.parserWarning).toBeUndefined();
    });

    it('emits eslintWarning and parserWarning when eslint or typescript-eslint is missing', async () => {
        const dir = await createTempProject({
            dependencies: { '@nestjs/core': '^11.0.0' },
            devDependencies: { eslint: '^8.57.0', typescript: '^5.0.0' },
        });

        const proposal = await inspectLinterSync(dir);
        expect(proposal.detectedStacks).toEqual(['architecture', 'clean-code', 'imports', 'typescript', 'nestjs']);
        expect(proposal.hasEslint).toBe(true);
        expect(proposal.eslintVersion).toBe('^8.57.0');
        expect(proposal.eslintWarning).toContain('ESLint v9');
        expect(proposal.hasTypeScriptParser).toBe(false);
        expect(proposal.parserWarning).toContain('typescript-eslint');
    });

    it('copies grouped stack folders, writes standalone config, and records lockfile', async () => {
        const dir = await createTempProject({
            dependencies: { '@nestjs/core': '^11.0.0' },
            devDependencies: { 'typescript-eslint': '^8.0.0' },
        });

        const result = await applyLinterSync(dir, { severity: 'error', stacks: ['clean-code', 'imports', 'nestjs'] });
        expect(result.copiedFiles.some((f) => f.includes('rules/clean-code/async-safety.js'))).toBe(true);
        expect(result.copiedFiles.some((f) => f.includes('rules/nestjs/layer-boundaries.js'))).toBe(true);
        expect(result.copiedFiles.some((f) => f.includes('presets/clean-code.js'))).toBe(true);
        expect(result.copiedFiles.some((f) => f.includes('presets/nestjs.js'))).toBe(true);
        expect(result.copiedFiles.some((f) => f.includes('ignores/global.js'))).toBe(true);
        expect(result.copiedFiles.some((f) => f.includes('ignores/nestjs.js'))).toBe(true);
        expect(result.copiedFiles.some((f) => f.includes('ignores/nextjs.js'))).toBe(false);
        expect(result.copiedFiles.some((f) => f.includes('rules/nextjs/'))).toBe(false);

        const configContent = await fs.readFile(path.join(dir, 'eslint-rules', 'only-one-rule', 'only-one.config.mjs'), 'utf-8');
        expect(configContent).toContain("'only-one/layer-boundaries': 'error'");
        expect(configContent).toContain("'only-one/async-safety': 'error'");
        expect(configContent).toContain('noInlineConfig: true');
        expect(configContent).toContain('js.configs.recommended');
        expect(configContent).toContain('...tseslint.configs.recommended');
        expect(configContent).toContain("import cleanCodePreset from './presets/clean-code.js';");
        expect(configContent).toContain("import nestjsPreset from './presets/nestjs.js';");
        expect(configContent).toContain("import globalIgnores from './ignores/global.js';");
        expect(configContent).toContain("import nestjsIgnores from './ignores/nestjs.js';");
        expect(configContent).toContain('...(nestjsPreset.scopedConfigs ?? []),');
        expect(configContent).not.toContain("'dist/**',");
        expect(result.proposal.missingPresetPlugins.some((p) => p.preset === 'nestjs')).toBe(true);

        const lockfile = await readInstalledLockfile(dir);
        expect(lockfile.installed.linter?.['nestjs/layer-boundaries']?.version).toBe('1.0.0');
        expect(lockfile.installed.linter?.['presets/clean-code']?.version).toBeDefined();
        expect(lockfile.installed.linter?.['presets/nestjs']?.version).toBeDefined();
        expect(lockfile.installed.linter?.['ignores/global']?.version).toBe('1.0.0');
        expect(lockfile.installed.linter?.['ignores/nestjs']?.version).toBe('1.0.0');
    });

    it('prunes orphaned linter rules from disk and lockfile when prune is enabled', async () => {
        const dir = await createTempProject({ dependencies: { '@nestjs/core': '^11.0.0' } });
        await applyLinterSync(dir, { severity: 'warn', stacks: ['clean-code', 'nestjs'] });

        const res = await applyLinterSync(dir, { prune: true, stacks: ['clean-code'] });
        expect(res.prunedIds).toContain('nestjs/layer-boundaries');

        const lockfile = await readInstalledLockfile(dir);
        expect(lockfile.installed.linter?.['nestjs/layer-boundaries']).toBeUndefined();
    });

    it('auto-detects tests without jest for vitest repos and detects design-system for antd/tailwind', async () => {
        const dir = await createTempProject({
            dependencies: { antd: '^5.0.0', react: '^19.0.0' },
            devDependencies: { vitest: '^3.0.0', typescript: '^5.0.0', 'typescript-eslint': '^8.0.0' },
        });

        const detected = await detectProjectStacks(dir);
        expect(detected.stacks).toEqual(['architecture', 'clean-code', 'imports', 'typescript', 'reactjs', 'tests', 'design-system']);
        expect(detected.stacks).not.toContain('jest');
        expect(detected.stacks).not.toContain('nextjs');

        const result = await applyLinterSync(dir, { stacks: ['tests', 'design-system'] });
        expect(result.copiedFiles.some((f) => f.includes('rules/tests/no-trivial-assertions.js'))).toBe(true);
        expect(result.copiedFiles.some((f) => f.includes('rules/tests/tests-folder-layout.js'))).toBe(true);
    });

    it('reports untracked local rules in eslint-rules/ and flags custom/ membership', async () => {
        const dir = await createTempProject({ dependencies: { next: '^15.0.0' } });
        await fs.mkdir(path.join(dir, 'eslint-rules', 'project'), { recursive: true });
        await fs.mkdir(path.join(dir, 'eslint-rules', 'custom'), { recursive: true });
        await fs.writeFile(path.join(dir, 'eslint-rules', 'project', 'legacy-rule.js'), 'export default {};', 'utf-8');
        await fs.writeFile(path.join(dir, 'eslint-rules', 'custom', 'biz-rule.js'), 'export default {};', 'utf-8');

        const proposal = await inspectLinterSync(dir);
        expect(proposal.hasCustomConfig).toBe(false);
        expect(proposal.untrackedLocalRules).toEqual([
            { inCustomDir: true, basename: 'biz-rule.js', relativePath: 'eslint-rules/custom/biz-rule.js' },
            { inCustomDir: false, basename: 'legacy-rule.js', relativePath: 'eslint-rules/project/legacy-rule.js' },
        ]);
    });

    it('scaffolds empty custom.config.mjs once and never overwrites existing custom config', async () => {
        const dir = await createTempProject({ devDependencies: { typescript: '^5.0.0' } });

        const first = await applyLinterSync(dir, { stacks: ['clean-code'] });
        expect(first.customConfigCreated).toBe(true);
        expect(first.customConfigPath).toContain(path.join('eslint-rules', 'custom', 'custom.config.mjs'));

        const customMarker = '// user-owned custom rules config\nexport default [];\n';
        await fs.writeFile(first.customConfigPath, customMarker, 'utf-8');

        const second = await applyLinterSync(dir, { stacks: ['clean-code'] });
        expect(second.customConfigCreated).toBe(false);
        const preserved = await fs.readFile(first.customConfigPath, 'utf-8');
        expect(preserved).toBe(customMarker);
    });

    it('never prunes files or lockfile entries inside eslint-rules/custom/ when prune is enabled', async () => {
        const dir = await createTempProject({ devDependencies: { typescript: '^5.0.0' } });
        const customRulePath = path.join(dir, 'eslint-rules', 'custom', 'biz-only.js');
        await fs.mkdir(path.dirname(customRulePath), { recursive: true });
        await fs.writeFile(customRulePath, 'export default {};', 'utf-8');
        await recordInstalledAssetsBatch(
            dir,
            [{ type: 'linter', version: '1.0.0', id: 'custom/biz-only', files: ['eslint-rules/custom/biz-only.js'] }],
            false,
        );

        const res = await applyLinterSync(dir, { prune: true, stacks: ['clean-code'] });
        expect(res.prunedIds).not.toContain('custom/biz-only');
        await expect(fs.access(customRulePath)).resolves.toBeUndefined();
    });

    it('reports ADD, KEEP, UPDATE (content drift), and DELETE on presetItems without leaking into items', async () => {
        const dir = await createTempProject({
            dependencies: { '@nestjs/core': '^11.0.0' },
            devDependencies: { typescript: '^5.0.0' },
        });

        const beforeInstall = await inspectLinterSync(dir, { stacks: ['clean-code', 'nestjs'] });
        expect(beforeInstall.presetItems.find((p) => p.id === 'presets/clean-code')?.action).toBe('ADD');

        await applyLinterSync(dir, { stacks: ['clean-code', 'nestjs'] });
        const afterInstall = await inspectLinterSync(dir, { stacks: ['clean-code', 'nestjs'] });
        const cleanPreset = afterInstall.presetItems.find((p) => p.id === 'presets/clean-code');
        expect(cleanPreset?.action).toBe('KEEP');
        expect(cleanPreset?.installedVersion).toBe(cleanPreset?.version);

        const presetPath = path.join(dir, 'eslint-rules', 'only-one-rule', 'presets', 'clean-code.js');
        await fs.appendFile(presetPath, '\n// stale preset drift\n', 'utf-8');
        const afterDrift = await inspectLinterSync(dir, { stacks: ['clean-code', 'nestjs'] });
        const driftedPreset = afterDrift.presetItems.find((p) => p.id === 'presets/clean-code');
        expect(driftedPreset?.action).toBe('UPDATE');
        expect(driftedPreset?.contentChanged).toBe(true);
        expect(driftedPreset?.installedVersion).toBe(driftedPreset?.version);

        const orphanProposal = await inspectLinterSync(dir, { stacks: ['clean-code'] });
        expect(orphanProposal.presetItems.find((p) => p.id === 'presets/nestjs')?.action).toBe('DELETE');
        expect(orphanProposal.items.some((item) => item.id.startsWith('presets/'))).toBe(false);

        const pruned = await applyLinterSync(dir, { prune: true, stacks: ['clean-code'] });
        expect(pruned.prunedIds).toContain('presets/nestjs');
        const lockfile = await readInstalledLockfile(dir);
        expect(lockfile.installed.linter?.['presets/nestjs']).toBeUndefined();
        await expect(fs.access(path.join(dir, 'eslint-rules', 'only-one-rule', 'presets', 'nestjs.js'))).rejects.toThrow();
    });

    it('reports ADD, KEEP, UPDATE (content drift), and DELETE on ignoreItems without leaking into items', async () => {
        const dir = await createTempProject({
            dependencies: { '@nestjs/core': '^11.0.0' },
            devDependencies: { typescript: '^5.0.0' },
        });

        const beforeInstall = await inspectLinterSync(dir, { stacks: ['clean-code', 'nestjs'] });
        expect(beforeInstall.ignoreItems.find((i) => i.id === 'ignores/global')?.action).toBe('ADD');
        expect(beforeInstall.ignoreItems.find((i) => i.id === 'ignores/nestjs')?.action).toBe('ADD');

        await applyLinterSync(dir, { stacks: ['clean-code', 'nestjs'] });
        const afterInstall = await inspectLinterSync(dir, { stacks: ['clean-code', 'nestjs'] });
        const globalIgnore = afterInstall.ignoreItems.find((i) => i.id === 'ignores/global');
        expect(globalIgnore?.action).toBe('KEEP');
        expect(globalIgnore?.installedVersion).toBe(globalIgnore?.version);

        const ignorePath = path.join(dir, 'eslint-rules', 'only-one-rule', 'ignores', 'global.js');
        await fs.appendFile(ignorePath, '\n// stale ignore drift\n', 'utf-8');
        const afterDrift = await inspectLinterSync(dir, { stacks: ['clean-code', 'nestjs'] });
        const driftedIgnore = afterDrift.ignoreItems.find((i) => i.id === 'ignores/global');
        expect(driftedIgnore?.action).toBe('UPDATE');
        expect(driftedIgnore?.contentChanged).toBe(true);
        expect(driftedIgnore?.installedVersion).toBe(driftedIgnore?.version);

        const orphanProposal = await inspectLinterSync(dir, { stacks: ['clean-code'] });
        expect(orphanProposal.ignoreItems.find((i) => i.id === 'ignores/nestjs')?.action).toBe('DELETE');
        expect(orphanProposal.items.some((item) => item.id.startsWith('ignores/'))).toBe(false);

        const pruned = await applyLinterSync(dir, { prune: true, stacks: ['clean-code'] });
        expect(pruned.prunedIds).toContain('ignores/nestjs');
        const lockfile = await readInstalledLockfile(dir);
        expect(lockfile.installed.linter?.['ignores/nestjs']).toBeUndefined();
        await expect(fs.access(path.join(dir, 'eslint-rules', 'only-one-rule', 'ignores', 'nestjs.js'))).rejects.toThrow();
    });
});
