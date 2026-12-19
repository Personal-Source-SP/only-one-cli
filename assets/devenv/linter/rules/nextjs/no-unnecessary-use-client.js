const BROWSER_GLOBALS = new Set([
    'window',
    'document',
    'navigator',
    'localStorage',
    'sessionStorage',
    'IntersectionObserver',
    'ResizeObserver',
    'MutationObserver',
    'matchMedia',
]);

const CLIENT_REACT_APIS = new Set(['createContext', 'forwardRef', 'createPortal']);
const HOOK_NAME = /^use[A-Z]/;
const EVENT_ATTR = /^on[A-Z]/;

const isClientDirective = (node) =>
    node?.type === 'ExpressionStatement' &&
    (node.directive === 'use client' || (node.expression?.type === 'Literal' && node.expression.value === 'use client'));

const isObjectKey = (node) => {
    const parent = node.parent;
    if (!parent) return false;
    if (parent.type === 'Property' && parent.key === node && !parent.computed) return true;
    if (parent.type === 'MemberExpression' && parent.property === node && !parent.computed) return true;
    if (parent.type === 'ImportSpecifier' || parent.type === 'ImportDefaultSpecifier') return true;
    if (parent.type === 'VariableDeclarator' && parent.id === node) return true;
    return false;
};

export const noUnnecessaryUseClientRule = {
    meta: {
        type: 'suggestion',
        docs: { description: 'Disallow unnecessary "use client" directive when file has no client signals' },
        schema: [
            {
                type: 'object',
                properties: {
                    allowedImports: { type: 'array', items: { type: 'string' } },
                },
                additionalProperties: false,
            },
        ],
        messages: {
            unnecessaryUseClient: 'Directive "use client" is unnecessary; remove it to keep this module server-compatible.',
        },
    },
    create(context) {
        const filename = (context.filename || context.getFilename?.() || '').replace(/\\/g, '/');
        if (/\/page\.tsx$/.test(filename)) return {};

        const allowedImports = context.options?.[0]?.allowedImports ?? [];
        let directiveNode = null;
        let needsClient = false;

        return {
            Program(node) {
                const first = node.body[0];
                if (isClientDirective(first)) directiveNode = first;
            },
            ImportDeclaration(node) {
                if (!directiveNode || needsClient) return;
                const source = node.source?.value;
                if (typeof source === 'string' && allowedImports.some((pkg) => source === pkg || source.startsWith(`${pkg}/`))) {
                    needsClient = true;
                }
            },
            CallExpression(node) {
                if (!directiveNode || needsClient) return;
                const callee = node.callee;
                const name = callee?.type === 'Identifier' ? callee.name : callee?.property?.type === 'Identifier' ? callee.property.name : '';
                if (HOOK_NAME.test(name) || CLIENT_REACT_APIS.has(name)) needsClient = true;
            },
            JSXAttribute(node) {
                if (!directiveNode || needsClient) return;
                const name = node.name?.name;
                if (name === 'ref' || (typeof name === 'string' && EVENT_ATTR.test(name))) needsClient = true;
            },
            Identifier(node) {
                if (!directiveNode || needsClient) return;
                if (BROWSER_GLOBALS.has(node.name) && !isObjectKey(node)) needsClient = true;
            },
            'Program:exit'() {
                if (directiveNode && !needsClient) {
                    context.report({ node: directiveNode, messageId: 'unnecessaryUseClient' });
                }
            },
        };
    },
};

export default noUnnecessaryUseClientRule;
