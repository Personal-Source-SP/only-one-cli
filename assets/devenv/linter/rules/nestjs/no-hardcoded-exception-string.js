const DEFAULT_WRAPPER_EXCEPTIONS = ['AppException'];

export const noHardcodedExceptionStringRule = {
    meta: {
        type: 'problem',
        docs: { description: 'Disallow raw hardcoded strings or inline error objects inside NestJS *Exception constructors' },
        schema: [
            {
                type: 'object',
                properties: {
                    wrapperExceptions: { type: 'array', items: { type: 'string' } },
                },
                additionalProperties: false,
            },
        ],
        messages: {
            hardcodedException: 'Use a centralized error code constant instead of a hardcoded exception string.',
            inlineExceptionObject: 'Do not pass an inline error object to {{name}}. Spread a centralized error constant instead.',
        },
    },
    create(context) {
        const wrapperExceptions = new Set(context.options?.[0]?.wrapperExceptions || DEFAULT_WRAPPER_EXCEPTIONS);

        return {
            NewExpression(node) {
                if (node.callee?.type !== 'Identifier') return;
                const name = node.callee.name;
                const firstArg = node.arguments?.[0];
                if (!firstArg) return;

                if (
                    name.endsWith('Exception') &&
                    ((firstArg.type === 'Literal' && typeof firstArg.value === 'string') || firstArg.type === 'TemplateLiteral')
                ) {
                    context.report({ node: firstArg, messageId: 'hardcodedException' });
                    return;
                }

                if (wrapperExceptions.has(name) && firstArg.type === 'ObjectExpression') {
                    const hasSpread = firstArg.properties.some((p) => p.type === 'SpreadElement');
                    if (!hasSpread) {
                        context.report({ node: firstArg, messageId: 'inlineExceptionObject', data: { name } });
                    }
                }
            },
        };
    },
};
export default noHardcodedExceptionStringRule;
