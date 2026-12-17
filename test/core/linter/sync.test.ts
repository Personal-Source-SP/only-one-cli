import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import { readInstalledLockfile } from '@/core/assets/lockfile.js';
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

        if (dir) await fs.rm(dir, { recursive: true, force: true });
    }
});

describe('Linter Sync Engine', () => {
    it('detects global + nextjs stacks and TypeScript parser availability', async () => {
        const dir = await createTempProject({
            dependencies: { next: '^15.0.0', react: '^19.0.0' },
            devDependencies: { typescript: '^5.0.0', 'typescript-eslint': '^8.0.0' },
        });

        const detected = await detectProjectStacks(dir);
        expect(detected.stacks).toEqual(['global', 'nextjs']);
        expect(detected.hasTypeScriptParser).toBe(true);
        expect(detected.parserWarning).toBeUndefined();
    });

    it('emits eslintWarning and parserWarning when eslint or typescript-eslint is missing', async () => {
        const dir = await createTempProject({
            dependencies: { '@nestjs/core': '^11.0.0' },
            devDependencies: { typescript: '^5.0.0', eslint: '^8.57.0' },
        });

        const proposal = await inspectLinterSync(dir);
        expect(proposal.detectedStacks).toEqual(['global', 'nestjs']);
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

        const result = await applyLinterSync(dir, { stacks: ['global', 'nestjs'], severity: 'warn' });
        expect(result.copiedFiles.some((f) => f.includes('global/async-safety.js'))).toBe(true);
        expect(result.copiedFiles.some((f) => f.includes('nestjs/no-db-in-controller.js'))).toBe(true);
        expect(result.copiedFiles.some((f) => f.includes('nextjs/'))).toBe(false);

        const configContent = await fs.readFile(path.join(dir, 'eslint-rules', 'only-one.config.mjs'), 'utf-8');
        expect(configContent).toContain("'only-one/no-db-in-controller': 'warn'");

        const lockfile = await readInstalledLockfile(dir);
        expect(lockfile.installed.linter?.['nestjs/no-db-in-controller']?.version).toBe('1.0.0');
    });

    it('prunes orphaned linter rules from disk and lockfile when prune is enabled', async () => {
        const dir = await createTempProject({ dependencies: { '@nestjs/core': '^11.0.0' } });
        await applyLinterSync(dir, { stacks: ['global', 'nestjs'], severity: 'warn' });

        // Simulate obsolete rule no longer selected when switching to global-only with prune
        const res = await applyLinterSync(dir, { stacks: ['global'], prune: true });
        expect(res.prunedIds).toContain('nestjs/no-db-in-controller');

        const lockfile = await readInstalledLockfile(dir);
        expect(lockfile.installed.linter?.['nestjs/no-db-in-controller']).toBeUndefined();
    });

    it('auto-detects and syncs tests stack when vitest or jest is present', async () => {
        const dir = await createTempProject({
            devDependencies: { vitest: '^3.0.0', typescript: '^5.0.0', 'typescript-eslint': '^8.0.0' },
        });

        const detected = await detectProjectStacks(dir);
        expect(detected.stacks).toEqual(['global', 'tests']);

        const result = await applyLinterSync(dir, { stacks: ['global', 'tests'] });
        expect(result.copiedFiles.some((f) => f.includes('tests/no-trivial-assertions.js'))).toBe(true);
        expect(result.copiedFiles.some((f) => f.includes('tests/tests-folder-layout.js'))).toBe(true);
    });
});
