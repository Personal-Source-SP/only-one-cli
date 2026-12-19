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
                ok: true,
                dimension: 'quality',
                findings: [{ title: 'Raw SQL', file: 'src/db.ts', severity: 'MEDIUM', evidence: 'db.query(rawSql)' }],
            },
            {
                ok: true,
                dimension: 'security',
                findings: [
                    {
                        file: 'src/db.ts',
                        severity: 'CRITICAL',
                        title: 'SQL Injection',
                        proof: 'Unsanitized input',
                        evidence: 'db.query(rawSql)',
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
            { title: 'FP', file: 'a.ts', evidence: 'x', id: 'REV-HIGH-001', dimensions: ['quality'], severity: 'HIGH' as const },
            { file: 'b.ts', evidence: 'y', id: 'REV-HIGH-002', title: 'Uncertain', dimensions: ['quality'], severity: 'HIGH' as const },
        ];
        const out = evaluateSkepticVerdicts(blocking, {
            'REV-HIGH-002': { isReal: false, confidence: 0.6, reasoning: 'Not sure' },
            'REV-HIGH-001': { isReal: false, confidence: 0.9, reasoning: 'Guarded upstream' },
        });
        expect(out.advisory.map((f) => f.id)).toEqual(['REV-HIGH-001']);
        expect(out.blocking.map((f) => f.id)).toEqual(['REV-HIGH-002']);
        expect(out.verdict).toBe('CHANGES_REQUESTED');
    });

    it('giữ trạng thái fail-closed khi chiều reviewer thất bại hoặc verdict null', () => {
        const deduped = deduplicateFindings([{ ok: false, findings: [], error: 'timeout', dimension: 'security' }]);
        expect(deduped.incomplete).toBe(true);
        expect(deduped.failedDimensions).toHaveLength(1);
        const out = evaluateSkepticVerdicts([], {}, deduped.failedDimensions);
        expect(out.verdict).toBe('CHANGES_REQUESTED');
    });
});
