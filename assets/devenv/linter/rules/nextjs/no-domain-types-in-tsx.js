export const noDomainTypesInTsxRule = {
    meta: {
        type: 'suggestion',
        docs: { description: 'Disallow declaring non-Props domain interfaces or types inside .tsx component files' },
        schema: [],
        messages: {
            noDomainTypesInTsx: 'Move domain type "{{name}}" out of .tsx file into a dedicated types/ module.',
        },
    },
    create(context) {
        const filename = context.filename.replace(/\\/g, '/');
        if (!filename.endsWith('.tsx')) return {};
        const check = (node) => {
            if (node.id && !node.id.name.endsWith('Props')) {
                context.report({ node, messageId: 'noDomainTypesInTsx', data: { name: node.id.name } });
            }
        };
        return {
            'Program > TSInterfaceDeclaration, Program > ExportNamedDeclaration > TSInterfaceDeclaration': check,
            'Program > TSTypeAliasDeclaration, Program > ExportNamedDeclaration > TSTypeAliasDeclaration': check,
        };
    },
};
export default noDomainTypesInTsxRule;
