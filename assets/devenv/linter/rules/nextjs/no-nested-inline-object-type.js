function hasTypeLiteral(node) {
    if (!node) return false;
    if (node.type === 'TSTypeLiteral') return true;
    if (node.type === 'TSArrayType') return hasTypeLiteral(node.elementType);
    if (node.type === 'TSUnionType' || node.type === 'TSIntersectionType') {
        return node.types.some((t) => hasTypeLiteral(t));
    }
    return false;
}

export const noNestedInlineObjectTypeRule = {
    meta: {
        type: 'suggestion',
        docs: { description: 'Disallow anonymous inline object types nested inside domain type properties' },
        schema: [],
        messages: {
            noNestedInlineObject: 'Extract nested inline object type into a named type or interface.',
        },
    },
    create(context) {
        const filename = context.filename.replace(/\\/g, '/');
        if (!filename.includes('/types/')) return {};
        return {
            TSPropertySignature(node) {
                if (node.typeAnnotation && hasTypeLiteral(node.typeAnnotation.typeAnnotation)) {
                    context.report({ node, messageId: 'noNestedInlineObject' });
                }
            },
        };
    },
};
export default noNestedInlineObjectTypeRule;
