import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import tsParser from '@typescript-eslint/parser';
import { RuleTester } from 'eslint';
import { describe, expect, it } from 'vitest';

import { customRulesPlugin, presets } from '../../../assets/devenv/linter/index.js';
import manifest from '../../../assets/devenv/linter/manifest.json' with { type: 'json' };
import { architecturalBoundariesRule } from '../../../assets/devenv/linter/rules/architecture/architectural-boundaries.js';
import { directoryConventionsRule } from '../../../assets/devenv/linter/rules/architecture/directory-conventions.js';
import { maxParamsInterfaceRule } from '../../../assets/devenv/linter/rules/clean-code/max-params-interface.js';
import { classMemberOrderingRule } from '../../../assets/devenv/linter/rules/nestjs/class-member-ordering.js';
import { controllerResponseRule } from '../../../assets/devenv/linter/rules/nestjs/controller-response.js';
import { controllerStructureRule } from '../../../assets/devenv/linter/rules/nestjs/controller-structure.js';
import { noHardcodedExceptionStringRule } from '../../../assets/devenv/linter/rules/nestjs/no-hardcoded-exception-string.js';
import { noTypesInServiceRule } from '../../../assets/devenv/linter/rules/nestjs/no-types-in-service.js';
import { interfaceMemberOrderingRule } from '../../../assets/devenv/linter/rules/typescript/interface-member-ordering.js';

