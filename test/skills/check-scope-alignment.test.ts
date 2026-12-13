import { checkScopeAlignment } from '@assets/skills/only-one-apply/scripts/check-scope-alignment.js';
import { describe, expect, it } from 'vitest';

const SAMPLE_PLAN = `
## Section 4. File Changes
### 1. \`[NEW]\` \`src/a.ts\`
### 2. \`[MODIFY]\` \`src/sub/b.ts\`
`;

describe('only-one-apply Scope Alignment Checker', () => {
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
});
