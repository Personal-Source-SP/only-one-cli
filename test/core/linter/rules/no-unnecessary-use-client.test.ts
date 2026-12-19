import tsParser from '@typescript-eslint/parser';
import { RuleTester } from 'eslint';
import { describe, it } from 'vitest';

import { noUnnecessaryUseClientRule } from '../../../../assets/devenv/linter/rules/nextjs/no-unnecessary-use-client.js';

const tsxRuleTester = new RuleTester({
    languageOptions: {
        ecmaVersion: 2022,
        sourceType: 'module',
        parser: tsParser,
        parserOptions: { ecmaFeatures: { jsx: true } },
    },
});

describe('nextjs/no-unnecessary-use-client', () => {
    it('flags unnecessary use client directive and allows valid client signals', () => {
        tsxRuleTester.run('no-unnecessary-use-client', noUnnecessaryUseClientRule, {
            valid: [
                { code: 'export function Card() { return <div>Hi</div>; }', filename: 'src/components/Card.tsx' },
                {
                    code: "'use client';\nimport { useState } from 'react';\nexport function Counter() { const [n] = useState(0); return <div>{n}</div>; }",
                    filename: 'src/components/Counter.tsx',
                },
                {
                    code: "'use client';\nexport function Btn() { return <button onClick={() => {}}>Go</button>; }",
                    filename: 'src/components/Btn.tsx',
                },
                {
                    code: "'use client';\nexport function InputBox() { return <input ref={null} />; }",
                    filename: 'src/components/InputBox.tsx',
                },
                {
                    code: "'use client';\nexport function Size() { return <div>{window.innerWidth}</div>; }",
                    filename: 'src/components/Size.tsx',
                },
                {
                    code: "'use client';\nimport { createContext } from 'react';\nexport const Ctx = createContext(null);",
                    filename: 'src/components/Ctx.tsx',
                },
                {
                    code: "'use client';\nimport { MotionBox } from 'framer-motion';\nexport function Box() { return <MotionBox />; }",
                    filename: 'src/components/Box.tsx',
                    options: [{ allowedImports: ['framer-motion'] }],
                },
                { code: "'use client';\nexport default function Page() { return <div>Page</div>; }", filename: 'src/app/users/page.tsx' },
            ],
            invalid: [
                {
                    code: "'use client';\nexport function StaticCard() { return <div>Hello</div>; }",
                    filename: 'src/components/StaticCard.tsx',
                    errors: [{ messageId: 'unnecessaryUseClient' }],
                },
                {
                    code: "'use client';\nexport const LABEL = 'Static';",
                    filename: 'src/constants/label.ts',
                    errors: [{ messageId: 'unnecessaryUseClient' }],
                },
                {
                    code: "'use client';\nimport { Other } from 'other-lib';\nexport function StaticObj() { const cfg = { window: 1 }; return <Other data={cfg} />; }",
                    filename: 'src/components/StaticObj.tsx',
                    errors: [{ messageId: 'unnecessaryUseClient' }],
                },
            ],
        });
    });
});