const tsRuleTester = new RuleTester({
    languageOptions: {
        ecmaVersion: 2022,
        sourceType: 'module',
        parser: tsParser,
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
        ];

        for (const removed of removedIds) {
            expect(ids.has(removed)).toBe(false);
        }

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
            valid: [
                { code: 'import { User } from "./user";', filename: '/app/domain/order.ts' },
                {
                    code: 'import type { Req } from "@/commands/run";',
                    filename: '/app/src/core/service.ts',
                    options: [{ allowTypeImports: true, boundaries: [{ layer: '/src/core/', cannotImportFrom: ['@/commands'] }] }],
                },
            ],
            invalid: [
                {
                    code: 'import { Db } from "/app/infra/db";',
                    filename: '/app/domain/user.ts',
                    errors: [{ messageId: 'forbiddenCrossImport' }],
                },
            ],
        });
    });

    it('validates upgraded global/interface-member-ordering', () => {
        tsRuleTester.run('interface-member-ordering', interfaceMemberOrderingRule, {
            valid: [
                { code: 'interface User { id: string; bio?: string; }' },
                { code: 'interface Skip { bio?: string; id: string; }', options: [{ ignoreInterfaces: ['Skip'] }] },
            ],
            invalid: [
                {
                    code: 'interface User { bio?: string; id: string; }',
                    output: 'interface User { id: string; bio?: string; }',
                    errors: [{ messageId: 'invalidMemberOrder' }],
                },
            ],
        });
    });

    it('validates global/max-params-interface', () => {
        tsRuleTester.run('max-params-interface', maxParamsInterfaceRule, {
            valid: [
                { code: 'function create(a: string, b: number, c: boolean) {}', filename: 'src/user.ts' },
                { code: 'function many(a: number, b: number, c: number, d: number) {}', filename: 'src/user.spec.ts' },
                { code: 'class Svc { constructor(a: number, b: number, c: number, d: number) {} }', filename: 'src/user.service.ts' },
            ],
            invalid: [
                {
                    code: 'function create(a: number, b: number, c: number, d: number) {}',
                    filename: 'src/user.ts',
                    errors: [{ messageId: 'tooManyParams' }],
                },
            ],
        });
    });

    it('validates merged global/directory-conventions', () => {
        const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'oo-barrel-'));
        const enumsWithIndex = path.join(tmpDir, 'ok', 'enums');
        const enumsWithoutIndex = path.join(tmpDir, 'bad', 'enums');
        fs.mkdirSync(enumsWithIndex, { recursive: true });
        fs.mkdirSync(enumsWithoutIndex, { recursive: true });
        fs.writeFileSync(path.join(enumsWithIndex, 'index.ts'), 'export {};\n');

        try {
            tsRuleTester.run('directory-conventions', directoryConventionsRule, {
                valid: [
                    {
                        code: 'export const X = 1;',
                        filename: '/repo/src/modules/auth/constants/errors/auth-error.ts',
                        options: [{ requireBarrelIndex: false }],
                    },
                    { code: 'export const X = 1;', filename: '/repo/src/modules/auth/constants/index.ts' },
                    { code: 'export enum Role { ADMIN }', filename: path.join(enumsWithIndex, 'role.enum.ts') },
                    {
                        code: 'export enum Role { ADMIN }',
                        filename: path.join(enumsWithoutIndex, 'role.enum.ts'),
                        options: [{ requireBarrelIndex: false }],
                    },
                ],
                invalid: [
                    {
                        code: 'export const X = 1;',
                        filename: '/repo/src/modules/auth/constants/auth-error.ts',
                        options: [{ requireBarrelIndex: false }],
                        errors: [{ messageId: 'requireConstantsSubfolder' }],
                    },
                    {
                        code: 'export enum Role { ADMIN }',
                        filename: path.join(enumsWithoutIndex, 'role.enum.ts'),
                        errors: [{ messageId: 'missingBarrelIndex' }],
                    },
                ],
            });
        } finally {
            fs.rmSync(tmpDir, { recursive: true, force: true });
        }
    });

    it('validates upgraded nestjs rules', () => {
        tsRuleTester.run('no-types-in-service', noTypesInServiceRule, {
            valid: [{ code: 'interface Local { id: string; }', filename: 'user.service.spec.ts' }],
            invalid: [
                { code: 'interface Local { id: string; }', filename: 'user.controller.ts', errors: [{ messageId: 'noTypesInService' }] },
            ],
        });

        tsRuleTester.run('no-hardcoded-exception-string', noHardcodedExceptionStringRule, {
            valid: [
                { code: 'throw new NotFoundException(AppError.NOT_FOUND);', filename: 'user.service.ts' },
                { code: 'throw new AppException({ ...UserError.NOT_FOUND, detail: id });', filename: 'user.service.ts' },
            ],
            invalid: [
                {
                    code: 'throw new NotFoundException("Missing");',
                    filename: 'user.service.ts',
                    errors: [{ messageId: 'hardcodedException' }],
                },
                {
                    code: 'throw new AppException({ code: "ERR" });',
                    filename: 'user.service.ts',
                    errors: [{ messageId: 'inlineExceptionObject' }],
                },
            ],
        });
    });

    it('validates merged nestjs ordering and controller rules', () => {
        tsRuleTester.run('class-member-ordering', classMemberOrderingRule, {
            valid: [
                { code: 'class S { constructor(private a: Svc, @InjectRepository(E) private r: Repo) {} }', filename: 'u.service.ts' },
                { code: 'class E { @Column() id: string; @Column({ nullable: true }) note?: string; }', filename: 'u.entity.ts' },
                { code: 'class S { pub() {} private priv() {} }', filename: 'u.service.ts' },
                {
                    code: 'class S {\nprivate priv() {}\npub() {}\n}',
                    filename: 'u.service.ts',
                    options: [{ serviceMethodOrdering: false }],
                },
            ],
            invalid: [
                {
                    code: 'class S { constructor(@InjectRepository(E) private r: Repo, private a: Svc) {} }',
                    output: 'class S { constructor(private a: Svc, @InjectRepository(E) private r: Repo) {} }',
                    filename: 'u.service.ts',
                    errors: [{ messageId: 'invalidConstructorDiOrder' }],
                },
                {
                    code: 'class E {\n@Column({ nullable: true }) note?: string;\n@Column() id: string;\n}',
                    output: 'class E {\n@Column() id: string;\n\n@Column({ nullable: true }) note?: string;\n}',
                    filename: 'u.entity.ts',
                    errors: [{ messageId: 'invalidEntityColumnOrder' }],
                },
                {
                    code: 'class S {\nprivate priv() {}\npub() {}\n}',
                    output: 'class S {\npub() {}\nprivate priv() {}\n}',
                    filename: 'u.service.ts',
                    errors: [{ messageId: 'invalidMethodOrder' }],
                },
            ],
        });

        tsRuleTester.run('controller-response', controllerResponseRule, {
            valid: [
                { code: 'class C { get() { return new UserDto(); } }', filename: 'u.controller.ts' },
                { code: 'class C { get() { return this.svc.find(); } }', filename: 'u.controller.ts' },
                {
                    code: 'class C { get() { return { id: 1 }; } }',
                    filename: 'u.controller.ts',
                    options: [{ requireDtoResponse: false }],
                },
            ],
            invalid: [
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

        tsRuleTester.run('controller-structure', controllerStructureRule, {
            valid: [
                {
                    code: 'class C {\n@Get({ summary: "ok", responseDto: Dto }) a() {}\n@Post({ summary: "ok", responseDto: Dto }) b() {}\n}',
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
                    code: 'class C { @Get("users") list() {} }',
                    filename: 'u.controller.ts',
                    errors: [{ messageId: 'requireRestApiOptionsObject' }],
                },
            ],
        });
    });
});
