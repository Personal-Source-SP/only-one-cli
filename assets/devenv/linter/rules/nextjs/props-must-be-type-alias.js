export const propsMustBeTypeAliasRule = {
    meta: {
        type: 'suggestion',
        docs: { description: 'Require React component *Props to use type aliases instead of interfaces' },
        schema: [],
        messages: {
            useTypeAlias: 'Declare "{{name}}" as a type alias (type {{name}} = ...) instead of an interface.',
        },
    },
    create(context) {
        return {
            TSInterfaceDeclaration(node) {
                if (node.id && node.id.name.endsWith('Props')) {
                    context.report({ node, messageId: 'useTypeAlias', data: { name: node.id.name } });
                }
            },
        };
    },
};
export default propsMustBeTypeAliasRule;
