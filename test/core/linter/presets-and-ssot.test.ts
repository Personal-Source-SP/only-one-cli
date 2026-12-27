import tsParser from '@typescript-eslint/parser';
import { Linter, RuleTester } from 'eslint';
import { describe, expect, it } from 'vitest';

import manifest from '../../../assets/devenv/linter/manifest.json' with { type: 'json' };
import { presetMeta, presets } from '../../../assets/devenv/linter/presets/index.js';
import { statementSpacingRule } from '../../../assets/devenv/linter/rules/clean-code/statement-spacing.js';
import { memberOrderingRule } from '../../../assets/devenv/linter/rules/typescript/member-ordering.js';

const tsRuleTester = new RuleTester({
    languageOptions: {
        parser: tsParser,
        ecmaVersion: 2022,
        sourceType: 'module',
        parserOptions: { ecmaFeatures: { jsx: true } },
    },
});

const { 'max-params': maxParams = 'off', 'no-restricted-syntax': restrictedSyntax } = presets['clean-code'].rules as Linter.RulesRecord;
const limitRules: Linter.RulesRecord = { 'max-params': maxParams, 'no-restricted-syntax': restrictedSyntax };

function extractSeverity(entry: unknown): string {
    if (Array.isArray(entry)) return String(entry[0]);

    return String(entry);
}

