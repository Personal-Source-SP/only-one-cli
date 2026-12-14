export const noHardcodedExceptionStringRule = {
    meta: {
        type: 'suggestion',
        docs: { description: 'Disallow raw hardcoded strings inside NestJS *Exception constructors' },
        schema: [],
        messages: {
            hardcodedException: 'Use a centralized error code constant instead of a hardcoded exception string.',
        },
    },
    create(context) {
        return {
            ThrowStatement(node) {
                const arg = node.argument;
                if (!arg || arg.type !== 'NewExpression' || arg.callee.type !== 'Identifier') return;
                if (!arg.callee.name.endsWith('Exception')) return;
                const firstArg = arg.arguments[0];
                if (!firstArg) return;
                if ((firstArg.type === 'Literal' && typeof firstArg.value === 'string') || firstArg.type === 'TemplateLiteral') {
                    context.report({ node: firstArg, messageId: 'hardcodedException' });
                }
            },
        };
    },
};
export default noHardcodedExceptionStringRule;
