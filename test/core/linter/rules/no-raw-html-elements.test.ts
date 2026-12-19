import tsParser from '@typescript-eslint/parser';
import { RuleTester } from 'eslint';
import { describe, it } from 'vitest';

import { noRawHtmlElementsRule } from '../../../../assets/devenv/linter/rules/design-system/no-raw-html-elements.js';

const tsxRuleTester = new RuleTester({
    languageOptions: {
        parser: tsParser,
        ecmaVersion: 2022,
        sourceType: 'module',
        parserOptions: { ecmaFeatures: { jsx: true } },
    },
});

describe('design-system/no-raw-html-elements', () => {
    it('flags configured raw HTML elements outside ui wrapper directories', () => {
        tsxRuleTester.run('no-raw-html-elements', noRawHtmlElementsRule, {
            valid: [
                { filename: 'src/features/A.tsx', code: 'export function A() { return <Button />; }' },
                { filename: 'src/features/A.tsx', code: 'export function A() { return <div>ok</div>; }' },
                { filename: 'src/components/ui/Button.tsx', code: 'export function Button() { return <button />; }' },
                { filename: 'src/features/A.test.tsx', code: 'export function T() { return <button />; }' },
                {
                    filename: 'src/design-system/Input.tsx',
                    options: [{ ignorePaths: ['/design-system/'] }],
                    code: 'export function Custom() { return <input />; }',
                },
            ],
            invalid: [
                {
                    filename: 'src/features/A.tsx',
                    code: 'export function A() { return <button>Save</button>; }',
                    errors: [{ messageId: 'forbiddenRawElement', data: { element: 'button', replacement: 'Button' } }],
                },
                {
                    filename: 'src/features/A.tsx',
                    code: 'export function A() { return <input />; }',
                    errors: [{ messageId: 'forbiddenRawElement', data: { element: 'input', replacement: 'Input' } }],
                },
                {
                    filename: 'src/features/A.tsx',
                    options: [{ elements: { a: 'Link' } }],
                    code: 'export function A() { return <a href="/x">Go</a>; }',
                    errors: [{ messageId: 'forbiddenRawElement', data: { element: 'a', replacement: 'Link' } }],
                },
            ],
        });
    });
});
