import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import {
    findPromotionCandidates,
    listProjectInstincts,
    promoteInstinct,
    pruneStaleInstincts,
    upsertInstinct,
} from '@assets/skills/only-one-evolve/scripts/instinct-store.js';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

describe('Project-Scoped Instincts Store (Continuous Learning v2)', () => {
    let storeDir: string;

    beforeEach(() => {
        storeDir = mkdtempSync(join(tmpdir(), 'only-one-instincts-'));
    });

    afterEach(() => {
        rmSync(storeDir, { recursive: true, force: true });
    });

    it('cô lập instincts theo project hash và tăng confidence khi lặp bằng chứng', () => {
        upsertInstinct(
            'repo-a',
            { id: 'prefer-pure-fn', trigger: 'writing helper', action: 'Use pure functions', evidence: 'obs1' },
            storeDir,
        );
        upsertInstinct(
            'repo-a',
            { id: 'prefer-pure-fn', trigger: 'writing helper', action: 'Use pure functions', evidence: 'obs2' },
            storeDir,
        );
        const updated = upsertInstinct(
            'repo-a',
            { id: 'prefer-pure-fn', trigger: 'writing helper', action: 'Use pure functions', evidence: 'obs3' },
            storeDir,
        );

        expect(updated.confidence).toBeGreaterThanOrEqual(0.6);
        expect(listProjectInstincts('repo-a', storeDir)).toHaveLength(1);
        expect(listProjectInstincts('repo-b', storeDir)).toHaveLength(0);
    });

    it('tìm ứng viên promote khi xuất hiện ở >= 2 repo và thăng hạng lên global', () => {
        upsertInstinct('repo-a', { id: 'validate-boundary', trigger: 'API input', action: 'Validate DTO', evidence: 'e1' }, storeDir);
        upsertInstinct('repo-b', { id: 'validate-boundary', trigger: 'API input', action: 'Validate DTO', evidence: 'e2' }, storeDir);

        const candidates = findPromotionCandidates(storeDir);
        expect(candidates.map((c) => c.id)).toContain('validate-boundary');

        const promoted = promoteInstinct('repo-a', 'validate-boundary', storeDir);
        expect(promoted.scope).toBe('global');
    });

    it('xóa sạch instincts chưa duyệt quá hạn TTL 30 ngày', () => {
        const oldDate = new Date(Date.now() - 35 * 24 * 60 * 60 * 1000).toISOString();
        upsertInstinct('repo-a', { id: 'stale-rule', trigger: 'old', action: 'old action', evidence: 'e0', updatedAt: oldDate }, storeDir);
        const pruned = pruneStaleInstincts(storeDir, 30);
        expect(pruned.removedCount).toBe(1);
        expect(listProjectInstincts('repo-a', storeDir)).toHaveLength(0);
    });
});
