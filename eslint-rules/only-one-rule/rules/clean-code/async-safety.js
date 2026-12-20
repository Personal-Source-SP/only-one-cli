export const asyncSafetyRule = {
    meta: {
        type: 'problem',
        docs: {
            description: 'Require awaiting *Async function calls (return-await delegated to @typescript-eslint/return-await)',
            category: 'Async',
        },
        schema: [
            {
                type: 'object',
                properties: {
                    requireAwaitAsync: { type: 'boolean' },
                },
                additionalProperties: false,
            },
        ],
        messages: {
            missingAwait: 'Async function call "{{name}}" must be awaited or handled with .catch().',
        },
    },
    create(context) {
        const opts = context.options?.[0] ?? {};
        const requireAwaitAsync = opts.requireAwaitAsync !== false;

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
        };
    },
};
export default asyncSafetyRule;
