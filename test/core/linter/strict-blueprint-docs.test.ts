import fs from 'node:fs';
import path from 'node:path';

import { describe, expect, it } from 'vitest';

const BE_DIR = path.resolve(process.cwd(), 'assets/agents/skills/only-one-nestjs-development');
const FE_DIR = path.resolve(process.cwd(), 'assets/agents/skills/only-one-nextjs-development');

const FORBIDDEN_PATTERNS = [
    /@mikro-orm/,
    /@Property\(/,
    /new Collection</,
    /\bEntityManager\b/,
    /\bEntityRepository\b/,
    /\.isInitialized\(/,
    /next-i18next/,
    /src\/pages\//,
    /antd\/es\//,
    /\bListWrapper\b/,
    /\bOrderDetailDrawerProps\b/,
];

describe('Strict Blueprint Skill Docs (Zero Legacy Drift)', () => {
    it('verifies all 11 BE and 12 FE reference files exist with zero legacy drift terms', () => {
        const beRefs = fs.readdirSync(path.join(BE_DIR, 'references')).filter((f) => f.endsWith('.md'));
        const feRefs = fs.readdirSync(path.join(FE_DIR, 'references')).filter((f) => f.endsWith('.md'));

        expect(beRefs).toHaveLength(11);
        expect(feRefs).toHaveLength(12);

        const allFiles = [
            path.join(BE_DIR, 'SKILL.md'),
            path.join(FE_DIR, 'SKILL.md'),
            ...beRefs.map((f) => path.join(BE_DIR, 'references', f)),
            ...feRefs.map((f) => path.join(FE_DIR, 'references', f)),
        ];

        for (const file of allFiles) {
            const content = fs.readFileSync(file, 'utf-8');

            for (const pattern of FORBIDDEN_PATTERNS) {
                expect(content, `${path.basename(file)} matched forbidden ${pattern}`).not.toMatch(pattern);
            }
        }
    });

    it('enforces placement map keywords in BE and FE SKILL.md', () => {
        const beSkill = fs.readFileSync(path.join(BE_DIR, 'SKILL.md'), 'utf-8');
        const feSkill = fs.readFileSync(path.join(FE_DIR, 'SKILL.md'), 'utf-8');

        expect(beSkill).toContain('browserless');
        expect(beSkill).toContain('import-data');
        expect(feSkill).toContain('enums');
        expect(feSkill).toContain('contexts');
        expect(feSkill).toContain('utils');
    });
});
