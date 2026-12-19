export const noTypeAliasRule = {
    meta: {
        type: 'suggestion',
        docs: { description: 'Disallow redundant type aliases pointing directly to another identifier type' },
        schema: [],
        messages: {
            alias: '"{{name}}" is a redundant alias of "{{target}}". Use "{{target}}" directly.',
        },
    },
    create(context) {
        return {
            TSTypeAliasDeclaration(node) {
                const target = node.typeAnnotation;
                if (node.id.name.endsWith('Props')) return;
                if (target.type === 'TSTypeReference' && !target.typeArguments && target.typeName.type === 'Identifier') {
                    context.report({
                        node,
                        messageId: 'alias',
                        data: { name: node.id.name, target: target.typeName.name },
                    });
                }
            },
        };
    },
};
export default noTypeAliasRule;
