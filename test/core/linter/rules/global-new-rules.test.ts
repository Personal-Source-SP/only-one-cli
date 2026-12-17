import tsParser from '@typescript-eslint/parser';
import { RuleTester } from 'eslint';
import { describe, it } from 'vitest';

import { asyncSafetyRule } from '../../../../assets/devenv/linter/rules/global/async-safety.js';
import { interfaceMemberOrderingRule } from '../../../../assets/devenv/linter/rules/global/interface-member-ordering.js';
import { noAwaitInConditionRule } from '../../../../assets/devenv/linter/rules/global/no-await-in-condition.js';
import { noBlankLineAfterDeclarationRule } from '../../../../assets/devenv/linter/rules/global/no-blank-line-after-declaration.js';
import { noInlineObjectTypeRule } from '../../../../assets/devenv/linter/rules/global/no-inline-object-type.js';
import { noPlainCommentsRule } from '../../../../assets/devenv/linter/rules/global/no-plain-comments.js';
import { noTypeAliasRule } from '../../../../assets/devenv/linter/rules/global/no-type-alias.js';
import { noTypeAssertionRule } from '../../../../assets/devenv/linter/rules/global/no-type-assertion.js';
import { objectKeyOrderRule } from '../../../../assets/devenv/linter/rules/global/object-key-order.js';

const tsRuleTester = new RuleTester({
    languageOptions: {
        ecmaVersion: 2022,
        sourceType: 'module',
        parser: tsParser,
    },
});

