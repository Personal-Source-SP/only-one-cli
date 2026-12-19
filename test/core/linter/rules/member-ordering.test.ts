import tsParser from '@typescript-eslint/parser';
import { RuleTester } from 'eslint';
import { describe, it } from 'vitest';

import { memberOrderingRule } from '../../../../assets/devenv/linter/rules/typescript/member-ordering.js';

const tsxRuleTester = new RuleTester({
    languageOptions: {
        parser: tsParser,
        ecmaVersion: 2022,
        sourceType: 'module',
        parserOptions: { ecmaFeatures: { jsx: true } },
    },
});

describe('typescript/member-ordering', () => {
    it('orders interface, type, DTO class, object literal, and JSX props uniformly', () => {
        tsxRuleTester.run('member-ordering', memberOrderingRule, {
            valid: [
                {
                    code: 'interface ICard { id: string; name: string | null; note?: string; run: () => void; onClick: () => void; }',
                },
                {
                    filename: 'src/modules/users/dtos/requests/create-user.dto.ts',
                    code: 'class CreateUserDto { id: string; email: string; note?: string; }',
                },
                {
                    code: 'const cfg = { id, age: 1, run: () => {}, onClick: () => {} };',
                },
                {
                    filename: 'src/components/Btn.tsx',
                    code: 'const el = <Btn id={id} label={label} onClick={fn} />;',
                },
                {
                    filename: 'src/app/users/hooks/useUsers.ts',
                    code: 'export function useUsers() { return { veryLongKey: 1, id, fn: () => {} }; }',
                },
                {
                    filename: 'src/modules/users/user.service.ts',
                    code: 'export class UserService { private b = 1; a = 2; }',
                },
                {
                    filename: 'src/components/Btn.tsx',
                    code: 'const el = <Btn onClick={fn} {...rest} id={id} />;',
                },
                {
                    code: 'const obj = { onClick: () => {}, ...base, id };',
                },
            ],
            invalid: [
                {
                    errors: [{ messageId: 'invalidMemberOrder' }],
                    code: 'interface ICard { onClick: () => void; name: string | null; id: string; note?: string; }',
                    output: 'interface ICard { id: string; name: string | null; note?: string; onClick: () => void; }',
                },
                {
                    errors: [{ messageId: 'invalidMemberOrder' }],
                    code: 'type IUser = { fullName: string | undefined; id: string; };',
                    output: 'type IUser = { id: string; fullName: string | undefined; };',
                },
                {
                    errors: [{ messageId: 'invalidMemberOrder' }],
                    filename: 'src/modules/users/dtos/requests/create-user.dto.ts',
                    code: 'class CreateUserDto { note?: string; email: string; id: string; }',
                    output: 'class CreateUserDto { id: string; email: string; note?: string; }',
                },
                {
                    errors: [{ messageId: 'invalidMemberOrder' }],
                    code: 'const cfg = { onClick: () => {}, run: () => {}, longName: 123, id };',
                    output: 'const cfg = { id, longName: 123, run: () => {}, onClick: () => {} };',
                },
                {
                    errors: [{ messageId: 'invalidMemberOrder' }],
                    code: 'const fn = () => { return { onSave: () => {}, label: "hi", id }; };',
                    output: 'const fn = () => { return { id, label: "hi", onSave: () => {} }; };',
                },
                {
                    filename: 'src/components/Btn.tsx',
                    errors: [{ messageId: 'invalidMemberOrder' }],
                    code: 'const el = <Btn onClick={fn} label={label} id={id} />;',
                    output: 'const el = <Btn id={id} label={label} onClick={fn} />;',
                },
            ],
        });
    });
});
