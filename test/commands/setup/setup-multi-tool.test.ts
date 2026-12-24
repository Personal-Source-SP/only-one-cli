import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createProgram } from '@/index.js';

let tempHome: string;

vi.mock('node:os', async () => {
    const actual = await vi.importActual<typeof import('node:os')>('node:os');

    return { ...actual, homedir: () => tempHome };
});

vi.mock('node:child_process', () => ({
    execFile: vi.fn((_file, _args, options, callback) => {
        const cb = typeof options === 'function' ? options : callback;
        cb?.(null, { stdout: '', stderr: '' });
    }),
}));

const runSetup = async (...args: string[]): Promise<string> => {
    const writes: string[] = [];
    const program = createProgram({
        cwd: tempHome,
        env: { HOME: tempHome },
        stdout: (line) => writes.push(line),
        fetcher: vi.fn(async () => ({ ok: true, json: async () => ({}) })),
    });
    await program.parseAsync(['setup', ...args, '--global', '--yes', '--json'], { from: 'user' });

    return writes.join('\n');
};

describe('setup --tool with several tools', () => {
    beforeEach(() => {
        tempHome = mkdtempSync(join(tmpdir(), 'only-one-multi-tool-'));
    });

    afterEach(() => {
        rmSync(tempHome, { force: true, recursive: true });
    });

    it('installs combo hooks, skills and subagents for every tool', async () => {
        const output = await runSetup('--combo', 'only-one-setup', '--tool', 'antigravity,claude');

        for (const root of [join('.gemini', 'config'), '.claude']) {
            expect(existsSync(join(tempHome, root, 'hooks', 'pre-tool-dispatcher.mjs')), root).toBe(true);
            expect(existsSync(join(tempHome, root, 'skills', 'only-one-apply', 'SKILL.md')), root).toBe(true);
            expect(existsSync(join(tempHome, root, 'agents', 'terminal-runner.md')), root).toBe(true);
        }

        expect(output).toContain('terminal-runner in Antigravity');
        expect(output).toContain('terminal-runner in Claude Code');
    });

    it('installs a skill for every tool', async () => {
        await runSetup('--skill', 'only-one-apply', '--tool', 'antigravity,claude');

        expect(existsSync(join(tempHome, '.gemini', 'config', 'skills', 'only-one-apply', 'SKILL.md'))).toBe(true);
        expect(existsSync(join(tempHome, '.claude', 'skills', 'only-one-apply', 'SKILL.md'))).toBe(true);
    });

    it('installs a rule for every tool', async () => {
        const output = await runSetup('--rule', 'execution-terminal', '--tool', 'claude,cursor');

        expect(existsSync(join(tempHome, '.claude', 'rules', '03-execution-terminal.md')), output).toBe(true);
        expect(existsSync(join(tempHome, '.cursor', 'rules', '03-execution-terminal.md')), output).toBe(true);
    });

    it('configures an MCP server for every tool', async () => {
        await runSetup('--mcp', 'github', '--tool', 'claude,cursor');

        expect(await readFile(join(tempHome, '.claude.json'), 'utf-8')).toContain('"github"');
        expect(await readFile(join(tempHome, '.cursor', 'mcp.json'), 'utf-8')).toContain('"github"');
    });

    it.each([
        ['--combo', 'only-one-setup'],
        ['--skill', 'only-one-apply'],
        ['--rule', 'execution-terminal'],
        ['--mcp', 'github'],
    ])('rejects an unknown tool after a valid one for %s before writing files', async (flag, id) => {
        await expect(runSetup(flag, id, '--tool', 'claude,unknown')).rejects.toThrow("Unsupported target 'unknown'");
        expect(existsSync(join(tempHome, '.claude'))).toBe(false);
        expect(existsSync(join(tempHome, '.claude.json'))).toBe(false);
    });
});
