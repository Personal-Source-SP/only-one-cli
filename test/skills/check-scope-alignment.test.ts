import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import {
    captureBaselineSnapshot,
    checkScopeAlignment,
    clearBaselineSnapshot,
    computeSessionDelta,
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
            rmSync(dir, { recursive: true, force: true });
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
});
