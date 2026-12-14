import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import tsParser from '@typescript-eslint/parser';
import { RuleTester } from 'eslint';
import { describe, expect, it } from 'vitest';

import { customRulesPlugin, presets } from '../../../assets/devenv/linter/index.js';
import manifest from '../../../assets/devenv/linter/manifest.json' with { type: 'json' };
import { architecturalBoundariesRule } from '../../../assets/devenv/linter/rules/global/architectural-boundaries.js';
import { constantsStructureRule } from '../../../assets/devenv/linter/rules/global/constants-structure.js';
import { interfaceMemberOrderingRule } from '../../../assets/devenv/linter/rules/global/interface-member-ordering.js';
import { maxParamsInterfaceRule } from '../../../assets/devenv/linter/rules/global/max-params-interface.js';
import { requireBarrelIndexRule } from '../../../assets/devenv/linter/rules/global/require-barrel-index.js';
import { constructorDiOrderingRule } from '../../../assets/devenv/linter/rules/nestjs/constructor-di-ordering.js';
import { controllerDtoResponseRule } from '../../../assets/devenv/linter/rules/nestjs/controller-dto-response.js';
import { controllerEndpointOrderingRule } from '../../../assets/devenv/linter/rules/nestjs/controller-endpoint-ordering.js';
import { controllerRestApiDecoratorRule } from '../../../assets/devenv/linter/rules/nestjs/controller-rest-api-decorator.js';
import { controllerStandardResponseRule } from '../../../assets/devenv/linter/rules/nestjs/controller-standard-response.js';
import { entityColumnOrderingRule } from '../../../assets/devenv/linter/rules/nestjs/entity-column-ordering.js';
import { noHardcodedExceptionStringRule } from '../../../assets/devenv/linter/rules/nestjs/no-hardcoded-exception-string.js';
import { noTypesInServiceRule } from '../../../assets/devenv/linter/rules/nestjs/no-types-in-service.js';
import { serviceMethodOrderingRule } from '../../../assets/devenv/linter/rules/nestjs/service-method-ordering.js';

const tsRuleTester = new RuleTester({
    languageOptions: {
        ecmaVersion: 2022,
        sourceType: 'module',
        parser: tsParser,
    },
});

