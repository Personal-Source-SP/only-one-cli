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
});
