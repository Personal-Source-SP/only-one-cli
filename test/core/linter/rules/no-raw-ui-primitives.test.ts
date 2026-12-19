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
    it('blocks runtime antd imports outside custom-antd while allowing type-only imports', () => {
        tsRuleTester.run('no-raw-ui-primitives', noRawUiPrimitivesRule, {
            valid: [
                {
                    code: "import type { FormProps, TableColumnsType } from 'antd';",
                    filename: 'src/app/(root)/users/page.tsx',
                },
                {
                    code: "import { type ButtonProps } from 'antd';",
                    filename: 'src/app/(root)/users/page.tsx',
                },
                {
                    code: "import { Button, Form } from 'antd';",
                    filename: 'src/components/custom-antd/CustomButton.tsx',
                },
                {
                    code: "import { CustomForm } from '@components';",
                    filename: 'src/app/(root)/users/page.tsx',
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
                    code: "import { Form, type TableProps } from 'antd';",
                    filename: 'src/app/(root)/users/page.tsx',
                    errors: [{ messageId: 'unwrappedPrimitive', data: { name: 'Form', source: 'antd', wrapperDir: 'custom-antd' } }],
                },
                {
                    code: "import { Form, Table } from 'antd';",
                    filename: 'src/app/(root)/users/page.tsx',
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
