import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

import hooksMetadata from '@assets/agents/hooks/hooks.metadata.json' with { type: 'json' };
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { runDoctorChecksStep } from '@/commands/doctor/actions/index.js';

const mockHomedir = vi.hoisted(() => ({ value: '' }));

vi.mock('node:os', async (importOriginal) => {
    const actual = await importOriginal<typeof import('node:os')>();

    return { ...actual, homedir: () => mockHomedir.value || actual.homedir() };
});

vi.mock('node:child_process', async (importOriginal) => {
    const actual = await importOriginal<typeof import('node:child_process')>();

    return { ...actual, execFileSync: vi.fn(() => '1.0.0') };
});

const FAKE_TOKEN = ['ghp', 'a1B2c3D4e5F6g7H8i9J0k1L2m3N4o5P6q7R8'].join('_');
const HEALTHY_SERVERS = {
    github: { command: 'npx', args: ['-y', '@modelcontextprotocol/server-github'], env: { GITHUB_PERSONAL_ACCESS_TOKEN: '${GITHUB_PAT}' } },
    postgres: { command: 'npx', args: ['-y', '@bytebase/dbhub'], env: { DSN: '${PG_DSN}' } },
    'playwright-browser': { command: 'npx', args: ['-y', '@playwright/mcp', '--isolated'] },
};

