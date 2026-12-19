import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { createProgram } from '@src/index.js';
import { describe, expect, it, vi } from 'vitest';

describe('skill command', () => {
    it('runs skill command with --yes and custom skill name', async () => {
        const cwd = await mkdtemp(join(tmpdir(), 'skill-test-'));
        const writes: string[] = [];

        try {
            await mkdir(join(cwd, '.cursor'), { recursive: true });

            const program = createProgram({
                cwd,
                env: {},
                prompts: {
                    checkbox: vi.fn().mockResolvedValue(['cursor']),
                },
                fetcher: vi.fn(async () => ({ ok: true, json: async () => ({}) })),
                stdout: (line) => writes.push(line),
            });

            await program.parseAsync(['skill', cwd, 'grill-me', '--tool', 'cursor'], { from: 'user' });

            const output = writes.join('\n');
            expect(output).toContain('SKILLS SYNC REPORT');
            expect(output).toContain('grill-me');

            const skillPath = join(cwd, '.cursor', 'skills', 'grill-me');
            expect(existsSync(skillPath)).toBe(true);
        } finally {
            await rm(cwd, { force: true, recursive: true });
        }
    });

    it('runs skill command interactively selecting IDE and skill', async () => {
        const cwd = await mkdtemp(join(tmpdir(), 'skill-test-interactive-'));
        const writes: string[] = [];

        try {
            await mkdir(join(cwd, '.cursor'), { recursive: true });

            const checkboxMock = vi
                .fn()
                .mockResolvedValueOnce(['cursor']) // First call: IDE selection
                .mockResolvedValueOnce(['sparring-partner']); // Second call: Skill selection

            const program = createProgram({
                cwd,
                env: {},
                prompts: {
                    checkbox: checkboxMock,
                },
                fetcher: vi.fn(async () => ({ ok: true, json: async () => ({}) })),
                stdout: (line) => writes.push(line),
            });

            await program.parseAsync(['skill', cwd], { from: 'user' });

            const output = writes.join('\n');
            expect(output).toContain('SKILLS SYNC REPORT');
            expect(output).toContain('sparring-partner');

            const skillPath = join(cwd, '.cursor', 'skills', 'sparring-partner');
            expect(existsSync(join(skillPath, 'SKILL.md'))).toBe(true);
        } finally {
            await rm(cwd, { force: true, recursive: true });
        }
    });
});
