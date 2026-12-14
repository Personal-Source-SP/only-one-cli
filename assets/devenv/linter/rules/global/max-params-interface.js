const HTTP_METHOD_DECORATORS = new Set(['Get', 'Post', 'Put', 'Patch', 'Delete', 'Options', 'Head', 'All']);

function getDecoratorName(decorator) {
    const expr = decorator.expression;
    if (expr?.type === 'CallExpression' && expr.callee?.type === 'Identifier') return expr.callee.name;
    if (expr?.type === 'Identifier') return expr.name;
    return '';
}

function isControllerRouteMethod(node, filename) {
    if (!filename.endsWith('.controller.ts') || node.parent?.type !== 'MethodDefinition') return false;
    const decorators = node.parent.decorators || [];
    return decorators.some((d) => d.expression?.type === 'CallExpression' && HTTP_METHOD_DECORATORS.has(getDecoratorName(d)));
}

export const maxParamsInterfaceRule = {
    meta: {
        type: 'problem',
        docs: { description: 'Disallow functions or methods with more than maxParams parameters' },
        schema: [
            {
                type: 'object',
                properties: {
                    maxParams: { type: 'integer', minimum: 1 },
                },
                additionalProperties: false,
            },
        ],
        messages: {
            tooManyParams: 'Function/method has {{count}} parameters (max {{max}}). Group parameters into an interface or DTO.',
        },
    },
    create(context) {
        const filename = (context.filename || context.getFilename?.() || '').replace(/\\/g, '/');
        if (/(\.spec|\.test)\.ts$/.test(filename) || filename.includes('/_tests/')) return {};
        const maxParams = context.options?.[0]?.maxParams ?? 3;

        const checkParams = (node) => {
            const isCtor = node.parent?.type === 'MethodDefinition' && node.parent.kind === 'constructor';
            const isFactory =
                node.parent?.type === 'Property' &&
                node.parent.key?.type === 'Identifier' &&
                node.parent.key.name === 'useFactory';
            if (isCtor || isFactory || isControllerRouteMethod(node, filename)) return;

            const count = (node.params || []).filter((p) => !(p.type === 'Identifier' && p.name === 'this')).length;
            if (count > maxParams) {
                context.report({ node, messageId: 'tooManyParams', data: { count: String(count), max: String(maxParams) } });
            }
        };

        return {
            FunctionDeclaration: checkParams,
            FunctionExpression: checkParams,
            ArrowFunctionExpression: checkParams,
        };
    },
};
export default maxParamsInterfaceRule;
