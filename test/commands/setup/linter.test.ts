import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import type { ProgramDeps } from '@/cli/deps.js';
import { createSetupCommand } from '@/commands/setup/command.js';

const tempDirs: string[] = [];

afterEach(async () => {
    while (tempDirs.length > 0) {
        const dir = tempDirs.pop();

        if (dir) await fs.rm(dir, { force: true, recursive: true });
    }
});

describe('only-one setup --linter', () => {
    it('outputs JSON proposal in --dry-run mode without writing files', async () => {
        const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'only-one-setup-linter-'));
        tempDirs.push(dir);
        await fs.writeFile(path.join(dir, 'package.json'), JSON.stringify({ dependencies: { next: '15.0.0' } }), 'utf-8');

        const outputs: string[] = [];
        const deps: ProgramDeps = {
            cwd: dir,
            stderr: () => {},
            stdout: (msg) => outputs.push(msg),
        };

        await createSetupCommand(deps).parseAsync(['node', 'setup', dir, '--linter', '--dry-run', '--json']);

        const parsed = JSON.parse(outputs[0] ?? '{}');
        expect(parsed.mode).toBe('linter');
        expect(parsed.dryRun).toBe(true);
        expect(parsed.detectedStacks).toEqual(['architecture', 'clean-code', 'imports', 'reactjs', 'nextjs']);
        await expect(fs.access(path.join(dir, 'eslint-rules'))).rejects.toThrow();
    });

    it('applies selected stacks in --yes --json mode', async () => {
        const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'only-one-setup-linter-'));
        tempDirs.push(dir);
        await fs.writeFile(path.join(dir, 'package.json'), JSON.stringify({ dependencies: { '@nestjs/core': '11.0.0' } }), 'utf-8');

        const outputs: string[] = [];
        const deps: ProgramDeps = {
            cwd: dir,
            stderr: () => {},
            stdout: (msg) => outputs.push(msg),
        };

        await createSetupCommand(deps).parseAsync([
            'node',
            'setup',
            dir,
            '--linter',
            'clean-code,imports,nestjs',
            '--severity',
            'warn',
            '--yes',
            '--json',
        ]);

        const parsed = JSON.parse(outputs[outputs.length - 1] ?? '{}');
        expect(parsed.ok).toBe(true);
        await expect(fs.access(path.join(dir, 'eslint-rules', 'only-one.config.mjs'))).resolves.toBeUndefined();
    });
});