describe('Linter Stack Presets & SSOT Rules', () => {
    it('enforces 100% error severity with zero off or warn across all 8 semantic presets and manifest', () => {
        const expected = ['clean-code', 'design-system', 'imports', 'jest', 'nestjs', 'nextjs', 'reactjs', 'typescript'];
        expect(Object.keys(presets).sort()).toEqual(expected);
        expect(Object.keys(presetMeta).sort()).toEqual(expected);
        expect(presetMeta.nextjs.extends).toEqual(['reactjs']);

        for (const [stack, preset] of Object.entries(presets)) {
            const rulesObj = (preset as { rules: Record<string, unknown> }).rules;
            expect(Object.keys(rulesObj).length).toBeGreaterThan(0);

            for (const [ruleName, config] of Object.entries(rulesObj)) {
                const severity = extractSeverity(config);
                expect(severity, `${stack}:${ruleName} must be error`).toBe('error');
            }

            const ALLOWED_SCOPED_OFF = new Set(['nextjs:scoped:react/function-component-definition']);
            const scoped = (preset as { scopedConfigs?: Array<{ rules: Record<string, unknown> }> }).scopedConfigs ?? [];

            for (const block of scoped) {
                for (const [ruleName, config] of Object.entries(block.rules)) {
                    const key = `${stack}:scoped:${ruleName}`;
                    if (ALLOWED_SCOPED_OFF.has(key)) continue;
                    const severity = extractSeverity(config);
                    expect(severity, `${key} must be error`).toBe('error');
                }
            }
        }

        for (const rule of manifest.rules) {
            expect(rule.defaultSeverity).toBe('error');
        }

        expect(manifest.presets.map((p) => p.group).sort()).toEqual(expected);
    });

    it('prevents silent Flat Config overwrites for restricted rules and exports sort', () => {
        expect(presets.nextjs.rules).not.toHaveProperty('simple-import-sort/exports');
        expect(presets.nextjs.rules).not.toHaveProperty('no-restricted-syntax');
        expect(presets.nextjs.scopedConfigs.some((c) => 'no-restricted-syntax' in c.rules)).toBe(false);

        expect(presets.nestjs.rules).not.toHaveProperty('no-restricted-imports');
        expect(presets['design-system'].rules).not.toHaveProperty('no-restricted-imports');
        expect(presets.nestjs.scopedConfigs.some((c) => 'no-restricted-imports' in c.rules)).toBe(true);
        expect(presets['design-system'].scopedConfigs.some((c) => 'no-restricted-imports' in c.rules)).toBe(true);

        expect(presets['clean-code'].rules).toHaveProperty('func-style', ['error', 'expression']);
        expect(presets['clean-code'].meta.version).toBe('1.6.0');
        expect(presets['clean-code'].rules).toHaveProperty('no-else-return', 'error');
        expect(presets['clean-code'].rules).toHaveProperty('curly', 'error');
        expect(presets['clean-code'].rules).toHaveProperty('no-lonely-if', 'error');
        expect(presets['clean-code'].rules).toHaveProperty('no-unneeded-ternary', 'error');
        expect(presets['clean-code'].rules).toHaveProperty('no-useless-return', 'error');
        expect(presets['clean-code'].rules).toHaveProperty('prefer-const', 'error');
        expect(presets['clean-code'].rules).toHaveProperty('object-shorthand', 'error');
        expect(presets['clean-code'].rules).toHaveProperty('no-param-reassign', ['error', { props: false }]);
        expect(presets['clean-code'].rules).toHaveProperty('max-nested-callbacks', ['error', 3]);
        expect(presets['clean-code'].rules).toHaveProperty('sonarjs/no-inverted-boolean-check', 'error');
        expect(presets['clean-code'].rules).toHaveProperty('sonarjs/no-redundant-boolean', 'error');
        expect(presets['clean-code'].rules).toHaveProperty('sonarjs/prefer-immediate-return', 'error');
        expect(presets['clean-code'].rules).toHaveProperty('sonarjs/no-nested-template-literals', 'error');
        expect(presets['clean-code'].scopedConfigs[0].rules).toHaveProperty('max-statements', ['error', 25]);

        expect(presets.typescript.meta.version).toBe('1.2.0');
        expect(presets.typescript.rules).toHaveProperty('@typescript-eslint/switch-exhaustiveness-check', 'error');
        expect(presets.typescript.rules).toHaveProperty('@typescript-eslint/no-shadow', 'error');
        expect(presets.typescript.rules).toHaveProperty('@typescript-eslint/array-type', 'error');
        expect(presets.typescript.rules).toHaveProperty('@typescript-eslint/consistent-type-definitions', ['error', 'interface']);
        expect(presets.reactjs.rules).toHaveProperty('react/jsx-key', 'error');
        expect(presets.reactjs.rules).toHaveProperty('react/no-array-index-key', 'error');
        expect(presets.reactjs.rules).not.toHaveProperty('perfectionist/sort-jsx-props');
        expect(presets.reactjs.meta.requiredPlugins).not.toContain('eslint-plugin-perfectionist');
    });

    it('validates unified global/statement-spacing without oscillation', () => {
        tsRuleTester.run('statement-spacing', statementSpacingRule, {
            valid: [
                { filename: 'src/a.ts', code: 'function f() {\nconst a = 1;\nreturn a;\n}' },
                { filename: 'src/a.ts', code: 'function f() {\nconst user = getUser();\nif (!user) return;\n\nreturn user;\n}' },
                { filename: 'src/a.ts', code: 'function f() {\nthis.loggerService.warn("dup");\nthrow new Error("dup");\n}' },
                { filename: 'src/a.ts', code: 'function f() {\ndoWork();\n\nreturn 1;\n}' },
                { filename: 'src/a.ts', code: 'function f() {\nconst a = 1;\n\nreturn 2;\n}' },
                {
                    filename: 'src/app/users/page.tsx',
                    code: 'export function Page() {\nconst data = useData();\n\nreturn <div />;\n}',
                },
                {
                    filename: 'src/app/users/hooks/useUsers.ts',
                    code: 'export function useUsers() {\nconst data = getData();\n\nreturn { data };\n}',
                },
            ],
            invalid: [
                {
                    filename: 'src/a.ts',
                    code: 'function f() {\nconst a = 1;\n\nreturn a;\n}',
                    output: 'function f() {\nconst a = 1;\nreturn a;\n}',
                    errors: [{ messageId: 'blankLineAfterDeclaration' }],
                },
                {
                    filename: 'src/a.ts',
                    errors: [{ messageId: 'blankLineAfterDeclaration' }],
                    code: 'function f() {\nconst list = getList();\n\nlist.push(1);\n}',
                    output: 'function f() {\nconst list = getList();\nlist.push(1);\n}',
                },
                {
                    filename: 'src/a.ts',
                    errors: [{ messageId: 'blankLineAfterLogBeforeThrow' }],
                    code: 'function f() {\nthis.loggerService.warn("dup");\n\nthrow new Error("dup");\n}',
                    output: 'function f() {\nthis.loggerService.warn("dup");\nthrow new Error("dup");\n}',
                },
                {
                    filename: 'src/a.ts',
                    errors: [{ messageId: 'missingBlankLine' }],
                    code: 'function f() {\ndoWork();\nreturn 1;\n}',
                    output: 'function f() {\ndoWork();\n\nreturn 1;\n}',
                },
                {
                    filename: 'src/a.ts',
                    errors: [{ messageId: 'missingBlankLine' }, { messageId: 'missingBlankLine' }],
                    code: 'function f(ok: boolean) {\ndoWork();\nif (ok) {\n    run();\n}\ndoNext();\n}',
                    output: 'function f(ok: boolean) {\ndoWork();\n\nif (ok) {\n    run();\n}\n\ndoNext();\n}',
                },
            ],
        });
    });

    it('orders both TSInterfaceDeclaration and TSTypeLiteral in member-ordering', () => {
        tsRuleTester.run('member-ordering', memberOrderingRule, {
            valid: [
                {
                    options: [{ groupHandlers: true }],
                    code: 'type ICardProps = { id: string; name: string | null; note?: string; onClick: () => void; };',
                },
            ],
            invalid: [
                {
                    options: [{ groupHandlers: true }],
                    errors: [{ messageId: 'invalidMemberOrder' }],
                    code: 'type ICardProps = { onClick: () => void; note?: string; id: string; };',
                    output: 'type ICardProps = { id: string; note?: string; onClick: () => void; };',
                },
                {
                    errors: [{ messageId: 'invalidMemberOrder' }],
                    code: 'type IUser = { fullName: string | null; id: string; };',
                    output: 'type IUser = { id: string; fullName: string | null; };',
                },
            ],
        });
    });

    it('skips top-level return object in page hooks in member-ordering', () => {
        tsRuleTester.run('member-ordering', memberOrderingRule, {
            valid: [
                {
                    filename: 'src/app/users/hooks/useUsers.ts',
                    code: 'export function useUsers() {\n    return { veryLongKey: 1, id, fn: () => {} };\n}',
                },
            ],
            invalid: [
                {
                    filename: 'src/app/users/hooks/useUsers.ts',
                    errors: [{ messageId: 'invalidMemberOrder' }],
                    code: 'const cfg = { fn: () => {}, age: 1, id };',
                    output: 'const cfg = { id, age: 1, fn: () => {} };',
                },
            ],
        });
    });

    it('TC-01: bỏ qua constructor nhưng vẫn giới hạn 3 tham số cho mọi dạng hàm khác', () => {
        const linter = new Linter();
        const config = { languageOptions: { parser: tsParser }, rules: limitRules, files: ['**/*.ts'] };
        const countErrors = (code: string) => linter.verify(code, [config], 'a.ts').length;

        const allowed = ['class A { constructor(private a: X, private b: X, private c: X, private d: X) {} }', 'const f = (a, b, c) => 1;'];
        const rejected = [
            'class A { m(a, b, c, d) {} }',
            'const f = (a, b, c, d) => 1;',
            'function f(a, b, c, d) {}',
            'const f = function (a, b, c, d) {};',
            'const o = { m(a, b, c, d) {} };',
            'class A { constructor() { run(function (a, b, c, d) {}); } }',
        ];

        for (const code of allowed) expect(countErrors(code), code).toBe(0);
        for (const code of rejected) expect(countErrors(code), code).toBe(1);
    });
});
