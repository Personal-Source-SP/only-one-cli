import tsParser from '@typescript-eslint/parser';
import { RuleTester } from 'eslint';
import { describe, it } from 'vitest';

import { classMemberOrderingRule } from '../../../../assets/devenv/linter/rules/nestjs/class-member-ordering.js';
import { dtoLayoutRule } from '../../../../assets/devenv/linter/rules/nestjs/dto-layout.js';
import { noEntityInSharedRule } from '../../../../assets/devenv/linter/rules/nestjs/no-entity-in-shared.js';
import { noTypesInServiceRule } from '../../../../assets/devenv/linter/rules/nestjs/no-types-in-service.js';

const tsRuleTester = new RuleTester({
    languageOptions: {
        ecmaVersion: 2022,
        sourceType: 'module',
        parser: tsParser,
    },
});

describe('NestJS New & Upgraded ESLint Rules', () => {
    it('validates nestjs/dto-layout', () => {
        tsRuleTester.run('dto-layout', dtoLayoutRule, {
            valid: [
                { code: 'export class CreateUserDto {}', filename: 'src/modules/user/dtos/requests/create-user.dto.ts' },
                {
                    code: 'export class UserResDto { constructor(data?: Partial<UserResDto>) {} }',
                    filename: 'src/modules/user/dtos/responses/user.dto.ts',
                },
                { code: 'export * from "./requests";', filename: 'src/modules/user/dtos/index.ts' },
            ],
            invalid: [
                {
                    code: 'export class UserDto {}',
                    filename: 'src/modules/user/dtos/user.dto.ts',
                    errors: [{ messageId: 'dtoOutsideLayout' }],
                },
                {
                    code: 'export class UserResDto { id: string; }',
                    filename: 'src/modules/user/dtos/responses/user.dto.ts',
                    errors: [{ messageId: 'responseNeedsConstructor' }],
                },
                {
                    code: 'export class UserResDto { constructor(id: string) {} }',
                    filename: 'src/modules/user/dtos/responses/user.dto.ts',
                    errors: [{ messageId: 'constructorMustBeOptional' }],
                },
            ],
        });
    });

    it('validates merged nestjs/no-types-in-service with top-level declarations', () => {
        tsRuleTester.run('no-types-in-service', noTypesInServiceRule, {
            valid: [
                { code: 'export const formatName = (s: string) => s.trim();', filename: 'src/modules/user/helpers/user.helper.ts' },
                { code: 'const MAX = 10;', filename: 'src/modules/user/services/_tests/user.service.spec.ts' },
                {
                    code: 'const MAX = 10;',
                    filename: 'src/modules/user/services/user.service.ts',
                    options: [{ disallowTopLevelDeclarations: false }],
                },
            ],
            invalid: [
                {
                    code: 'const MAX = 10;',
                    filename: 'src/modules/user/services/user.service.ts',
                    errors: [{ messageId: 'noTopLevelDeclaration' }],
                },
                {
                    code: 'enum Role { ADMIN }',
                    filename: 'src/modules/user/controllers/user.controller.ts',
                    errors: [{ messageId: 'noTopLevelDeclaration' }],
                },
                {
                    code: 'interface ILocal { id: string; }',
                    filename: 'src/modules/user/services/user.service.ts',
                    errors: [{ messageId: 'noTypesInService' }],
                },
            ],
        });
    });

    it('validates upgraded nestjs/class-member-ordering with protected and #private', () => {
        tsRuleTester.run('class-member-ordering', classMemberOrderingRule, {
            valid: [
                {
                    code: 'class S { pub() {} protected prot() {} private priv() {} async #secret() {} }',
                    filename: 'src/modules/user/user.service.ts',
                },
            ],
            invalid: [
                {
                    code: 'class S {\nprivate priv() {}\nprotected prot() {}\n}',
                    output: 'class S {\nprotected prot() {}\nprivate priv() {}\n}',
                    filename: 'src/modules/user/user.service.ts',
                    errors: [{ messageId: 'invalidMethodOrder' }],
                },
            ],
        });
    });

    it('validates upgraded nestjs/no-entity-in-shared allowing modules constants', () => {
        tsRuleTester.run('no-entity-in-shared', noEntityInSharedRule, {
            valid: [
                {
                    code: 'import { USER_ERR } from "@/modules/user/constants/errors";',
                    filename: 'src/shared/error.helper.ts',
                },
            ],
            invalid: [
                {
                    code: 'import { UserService } from "@/modules/user/user.service";',
                    filename: 'src/shared/error.helper.ts',
                    errors: [{ messageId: 'noEntityInShared' }],
                },
            ],
        });
    });
});
