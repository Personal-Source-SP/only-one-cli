import tsParser from '@typescript-eslint/parser';
import { RuleTester } from 'eslint';
import { describe, it } from 'vitest';

import { noTrivialAssertionsRule } from '../../../../assets/devenv/linter/rules/tests/no-trivial-assertions.js';
import { testsFolderLayoutRule } from '../../../../assets/devenv/linter/rules/tests/tests-folder-layout.js';

const tsRuleTester = new RuleTester({
    languageOptions: {
        parser: tsParser,
        ecmaVersion: 2022,
        sourceType: 'module',
    },
});

describe('Tests Group ESLint Rules', () => {
    it('validates tests/no-trivial-assertions', () => {
        tsRuleTester.run('no-trivial-assertions', noTrivialAssertionsRule, {
            valid: [{ filename: 'user.spec.ts', code: 'expect(user.id).toBe("u-1");' }],
            invalid: [{ filename: 'user.spec.ts', code: 'expect(user).toBeDefined();', errors: [{ messageId: 'trivialAssertion' }] }],
        });
    });

    it('validates tests/tests-folder-layout', () => {
        tsRuleTester.run('tests-folder-layout', testsFolderLayoutRule, {
            invalid: [
                {
                    code: 'export {};',
                    errors: [{ messageId: 'testsOutsideLogicFolder' }],
                    filename: 'src/modules/user/dtos/_tests/user.spec.ts',
                },
                {
                    code: 'export {};',
                    filename: 'tests/Card.test.tsx',
                    errors: [{ messageId: 'flatFrontendTestFile' }],
                },
            ],
            valid: [
                { code: 'export {};', filename: 'src/modules/user/services/_tests/user.spec.ts' },
                { code: 'export {};', options: [{ allowedFolders: ['utils'] }], filename: 'src/utils/_tests/format.spec.ts' },
                { code: 'export {};', filename: 'src/modules/user/dtos/user.dto.ts' },
                { code: 'export {};', filename: 'tests/components/Card.test.tsx' },
                { code: 'export {};', filename: 'tests/e2e/login.spec.ts' },
            ],
        });
    });
});
