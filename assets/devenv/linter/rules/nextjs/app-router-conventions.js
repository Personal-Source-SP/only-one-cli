import fs from 'node:fs';
import path from 'node:path';

const ALLOWED_ROUTE_SUBDIRS = new Set(['enums', 'types', 'hooks', 'components', 'constants', 'contexts', 'utils']);
const NEXT_FILES = new Set(
    'page layout loading error global-error not-found forbidden unauthorized template default route icon apple-icon opengraph-image sitemap robots manifest'.split(' '),
);
const EXTENSIONS = ['.ts', '.tsx'];
const nameOf = (file) => path.basename(file).replace(/\.(d\.)?tsx?$/, '');
const jsxNameOf = (name) => (name.type === 'JSXIdentifier' ? name.name : undefined);
const has = (dir, names) => names.some((name) => EXTENSIONS.some((ext) => fs.existsSync(path.join(dir, name + ext))));
const isFunction = (node) =>
    node?.type === 'ArrowFunctionExpression' || node?.type === 'FunctionExpression' || node?.type === 'FunctionDeclaration';

export const appRouterConventionsRule = {
    meta: {
        type: 'problem',
        docs: { description: 'Enforce Next.js App Router colocation, subfolder parts, no wrapper pages, and page export isolation' },
        schema: [
            {
                type: 'object',
                properties: { allowedRouteFiles: { type: 'array', items: { type: 'string' } } },
                additionalProperties: false,
            },
        ],
        messages: {
            looseFile: 'Move this file into a sub-folder (components/, hooks/, types/...) of the route.',
            missingIndex: 'This folder needs an index.ts that exports it.',
            deepImport: 'Import from the folder ("{{folder}}"), not from a file inside it.',
            columns: 'Do not use a columns/ directory. Define columns inside page.tsx.',
            indexOnly: 'index.ts must only contain re-exports. Move logic into a dedicated file.',
            constantsOnly: 'constants/ must only contain values. Move functions into utils/.',
            wrapper: 'page.tsx only renders components imported from ./components. Move the main component directly into page.tsx.',
            forbiddenNamedExport: 'Next.js page file must only export the default page component. Move "{{name}}" to a component file.',
            invalidRouteSubdir:
                'Route subfolder "{{subDir}}" is forbidden. Use only: enums, types, hooks, components, constants, contexts, utils, or a nested route.',
        },
    },
    create(context) {
        const cwd = context.cwd || process.cwd();
        const appDir = path.join(cwd, 'src', 'app') + path.sep;
        const rawFile = context.filename || context.getFilename?.() || '';
        const file = rawFile.replace(/\\/g, '/');
        if (!/(?:^|\/)src\/app\//.test(file) && !rawFile.startsWith(appDir)) return {};

        const allowedRouteFiles = new Set(context.options?.[0]?.allowedRouteFiles ?? []);
        const dir = path.dirname(rawFile);
        const baseName = path.basename(rawFile);
        const name = nameOf(rawFile);
        const isIndex = /\/index\.tsx?$/.test(file);
        const inConstants = /\/constants\/[^/]+\.ts$/.test(file) && !isIndex;
        const isPageFile = /(?:^|\/)page\.[tj]sx?$/.test(file);
        const fromComponents = new Set();
        const tags = new Set();
        let isClient = false;

        const checkImport = (node) => {
            if (file.includes('/_tests/')) return;
            const request = node.source?.value;
            if (!request || !rawFile.startsWith(appDir)) return;
            let base;
            if (request.startsWith('.')) base = path.resolve(dir, request);
            else if (request.startsWith('@/')) base = path.join(cwd, 'src', request.slice(2));
            else return;
            const target = EXTENSIONS.map((ext) => base + ext).find((item) => fs.existsSync(item));
            if (!target || !target.startsWith(appDir) || path.dirname(target) === dir) return;
            if (nameOf(target) === 'index' || NEXT_FILES.has(nameOf(target))) return;
            context.report({ node: node.source, messageId: 'deepImport', data: { folder: path.posix.dirname(request) } });
        };

        return {
            Program(program) {
                if (file.includes('/_tests/')) return;
                const isColumns = /\/columns\//.test(file);
                if (isColumns) context.report({ node: program, messageId: 'columns' });
                const parentDir = path.dirname(dir);
                const subDir = path.basename(dir);
                if (
                    !isColumns &&
                    /(?:^|\/)src\/app\/.+/.test(file) &&
                    subDir !== 'app' &&
                    !subDir.startsWith('(') &&
                    !subDir.startsWith('[') &&
                    !NEXT_FILES.has(name) &&
                    !ALLOWED_ROUTE_SUBDIRS.has(subDir) &&
                    !has(dir, ['page', 'layout', 'route']) &&
                    (!fs.existsSync(parentDir) || has(parentDir, ['page', 'layout', 'route']))
                ) {
                    context.report({ node: program, messageId: 'invalidRouteSubdir', data: { subDir } });
                }
                if (isIndex) {
                    for (const statement of program.body) {
                        const reexport = statement.type === 'ExportAllDeclaration' || (statement.type === 'ExportNamedDeclaration' && !statement.declaration);
                        if (!reexport) context.report({ node: statement, messageId: 'indexOnly' });
                    }
                    return;
                }
                if (!file.includes('/_tests/') && rawFile.startsWith(appDir) && !NEXT_FILES.has(name) && !allowedRouteFiles.has(baseName)) {
                    if (has(dir, ['page', 'layout', 'route'])) context.report({ node: program, messageId: 'looseFile' });
                    else if (!has(dir, ['index'])) context.report({ node: program, messageId: 'missingIndex' });
                }
            },
            ExpressionStatement(node) {
                if (isPageFile && node.directive === 'use client') isClient = true;
            },
            ImportDeclaration(node) {
                checkImport(node);
                if (isPageFile && /^\.\/components(\/|$)/.test(node.source?.value || '')) {
                    node.specifiers.forEach((item) => fromComponents.add(item.local.name));
                }
            },
            ExportNamedDeclaration(node) {
                checkImport(node);
                if (isPageFile && node.declaration) {
                    context.report({ node, messageId: 'forbiddenNamedExport', data: { name: node.declaration.id?.name || 'named export' } });
                }
            },
            ExportAllDeclaration: checkImport,
            JSXOpeningElement(node) {
                if (isPageFile) {
                    const tag = jsxNameOf(node.name);
                    if (tag) tags.add(tag);
                }
            },
            'Program:exit'(program) {
                if (isPageFile && isClient && tags.size > 0 && [...tags].every((tag) => fromComponents.has(tag))) {
                    context.report({ node: program, messageId: 'wrapper' });
                }
            },
            ...(inConstants && {
                'Program > FunctionDeclaration': (node) => context.report({ node, messageId: 'constantsOnly' }),
                'Program > VariableDeclaration, Program > ExportNamedDeclaration > VariableDeclaration': (node) => {
                    if (node.declarations.some((item) => isFunction(item.init))) context.report({ node, messageId: 'constantsOnly' });
                },
                'Program > ExportNamedDeclaration > FunctionDeclaration': (node) => context.report({ node, messageId: 'constantsOnly' }),
            }),
        };
    },
};

export default appRouterConventionsRule;
