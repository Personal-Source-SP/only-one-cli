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
        ecmaVersion: 2022,
        sourceType: 'module',
        parser: tsParser,
        parserOptions: { ecmaFeatures: { jsx: true } },
    },
});

describe('Grouped ESLint v9 Custom Rules', () => {
    it('validates tests/no-trivial-assertions', () => {
        tsRuleTester.run('no-trivial-assertions', noTrivialAssertionsRule, {
            valid: [{ code: 'expect(user.id).toBe("u-1");', filename: 'user.test.ts' }],
            invalid: [
                { code: 'expect(res).toBeDefined();', filename: 'user.test.ts', errors: [{ messageId: 'trivialAssertion' }] },
                { code: 'expect(ok).toBe(true);', filename: 'user.spec.ts', errors: [{ messageId: 'trivialAssertion' }] },
            ],
        });
    });

    it('validates clean-code/async-safety (*Async must be awaited)', () => {
        tsRuleTester.run('async-safety', asyncSafetyRule, {
            valid: [
                { code: 'async function f() { const res = await loadAsync(); return res; }' },
                { code: 'async function f() { return await load(); }' },
            ],
            invalid: [{ code: 'function f() { loadAsync(); }', errors: [{ messageId: 'missingAwait' }] }],
        });
    });

    it('validates nestjs rules', () => {
        tsRuleTester.run('layer-boundaries-controller', layerBoundariesRule, {
            valid: [{ code: 'import { UserService } from "./user.service";', filename: 'user.controller.ts' }],
            invalid: [
                {
                    code: 'import { EntityManager } from "@mikro-orm/core";',
                    filename: 'user.controller.ts',
                    errors: [{ messageId: 'noDbInController' }, { messageId: 'noDbInController' }],
                },
            ],
        });

        tsRuleTester.run('layer-boundaries-service', layerBoundariesRule, {
            valid: [{ code: 'import { Injectable } from "@nestjs/common";', filename: 'user.service.ts' }],
            invalid: [
                {
                    code: 'import { Body } from "@nestjs/common";',
                    filename: 'user.service.ts',
                    errors: [{ messageId: 'noHttpInService' }],
                },
            ],
        });

        tsRuleTester.run('no-types-in-service', noTypesInServiceRule, {
            valid: [{ code: 'export class UserService {}', filename: 'user.service.ts' }],
            invalid: [
                {
                    code: 'export interface LocalDto { id: string; }',
                    filename: 'user.service.ts',
                    errors: [{ messageId: 'noTypesInService' }],
                },
            ],
        });

        tsRuleTester.run('layer-boundaries-dto', layerBoundariesRule, {
            valid: [{ code: 'import { IsString } from "class-validator";', filename: 'dtos/create-user.dto.ts' }],
            invalid: [
                {
                    code: 'import { User } from "../entities/user.entity";',
                    filename: 'dtos/create-user.dto.ts',
                    errors: [{ messageId: 'noDbCouplingInDto' }],
                },
            ],
        });

        tsRuleTester.run('no-hardcoded-exception-string', noHardcodedExceptionStringRule, {
            valid: [{ code: 'throw new NotFoundException(AppError.USER_NOT_FOUND);', filename: 'user.service.ts' }],
            invalid: [
                {
                    code: 'throw new NotFoundException("User not found");',
                    filename: 'user.service.ts',
                    errors: [{ messageId: 'hardcodedException' }],
                },
            ],
        });

        tsRuleTester.run('layer-boundaries-shared', layerBoundariesRule, {
            valid: [{ code: 'export const formatDate = (d: Date) => d.toISOString();', filename: 'src/shared/date.ts' }],
            invalid: [
                {
                    code: 'import { UserService } from "../modules/user/user.service";',
                    filename: 'src/shared/helper.ts',
                    errors: [{ messageId: 'noEntityInShared' }],
                },
            ],
        });
    });

    it('validates nextjs rules', () => {
        tsRuleTester.run('type-conventions', typeConventionsRule, {
            valid: [
                { code: 'interface ICardProps { title: string; }', filename: 'Card.tsx' },
                { code: 'export type User = { profile: UserProfile };', filename: 'src/types/user.ts' },
                { code: 'interface IButtonProps { label: string; }', filename: 'Button.tsx' },
                {
                    code: 'type ICardProps = { title: string };',
                    filename: 'Card.tsx',
                    options: [{ propsMustBeInterface: false }],
                },
            ],
            invalid: [
                {
                    code: 'type ICardProps = { title: string };',
                    filename: 'Card.tsx',
                    errors: [{ messageId: 'useInterface' }],
                },
                {
                    code: 'interface OrderRecord { id: string; }',
                    filename: 'OrderCard.tsx',
                    errors: [{ messageId: 'noDomainTypesInTsx' }],
                },
            ],
        });

        tsRuleTester.run('no-raw-fetch-in-ui', noRawFetchInUiRule, {
            valid: [{ code: 'const { data } = useUsers();', filename: 'components/UserList.tsx' }],
            invalid: [
                {
                    code: 'async function load() { return fetch("/api/users"); }',
                    filename: 'components/UserList.tsx',
                    errors: [{ messageId: 'noRawFetchInUi' }],
                },
            ],
        });

        tsRuleTester.run('client-boundary', clientBoundaryRule, {
            valid: [
                { code: '"use client";\nimport { useState } from "react";\nexport const W = () => useState(0);', filename: 'Widget.tsx' },
            ],
            invalid: [
                {
                    code: '"use client";\nimport fs from "node:fs";\nexport function Bad() { return <button onClick={() => {}}>x</button>; }',
                    filename: 'Widget.tsx',
                    errors: [{ messageId: 'noServerImportInClient' }],
                },
            ],
        });
    });
});
