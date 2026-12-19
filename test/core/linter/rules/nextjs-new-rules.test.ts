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
        ecmaVersion: 2022,
        sourceType: 'module',
        parser: tsParser,
        parserOptions: { ecmaFeatures: { jsx: true } },
    },
});

describe('Next.js New & Upgraded ESLint Rules', () => {
    it('validates nextjs/declaration-order in hook and component', () => {
        tsxRuleTester.run('declaration-order', declarationOrderRule, {
            valid: [
                {
                    code: 'export const useUsers = () => {\n    const [open, setOpen] = useState(false);\n\n    const handleOpen = () => setOpen(true);\n\n    return { open, handleOpen };\n};',
                    filename: '/repo/src/app/users/hooks/useUsers.ts',
                },
                {
                    code: 'export const Card = () => {\n    const [open, setOpen] = useState(false);\n\n    const onClick = () => setOpen(true);\n\n    return <div onClick={onClick}>{open}</div>;\n};',
                    filename: '/repo/src/components/Card.tsx',
                },
            ],
            invalid: [
                {
                    code: 'const MAX = 5;\nexport const useUsers = () => ({ MAX });',
                    filename: '/repo/src/app/users/hooks/useUsers.ts',
                    errors: [{ messageId: 'moduleLevel' }],
                },
                {
                    code: 'export const Card = () => {\n    const onClick = () => {};\n\n    const [open, setOpen] = useState(false);\n\n    return <div onClick={onClick}>{open}</div>;\n};',
                    filename: '/repo/src/components/Card.tsx',
                    errors: [{ messageId: 'sequence' }],
                },
            ],
        });
    });

    it('validates merged nextjs/type-conventions with props-convention', () => {
        tsxRuleTester.run('type-conventions', typeConventionsRule, {
            valid: [
                {
                    code: 'interface ICardProps { title: string; }\nexport const Card = ({ title }: ICardProps) => <div>{title}</div>;',
                    filename: 'src/components/Card.tsx',
                },
            ],
            invalid: [
                {
                    code: 'interface CardProps { title: string; }',
                    filename: 'src/components/Card.tsx',
                    errors: [{ messageId: 'typeName' }],
                },
                {
                    code: 'type ICardProps = { title: string };\nexport const Card = ({ title }: ICardProps) => <div>{title}</div>;',
                    filename: 'src/components/Card.tsx',
                    errors: [{ messageId: 'useInterface' }],
                },
                {
                    code: 'interface ICardProps { title: string; }\nexport const Card = (props: ICardProps) => <div>{props.title}</div>;',
                    filename: 'src/components/Card.tsx',
                    errors: [{ messageId: 'destructure' }],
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
                { code: 'export const COLS = [];', filename: '/repo/src/app/users/columns/user.ts', errors: [{ messageId: 'columns' }] },
                {
                    code: 'export const fn = () => 1;',
                    filename: '/repo/src/app/users/constants/fmt.ts',
                    errors: [{ messageId: 'constantsOnly' }],
                },
                {
                    code: 'const x = 1; export { x };',
                    filename: '/repo/src/app/users/components/index.ts',
                    errors: [{ messageId: 'indexOnly' }],
                },
            ],
        });
    });

    it('validates nextjs/jsx-spacing with autofix', () => {
        tsxRuleTester.run('jsx-spacing', jsxSpacingRule, {
            valid: [{ code: 'const A = () => (\n<div>\n<Header\na={1}\n/>\n\n<Body\nb={2}\n/>\n</div>\n);', filename: 'src/A.tsx' }],
            invalid: [
                {
                    code: 'const A = () => (\n<div>\n<Header\na={1}\n/>\n<Body\nb={2}\n/>\n</div>\n);',
                    output: 'const A = () => (\n<div>\n<Header\na={1}\n/>\n\n<Body\nb={2}\n/>\n</div>\n);',
                    filename: 'src/A.tsx',
                    errors: [{ messageId: 'blank' }],
                },
            ],
        });
    });

    it('validates nextjs/no-manual-memo', () => {
        tsxRuleTester.run('no-manual-memo', noManualMemoRule, {
            valid: [{ code: 'const fn = () => 1;', filename: 'src/A.tsx' }],
            invalid: [
                { code: 'const fn = useCallback(() => 1, []);', filename: 'src/A.tsx', errors: [{ messageId: 'banned' }] },
                { code: 'const v = React.useMemo(() => 1, []);', filename: 'src/A.tsx', errors: [{ messageId: 'banned' }] },
            ],
        });
    });

    it('validates nextjs/app-router-conventions (wrapper)', () => {
        tsxRuleTester.run('app-router-conventions', appRouterConventionsRule, {
            valid: [
                {
                    code: 'import { UsersView } from "./components";\nexport default function Page() { return <UsersView />; }',
                    filename: 'src/app/users/page.tsx',
                },
                {
                    code: '"use client";\nimport { UsersView } from "./components";\nexport default function Page() { return <section><UsersView /></section>; }',
                    filename: 'src/app/users/page.tsx',
                },
            ],
            invalid: [
                {
                    code: '"use client";\nimport { UsersView } from "./components";\nexport default function Page() { return <UsersView />; }',
                    filename: 'src/app/users/page.tsx',
                    errors: [{ messageId: 'wrapper' }],
                },
            ],
        });
    });

    it('validates nextjs/types-per-entity', () => {
        tsxRuleTester.run('types-per-entity', typesPerEntityRule, {
            valid: [{ code: 'export interface IUserDetail { id: string; }', filename: '/repo/src/app/users/types/user.type.ts' }],
            invalid: [
                {
                    code: 'export interface IRoleMatrix { id: string; }',
                    filename: '/repo/src/app/users/types/user.type.ts',
                    errors: [{ messageId: 'foreign' }],
                },
            ],
        });
    });
});
