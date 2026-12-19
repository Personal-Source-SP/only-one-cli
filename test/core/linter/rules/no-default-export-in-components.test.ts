import tsParser from '@typescript-eslint/parser';
import { RuleTester } from 'eslint';
import { describe, it } from 'vitest';

import { noDefaultExportInComponentsRule } from '../../../../assets/devenv/linter/rules/nextjs/no-default-export-in-components.js';

const tsRuleTester = new RuleTester({
    languageOptions: {
        ecmaVersion: 2022,
        sourceType: 'module',
        parser: tsParser,
    },
});

describe('nextjs/no-default-export-in-components', () => {
    it('forbids default exports inside src/components only', () => {
        tsRuleTester.run('no-default-export-in-components', noDefaultExportInComponentsRule, {
            valid: [
                { code: 'export const Button = () => null;', filename: 'src/components/Button.tsx' },
                { code: 'export default function Page() { return null; }', filename: 'src/app/users/page.tsx' },
            ],
            invalid: [
                {
                    code: 'export default function Button() { return null; }',
                    filename: 'src/components/Button.tsx',
                    errors: [{ messageId: 'noDefaultExportInComponents' }],
                },
            ],
        });
    });
});
