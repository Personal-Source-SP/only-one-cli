import { existsSync } from 'node:fs';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { ProgramDeps, PromptDeps } from '@/cli/deps.js';
import { createSetupCommand } from '@/commands/setup/command.js';

describe('only-one setup --herdr', () => {
    let appHome: string;
    let outputs: string[];

    const setup = (args: string[], prompts?: PromptDeps) => {
        const deps: ProgramDeps = { prompts, env: {}, cwd: appHome, fetcher: fetch, stdout: (line) => outputs.push(line) };
        return createSetupCommand(deps).parseAsync(['node', 'setup', '--herdr', ...args]);
    };

    beforeEach(async () => {
        outputs = [];
        appHome = await mkdtemp(join(tmpdir(), 'only-one-setup-herdr-'));
        vi.stubEnv('HERDR_APP_HOME', appHome);
        vi.stubEnv('HOME', appHome);
        vi.stubEnv('USERPROFILE', appHome);
    });

    afterEach(async () => {
        vi.unstubAllEnvs();
        await rm(appHome, { force: true, recursive: true });
    });

    it('prints a JSON proposal and writes nothing with --dry-run', async () => {
        await setup(['--dry-run', '--json']);
        const proposal = JSON.parse(outputs.join('\n'));

        expect(proposal).toMatchObject({ appHome, dryRun: true, mode: 'herdr', action: 'install' });
        expect(proposal.items.map((item: { action: string }) => item.action)).toEqual(['ADD', 'ADD', 'ADD']);
        expect(existsSync(join(appHome, 'mods'))).toBe(false);
    });

    it('requires --yes when it cannot ask', async () => {
        await expect(setup([])).rejects.toThrow('--yes');
        await expect(setup(['--json'])).rejects.toThrow('--yes');
        expect(existsSync(join(appHome, 'mods'))).toBe(false);
    });

    it('changes nothing when the user declines', async () => {
        await setup([], { confirm: async () => false, input: async () => '' });
        expect(outputs.at(-1)).toBe('Cancelled. Nothing changed.');
        expect(existsSync(join(appHome, 'mods'))).toBe(false);
    });

    it('rejects an unknown action', async () => {
        await expect(setup(['destroy', '--yes'])).rejects.toThrow("Unknown --herdr action 'destroy'");
    });
});
