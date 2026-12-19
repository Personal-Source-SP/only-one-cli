import tsParser from '@typescript-eslint/parser';
import { RuleTester } from 'eslint';
import { describe, it } from 'vitest';

import { noRawUiPrimitivesRule } from '../../../../assets/devenv/linter/rules/design-system/no-raw-ui-primitives.js';

const tsRuleTester = new RuleTester({
    languageOptions: {
        ecmaVersion: 2022,
        sourceType: 'module',
        parser: tsParser,
    },
});

describe('design-system/no-raw-ui-primitives', () => {
    it('blocks configured raw primitives and suggests project wrappers', () => {
        tsRuleTester.run('no-raw-ui-primitives', noRawUiPrimitivesRule, {
            valid: [
                {
                    code: "import { Button } from 'antd';",
                    options: [{ source: 'antd', primitives: { Form: 'CustomForm', Table: 'CustomTable' } }],
                },
                {
                    code: "import { CustomForm } from '@components';",
                    options: [{ source: 'antd', primitives: { Form: 'CustomForm' } }],
                },
                {
                    code: "import { Form } from 'antd';",
                    options: [{ source: 'antd', primitives: {} }],
                },
            ],
            invalid: [
                {
                    code: "import { Form, Table } from 'antd';",
                    options: [{ source: 'antd', primitives: { Form: 'CustomForm', Table: 'CustomTable' } }],
                    errors: [
                        { messageId: 'forbiddenPrimitive', data: { name: 'Form', source: 'antd', replacement: 'CustomForm' } },
                        { messageId: 'forbiddenPrimitive', data: { name: 'Table', source: 'antd', replacement: 'CustomTable' } },
                    ],
                },
            ],
        });
    });
});
