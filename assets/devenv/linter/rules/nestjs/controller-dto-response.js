export const controllerDtoResponseRule = {
    meta: {
        type: 'problem',
        docs: { description: 'Disallow returning raw object literals directly from NestJS controllers' },
        schema: [],
        messages: {
            forbidObjectLiteralReturn: 'Return a Response DTO class or service result instead of a raw object literal.',
        },
    },
    create(context) {
        const filename = (context.filename || context.getFilename?.() || '').replace(/\\/g, '/');
        if (!filename.endsWith('.controller.ts')) return {};
        return {
            'MethodDefinition ReturnStatement'(node) {
                if (node.argument?.type === 'ObjectExpression') {
                    context.report({ node: node.argument, messageId: 'forbidObjectLiteralReturn' });
                }
            },
        };
    },
};
export default controllerDtoResponseRule;
