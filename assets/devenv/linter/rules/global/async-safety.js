const FUNCTION_BOUNDARY = new Set(['FunctionDeclaration', 'FunctionExpression', 'ArrowFunctionExpression']);

function isInsideTryBlock(node) {
    let curr = node.parent;
    while (curr && !FUNCTION_BOUNDARY.has(curr.type)) {
        if (curr.type === 'BlockStatement' && curr.parent?.type === 'TryStatement' && curr.parent.block === curr) return true;
        curr = curr.parent;
    }
    return false;
}

export const asyncSafetyRule = {
    meta: {
        type: 'problem',
        docs: {
            description: 'Prevent floating unhandled promises and ensure async safety',
            category: 'Async',
        },
        schema: [
            {
                type: 'object',
                properties: {
                    requireAwaitAsync: { type: 'boolean' },
                    noDirectReturnAwait: { type: 'boolean' },
                },
                additionalProperties: false,
            },
        ],
        messages: {
            missingAwait: 'Async function call "{{name}}" must be awaited or handled with .catch().',
            directReturnAwait: 'Assign awaited result to a const variable before returning instead of direct "return await".',
        },
    },
    create(context) {
        const opts = context.options?.[0] ?? {};
        const requireAwaitAsync = opts.requireAwaitAsync !== false;
        const noDirectReturnAwait = opts.noDirectReturnAwait !== false;

        return {
            CallExpression(node) {
                if (!requireAwaitAsync) return;
                if (node.callee && node.callee.name && node.callee.name.endsWith('Async')) {
                    const parent = node.parent;
                    if (parent && parent.type !== 'AwaitExpression' && parent.type !== 'ReturnStatement') {
                        context.report({
                            node,
                            messageId: 'missingAwait',
                            data: { name: node.callee.name },
                        });
                    }
                }
            },
            ReturnStatement(node) {
                if (!noDirectReturnAwait) return;
                if (node.argument && node.argument.type === 'AwaitExpression' && !isInsideTryBlock(node)) {
                    context.report({ node, messageId: 'directReturnAwait' });
                }
            },
        };
    },
};
export default asyncSafetyRule;
