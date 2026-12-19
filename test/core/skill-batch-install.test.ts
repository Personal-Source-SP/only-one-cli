import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { ProgramDeps } from '@/cli/deps.js';
import { AI_TOOLS } from '@/core/agent/tools.js';
import { installSkills } from '@/core/skill/index.js';
import { installSkillsBatchViaSkillsCli, installSkillViaSkillsCli } from '@/core/skill/remote/skills-sh-installer.js';

vi.mock('@/core/skill/remote/skills-sh-installer.js', async () => {
    const actual = await vi.importActual<typeof import('@/core/skill/remote/skills-sh-installer.js')>(
        '@/core/skill/remote/skills-sh-installer.js',
    );

    return {
        ...actual,
        installSkillsBatchViaSkillsCli: vi.fn(),
        installSkillViaSkillsCli: vi.fn(),
    };
});

describe('installSkills repo-level batching and fallback', () => {
    let tempDir: string;
    const antigravity = AI_TOOLS.find((tool) => tool.value === 'antigravity')!;
    const deps = {
        cwd: '',
        stdout: vi.fn(),
        stderr: vi.fn(),
    } as unknown as ProgramDeps;

    beforeEach(async () => {
        tempDir = await mkdtemp(join(tmpdir(), 'skill-batch-test-'));
        vi.clearAllMocks();
    });

    afterEach(async () => {
        if (tempDir && existsSync(tempDir)) {
            await rm(tempDir, { force: true, recursive: true });
        }
    });

    it('batches multiple skills from the same skills.sh repository into one installer call', async () => {
        vi.mocked(installSkillsBatchViaSkillsCli).mockResolvedValue(undefined);

        const results = await installSkills({
            deps,
            noIgnore: true,
            projectDir: tempDir,
            selectedTools: [antigravity],
            skillNames: ['database-migrations', 'postgres-patterns'],
        });

        expect(installSkillsBatchViaSkillsCli).toHaveBeenCalledTimes(1);
        expect(installSkillsBatchViaSkillsCli).toHaveBeenCalledWith({
            isGlobal: false,
            projectDir: tempDir,
            selectedTools: [antigravity],
            source: 'affaan-m/everything-claude-code',
            skillNames: ['database-migrations', 'postgres-patterns'],
        });
        expect(installSkillViaSkillsCli).not.toHaveBeenCalled();
        expect(results).toEqual([
            { status: 'success', toolId: 'antigravity', toolName: antigravity.name, skillName: 'database-migrations' },
            { status: 'success', toolId: 'antigravity', toolName: antigravity.name, skillName: 'postgres-patterns' },
        ]);
    });

    it('skips existing non-overwritten skills before forming repo batches', async () => {
        const existingSkillDir = join(tempDir, '.agents', 'skills', 'database-migrations');
        await mkdir(existingSkillDir, { recursive: true });
        await writeFile(join(existingSkillDir, 'SKILL.md'), '# Existing\n', 'utf-8');
        vi.mocked(installSkillsBatchViaSkillsCli).mockResolvedValue(undefined);

        const results = await installSkills({
            deps,
            noIgnore: true,
            projectDir: tempDir,
            selectedTools: [antigravity],
            skillNames: ['database-migrations', 'postgres-patterns'],
        });

        expect(installSkillsBatchViaSkillsCli).toHaveBeenCalledTimes(1);
        expect(installSkillsBatchViaSkillsCli).toHaveBeenCalledWith(
            expect.objectContaining({
                skillNames: ['postgres-patterns'],
                source: 'affaan-m/everything-claude-code',
            }),
        );
        expect(results).toEqual([
            { status: 'skipped', toolId: 'antigravity', toolName: antigravity.name, skillName: 'database-migrations' },
            { status: 'success', toolId: 'antigravity', toolName: antigravity.name, skillName: 'postgres-patterns' },
        ]);
    });

    it('falls back to per-skill installation when a multi-skill batch fails', async () => {
        vi.mocked(installSkillsBatchViaSkillsCli).mockRejectedValue(new Error('Batch timeout'));
        vi.mocked(installSkillViaSkillsCli).mockImplementation(async ({ skillName }) => {
            if (skillName === 'postgres-patterns') {
                throw new Error('Skill missing upstream');
            }
        });

        const results = await installSkills({
            deps,
            noIgnore: true,
            projectDir: tempDir,
            selectedTools: [antigravity],
            skillNames: ['database-migrations', 'postgres-patterns'],
        });

        expect(installSkillsBatchViaSkillsCli).toHaveBeenCalledTimes(1);
        expect(installSkillViaSkillsCli).toHaveBeenCalledTimes(2);
        expect(results).toEqual([
            { status: 'success', toolId: 'antigravity', toolName: antigravity.name, skillName: 'database-migrations' },
            {
                status: 'failed',
                toolId: 'antigravity',
                toolName: antigravity.name,
                skillName: 'postgres-patterns',
                error: 'Skill missing upstream',
            },
        ]);
    });

    it('reports failure directly without retrying when a single-skill batch fails', async () => {
        vi.mocked(installSkillsBatchViaSkillsCli).mockRejectedValue(new Error('Network offline'));

        const results = await installSkills({
            deps,
            noIgnore: true,
            projectDir: tempDir,
            selectedTools: [antigravity],
            skillNames: ['search-first'],
        });

        expect(installSkillsBatchViaSkillsCli).toHaveBeenCalledTimes(1);
        expect(installSkillViaSkillsCli).not.toHaveBeenCalled();
        expect(results).toEqual([
            { status: 'failed', toolId: 'antigravity', error: 'Network offline', skillName: 'search-first', toolName: antigravity.name },
        ]);
    });
});
