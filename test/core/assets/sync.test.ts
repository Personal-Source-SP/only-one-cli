import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { SKILLS } from '@assets/skills/index.js';
import { describe, expect, it } from 'vitest';

import type { ProgramDeps } from '@/cli/deps.js';
import { recordInstalledAssetsBatch } from '@/core/assets/lockfile.js';
import { applyAssetUpdates, inspectAssetUpdates, pruneAssetUpdates } from '@/core/assets/sync.js';
import { installSkills } from '@/core/skill/index.js';

describe('Asset Synchronization & Reconciliation', () => {
    it('identifies up-to-date and outdated assets in target project', async () => {
        const cwd = await mkdtemp(join(tmpdir(), 'sync-test-'));
        const ideaVersion = SKILLS.find((s) => s.name === 'only-one-idea')?.version ?? '0.0.1';
        const skillVersion = SKILLS.find((s) => s.name === 'c4-diagrams')?.version ?? '0.0.1';

        try {
            // Create mock files on disk
            await mkdir(join(cwd, '.agents/skills/only-one-idea'), { recursive: true });
            await writeFile(join(cwd, '.agents/skills/only-one-idea/SKILL.md'), '# idea');
            await mkdir(join(cwd, '.agents/skills/c4-diagrams'), { recursive: true });
            await writeFile(join(cwd, '.agents/skills/c4-diagrams/SKILL.md'), '# skill');

            await recordInstalledAssetsBatch(cwd, [
                { type: 'skills', id: 'only-one-idea', version: ideaVersion },
                { type: 'skills', id: 'c4-diagrams', version: skillVersion },
            ]);

            const result = await inspectAssetUpdates(cwd);
            expect(result.inspected).toHaveLength(2);
            expect(result.outdated).toHaveLength(0);
            expect(result.upToDate).toHaveLength(2);

            // Simulate outdated asset (version 0.0.0 is older than current version)
            await recordInstalledAssetsBatch(cwd, [{ type: 'skills', version: '0.0.0', id: 'only-one-idea' }]);

            const updatedResult = await inspectAssetUpdates(cwd);
            expect(updatedResult.outdated).toHaveLength(1);
            expect(updatedResult.outdated[0].id).toBe('only-one-idea');
            expect(updatedResult.outdated[0].status).toBe('outdated');
        } finally {
            await rm(cwd, { force: true, recursive: true });
        }
    });

    it('applies asset updates and persists latest version to lockfile', async () => {
        const cwd = await mkdtemp(join(tmpdir(), 'sync-test-'));

        try {
            await mkdir(join(cwd, '.agents/skills/only-one-idea'), { recursive: true });
            await writeFile(join(cwd, '.agents/skills/only-one-idea/SKILL.md'), '# idea');

            await recordInstalledAssetsBatch(cwd, [{ type: 'skills', version: '0.0.0', id: 'only-one-idea' }]);

            const inspect = await inspectAssetUpdates(cwd);
            expect(inspect.outdated).toHaveLength(1);

            const updateResult = await applyAssetUpdates(cwd, inspect.outdated);
            expect(updateResult.updated).toHaveLength(1);
            expect(updateResult.updated[0].id).toBe('only-one-idea');

            // Re-inspect to verify it is now up-to-date
            const postInspect = await inspectAssetUpdates(cwd);
            expect(postInspect.outdated).toHaveLength(0);
            expect(postInspect.upToDate).toHaveLength(1);
        } finally {
            await rm(cwd, { force: true, recursive: true });
        }
    });

    it('identifies missing assets when files are deleted on disk and restores them', async () => {
        const cwd = await mkdtemp(join(tmpdir(), 'sync-test-missing-'));
        const ideaVersion = SKILLS.find((s) => s.name === 'only-one-idea')?.version ?? '0.0.1';

        try {
            // Recorded in lockfile but file does NOT exist on disk
            await recordInstalledAssetsBatch(cwd, [{ type: 'skills', id: 'only-one-idea', version: ideaVersion }]);

            const inspect = await inspectAssetUpdates(cwd);
            expect(inspect.missing).toHaveLength(1);
            expect(inspect.missing[0].id).toBe('only-one-idea');
            expect(inspect.missing[0].status).toBe('missing');

            // Apply updates to restore missing asset
            const restoreResult = await applyAssetUpdates(cwd, inspect.missing);
            expect(restoreResult.restored).toHaveLength(1);
            expect(restoreResult.restored[0].id).toBe('only-one-idea');
            expect(existsSync(join(cwd, '.agents/skills/only-one-idea/SKILL.md'))).toBe(true);

            // Re-inspect: now it should be up-to-date
            const postInspect = await inspectAssetUpdates(cwd);
            expect(postInspect.missing).toHaveLength(0);
            expect(postInspect.upToDate).toHaveLength(1);
        } finally {
            await rm(cwd, { force: true, recursive: true });
        }
    });

    it('identifies removed assets and prunes them from disk and lockfile', async () => {
        const cwd = await mkdtemp(join(tmpdir(), 'sync-test-removed-'));

        try {
            // Create mock file for obsolete skill
            const orphanSkillDir = join(cwd, '.agents/skills/obsolete-skill');
            await mkdir(orphanSkillDir, { recursive: true });
            await writeFile(join(orphanSkillDir, 'SKILL.md'), '# Obsolete');

            // Record in lockfile as installed
            await recordInstalledAssetsBatch(cwd, [{ type: 'skills', version: '0.0.1', id: 'obsolete-skill' }]);

            const inspect = await inspectAssetUpdates(cwd);
            expect(inspect.removed).toHaveLength(1);
            expect(inspect.removed[0].id).toBe('obsolete-skill');
            expect(inspect.removed[0].status).toBe('removed');

            // Prune removed assets
            const pruneResult = await pruneAssetUpdates(cwd, inspect.removed);
            expect(pruneResult.pruned).toHaveLength(1);
            expect(pruneResult.pruned[0].id).toBe('obsolete-skill');
            expect(existsSync(orphanSkillDir)).toBe(false);

            // Re-inspect: no longer exists in lockfile
            const postInspect = await inspectAssetUpdates(cwd);
            expect(postInspect.removed).toHaveLength(0);
            expect(postInspect.inspected).toHaveLength(0);
        } finally {
            await rm(cwd, { force: true, recursive: true });
        }
    });

    it('prunes global numeric-prefixed rules, obsolete skills, and removed combos from IDE config dirs', async () => {
        const fakeHome = await mkdtemp(join(tmpdir(), 'sync-global-prune-'));

        try {
            const agyRulesDir = join(fakeHome, '.gemini', 'config', 'rules');
            const agySkillDir = join(fakeHome, '.gemini', 'config', 'skills', 'resolving-merge-conflicts');
            await mkdir(agyRulesDir, { recursive: true });
            await mkdir(agySkillDir, { recursive: true });
            await writeFile(join(agyRulesDir, '04-karpathy-ste100-discipline.md'), '# legacy rule');
            await writeFile(join(agySkillDir, 'SKILL.md'), '# legacy skill');

            await recordInstalledAssetsBatch(
                fakeHome,
                [
                    { type: 'rules', version: '0.0.3', id: 'karpathy-ste100-discipline' },
                    { type: 'skills', version: '0.0.1', id: 'resolving-merge-conflicts' },
                    { type: 'combos', version: '0.0.22', id: 'only-one-flow' },
                ],
                true,
            );

            const inspect = await inspectAssetUpdates(fakeHome, true);
            expect(inspect.removed.map((r) => r.id).sort()).toEqual([
                'karpathy-ste100-discipline',
                'only-one-flow',
                'resolving-merge-conflicts',
            ]);

            const pruneResult = await pruneAssetUpdates(fakeHome, inspect.removed, true);
            expect(pruneResult.failed).toHaveLength(0);
            expect(existsSync(join(agyRulesDir, '04-karpathy-ste100-discipline.md'))).toBe(false);
            expect(existsSync(agySkillDir)).toBe(false);
        } finally {
            await rm(fakeHome, { force: true, recursive: true });
        }
    });

    it('replaces the 4 legacy setup skills when only-one-setup is installed before prune', async () => {
        const cwd = await mkdtemp(join(tmpdir(), 'sync-test-setup-migration-'));
        const legacyIds = ['only-one-agent-setup', 'only-one-ide-setup', 'only-one-eslint-setup', 'only-one-herdr-setup'];
        const skillsRoot = join(cwd, '.claude/skills');

        try {
            for (const id of legacyIds) {
                await mkdir(join(skillsRoot, id), { recursive: true });
                await writeFile(join(skillsRoot, id, 'SKILL.md'), `# ${id}`);
            }

            await recordInstalledAssetsBatch(
                cwd,
                legacyIds.map((id) => ({ id, type: 'skills' as const, version: '0.0.1' })),
            );

            await installSkills({
                projectDir: cwd,
                skillNames: ['only-one-setup'],
                deps: { cwd, stdout: () => {} } as unknown as ProgramDeps,
                selectedTools: [{ value: 'claude', name: 'Claude Code', skillsDir: '.claude' }],
            });

            const inspect = await inspectAssetUpdates(cwd);
            expect(inspect.removed.map(({ id }) => id).sort()).toEqual([...legacyIds].sort());

            const result = await pruneAssetUpdates(cwd, inspect.removed);
            expect(result.failed).toEqual([]);
            expect(legacyIds.filter((id) => existsSync(join(skillsRoot, id)))).toEqual([]);

            for (const file of ['SKILL.md', 'references/agent-setup.md', 'references/ide-setup.md']) {
                expect(existsSync(join(skillsRoot, 'only-one-setup', file))).toBe(true);
            }
        } finally {
            await rm(cwd, { force: true, recursive: true });
        }
    });
});
