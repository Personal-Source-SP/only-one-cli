export const noRawUiPrimitivesRule = {
    meta: {
        type: 'problem',
        docs: {
            description: 'Disallow importing configured raw UI library primitives directly; use project wrappers instead',
        },
        schema: [
            {
                type: 'object',
                properties: {
                    source: { type: 'string' },
                    primitives: { type: 'object', additionalProperties: { type: 'string' } },
                },
                additionalProperties: false,
            },
        ],
        messages: {
            forbiddenPrimitive: "Không import trực tiếp '{{name}}' từ '{{source}}'. Hãy dùng wrapper '{{replacement}}'.",
        },
    },
    create(context) {
        const options = context.options[0] ?? {};
        const source = options.source ?? 'antd';
        const primitives = options.primitives ?? {};

        return {
            ImportDeclaration(node) {
                if (node.source?.value !== source) return;

                for (const specifier of node.specifiers) {
                    if (specifier.type !== 'ImportSpecifier') continue;

                    const name = specifier.imported?.type === 'Identifier' ? specifier.imported.name : specifier.imported?.value;
                    const replacement = name ? primitives[name] : undefined;

                    if (replacement) {
                        context.report({
                            node: specifier,
                            messageId: 'forbiddenPrimitive',
                            data: { name, source, replacement },
                        });
                    }
                }
            },
        };
    },
};

export default noRawUiPrimitivesRule;
