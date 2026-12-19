import tsParser from '@typescript-eslint/parser';
import { RuleTester } from 'eslint';
import { describe, it } from 'vitest';

import { preferApiHooksRule } from '../../../../assets/devenv/linter/rules/nextjs/prefer-api-hooks.js';

const tsRuleTester = new RuleTester({
    languageOptions: {
        ecmaVersion: 2022,
        sourceType: 'module',
        parser: tsParser,
    },
});

describe('nextjs/prefer-api-hooks', () => {
    it('enforces @hooks/api wrappers, forbids fake form casts, and flags delete via useCustomMutationData', () => {
        tsRuleTester.run('prefer-api-hooks', preferApiHooksRule, {
            valid: [
                {
                    code: "import { useCustomDrawerForm, useCustomTable } from '@hooks';",
                    filename: 'src/app/(root)/users/hooks/useUsersPage.ts',
                },
                {
                    code: "import { useDrawerForm } from '@refinedev/antd';",
                    filename: 'src/hooks/api/useCustomDrawerForm.ts',
                },
                {
                    code: "import type { UseCustomDrawerFormResponse } from '@hooks';",
                    filename: 'src/app/(root)/users/components/UserDrawer.tsx',
                },
                {
                    code: "mutate.handleCustomMutationData({ url: '/undo', method: 'post', values: {} });",
                    filename: 'src/app/(root)/users/hooks/useUsersPage.ts',
                },
            ],
            invalid: [
                {
                    code: "import { useDrawerForm, useTable } from '@refinedev/antd';",
                    filename: 'src/app/(root)/users/hooks/useUsersPage.ts',
                    errors: [
                        { messageId: 'preferWrapperHook', data: { raw: 'useDrawerForm', source: '@refinedev/antd', replacement: 'useCustomDrawerForm' } },
                        { messageId: 'preferWrapperHook', data: { raw: 'useTable', source: '@refinedev/antd', replacement: 'useCustomTable' } },
                    ],
                },
                {
                    code: "import { useList, useCustomMutation } from '@refinedev/core';",
                    filename: 'src/app/(root)/users/hooks/useUsersPage.ts',
                    errors: [
                        { messageId: 'preferWrapperHook', data: { raw: 'useList', source: '@refinedev/core', replacement: 'useCustomList' } },
                        { messageId: 'preferWrapperHook', data: { raw: 'useCustomMutation', source: '@refinedev/core', replacement: 'useCustomMutationData or useCustomDelete' } },
                    ],
                },
                {
                    code: "const drawerForm = { close: onClose } as unknown as UseCustomDrawerFormResponse<IItem, IForm>;",
                    filename: 'src/app/(root)/asset-declaration/components/AssetCardDrawer.tsx',
                    errors: [{ messageId: 'noFakeFormResponse', data: { target: 'UseCustomDrawerFormResponse' } }],
                },
                {
                    code: "mutate.handleCustomMutationData({ url: '/items/1', method: 'delete' });",
                    filename: 'src/app/(root)/users/hooks/useUsersPage.ts',
                    errors: [{ messageId: 'preferCustomDelete' }],
                },
            ],
        });
    });
});
