import { execSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { checkGitReadiness } from '@assets/skills/only-one-pr-git/scripts/check-git-status.js';
import { afterEach, describe, expect, it } from 'vitest';

function initRepo(): string {
    const dir = mkdtempSync(join(tmpdir(), 'only-one-pr-git-'));
    execSync('git init -b main', { cwd: dir, stdio: 'pipe' });
    execSync('git config user.email "test@only-one.dev"', { cwd: dir, stdio: 'pipe' });
    execSync('git config user.name "Test"', { cwd: dir, stdio: 'pipe' });
    writeFileSync(join(dir, 'README.md'), 'init\n', 'utf8');
    execSync('git add . && git commit -m "init"', { cwd: dir, stdio: 'pipe' });
    return dir;
}

describe('only-one-pr-git checkGitReadiness', () => {
    const tempDirs: string[] = [];

    afterEach(() => {
        for (const dir of tempDirs.splice(0)) {
            rmSync(dir, { force: true, recursive: true });
        }
    });

    it('returns readyForPr true for clean feature branch ahead of base branch', () => {
        const dir = initRepo();
        tempDirs.push(dir);
        execSync('git checkout -b task/demo', { cwd: dir, stdio: 'pipe' });
        writeFileSync(join(dir, 'feat.ts'), 'export const a = 1;\n', 'utf8');
        execSync('git add . && git commit -m "feat: add a"', { cwd: dir, stdio: 'pipe' });

        const res = checkGitReadiness(dir, 'main');
        expect(res.branch).toBe('task/demo');
        expect(res.baseBranch).toBe('main');
        expect(res.isClean).toBe(true);
        expect(res.aheadCommits).toBe(1);
        expect(res.readyForPr).toBe(true);
    });

    it('returns readyForPr false when feature branch has zero commits ahead of base', () => {
        const dir = initRepo();
        tempDirs.push(dir);
        execSync('git checkout -b task/empty', { cwd: dir, stdio: 'pipe' });

        const res = checkGitReadiness(dir, 'main');
        expect(res.isClean).toBe(true);
        expect(res.aheadCommits).toBe(0);
        expect(res.readyForPr).toBe(false);
    });
});
