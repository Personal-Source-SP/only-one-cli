import { execFileSync } from 'node:child_process';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { createProgram } from '@src/index.js';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mockHomedir = vi.hoisted(() => ({ value: '' }));

vi.mock('node:os', async (importOriginal) => {
    const actual = await importOriginal<typeof import('node:os')>();

    return {
        ...actual,
        homedir: () => mockHomedir.value || actual.homedir(),
    };
});

vi.mock('node:child_process', async (importOriginal) => {
    const actual = await importOriginal<typeof import('node:child_process')>();

    return {
        ...actual,
        execFileSync: vi.fn(),
    };
});

describe('doctor command', () => {
    beforeEach(() => {
        vi.resetAllMocks();
        mockHomedir.value = '';
        vi.mocked(execFileSync).mockImplementation((cmd: string) => {
            if (cmd === 'git') return 'git version 2.43.0\n';

            return 'Python 3.11.8\n';
        });
    });

    it('prints git and node status successfully', async () => {
        const writes: string[] = [];
        const program = createProgram({
            cwd: process.cwd(),
            stdout: (line) => writes.push(line),
        });

        await program.parseAsync(['doctor'], { from: 'user' });
        const output = writes.join('\n');
        expect(output).toContain('✓ git: 2.43.0');
        expect(output).toContain('✓ node:');
        expect(process.exitCode).toBeUndefined();
    });

    it('sets exitCode to 1 if git fails', async () => {
        vi.mocked(execFileSync).mockImplementation((cmd: string) => {
            if (cmd === 'git') throw new Error('not found');

            return 'Python 3.11.8\n';
        });

        const writes: string[] = [];
        const program = createProgram({
            cwd: process.cwd(),
            stdout: (line) => writes.push(line),
        });

        try {
            await program.parseAsync(['doctor'], { from: 'user' });
            const output = writes.join('\n');
            expect(output).toContain('✗ git: not found');
            expect(process.exitCode).toBe(1);
        } finally {
            process.exitCode = undefined;
        }
    });

    it('falls back to extensions.json when editor CLI is unavailable', async () => {
        const fakeHome = await mkdtemp(join(tmpdir(), 'only-one-doctor-ext-'));
        try {
            const extDir = join(fakeHome, '.antigravity-ide', 'extensions');
            await mkdir(extDir, { recursive: true });
            await writeFile(
                join(extDir, 'extensions.json'),
                JSON.stringify([{ identifier: { id: 'esbenp.prettier-vscode' } }, { identifier: { id: 'dbaeumer.vscode-eslint' } }]),
                'utf-8',
            );

            mockHomedir.value = fakeHome;
            vi.mocked(execFileSync).mockImplementation((cmd: string) => {
                if (cmd === 'git') return 'git version 2.43.0\n';
                if (cmd === 'antigravity-ide' || cmd === 'antigravity') throw new Error('ENOENT');

                return '1.0.0\n';
            });

            const writes: string[] = [];
            const program = createProgram({
                cwd: process.cwd(),
                stdout: (line) => writes.push(line),
            });

            await program.parseAsync(['doctor', '--editor', 'antigravity', '--json'], { from: 'user' });
            const parsed = JSON.parse(writes.join('\n')) as { checks: Array<{ name: string; ok: boolean; detail: string }> };
            const prettierCheck = parsed.checks.find((c) => c.name === 'extension: esbenp.prettier-vscode');
            const eslintCheck = parsed.checks.find((c) => c.name === 'extension: dbaeumer.vscode-eslint');

            expect(prettierCheck?.ok).toBe(true);
            expect(prettierCheck?.detail).toBe('Installed');
            expect(eslintCheck?.ok).toBe(true);
            expect(eslintCheck?.detail).toBe('Installed');
        } finally {
            mockHomedir.value = '';
            await rm(fakeHome, { recursive: true, force: true });
        }
    });
});
