import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { readInstalledLockfile } from '@/core/assets/lockfile.js';
import { isValidDecimalVersion } from '@/core/assets/version.js';
import { applyHerdrSync, inspectHerdrSync, loadHerdrManifest, removeHerdrSync } from '@/core/herdr/sync.js';
import type { HerdrCommandRunner } from '@/core/herdr/types.js';

const MOD = 'mods/only-one-workspace';
const GIT_MOD = 'mods/better-changes';
const LAYOUT = 'layouts/only-one.json';

describe('Herdr workspace sync', () => {
    let homeDir: string;
    let appHome: string;
    let checked: string[];
    let commit: string;

    /** Replaces the network and the Herdr binary only. The files on disk are real. */
    const run: HerdrCommandRunner = async (command, args) => {
        if (command !== 'git') {
            checked.push(args[1]);
            return '';
        }

        if (args.includes('checkout')) {
            const folder = join(args[1], 'better-changes/mods/better-changes');
            await mkdir(folder, { recursive: true });
            await writeFile(join(folder, 'mod.json'), JSON.stringify({ place: 'right', version: '2.7.0' }));
            await writeFile(join(args[1], 'LICENSE'), 'Apache');
            await writeFile(join(args[1], 'NOTICE'), 'Notice');
        }

        return args.includes('rev-parse') ? `${commit}\n` : '';
    };

    const options = (extra = {}) => ({ run, appHome, homeDir, ...extra });
    const actions = async () => Object.fromEntries((await inspectHerdrSync(options())).items.map((item) => [item.id, item.action]));
    const lockedIds = async () => Object.keys((await readInstalledLockfile(homeDir, true)).installed.herdr ?? {}).sort();

    beforeEach(async () => {
        checked = [];
        homeDir = await mkdtemp(join(tmpdir(), 'only-one-herdr-test-'));
        appHome = join(homeDir, '.config', 'herdr-app');
        await mkdir(join(appHome, 'layouts'), { recursive: true });
        commit = (await loadHerdrManifest()).items.find((item) => item.git)?.git?.commit ?? '';
    });

    afterEach(async () => {
        await rm(homeDir, { force: true, recursive: true });
    });

    it('ships valid versions, a pinned commit and a layout that uses only known mods', async () => {
        const manifest = await loadHerdrManifest();
        expect(manifest.items.map((item) => isValidDecimalVersion(item.version))).toEqual([true, true, true]);
        expect(commit).toMatch(/^[0-9a-f]{40}$/);

        const layout = await readFile(join(process.cwd(), 'assets/agents/herdr', LAYOUT), 'utf-8');
        const mods = new Set([...layout.matchAll(/"mod": "([^"]+)"/g)].map((match) => match[1]));
        expect([...mods].sort()).toEqual([
            'agents',
            'better-changes',
            'only-one-workspace',
            'pane',
            'spaces',
            'tabs',
            'workspace-chrome',
            'workspace-status',
        ]);
    });

    it('proposes every item without writing', async () => {
        expect(await actions()).toEqual({ [MOD]: 'ADD', [GIT_MOD]: 'ADD', [LAYOUT]: 'ADD' });
        expect(existsSync(join(appHome, 'mods'))).toBe(false);
    });

    it('installs, checks both mods and records the lockfile', async () => {
        await writeFile(join(appHome, 'layouts', 'mine.json'), 'mine');
        const result = await applyHerdrSync(options());

        expect(result.written).toEqual([MOD, GIT_MOD, LAYOUT]);
        expect(checked).toEqual([join(appHome, MOD), join(appHome, GIT_MOD)]);
        expect(existsSync(join(appHome, MOD, 'views', 'board.js'))).toBe(true);
        expect(await lockedIds()).toEqual([LAYOUT, GIT_MOD, MOD]);
        expect(await readFile(join(appHome, 'layouts', 'mine.json'), 'utf-8')).toBe('mine');
        expect(await actions()).toEqual({ [MOD]: 'KEEP', [GIT_MOD]: 'KEEP', [LAYOUT]: 'KEEP' });
    });

    it('stops the Git mod from docking itself and keeps its license', async () => {
        await applyHerdrSync(options());
        expect(JSON.parse(await readFile(join(appHome, GIT_MOD, 'mod.json'), 'utf-8')).place).toBe('none');
        expect(await readFile(join(appHome, GIT_MOD, 'LICENSE'), 'utf-8')).toBe('Apache');
    });

    it('refuses to replace a changed file, then backs it up with force', async () => {
        await applyHerdrSync(options());
        await writeFile(join(appHome, LAYOUT), 'edited');

        await expect(applyHerdrSync(options())).rejects.toThrow(LAYOUT);
        expect(await readFile(join(appHome, LAYOUT), 'utf-8')).toBe('edited');

        const result = await applyHerdrSync(options({ force: true }));
        expect(result.written).toEqual([LAYOUT]);
        expect(await readFile(join(result.backupDir ?? '', LAYOUT), 'utf-8')).toBe('edited');
    });

    it('leaves a Better Changes copy that the user installed', async () => {
        await mkdir(join(appHome, GIT_MOD), { recursive: true });
        await writeFile(join(appHome, GIT_MOD, 'mod.json'), 'own');

        const result = await applyHerdrSync(options());
        expect(result.skipped).toEqual([GIT_MOD]);
        await removeHerdrSync(options());
        expect(await readFile(join(appHome, GIT_MOD, 'mod.json'), 'utf-8')).toBe('own');
    });

    it('writes nothing when the fetched commit is wrong', async () => {
        commit = 'b'.repeat(40);
        await expect(applyHerdrSync(options())).rejects.toThrow('Unexpected commit');
        expect(existsSync(join(appHome, 'mods'))).toBe(false);
        expect(await lockedIds()).toEqual([]);
    });

    it('restores the previous files when the Herdr check fails', async () => {
        await writeFile(join(appHome, LAYOUT), 'before');
        const failing: HerdrCommandRunner = async (command, args) => {
            if (command !== 'git') throw new Error('mod is broken');

            return run(command, args);
        };

        await expect(applyHerdrSync(options({ force: true, run: failing }))).rejects.toThrow('mod is broken');
        expect(await readFile(join(appHome, LAYOUT), 'utf-8')).toBe('before');
        expect(existsSync(join(appHome, MOD))).toBe(false);
        expect(await lockedIds()).toEqual([]);
    });

    it('warns when the herdr-app command is missing', async () => {
        const missing: HerdrCommandRunner = async (command, args) => {
            if (command !== 'git') throw Object.assign(new Error('missing'), { code: 'ENOENT' });

            return run(command, args);
        };
        const result = await applyHerdrSync(options({ run: missing }));
        expect(result.warnings).toHaveLength(2);
    });

    it('fails clearly when Herdr Desktop is absent', async () => {
        await expect(applyHerdrSync(options({ appHome: join(homeDir, 'none') }))).rejects.toThrow('Herdr Desktop config not found');
    });

    it('removes only recorded items and keeps them in a backup', async () => {
        await writeFile(join(appHome, 'layouts', 'mine.json'), 'mine');
        await applyHerdrSync(options());
        const result = await removeHerdrSync(options());

        expect(existsSync(join(appHome, MOD))).toBe(false);
        expect(existsSync(join(result.backupDir ?? '', MOD, 'main.js'))).toBe(true);
        expect(existsSync(join(appHome, 'layouts', 'mine.json'))).toBe(true);
        expect(await lockedIds()).toEqual([]);
    });
});
