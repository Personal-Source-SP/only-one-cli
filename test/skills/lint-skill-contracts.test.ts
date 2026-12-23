import { existsSync, readdirSync, readFileSync } from 'node:fs';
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

    it('đảm bảo 100% skill only-one-* có quy tắc báo cáo Tiếng Việt', () => {
        const skillsRoot = path.resolve(process.cwd(), 'assets/agents/skills');
        const onlyOneDirs = readdirSync(skillsRoot, { withFileTypes: true })
            .filter((d) => d.isDirectory() && d.name.startsWith('only-one-'))
            .map((d) => d.name);

        const missingViRule = onlyOneDirs.filter((name) => {
            const file = path.join(skillsRoot, name, 'SKILL.md');

            if (!existsSync(file)) return true;

            return !/(Tiếng Việt|tiếng Việt|Vietnamese)/i.test(readFileSync(file, 'utf8'));
        });
        expect(missingViRule).toEqual([]);
    });

    it('khóa mẫu báo cáo Tiếng Việt gom nhóm Xóa/Sửa/Thêm (1 dòng/mục) trên 4 skill setup', () => {
        const skillsRoot = path.resolve(process.cwd(), 'assets/agents/skills');

        for (const name of ['only-one-agent-setup', 'only-one-ide-setup', 'only-one-eslint-setup', 'only-one-herdr-setup']) {
            const content = readFileSync(path.join(skillsRoot, name, 'SKILL.md'), 'utf8');
            expect(content).toContain('🔴 Sắp Xóa');
            expect(content).toContain('🟡 Sắp Sửa / Cập nhật');
            expect(content).toContain('🟢 Sắp Thêm mới');
            expect(content).toContain('<details>');
            expect(content).toMatch(/1 dòng riêng/i);
            expect(lintSkill(content).valid).toBe(true);
        }
    });

    it('only-one-herdr-setup chỉ ghi vào Herdr sau bước duyệt và luôn ghi đè khi cài', () => {
        const skillPath = path.resolve(process.cwd(), 'assets/agents/skills/only-one-herdr-setup/SKILL.md');
        const content = readFileSync(skillPath, 'utf8');
        const approval = content.indexOf('STOP and wait for explicit user approval');
        const switchAway = content.indexOf('layout.switch \'{"name":"main"}\'');
        const remove = content.indexOf('only-one setup --herdr remove --yes --json');
        expect(approval).toBeGreaterThan(-1);
        expect(content.slice(0, approval)).not.toContain('--yes');
        expect(content.indexOf('only-one setup --herdr install --force --yes --json')).toBeGreaterThan(approval);
        expect(switchAway).toBeGreaterThan(approval);
        expect(remove).toBeGreaterThan(switchAway);
    });

    it('khóa mẫu báo cáo Tiếng Việt gom nhóm Lỗi/Cảnh báo trên only-one-doctor', () => {
        const doctorPath = path.resolve(process.cwd(), 'assets/agents/skills/only-one-doctor/SKILL.md');
        const content = readFileSync(doctorPath, 'utf8');
        expect(content).toContain('❌ Lỗi cần xử lý');
        expect(content).toContain('⚠️ Cảnh báo / Cần cập nhật');
        expect(content).toContain('<details>');
        expect(content).toMatch(/1 dòng riêng/i);
        expect(lintSkill(content).valid).toBe(true);
    });
});
