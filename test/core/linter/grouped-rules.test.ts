import tsParser from '@typescript-eslint/parser';
import { RuleTester } from 'eslint';
import { describe, it } from 'vitest';

import { asyncSafetyRule } from '../../../assets/devenv/linter/rules/clean-code/async-safety.js';
import { layerBoundariesRule } from '../../../assets/devenv/linter/rules/nestjs/layer-boundaries.js';
import { noHardcodedExceptionStringRule } from '../../../assets/devenv/linter/rules/nestjs/no-hardcoded-exception-string.js';
import { noTypesInServiceRule } from '../../../assets/devenv/linter/rules/nestjs/no-types-in-service.js';
import { clientBoundaryRule } from '../../../assets/devenv/linter/rules/nextjs/client-boundary.js';
import { noRawFetchInUiRule } from '../../../assets/devenv/linter/rules/reactjs/no-raw-fetch-in-ui.js';
import { typeConventionsRule } from '../../../assets/devenv/linter/rules/reactjs/type-conventions.js';
import { noTrivialAssertionsRule } from '../../../assets/devenv/linter/rules/tests/no-trivial-assertions.js';

const tsRuleTester = new RuleTester({
    languageOptions: {
        parser: tsParser,
        ecmaVersion: 2022,
        sourceType: 'module',
        parserOptions: { ecmaFeatures: { jsx: true } },
    },
});

describe('Grouped ESLint v9 Custom Rules', () => {
    it('validates tests/no-trivial-assertions', () => {
        tsRuleTester.run('no-trivial-assertions', noTrivialAssertionsRule, {
            valid: [{ filename: 'user.test.ts', code: 'expect(user.id).toBe("u-1");' }],
            invalid: [
                { filename: 'user.test.ts', code: 'expect(res).toBeDefined();', errors: [{ messageId: 'trivialAssertion' }] },
                { filename: 'user.spec.ts', code: 'expect(ok).toBe(true);', errors: [{ messageId: 'trivialAssertion' }] },
            ],
        });
    });

    it('validates clean-code/async-safety (*Async must be awaited)', () => {
        tsRuleTester.run('async-safety', asyncSafetyRule, {
            invalid: [{ code: 'function f() { loadAsync(); }', errors: [{ messageId: 'missingAwait' }] }],
            valid: [
                { code: 'async function f() { const res = await loadAsync(); return res; }' },
                { code: 'async function f() { return await load(); }' },
            ],
        });
    });

    it('validates nestjs rules', () => {
        tsRuleTester.run('layer-boundaries-controller', layerBoundariesRule, {
            valid: [{ filename: 'user.controller.ts', code: 'import { UserService } from "./user.service";' }],
            invalid: [
                {
                    filename: 'user.controller.ts',
                    code: 'import { EntityManager } from "@mikro-orm/core";',
                    errors: [{ messageId: 'noDbInController' }, { messageId: 'noDbInController' }],
                },
            ],
        });

        tsRuleTester.run('layer-boundaries-service', layerBoundariesRule, {
            valid: [{ filename: 'user.service.ts', code: 'import { Injectable } from "@nestjs/common";' }],
            invalid: [
                {
                    filename: 'user.service.ts',
                    errors: [{ messageId: 'noHttpInService' }],
                    code: 'import { Body } from "@nestjs/common";',
                },
            ],
        });

        tsRuleTester.run('no-types-in-service', noTypesInServiceRule, {
            valid: [{ filename: 'user.service.ts', code: 'export class UserService {}' }],
            invalid: [
                {
                    filename: 'user.service.ts',
                    errors: [{ messageId: 'noTypesInService' }],
                    code: 'export interface LocalDto { id: string; }',
                },
            ],
        });

        tsRuleTester.run('layer-boundaries-dto', layerBoundariesRule, {
            valid: [{ filename: 'dtos/create-user.dto.ts', code: 'import { IsString } from "class-validator";' }],
            invalid: [
                {
                    filename: 'dtos/create-user.dto.ts',
                    errors: [{ messageId: 'noDbCouplingInDto' }],
                    code: 'import { User } from "../entities/user.entity";',
                },
            ],
        });

        tsRuleTester.run('no-hardcoded-exception-string', noHardcodedExceptionStringRule, {
            valid: [{ filename: 'user.service.ts', code: 'throw new NotFoundException(AppError.USER_NOT_FOUND);' }],
            invalid: [
                {
                    filename: 'user.service.ts',
                    errors: [{ messageId: 'hardcodedException' }],
                    code: 'throw new NotFoundException("User not found");',
                },
            ],
        });

        tsRuleTester.run('layer-boundaries-shared', layerBoundariesRule, {
            valid: [{ filename: 'src/shared/date.ts', code: 'export const formatDate = (d: Date) => d.toISOString();' }],
            invalid: [
                {
                    filename: 'src/shared/helper.ts',
                    errors: [{ messageId: 'noEntityInShared' }],
                    code: 'import { UserService } from "../modules/user/user.service";',
                },
            ],
        });
    });

    it('validates nextjs rules', () => {
        tsRuleTester.run('type-conventions', typeConventionsRule, {
            invalid: [
                {
                    filename: 'Card.tsx',
                    errors: [{ messageId: 'useInterface' }],
                    code: 'type ICardProps = { title: string };',
                },
                {
                    filename: 'OrderCard.tsx',
                    code: 'interface OrderRecord { id: string; }',
                    errors: [{ messageId: 'noDomainTypesInTsx' }],
                },
            ],
            valid: [
                { filename: 'Card.tsx', code: 'interface ICardProps { title: string; }' },
                { filename: 'src/types/user.ts', code: 'export type User = { profile: UserProfile };' },
                { filename: 'Button.tsx', code: 'interface IButtonProps { label: string; }' },
                {
                    filename: 'Card.tsx',
                    options: [{ propsMustBeInterface: false }],
                    code: 'type ICardProps = { title: string };',
                },
            ],
        });

        tsRuleTester.run('no-raw-fetch-in-ui', noRawFetchInUiRule, {
            valid: [{ filename: 'components/UserList.tsx', code: 'const { data } = useUsers();' }],
            invalid: [
                {
                    filename: 'components/UserList.tsx',
                    errors: [{ messageId: 'noRawFetchInUi' }],
                    code: 'async function load() { return fetch("/api/users"); }',
                },
            ],
        });

        tsRuleTester.run('client-boundary', clientBoundaryRule, {
            valid: [
                { filename: 'Widget.tsx', code: '"use client";\nimport { useState } from "react";\nexport const W = () => useState(0);' },
            ],
            invalid: [
                {
                    filename: 'Widget.tsx',
                    errors: [{ messageId: 'noServerImportInClient' }],
                    code: '"use client";\nimport fs from "node:fs";\nexport function Bad() { return <button onClick={() => {}}>x</button>; }',
                },
            ],
        });
    });
});