describe('doctor checks every selected tool', () => {
    let root: string;
    let home: string;
    let cwd: string;

    const write = (relativePath: string, content: unknown): void => {
        const filePath = join(home, relativePath);
        mkdirSync(dirname(filePath), { recursive: true });
        writeFileSync(filePath, typeof content === 'string' ? content : JSON.stringify(content), 'utf-8');
    };
    const writeMcps = (antigravity: unknown, claude: unknown): void => {
        write('.gemini/config/mcp_config.json', { mcpServers: antigravity });
        write('.claude.json', { mcpServers: claude });
    };
    const runDoctor = () => runDoctorChecksStep({ cwd, targetEditorId: 'antigravity,claude' });

    beforeEach(() => {
        root = mkdtempSync(join(tmpdir(), 'only-one-doctor-multi-'));
        home = join(root, 'home');
        cwd = join(root, 'project');
        mkdirSync(home);
        mkdirSync(cwd);
        mockHomedir.value = home;
    });

    afterEach(() => {
        mockHomedir.value = '';
        rmSync(root, { force: true, recursive: true });
    });

    it('passes MCP checks when every tool has a complete config', async () => {
        writeMcps(HEALTHY_SERVERS, HEALTHY_SERVERS);

        const checks = (await runDoctor()).filter((c) => c.category === 'MCP Servers');

        expect(checks).toHaveLength(6);
        expect(checks.filter((c) => !c.ok)).toEqual([]);
    });

    it('reports an MCP server that only the second tool is missing', async () => {
        const { github: _github, ...withoutGithub } = HEALTHY_SERVERS;
        writeMcps(HEALTHY_SERVERS, withoutGithub);

        const checks = await runDoctor();

        expect(checks.find((c) => c.name === 'MCP: github (Antigravity)')?.ok).toBe(true);
        expect(checks.find((c) => c.name === 'MCP: github (Claude)')).toMatchObject({ ok: false, detail: 'Not configured' });
    });

    it('reports empty credentials, dead paths and retired packages', async () => {
        writeMcps(
            {
                ...HEALTHY_SERVERS,
                postgres: { ...HEALTHY_SERVERS.postgres, env: { DSN: '' } },
                'playwright-browser': {
                    command: 'npx',
                    args: ['-y', '@playwright/mcp', `--user-data-dir=${join(root, 'gone', 'Default')}`],
                },
                tavily: { command: 'npx', args: ['-y', '@yikizi/tavily-mcp'] },
            },
            HEALTHY_SERVERS,
        );

        const failed = (await runDoctor()).filter((c) => c.category === 'MCP Servers' && !c.ok);
        const details = Object.fromEntries(failed.map((c) => [c.name, c.detail]));

        expect(Object.keys(details)).toHaveLength(3);
        expect(details['MCP: postgres (Antigravity)']).toContain('DSN');
        expect(details['MCP: playwright-browser (Antigravity)']).toContain('--user-data-dir');
        expect(details['MCP: tavily (Antigravity)']).toContain('@yikizi/tavily-mcp');
    });

    it('reports a malformed MCP config instead of hiding it', async () => {
        writeMcps(HEALTHY_SERVERS, HEALTHY_SERVERS);
        write('.claude.json', '{ broken');

        const checks = await runDoctor();

        expect(checks.find((c) => c.name === 'MCP config (Claude)')?.ok).toBe(false);
    });

    it('finds a plaintext token in a home MCP config and redacts it', async () => {
        writeMcps(
            { ...HEALTHY_SERVERS, github: { ...HEALTHY_SERVERS.github, env: { GITHUB_PERSONAL_ACCESS_TOKEN: FAKE_TOKEN } } },
            HEALTHY_SERVERS,
        );

        const checks = await runDoctor();
        const leaks = checks.filter((c) => c.category === 'Security Audit' && !c.ok);

        expect(leaks).toHaveLength(1);
        expect(leaks[0]).toMatchObject({ required: false });
        expect(leaks[0].detail).toContain('mcp_config.json (github)');
        expect(JSON.stringify(checks)).not.toContain(FAKE_TOKEN);
    });

    it('names the tool that is missing a skill, a rule or a subagent', async () => {
        write('.gemini/config/skills/only-one-apply/SKILL.md', '---\nname: only-one-apply\n---\n');
        write('.gemini/config/rules/03-execution-terminal.md', '# Rule');

        const checks = await runDoctor();

        expect(checks.find((c) => c.name === 'skill: only-one-apply')).toMatchObject({ ok: false, detail: 'Missing in Claude' });
        expect(checks.find((c) => c.name === 'rule: execution-terminal')).toMatchObject({ ok: false, detail: 'Missing in Claude' });
        expect(checks.filter((c) => c.category === 'Sub-agents Health').map((c) => c.name)).toEqual([
            expect.stringContaining('(Antigravity)'),
            expect.stringContaining('(Claude)'),
        ]);
    });

    it('reports a global skill whose installed version is not the CLI version', async () => {
        write('.claude/skills/only-one-apply/SKILL.md', '---\nname: only-one-apply\n---\n');
        write('.only-one/installed.json', { schemaVersion: 1, installed: { skills: { 'only-one-apply': { version: '0.0.0' } } } });

        const drift = (await runDoctor()).find((c) => c.name === 'skill: only-one-apply (global)');

        expect(drift?.ok).toBe(false);
        expect(drift?.detail).toContain('0.0.0');
    });

    it('compares the hooks of every tool with the packaged hook list', async () => {
        const hookFiles = ['pre-tool-dispatcher.mjs', 'post-stop-dispatcher.mjs', 'lib/session-memory.mjs'];

        for (const hooksDir of ['.gemini/config/hooks', '.claude/hooks']) {
            for (const file of hookFiles) write(`${hooksDir}/${file}`, '');
        }

        write('.gemini/config/hooks/hooks.metadata.json', hooksMetadata);
        write('.claude/hooks/hooks.metadata.json', { hooks: hooksMetadata.hooks.filter(({ id }) => id !== 'pre:validate-task-doc') });

        const checks = (await runDoctor()).filter((c) => c.name.startsWith('hooks: canonical hook IDs'));

        expect(checks.find((c) => c.name.includes('Antigravity'))?.ok).toBe(true);
        expect(checks.find((c) => c.name.includes('Claude'))).toMatchObject({ ok: false, detail: 'Missing IDs: pre:validate-task-doc' });
    });
});
