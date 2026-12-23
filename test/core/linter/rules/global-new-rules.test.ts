import tsParser from '@typescript-eslint/parser';
import { RuleTester } from 'eslint';
import { describe, it } from 'vitest';

import { asyncSafetyRule } from '../../../../assets/devenv/linter/rules/clean-code/async-safety.js';
import { noAwaitInConditionRule } from '../../../../assets/devenv/linter/rules/clean-code/no-await-in-condition.js';
import { noPlainCommentsRule } from '../../../../assets/devenv/linter/rules/clean-code/no-plain-comments.js';
import { statementSpacingRule } from '../../../../assets/devenv/linter/rules/clean-code/statement-spacing.js';
import { noInlineObjectTypeRule } from '../../../../assets/devenv/linter/rules/typescript/no-inline-object-type.js';
import { noTypeAliasRule } from '../../../../assets/devenv/linter/rules/typescript/no-type-alias.js';
import { noTypeAssertionRule } from '../../../../assets/devenv/linter/rules/typescript/no-type-assertion.js';

const tsRuleTester = new RuleTester({
    languageOptions: {
        parser: tsParser,
        ecmaVersion: 2022,
        sourceType: 'module',
    },
});

describe('Global New & Upgraded ESLint Rules', () => {
    it('delegates return await to @typescript-eslint/return-await in clean-code/async-safety', () => {
        tsRuleTester.run('async-safety', asyncSafetyRule, {
            invalid: [{ code: 'function f() { loadAsync(); }', errors: [{ messageId: 'missingAwait' }] }],
            valid: [
                { code: 'async function f() { try { return await load(); } catch (e) { throw e; } }' },
                { code: 'async function f() { return await load(); }' },
                { code: 'async function f() { const x = await loadAsync(); return x; }' },
            ],
        });
    });

    it('validates global/no-await-in-condition', () => {
        tsRuleTester.run('no-await-in-condition', noAwaitInConditionRule, {
            valid: [
                { filename: 'src/a.ts', code: 'async function f() { const ok = await check(); if (ok) return 1; }' },
                { filename: 'src/a.spec.ts', code: 'async function f() { if (await check()) return 1; }' },
            ],
            invalid: [
                {
                    filename: 'src/a.ts',
                    errors: [{ messageId: 'awaitInCondition' }],
                    code: 'async function f() {\n    if (await check()) return 1;\n}',
                    output: 'async function f() {\n    const check = await check();\n    if (check) return 1;\n}',
                },
            ],
        });
    });

    it('validates global/statement-spacing (if/return/method + logger before throw)', () => {
        tsRuleTester.run('statement-spacing', statementSpacingRule, {
            valid: [
                { filename: 'src/a.ts', code: 'function f() {\nconst a = 1;\nreturn a;\n}' },
                { filename: 'src/a.ts', code: 'function f() {\nconst a = 1;\n\nconst b = a + 1;\nreturn b;\n}' },
                { filename: 'src/a.ts', code: 'function f() {\nconst a = 1;\nconst b = 2;\n\ndoWork();\n}' },
                { filename: 'src/a.ts', code: 'function f() {\nconst a = {\n    x: 1,\n};\n\nconst b = {\n    y: 2,\n};\n}' },
                { filename: 'src/a.ts', code: 'function f() {\nconst obj = {\n    a: 1,\n};\nreturn obj;\n}' },
                { filename: 'src/a.ts', code: 'function f() {\nconst a = 1;\n// note\ndoWork();\n}' },
                { filename: 'src/a.ts', code: 'function f() {\nthis.loggerService.warn("dup");\nthrow new Error("dup");\n}' },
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
                    code: 'function f() {\nconst user = getUser();\n\nif (!user) return;\n}',
                    output: 'function f() {\nconst user = getUser();\nif (!user) return;\n}',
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
                    code: 'function f() {\nconst a = {\n    x: 1,\n};\nconst b = 2;\n}',
                    output: 'function f() {\nconst a = {\n    x: 1,\n};\n\nconst b = 2;\n}',
                },
                {
                    filename: 'src/a.ts',
                    errors: [{ messageId: 'missingBlankLine' }],
                    code: 'function f() {\nconst a = 1;\nconst b = {\n    x: 1,\n};\n}',
                    output: 'function f() {\nconst a = 1;\n\nconst b = {\n    x: 1,\n};\n}',
                },
                {
                    filename: 'src/a.ts',
                    errors: [{ messageId: 'missingBlankLine' }],
                    code: 'function f() {\nconst a = {\n    x: 1,\n};\nconst b = {\n    y: 2,\n};\n}',
                    output: 'function f() {\nconst a = {\n    x: 1,\n};\n\nconst b = {\n    y: 2,\n};\n}',
                },
                {
                    filename: 'src/a.ts',
                    errors: [{ messageId: 'missingBlankLine' }],
                    code: 'function f() {\nconst a = 1;\nconst b = 2;\ndoWork();\n}',
                    output: 'function f() {\nconst a = 1;\nconst b = 2;\n\ndoWork();\n}',
                },
                {
                    filename: 'src/a.ts',
                    errors: [{ messageId: 'blankLineAfterDeclaration' }],
                    code: 'function f() {\nconst obj = {\n    a: 1,\n};\n\nreturn obj;\n}',
                    output: 'function f() {\nconst obj = {\n    a: 1,\n};\nreturn obj;\n}',
                },
            ],
        });
    });

    it('validates global/no-plain-comments', () => {
        tsRuleTester.run('no-plain-comments', noPlainCommentsRule, {
            invalid: [
                {
                    filename: 'src/a.ts',
                    output: 'const a = 1;',
                    code: '// plain note\nconst a = 1;',
                    errors: [{ messageId: 'plainComment' }],
                },
            ],
            valid: [
                { filename: 'src/a.ts', code: '/** Valid JSDoc */\nconst a = 1;' },
                { filename: 'src/a.ts', code: '// TODO: refactor later\nconst a = 1;' },
            ],
        });
    });

    it('validates global/no-type-assertion', () => {
        tsRuleTester.run('no-type-assertion', noTypeAssertionRule, {
            valid: [
                { filename: 'src/a.ts', code: 'const x = { a: 1 } as const;' },
                { filename: 'src/a.ts', code: 'const x = raw as unknown as IUser;' },
            ],
            invalid: [
                {
                    filename: 'src/a.ts',
                    code: 'const x = {} as IUser;',
                    output: 'const x: IUser = {};',
                    errors: [{ messageId: 'typeAssertion' }],
                },
            ],
        });
    });

    it('validates global/no-inline-object-type and global/no-type-alias', () => {
        tsRuleTester.run('no-inline-object-type', noInlineObjectTypeRule, {
            valid: [{ code: 'type IPayload = { id: string }; function f(p: IPayload) {}' }],
            invalid: [{ errors: [{ messageId: 'inline' }], code: 'function f(p: { id: string }) {}' }],
        });
        tsRuleTester.run('no-type-alias', noTypeAliasRule, {
            invalid: [{ code: 'type IUserRow = IUser;', errors: [{ messageId: 'alias' }] }],
            valid: [{ code: 'type ICardProps = IBaseProps;' }, { code: 'type MaybeUser = IUser | null;' }],
        });
    });
});
