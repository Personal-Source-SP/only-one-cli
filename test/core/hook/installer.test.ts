import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { installHooks, uninstallHooks } from '../../../src/core/hook/installer.js';

describe('Hook Installer Module', () => {
    let testDir: string;

    beforeEach(() => {
        testDir = mkdtempSync(join(tmpdir(), 'only-one-hook-installer-'));
    });

    afterEach(() => {
        rmSync(testDir, { recursive: true, force: true });
    });

    it('installs hook scripts into specific IDE hooks directories (TC-04)', async () => {
        const res = await installHooks({
            projectDir: testDir,
            tools: ['antigravity', 'claude'],
        });

        expect(res.installedFiles.length).toBeGreaterThan(0);
        expect(existsSync(join(testDir, '.gemini', 'hooks', 'pre-tool-dispatcher.mjs'))).toBe(true);
        expect(existsSync(join(testDir, '.claude', 'hooks', 'pre-tool-dispatcher.mjs'))).toBe(true);
        expect(existsSync(join(testDir, '.gemini', 'hooks.json'))).toBe(true);
        expect(existsSync(join(testDir, '.claude', 'settings.json'))).toBe(true);
    });

    it('does not create .agents directory when installing hooks (TC-05)', async () => {
        await installHooks({
            projectDir: testDir,
            tools: ['antigravity', 'claude'],
        });

        expect(existsSync(join(testDir, '.agents'))).toBe(false);
    });

    it('generates dynamic command paths matching IDE script location (TC-06)', async () => {
        await installHooks({
            projectDir: testDir,
            tools: ['antigravity', 'claude'],
        });

        const geminiConfig = readFileSync(join(testDir, '.gemini', 'hooks.json'), 'utf-8');
        expect(geminiConfig).toContain('.gemini/hooks/pre-tool-dispatcher.mjs');
        expect(geminiConfig).not.toContain('.agents/hooks/');

        const claudeConfig = readFileSync(join(testDir, '.claude', 'settings.json'), 'utf-8');
        expect(claudeConfig).toContain('.claude/hooks/pre-tool-dispatcher.mjs');
        expect(claudeConfig).not.toContain('.agents/hooks/');
    });

    it('installs hook scripts into .gemini/config/hooks when isGlobal is true', async () => {
        const res = await installHooks({
            projectDir: testDir,
            homeDir: testDir,
            isGlobal: true,
            tools: ['antigravity'],
        });

        expect(existsSync(join(testDir, '.gemini', 'config', 'hooks', 'pre-tool-dispatcher.mjs'))).toBe(true);
        expect(existsSync(join(testDir, '.gemini', 'config', 'hooks.json'))).toBe(true);
        const configContent = readFileSync(join(testDir, '.gemini', 'config', 'hooks.json'), 'utf-8');
        expect(configContent).toContain('~/.gemini/config/hooks/pre-tool-dispatcher.mjs');
        expect(existsSync(join(testDir, '.gemini', 'hooks'))).toBe(false);
    });

    it('merges idempotently while preserving user permissions and custom hooks', async () => {
        const claudeDir = join(testDir, '.claude');
        mkdirSync(claudeDir, { recursive: true });
        const settingsPath = join(claudeDir, 'settings.json');
        writeFileSync(
            settingsPath,
            JSON.stringify({
                permissions: { allow: ['Read'] },
                hooks: { PreToolUse: [{ matcher: 'Bash', hooks: [{ type: 'command', command: 'echo custom' }] }] },
            }),
            'utf-8',
        );

        await installHooks({ projectDir: testDir, tools: ['claude'] });
        await installHooks({ projectDir: testDir, tools: ['claude'] });

        const parsed = JSON.parse(readFileSync(settingsPath, 'utf-8'));
        expect(parsed.permissions).toEqual({ allow: ['Read'] });
        const preHooks = parsed.hooks.PreToolUse;
        expect(preHooks.filter((e: unknown) => JSON.stringify(e).includes('echo custom'))).toHaveLength(1);
        expect(preHooks.filter((e: unknown) => JSON.stringify(e).includes('pre-tool-dispatcher.mjs'))).toHaveLength(1);

        await uninstallHooks({ projectDir: testDir, tools: ['claude'] });
        const afterUninstall = JSON.parse(readFileSync(settingsPath, 'utf-8'));
        expect(afterUninstall.hooks.PreToolUse.filter((e: unknown) => JSON.stringify(e).includes('echo custom'))).toHaveLength(1);
        expect(afterUninstall.hooks.PreToolUse.filter((e: unknown) => JSON.stringify(e).includes('pre-tool-dispatcher.mjs'))).toHaveLength(
            0,
        );
    });

    it('fails closed and creates .bak when existing settings.json is malformed', async () => {
        const claudeDir = join(testDir, '.claude');
        mkdirSync(claudeDir, { recursive: true });
        writeFileSync(join(claudeDir, 'settings.json'), '{ invalid json', 'utf-8');

        await expect(installHooks({ projectDir: testDir, tools: ['claude'] })).rejects.toThrow(/malformed JSON/i);
        expect(existsSync(join(claudeDir, 'settings.json.bak'))).toBe(true);
    });
});
