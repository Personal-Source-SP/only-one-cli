import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { createProgram } from '@src/index.js';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

describe('unified setup command and clean CLI surface', () => {
    let tempDir: string;

    beforeEach(() => {
        tempDir = mkdtempSync(join(tmpdir(), 'only-one-setup-test-'));
    });

    afterEach(() => {
        rmSync(tempDir, { recursive: true, force: true });
    });

    it('exposes only the 6 clean visible commands and removes structure-generate & workflow', () => {
        const program = createProgram({ cwd: tempDir, stdout: () => {} });
        const allNames = program.commands.map((c) => c.name());
        const visibleNames = program.commands.filter((c) => !(c as unknown as { _hidden?: boolean })._hidden).map((c) => c.name());

        expect(allNames).not.toContain('structure-generate');
        expect(allNames).not.toContain('workflow');
        expect(visibleNames.sort()).toEqual(['doctor', 'extensions-vs', 'git', 'setting-vs', 'setup', 'tui']);
    });

    it('returns deterministic JSON proposal on --dry-run --json without mutating disk', async () => {
        const writes: string[] = [];
        const program = createProgram({
            cwd: tempDir,
            stdout: (line) => writes.push(line),
        });

        await program.parseAsync(['setup', '--combo', 'only-one-setup', '--tool', 'antigravity', '--dry-run', '--json'], { from: 'user' });

        const payload = JSON.parse(writes.join('\n')) as {
            dryRun: boolean;
            mode: string;
            targets: string[];
            tools: string[];
            scope: string;
        };

        expect(payload.dryRun).toBe(true);
        expect(payload.mode).toBe('combo');
        expect(payload.targets).toEqual(['only-one-setup']);
        expect(payload.tools).toEqual(['antigravity']);
        expect(payload.scope).toBe('project');
        expect(existsSync(join(tempDir, '.agents'))).toBe(false);
        expect(existsSync(join(tempDir, 'only-one', 'installed.json'))).toBe(false);
    });

    it('supports --update --dry-run --json without invoking interactive prompts', async () => {
        const writes: string[] = [];
        const program = createProgram({
            cwd: tempDir,
            stdout: (line) => writes.push(line),
        });

        await program.parseAsync(['setup', '--update', '--prune', '--dry-run', '--json'], { from: 'user' });
        const payload = JSON.parse(writes.join('\n')) as { dryRun: boolean; mode: string; prune: boolean };

        expect(payload.dryRun).toBe(true);
        expect(payload.mode).toBe('update');
        expect(payload.prune).toBe(true);
    });
});
