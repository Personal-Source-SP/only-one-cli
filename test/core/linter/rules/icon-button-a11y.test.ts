import tsParser from '@typescript-eslint/parser';
import { RuleTester } from 'eslint';
import { describe, it } from 'vitest';

import { iconButtonA11yRule } from '../../../../assets/devenv/linter/rules/reactjs/icon-button-a11y.js';

const tsxRuleTester = new RuleTester({
    languageOptions: {
        ecmaVersion: 2022,
        sourceType: 'module',
        parser: tsParser,
        parserOptions: { ecmaFeatures: { jsx: true } },
    },
});

describe('reactjs/icon-button-a11y', () => {
    it('requires accessible labels on icon-only buttons and Button components', () => {
        tsxRuleTester.run('icon-button-a11y', iconButtonA11yRule, {
            valid: [
                { code: '<button aria-label="Close"><CloseIcon /></button>;' },
                { code: '<button title="Close"><CloseIcon /></button>;' },
                { code: '<button><CloseIcon /> Close</button>;' },
                { code: '<button>{label}</button>;' },
                { code: '<button {...props}><CloseIcon /></button>;' },
                { code: '<Button icon={<SearchIcon />} aria-label="Search" />;' },
                { code: '<Button icon={<SearchIcon />}>Search</Button>;' },
                { code: '<Button icon={<SearchIcon />} {...props} />;' },
            ],
            invalid: [
                {
                    code: '<button><CloseIcon /></button>;',
                    errors: [{ messageId: 'missingIconButtonLabel' }],
                },
                {
                    code: '<button aria-label=""><CloseIcon /></button>;',
                    errors: [{ messageId: 'missingIconButtonLabel' }],
                },
                {
                    code: '<Button icon={<SearchIcon />} />;',
                    errors: [{ messageId: 'missingIconButtonLabel' }],
                },
                {
                    code: '<IconBtn><TrashOutlined /></IconBtn>;',
                    options: [{ buttonComponents: ['IconBtn'] }],
                    errors: [{ messageId: 'missingIconButtonLabel' }],
                },
            ],
        });
    });
});
