import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { listWorktreePrTasks } from '@assets/skills/only-one-teamwork/scripts/list-worktree-pr-tasks.js';
import { afterEach, describe, expect, it } from 'vitest';

function writePlan(tasksRoot: string, folder: string, status: string, applyMode: string, files: string[], dependsOn: string[] = []): void {
    const dir = join(tasksRoot, folder);
    mkdirSync(dir, { recursive: true });
    const fileBlocks = files.map((file, idx) => `### ${idx + 1}. \`[MODIFY]\` \`${file}\``);
    writeFileSync(
        join(dir, 'plan.md'),
        [
            '---',
            `status: ${status}`,
            `slug: ${folder.replace(/^\d{12}-/, '')}`,
            `apply_mode: ${applyMode}`,
            `depends_on: [${dependsOn.join(', ')}]`,
            '---',
            ...fileBlocks,
        ].join('\n'),
        'utf8',
    );
}

describe('only-one-apply listWorktreePrTasks', () => {
    const tempDirs: string[] = [];

    afterEach(() => {
        for (const dir of tempDirs.splice(0)) {
            rmSync(dir, { force: true, recursive: true });
        }
    });

    it('returns empty result when tasks directory does not exist', () => {
        const root = mkdtempSync(join(tmpdir(), 'only-one-wt-list-'));
        tempDirs.push(root);

        const res = listWorktreePrTasks(join(root, 'missing-tasks'));
        expect(res.total).toBe(0);
        expect(res.tasks).toEqual([]);
        expect(res.overlappingPairs).toEqual([]);
        expect(res.safeParallelBatches).toEqual([]);
    });

    it('filters only active worktree-no-merge tasks and separates overlapping files into sequential batches', () => {
        const root = mkdtempSync(join(tmpdir(), 'only-one-wt-list-'));
        tempDirs.push(root);

        writePlan(root, '202612201000-auth-api', 'planned', 'worktree-no-merge', ['src/auth.ts']);
        writePlan(root, '202612201100-billing-ui', 'planned', 'worktree-no-merge', ['src/billing.ts']);
        writePlan(root, '202612201200-auth-guard', 'in-progress', 'worktree-no-merge', ['src/auth.ts']);
        writePlan(root, '202612201300-local-fix', 'planned', 'current-branch', ['src/local.ts']);
        writePlan(root, '202612191000-old-pr', 'done', 'worktree-no-merge', ['src/old.ts']);

        const res = listWorktreePrTasks(root);
        expect(res.total).toBe(3);
        expect(res.tasks.map((t) => t.folder)).toEqual(['202612201000-auth-api', '202612201100-billing-ui', '202612201200-auth-guard']);
        expect(res.overlappingPairs).toEqual([{ file: 'src/auth.ts', tasks: ['202612201000-auth-api', '202612201200-auth-guard'] }]);
        expect(res.safeParallelBatches).toEqual([['202612201000-auth-api', '202612201100-billing-ui'], ['202612201200-auth-guard']]);
        expect(res.blockedTasks).toEqual([]);
    });

    it('holds tasks with unfinished depends_on in blockedTasks', () => {
        const root = mkdtempSync(join(tmpdir(), 'only-one-wt-list-'));
        tempDirs.push(root);

        writePlan(root, '202612201000-auth-api', 'planned', 'worktree-no-merge', ['src/auth.ts']);
        writePlan(root, '202612201100-auth-middleware', 'planned', 'worktree-no-merge', ['src/mw.ts'], ['auth-api']);
        writePlan(root, '202612191000-base-config', 'done', 'worktree-no-merge', ['src/cfg.ts']);
        writePlan(root, '202612201200-feature-x', 'planned', 'worktree-no-merge', ['src/x.ts'], ['base-config']);

        const res = listWorktreePrTasks(root);
        expect(res.blockedTasks).toEqual([{ folder: '202612201100-auth-middleware', waitingFor: ['auth-api'] }]);
        expect(res.safeParallelBatches).toEqual([['202612201000-auth-api', '202612201200-feature-x']]);
    });
});
