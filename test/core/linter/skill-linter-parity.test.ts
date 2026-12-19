import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { describe, expect, it } from 'vitest';

import { validateNestStructure } from '../../../assets/agents/skills/only-one-nestjs-development/scripts/check-structure.js';
import { validateNextStructure } from '../../../assets/agents/skills/only-one-nextjs-development/scripts/check-structure.js';
import manifest from '../../../assets/devenv/linter/manifest.json' with { type: 'json' };

describe('Skill <-> Linter Parity & Structure Validators', () => {
    it('ensures every rule referenced in BE and FE SKILL.md exists in manifest.json', () => {
        const validIds = new Set(manifest.rules.map((r) => r.id));
        const skillPaths = [
            path.resolve(process.cwd(), 'assets/agents/skills/only-one-nestjs-development/SKILL.md'),
            path.resolve(process.cwd(), 'assets/agents/skills/only-one-nextjs-development/SKILL.md'),
        ];

        for (const skillPath of skillPaths) {
            const content = fs.readFileSync(skillPath, 'utf-8');
            const matches =
                content.match(/`(?:architecture|typescript|clean-code|reactjs|nextjs|nestjs|tests|design-system|i18n)\/[a-z0-9-]+`/g) ?? [];

            expect(matches.length).toBeGreaterThan(0);
            for (const raw of matches) {
                const ruleId = raw.slice(1, -1);
                expect(validIds.has(ruleId)).toBe(true);
            }
        }
    });

    it('detects rogue top-level src directories in NestJS projects', () => {
        const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'oo-nest-check-'));
        try {
            fs.mkdirSync(path.join(tmp, 'src', 'common'), { recursive: true });
            fs.mkdirSync(path.join(tmp, 'src', 'modules', 'user', 'controllers'), { recursive: true });
            fs.mkdirSync(path.join(tmp, 'src', 'modules', 'user', 'services', '_tests'), { recursive: true });
            fs.writeFileSync(path.join(tmp, 'src', 'modules', 'user', 'user.module.ts'), '');
            fs.writeFileSync(path.join(tmp, 'src', 'modules', 'user', 'user.profile.ts'), '');
            expect(validateNestStructure(tmp)).toEqual([]);

            fs.mkdirSync(path.join(tmp, 'src', 'rogue-dir'), { recursive: true });
            fs.mkdirSync(path.join(tmp, 'src', 'modules', 'user', 'profiles'), { recursive: true });
            const issues = validateNestStructure(tmp);
            expect(issues.some((i) => i.includes('src/rogue-dir'))).toBe(true);
            expect(issues.some((i) => i.includes('profiles'))).toBe(true);
        } finally {
            fs.rmSync(tmp, { force: true, recursive: true });
        }
    });

    it('detects rogue Pages Router and unexpected src directories in Next.js projects', () => {
        const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'oo-next-check-'));
        try {
            fs.mkdirSync(path.join(tmp, 'src', 'app', '(root)', 'users', 'hooks'), { recursive: true });
            fs.mkdirSync(path.join(tmp, 'src', 'utils', 'api'), { recursive: true });
            fs.mkdirSync(path.join(tmp, 'tests', 'components'), { recursive: true });
            fs.writeFileSync(path.join(tmp, 'src', 'app', '(root)', 'users', 'page.tsx'), '');
            fs.writeFileSync(path.join(tmp, 'src', 'app', '(root)', 'users', 'hooks', 'index.ts'), '');
            fs.writeFileSync(path.join(tmp, 'tests', 'components', 'Card.test.tsx'), '');
            expect(validateNextStructure(tmp)).toEqual([]);

            fs.mkdirSync(path.join(tmp, 'src', 'pages'), { recursive: true });
            fs.writeFileSync(path.join(tmp, 'src', 'app', '(root)', 'users', 'hooks.ts'), '');
            fs.writeFileSync(path.join(tmp, 'tests', 'flat.test.ts'), '');
            const issues = validateNextStructure(tmp);
            expect(issues.some((i) => i.includes('src/pages'))).toBe(true);
            expect(issues.some((i) => i.includes('hooks.ts'))).toBe(true);
            expect(issues.some((i) => i.includes('tests/flat.test.ts'))).toBe(true);
        } finally {
            fs.rmSync(tmp, { force: true, recursive: true });
        }
    });
});
