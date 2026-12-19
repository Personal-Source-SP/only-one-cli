import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import tsParser from '@typescript-eslint/parser';
import { RuleTester } from 'eslint';
import { describe, expect, it } from 'vitest';

import { customRulesPlugin, presets } from '../../../assets/devenv/linter/index.js';
import manifest from '../../../assets/devenv/linter/manifest.json' with { type: 'json' };
import { architecturalBoundariesRule } from '../../../assets/devenv/linter/rules/architecture/architectural-boundaries.js';
import { nestjsStructureRule } from '../../../assets/devenv/linter/rules/architecture/nestjs-structure.js';
import { nextjsStructureRule } from '../../../assets/devenv/linter/rules/architecture/nextjs-structure.js';
import { classMemberOrderingRule } from '../../../assets/devenv/linter/rules/nestjs/class-member-ordering.js';
import { controllerConventionsRule } from '../../../assets/devenv/linter/rules/nestjs/controller-conventions.js';
import { noHardcodedExceptionStringRule } from '../../../assets/devenv/linter/rules/nestjs/no-hardcoded-exception-string.js';
import { noTypesInServiceRule } from '../../../assets/devenv/linter/rules/nestjs/no-types-in-service.js';
import { memberOrderingRule } from '../../../assets/devenv/linter/rules/typescript/member-ordering.js';

const tsRuleTester = new RuleTester({
    languageOptions: {
        parser: tsParser,
        ecmaVersion: 2022,
        sourceType: 'module',
    },
});

