import tsParser from '@typescript-eslint/parser';
import { RuleTester } from 'eslint';
import { describe, it } from 'vitest';

import { noTrivialAssertionsRule } from '../../../../assets/devenv/linter/rules/tests/no-trivial-assertions.js';
import { testsFolderLayoutRule } from '../../../../assets/devenv/linter/rules/tests/tests-folder-layout.js';

const tsRuleTester = new RuleTester({
    languageOptions: {
        ecmaVersion: 2022,
        sourceType: 'module',
        parser: tsParser,
    },
});

describe('Tests Group ESLint Rules', () => {
    it('validates tests/no-trivial-assertions', () => {
        tsRuleTester.run('no-trivial-assertions', noTrivialAssertionsRule, {
            valid: [{ code: 'expect(user.id).toBe("u-1");', filename: 'user.spec.ts' }],
            invalid: [{ code: 'expect(user).toBeDefined();', filename: 'user.spec.ts', errors: [{ messageId: 'trivialAssertion' }] }],
        });
    });

    it('validates tests/tests-folder-layout', () => {
        tsRuleTester.run('tests-folder-layout', testsFolderLayoutRule, {
            valid: [
                { code: 'export {};', filename: 'src/modules/user/services/_tests/user.spec.ts' },
                { code: 'export {};', filename: 'src/utils/_tests/format.spec.ts', options: [{ allowedFolders: ['utils'] }] },
                { code: 'export {};', filename: 'src/modules/user/dtos/user.dto.ts' },
                { code: 'export {};', filename: 'tests/components/Card.test.tsx' },
                { code: 'export {};', filename: 'tests/e2e/login.spec.ts' },
            ],
            invalid: [
                {
                    code: 'export {};',
                    filename: 'src/modules/user/dtos/_tests/user.spec.ts',
                    errors: [{ messageId: 'testsOutsideLogicFolder' }],
                },
                {
                    code: 'export {};',
                    filename: 'tests/Card.test.tsx',
                    errors: [{ messageId: 'flatFrontendTestFile' }],
                },
            ],
        });
    });
});
