export const controllerStandardResponseRule = {
    meta: {
        type: 'problem',
        docs: { description: 'Disallow manually wrapping standard response envelopes in controllers' },
        schema: [
            {
                type: 'object',
                properties: {
                    forbiddenKeys: { type: 'array', items: { type: 'string' } },
                    forbiddenPairs: {
                        type: 'array',
                        items: { type: 'array', items: { type: 'string' }, minItems: 2, maxItems: 2 },
                    },
                },
                additionalProperties: false,
            },
        ],
        messages: {
            forbidManualResponseWrapper: 'Do not manually wrap standard response envelopes in controllers; return DTO data directly.',
        },
    },
    create(context) {
        const filename = (context.filename || context.getFilename?.() || '').replace(/\\/g, '/');
        if (!filename.endsWith('.controller.ts')) return {};
        const opts = context.options?.[0] ?? {};
        const forbiddenKeys = opts.forbiddenKeys || ['statusCode', 'isSuccess'];
        const forbiddenPairs = opts.forbiddenPairs || [['data', 'message']];

        return {
            'MethodDefinition ReturnStatement'(node) {
                const arg = node.argument;
                if (!arg || arg.type !== 'ObjectExpression') return;
                const keys = new Set(arg.properties.map((p) => p.key?.name || p.key?.value).filter(Boolean));
                const hasKey = forbiddenKeys.some((k) => keys.has(k));
                const hasPair = forbiddenPairs.some(([a, b]) => keys.has(a) && keys.has(b));
                if (hasKey || hasPair) {
                    context.report({ node, messageId: 'forbidManualResponseWrapper' });
                }
            },
        };
    },
};
export default controllerStandardResponseRule;
