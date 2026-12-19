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
        rmSync(storeDir, { force: true, recursive: true });
    });

    it('cô lập instincts theo project hash và tăng confidence khi lặp bằng chứng', () => {
        upsertInstinct(
            'repo-a',
            { evidence: 'obs1', id: 'prefer-pure-fn', trigger: 'writing helper', action: 'Use pure functions' },
            storeDir,
        );
        upsertInstinct(
            'repo-a',
            { evidence: 'obs2', id: 'prefer-pure-fn', trigger: 'writing helper', action: 'Use pure functions' },
            storeDir,
        );
        const updated = upsertInstinct(
            'repo-a',
            { evidence: 'obs3', id: 'prefer-pure-fn', trigger: 'writing helper', action: 'Use pure functions' },
            storeDir,
        );

        expect(updated.confidence).toBeGreaterThanOrEqual(0.6);
        expect(listProjectInstincts('repo-a', storeDir)).toHaveLength(1);
        expect(listProjectInstincts('repo-b', storeDir)).toHaveLength(0);
    });

    it('tìm ứng viên promote khi xuất hiện ở >= 2 repo và thăng hạng lên global', () => {
        upsertInstinct('repo-a', { evidence: 'e1', trigger: 'API input', action: 'Validate DTO', id: 'validate-boundary' }, storeDir);
        upsertInstinct('repo-b', { evidence: 'e2', trigger: 'API input', action: 'Validate DTO', id: 'validate-boundary' }, storeDir);

        const candidates = findPromotionCandidates(storeDir);
        expect(candidates.map((c) => c.id)).toContain('validate-boundary');

        const promoted = promoteInstinct('repo-a', 'validate-boundary', storeDir);
        expect(promoted.scope).toBe('global');
    });

    it('xóa sạch instincts chưa duyệt quá hạn TTL 30 ngày', () => {
        const oldDate = new Date(Date.now() - 35 * 24 * 60 * 60 * 1000).toISOString();
        upsertInstinct('repo-a', { trigger: 'old', evidence: 'e0', id: 'stale-rule', updatedAt: oldDate, action: 'old action' }, storeDir);
        const pruned = pruneStaleInstincts(storeDir, 30);
        expect(pruned.removedCount).toBe(1);
        expect(listProjectInstincts('repo-a', storeDir)).toHaveLength(0);
    });
});
