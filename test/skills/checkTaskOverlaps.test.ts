import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { checkTaskOverlaps } from '@assets/skills/only-one-plan/scripts/check-task-overlaps.js';
import { afterEach, describe, expect, it } from 'vitest';

function writeTaskFile(tasksRoot: string, folder: string, fileName: string, content: string): void {
    const dir = join(tasksRoot, folder);
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, fileName), content, 'utf8');
}

describe('only-one-plan Task Overlap Checker', () => {
    const tempDirs: string[] = [];

    afterEach(() => {
        for (const dir of tempDirs.splice(0)) {
            rmSync(dir, { force: true, recursive: true });
        }
    });

    it('returns empty result when tasks directory does not exist', () => {
        const root = mkdtempSync(join(tmpdir(), 'only-one-overlap-'));
        tempDirs.push(root);

        const res = checkTaskOverlaps(join(root, 'missing-tasks'));
        expect(res.hasOverlap).toBe(false);
        expect(res.checkedTasks).toBe(0);
        expect(res.fileOverlaps).toEqual([]);
        expect(res.topicOverlaps).toEqual([]);
        expect(res.suggestions).toEqual([]);
    });

    it('detects file overlaps between two planned tasks and ignores fenced diffs', () => {
        const root = mkdtempSync(join(tmpdir(), 'only-one-overlap-'));
        tempDirs.push(root);

        writeTaskFile(
            root,
            '202612201000-auth-refresh',
            'plan.md',
            [
                '---',
                'status: planned',
                'slug: auth-refresh',
                '---',
                '## Section 4. File Changes',
                '### 1. `[MODIFY]` `src/core/auth.ts`',
                '```diff',
                '+### 2. `[MODIFY]` `src/core/fake-in-diff.ts`',
                '```',
            ].join('\n'),
        );
        writeTaskFile(
            root,
            '202612201100-auth-logout',
            'plan.md',
            [
                '---',
                'status: planned',
                'slug: auth-logout',
                '---',
                '## Section 4. File Changes',
                '### 1. `[MODIFY]` `src/core/auth.ts`',
                '### 2. `[MODIFY]` `src/core/fake-in-diff.ts`',
            ].join('\n'),
        );
        writeTaskFile(
            root,
            '202612191000-old-auth',
            'plan.md',
            ['---', 'status: done', 'slug: old-auth', '---', '### 1. `[MODIFY]` `src/core/auth.ts`'].join('\n'),
        );

        const res = checkTaskOverlaps(root);
        expect(res.hasOverlap).toBe(true);
        expect(res.checkedTasks).toBe(2);
        expect(res.fileOverlaps).toEqual([{ file: 'src/core/auth.ts', tasks: ['202612201000-auth-refresh', '202612201100-auth-logout'] }]);
        expect(res.suggestions).toEqual(['merge', 'sequence', 'continue']);
    });

    it('detects topic overlap between two draft concepts without file diffs', () => {
        const root = mkdtempSync(join(tmpdir(), 'only-one-overlap-'));
        tempDirs.push(root);

        writeTaskFile(root, '202612201000-jwt-refresh-token', 'concept.md', '# JWT Refresh Token\n');
        writeTaskFile(root, '202612201100-refresh-jwt-token', 'concept.md', '# Refresh JWT Token\n');

        const res = checkTaskOverlaps(root);
        expect(res.hasOverlap).toBe(true);
        expect(res.topicOverlaps).toHaveLength(1);
        expect(res.topicOverlaps[0].tasks).toEqual(['202612201000-jwt-refresh-token', '202612201100-refresh-jwt-token']);
        expect(res.suggestions).toEqual(['merge', 'sequence', 'continue']);
    });
});