describe('Global New & Upgraded ESLint Rules', () => {
    it('allows return await inside try/catch in global/async-safety', () => {
        tsRuleTester.run('async-safety', asyncSafetyRule, {
            valid: [
                { code: 'async function f() { try { return await load(); } catch (e) { throw e; } }' },
                { code: 'async function f() { const x = await loadAsync(); return x; }' },
            ],
            invalid: [
                { code: 'async function f() { return await load(); }', errors: [{ messageId: 'directReturnAwait' }] },
                {
                    code: 'async function f() { try { const g = async () => { return await load(); }; } catch {} }',
                    errors: [{ messageId: 'directReturnAwait' }],
                },
            ],
        });
    });

    it('orders by declaration length (including | null / | undefined) and groupHandlers in global/interface-member-ordering', () => {
        tsRuleTester.run('interface-member-ordering', interfaceMemberOrderingRule, {
            valid: [
                {
                    code: 'interface ICard { id: string; name: string | null; note?: string | undefined; onClick: () => void; }',
                    options: [{ groupHandlers: true }],
                },
            ],
            invalid: [
                {
                    code: 'interface ICard { name: string | null; id: string; }',
                    output: 'interface ICard { id: string; name: string | null; }',
                    errors: [{ messageId: 'invalidMemberOrder' }],
                },
                {
                    code: 'interface ICard { onClick: () => void; note?: string | undefined; id: string; }',
                    output: 'interface ICard { id: string; note?: string | undefined; onClick: () => void; }',
                    options: [{ groupHandlers: true }],
                    errors: [{ messageId: 'invalidMemberOrder' }],
                },
            ],
        });
    });

    it('validates global/no-await-in-condition', () => {
        tsRuleTester.run('no-await-in-condition', noAwaitInConditionRule, {
            valid: [
                { code: 'async function f() { const ok = await check(); if (ok) return 1; }', filename: 'src/a.ts' },
                { code: 'async function f() { if (await check()) return 1; }', filename: 'src/a.spec.ts' },
            ],
            invalid: [
                {
                    code: 'async function f() {\n    if (await check()) return 1;\n}',
                    output: 'async function f() {\n    const check = await check();\n    if (check) return 1;\n}',
                    filename: 'src/a.ts',
                    errors: [{ messageId: 'awaitInCondition' }],
                },
            ],
        });
    });

    it('validates global/no-blank-line-after-declaration (if/return/method + logger before throw)', () => {
        tsRuleTester.run('no-blank-line-after-declaration', noBlankLineAfterDeclarationRule, {
            valid: [
                { code: 'function f() {\nconst a = 1;\nreturn a;\n}', filename: 'src/a.ts' },
                { code: 'function f() {\nconst a = 1;\n\nconst b = a + 1;\nreturn b;\n}', filename: 'src/a.ts' },
                { code: 'function f() {\nthis.loggerService.warn("dup");\nthrow new Error("dup");\n}', filename: 'src/a.ts' },
            ],
            invalid: [
                {
                    code: 'function f() {\nconst a = 1;\n\nreturn a;\n}',
                    output: 'function f() {\nconst a = 1;\nreturn a;\n}',
                    filename: 'src/a.ts',
                    errors: [{ messageId: 'blankLineAfterDeclaration' }],
                },
                {
                    code: 'function f() {\nconst user = getUser();\n\nif (!user) return;\n}',
                    output: 'function f() {\nconst user = getUser();\nif (!user) return;\n}',
                    filename: 'src/a.ts',
                    errors: [{ messageId: 'blankLineAfterDeclaration' }],
                },
                {
                    code: 'function f() {\nconst list = getList();\n\nlist.push(1);\n}',
                    output: 'function f() {\nconst list = getList();\nlist.push(1);\n}',
                    filename: 'src/a.ts',
                    errors: [{ messageId: 'blankLineAfterDeclaration' }],
                },
                {
                    code: 'function f() {\nthis.loggerService.warn("dup");\n\nthrow new Error("dup");\n}',
                    output: 'function f() {\nthis.loggerService.warn("dup");\nthrow new Error("dup");\n}',
                    filename: 'src/a.ts',
                    errors: [{ messageId: 'blankLineAfterLogBeforeThrow' }],
                },
            ],
        });
    });

    it('validates global/no-plain-comments', () => {
        tsRuleTester.run('no-plain-comments', noPlainCommentsRule, {
            valid: [
                { code: '/** Valid JSDoc */\nconst a = 1;', filename: 'src/a.ts' },
                { code: '// TODO: refactor later\nconst a = 1;', filename: 'src/a.ts' },
            ],
            invalid: [
                {
                    code: '// plain note\nconst a = 1;',
                    output: 'const a = 1;',
                    filename: 'src/a.ts',
                    errors: [{ messageId: 'plainComment' }],
                },
            ],
        });
    });

    it('validates global/no-type-assertion', () => {
        tsRuleTester.run('no-type-assertion', noTypeAssertionRule, {
            valid: [
                { code: 'const x = { a: 1 } as const;', filename: 'src/a.ts' },
                { code: 'const x = raw as unknown as IUser;', filename: 'src/a.ts' },
            ],
            invalid: [
                {
                    code: 'const x = {} as IUser;',
                    output: 'const x: IUser = {};',
                    filename: 'src/a.ts',
                    errors: [{ messageId: 'typeAssertion' }],
                },
            ],
        });
    });

    it('validates global/object-key-order', () => {
        tsRuleTester.run('object-key-order', objectKeyOrderRule, {
            valid: [
                { code: 'const o = { id, age: 1, meta: { ok: true } };', filename: 'src/a.ts' },
                { code: 'const o = { b: 1, a: 2 };', filename: 'src/a.ts' },
            ],
            invalid: [
                {
                    code: 'const o = {\n    meta: { ok: true },\n    age: 1,\n    id,\n};',
                    output: 'const o = {\n    id,\n    age: 1,\n    meta: { ok: true },\n};',
                    filename: 'src/a.ts',
                    errors: [{ messageId: 'unorderedKeys' }],
                },
            ],
        });
    });

    it('validates global/no-inline-object-type and global/no-type-alias', () => {
        tsRuleTester.run('no-inline-object-type', noInlineObjectTypeRule, {
            valid: [{ code: 'type IPayload = { id: string }; function f(p: IPayload) {}' }],
            invalid: [{ code: 'function f(p: { id: string }) {}', errors: [{ messageId: 'inline' }] }],
        });
        tsRuleTester.run('no-type-alias', noTypeAliasRule, {
            valid: [{ code: 'type ICardProps = IBaseProps;' }, { code: 'type MaybeUser = IUser | null;' }],
            invalid: [{ code: 'type IUserRow = IUser;', errors: [{ messageId: 'alias' }] }],
        });
    });
});