describe('Consolidated ESLint Rules & Manifest', () => {
    it('keeps 30 standalone rules with error defaultSeverity', () => {
        expect(manifest.rules).toHaveLength(30);
        expect(Object.keys(customRulesPlugin.rules)).toHaveLength(30);

        const ids = new Set(manifest.rules.map((r) => r.id));
        expect(ids.has('nestjs/bank-driver-layout')).toBe(false);
        expect(ids.has('nestjs/require-automap-decorator')).toBe(false);

        for (const rule of manifest.rules) {
            expect(rule.defaultSeverity).toBe('error');
            const rulePath = path.resolve(process.cwd(), 'assets/devenv/linter/rules', rule.file);
            expect(fs.existsSync(rulePath)).toBe(true);
            expect(customRulesPlugin.rules[rule.ruleName as keyof typeof customRulesPlugin.rules]).toBeTruthy();
        }

        for (const groupRules of Object.values(presets)) {
            for (const level of Object.values(groupRules)) {
                expect(level).toBe('error');
            }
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

    it('validates global/constants-structure', () => {
        tsRuleTester.run('constants-structure', constantsStructureRule, {
            valid: [
                { code: 'export const X = 1;', filename: '/repo/src/modules/auth/constants/errors/auth-error.ts' },
                { code: 'export const X = 1;', filename: '/repo/src/modules/auth/constants/index.ts' },
            ],
            invalid: [
                {
                    code: 'export const X = 1;',
                    filename: '/repo/src/modules/auth/constants/auth-error.ts',
                    errors: [{ messageId: 'requireConstantsSubfolder' }],
                },
            ],
        });
    });

    it('validates global/require-barrel-index', () => {
        const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'oo-barrel-'));
        const enumsWithIndex = path.join(tmpDir, 'ok', 'enums');
        const enumsWithoutIndex = path.join(tmpDir, 'bad', 'enums');
        fs.mkdirSync(enumsWithIndex, { recursive: true });
        fs.mkdirSync(enumsWithoutIndex, { recursive: true });
        fs.writeFileSync(path.join(enumsWithIndex, 'index.ts'), 'export {};\n');

        try {
            tsRuleTester.run('require-barrel-index', requireBarrelIndexRule, {
                valid: [{ code: 'export enum Role { ADMIN }', filename: path.join(enumsWithIndex, 'role.enum.ts') }],
                invalid: [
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

    it('validates new nestjs ordering and controller rules', () => {
        tsRuleTester.run('constructor-di-ordering', constructorDiOrderingRule, {
            valid: [{ code: 'class S { constructor(private a: Svc, @InjectRepository(E) private r: Repo) {} }', filename: 'u.service.ts' }],
            invalid: [
                {
                    code: 'class S { constructor(@InjectRepository(E) private r: Repo, private a: Svc) {} }',
                    output: 'class S { constructor(private a: Svc, @InjectRepository(E) private r: Repo) {} }',
                    filename: 'u.service.ts',
                    errors: [{ messageId: 'invalidConstructorDiOrder' }],
                },
            ],
        });

        tsRuleTester.run('entity-column-ordering', entityColumnOrderingRule, {
            valid: [{ code: 'class E { @Column() id: string; @Column({ nullable: true }) note?: string; }', filename: 'u.entity.ts' }],
            invalid: [
                {
                    code: 'class E {\n@Column({ nullable: true }) note?: string;\n@Column() id: string;\n}',
                    output: 'class E {\n@Column() id: string;\n\n@Column({ nullable: true }) note?: string;\n}',
                    filename: 'u.entity.ts',
                    errors: [{ messageId: 'invalidEntityColumnOrder' }],
                },
            ],
        });

        tsRuleTester.run('service-method-ordering', serviceMethodOrderingRule, {
            valid: [{ code: 'class S { pub() {} private priv() {} }', filename: 'u.service.ts' }],
            invalid: [
                {
                    code: 'class S {\nprivate priv() {}\npub() {}\n}',
                    output: 'class S {\npub() {}\n\nprivate priv() {}\n}',
                    filename: 'u.service.ts',
                    errors: [{ messageId: 'invalidMethodOrder' }],
                },
            ],
        });

        tsRuleTester.run('controller-dto-response', controllerDtoResponseRule, {
            valid: [{ code: 'class C { get() { return new UserDto(); } }', filename: 'u.controller.ts' }],
            invalid: [
                {
                    code: 'class C { get() { return { id: 1 }; } }',
                    filename: 'u.controller.ts',
                    errors: [{ messageId: 'forbidObjectLiteralReturn' }],
                },
            ],
        });

        tsRuleTester.run('controller-endpoint-ordering', controllerEndpointOrderingRule, {
            valid: [{ code: 'class C {\n@Get("a") a() {}\n@Post("b") b() {}\n}', filename: 'u.controller.ts' }],
            invalid: [
                {
                    code: 'class C {\n@Post("b") b() {}\n@Get("a") a() {}\n}',
                    output: 'class C {\n@Get("a") a() {}\n\n@Post("b") b() {}\n}',
                    filename: 'u.controller.ts',
                    errors: [{ messageId: 'invalidEndpointOrder' }],
                },
            ],
        });

        tsRuleTester.run('controller-rest-api-decorator', controllerRestApiDecoratorRule, {
            valid: [{ code: 'class C { @Get({ summary: "ok", responseDto: Dto }) list() {} }', filename: 'u.controller.ts' }],
            invalid: [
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

        tsRuleTester.run('controller-standard-response', controllerStandardResponseRule, {
            valid: [{ code: 'class C { get() { return this.svc.find(); } }', filename: 'u.controller.ts' }],
            invalid: [
                {
                    code: 'class C { get() { return { statusCode: 200, data: [] }; } }',
                    filename: 'u.controller.ts',
                    errors: [{ messageId: 'forbidManualResponseWrapper' }],
                },
            ],
        });
    });
});
