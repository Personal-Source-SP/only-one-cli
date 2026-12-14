import tsParser from '@typescript-eslint/parser';
import { RuleTester } from 'eslint';
import { describe, it } from 'vitest';

import { noDirectReturnAwaitRule } from '../../../assets/devenv/linter/rules/global/no-direct-return-await.js';
import { noTrivialAssertionsRule } from '../../../assets/devenv/linter/rules/global/no-trivial-assertions.js';
import { noDbCouplingInDtoRule } from '../../../assets/devenv/linter/rules/nestjs/no-db-coupling-in-dto.js';
import { noDbInControllerRule } from '../../../assets/devenv/linter/rules/nestjs/no-db-in-controller.js';
import { noEntityInSharedRule } from '../../../assets/devenv/linter/rules/nestjs/no-entity-in-shared.js';
import { noHardcodedExceptionStringRule } from '../../../assets/devenv/linter/rules/nestjs/no-hardcoded-exception-string.js';
import { noHttpInServiceRule } from '../../../assets/devenv/linter/rules/nestjs/no-http-in-service.js';
import { noTypesInServiceRule } from '../../../assets/devenv/linter/rules/nestjs/no-types-in-service.js';
import { noDomainTypesInTsxRule } from '../../../assets/devenv/linter/rules/nextjs/no-domain-types-in-tsx.js';
import { noNestedInlineObjectTypeRule } from '../../../assets/devenv/linter/rules/nextjs/no-nested-inline-object-type.js';
import { noRawFetchInUiRule } from '../../../assets/devenv/linter/rules/nextjs/no-raw-fetch-in-ui.js';
import { noServerImportInClientRule } from '../../../assets/devenv/linter/rules/nextjs/no-server-import-in-client.js';
import { propsMustBeTypeAliasRule } from '../../../assets/devenv/linter/rules/nextjs/props-must-be-type-alias.js';

const tsRuleTester = new RuleTester({
    languageOptions: {
        ecmaVersion: 2022,
        sourceType: 'module',
        parser: tsParser,
        parserOptions: { ecmaFeatures: { jsx: true } },
    },
});

describe('Grouped ESLint v9 Custom Rules', () => {
    it('validates global/no-trivial-assertions', () => {
        tsRuleTester.run('no-trivial-assertions', noTrivialAssertionsRule, {
            valid: [{ code: 'expect(user.id).toBe("u-1");', filename: 'user.test.ts' }],
            invalid: [
                { code: 'expect(res).toBeDefined();', filename: 'user.test.ts', errors: [{ messageId: 'trivialAssertion' }] },
                { code: 'expect(ok).toBe(true);', filename: 'user.spec.ts', errors: [{ messageId: 'trivialAssertion' }] },
            ],
        });
    });

    it('validates global/no-direct-return-await', () => {
        tsRuleTester.run('no-direct-return-await', noDirectReturnAwaitRule, {
            valid: [{ code: 'async function f() { const res = await load(); return res; }' }],
            invalid: [{ code: 'async function f() { return await load(); }', errors: [{ messageId: 'directReturnAwait' }] }],
        });
    });

    it('validates nestjs rules', () => {
        tsRuleTester.run('no-db-in-controller', noDbInControllerRule, {
            valid: [{ code: 'import { UserService } from "./user.service";', filename: 'user.controller.ts' }],
            invalid: [
                {
                    code: 'import { EntityManager } from "@mikro-orm/core";',
                    filename: 'user.controller.ts',
                    errors: [{ messageId: 'noDbInController' }],
                },
            ],
        });

        tsRuleTester.run('no-http-in-service', noHttpInServiceRule, {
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

        tsRuleTester.run('no-db-coupling-in-dto', noDbCouplingInDtoRule, {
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

        tsRuleTester.run('no-entity-in-shared', noEntityInSharedRule, {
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
        tsRuleTester.run('props-must-be-type-alias', propsMustBeTypeAliasRule, {
            valid: [{ code: 'type CardProps = { title: string };', filename: 'Card.tsx' }],
            invalid: [
                {
                    code: 'interface CardProps { title: string; }',
                    filename: 'Card.tsx',
                    errors: [{ messageId: 'useTypeAlias' }],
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

        tsRuleTester.run('no-nested-inline-object-type', noNestedInlineObjectTypeRule, {
            valid: [{ code: 'export type User = { profile: UserProfile };', filename: 'src/types/user.ts' }],
            invalid: [
                {
                    code: 'export interface User { profile: { name: string }; }',
                    filename: 'src/types/user.ts',
                    errors: [{ messageId: 'noNestedInlineObject' }],
                },
            ],
        });

        tsRuleTester.run('no-domain-types-in-tsx', noDomainTypesInTsxRule, {
            valid: [{ code: 'type ButtonProps = { label: string };', filename: 'Button.tsx' }],
            invalid: [
                {
                    code: 'interface OrderRecord { id: string; }',
                    filename: 'OrderCard.tsx',
                    errors: [{ messageId: 'noDomainTypesInTsx' }],
                },
            ],
        });

        tsRuleTester.run('no-server-import-in-client', noServerImportInClientRule, {
            valid: [{ code: '"use client";\nimport { useState } from "react";', filename: 'Widget.tsx' }],
            invalid: [
                {
                    code: '"use client";\nimport fs from "node:fs";',
                    filename: 'Widget.tsx',
                    errors: [{ messageId: 'noServerImportInClient' }],
                },
            ],
        });
    });
});