describe('Consolidated ESLint Rules & Manifest', () => {
    it('keeps 40 standalone rules across 11 groups with error defaultSeverity and README docs', () => {
        expect(manifest.groups).toEqual([
            'architecture',
            'typescript',
            'clean-code',
            'imports',
            'reactjs',
            'nextjs',
            'nestjs',
            'tests',
            'jest',
            'design-system',
            'i18n',
        ]);
        expect(manifest.rules).toHaveLength(40);
        expect(Object.keys(customRulesPlugin.rules)).toHaveLength(40);

        const ids = new Set(manifest.rules.map((r) => r.id));
        const removedIds = [
            'typescript/interface-member-ordering',
            'clean-code/object-key-order',
            'clean-code/max-params-interface',
            'global/no-direct-return-await',
            'global/no-blank-line-after-declaration',
            'global/constants-structure',
            'global/require-barrel-index',
            'nextjs/props-must-be-type-alias',
            'nextjs/no-nested-inline-object-type',
            'nextjs/no-domain-types-in-tsx',
            'nestjs/controller-dto-response',
            'nestjs/controller-standard-response',
            'nestjs/controller-endpoint-ordering',
            'nestjs/controller-rest-api-decorator',
            'nestjs/constructor-di-ordering',
            'nestjs/entity-column-ordering',
            'nestjs/service-method-ordering',
            'nestjs/bank-driver-layout',
            'nestjs/require-automap-decorator',
            'nextjs/react-hooks-order',
            'nestjs/no-db-in-controller',
            'nestjs/no-http-in-service',
            'nestjs/no-db-coupling-in-dto',
            'nestjs/no-entity-in-shared',
            'nestjs/controller-structure',
            'nestjs/controller-response',
            'nextjs/no-server-import-in-client',
            'nextjs/no-unnecessary-use-client',
            'nextjs/app-colocation',
            'nextjs/app-parts',
            'nextjs/no-wrapper-page',
            'architecture/directory-conventions',
            'nextjs/page-file-isolation',
        ];

        for (const removed of removedIds) {
            expect(ids.has(removed)).toBe(false);
        }

        const manualMemo = manifest.rules.find((r) => r.id === 'reactjs/no-manual-memo') as { optIn?: boolean } | undefined;
        expect(manualMemo?.optIn).toBe(true);

        const baseClasses = manifest.rules.find((r) => r.id === 'nestjs/blueprint-base-classes') as { optIn?: boolean } | undefined;
        expect(baseClasses?.optIn).toBeUndefined();

        for (const rule of manifest.rules) {
            expect(rule.defaultSeverity).toBe('error');
            const rulePath = path.resolve(process.cwd(), 'assets/devenv/linter/rules', rule.file);
            expect(fs.existsSync(rulePath)).toBe(true);
            expect(customRulesPlugin.rules[rule.ruleName as keyof typeof customRulesPlugin.rules]).toBeTruthy();
        }

        for (const stackPreset of Object.values(presets)) {
            for (const config of Object.values(stackPreset.rules)) {
                const level = Array.isArray(config) ? config[0] : config;
                expect(level).toBe('error');
            }
        }

        const readmePath = path.resolve(process.cwd(), 'assets/devenv/linter/rules/README.md');
        expect(fs.existsSync(readmePath)).toBe(true);
        const readme = fs.readFileSync(readmePath, 'utf-8');

        for (const rule of manifest.rules) {
            expect(readme).toContain(rule.ruleName);
        }
    });

    it('validates upgraded global/architectural-boundaries', () => {
        tsRuleTester.run('architectural-boundaries', architecturalBoundariesRule, {
            invalid: [
                {
                    filename: '/app/domain/user.ts',
                    code: 'import { Db } from "/app/infra/db";',
                    errors: [{ messageId: 'forbiddenCrossImport' }],
                },
            ],
            valid: [
                { filename: '/app/domain/order.ts', code: 'import { User } from "./user";' },
                {
                    filename: '/app/src/core/service.ts',
                    code: 'import type { Req } from "@/commands/run";',
                    options: [{ allowTypeImports: true, boundaries: [{ layer: '/src/core/', cannotImportFrom: ['@/commands'] }] }],
                },
            ],
        });
    });

    it('validates unified typescript/member-ordering', () => {
        tsRuleTester.run('member-ordering', memberOrderingRule, {
            valid: [
                { code: 'interface User { id: string; bio?: string; }' },
                { options: [{ ignoreInterfaces: ['Skip'] }], code: 'interface Skip { bio?: string; id: string; }' },
            ],
            invalid: [
                {
                    errors: [{ messageId: 'invalidMemberOrder' }],
                    code: 'interface User { bio?: string; id: string; }',
                    output: 'interface User { id: string; bio?: string; }',
                },
            ],
        });
    });

    it('validates split architecture/nestjs-structure and architecture/nextjs-structure', () => {
        const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'oo-barrel-'));
        const enumsWithIndex = path.join(tmpDir, 'ok', 'enums');
        const enumsWithoutIndex = path.join(tmpDir, 'bad', 'enums');
        fs.mkdirSync(enumsWithIndex, { recursive: true });
        fs.mkdirSync(enumsWithoutIndex, { recursive: true });
        fs.writeFileSync(path.join(enumsWithIndex, 'index.ts'), 'export {};\n');

        try {
            tsRuleTester.run('nestjs-structure', nestjsStructureRule, {
                invalid: [
                    {
                        code: 'export const X = 1;',
                        options: [{ requireBarrelIndex: false }],
                        errors: [{ messageId: 'requireConstantsSubfolder' }],
                        filename: '/repo/src/modules/auth/constants/auth-error.ts',
                    },
                    {
                        code: 'export class UserProfile {}',
                        options: [{ requireBarrelIndex: false }],
                        errors: [{ messageId: 'invalidModuleSubdir' }],
                        filename: '/repo/src/modules/user/profiles/user.profile.ts',
                    },
                    {
                        code: 'export const util = () => 1;',
                        options: [{ requireBarrelIndex: false }],
                        filename: '/repo/src/modules/user/utils/a.ts',
                        errors: [{ messageId: 'invalidModuleSubdir' }],
                    },
                    {
                        code: 'export enum Role { ADMIN }',
                        errors: [{ messageId: 'missingBarrelIndex' }],
                        filename: path.join(enumsWithoutIndex, 'role.enum.ts'),
                    },
                ],
                valid: [
                    {
                        code: 'export const X = 1;',
                        options: [{ requireBarrelIndex: false }],
                        filename: '/repo/src/modules/auth/constants/errors/auth-error.ts',
                    },
                    { code: 'export const X = 1;', filename: '/repo/src/modules/auth/constants/index.ts' },
                    {
                        code: 'export class UserProfile {}',
                        options: [{ requireBarrelIndex: false }],
                        filename: '/repo/src/modules/user/user.profile.ts',
                    },
                    {
                        code: 'export class UserDriver {}',
                        filename: '/repo/src/modules/bank/drivers/user.driver.ts',
                        options: [{ requireBarrelIndex: false, extraModuleDirs: ['drivers'] }],
                    },
                    { code: 'export enum Role { ADMIN }', filename: path.join(enumsWithIndex, 'role.enum.ts') },
                    {
                        code: 'export enum Role { ADMIN }',
                        options: [{ requireBarrelIndex: false }],
                        filename: path.join(enumsWithoutIndex, 'role.enum.ts'),
                    },
                ],
            });

            tsRuleTester.run('nextjs-structure', nextjsStructureRule, {
                valid: [
                    {
                        code: 'export const x = 1;',
                        options: [{ requireBarrelIndex: false }],
                        filename: '/repo/src/utils/api/client.ts',
                    },
                    {
                        code: 'export const useA = () => 1;',
                        filename: '/repo/src/hooks/api/useA.ts',
                        options: [{ requireBarrelIndex: false }],
                    },
                ],
                invalid: [
                    {
                        filename: '/repo/src/pages/index.tsx',
                        errors: [{ messageId: 'forbidPagesRouter' }],
                        code: 'export default function P() { return null; }',
                    },
                    {
                        code: 'export const x = 1;',
                        filename: '/repo/src/rogue/a.ts',
                        options: [{ requireBarrelIndex: false }],
                        errors: [{ messageId: 'invalidSrcDir' }],
                    },
                    {
                        code: 'export const x = 1;',
                        filename: '/repo/src/utils/misc/a.ts',
                        options: [{ requireBarrelIndex: false }],
                        errors: [{ messageId: 'invalidCategorySubdir' }],
                    },
                ],
            });
        } finally {
            fs.rmSync(tmpDir, { force: true, recursive: true });
        }
    });

    it('validates upgraded nestjs rules', () => {
        tsRuleTester.run('no-types-in-service', noTypesInServiceRule, {
            valid: [{ filename: 'user.service.spec.ts', code: 'interface Local { id: string; }' }],
            invalid: [
                { filename: 'user.controller.ts', code: 'interface Local { id: string; }', errors: [{ messageId: 'noTypesInService' }] },
            ],
        });

        tsRuleTester.run('no-hardcoded-exception-string', noHardcodedExceptionStringRule, {
            valid: [
                { filename: 'user.service.ts', code: 'throw new NotFoundException(AppError.NOT_FOUND);' },
                { filename: 'user.service.ts', code: 'throw new AppException({ ...UserError.NOT_FOUND, detail: id });' },
            ],
            invalid: [
                {
                    filename: 'user.service.ts',
                    errors: [{ messageId: 'hardcodedException' }],
                    code: 'throw new NotFoundException("Missing");',
                },
                {
                    filename: 'user.service.ts',
                    code: 'throw new AppException({ code: "ERR" });',
                    errors: [{ messageId: 'inlineExceptionObject' }],
                },
            ],
        });
    });

    it('validates merged nestjs ordering and controller rules', () => {
        tsRuleTester.run('class-member-ordering', classMemberOrderingRule, {
            valid: [
                { filename: 'u.service.ts', code: 'class S { constructor(private a: Svc, @InjectRepository(E) private r: Repo) {} }' },
                { filename: 'u.entity.ts', code: 'class E { @Column() id: string; @Column({ nullable: true }) note?: string; }' },
                { filename: 'u.service.ts', code: 'class S { pub() {} private priv() {} }' },
                {
                    filename: 'u.service.ts',
                    options: [{ serviceMethodOrdering: false }],
                    code: 'class S {\nprivate priv() {}\npub() {}\n}',
                },
            ],
            invalid: [
                {
                    filename: 'u.service.ts',
                    errors: [{ messageId: 'invalidConstructorDiOrder' }],
                    code: 'class S { constructor(@InjectRepository(E) private r: Repo, private a: Svc) {} }',
                    output: 'class S { constructor(private a: Svc, @InjectRepository(E) private r: Repo) {} }',
                },
                {
                    filename: 'u.entity.ts',
                    errors: [{ messageId: 'invalidEntityColumnOrder' }],
                    code: 'class E {\n@Column({ nullable: true }) note?: string;\n@Column() id: string;\n}',
                    output: 'class E {\n@Column() id: string;\n\n@Column({ nullable: true }) note?: string;\n}',
                },
                {
                    filename: 'u.service.ts',
                    errors: [{ messageId: 'invalidMethodOrder' }],
                    code: 'class S {\nprivate priv() {}\npub() {}\n}',
                    output: 'class S {\npub() {}\nprivate priv() {}\n}',
                },
            ],
        });

        tsRuleTester.run('controller-conventions', controllerConventionsRule, {
            valid: [
                {
                    filename: 'u.controller.ts',
                    code: 'class C {\n@Get({ summary: "ok", responseDto: Dto }) a() {}\n@Post({ summary: "ok", responseDto: Dto }) b() {}\n}',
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
                    code: 'class C { @Get("users") list() {} }',
                    errors: [{ messageId: 'requireRestApiOptionsObject' }],
                },
            ],
        });
    });
});
