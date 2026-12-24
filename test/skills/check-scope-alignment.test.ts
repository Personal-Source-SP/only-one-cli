import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import {
    captureBaselineSnapshot,
    checkScopeAlignment,
    clearBaselineSnapshot,
    computeSessionDelta,
    readGitChanges,
} from '@assets/skills/only-one-apply/scripts/check-scope-alignment.js';
import { afterEach, describe, expect, it } from 'vitest';

const SAMPLE_PLAN = `
## Section 4. File Changes
### 1. \`[NEW]\` \`src/a.ts\`
### 2. \`[MODIFY]\` \`src/sub/b.ts\`
`;

describe('only-one-apply Scope Alignment Checker', () => {
    const tempDirs: string[] = [];

    afterEach(() => {
        for (const dir of tempDirs.splice(0)) {
            rmSync(dir, { force: true, recursive: true });
        }
    });

    it('xác nhận aligned khi tập file thực tế khớp plan.md kể cả path Windows', () => {
        const res = checkScopeAlignment(SAMPLE_PLAN, ['src\\a.ts', './src/sub/b.ts']);
        expect(res.aligned).toBe(true);
        expect(res.unexpectedFiles).toEqual([]);
        expect(res.missingFiles).toEqual([]);
    });

    it('phát hiện scope drift và file chưa triển khai', () => {
        const res = checkScopeAlignment(SAMPLE_PLAN, ['src/a.ts', 'src/unplanned.ts']);
        expect(res.aligned).toBe(false);
        expect(res.unexpectedFiles).toEqual(['src/unplanned.ts']);
        expect(res.missingFiles).toEqual(['src/sub/b.ts']);
    });

    it('bỏ qua heading task nằm trong fenced code block khi kiểm tra scope', () => {
        const planWithDiff = [
            '## Section 4. File Changes',
            '### 1. `[MODIFY]` `src/real.ts`',
            '```diff',
            '+### 1. `[MODIFY]` `src/fake-in-diff.ts`',
            '```',
        ].join('\n');
        const res = checkScopeAlignment(planWithDiff, ['src/real.ts']);
        expect(res.aligned).toBe(true);
        expect(res.plannedFiles).toEqual(['src/real.ts']);
    });

    it('chỉ giữ delta file mới hoặc đổi SHA-256 hash so với baseline snapshot', () => {
        const dir = mkdtempSync(join(tmpdir(), 'only-one-scope-'));
        tempDirs.push(dir);
        writeFileSync(join(dir, 'old.ts'), 'v1', 'utf8');
        writeFileSync(join(dir, 'mutated.ts'), 'before', 'utf8');

        const taskKey = 'test-baseline-delta';
        captureBaselineSnapshot(dir, taskKey, ['old.ts', 'mutated.ts']);
        writeFileSync(join(dir, 'mutated.ts'), 'after', 'utf8');
        writeFileSync(join(dir, 'new.ts'), 'created', 'utf8');

        const delta = computeSessionDelta(dir, taskKey, ['old.ts', 'mutated.ts', 'new.ts']);
        clearBaselineSnapshot(dir, taskKey);
        expect(delta.sort()).toEqual(['mutated.ts', 'new.ts']);
    });

    describe('đọc thay đổi từ git', () => {
        const RENAME_PLAN = '### 1. `[RENAME]` `docs/new/a.md`';

        const createRepo = (files: string[]) => {
            const dir = mkdtempSync(join(tmpdir(), 'only-one-scope-git-'));
            tempDirs.push(dir);
            const git = (...args: string[]) => execFileSync('git', args, { cwd: dir, stdio: 'ignore' });
            mkdirSync(join(dir, 'docs/new'), { recursive: true });
            for (const file of files) writeFileSync(join(dir, file), `${file}\n`.repeat(20), 'utf8');
            git('init');
            git('add', '.');
            git('-c', 'user.name=t', '-c', 'user.email=t@example.com', '-c', 'commit.gpgsign=false', 'commit', '--no-verify', '-m', 'base');
            return { dir, git };
        };
        const check = (plan: string, dir: string) => {
            const { files, renames } = readGitChanges(dir);
            return checkScopeAlignment(plan, files, renames);
        };

        it('TC-01: khớp plan khi git mv file có block [RENAME]', () => {
            const { dir, git } = createRepo(['docs/a.md']);
            git('mv', 'docs/a.md', 'docs/new/a.md');
            expect(check(RENAME_PLAN, dir)).toMatchObject({ aligned: true, unexpectedFiles: [], missingFiles: [] });
        });

        it('TC-02: khớp plan khi file có dấu tiếng Việt và khoảng trắng', () => {
            const { dir } = createRepo(['docs/tài liệu.md']);
            writeFileSync(join(dir, 'docs/tài liệu.md'), 'changed', 'utf8');
            expect(check('### 1. `[MODIFY]` `docs/tài liệu.md`', dir).aligned).toBe(true);
        });

        it('TC-03: khớp plan khi ghi thành cặp [DELETE] và [NEW]', () => {
            const { dir, git } = createRepo(['docs/a.md']);
            git('mv', 'docs/a.md', 'docs/new/a.md');
            expect(check('### 1. `[DELETE]` `docs/a.md`\n### 2. `[NEW]` `docs/new/a.md`', dir).aligned).toBe(true);
        });

        it('TC-04: vẫn báo drift khi plan không ghi [RENAME] cho file đích', () => {
            const { dir, git } = createRepo(['docs/a.md', 'docs/b.md']);
            git('mv', 'docs/a.md', 'docs/new/a.md');
            git('mv', 'docs/b.md', 'docs/new/b.md');
            expect(check(RENAME_PLAN, dir).unexpectedFiles.sort()).toEqual(['docs/b.md', 'docs/new/b.md']);
            expect(check('### 1. `[NEW]` `docs/new/a.md`', dir).unexpectedFiles).toContain('docs/a.md');
        });

        it('TC-05: vẫn báo drift file cũ khi đổi tên bằng mv thường', () => {
            const { dir } = createRepo(['docs/a.md']);
            renameSync(join(dir, 'docs/a.md'), join(dir, 'docs/new/a.md'));
            expect(check(RENAME_PLAN, dir)).toMatchObject({ unexpectedFiles: ['docs/a.md'], missingFiles: [] });
        });
    });
});
