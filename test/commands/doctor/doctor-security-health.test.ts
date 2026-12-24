import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { SUBAGENTS } from '@assets/agents/subagents/index.js';
import { SKILLS } from '@assets/skills/index.js';
import { VS_LIBRARY } from '@assets/vs/index.js';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { resolveAgentTools } from '@/core/doctor/agent-tools.js';
import {
    runArchiveLintChecks,
    runHooksHealthChecks,
    runSecurityAuditChecks,
    runSkillsHealthChecks,
    runSubagentsHealthChecks,
} from '@/core/doctor/security-audit.js';
import { createProgram } from '@/index.js';

describe('doctor agent health and security audit', () => {
    let tempDir: string;

    beforeEach(() => {
        tempDir = mkdtempSync(join(tmpdir(), 'only-one-doctor-sec-'));
    });

    afterEach(() => {
        rmSync(tempDir, { force: true, recursive: true });
        process.exitCode = undefined;
    });

    it('detects plaintext secrets in mcp.json and redacts raw values', async () => {
        const fakeToken = 'ghp_1234567890abcdefghijklmnopQRSTUVWX';
        writeFileSync(join(tempDir, 'mcp.json'), JSON.stringify({ mcpServers: { github: { env: { GITHUB_TOKEN: fakeToken } } } }), 'utf-8');

        const checks = await runSecurityAuditChecks(tempDir);
        const leakCheck = checks.find((c) => !c.ok && c.name.includes('secret-scan'));

        expect(leakCheck).toBeDefined();
        expect(leakCheck?.detail).toContain('ghp_***');
        expect(leakCheck?.detail).not.toContain(fakeToken);
    });

    it('ignores safe placeholder tokens and env variable references', async () => {
        writeFileSync(
            join(tempDir, 'mcp.json'),
            JSON.stringify({
                mcpServers: {
                    openai: { env: { OPENAI_API_KEY: '${OPENAI_API_KEY}', FALLBACK: 'sk-your-api-key-placeholder' } },
                },
            }),
            'utf-8',
        );

        const checks = await runSecurityAuditChecks(tempDir);
        const failedSecrets = checks.filter((c) => !c.ok && c.name.includes('secret-scan'));
        expect(failedSecrets).toHaveLength(0);
    });

    it('flags skill frontmatter errors and oversized INDEX.md in health checks', async () => {
        mkdirSync(join(tempDir, '.agents', 'skills', 'only-one-idea'), { recursive: true });
        writeFileSync(join(tempDir, '.agents', 'skills', 'only-one-idea', 'SKILL.md'), '# Missing frontmatter', 'utf-8');
        mkdirSync(join(tempDir, 'only-one'), { recursive: true });
        writeFileSync(join(tempDir, 'only-one', 'INDEX.md'), 'x'.repeat(3000), 'utf-8');

        const skillChecks = await runSkillsHealthChecks(tempDir, tempDir);
        const ideaCheck = skillChecks.find((c) => c.name === 'skill: only-one-idea');
        expect(ideaCheck?.ok).toBe(false);
        expect(ideaCheck?.detail).toContain('frontmatter');

        const archiveChecks = runArchiveLintChecks(tempDir);
        expect(archiveChecks.some((c) => !c.ok && c.detail.includes('only-one/INDEX.md'))).toBe(true);

        const hookChecks = await runHooksHealthChecks(tempDir, resolveAgentTools(['antigravity']), tempDir);
        expect(hookChecks.some((c) => c.category === 'Hooks Health')).toBe(true);
    });

    it('outputs structured JSON on doctor --security --json without calling interactive prompts', async () => {
        const writes: string[] = [];
        const selectSpy = vi.fn();
        const program = createProgram({
            cwd: tempDir,
            prompts: { select: selectSpy } as unknown as Parameters<typeof createProgram>[0]['prompts'],
            stdout: (line) => writes.push(line),
        });

        await program.parseAsync(['doctor', '--security', '--json'], { from: 'user' });

        expect(selectSpy).not.toHaveBeenCalled();
        const parsed = JSON.parse(writes.join('\n')) as {
            ok: boolean;
            summary: { total: number; failed: number; passed: number };
            checks: Array<{ ok: boolean; name: string; category?: string }>;
        };
        expect(parsed.summary.total).toBeGreaterThan(0);
        expect(Array.isArray(parsed.checks)).toBe(true);
        expect(parsed.checks.some((c) => c.category === 'Security Audit')).toBe(true);
        expect(parsed.checks.some((c) => c.name.toLowerCase().includes('cursor'))).toBe(false);
    });

    it('detects all canonical subagents in ~/.gemini/config/agents', async () => {
        const fakeHome = join(tempDir, 'home');
        const agyAgentsDir = join(fakeHome, '.gemini', 'config', 'agents');
        mkdirSync(agyAgentsDir, { recursive: true });

        for (const sub of SUBAGENTS) {
            writeFileSync(join(agyAgentsDir, sub.sourceFile), `# ${sub.id}\n`, 'utf-8');
        }

        const checks = await runSubagentsHealthChecks(tempDir, resolveAgentTools(['antigravity']), fakeHome);
        expect(checks).toHaveLength(1);
        expect(checks[0].ok).toBe(true);
        expect(checks[0].detail).toContain(`All ${SUBAGENTS.length} subagents available`);
    });

    it('excludes removed 5 redundant skills from SKILLS and Cursor anysphere extensions from VS_LIBRARY', () => {
        const skillNames = new Set(SKILLS.map((s) => s.name));

        for (const removed of ['codebase-scout', 'terminal-runner', 'browser-tester', 'api-tester', 'frontend-ui-engineering']) {
            expect(skillNames.has(removed)).toBe(false);
        }

        expect(VS_LIBRARY.extensions.some((ext) => ext.startsWith('anysphere.'))).toBe(false);
    });
});
