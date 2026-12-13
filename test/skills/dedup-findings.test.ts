import {
    deduplicateFindings,
    detectSecurityTrigger,
    evaluateSkepticVerdicts,
} from '@assets/skills/only-one-review/scripts/dedup-findings.js';
import { describe, expect, it } from 'vitest';

describe('only-one-review Hybrid Deduplicator & Fail-Closed Verifier', () => {
    it('kích hoạt security trigger khi diff hoặc path chứa yếu tố nhạy cảm', () => {
        expect(detectSecurityTrigger('const token = jwt.verify(raw, secret);')).toBe(true);
        expect(detectSecurityTrigger('color: red;', ['src/styles/button.css'])).toBe(false);
    });

    it('gộp finding trùng evidence giữa nhiều chiều và giữ severity cao nhất', () => {
        const deduped = deduplicateFindings([
            {
                dimension: 'quality',
                ok: true,
                findings: [{ title: 'Raw SQL', severity: 'MEDIUM', file: 'src/db.ts', evidence: 'db.query(rawSql)' }],
            },
            {
                dimension: 'security',
                ok: true,
                findings: [
                    {
                        title: 'SQL Injection',
                        severity: 'CRITICAL',
                        file: 'src/db.ts',
                        evidence: 'db.query(rawSql)',
                        proof: 'Unsanitized input',
                    },
                ],
            },
        ]);
        expect(deduped.unique).toHaveLength(1);
        expect(deduped.unique[0].severity).toBe('CRITICAL');
        expect(deduped.unique[0].dimensions).toEqual(['quality', 'security']);
        expect(deduped.incomplete).toBe(false);
    });

    it('chỉ hạ lỗi xuống advisory khi skeptic bác bỏ với confidence >= 0.8', () => {
        const blocking = [
            { id: 'REV-HIGH-001', title: 'FP', severity: 'HIGH' as const, file: 'a.ts', evidence: 'x', dimensions: ['quality'] },
            { id: 'REV-HIGH-002', title: 'Uncertain', severity: 'HIGH' as const, file: 'b.ts', evidence: 'y', dimensions: ['quality'] },
        ];
        const out = evaluateSkepticVerdicts(blocking, {
            'REV-HIGH-001': { isReal: false, confidence: 0.9, reasoning: 'Guarded upstream' },
            'REV-HIGH-002': { isReal: false, confidence: 0.6, reasoning: 'Not sure' },
        });
        expect(out.advisory.map((f) => f.id)).toEqual(['REV-HIGH-001']);
        expect(out.blocking.map((f) => f.id)).toEqual(['REV-HIGH-002']);
        expect(out.verdict).toBe('CHANGES_REQUESTED');
    });

    it('giữ trạng thái fail-closed khi chiều reviewer thất bại hoặc verdict null', () => {
        const deduped = deduplicateFindings([{ dimension: 'security', ok: false, error: 'timeout', findings: [] }]);
        expect(deduped.incomplete).toBe(true);
        expect(deduped.failedDimensions).toHaveLength(1);
        const out = evaluateSkepticVerdicts([], {}, deduped.failedDimensions);
        expect(out.verdict).toBe('CHANGES_REQUESTED');
    });
});
