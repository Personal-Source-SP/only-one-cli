import tsParser from '@typescript-eslint/parser';
import { RuleTester } from 'eslint';
import { describe, it } from 'vitest';

import { noRawHtmlElementsRule } from '../../../../assets/devenv/linter/rules/design-system/no-raw-html-elements.js';

const tsxRuleTester = new RuleTester({
    languageOptions: {
        ecmaVersion: 2022,
        sourceType: 'module',
        parser: tsParser,
        parserOptions: { ecmaFeatures: { jsx: true } },
    },
});

describe('design-system/no-raw-html-elements', () => {
    it('flags configured raw HTML elements outside ui wrapper directories', () => {
        tsxRuleTester.run('no-raw-html-elements', noRawHtmlElementsRule, {
            valid: [
                { code: 'export function A() { return <Button />; }', filename: 'src/features/A.tsx' },
                { code: 'export function A() { return <div>ok</div>; }', filename: 'src/features/A.tsx' },
                { code: 'export function Button() { return <button />; }', filename: 'src/components/ui/Button.tsx' },
                { code: 'export function T() { return <button />; }', filename: 'src/features/A.test.tsx' },
                {
                    code: 'export function Custom() { return <input />; }',
                    filename: 'src/design-system/Input.tsx',
                    options: [{ ignorePaths: ['/design-system/'] }],
                },
            ],
            invalid: [
                {
                    code: 'export function A() { return <button>Save</button>; }',
                    filename: 'src/features/A.tsx',
                    errors: [{ messageId: 'forbiddenRawElement', data: { element: 'button', replacement: 'Button' } }],
                },
                {
                    code: 'export function A() { return <input />; }',
                    filename: 'src/features/A.tsx',
                    errors: [{ messageId: 'forbiddenRawElement', data: { element: 'input', replacement: 'Input' } }],
                },
                {
                    code: 'export function A() { return <a href="/x">Go</a>; }',
                    filename: 'src/features/A.tsx',
                    options: [{ elements: { a: 'Link' } }],
                    errors: [{ messageId: 'forbiddenRawElement', data: { element: 'a', replacement: 'Link' } }],
                },
            ],
        });
    });
});
