import path from 'node:path';

import { lintSkill, validateAllSkills } from '@assets/skills/only-one-evolve/scripts/lint-skill.js';
import { describe, expect, it } from 'vitest';

describe('only-one-evolve Canonical Skill Contract Linter', () => {
    it('phát hiện đường dẫn stale assets/skills/ và bộ nhớ cũ only-one/rules.md', () => {
        const badSkill = `---
name: only-one-demo
description: Demo skill
---
# Demo
## Overview
Read only-one/rules.md and run npx tsx assets/skills/only-one-demo/scripts/run.ts
## Guardrails
- Keep safe.
`;
        const res = lintSkill(badSkill);
        expect(res.valid).toBe(false);
        expect(res.violations.some((v) => v.type === 'contract' && v.message.includes('assets/skills/'))).toBe(true);
        expect(res.violations.some((v) => v.type === 'contract' && v.message.includes('only-one/rules.md'))).toBe(true);
    });

    it('quét toàn bộ SDLC skills trong assets/agents/skills đạt 100% hợp lệ', () => {
        const skillsRoot = path.resolve(process.cwd(), 'assets/agents/skills');
        const report = validateAllSkills(skillsRoot);
        expect(report.totalChecked).toBeGreaterThanOrEqual(12);
        expect(report.failedSkills).toEqual([]);
        expect(report.allValid).toBe(true);
    });
});
