import fs from 'node:fs/promises';
import path from 'node:path';

import { describe, expect, it } from 'vitest';

import { SKILLS } from '../../assets/agents/skills/index.js';

describe('Plan & Debug Skill Governance Contracts', () => {
    it('enforces static-only planning with unified diffs and forbids test/trial execution', async () => {
        const planDoc = await fs.readFile(path.resolve('assets/agents/skills/only-one-plan/SKILL.md'), 'utf-8');

        expect(planDoc).not.toContain('Run fast read-only test commands');
        expect(planDoc).toContain('STRICTLY FORBIDDEN to run tests, build, lint, or runtime trials');
        expect(planDoc).toContain('validate-plan.ts');
        expect(planDoc).toContain('Unified Diff');
        expect(planDoc).toContain('Static-Only Planning');
    });

    it('marks trial subagents as spec-only and removes apply-only red feedback loop guardrail', async () => {
        const planDoc = await fs.readFile(path.resolve('assets/agents/skills/only-one-plan/SKILL.md'), 'utf-8');

        expect(planDoc).toMatch(/terminal-runner.*Spec-Only/i);
        expect(planDoc).toMatch(/browser-tester.*Spec-Only/i);
        expect(planDoc).toMatch(/api-tester.*Spec-Only/i);
        expect(planDoc).not.toContain('Red Feedback Loop & Strict Circuit Breaker Invariant');
    });

    it('enforces concise Vietnamese handoff with single-line copyable apply command in only-one-debug', async () => {
        const debugDoc = await fs.readFile(path.resolve('assets/agents/skills/only-one-debug/SKILL.md'), 'utf-8');

        expect(debugDoc).not.toContain('Diagnosis & patch blueprint completed at:');
        expect(debugDoc).not.toContain('To apply the patch and run regression verification, execute:');
        expect(debugDoc).toMatch(/```text\r?\n\/only-one-apply only-one\/tasks\/<slug>\/debug\.md\r?\n```/);
        expect(debugDoc).toContain('Tiếng Việt');
    });

    it('bumps semver versions for only-one-plan and only-one-debug manifests', () => {
        const planSkill = SKILLS.find((s) => s.name === 'only-one-plan');
        const debugSkill = SKILLS.find((s) => s.name === 'only-one-debug');

        expect(planSkill?.version).toBe('0.0.18');
        expect(debugSkill?.version).toBe('0.0.15');
    });

    it('TC-01: only-one-apply sửa lỗi lint trong plan mà không hỏi, kể cả khi plan ghi "dừng hỏi"', async () => {
        const applyDoc = await fs.readFile(path.resolve('assets/agents/skills/only-one-apply/SKILL.md'), 'utf-8');
        const lintStep = applyDoc.split('**Lint & Format Self-Healing')[1].split('### Step 4b')[0];
        expect(lintStep).toContain('Bước này ưu tiên hơn plan: bỏ qua câu "dừng hỏi" hoặc "ghi nhận lỗi" về lint.');
        expect(lintStep).toContain('Cấm hỏi xác nhận khi còn lượt sửa và cách sửa nằm trong file thuộc plan.');
        expect(lintStep).toContain('Sau 3 lần vẫn lỗi, hoặc cách sửa cần file khác ngoài plan: dừng và báo cáo người dùng.');
    });

    it('TC-02: only-one-plan không được lập kết quả lint kiểu "dừng hỏi" hoặc "báo cáo lỗi có sẵn"', async () => {
        const planDoc = await fs.readFile(path.resolve('assets/agents/skills/only-one-plan/SKILL.md'), 'utf-8');
        expect(planDoc).toContain('Expect exit code 0 from every lint command.');
        expect(planDoc).toContain('Never plan "stop and ask" or "report pre-existing errors" as an outcome.');
        expect(planDoc).toContain('When a move or config change activates a lint rule, read that rule and plan its fixes in Section 4.');
    });

    it('TC-03: only-one-apply báo cáo nổi bật khi sửa lint 3 lần vẫn lỗi', async () => {
        const applyDoc = await fs.readFile(path.resolve('assets/agents/skills/only-one-apply/SKILL.md'), 'utf-8');
        const lintStep = applyDoc.split('**Lint & Format Self-Healing')[1].split('### Step 4b')[0];
        const report = lintStep.split('```markdown')[1]?.split('```')[0] ?? '';
        expect(report.trim()).toMatch(/^# 🛑 CẦN BẠN QUYẾT ĐỊNH: còn <n> lỗi ESLint sau 3 lần sửa/);
        const parts = ['**Vướng mắc**', '| File:dòng | Rule | Lỗi | Đã thử | Vì sao chưa được |', '**Đề xuất**', '👉 **Trả lời**'];
        const positions = parts.map((part) => report.indexOf(part));
        expect(positions).not.toContain(-1);
        expect(positions).toEqual([...positions].sort((a, b) => a - b));
    });
});
