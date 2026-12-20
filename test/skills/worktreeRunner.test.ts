import { execSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import {
    mergeWorktreeBack,
    pushWorktreeBranch,
    recommendApplyMode,
    resolveWorktreePath,
} from '../../assets/agents/skills/only-one-apply/scripts/worktree-runner.js';

describe('Worktree Runner Invariants', () => {
    const tempDirs: string[] = [];

    afterEach(() => {
        for (const dir of tempDirs.splice(0)) {
            rmSync(dir, { force: true, recursive: true });
        }
    });

    it('tính toán chính xác đường dẫn worktree theo slug', () => {
        const fakeRoot = 'd:/workspace/project';
        const slug = 'feature-auth';
        const expectedPath = resolveWorktreePath(fakeRoot, slug);
        expect(expectedPath.replace(/\\/g, '/')).toContain('.worktrees/feature-auth');
    });

    it('defaults to current-branch and switches only for preferWorktree or breaking refactor', () => {
        expect(recommendApplyMode({ fileCount: 2, waveCount: 1, isDirtyTree: false })).toBe('current-branch');
        expect(recommendApplyMode({ fileCount: 8, waveCount: 3, isDirtyTree: true })).toBe('current-branch');
        expect(recommendApplyMode({ fileCount: 4, waveCount: 2, isDirtyTree: true, preferWorktree: true })).toBe('worktree-auto-merge');
        expect(recommendApplyMode({ fileCount: 6, waveCount: 3, isDirtyTree: false, isBreakingOrLargeRefactor: true })).toBe(
            'worktree-no-merge',
        );
        expect(recommendApplyMode({ fileCount: 2, waveCount: 1, isDirtyTree: false, preferPrWorkflow: true })).toBe('worktree-no-merge');
    });

    it('blocks pushWorktreeBranch on protected branch', () => {
        const repoDir = mkdtempSync(join(tmpdir(), 'only-one-wt-push-'));
        tempDirs.push(repoDir);
        execSync('git init -b main', { cwd: repoDir, stdio: 'pipe' });
        execSync('git config user.email "test@only-one.dev"', { cwd: repoDir, stdio: 'pipe' });
        execSync('git config user.name "Test"', { cwd: repoDir, stdio: 'pipe' });
        writeFileSync(join(repoDir, 'README.md'), 'init\n', 'utf8');
        execSync('git add . && git commit -m "init"', { cwd: repoDir, stdio: 'pipe' });

        const res = pushWorktreeBranch({
            projectDir: repoDir,
            slug: 'demo-task',
            worktreePath: repoDir,
        });
        expect(res.success).toBe(false);
        expect(res.error).toContain('protected branch');
    });

    it('aborts mergeWorktreeBack safely without deleting worktree when root is dirty', () => {
        const repoDir = mkdtempSync(join(tmpdir(), 'only-one-wt-'));
        tempDirs.push(repoDir);
        execSync('git init', { cwd: repoDir, stdio: 'pipe' });
        execSync('git config user.email "test@only-one.dev"', { cwd: repoDir, stdio: 'pipe' });
        execSync('git config user.name "Test"', { cwd: repoDir, stdio: 'pipe' });
        writeFileSync(join(repoDir, 'README.md'), 'init\n', 'utf8');
        execSync('git add . && git commit -m "init"', { cwd: repoDir, stdio: 'pipe' });

        const wtPath = resolveWorktreePath(repoDir, 'demo-task');
        mkdirSync(wtPath, { recursive: true });
        writeFileSync(join(repoDir, 'dirty.txt'), 'uncommitted', 'utf8');

        const res = mergeWorktreeBack({ slug: 'demo-task', projectDir: repoDir });
        expect(res.success).toBe(false);
        expect(res.dirtyRoot).toBe(true);
        expect(existsSync(wtPath)).toBe(true);
    });
});
