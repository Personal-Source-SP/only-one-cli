import tsParser from '@typescript-eslint/parser';
import { RuleTester } from 'eslint';
import { describe, it } from 'vitest';

import { noRawUiPrimitivesRule } from '../../../../assets/devenv/linter/rules/design-system/no-raw-ui-primitives.js';

const tsRuleTester = new RuleTester({
    languageOptions: {
        parser: tsParser,
        ecmaVersion: 2022,
        sourceType: 'module',
    },
});

describe('design-system/no-raw-ui-primitives', () => {
    it('blocks runtime antd imports outside custom-antd while allowing type-only imports', () => {
        tsRuleTester.run('no-raw-ui-primitives', noRawUiPrimitivesRule, {
            valid: [
                {
                    filename: 'src/app/(root)/users/page.tsx',
                    code: "import type { FormProps, TableColumnsType } from 'antd';",
                },
                {
                    filename: 'src/app/(root)/users/page.tsx',
                    code: "import { type ButtonProps } from 'antd';",
                },
                {
                    code: "import { Button, Form } from 'antd';",
                    filename: 'src/components/custom-antd/CustomButton.tsx',
                },
                {
                    filename: 'src/app/(root)/users/page.tsx',
                    code: "import { CustomForm } from '@components';",
                },
                {
                    code: "import { Button } from 'antd';",
                    filename: 'src/app/(root)/users/page.tsx',
                    options: [{ source: 'antd', blockAll: false, primitives: { Form: 'CustomForm' } }],
                },
            ],
            invalid: [
                {
                    code: "import { Button } from 'antd';",
                    filename: 'src/app/(root)/users/page.tsx',
                    errors: [{ messageId: 'unwrappedPrimitive', data: { name: 'Button', source: 'antd', wrapperDir: 'custom-antd' } }],
                },
                {
                    filename: 'src/app/(root)/users/page.tsx',
                    code: "import { Form, type TableProps } from 'antd';",
                    errors: [{ messageId: 'unwrappedPrimitive', data: { name: 'Form', source: 'antd', wrapperDir: 'custom-antd' } }],
                },
                {
                    filename: 'src/app/(root)/users/page.tsx',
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
