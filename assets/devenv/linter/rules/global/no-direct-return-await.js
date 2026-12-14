export const noDirectReturnAwaitRule = {
    meta: {
        type: 'suggestion',
        docs: { description: 'Assign awaited value to a variable before returning for cleaner stack traces' },
        schema: [],
        messages: {
            directReturnAwait: 'Assign awaited result to a const variable before returning instead of direct "return await".',
        },
    },
    create(context) {
        return {
            ReturnStatement(node) {
                if (node.argument && node.argument.type === 'AwaitExpression') {
                    context.report({ node, messageId: 'directReturnAwait' });
                }
            },
        };
    },
};
export default noDirectReturnAwaitRule;
