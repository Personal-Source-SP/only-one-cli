import tsParser from '@typescript-eslint/parser';
import { RuleTester } from 'eslint';
import { describe, it } from 'vitest';

import { classMemberOrderingRule } from '../../../../assets/devenv/linter/rules/nestjs/class-member-ordering.js';
import { dtoLayoutRule } from '../../../../assets/devenv/linter/rules/nestjs/dto-layout.js';
import { layerBoundariesRule } from '../../../../assets/devenv/linter/rules/nestjs/layer-boundaries.js';
import { noTypesInServiceRule } from '../../../../assets/devenv/linter/rules/nestjs/no-types-in-service.js';

const tsRuleTester = new RuleTester({
    languageOptions: {
        parser: tsParser,
        ecmaVersion: 2022,
        sourceType: 'module',
    },
});

describe('NestJS New & Upgraded ESLint Rules', () => {
    it('validates nestjs/dto-layout', () => {
        tsRuleTester.run('dto-layout', dtoLayoutRule, {
            valid: [
                { code: 'export class CreateUserDto {}', filename: 'src/modules/user/dtos/requests/create-user.dto.ts' },
                {
                    filename: 'src/modules/user/dtos/responses/user.dto.ts',
                    code: 'export class UserResDto { constructor(data?: Partial<UserResDto>) {} }',
                },
                { code: 'export * from "./requests";', filename: 'src/modules/user/dtos/index.ts' },
            ],
            invalid: [
                {
                    code: 'export class UserDto {}',
                    errors: [{ messageId: 'dtoOutsideLayout' }],
                    filename: 'src/modules/user/dtos/user.dto.ts',
                },
                {
                    code: 'export class UserResDto { id: string; }',
                    errors: [{ messageId: 'responseNeedsConstructor' }],
                    filename: 'src/modules/user/dtos/responses/user.dto.ts',
                },
                {
                    errors: [{ messageId: 'constructorMustBeOptional' }],
                    filename: 'src/modules/user/dtos/responses/user.dto.ts',
                    code: 'export class UserResDto { constructor(id: string) {} }',
                },
            ],
        });
    });

    it('validates merged nestjs/no-types-in-service with top-level declarations', () => {
        tsRuleTester.run('no-types-in-service', noTypesInServiceRule, {
            valid: [
                { filename: 'src/modules/user/helpers/user.helper.ts', code: 'export const formatName = (s: string) => s.trim();' },
                { code: 'const MAX = 10;', filename: 'src/modules/user/services/_tests/user.service.spec.ts' },
                {
                    code: 'const MAX = 10;',
                    options: [{ disallowTopLevelDeclarations: false }],
                    filename: 'src/modules/user/services/user.service.ts',
                },
            ],
            invalid: [
                {
                    code: 'const MAX = 10;',
                    errors: [{ messageId: 'noTopLevelDeclaration' }],
                    filename: 'src/modules/user/services/user.service.ts',
                },
                {
                    code: 'enum Role { ADMIN }',
                    errors: [{ messageId: 'noTopLevelDeclaration' }],
                    filename: 'src/modules/user/controllers/user.controller.ts',
                },
                {
                    code: 'interface ILocal { id: string; }',
                    errors: [{ messageId: 'noTypesInService' }],
                    filename: 'src/modules/user/services/user.service.ts',
                },
            ],
        });
    });

    it('validates upgraded nestjs/class-member-ordering with protected and #private', () => {
        tsRuleTester.run('class-member-ordering', classMemberOrderingRule, {
            valid: [
                {
                    filename: 'src/modules/user/user.service.ts',
                    code: 'class S { pub() {} protected prot() {} private priv() {} async #secret() {} }',
                },
            ],
            invalid: [
                {
                    filename: 'src/modules/user/user.service.ts',
                    errors: [{ messageId: 'invalidMethodOrder' }],
                    code: 'class S {\nprivate priv() {}\nprotected prot() {}\n}',
                    output: 'class S {\nprotected prot() {}\nprivate priv() {}\n}',
                },
            ],
        });
    });

    it('validates upgraded nestjs/layer-boundaries allowing modules constants in shared', () => {
        tsRuleTester.run('layer-boundaries', layerBoundariesRule, {
            valid: [
                {
                    filename: 'src/shared/error.helper.ts',
                    code: 'import { USER_ERR } from "@/modules/user/constants/errors";',
                },
            ],
            invalid: [
                {
                    filename: 'src/shared/error.helper.ts',
                    errors: [{ messageId: 'noEntityInShared' }],
                    code: 'import { UserService } from "@/modules/user/user.service";',
                },
            ],
        });
    });
});
