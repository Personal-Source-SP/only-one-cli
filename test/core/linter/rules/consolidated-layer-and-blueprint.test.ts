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
        ecmaVersion: 2022,
        sourceType: 'module',
        parser: tsParser,
        parserOptions: { ecmaFeatures: { jsx: true } },
    },
});

describe('Consolidated Layer & Strict Blueprint Rules', () => {
    it('validates nestjs/layer-boundaries across controller, service, dto, and shared', () => {
        tsRuleTester.run('layer-boundaries', layerBoundariesRule, {
            valid: [
                { code: 'import { UserService } from "./user.service";', filename: 'user.controller.ts' },
                { code: 'import { Injectable } from "@nestjs/common";', filename: 'user.service.ts' },
                { code: 'import { IsString } from "class-validator";', filename: 'dtos/create-user.dto.ts' },
                { code: 'import { USER_ERR } from "@/modules/user/constants/errors";', filename: 'src/shared/helper.ts' },
            ],
            invalid: [
                {
                    code: 'import { Repository } from "typeorm";',
                    filename: 'user.controller.ts',
                    errors: [{ messageId: 'noDbInController' }, { messageId: 'noDbInController' }],
                },
                {
                    code: 'import { Body } from "@nestjs/common";',
                    filename: 'user.service.ts',
                    errors: [{ messageId: 'noHttpInService' }],
                },
                {
                    code: 'import { User } from "../entities/user.entity";',
                    filename: 'dtos/create-user.dto.ts',
                    errors: [{ messageId: 'noDbCouplingInDto' }],
                },
                {
                    code: 'import { UserService } from "../modules/user/user.service";',
                    filename: 'src/shared/helper.ts',
                    errors: [{ messageId: 'noEntityInShared' }],
                },
            ],
        });
    });

    it('validates nestjs/controller-conventions with ordering autofix and response checks', () => {
        tsRuleTester.run('controller-conventions', controllerConventionsRule, {
            valid: [
                {
                    code: 'class C {\n@Get({ summary: "ok", responseDto: Dto }) a() { return this.svc.list(); }\n@Post({ summary: "ok", responseDto: Dto }) b() { return new Dto(); }\n}',
                    filename: 'u.controller.ts',
                },
            ],
            invalid: [
                {
                    code: 'class C {\n@Post("b") b() {}\n@Get("a") a() {}\n}',
                    output: 'class C {\n@Get("a") a() {}\n\n@Post("b") b() {}\n}',
                    filename: 'u.controller.ts',
                    options: [{ requireRestApiDecorator: false }],
                    errors: [{ messageId: 'invalidEndpointOrder' }],
                },
                {
                    code: 'import { Get } from "@nestjs/common";',
                    filename: 'u.controller.ts',
                    errors: [{ messageId: 'forbidNestCommonHttpDecorator' }],
                },
                {
                    code: 'class C { get() { return { id: 1 }; } }',
                    filename: 'u.controller.ts',
                    errors: [{ messageId: 'forbidObjectLiteralReturn' }],
                },
                {
                    code: 'class C { get() { return { statusCode: 200, data: [] }; } }',
                    filename: 'u.controller.ts',
                    options: [{ requireDtoResponse: false }],
                    errors: [{ messageId: 'forbidManualResponseWrapper' }],
                },
            ],
        });
    });

    it('validates nestjs/profile-conventions for AutoMapper profiles', () => {
        tsRuleTester.run('profile-conventions', profileConventionsRule, {
            valid: [
                {
                    code: 'import { AutomapperProfile } from "@automapper/nestjs";\nexport class UserProfile extends AutomapperProfile {}',
                    filename: 'src/modules/user/user.profile.ts',
                },
            ],
            invalid: [
                {
                    code: 'export class UserProfile {}',
                    filename: 'src/modules/user/user.profile.ts',
                    errors: [{ messageId: 'mustExtendAutomapperProfile' }],
                },
                {
                    code: 'import { AutomapperProfile } from "@automapper/nestjs";\nimport { Repository } from "typeorm";\nexport class UserProfile extends AutomapperProfile {}',
                    filename: 'src/modules/user/user.profile.ts',
                    errors: [{ messageId: 'noDbInProfile' }],
                },
            ],
        });
    });

    it('validates nestjs/blueprint-base-classes', () => {
        tsRuleTester.run('blueprint-base-classes', blueprintBaseClassesRule, {
            valid: [
                {
                    code: '@Access("USER")\nexport class UserController extends BaseController {}',
                    filename: 'src/modules/user/controllers/user.controller.ts',
                },
                {
                    code: 'export class UserService extends BaseService {}',
                    filename: 'src/modules/user/services/user.service.ts',
                },
                {
                    code: 'export class UserEntity extends AbstractEntity {}',
                    filename: 'src/modules/user/entities/user.entity.ts',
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
                    filename: 'src/modules/user/services/user.service.ts',
                    errors: [{ messageId: 'mustExtendBaseClass' }],
                },
                {
                    code: 'export class UserEntity {}',
                    filename: 'src/modules/user/entities/user.entity.ts',
                    errors: [{ messageId: 'mustExtendBaseClass' }],
                },
            ],
        });
    });

    it('validates nextjs/client-boundary', () => {
        tsRuleTester.run('client-boundary', clientBoundaryRule, {
            valid: [
                {
                    code: "'use client';\nimport { useState } from 'react';\nexport function Counter() { const [n] = useState(0); return <div>{n}</div>; }",
                    filename: 'src/components/Counter.tsx',
                },
            ],
            invalid: [
                {
                    code: '"use client";\nimport fs from "node:fs";\nexport function Bad() { return <button onClick={() => {}}>x</button>; }',
                    filename: 'src/components/Bad.tsx',
                    errors: [{ messageId: 'noServerImportInClient' }],
                },
                {
                    code: "'use client';\nexport function StaticCard() { return <div>Hello</div>; }",
                    filename: 'src/components/StaticCard.tsx',
                    errors: [{ messageId: 'unnecessaryUseClient' }],
                },
            ],
        });
    });

    it('validates nextjs/app-router-conventions', () => {
        tsRuleTester.run('app-router-conventions', appRouterConventionsRule, {
            valid: [
                { code: 'export const STATUS = "ACTIVE";', filename: '/repo/src/app/users/constants/status.ts' },
                {
                    code: 'export default function Page() { return <div />; }',
                    filename: '/repo/src/app/users/page.tsx',
                },
            ],
            invalid: [
                { code: 'export const COLS = [];', filename: '/repo/src/app/users/columns/user.ts', errors: [{ messageId: 'columns' }] },
                {
                    code: 'export const x = 1;',
                    filename: '/repo/src/app/(root)/users/helpers/foo.ts',
                    errors: [{ messageId: 'invalidRouteSubdir' }],
                },
                {
                    code: 'export const helper = () => 1;',
                    filename: '/repo/src/app/users/page.tsx',
                    errors: [{ messageId: 'forbiddenNamedExport' }],
                },
                {
                    code: '"use client";\nimport { UsersView } from "./components";\nexport default function Page() { return <UsersView />; }',
                    filename: '/repo/src/app/users/page.tsx',
                    errors: [{ messageId: 'wrapper' }],
                },
            ],
        });
    });
});
