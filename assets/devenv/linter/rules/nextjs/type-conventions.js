function hasTypeLiteral(node) {
    if (!node) return false;
    if (node.type === 'TSTypeLiteral') return true;
    if (node.type === 'TSArrayType') return hasTypeLiteral(node.elementType);
    if (node.type === 'TSUnionType' || node.type === 'TSIntersectionType') {
        return node.types.some((t) => hasTypeLiteral(t));
    }
    return false;
}

export const typeConventionsRule = {
    meta: {
        type: 'suggestion',
        docs: { description: 'Enforce Next.js TypeScript conventions for *Props, types/, and .tsx files' },
        schema: [
            {
                type: 'object',
                properties: {
                    propsMustBeTypeAlias: { type: 'boolean' },
                    noNestedInlineObjectType: { type: 'boolean' },
                    noDomainTypesInTsx: { type: 'boolean' },
                },
                additionalProperties: false,
            },
        ],
        messages: {
            useTypeAlias: 'Declare "{{name}}" as a type alias (type {{name}} = ...) instead of an interface.',
            noNestedInlineObject: 'Extract nested inline object type into a named type or interface.',
            noDomainTypesInTsx: 'Move domain type "{{name}}" out of .tsx file into a dedicated types/ module.',
        },
    },
    create(context) {
        const filename = (context.filename || context.getFilename?.() || '').replace(/\\/g, '/');
        const opts = context.options?.[0] ?? {};
        const checkPropsAlias = opts.propsMustBeTypeAlias !== false;
        const checkNestedInline = opts.noNestedInlineObjectType !== false && filename.includes('/types/');
        const checkDomainInTsx = opts.noDomainTypesInTsx !== false && filename.endsWith('.tsx');

        const checkDomainType = (node) => {
            if (checkDomainInTsx && node.id && !node.id.name.endsWith('Props')) {
                context.report({ node, messageId: 'noDomainTypesInTsx', data: { name: node.id.name } });
            }
        };

        return {
            TSInterfaceDeclaration(node) {
                if (checkPropsAlias && filename.endsWith('.tsx') && node.id && node.id.name.endsWith('Props')) {
                    context.report({ node, messageId: 'useTypeAlias', data: { name: node.id.name } });
                }
            },
            TSPropertySignature(node) {
                if (checkNestedInline && node.typeAnnotation && hasTypeLiteral(node.typeAnnotation.typeAnnotation)) {
                    context.report({ node, messageId: 'noNestedInlineObject' });
                }
            },
            'Program > TSInterfaceDeclaration, Program > ExportNamedDeclaration > TSInterfaceDeclaration': checkDomainType,
            'Program > TSTypeAliasDeclaration, Program > ExportNamedDeclaration > TSTypeAliasDeclaration': checkDomainType,
        };
    },
};
export default typeConventionsRule;
