import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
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
        rmSync(testDir, { force: true, recursive: true });
    });

    it('installs hook scripts into specific IDE hooks directories (TC-04)', async () => {
        const res = await installHooks({
            projectDir: testDir,
            tools: ['antigravity', 'claude'],
        });

        expect(res.installedFiles.length).toBeGreaterThan(0);
        expect(existsSync(join(testDir, '.gemini', 'hooks', 'pre-tool-dispatcher.mjs'))).toBe(true);
        expect(existsSync(join(testDir, '.gemini', 'hooks', 'lib', 'task-doc-validator.mjs'))).toBe(true);
        expect(existsSync(join(testDir, '.gemini', 'hooks', 'lib', 'task-doc-validator.d.mts'))).toBe(true);
        expect(existsSync(join(testDir, '.claude', 'hooks', 'pre-tool-dispatcher.mjs'))).toBe(true);
        expect(existsSync(join(testDir, '.claude', 'hooks', 'lib', 'task-doc-validator.mjs'))).toBe(true);
        expect(existsSync(join(testDir, '.claude', 'hooks', 'lib', 'task-doc-validator.d.mts'))).toBe(true);
        expect(existsSync(join(testDir, '.agents', 'hooks.json'))).toBe(true);
        expect(existsSync(join(testDir, '.gemini', 'hooks.json'))).toBe(false);
        expect(existsSync(join(testDir, '.claude', 'settings.json'))).toBe(true);
    });

    it('only writes hooks.json into .agents, not hook scripts (TC-05)', async () => {
        await installHooks({
            projectDir: testDir,
            tools: ['antigravity', 'claude'],
        });

        expect(readdirSync(join(testDir, '.agents'))).toEqual(['hooks.json']);
    });

    it('generates dynamic command paths matching IDE script location (TC-06)', async () => {
        await installHooks({
            projectDir: testDir,
            tools: ['antigravity', 'claude'],
        });

        const geminiConfig = readFileSync(join(testDir, '.agents', 'hooks.json'), 'utf-8');
        expect(geminiConfig).toContain('.gemini/hooks/pre-tool-dispatcher.mjs');
        expect(geminiConfig).not.toContain('.agents/hooks/');

        const claudeConfig = readFileSync(join(testDir, '.claude', 'settings.json'), 'utf-8');
        expect(claudeConfig).toContain('.claude/hooks/pre-tool-dispatcher.mjs');
        expect(claudeConfig).not.toContain('.agents/hooks/');
    });

    it('installs hook scripts into .gemini/config/hooks when isGlobal is true', async () => {
        const res = await installHooks({
            isGlobal: true,
            homeDir: testDir,
            projectDir: testDir,
            tools: ['antigravity'],
        });

        expect(existsSync(join(testDir, '.gemini', 'config', 'hooks', 'pre-tool-dispatcher.mjs'))).toBe(true);
        expect(existsSync(join(testDir, '.gemini', 'config', 'hooks.json'))).toBe(true);
        const configContent = readFileSync(join(testDir, '.gemini', 'config', 'hooks.json'), 'utf-8');
        expect(configContent).toContain('~/.gemini/config/hooks/pre-tool-dispatcher.mjs');
        expect(existsSync(join(testDir, '.gemini', 'hooks'))).toBe(false);
    });

    it('moves managed Antigravity hooks out of legacy .gemini/hooks.json and keeps custom hooks', async () => {
        const legacyPath = join(testDir, '.gemini', 'hooks.json');
        const custom = { matcher: 'run_command', command: 'echo custom' };
        const managed = { matcher: 'run_command', command: 'node .gemini/hooks/pre-tool-dispatcher.mjs' };
        mkdirSync(join(testDir, '.gemini'), { recursive: true });
        writeFileSync(legacyPath, JSON.stringify({ hooks: { PreToolUse: [custom, managed] } }), 'utf-8');

        await installHooks({ projectDir: testDir, tools: ['antigravity'] });

        expect(JSON.parse(readFileSync(legacyPath, 'utf-8')).hooks.PreToolUse).toEqual([custom]);
        const agentsPath = join(testDir, '.agents', 'hooks.json');
        expect(readFileSync(agentsPath, 'utf-8')).toContain('pre-tool-dispatcher.mjs');

        await uninstallHooks({ projectDir: testDir, tools: ['antigravity'] });
        expect(readFileSync(agentsPath, 'utf-8')).not.toContain('pre-tool-dispatcher.mjs');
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

        await installHooks({ tools: ['claude'], projectDir: testDir });
        await installHooks({ tools: ['claude'], projectDir: testDir });

        const parsed = JSON.parse(readFileSync(settingsPath, 'utf-8'));
        expect(parsed.permissions).toEqual({ allow: ['Read'] });
        const preHooks = parsed.hooks.PreToolUse;
        expect(preHooks.filter((e: unknown) => JSON.stringify(e).includes('echo custom'))).toHaveLength(1);
        expect(preHooks.filter((e: unknown) => JSON.stringify(e).includes('pre-tool-dispatcher.mjs'))).toHaveLength(1);

        await uninstallHooks({ tools: ['claude'], projectDir: testDir });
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

        await expect(installHooks({ tools: ['claude'], projectDir: testDir })).rejects.toThrow(/malformed JSON/i);
        expect(existsSync(join(claudeDir, 'settings.json.bak'))).toBe(true);
    });
});
