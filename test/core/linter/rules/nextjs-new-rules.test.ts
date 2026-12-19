import tsParser from '@typescript-eslint/parser';
import { RuleTester } from 'eslint';
import { describe, it } from 'vitest';

import { appRouterConventionsRule } from '../../../../assets/devenv/linter/rules/nextjs/app-router-conventions.js';
import { typesPerEntityRule } from '../../../../assets/devenv/linter/rules/nextjs/types-per-entity.js';
import { declarationOrderRule } from '../../../../assets/devenv/linter/rules/reactjs/declaration-order.js';
import { jsxSpacingRule } from '../../../../assets/devenv/linter/rules/reactjs/jsx-spacing.js';
import { noManualMemoRule } from '../../../../assets/devenv/linter/rules/reactjs/no-manual-memo.js';
import { typeConventionsRule } from '../../../../assets/devenv/linter/rules/reactjs/type-conventions.js';

const tsxRuleTester = new RuleTester({
    languageOptions: {
        parser: tsParser,
        ecmaVersion: 2022,
        sourceType: 'module',
        parserOptions: { ecmaFeatures: { jsx: true } },
    },
});

describe('Next.js New & Upgraded ESLint Rules', () => {
    it('validates nextjs/declaration-order in hook and component', () => {
        tsxRuleTester.run('declaration-order', declarationOrderRule, {
            invalid: [
                {
                    errors: [{ messageId: 'moduleLevel' }],
                    filename: '/repo/src/app/users/hooks/useUsers.ts',
                    code: 'const MAX = 5;\nexport const useUsers = () => ({ MAX });',
                },
                {
                    errors: [{ messageId: 'sequence' }],
                    filename: '/repo/src/components/Card.tsx',
                    code: 'export const Card = () => {\n    const onClick = () => {};\n\n    const [open, setOpen] = useState(false);\n\n    return <div onClick={onClick}>{open}</div>;\n};',
                },
            ],
            valid: [
                {
                    filename: '/repo/src/app/users/hooks/useUsers.ts',
                    code: 'export const useUsers = () => {\n    const [open, setOpen] = useState(false);\n\n    const handleOpen = () => setOpen(true);\n\n    return { open, handleOpen };\n};',
                },
                {
                    filename: '/repo/src/components/Card.tsx',
                    code: 'export const Card = () => {\n    const [open, setOpen] = useState(false);\n\n    const onClick = () => setOpen(true);\n\n    return <div onClick={onClick}>{open}</div>;\n};',
                },
            ],
        });
    });

    it('validates merged nextjs/type-conventions with props-convention', () => {
        tsxRuleTester.run('type-conventions', typeConventionsRule, {
            valid: [
                {
                    filename: 'src/components/Card.tsx',
                    code: 'interface ICardProps { title: string; }\nexport const Card = ({ title }: ICardProps) => <div>{title}</div>;',
                },
            ],
            invalid: [
                {
                    filename: 'src/components/Card.tsx',
                    errors: [{ messageId: 'typeName' }],
                    code: 'interface CardProps { title: string; }',
                },
                {
                    filename: 'src/components/Card.tsx',
                    errors: [{ messageId: 'useInterface' }],
                    code: 'type ICardProps = { title: string };\nexport const Card = ({ title }: ICardProps) => <div>{title}</div>;',
                },
                {
                    filename: 'src/components/Card.tsx',
                    errors: [{ messageId: 'destructure' }],
                    code: 'interface ICardProps { title: string; }\nexport const Card = (props: ICardProps) => <div>{props.title}</div>;',
                },
            ],
        });
    });

    it('validates nextjs/app-router-conventions (parts)', () => {
        tsxRuleTester.run('app-router-conventions', appRouterConventionsRule, {
            valid: [
                { code: 'export { UserModal } from "./UserModal";', filename: '/repo/src/app/users/components/index.ts' },
                { code: 'export const STATUS = "ACTIVE";', filename: '/repo/src/app/users/constants/status.ts' },
            ],
            invalid: [
                { code: 'export const COLS = [];', errors: [{ messageId: 'columns' }], filename: '/repo/src/app/users/columns/user.ts' },
                {
                    code: 'export const fn = () => 1;',
                    errors: [{ messageId: 'constantsOnly' }],
                    filename: '/repo/src/app/users/constants/fmt.ts',
                },
                {
                    code: 'const x = 1; export { x };',
                    errors: [{ messageId: 'indexOnly' }],
                    filename: '/repo/src/app/users/components/index.ts',
                },
            ],
        });
    });

    it('validates nextjs/jsx-spacing with autofix', () => {
        tsxRuleTester.run('jsx-spacing', jsxSpacingRule, {
            valid: [{ filename: 'src/A.tsx', code: 'const A = () => (\n<div>\n<Header\na={1}\n/>\n\n<Body\nb={2}\n/>\n</div>\n);' }],
            invalid: [
                {
                    filename: 'src/A.tsx',
                    errors: [{ messageId: 'blank' }],
                    code: 'const A = () => (\n<div>\n<Header\na={1}\n/>\n<Body\nb={2}\n/>\n</div>\n);',
                    output: 'const A = () => (\n<div>\n<Header\na={1}\n/>\n\n<Body\nb={2}\n/>\n</div>\n);',
                },
            ],
        });
    });

    it('validates nextjs/no-manual-memo', () => {
        tsxRuleTester.run('no-manual-memo', noManualMemoRule, {
            valid: [{ filename: 'src/A.tsx', code: 'const fn = () => 1;' }],
            invalid: [
                { filename: 'src/A.tsx', errors: [{ messageId: 'banned' }], code: 'const fn = useCallback(() => 1, []);' },
                { filename: 'src/A.tsx', errors: [{ messageId: 'banned' }], code: 'const v = React.useMemo(() => 1, []);' },
            ],
        });
    });

    it('validates nextjs/app-router-conventions (wrapper)', () => {
        tsxRuleTester.run('app-router-conventions', appRouterConventionsRule, {
            invalid: [
                {
                    filename: 'src/app/users/page.tsx',
                    errors: [{ messageId: 'wrapper' }],
                    code: '"use client";\nimport { UsersView } from "./components";\nexport default function Page() { return <UsersView />; }',
                },
            ],
            valid: [
                {
                    filename: 'src/app/users/page.tsx',
                    code: 'import { UsersView } from "./components";\nexport default function Page() { return <UsersView />; }',
                },
                {
                    filename: 'src/app/users/page.tsx',
                    code: '"use client";\nimport { UsersView } from "./components";\nexport default function Page() { return <section><UsersView /></section>; }',
                },
            ],
        });
    });

    it('validates nextjs/types-per-entity', () => {
        tsxRuleTester.run('types-per-entity', typesPerEntityRule, {
            valid: [{ filename: '/repo/src/app/users/types/user.type.ts', code: 'export interface IUserDetail { id: string; }' }],
            invalid: [
                {
                    errors: [{ messageId: 'foreign' }],
                    filename: '/repo/src/app/users/types/user.type.ts',
                    code: 'export interface IRoleMatrix { id: string; }',
                },
            ],
        });
    });
});
