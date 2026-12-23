import tsParser from '@typescript-eslint/parser';
import { RuleTester } from 'eslint';
import { describe, it } from 'vitest';

import { blueprintBaseClassesRule } from '../../../../assets/devenv/linter/rules/nestjs/blueprint-base-classes.js';
import { controllerConventionsRule } from '../../../../assets/devenv/linter/rules/nestjs/controller-conventions.js';
import { layerBoundariesRule } from '../../../../assets/devenv/linter/rules/nestjs/layer-boundaries.js';
import { profileConventionsRule } from '../../../../assets/devenv/linter/rules/nestjs/profile-conventions.js';
import { appRouterConventionsRule } from '../../../../assets/devenv/linter/rules/nextjs/app-router-conventions.js';
import { clientBoundaryRule } from '../../../../assets/devenv/linter/rules/nextjs/client-boundary.js';

const tsRuleTester = new RuleTester({
    languageOptions: {
        parser: tsParser,
        ecmaVersion: 2022,
        sourceType: 'module',
        parserOptions: { ecmaFeatures: { jsx: true } },
    },
});

describe('Consolidated Layer & Strict Blueprint Rules', () => {
    it('validates nestjs/layer-boundaries across controller, service, dto, and shared', () => {
        tsRuleTester.run('layer-boundaries', layerBoundariesRule, {
            valid: [
                { filename: 'user.controller.ts', code: 'import { UserService } from "./user.service";' },
                { filename: 'user.service.ts', code: 'import { Injectable } from "@nestjs/common";' },
                { filename: 'dtos/create-user.dto.ts', code: 'import { IsString } from "class-validator";' },
                { filename: 'src/shared/helper.ts', code: 'import { USER_ERR } from "@/modules/user/constants/errors";' },
            ],
            invalid: [
                {
                    filename: 'user.controller.ts',
                    code: 'import { Repository } from "typeorm";',
                    errors: [{ messageId: 'noDbInController' }, { messageId: 'noDbInController' }],
                },
                {
                    filename: 'user.service.ts',
                    errors: [{ messageId: 'noHttpInService' }],
                    code: 'import { Body } from "@nestjs/common";',
                },
                {
                    filename: 'dtos/create-user.dto.ts',
                    errors: [{ messageId: 'noDbCouplingInDto' }],
                    code: 'import { User } from "../entities/user.entity";',
                },
                {
                    filename: 'src/shared/helper.ts',
                    errors: [{ messageId: 'noEntityInShared' }],
                    code: 'import { UserService } from "../modules/user/user.service";',
                },
            ],
        });
    });

    it('validates nestjs/controller-conventions with ordering autofix and response checks', () => {
        tsRuleTester.run('controller-conventions', controllerConventionsRule, {
            valid: [
                {
                    filename: 'u.controller.ts',
                    code: 'class C {\n@Get({ summary: "ok", responseDto: Dto }) a() { return this.svc.list(); }\n@Post({ summary: "ok", responseDto: Dto }) b() { return new Dto(); }\n}',
                },
            ],
            invalid: [
                {
                    filename: 'u.controller.ts',
                    options: [{ requireRestApiDecorator: false }],
                    errors: [{ messageId: 'invalidEndpointOrder' }],
                    code: 'class C {\n@Post("b") b() {}\n@Get("a") a() {}\n}',
                    output: 'class C {\n@Get("a") a() {}\n\n@Post("b") b() {}\n}',
                },
                {
                    filename: 'u.controller.ts',
                    code: 'import { Get } from "@nestjs/common";',
                    errors: [{ messageId: 'forbidNestCommonHttpDecorator' }],
                },
                {
                    filename: 'u.controller.ts',
                    code: 'class C { get() { return { id: 1 }; } }',
                    errors: [{ messageId: 'forbidObjectLiteralReturn' }],
                },
                {
                    filename: 'u.controller.ts',
                    options: [{ requireDtoResponse: false }],
                    errors: [{ messageId: 'forbidManualResponseWrapper' }],
                    code: 'class C { get() { return { statusCode: 200, data: [] }; } }',
                },
            ],
        });
    });

    it('validates nestjs/profile-conventions for AutoMapper profiles', () => {
        tsRuleTester.run('profile-conventions', profileConventionsRule, {
            valid: [
                {
                    filename: 'src/modules/user/user.profile.ts',
                    code: 'import { AutomapperProfile } from "@automapper/nestjs";\nexport class UserProfile extends AutomapperProfile {}',
                },
            ],
            invalid: [
                {
                    code: 'export class UserProfile {}',
                    filename: 'src/modules/user/user.profile.ts',
                    errors: [{ messageId: 'mustExtendAutomapperProfile' }],
                },
                {
                    errors: [{ messageId: 'noDbInProfile' }],
                    filename: 'src/modules/user/user.profile.ts',
                    code: 'import { AutomapperProfile } from "@automapper/nestjs";\nimport { Repository } from "typeorm";\nexport class UserProfile extends AutomapperProfile {}',
                },
            ],
        });
    });

    it('validates nestjs/blueprint-base-classes', () => {
        tsRuleTester.run('blueprint-base-classes', blueprintBaseClassesRule, {
            valid: [
                {
                    filename: 'src/modules/user/controllers/user.controller.ts',
                    code: '@Access("USER")\nexport class UserController extends BaseController {}',
                },
                {
                    filename: 'src/modules/user/services/user.service.ts',
                    code: 'export class UserService extends BaseService {}',
                },
                {
                    filename: 'src/modules/user/entities/user.entity.ts',
                    code: 'export class UserEntity extends AbstractEntity {}',
                },
            ],
            invalid: [
                {
                    code: 'export class UserController {}',
                    filename: 'src/modules/user/controllers/user.controller.ts',
                    errors: [{ messageId: 'mustExtendBaseClass' }, { messageId: 'requireAccessDecorator' }],
                },
                {
                    code: 'export class UserService {}',
                    errors: [{ messageId: 'mustExtendBaseClass' }],
                    filename: 'src/modules/user/services/user.service.ts',
                },
                {
                    code: 'export class UserEntity {}',
                    errors: [{ messageId: 'mustExtendBaseClass' }],
                    filename: 'src/modules/user/entities/user.entity.ts',
                },
            ],
        });
    });

    it('validates nextjs/client-boundary', () => {
        tsRuleTester.run('client-boundary', clientBoundaryRule, {
            valid: [
                {
                    filename: 'src/components/Counter.tsx',
                    code: "'use client';\nimport { useState } from 'react';\nexport function Counter() { const [n] = useState(0); return <div>{n}</div>; }",
                },
            ],
            invalid: [
                {
                    filename: 'src/components/Bad.tsx',
                    errors: [{ messageId: 'noServerImportInClient' }],
                    code: '"use client";\nimport fs from "node:fs";\nexport function Bad() { return <button onClick={() => {}}>x</button>; }',
                },
                {
                    filename: 'src/components/StaticCard.tsx',
                    errors: [{ messageId: 'unnecessaryUseClient' }],
                    code: "'use client';\nexport function StaticCard() { return <div>Hello</div>; }",
                },
            ],
        });
    });

    it('validates nextjs/app-router-conventions', () => {
        tsRuleTester.run('app-router-conventions', appRouterConventionsRule, {
            valid: [
                { code: 'export const STATUS = "ACTIVE";', filename: '/repo/src/app/users/constants/status.ts' },
                {
                    filename: '/repo/src/app/users/page.tsx',
                    code: 'export default function Page() { return <div />; }',
                },
                {
                    filename: '/repo/src/app/users/hooks/_tests/useUsers.test.ts',
                    code: "import { useUsers } from '../useUsers';\nexport const testHook = () => useUsers;",
                },
            ],
            invalid: [
                { code: 'export const COLS = [];', errors: [{ messageId: 'columns' }], filename: '/repo/src/app/users/columns/user.ts' },
                {
                    code: 'export const x = 1;',
                    errors: [{ messageId: 'invalidRouteSubdir' }],
                    filename: '/repo/src/app/(root)/users/helpers/foo.ts',
                },
                {
                    code: 'export const helper = () => 1;',
                    filename: '/repo/src/app/users/page.tsx',
                    errors: [{ messageId: 'forbiddenNamedExport' }],
                },
                {
                    errors: [{ messageId: 'wrapper' }],
                    filename: '/repo/src/app/users/page.tsx',
                    code: '"use client";\nimport { UsersView } from "./components";\nexport default function Page() { return <UsersView />; }',
                },
            ],
        });
    });
});
