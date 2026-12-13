import { classifyTaskSize } from '@assets/skills/only-one-do/scripts/classify-size.js';
import { describe, expect, it } from 'vitest';

describe('only-one-do Size Classifier', () => {
    it('phân loại tác vụ 1 file rõ ràng vào trivial và làn nhanh', () => {
        const res = classifyTaskSize({
            filesTouched: 1,
            hasContractOrDepChange: false,
            designAmbiguity: 'none',
        });
        expect(res.tier).toBe('trivial');
        expect(res.lane).toBe('fast');
        expect(res.entrySkill).toBe('only-one-flash');
        expect(res.humanGates).toBe(1);
    });

    it('ép tối thiểu standard khi chạm security dù chỉ 1 file', () => {
        const res = classifyTaskSize({
            filesTouched: 1,
            hasContractOrDepChange: false,
            designAmbiguity: 'none',
            touchesSecurity: true,
        });
        expect(res.tier).toBe('standard');
        expect(res.lane).toBe('full');
        expect(res.humanGates).toBe(2);
    });

    it('phân loại large khi sửa nhiều file và có nhiều câu hỏi mở', () => {
        const res = classifyTaskSize({
            filesTouched: 8,
            hasContractOrDepChange: true,
            designAmbiguity: 'high',
        });
        expect(res.tier).toBe('large');
        expect(res.lane).toBe('full');
        expect(res.phases).toContain('idea');
        expect(res.phases).toContain('plan');
    });

    it('định tuyến bugfix chưa rõ nguyên nhân vào làn debug độc lập dù chỉ 1 file', () => {
        const res = classifyTaskSize({
            intent: 'bugfix',
            filesTouched: 1,
            hasContractOrDepChange: false,
            designAmbiguity: 'none',
            rootCauseKnown: false,
        });
        expect(res.lane).toBe('debug');
        expect(res.entrySkill).toBe('only-one-debug');
        expect(res.humanGates).toBe(2);
        expect(res.phases).toEqual(['debug', 'apply', 'review', 'pr']);
    });

    it('cho phép bugfix 1 file rõ nguyên nhân không bảo mật đi làn nhanh flash', () => {
        const res = classifyTaskSize({
            intent: 'bugfix',
            filesTouched: 1,
            hasContractOrDepChange: false,
            designAmbiguity: 'none',
            rootCauseKnown: true,
        });
        expect(res.lane).toBe('fast');
        expect(res.entrySkill).toBe('only-one-flash');
    });

    it('ném lỗi khi filesTouched âm', () => {
        expect(() => classifyTaskSize({ filesTouched: -1, hasContractOrDepChange: false, designAmbiguity: 'none' })).toThrow(
            /filesTouched/i,
        );
    });
});
