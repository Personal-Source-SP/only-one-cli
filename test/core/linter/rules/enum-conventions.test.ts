import tsParser from '@typescript-eslint/parser';
import { RuleTester } from 'eslint';
import { describe, it } from 'vitest';

import { enumConventionsRule } from '../../../../assets/devenv/linter/rules/nestjs/enum-conventions.js';

const tsRuleTester = new RuleTester({
    languageOptions: {
        parser: tsParser,
        ecmaVersion: 2022,
        sourceType: 'module',
    },
});

describe('nestjs/enum-conventions', () => {
    it('enforces explicit string enums only in *.enum.ts files', () => {
        tsRuleTester.run('enum-conventions', enumConventionsRule, {
            valid: [
                {
                    filename: 'src/modules/users/enums/user-role.enum.ts',
                    code: "export enum UserRole { Admin = 'ADMIN', User = 'USER' }",
                },
                {
                    filename: 'src/utils/misc.ts',
                    code: 'export const X = 1; export enum A { One = 1 }',
                },
            ],
            invalid: [
                {
                    code: 'export enum UserRole { Admin }',
                    errors: [{ messageId: 'nonStringEnumMember' }],
                    filename: 'src/modules/users/enums/user-role.enum.ts',
                },
                {
                    code: 'export enum UserRole { Admin = 1 }',
                    errors: [{ messageId: 'nonStringEnumMember' }],
                    filename: 'src/modules/users/enums/user-role.enum.ts',
                },
                {
                    errors: [{ messageId: 'nonEnumExport' }],
                    filename: 'src/modules/users/enums/user-role.enum.ts',
                    code: "export const MAX = 5;\nexport enum UserRole { Admin = 'ADMIN' }",
                },
            ],
        });
    });
});
