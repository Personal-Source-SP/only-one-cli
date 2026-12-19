const COMPOSERS = new Set(['TSUnionType', 'TSIntersectionType']);

export const noInlineObjectTypeRule = {
    meta: {
        type: 'problem',
        docs: { description: 'Disallow inline anonymous object types; extract into a named type or interface' },
        schema: [],
        messages: {
            inline: 'Extract this inline object type into a named "type" or "interface".',
        },
    },
    create: (context) => ({
        TSTypeLiteral(node) {
            let { parent } = node;
            while (parent && COMPOSERS.has(parent.type)) parent = parent.parent;
            if (parent && parent.type !== 'TSTypeAliasDeclaration') {
                context.report({ node, messageId: 'inline' });
            }
        },
    }),
};
export default noInlineObjectTypeRule;
